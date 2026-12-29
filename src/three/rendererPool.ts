import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import type { CameraPreset, LabTelemetry, SceneController, StepId } from '../types/science';

interface SharedWebGLContext {
  renderer: THREE.WebGLRenderer;
  pmrem: THREE.PMREMGenerator;
  envRT: THREE.WebGLRenderTarget;
}

let sharedCtx: SharedWebGLContext | null = null;

function createRenderer(): THREE.WebGLRenderer {
  const configs: THREE.WebGLRendererParameters[] = [
    { antialias: true, alpha: false, preserveDrawingBuffer: false, powerPreference: 'high-performance' },
    { antialias: false, alpha: false, preserveDrawingBuffer: false, powerPreference: 'low-power' }
  ];
  let lastErr: unknown;
  for (const cfg of configs) {
    try {
      const renderer = new THREE.WebGLRenderer(cfg);
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.05;
      renderer.shadowMap.enabled = true;
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      renderer.domElement.addEventListener(
        'webglcontextlost',
        (e) => {
          e.preventDefault();
          sharedCtx = null;
        },
        false
      );
      return renderer;
    } catch (err) {
      lastErr = err;
    }
  }
  throw lastErr instanceof Error ? lastErr : new Error('Trình duyệt chưa hỗ trợ WebGL 2.');
}

export function acquireRenderer(container: HTMLElement): {
  renderer: THREE.WebGLRenderer;
  envTexture: THREE.Texture;
} {
  if (sharedCtx && sharedCtx.renderer.getContext().isContextLost()) {
    try {
      sharedCtx.envRT.dispose();
      sharedCtx.pmrem.dispose();
      sharedCtx.renderer.dispose();
    } catch {
      // ignore
    }
    sharedCtx = null;
  }

  if (!sharedCtx) {
    const renderer = createRenderer();
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envRT = pmrem.fromScene(new RoomEnvironment(), 0.04);
    sharedCtx = { renderer, pmrem, envRT };
  }

  const width = Math.max(1, container.clientWidth || 800);
  const height = Math.max(1, container.clientHeight || 560);
  const maxDpr = typeof window !== 'undefined' && window.innerWidth < 768 ? 1.5 : 2;
  sharedCtx.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, maxDpr));
  sharedCtx.renderer.setSize(width, height);
  container.appendChild(sharedCtx.renderer.domElement);
  return { renderer: sharedCtx.renderer, envTexture: sharedCtx.envRT.texture };
}

export function releaseRenderer(container: HTMLElement): void {
  if (!sharedCtx) return;
  sharedCtx.renderer.renderLists.dispose();
  if (sharedCtx.renderer.domElement.parentNode === container) {
    container.removeChild(sharedCtx.renderer.domElement);
  }
}

/**
 * Safely disposes all geometries, materials, and textures inside a Three.js scene,
 * preventing GPU VRAM leaks across scene switches.
 * Optionally skips shared/cached subtrees listed in `excludedRoots`.
 */
export function disposeScene(scene: THREE.Scene, excludedRoots?: Set<THREE.Object3D>): void {
  const geometries = new Set<THREE.BufferGeometry>();
  const materials = new Set<THREE.Material>();
  const textures = new Set<THREE.Texture>();

  const isExcluded = (obj: THREE.Object3D): boolean => {
    if (!excludedRoots || excludedRoots.size === 0) return false;
    let cur: THREE.Object3D | null = obj;
    while (cur) {
      if (excludedRoots.has(cur)) return true;
      cur = cur.parent;
    }
    return false;
  };

  scene.traverse((obj) => {
    if (isExcluded(obj)) return;
    if (obj instanceof THREE.Mesh || obj instanceof THREE.Line || obj instanceof THREE.Points) {
      if (obj.geometry) geometries.add(obj.geometry);
      const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
      for (const mat of mats) {
        if (!mat) continue;
        materials.add(mat);
        for (const val of Object.values(mat)) {
          if (val instanceof THREE.Texture) {
            textures.add(val);
          }
        }
      }
    }
  });

  geometries.forEach((g) => g.dispose());
  textures.forEach((t) => t.dispose());
  materials.forEach((m) => m.dispose());
  scene.clear();
}

