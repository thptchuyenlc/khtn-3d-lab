import * as THREE from 'three';
import type { LabTelemetry, SceneController, StepId } from '../../types/science';
import { BaseLabScene } from '../rendererPool';
import { buildLabStage, buildRetortStand, glassMaterial, makeLabelSprite } from '../labEnvironment';

// ============================================================================
// 1. KHTN 6 — Bài 42: Biến dạng của lò xo (Hooke's Law)
// ============================================================================
class SpringHookeScene extends BaseLabScene {
  private massG = 200;
  private stiffness = 50; // N/m
  private curStretch = 0.04; // meters (visual scaled)
  private velocity = 0;

  private springMesh!: THREE.Mesh;
  private weightGroup!: THREE.Group;
  private pointerMesh!: THREE.Mesh;
  private forceArrow!: THREE.ArrowHelper;
  private weightDiscs: THREE.Mesh[] = [];

  private readonly topY = 3.05;
  private readonly naturalLenVisual = 0.95; // corresponds to 10 cm
  private readonly cmToWorld = 0.095;

  constructor(container: HTMLElement, onTelemetry: (t: LabTelemetry) => void) {
    super(
      container,
      onTelemetry,
      {
        overview: { pos: [0.4, 2.2, 5.8], target: [0.1, 1.65, 0] },
        closeup: { pos: [0.55, 1.55, 2.6], target: [0.15, 1.45, 0] },
        top: { pos: [0.2, 4.9, 2.4], target: [0.1, 1.5, 0] }
      },
      0x132033
    );

    buildLabStage(this.scene);
    this.scene.add(buildRetortStand(-0.75, 0));

    // Horizontal top arm
    const arm = new THREE.Mesh(
      new THREE.CylinderGeometry(0.032, 0.032, 1.45, 14),
      new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.25, metalness: 0.85 })
    );
    arm.rotation.z = Math.PI / 2;
    arm.position.set(-0.4, this.topY, 0);
    this.scene.add(arm);

    // Millimeter ruler beside spring
    const rulerCanvas = document.createElement('canvas');
    rulerCanvas.width = 128;
    rulerCanvas.height = 1024;
    const ctx = rulerCanvas.getContext('2d');
    if (ctx) {
      ctx.fillStyle = '#fef9c3';
      ctx.fillRect(0, 0, 128, 1024);
      ctx.fillStyle = '#0f172a';
      ctx.font = '700 22px "JetBrains Mono", monospace';
      for (let cm = 0; cm <= 24; cm++) {
        const y = 30 + (cm / 24) * 964;
        ctx.fillRect(0, y, 42, 3);
        if (cm % 2 === 0) ctx.fillText(`${cm}`, 48, y + 7);
        if (cm < 24) {
          ctx.fillRect(0, y + 964 / 48, 24, 2);
        }
      }
    }
    const rulerTex = new THREE.CanvasTexture(rulerCanvas);
    rulerTex.colorSpace = THREE.SRGBColorSpace;
    const ruler = new THREE.Mesh(
      new THREE.BoxGeometry(0.32, 2.4, 0.05),
      new THREE.MeshStandardMaterial({ map: rulerTex, roughness: 0.65 })
    );
    ruler.position.set(0.75, this.topY - 1.15, -0.05);
    ruler.castShadow = true;
    this.scene.add(ruler);

    const rulerLabel = makeLabelSprite('Thước (cm)', '#1e293b', '#f8fafc', 0.9);
    rulerLabel.position.set(0.75, this.topY + 0.22, 0);
    this.scene.add(rulerLabel);

    // Dynamic helical spring mesh
    this.springMesh = new THREE.Mesh(
      this.createHelixGeo(this.naturalLenVisual),
      new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.22, metalness: 0.92 })
    );
    this.springMesh.position.set(0.12, this.topY, 0);
    this.springMesh.castShadow = true;
    this.scene.add(this.springMesh);

    // Hanger + brass weights
    this.weightGroup = new THREE.Group();
    const hook = new THREE.Mesh(
      new THREE.CylinderGeometry(0.022, 0.022, 0.22, 12),
      new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.85, roughness: 0.3 })
    );
    hook.position.y = -0.11;
    this.weightGroup.add(hook);

    const pan = new THREE.Mesh(
      new THREE.CylinderGeometry(0.24, 0.24, 0.04, 24),
      new THREE.MeshStandardMaterial({ color: 0x64748b, metalness: 0.8, roughness: 0.3 })
    );
    pan.position.y = -0.22;
    this.weightGroup.add(pan);

    const brassMat = new THREE.MeshStandardMaterial({ color: 0xd97706, metalness: 0.78, roughness: 0.28 });
    for (let i = 0; i < 10; i++) {
      const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.062, 24), brassMat);
      disc.position.y = -0.255 - i * 0.066;
      disc.castShadow = true;
      this.weightGroup.add(disc);
      this.weightDiscs.push(disc);
    }

    // Horizontal red indicator needle pointing to ruler
    this.pointerMesh = new THREE.Mesh(
      new THREE.BoxGeometry(0.56, 0.028, 0.028),
      new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0x7f1d1d, emissiveIntensity: 0.35 })
    );
    this.pointerMesh.position.set(0.32, 0, 0);
    this.weightGroup.add(this.pointerMesh);

    this.scene.add(this.weightGroup);

    this.forceArrow = new THREE.ArrowHelper(
      new THREE.Vector3(0, -1, 0),
      new THREE.Vector3(-0.28, this.topY - 1.2, 0),
      0.5,
      0x38bdf8,
      0.16,
      0.1
    );
    this.scene.add(this.forceArrow);

    this.setStep('b', true);
    this.startLoop();
  }

  private createHelixGeo(length: number): THREE.TubeGeometry {
    const turns = 11;
    const pts: THREE.Vector3[] = [];
    const samples = 110;
    for (let i = 0; i <= samples; i++) {
      const t = i / samples;
      const angle = t * turns * Math.PI * 2;
      const radius = i < 4 || i > samples - 4 ? 0.02 : 0.14;
      pts.push(new THREE.Vector3(Math.cos(angle) * radius, -t * length, Math.sin(angle) * radius));
    }
    return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 110, 0.017, 8, false);
  }

  public setStep(step: StepId, instant = false): void {
    this.activeStep = step;
    this.stiffness = 50;
    this.massG = step === 'a' ? 0 : step === 'b' ? 200 : 400;
    if (instant) {
      this.curStretch = (this.massG * 0.01) / this.stiffness;
      this.velocity = 0;
    }
    this.emitTelemetry(true);
  }

  public setParam(key: string, value: number | string | boolean): void {
    this.autoPlayStatus = 'idle';
    if (key === 'massG' && typeof value === 'number') this.massG = value;
    if (key === 'stiffness' && typeof value === 'number') this.stiffness = value;
    this.activeStep = this.massG === 0 ? 'a' : this.massG <= 250 ? 'b' : 'c';
    this.emitTelemetry(true);
  }

  protected onUpdate(dt: number): void {
    const forceN = this.massG * 0.01;
    const targetStretchM = forceN / this.stiffness;

    // Damped spring harmonic oscillation
    const accel = (targetStretchM - this.curStretch) * 65 - this.velocity * 7.5;
    this.velocity += accel * dt;
    this.curStretch = Math.max(0, Math.min(0.14, this.curStretch + this.velocity * dt));

    const stretchCm = this.curStretch * 100;
    const visualLen = this.naturalLenVisual + stretchCm * this.cmToWorld;

    const oldGeo = this.springMesh.geometry;
    this.springMesh.geometry = this.createHelixGeo(visualLen);
    oldGeo.dispose();

    this.weightGroup.position.set(0.12, this.topY - visualLen, 0);

    const activeCount = Math.round(this.massG / 50);
    this.weightDiscs.forEach((d, idx) => {
      d.visible = idx < activeCount;
    });

    this.forceArrow.visible = forceN > 0.05;
    if (forceN > 0.05) {
      this.forceArrow.position.set(-0.28, this.topY - visualLen, 0);
      this.forceArrow.setLength(Math.min(1.15, 0.2 + forceN * 0.18), 0.16, 0.1);
    }
  }

  protected getTelemetry(): LabTelemetry {
    const forceN = this.massG * 0.01;
    const dlCm = (forceN / this.stiffness) * 100;
    const totalLen = 10 + dlCm;
    return {
      activeStep: this.activeStep,
      readoutValue: dlCm.toFixed(1).replace('.', ','),
      readoutUnit: 'cm (Δl)',
      readoutTone: dlCm > 6 ? 'orange' : dlCm > 0 ? 'blue' : 'teal',
      secondaryMetric: `P = ${forceN.toFixed(1).replace('.', ',')} N · l = ${totalLen.toFixed(1).replace('.', ',')} cm`,
      stateText: this.massG === 0 ? 'Chiều dài tự nhiên (l₀ = 10 cm)' : `Treo ${this.massG} g · k = ${this.stiffness} N/m`,
      statusSubtitle:
        this.massG === 0
          ? 'Chưa treo vật: lò xo có chiều dài tự nhiên $l_0 = 10\\text{ cm}$, độ dãn $\\Delta l = 0$.'
          : `Treo $m = ${this.massG}\\text{ g}$ ($P = ${forceN.toFixed(1)}\\text{ N}$): lò xo dãn $\\Delta l = ${dlCm.toFixed(1)}\\text{ cm}$ tỉ lệ thuận với trọng lượng.`,
      phaseIndex: this.activeStep === 'a' ? 1 : this.activeStep === 'b' ? 2 : 3,
      progress: Math.min(1, this.massG / 500),
      autoPlayStatus: this.autoPlayStatus,
      isPaused: this.isPaused,
      params: { massG: this.massG, stiffness: this.stiffness }
    };
  }
}

