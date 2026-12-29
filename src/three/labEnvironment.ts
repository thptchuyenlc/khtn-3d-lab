import * as THREE from 'three';

/**
 * Adds clean laboratory studio lighting and a realistic benchtop surface.
 * Uses responsive shadow map size (512 on mobile, 1024 on desktop).
 */
export function buildLabStage(
  scene: THREE.Scene,
  options: { benchColor?: number; wallColor?: number; showBench?: boolean } = {}
): THREE.Group {
  const group = new THREE.Group();
  const isMobile = typeof window !== 'undefined' && window.innerWidth < 768;

  const hemi = new THREE.HemisphereLight(0xf8fafc, 0x334155, 0.95);
  scene.add(hemi);

  const keyLight = new THREE.DirectionalLight(0xfffdf7, 1.85);
  keyLight.position.set(4.2, 6.8, 5.2);
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.set(isMobile ? 512 : 1024, isMobile ? 512 : 1024);
  keyLight.shadow.camera.near = 1;
  keyLight.shadow.camera.far = 20;
  keyLight.shadow.camera.left = -4.5;
  keyLight.shadow.camera.right = 4.5;
  keyLight.shadow.camera.top = 4.5;
  keyLight.shadow.camera.bottom = -1.5;
  keyLight.shadow.bias = -0.0005;
  scene.add(keyLight);

  const fillLight = new THREE.DirectionalLight(0xbae6fd, 0.75);
  fillLight.position.set(-4.5, 3.2, -3.0);
  scene.add(fillLight);

  if (options.showBench !== false) {
    // Procedural subtle slate-wood benchtop texture
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 512;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.fillStyle = '#e2e8f0';
      ctx.fillRect(0, 0, 512, 512);
      ctx.strokeStyle = 'rgba(15, 23, 42, 0.06)';
      ctx.lineWidth = 1;
      for (let i = 0; i <= 512; i += 32) {
        ctx.beginPath();
        ctx.moveTo(i, 0);
        ctx.lineTo(i, 512);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(0, i);
        ctx.lineTo(512, i);
        ctx.stroke();
      }
    }
    const benchTex = new THREE.CanvasTexture(canvas);
    benchTex.wrapS = THREE.RepeatWrapping;
    benchTex.wrapT = THREE.RepeatWrapping;
    benchTex.repeat.set(3, 2);

    const bench = new THREE.Mesh(
      new THREE.BoxGeometry(10.5, 0.24, 5.6),
      new THREE.MeshStandardMaterial({
        color: options.benchColor ?? 0xdce4ee,
        map: benchTex,
        roughness: 0.75,
        metalness: 0.05
      })
    );
    bench.position.set(0, -0.12, 0);
    bench.receiveShadow = true;
    group.add(bench);

    const edge = new THREE.Mesh(
      new THREE.BoxGeometry(10.56, 0.14, 0.09),
      new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.55, metalness: 0.15 })
    );
    edge.position.set(0, -0.17, 2.81);
    group.add(edge);

    const backWall = new THREE.Mesh(
      new THREE.PlaneGeometry(16, 8.5),
      new THREE.MeshStandardMaterial({
        color: options.wallColor ?? 0x1e293b,
        roughness: 0.92,
        metalness: 0.02
      })
    );
    backWall.position.set(0, 4.0, -2.85);
    backWall.receiveShadow = true;
    group.add(backWall);
  }

  scene.add(group);
  return group;
}

/** Creates a crisp canvas-textured 3D badge sprite that auto-sizes to fit any label without clipping. */
export function makeLabelSprite(
  text: string,
  bgColor = '#0f172a',
  textColor = '#f8fafc',
  scaleX = 1.15
): THREE.Sprite {
  const height = 96;
  const font = '700 30px "Be Vietnam Pro", system-ui, sans-serif';

  const canvas = document.createElement('canvas');
  canvas.height = height;
  const measureCtx = canvas.getContext('2d');
  let width = 384;
  if (measureCtx) {
    measureCtx.font = font;
    const textWidth = measureCtx.measureText(text).width;
    width = Math.max(384, Math.ceil(textWidth + 68));
  }
  canvas.width = width;

  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.clearRect(0, 0, width, height);
    ctx.fillStyle = bgColor;
    ctx.beginPath();
    ctx.roundRect(8, 12, width - 16, height - 24, 22);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.28)';
    ctx.lineWidth = 4;
    ctx.stroke();
    ctx.fillStyle = textColor;
    ctx.font = font;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, width / 2, height / 2 + 1);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false, depthWrite: false });
  const sprite = new THREE.Sprite(mat);
  sprite.renderOrder = 20;
  const heightWorld = scaleX * 0.25;
  sprite.scale.set(heightWorld * (width / height), heightWorld, 1);
  return sprite;
}

/** Creates a reusable metal retort stand with vertical rod and clamp arm. */
export function buildRetortStand(x = -1.1, z = 0): THREE.Group {
  const g = new THREE.Group();
  const baseMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.45, metalness: 0.7 });
  const rodMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.25, metalness: 0.85 });

  const base = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.1, 0.85), baseMat);
  base.position.set(x, 0.05, z);
  base.castShadow = true;
  base.receiveShadow = true;
  g.add(base);

  const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.038, 3.4, 16), rodMat);
  rod.position.set(x - 0.35, 1.75, z);
  rod.castShadow = true;
  g.add(rod);

  return g;
}

export function glassMaterial(opacity = 0.28, color = 0xe0f2fe): THREE.MeshPhysicalMaterial {
  return new THREE.MeshPhysicalMaterial({
    color,
    roughness: 0.08,
    metalness: 0.02,
    transparent: true,
    opacity,
    transmission: 0.65,
    ior: 1.48,
    side: THREE.DoubleSide,
    depthWrite: false
  });
}