/**
 * Synchronous on-demand JPEG snapshot capture — avoids keeping preserveDrawingBuffer: true
 * permanently enabled on mobile/Safari GPUs and keeps base64 output compact (~45-95 KB).
 */
export function captureCanvasJpeg(
  renderer: THREE.WebGLRenderer,
  scene: THREE.Scene,
  camera: THREE.Camera,
  maxWidth = 960,
  quality = 0.82
): string | null {
  try {
    renderer.render(scene, camera);
    const src = renderer.domElement;
    if (!src.width || !src.height) return null;
    const scale = Math.min(1, maxWidth / src.width);
    const w = Math.max(1, Math.round(src.width * scale));
    const h = Math.max(1, Math.round(src.height * scale));
    const out = document.createElement('canvas');
    out.width = w;
    out.height = h;
    const ctx = out.getContext('2d');
    if (!ctx) return null;
    ctx.drawImage(src, 0, 0, w, h);
    return out.toDataURL('image/jpeg', quality);
  } catch {
    return null;
  }
}

export interface CameraViews {
  overview: { pos: [number, number, number]; target: [number, number, number] };
  closeup: { pos: [number, number, number]; target: [number, number, number] };
  top: { pos: [number, number, number]; target: [number, number, number] };
}

export abstract class BaseLabScene implements SceneController {
  protected container: HTMLElement;
  protected renderer: THREE.WebGLRenderer;
  protected scene: THREE.Scene;
  protected camera: THREE.PerspectiveCamera;
  protected controls: OrbitControls;
  protected onTelemetry: (t: LabTelemetry) => void;

  protected rafId = 0;
  protected lastFrameTime = 0;
  protected elapsed = 0;
  protected lastEmitTime = 0;
  protected disposed = false;
  protected hidden = false;

  protected activeStep: StepId = 'a';
  protected autoPlayStatus: 'idle' | 'running' | 'paused' | 'completed' = 'idle';
  protected autoTimer = 0;
  protected isPaused = false;

  protected camGoalPos: THREE.Vector3 | null = null;
  protected camGoalTarget: THREE.Vector3 | null = null;
  protected views: CameraViews;

  private resizeObserver: ResizeObserver;
  private onVisibilityChange: () => void;

  constructor(
    container: HTMLElement,
    onTelemetry: (t: LabTelemetry) => void,
    views: CameraViews,
    bgColor = 0x0f172a
  ) {
    this.container = container;
    this.onTelemetry = onTelemetry;
    this.views = views;

    const { renderer, envTexture } = acquireRenderer(container);
    this.renderer = renderer;

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(bgColor);
    this.scene.fog = new THREE.Fog(bgColor, 14, 30);
    this.scene.environment = envTexture;
    this.scene.environmentIntensity = 0.85;

    const aspect = Math.max(1, container.clientWidth || 800) / Math.max(1, container.clientHeight || 560);
    this.camera = new THREE.PerspectiveCamera(38, aspect, 0.08, 45);
    this.camera.position.set(...views.overview.pos);

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.07;
    this.controls.target.set(...views.overview.target);
    this.controls.minDistance = 1.4;
    this.controls.maxDistance = 14;
    this.controls.maxPolarAngle = Math.PI * 0.49;
    this.controls.minPolarAngle = 0.12;
    this.controls.addEventListener('start', () => {
      this.camGoalPos = null;
      this.camGoalTarget = null;
    });

    this.resizeObserver = new ResizeObserver(() => this.handleResize());
    this.resizeObserver.observe(container);

    this.onVisibilityChange = () => {
      this.hidden = document.hidden;
      if (!this.hidden && !this.disposed) {
        this.lastFrameTime = performance.now();
      }
    };
    document.addEventListener('visibilitychange', this.onVisibilityChange);
  }