// ============================================================================
// 2. KHTN 7 — Bài 16: Phản xạ ánh sáng trên gương phẳng
// ============================================================================
class MirrorReflectionScene extends BaseLabScene {
  private angleDeg = 45;
  private curAngleDeg = 45;
  private showNormal = true;

  private laserPivot!: THREE.Group;
  private incidentRay!: THREE.Mesh;
  private reflectedRay!: THREE.Mesh;
  private normalLine!: THREE.Line;
  private incidentArc!: THREE.Mesh;
  private reflectedArc!: THREE.Mesh;

  constructor(container: HTMLElement, onTelemetry: (t: LabTelemetry) => void) {
    super(
      container,
      onTelemetry,
      {
        overview: { pos: [0, 2.35, 5.5], target: [0, 1.15, 0] },
        closeup: { pos: [0, 1.35, 2.8], target: [0, 0.9, 0] },
        top: { pos: [0, 5.2, 1.4], target: [0, 0.4, 0] }
      },
      0x0b1526
    );

    buildLabStage(this.scene, { benchColor: 0x334155, wallColor: 0x0f172a });

    // Semicircular protractor board
    const boardCanvas = document.createElement('canvas');
    boardCanvas.width = 1024;
    boardCanvas.height = 512;
    const ctx = boardCanvas.getContext('2d');
    if (ctx) {
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(0, 0, 1024, 512);
      const cx = 512;
      const cy = 490;
      const r = 430;
      ctx.strokeStyle = '#64748b';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(cx, cy, r, Math.PI, 0);
      ctx.stroke();
      ctx.fillStyle = '#e2e8f0';
      ctx.font = '700 22px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      for (let deg = -80; deg <= 80; deg += 10) {
        const rad = ((deg - 90) * Math.PI) / 180;
        const x1 = cx + Math.cos(rad) * (r - 24);
        const y1 = cy + Math.sin(rad) * (r - 24);
        const x2 = cx + Math.cos(rad) * r;
        const y2 = cy + Math.sin(rad) * r;
        ctx.strokeStyle = deg === 0 ? '#38bdf8' : '#94a3b8';
        ctx.lineWidth = deg === 0 ? 4 : 2;
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.stroke();
        const tx = cx + Math.cos(rad) * (r - 52);
        const ty = cy + Math.sin(rad) * (r - 52);
        ctx.fillText(`${Math.abs(deg)}°`, tx, ty + 8);
      }
    }
    const boardTex = new THREE.CanvasTexture(boardCanvas);
    boardTex.colorSpace = THREE.SRGBColorSpace;
    const board = new THREE.Mesh(
      new THREE.PlaneGeometry(4.8, 2.4),
      new THREE.MeshStandardMaterial({ map: boardTex, roughness: 0.75 })
    );
    board.position.set(0, 1.25, -0.18);
    this.scene.add(board);

    // Plane Mirror at y = 0.12
    const mirrorBase = new THREE.Mesh(
      new THREE.BoxGeometry(3.2, 0.1, 0.65),
      new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.4, metalness: 0.6 })
    );
    mirrorBase.position.set(0, 0.05, 0);
    this.scene.add(mirrorBase);

    const mirrorGlass = new THREE.Mesh(
      new THREE.BoxGeometry(3.05, 0.04, 0.58),
      new THREE.MeshStandardMaterial({ color: 0xe0f2fe, roughness: 0.05, metalness: 0.95 })
    );
    mirrorGlass.position.set(0, 0.12, 0);
    this.scene.add(mirrorGlass);

    // Dashed Normal Line IN
    const nGeo = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(0, 0.14, 0),
      new THREE.Vector3(0, 2.35, 0)
    ]);
    const nMat = new THREE.LineDashedMaterial({ color: 0x38bdf8, dashSize: 0.12, gapSize: 0.08 });
    this.normalLine = new THREE.Line(nGeo, nMat);
    this.normalLine.computeLineDistances();
    this.scene.add(this.normalLine);

    const nLabel = makeLabelSprite('Pháp tuyến IN', '#0284c7', '#ffffff', 0.95);
    nLabel.position.set(0, 2.52, 0);
    this.scene.add(nLabel);

    // Laser emitter pivot
    this.laserPivot = new THREE.Group();
    this.laserPivot.position.set(0, 0.14, 0);
    const emitter = new THREE.Mesh(
      new THREE.CylinderGeometry(0.08, 0.09, 0.42, 18),
      new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.75, roughness: 0.25 })
    );
    emitter.position.set(0, 2.25, 0);
    this.laserPivot.add(emitter);
    this.scene.add(this.laserPivot);

    // Glowing Laser Rays
    const rayGeo = new THREE.CylinderGeometry(0.024, 0.024, 2.35, 12);
    rayGeo.translate(0, 1.175, 0);
    this.incidentRay = new THREE.Mesh(
      rayGeo,
      new THREE.MeshStandardMaterial({ color: 0xf43f5e, emissive: 0xf43f5e, emissiveIntensity: 1.6 })
    );
    this.incidentRay.position.set(0, 0.14, 0);
    this.scene.add(this.incidentRay);

    this.reflectedRay = new THREE.Mesh(
      rayGeo.clone(),
      new THREE.MeshStandardMaterial({ color: 0x34d399, emissive: 0x10b981, emissiveIntensity: 1.6 })
    );
    this.reflectedRay.position.set(0, 0.14, 0);
    this.scene.add(this.reflectedRay);

    // Angle sector arcs
    this.incidentArc = new THREE.Mesh(
      new THREE.RingGeometry(0.55, 0.65, 24, 1, Math.PI / 2, Math.PI / 4),
      new THREE.MeshBasicMaterial({ color: 0xf43f5e, transparent: true, opacity: 0.5, side: THREE.DoubleSide })
    );
    this.incidentArc.position.set(0, 0.14, 0.02);
    this.scene.add(this.incidentArc);

    this.reflectedArc = new THREE.Mesh(
      new THREE.RingGeometry(0.55, 0.65, 24, 1, Math.PI / 4, Math.PI / 4),
      new THREE.MeshBasicMaterial({ color: 0x34d399, transparent: true, opacity: 0.5, side: THREE.DoubleSide })
    );
    this.reflectedArc.position.set(0, 0.14, 0.02);
    this.scene.add(this.reflectedArc);

    this.setStep('b', true);
    this.startLoop();
  }

  public setStep(step: StepId, instant = false): void {
    this.activeStep = step;
    this.angleDeg = step === 'a' ? 20 : step === 'b' ? 45 : 65;
    if (instant) this.curAngleDeg = this.angleDeg;
    this.emitTelemetry(true);
  }

  public setParam(key: string, value: number | string | boolean): void {
    this.autoPlayStatus = 'idle';
    if (key === 'angleDeg' && typeof value === 'number') this.angleDeg = value;
    if (key === 'showNormal' && typeof value === 'boolean') this.showNormal = value;
    this.activeStep = this.angleDeg < 33 ? 'a' : this.angleDeg <= 55 ? 'b' : 'c';
    this.emitTelemetry(true);
  }

  protected onUpdate(dt: number): void {
    this.curAngleDeg += (this.angleDeg - this.curAngleDeg) * (1 - Math.exp(-8 * dt));
    const rad = (this.curAngleDeg * Math.PI) / 180;
    this.laserPivot.rotation.z = rad;
    this.incidentRay.rotation.z = rad;
    this.reflectedRay.rotation.z = -rad;
    this.normalLine.visible = this.showNormal;

    const oldInc = this.incidentArc.geometry;
    this.incidentArc.geometry = new THREE.RingGeometry(0.55, 0.72, 24, 1, Math.PI / 2, rad);
    oldInc.dispose();

    const oldRef = this.reflectedArc.geometry;
    this.reflectedArc.geometry = new THREE.RingGeometry(0.55, 0.72, 24, 1, Math.PI / 2 - rad, rad);
    oldRef.dispose();
  }

  protected getTelemetry(): LabTelemetry {
    const a = Math.round(this.angleDeg);
    return {
      activeStep: this.activeStep,
      readoutValue: `${a}°`,
      readoutUnit: "i' = i",
      readoutTone: 'blue',
      secondaryMetric: `Góc hợp 2 tia: ${a * 2}° · Với gương: ${90 - a}°`,
      stateText: `Góc tới i = ${a}° · Góc phản xạ i' = ${a}°`,
      statusSubtitle: `Tia tới (đỏ) tạo góc $i = ${a}^\\circ$ với pháp tuyến → tia phản xạ (xanh) đối xứng đúng bằng $i' = ${a}^\\circ$.`,
      phaseIndex: this.activeStep === 'a' ? 1 : this.activeStep === 'b' ? 2 : 3,
      progress: (this.angleDeg - 10) / 70,
      autoPlayStatus: this.autoPlayStatus,
      isPaused: this.isPaused,
      params: { angleDeg: this.angleDeg, showNormal: this.showNormal }
    };
  }
}

// ============================================================================
// 3. KHTN 8 — Bài 17: Lực đẩy Archimedes
// ============================================================================
const METAL_SPEC: Record<string, { name: string; weightN: number; color: number }> = {
  al: { name: 'Nhôm (Al)', weightN: 2.7, color: 0xe2e8f0 },
  fe: { name: 'Sắt (Fe)', weightN: 7.8, color: 0x64748b },
  cu: { name: 'Đồng (Cu)', weightN: 8.9, color: 0xd97706 }
};

class ArchimedesScene extends BaseLabScene {
  private submergePct = 50;
  private curSubmerge = 50;
  private materialKey = 'fe';

  private blockMesh!: THREE.Mesh;
  private stringLine!: THREE.Mesh;
  private catchWater!: THREE.Mesh;
  private pourStream!: THREE.Mesh;
  private buoyArrow!: THREE.ArrowHelper;