  protected startLoop(): void {
    this.lastFrameTime = performance.now();
    this.emitTelemetry(true);
    const loop = (now: number) => {
      if (this.disposed) return;
      this.rafId = requestAnimationFrame(loop);
      if (this.hidden) return;

      const rawDt = (now - this.lastFrameTime) / 1000;
      this.lastFrameTime = now;
      const dt = Math.min(0.05, Math.max(0.001, rawDt));

      if (!this.isPaused) {
        this.elapsed += dt;
        if (this.autoPlayStatus === 'running') {
          this.autoTimer += dt;
          this.onAutoPlayTick(this.autoTimer, dt);
        }
        this.onUpdate(dt, this.elapsed);
      }

      if (this.camGoalPos && this.camGoalTarget) {
        const k = 1 - Math.exp(-6.5 * dt);
        this.camera.position.lerp(this.camGoalPos, k);
        this.controls.target.lerp(this.camGoalTarget, k);
        if (
          this.camera.position.distanceTo(this.camGoalPos) < 0.015 &&
          this.controls.target.distanceTo(this.camGoalTarget) < 0.015
        ) {
          this.camGoalPos = null;
          this.camGoalTarget = null;
        }
      }

      this.controls.update();
      this.renderer.render(this.scene, this.camera);
      this.emitTelemetry(false);
    };
    this.rafId = requestAnimationFrame(loop);
  }

  private handleResize(): void {
    if (this.disposed) return;
    const w = Math.max(1, this.container.clientWidth || 800);
    const h = Math.max(1, this.container.clientHeight || 560);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  }

  protected emitTelemetry(force = false): void {
    const now = performance.now();
    if (!force && now - this.lastEmitTime < 100) return;
    this.lastEmitTime = now;
    this.onTelemetry(this.getTelemetry());
  }

  public abstract setStep(step: StepId, instant?: boolean): void;
  public abstract setParam(key: string, value: number | string | boolean): void;
  protected abstract onUpdate(dt: number, elapsed: number): void;
  protected abstract getTelemetry(): LabTelemetry;

  protected onAutoPlayTick(timer: number, _dt: number): void {
    if (timer < 3.6) {
      if (this.activeStep !== 'a') this.setStep('a');
    } else if (timer < 7.8) {
      if (this.activeStep !== 'b') this.setStep('b');
    } else if (timer < 12.2) {
      if (this.activeStep !== 'c') this.setStep('c');
    } else {
      this.autoPlayStatus = 'completed';
      this.emitTelemetry(true);
    }
  }

  public toggleAutoPlay(): void {
    if (this.autoPlayStatus === 'running') {
      this.autoPlayStatus = 'paused';
      this.emitTelemetry(true);
      return;
    }
    if (this.autoPlayStatus === 'paused') {
      this.isPaused = false;
      this.autoPlayStatus = 'running';
      this.emitTelemetry(true);
      return;
    }
    this.isPaused = false;
    this.autoTimer = 0;
    this.autoPlayStatus = 'running';
    this.setStep('a', true);
    this.setCameraPreset('overview');
    this.emitTelemetry(true);
  }

  public reset(): void {
    this.isPaused = false;
    this.autoPlayStatus = 'idle';
    this.autoTimer = 0;
    this.setStep('a', true);
    this.setCameraPreset('overview');
    this.emitTelemetry(true);
  }

  public setCameraPreset(preset: CameraPreset): void {
    const v = this.views[preset];
    this.camGoalPos = new THREE.Vector3(...v.pos);
    this.camGoalTarget = new THREE.Vector3(...v.target);
  }

  public captureSnapshot(maxWidth = 960): string | null {
    if (this.disposed) return null;
    return captureCanvasJpeg(this.renderer, this.scene, this.camera, maxWidth, 0.82);
  }

  public dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.rafId);
    this.resizeObserver.disconnect();
    document.removeEventListener('visibilitychange', this.onVisibilityChange);
    this.controls.dispose();
    disposeScene(this.scene);
    releaseRenderer(this.container);
  }
}