  constructor(container: HTMLElement, onTelemetry: (t: LabTelemetry) => void) {
    super(
      container,
      onTelemetry,
      {
        overview: { pos: [0.3, 2.3, 5.7], target: [0.2, 1.35, 0] },
        closeup: { pos: [0.25, 1.25, 3.0], target: [0.15, 1.15, 0] },
        top: { pos: [0.2, 5.0, 2.2], target: [0.2, 1.0, 0] }
      },
      0x102033
    );

    buildLabStage(this.scene);
    this.scene.add(buildRetortStand(-1.25, 0));

    // Top support + dynamometer body
    const arm = new THREE.Mesh(
      new THREE.CylinderGeometry(0.03, 0.03, 1.3, 12),
      new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.85, roughness: 0.25 })
    );
    arm.rotation.z = Math.PI / 2;
    arm.position.set(-0.95, 3.2, 0);
    this.scene.add(arm);

    const dynamo = new THREE.Mesh(
      new THREE.BoxGeometry(0.24, 0.65, 0.16),
      new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.35, metalness: 0.2 })
    );
    dynamo.position.set(-0.35, 2.85, 0);
    dynamo.castShadow = true;
    this.scene.add(dynamo);

    const dLabel = makeLabelSprite('Lực kế (N)', '#0369a1', '#ffffff', 0.85);
    dLabel.position.set(-0.35, 3.45, 0);
    this.scene.add(dLabel);

    // Overflow beaker
    const mainGlass = new THREE.Mesh(new THREE.CylinderGeometry(0.58, 0.56, 1.35, 28, 1, true), glassMaterial(0.32));
    mainGlass.position.set(-0.35, 0.68, 0);
    this.scene.add(mainGlass);

    const mainWater = new THREE.Mesh(
      new THREE.CylinderGeometry(0.54, 0.52, 1.05, 28),
      new THREE.MeshPhysicalMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.52, roughness: 0.12 })
    );
    mainWater.position.set(-0.35, 0.54, 0);
    this.scene.add(mainWater);

    // Overflow spout tube
    const spout = new THREE.Mesh(
      new THREE.CylinderGeometry(0.045, 0.045, 0.62, 14),
      glassMaterial(0.45)
    );
    spout.rotation.z = -Math.PI * 0.38;
    spout.position.set(0.42, 0.96, 0);
    this.scene.add(spout);

    // Catch beaker on right
    const catchGlass = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.36, 0.9, 24, 1, true), glassMaterial(0.35));
    catchGlass.position.set(1.02, 0.45, 0);
    this.scene.add(catchGlass);

    this.catchWater = new THREE.Mesh(
      new THREE.CylinderGeometry(0.34, 0.33, 0.72, 24),
      new THREE.MeshPhysicalMaterial({ color: 0x0ea5e9, transparent: true, opacity: 0.65, roughness: 0.1 })
    );
    this.catchWater.position.set(1.02, 0.04, 0);
    this.scene.add(this.catchWater);

    const cLabel = makeLabelSprite('Cốc nước tràn', '#0f172a', '#bae6fd', 0.95);
    cLabel.position.set(1.02, 1.25, 0);
    this.scene.add(cLabel);

    // Pour stream
    this.pourStream = new THREE.Mesh(
      new THREE.CylinderGeometry(0.025, 0.032, 0.65, 10),
      new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.85 })
    );
    this.pourStream.position.set(0.84, 0.56, 0);
    this.pourStream.rotation.z = 0.25;
    this.pourStream.visible = false;
    this.scene.add(this.pourStream);

    // Metal block + string
    this.blockMesh = new THREE.Mesh(
      new THREE.BoxGeometry(0.42, 0.46, 0.42),
      new THREE.MeshStandardMaterial({ color: METAL_SPEC.fe.color, metalness: 0.82, roughness: 0.26 })
    );
    this.blockMesh.castShadow = true;
    this.scene.add(this.blockMesh);

    this.stringLine = new THREE.Mesh(
      new THREE.CylinderGeometry(0.012, 0.012, 1, 8),
      new THREE.MeshStandardMaterial({ color: 0xe2e8f0 })
    );
    this.scene.add(this.stringLine);

    this.buoyArrow = new THREE.ArrowHelper(
      new THREE.Vector3(0, 1, 0),
      new THREE.Vector3(-0.35, 0.45, 0.35),
      0.5,
      0x34d399,
      0.16,
      0.1
    );
    this.scene.add(this.buoyArrow);

    this.setStep('b', true);
    this.startLoop();
  }

  public setStep(step: StepId, instant = false): void {
    this.activeStep = step;
    this.submergePct = step === 'a' ? 0 : step === 'b' ? 50 : 100;
    if (instant) this.curSubmerge = this.submergePct;
    this.emitTelemetry(true);
  }

  public setParam(key: string, value: number | string | boolean): void {
    this.autoPlayStatus = 'idle';
    if (key === 'submergePct' && typeof value === 'number') this.submergePct = value;
    if (key === 'material' && typeof value === 'string' && METAL_SPEC[value]) {
      this.materialKey = value;
      (this.blockMesh.material as THREE.MeshStandardMaterial).color.setHex(METAL_SPEC[value].color);
    }
    this.activeStep = this.submergePct === 0 ? 'a' : this.submergePct < 100 ? 'b' : 'c';
    this.emitTelemetry(true);
  }

  protected onUpdate(dt: number): void {
    const prev = this.curSubmerge;
    this.curSubmerge += (this.submergePct - this.curSubmerge) * (1 - Math.exp(-5.5 * dt));

    const frac = this.curSubmerge / 100;
    const blockY = THREE.MathUtils.lerp(1.62, 0.65, frac);
    this.blockMesh.position.set(-0.35, blockY, 0);

    const topAttach = 2.52;
    const len = Math.max(0.05, topAttach - (blockY + 0.23));
    this.stringLine.scale.set(1, len, 1);
    this.stringLine.position.set(-0.35, blockY + 0.23 + len / 2, 0);

    const waterScaleY = Math.max(0.001, frac);
    this.catchWater.visible = frac > 0.02;
    this.catchWater.scale.set(1, waterScaleY, 1);
    this.catchWater.position.y = 0.03 + 0.36 * waterScaleY;

    this.pourStream.visible = this.curSubmerge > prev + 0.08 && frac > 0.03;

    this.buoyArrow.visible = frac > 0.04;
    if (frac > 0.04) {
      this.buoyArrow.position.set(-0.35, blockY - 0.15, 0.32);
      this.buoyArrow.setLength(0.22 + frac * 0.72, 0.16, 0.1);
    }
  }

  protected getTelemetry(): LabTelemetry {
    const spec = METAL_SPEC[this.materialKey] ?? METAL_SPEC.fe;
    const frac = this.submergePct / 100;
    const fa = 1.0 * frac;
    const apparent = spec.weightN - fa;
    const volMl = Math.round(100 * frac);
    return {
      activeStep: this.activeStep,
      readoutValue: fa.toFixed(2).replace('.', ','),
      readoutUnit: 'N (F_A)',
      readoutTone: frac >= 1 ? 'emerald' : frac > 0 ? 'blue' : 'teal',
      secondaryMetric: `Lực kế: ${apparent.toFixed(2).replace('.', ',')} N · Nước tràn: ${volMl} mL`,
      stateText: `${spec.name} · Ngập ${this.submergePct}%`,
      statusSubtitle:
        this.submergePct === 0
          ? `Vật ngoài không khí: trọng lượng $P = ${spec.weightN.toFixed(1)}\\text{ N}$, lực đẩy $F_A = 0\\text{ N}$.`
          : `Chiếm chỗ $${volMl}\\text{ cm}^3$ nước → nước tràn $${volMl}\\text{ mL}$, lực đẩy $F_A = ${fa.toFixed(2)}\\text{ N}$, số chỉ lực kế còn $${apparent.toFixed(2)}\\text{ N}$.`,
      phaseIndex: this.activeStep === 'a' ? 1 : this.activeStep === 'b' ? 2 : 3,
      progress: frac,
      autoPlayStatus: this.autoPlayStatus,
      isPaused: this.isPaused,
      params: { submergePct: this.submergePct, material: this.materialKey }
    };
  }
}

// ============================================================================
// 4. KHTN 8 — Bài 19: Đòn bẩy và Moment lực
// ============================================================================
class LeverMomentScene extends BaseLabScene {
  private f1 = 4;
  private d1 = 20;
  private f2 = 2;
  private d2 = 40;
  private tiltRad = 0;

  private beamGroup!: THREE.Group;
  private leftHanger!: THREE.Group;
  private rightHanger!: THREE.Group;
  private leftBlocks: THREE.Mesh[] = [];
  private rightBlocks: THREE.Mesh[] = [];
  private statusLamp!: THREE.Mesh;

  constructor(container: HTMLElement, onTelemetry: (t: LabTelemetry) => void) {
    super(
      container,
      onTelemetry,
      {
        overview: { pos: [0, 2.0, 5.6], target: [0, 1.25, 0] },
        closeup: { pos: [0, 1.5, 3.1], target: [0, 1.25, 0] },
        top: { pos: [0, 4.9, 1.6], target: [0, 1.2, 0] }
      },
      0x132033
    );

    buildLabStage(this.scene);

    // Fulcrum pedestal
    const base = new THREE.Mesh(
      new THREE.BoxGeometry(1.5, 0.14, 0.9),
      new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.6, roughness: 0.4 })
    );
    base.position.set(0, 0.07, 0);
    base.castShadow = true;
    this.scene.add(base);

    const pillar = new THREE.Mesh(
      new THREE.CylinderGeometry(0.11, 0.16, 1.45, 20),
      new THREE.MeshStandardMaterial({ color: 0x64748b, metalness: 0.7, roughness: 0.3 })
    );
    pillar.position.set(0, 0.85, 0);
    pillar.castShadow = true;
    this.scene.add(pillar);

    this.statusLamp = new THREE.Mesh(
      new THREE.SphereGeometry(0.11, 18, 18),
      new THREE.MeshStandardMaterial({ color: 0x10b981, emissive: 0x10b981, emissiveIntensity: 0.8 })
    );
    this.statusLamp.position.set(0, 1.85, 0);
    this.scene.add(this.statusLamp);

    // Pivoting beam
    this.beamGroup = new THREE.Group();
    this.beamGroup.position.set(0, 1.55, 0);

    const beam = new THREE.Mesh(
      new THREE.BoxGeometry(4.4, 0.12, 0.22),
      new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.55, roughness: 0.28 })
    );
    beam.castShadow = true;
    this.beamGroup.add(beam);

    // Tick notches every 5 cm (10..40 cm)
    const tickMat = new THREE.MeshStandardMaterial({ color: 0x0f172a });
    for (let cm = -40; cm <= 40; cm += 5) {
      const tick = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.15, 0.24), tickMat);
      tick.position.x = (cm / 40) * 2.0;
      this.beamGroup.add(tick);
    }

    // Left and right hangers
    this.leftHanger = new THREE.Group();
    this.rightHanger = new THREE.Group();
    const leftMat = new THREE.MeshStandardMaterial({ color: 0x2563eb, metalness: 0.35, roughness: 0.35 });
    const rightMat = new THREE.MeshStandardMaterial({ color: 0xea580c, metalness: 0.35, roughness: 0.35 });

    for (let i = 0; i < 6; i++) {
      const lb = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.085, 20), leftMat);
      lb.position.y = -0.22 - i * 0.095;
      lb.castShadow = true;
      this.leftHanger.add(lb);
      this.leftBlocks.push(lb);

      const rb = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.085, 20), rightMat);
      rb.position.y = -0.22 - i * 0.095;
      rb.castShadow = true;
      this.rightHanger.add(rb);
      this.rightBlocks.push(rb);
    }

    this.beamGroup.add(this.leftHanger, this.rightHanger);
    this.scene.add(this.beamGroup);

    this.setStep('b', true);
    this.startLoop();
  }

  public setStep(step: StepId, instant = false): void {
    this.activeStep = step;
    if (step === 'a') {
      this.f1 = 4;
      this.d1 = 20;
      this.f2 = 2;
      this.d2 = 20;
    } else if (step === 'b') {
      this.f1 = 4;
      this.d1 = 20;
      this.f2 = 2;
      this.d2 = 40;
    } else {
      this.f1 = 4;
      this.d1 = 20;
      this.f2 = 3;
      this.d2 = 40;
    }
    if (instant) {
      const dm = this.f1 * (this.d1 / 100) - this.f2 * (this.d2 / 100);
      this.tiltRad = THREE.MathUtils.clamp(dm * 0.36, -0.34, 0.34);
    }
    this.emitTelemetry(true);
  }

  public setParam(key: string, value: number | string | boolean): void {
    this.autoPlayStatus = 'idle';
    if (typeof value === 'number') {
      if (key === 'f1') this.f1 = value;
      if (key === 'd1') this.d1 = value;
      if (key === 'f2') this.f2 = value;
      if (key === 'd2') this.d2 = value;
    }
    const diff = this.f1 * this.d1 - this.f2 * this.d2;
    this.activeStep = Math.abs(diff) < 1 ? 'b' : diff > 0 ? 'a' : 'c';
    this.emitTelemetry(true);
  }

  protected onUpdate(dt: number): void {
    const m1 = this.f1 * (this.d1 / 100);
    const m2 = this.f2 * (this.d2 / 100);
    const dm = m1 - m2;
    const targetTilt = Math.abs(dm) < 0.005 ? 0 : THREE.MathUtils.clamp(dm * 0.42, -0.34, 0.34);
    this.tiltRad += (targetTilt - this.tiltRad) * (1 - Math.exp(-6.5 * dt));

    this.beamGroup.rotation.z = this.tiltRad;
    this.leftHanger.position.set(-(this.d1 / 40) * 2.0, -0.06, 0);
    this.rightHanger.position.set((this.d2 / 40) * 2.0, -0.06, 0);
    this.leftHanger.rotation.z = -this.tiltRad;
    this.rightHanger.rotation.z = -this.tiltRad;

    this.leftBlocks.forEach((b, i) => (b.visible = i < this.f1));
    this.rightBlocks.forEach((b, i) => (b.visible = i < this.f2));

    const balanced = Math.abs(dm) < 0.005;
    const mat = this.statusLamp.material as THREE.MeshStandardMaterial;
    mat.color.setHex(balanced ? 0x10b981 : 0xf59e0b);
    mat.emissive.setHex(balanced ? 0x10b981 : 0xf59e0b);
  }

  protected getTelemetry(): LabTelemetry {
    const m1 = this.f1 * (this.d1 / 100);
    const m2 = this.f2 * (this.d2 / 100);
    const dm = m1 - m2;
    const balanced = Math.abs(dm) < 0.005;
    return {
      activeStep: this.activeStep,
      readoutValue: `${dm >= 0 ? '+' : '−'}${Math.abs(dm).toFixed(2).replace('.', ',')}`,
      readoutUnit: 'N·m (ΔM)',
      readoutTone: balanced ? 'emerald' : 'amber',
      secondaryMetric: `M₁ = ${m1.toFixed(2).replace('.', ',')} · M₂ = ${m2.toFixed(2).replace('.', ',')} N·m`,
      stateText: balanced ? 'Đòn bẩy cân bằng nằm ngang' : dm > 0 ? 'Nghiêng sang trái (M₁ > M₂)' : 'Nghiêng sang phải (M₂ > M₁)',
      statusSubtitle: balanced
        ? `Cân bằng chính xác: $F_1 d_1 = ${m1.toFixed(2)}\\text{ N}\\cdot\\text{m} = F_2 d_2$.`
        : `Moment trái $M_1 = ${m1.toFixed(2)}\\text{ N}\\cdot\\text{m}$, moment phải $M_2 = ${m2.toFixed(2)}\\text{ N}\\cdot\\text{m}$ → thanh nghiêng về phía có moment lớn hơn.`,
      phaseIndex: this.activeStep === 'a' ? 1 : this.activeStep === 'b' ? 2 : 3,
      progress: balanced ? 0.5 : dm > 0 ? 0.18 : 0.88,
      autoPlayStatus: this.autoPlayStatus,
      isPaused: this.isPaused,
      params: { f1: this.f1, d1: this.d1, f2: this.f2, d2: this.d2 }
    };
  }
}

// ============================================================================
// 5. KHTN 9 — Bài 7: Lăng kính và Tán sắc ánh sáng
// ============================================================================
const SPECTRUM_COLORS = [0xef4444, 0xf97316, 0xfacc15, 0x22c55e, 0x3b82f6, 0x4f46e5, 0x9333ea];

class PrismDispersionScene extends BaseLabScene {
  private incidence = 48;
  private dispersion = 1.56;
  private incidentBeam!: THREE.Mesh;
  private spectralBeams: THREE.Mesh[] = [];
  private spectrumStripes: THREE.Mesh[] = [];

  constructor(container: HTMLElement, onTelemetry: (t: LabTelemetry) => void) {
    super(
      container,
      onTelemetry,
      {
        overview: { pos: [0.3, 2.25, 5.8], target: [0.3, 1.05, 0] },
        closeup: { pos: [0.2, 1.45, 2.8], target: [0.2, 1.05, 0] },
        top: { pos: [0.3, 5.4, 0.9], target: [0.3, 1.0, 0] }
      },
      0x090f1d
    );

    buildLabStage(this.scene, { benchColor: 0x1e293b, wallColor: 0x0b1120 });

    // Light source housing on left
    const lamp = new THREE.Mesh(
      new THREE.BoxGeometry(0.65, 0.42, 0.42),
      new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.65, roughness: 0.35 })
    );
    lamp.position.set(-2.6, 1.05, 0);
    lamp.castShadow = true;
    this.scene.add(lamp);

    // Equilateral glass prism
    const tri = new THREE.Shape();
    tri.moveTo(0, 0.88);
    tri.lineTo(-0.78, -0.48);
    tri.lineTo(0.78, -0.48);
    tri.closePath();

    const prismGeo = new THREE.ExtrudeGeometry(tri, { depth: 0.9, bevelEnabled: true, bevelSize: 0.02, bevelThickness: 0.02 });
    prismGeo.center();
    const prism = new THREE.Mesh(
      prismGeo,
      new THREE.MeshPhysicalMaterial({
        color: 0xe0f2fe,
        roughness: 0.06,
        transmission: 0.82,
        transparent: true,
        opacity: 0.55,
        ior: 1.56
      })
    );
    prism.position.set(-0.2, 0.95, 0);
    this.scene.add(prism);

    // Projection screen on right
    const screen = new THREE.Mesh(
      new THREE.BoxGeometry(0.12, 2.2, 1.5),
      new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.88 })
    );
    screen.position.set(2.85, 1.15, 0);
    screen.castShadow = true;
    this.scene.add(screen);

    const sLabel = makeLabelSprite('Màn hứng quang phổ', '#0f172a', '#f8fafc', 1.25);
    sLabel.position.set(2.85, 2.48, 0);
    this.scene.add(sLabel);

    // White incident beam
    this.incidentBeam = new THREE.Mesh(
      new THREE.CylinderGeometry(0.036, 0.036, 2.2, 12),
      new THREE.MeshBasicMaterial({ color: 0xffffff })
    );
    this.incidentBeam.rotation.z = Math.PI / 2;
    this.incidentBeam.position.set(-1.55, 1.05, 0);
    this.scene.add(this.incidentBeam);

    // 7 Spectral beams + illuminated stripes on screen
    for (let i = 0; i < 7; i++) {
      const c = SPECTRUM_COLORS[i];
      const beam = new THREE.Mesh(
        new THREE.CylinderGeometry(0.02, 0.036, 3.1, 10),
        new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.88 })
      );
      this.scene.add(beam);
      this.spectralBeams.push(beam);

      const stripe = new THREE.Mesh(
        new THREE.PlaneGeometry(0.85, 0.14),
        new THREE.MeshBasicMaterial({ color: c, side: THREE.DoubleSide })
      );
      stripe.rotation.y = -Math.PI / 2;
      stripe.position.set(2.78, 1.0, 0);
      this.scene.add(stripe);
      this.spectrumStripes.push(stripe);
    }

    this.setStep('b', true);
    this.startLoop();
  }

  public setStep(step: StepId, _instant = false): void {
    this.activeStep = step;
    if (step === 'a') {
      this.incidence = 35;
      this.dispersion = 1.48;
    } else if (step === 'b') {
      this.incidence = 48;
      this.dispersion = 1.56;
    } else {
      this.incidence = 56;
      this.dispersion = 1.72;
    }
    this.emitTelemetry(true);
  }

  public setParam(key: string, value: number | string | boolean): void {
    this.autoPlayStatus = 'idle';
    if (key === 'incidence' && typeof value === 'number') this.incidence = value;
    if (key === 'dispersion' && typeof value === 'number') this.dispersion = value;
    this.activeStep = this.dispersion > 1.64 ? 'c' : this.incidence < 40 ? 'a' : 'b';
    this.emitTelemetry(true);
  }

  protected onUpdate(): void {
    const start = new THREE.Vector3(0.18, 1.04, 0);
    const baseDrop = (this.dispersion - 1.38) * 1.15 + (this.incidence - 30) * 0.008;
    const spread = (this.dispersion - 1.32) * 1.45;

    for (let i = 0; i < 7; i++) {
      const frac = i / 6; // 0 = red (top), 1 = violet (bottom)
      const targetY = THREE.MathUtils.clamp(1.62 - baseDrop - frac * spread, 0.22, 2.05);
      const end = new THREE.Vector3(2.78, targetY, 0);
      const dir = new THREE.Vector3().subVectors(end, start);
      const len = dir.length();

      const beam = this.spectralBeams[i];
      beam.scale.set(1, len / 3.1, 1);
      beam.position.copy(start).addScaledVector(dir, 0.5);
      beam.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize());

      this.spectrumStripes[i].position.set(2.78, targetY, 0);
    }
  }

  protected getTelemetry(): LabTelemetry {
    const spreadDeg = ((this.dispersion - 1.32) * 14).toFixed(1).replace('.', ',');
    return {
      activeStep: this.activeStep,
      readoutValue: `${this.dispersion.toFixed(2).replace('.', ',')}`,
      readoutUnit: 'chiết suất n',
      readoutTone: 'blue',
      secondaryMetric: `Góc tới: ${this.incidence}° · Góc mở quang phổ: ${spreadDeg}°`,
      stateText: 'Tán sắc 7 màu: Đỏ → Cam → Vàng → Lục → Lam → Chàm → Tím',
      statusSubtitle: `Ánh sáng trắng qua lăng kính ($n = ${this.dispersion.toFixed(2)}$): tia đỏ lệch ít nhất, tia tím lệch mạnh nhất về phía đáy.`,
      phaseIndex: this.activeStep === 'a' ? 1 : this.activeStep === 'b' ? 2 : 3,
      progress: (this.dispersion - 1.45) / 0.3,
      autoPlayStatus: this.autoPlayStatus,
      isPaused: this.isPaused,
      params: { incidence: this.incidence, dispersion: this.dispersion }
    };
  }
}

// ============================================================================
// 6. KHTN 9 — Bài 11: Định luật Ohm & Mạch điện biến trở
// ============================================================================
class OhmCircuitScene extends BaseLabScene {
  private voltage = 6;
  private resistance = 15;
  private switchClosed = true;

  private sliderKnob!: THREE.Mesh;
  private switchBlade!: THREE.Mesh;
  private bulbGlass!: THREE.Mesh;
  private bulbLight!: THREE.PointLight;
  private ampNeedle!: THREE.Mesh;
  private voltNeedle!: THREE.Mesh;
  private electrons: THREE.Mesh[] = [];
  private wirePath!: THREE.CatmullRomCurve3;
  private chargePhase = 0;

  constructor(container: HTMLElement, onTelemetry: (t: LabTelemetry) => void) {
    super(
      container,
      onTelemetry,
      {
        overview: { pos: [0, 3.65, 6.25], target: [0, 0.4, 0] },
        closeup: { pos: [0.3, 2.05, 3.2], target: [0.2, 0.5, 0] },
        top: { pos: [0, 6.1, 0.9], target: [0, 0.2, 0] }
      },
      0x111c2e
    );

    buildLabStage(this.scene, { benchColor: 0xcbd5e1, wallColor: 0x0f172a });

    // Power Supply (left)
    const psu = new THREE.Mesh(
      new THREE.BoxGeometry(1.15, 0.65, 0.85),
      new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.4, metalness: 0.5 })
    );
    psu.position.set(-2.1, 0.33, 0.7);
    psu.castShadow = true;
    this.scene.add(psu);
    const psuLbl = makeLabelSprite('Nguồn DC (U)', '#1d4ed8', '#ffffff', 0.95);
    psuLbl.position.set(-2.1, 0.95, 0.7);
    this.scene.add(psuLbl);

    // Variable Rheostat (back center)
    const coil = new THREE.Mesh(
      new THREE.CylinderGeometry(0.22, 0.22, 1.9, 22),
      new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.35, metalness: 0.8 })
    );
    coil.rotation.z = Math.PI / 2;
    coil.position.set(0, 0.34, -0.95);
    coil.castShadow = true;
    this.scene.add(coil);

    this.sliderKnob = new THREE.Mesh(
      new THREE.BoxGeometry(0.24, 0.34, 0.34),
      new THREE.MeshStandardMaterial({ color: 0xea580c, roughness: 0.35 })
    );
    this.sliderKnob.position.set(0, 0.62, -0.95);
    this.scene.add(this.sliderKnob);
    const rLbl = makeLabelSprite('Biến trở (R)', '#c2410c', '#ffffff', 0.95);
    rLbl.position.set(0, 1.05, -0.95);
    this.scene.add(rLbl);

    // Light Bulb (right)
    const socket = new THREE.Mesh(
      new THREE.CylinderGeometry(0.28, 0.32, 0.24, 20),
      new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.6, roughness: 0.35 })
    );
    socket.position.set(2.1, 0.12, 0.65);
    this.scene.add(socket);

    this.bulbGlass = new THREE.Mesh(
      new THREE.SphereGeometry(0.32, 24, 24),
      new THREE.MeshStandardMaterial({
        color: 0xfef08a,
        emissive: 0xfacc15,
        emissiveIntensity: 0.5,
        roughness: 0.15,
        transparent: true,
        opacity: 0.92
      })
    );
    this.bulbGlass.position.set(2.1, 0.52, 0.65);
    this.scene.add(this.bulbGlass);

    this.bulbLight = new THREE.PointLight(0xfde047, 1.2, 5);
    this.bulbLight.position.set(2.1, 0.75, 0.65);
    this.scene.add(this.bulbLight);

    // Ammeter & Voltmeter analog dials (front)
    this.ampNeedle = this.createMeter(-0.7, 0.8, 'A (Ampe kế)', '#0f172a');
    this.voltNeedle = this.createMeter(0.7, 0.8, 'V (Vôn kế)', '#1e3a8a');

    // Knife Switch K (front center-left)
    const swBase = new THREE.Mesh(
      new THREE.BoxGeometry(0.55, 0.1, 0.35),
      new THREE.MeshStandardMaterial({ color: 0x334155 })
    );
    swBase.position.set(-2.1, 0.05, -0.75);
    this.scene.add(swBase);

    this.switchBlade = new THREE.Mesh(
      new THREE.BoxGeometry(0.42, 0.04, 0.06),
      new THREE.MeshStandardMaterial({ color: 0xf59e0b, metalness: 0.85, roughness: 0.2 })
    );
    this.switchBlade.position.set(-2.1, 0.16, -0.75);
    this.scene.add(this.switchBlade);

    // Circuit Loop Wire
    this.wirePath = new THREE.CatmullRomCurve3(
      [
        new THREE.Vector3(-2.1, 0.16, 0.7),
        new THREE.Vector3(-2.1, 0.16, -0.95),
        new THREE.Vector3(0, 0.16, -0.95),
        new THREE.Vector3(2.1, 0.16, -0.95),
        new THREE.Vector3(2.1, 0.16, 0.65),
        new THREE.Vector3(0.7, 0.16, 0.8),
        new THREE.Vector3(-0.7, 0.16, 0.8)
      ],
      true
    );
    const wire = new THREE.Mesh(
      new THREE.TubeGeometry(this.wirePath, 80, 0.025, 8, true),
      new THREE.MeshStandardMaterial({ color: 0xb45309, metalness: 0.8, roughness: 0.3 })
    );
    this.scene.add(wire);

    // Flowing charge carriers
    const eGeo = new THREE.SphereGeometry(0.052, 12, 12);
    const eMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
    for (let i = 0; i < 24; i++) {
      const m = new THREE.Mesh(eGeo, eMat);
      this.scene.add(m);
      this.electrons.push(m);
    }

    this.setStep('b', true);
    this.startLoop();
  }

  private createMeter(x: number, z: number, title: string, accent: string): THREE.Mesh {
    const body = new THREE.Mesh(
      new THREE.BoxGeometry(0.95, 0.68, 0.55),
      new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.4 })
    );
    body.position.set(x, 0.34, z);
    body.castShadow = true;
    this.scene.add(body);

    const dial = new THREE.Mesh(
      new THREE.CircleGeometry(0.24, 24, 0, Math.PI),
      new THREE.MeshBasicMaterial({ color: 0xe2e8f0 })
    );
    dial.position.set(x, 0.32, z + 0.285);
    this.scene.add(dial);

    const needle = new THREE.Mesh(
      new THREE.BoxGeometry(0.02, 0.22, 0.015),
      new THREE.MeshBasicMaterial({ color: 0xef4444 })
    );
    needle.geometry.translate(0, 0.11, 0);
    needle.position.set(x, 0.32, z + 0.295);
    this.scene.add(needle);

    const lbl = makeLabelSprite(title, accent, '#ffffff', 0.85);
    lbl.position.set(x, 0.9, z);
    this.scene.add(lbl);
    return needle;
  }

  public setStep(step: StepId, _instant = false): void {
    this.activeStep = step;
    this.switchClosed = true;
    if (step === 'a') {
      this.voltage = 3;
      this.resistance = 15;
    } else if (step === 'b') {
      this.voltage = 6;
      this.resistance = 15;
    } else {
      this.voltage = 9;
      this.resistance = 10;
    }
    this.emitTelemetry(true);
  }

  public setParam(key: string, value: number | string | boolean): void {
    this.autoPlayStatus = 'idle';
    if (key === 'voltage' && typeof value === 'number') this.voltage = value;
    if (key === 'resistance' && typeof value === 'number') this.resistance = value;
    if (key === 'switchClosed' && typeof value === 'boolean') this.switchClosed = value;
    const current = this.switchClosed ? this.voltage / this.resistance : 0;
    this.activeStep = current < 0.3 ? 'a' : current < 0.7 ? 'b' : 'c';
    this.emitTelemetry(true);
  }

  protected onUpdate(dt: number): void {
    const current = this.switchClosed ? this.voltage / this.resistance : 0;
    const power = this.switchClosed ? this.voltage * current : 0;

    // Rheostat slider X position
    const rFrac = (this.resistance - 5) / 45;
    this.sliderKnob.position.x = THREE.MathUtils.lerp(-0.82, 0.82, rFrac);

    // Switch K angle
    this.switchBlade.rotation.z = this.switchClosed ? 0 : 0.65;

    // Analog needles (-Math.PI/2.4 to +Math.PI/2.4)
    const ampAngle = Math.PI * 0.42 - Math.min(1, current / 1.5) * Math.PI * 0.84;
    const voltAngle = Math.PI * 0.42 - Math.min(1, (this.switchClosed ? this.voltage : 0) / 12) * Math.PI * 0.84;
    this.ampNeedle.rotation.z += (ampAngle - this.ampNeedle.rotation.z) * (1 - Math.exp(-8 * dt));
    this.voltNeedle.rotation.z += (voltAngle - this.voltNeedle.rotation.z) * (1 - Math.exp(-8 * dt));

    // Bulb glow proportional to power
    const glow = Math.min(3.0, power * 0.28);
    (this.bulbGlass.material as THREE.MeshStandardMaterial).emissiveIntensity = glow;
    this.bulbLight.intensity = glow * 1.4;

    // Animate charge flow
    this.chargePhase = (this.chargePhase + dt * current * 0.25) % 1;
    for (let i = 0; i < this.electrons.length; i++) {
      const m = this.electrons[i];
      m.visible = this.switchClosed && current > 0.01;
      const u = (i / this.electrons.length + this.chargePhase) % 1;
      this.wirePath.getPointAt(u, m.position);
    }
  }

  protected getTelemetry(): LabTelemetry {
    const current = this.switchClosed ? this.voltage / this.resistance : 0;
    const power = this.switchClosed ? this.voltage * current : 0;
    return {
      activeStep: this.activeStep,
      readoutValue: current.toFixed(2).replace('.', ','),
      readoutUnit: 'A (I)',
      readoutTone: current > 0.7 ? 'orange' : current > 0 ? 'blue' : 'teal',
      secondaryMetric: `U = ${this.voltage.toFixed(1).replace('.', ',')} V · R = ${this.resistance} Ω · P = ${power.toFixed(2).replace('.', ',')} W`,
      stateText: this.switchClosed ? 'Mạch kín — Dòng điện đang chạy' : 'Khóa K mở — Mạch ngắt (I = 0 A)',
      statusSubtitle: this.switchClosed
        ? `Theo định luật Ohm: $I = \\frac{U}{R} = \\frac{${this.voltage.toFixed(1)}}{${this.resistance}} = ${current.toFixed(2)}\\text{ A}$.`
        : 'Khóa K đang mở: không có dòng điện chạy qua mạch, bóng đèn tắt.',
      phaseIndex: this.activeStep === 'a' ? 1 : this.activeStep === 'b' ? 2 : 3,
      progress: Math.min(1, current / 1.2),
      autoPlayStatus: this.autoPlayStatus,
      isPaused: this.isPaused,
      params: { voltage: this.voltage, resistance: this.resistance, switchClosed: this.switchClosed }
    };
  }
}

export function createPhysicsScene(
  experimentId: string,
  container: HTMLElement,
  onTelemetry: (t: LabTelemetry) => void
): SceneController {
  switch (experimentId) {
    case 'khtn6-ly-lo-xo':
      return new SpringHookeScene(container, onTelemetry);
    case 'khtn7-ly-phan-xa-anh-sang':
      return new MirrorReflectionScene(container, onTelemetry);
    case 'khtn8-ly-archimedes':
      return new ArchimedesScene(container, onTelemetry);
    case 'khtn8-ly-don-bay':
      return new LeverMomentScene(container, onTelemetry);
    case 'khtn9-ly-lang-kinh':
      return new PrismDispersionScene(container, onTelemetry);
    case 'khtn9-ly-dinh-luat-ohm':
    default:
      return new OhmCircuitScene(container, onTelemetry);
  }
}
