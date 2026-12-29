import * as THREE from 'three';
import type { LabTelemetry, SceneController, StepId } from '../../types/science';
import { BaseLabScene } from '../rendererPool';
import { buildLabStage, buildRetortStand, glassMaterial, makeLabelSprite } from '../labEnvironment';

// ============================================================================
// 7. KHTN 6 — Bài 10: Sự chuyển thể của nước (0 °C → 100 °C)
// ============================================================================
class WaterPhaseScene extends BaseLabScene {
  private flameOn = true;
  private heatPower = 70;
  private tempC = 0;
  private melt = 0;

  private flameOuter!: THREE.Mesh;
  private flameInner!: THREE.Mesh;
  private flameLight!: THREE.PointLight;
  private iceCubes: THREE.Mesh[] = [];
  private mercuryCol!: THREE.Mesh;
  private bubbles: { mesh: THREE.Mesh; speed: number; offset: number }[] = [];
  private steamPuffs: { mesh: THREE.Mesh; speed: number; offset: number }[] = [];

  constructor(container: HTMLElement, onTelemetry: (t: LabTelemetry) => void) {
    super(
      container,
      onTelemetry,
      {
        overview: { pos: [0.35, 2.35, 5.6], target: [0.1, 1.45, 0] },
        closeup: { pos: [0.35, 1.75, 2.5], target: [0.15, 1.55, 0] },
        top: { pos: [0.2, 4.9, 1.8], target: [0.1, 1.2, 0] }
      },
      0x132033
    );

    buildLabStage(this.scene);
    this.scene.add(buildRetortStand(-0.95, 0));

    // Tripod + wire gauze
    const metalMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.78, roughness: 0.35 });
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.032, 12, 32), metalMat);
    ring.rotation.x = Math.PI / 2;
    ring.position.set(0.15, 0.92, 0);
    this.scene.add(ring);

    for (let i = 0; i < 3; i++) {
      const a = (i * Math.PI * 2) / 3 + 0.4;
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 1.0, 10), metalMat);
      leg.position.set(0.15 + Math.cos(a) * 0.64, 0.46, Math.sin(a) * 0.64);
      leg.rotation.z = Math.cos(a) * 0.16;
      leg.rotation.x = -Math.sin(a) * 0.16;
      this.scene.add(leg);
    }

    const gauze = new THREE.Mesh(
      new THREE.BoxGeometry(1.28, 0.025, 1.28),
      new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.5, roughness: 0.6 })
    );
    gauze.position.set(0.15, 0.96, 0);
    this.scene.add(gauze);

    // Alcohol lamp beneath tripod
    const lampBody = new THREE.Mesh(
      new THREE.CylinderGeometry(0.28, 0.34, 0.42, 24),
      glassMaterial(0.45, 0xfef3c7)
    );
    lampBody.position.set(0.15, 0.21, 0);
    this.scene.add(lampBody);

    const lampNeck = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.1, 0.14, 16), metalMat);
    lampNeck.position.set(0.15, 0.48, 0);
    this.scene.add(lampNeck);

    this.flameOuter = new THREE.Mesh(
      new THREE.ConeGeometry(0.11, 0.36, 16),
      new THREE.MeshBasicMaterial({ color: 0xf97316, transparent: true, opacity: 0.85 })
    );
    this.flameOuter.position.set(0.15, 0.71, 0);
    this.scene.add(this.flameOuter);

    this.flameInner = new THREE.Mesh(
      new THREE.ConeGeometry(0.055, 0.22, 14),
      new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.92 })
    );
    this.flameInner.position.set(0.15, 0.65, 0);
    this.scene.add(this.flameInner);

    this.flameLight = new THREE.PointLight(0xfb923c, 1.8, 4.5);
    this.flameLight.position.set(0.15, 0.75, 0);
    this.scene.add(this.flameLight);

    // Glass beaker + water + ice cubes
    const beaker = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.52, 1.15, 28, 1, true), glassMaterial(0.3));
    beaker.position.set(0.15, 1.56, 0);
    this.scene.add(beaker);

    const water = new THREE.Mesh(
      new THREE.CylinderGeometry(0.51, 0.49, 0.78, 28),
      new THREE.MeshPhysicalMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.42, roughness: 0.1 })
    );
    water.position.set(0.15, 1.38, 0);
    this.scene.add(water);

    const iceMat = new THREE.MeshPhysicalMaterial({
      color: 0xe0f2fe,
      roughness: 0.15,
      transparent: true,
      opacity: 0.86
    });
    const iceOffsets = [
      [-0.18, 1.68, 0.12],
      [0.14, 1.7, -0.1],
      [-0.02, 1.66, -0.18],
      [0.2, 1.64, 0.16],
      [-0.14, 1.64, -0.02]
    ];
    for (const [x, y, z] of iceOffsets) {
      const cube = new THREE.Mesh(new THREE.BoxGeometry(0.21, 0.18, 0.21), iceMat);
      cube.position.set(0.15 + x, y, z);
      cube.rotation.set(x * 2, y, z * 3);
      this.scene.add(cube);
      this.iceCubes.push(cube);
    }

    // Thermometer held by retort stand
    const thermTube = new THREE.Mesh(
      new THREE.CylinderGeometry(0.036, 0.036, 1.9, 14),
      glassMaterial(0.45, 0xffffff)
    );
    thermTube.position.set(0.34, 2.15, 0);
    this.scene.add(thermTube);

    const bulb = new THREE.Mesh(
      new THREE.SphereGeometry(0.065, 16, 16),
      new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.2 })
    );
    bulb.position.set(0.34, 1.22, 0);
    this.scene.add(bulb);

    const mercGeo = new THREE.CylinderGeometry(0.015, 0.015, 1.5, 10);
    mercGeo.translate(0, 0.75, 0);
    this.mercuryCol = new THREE.Mesh(mercGeo, new THREE.MeshBasicMaterial({ color: 0xef4444 }));
    this.mercuryCol.position.set(0.34, 1.24, 0);
    this.scene.add(this.mercuryCol);

    // Boiling bubbles + rising steam puffs
    const bGeo = new THREE.SphereGeometry(0.032, 10, 10);
    const bMat = new THREE.MeshBasicMaterial({ color: 0xe0f2fe, transparent: true, opacity: 0.75 });
    for (let i = 0; i < 22; i++) {
      const m = new THREE.Mesh(bGeo, bMat);
      this.scene.add(m);
      this.bubbles.push({ mesh: m, speed: 0.8 + (i % 5) * 0.25, offset: i * 0.37 });
    }

    const sGeo = new THREE.SphereGeometry(0.11, 12, 12);
    const sMat = new THREE.MeshBasicMaterial({ color: 0xf1f5f9, transparent: true, opacity: 0.3 });
    for (let i = 0; i < 12; i++) {
      const m = new THREE.Mesh(sGeo, sMat);
      this.scene.add(m);
      this.steamPuffs.push({ mesh: m, speed: 0.55 + (i % 4) * 0.16, offset: i * 0.5 });
    }

    this.setStep('a', true);
    this.startLoop();
  }

  public setStep(step: StepId, instant = false): void {
    this.activeStep = step;
    if (step === 'a') {
      this.flameOn = false;
      if (instant) {
        this.tempC = 0;
        this.melt = 0;
      }
    } else if (step === 'b') {
      this.flameOn = true;
      if (instant) {
        this.tempC = 45;
        this.melt = 1;
      }
    } else {
      this.flameOn = true;
      if (instant) {
        this.tempC = 100;
        this.melt = 1;
      }
    }
    this.emitTelemetry(true);
  }

  public setParam(key: string, value: number | string | boolean): void {
    this.autoPlayStatus = 'idle';
    if (key === 'flameOn' && typeof value === 'boolean') this.flameOn = value;
    if (key === 'heatPower' && typeof value === 'number') this.heatPower = value;
    this.emitTelemetry(true);
  }

  protected onUpdate(dt: number, elapsed: number): void {
    const rate = (this.heatPower / 70) * dt;
    if (this.flameOn) {
      if (this.melt < 1) {
        this.melt = Math.min(1, this.melt + rate * 0.28);
        this.tempC = this.melt * 4;
      } else {
        this.tempC = Math.min(100, this.tempC + rate * 14);
      }
    } else {
      this.tempC = Math.max(this.melt < 1 ? 0 : 25, this.tempC - dt * 5.5);
    }

    this.activeStep = this.tempC >= 95 ? 'c' : this.melt >= 0.9 ? 'b' : 'a';

    // Flame flicker
    const flicker = 0.92 + Math.sin(elapsed * 26) * 0.1;
    const pScale = 0.6 + (this.heatPower / 100) * 0.55;
    this.flameOuter.visible = this.flameOn;
    this.flameInner.visible = this.flameOn;
    this.flameOuter.scale.set(pScale, pScale * flicker, pScale);
    this.flameInner.scale.set(pScale, pScale * flicker, pScale);
    this.flameLight.intensity = this.flameOn ? 1.8 * pScale * flicker : 0;

    // Ice cubes shrink & float
    const iceScale = Math.max(0.001, 1 - this.melt);
    this.iceCubes.forEach((c, i) => {
      c.visible = this.melt < 0.99;
      c.scale.setScalar(iceScale);
      c.position.y = 1.66 + Math.sin(elapsed * 2 + i) * 0.015;
    });

    // Mercury column height
    const mFrac = Math.max(0.06, (this.tempC + 5) / 110);
    this.mercuryCol.scale.set(1, mFrac, 1);

    // Bubbles & Steam when near boiling
    const boil = Math.max(0, (this.tempC - 70) / 30);
    for (let i = 0; i < this.bubbles.length; i++) {
      const b = this.bubbles[i];
      b.mesh.visible = boil > 0.05;
      if (b.mesh.visible) {
        const cycle = (elapsed * b.speed * (0.5 + boil) + b.offset) % 1;
        const angle = i * 2.3;
        const rad = 0.08 + ((i * 19) % 10) * 0.036;
        b.mesh.position.set(0.15 + Math.cos(angle) * rad, 1.02 + cycle * 0.74, Math.sin(angle) * rad);
        b.mesh.scale.setScalar(0.5 + cycle * 0.9 * boil);
      }
    }

    for (let i = 0; i < this.steamPuffs.length; i++) {
      const s = this.steamPuffs[i];
      s.mesh.visible = boil > 0.25;
      if (s.mesh.visible) {
        const cycle = (elapsed * s.speed + s.offset) % 1;
        s.mesh.position.set(
          0.15 + Math.sin(elapsed + i) * 0.18 * cycle,
          2.0 + cycle * 1.45,
          Math.cos(elapsed * 0.8 + i) * 0.16 * cycle
        );
        s.mesh.scale.setScalar((0.5 + cycle * 1.6) * boil);
      }
    }
  }

  protected getTelemetry(): LabTelemetry {
    const stateText =
      this.tempC >= 98
        ? 'Lỏng ↔ Hơi (Đang sôi mạnh)'
        : this.melt < 0.95
          ? 'Rắn → Lỏng (Đang nóng chảy)'
          : 'Thể lỏng (Đang tăng nhiệt)';
    return {
      activeStep: this.activeStep,
      readoutValue: this.tempC.toFixed(1).replace('.', ','),
      readoutUnit: '°C',
      readoutTone: this.tempC >= 90 ? 'orange' : this.tempC >= 20 ? 'amber' : 'blue',
      secondaryMetric: this.flameOn ? `Đèn cồn: Bật (${this.heatPower}%)` : 'Đèn cồn: Tắt',
      stateText,
      statusSubtitle:
        this.tempC >= 98
          ? 'Nước sôi mạnh ở $100^\\circ\\text{C}$, chuyển sang thể hơi (biến đổi vật lí, không sinh chất mới).'
          : this.melt < 0.95
            ? 'Nước đá hấp thụ nhiệt ở $0^\\circ\\text{C}$ và tan dần thành nước lỏng.'
            : `Nước ở thể lỏng đang nóng dần lên ($${this.tempC.toFixed(1)}^\\circ\\text{C}$).`,
      phaseIndex: this.activeStep === 'a' ? 1 : this.activeStep === 'b' ? 2 : 3,
      progress: this.tempC / 100,
      autoPlayStatus: this.autoPlayStatus,
      isPaused: this.isPaused,
      params: { flameOn: this.flameOn, heatPower: this.heatPower }
    };
  }
}

// ============================================================================
// 8. KHTN 7 — Bài 2: Mô hình nguyên tử Rutherford–Bohr
// ============================================================================
const ELEMENTS: Record<string, { name: string; z: number; n: number; shells: number[] }> = {
  H: { name: 'Hydrogen', z: 1, n: 0, shells: [1] },
  He: { name: 'Helium', z: 2, n: 2, shells: [2] },
  Li: { name: 'Lithium', z: 3, n: 4, shells: [2, 1] },
  C: { name: 'Carbon', z: 6, n: 6, shells: [2, 4] },
  N: { name: 'Nitrogen', z: 7, n: 7, shells: [2, 5] },
  O: { name: 'Oxygen', z: 8, n: 8, shells: [2, 6] },
  Na: { name: 'Sodium', z: 11, n: 12, shells: [2, 8, 1] },
  Cl: { name: 'Chlorine', z: 17, n: 18, shells: [2, 8, 7] }
};

class BohrAtomScene extends BaseLabScene {
  private elementKey = 'O';
  private orbitSpeed = 1.0;
  private atomGroup!: THREE.Group;
  private nucleusGroup!: THREE.Group;
  private electronEntries: { mesh: THREE.Mesh; radius: number; phase: number; speed: number; tiltX: number; tiltZ: number }[] = [];

  constructor(container: HTMLElement, onTelemetry: (t: LabTelemetry) => void) {
    super(
      container,
      onTelemetry,
      {
        overview: { pos: [0, 1.8, 5.8], target: [0, 0, 0] },
        closeup: { pos: [0, 0.9, 3.0], target: [0, 0, 0] },
        top: { pos: [0, 6.0, 0.6], target: [0, 0, 0] }
      },
      0x0b1324
    );

    buildLabStage(this.scene, { showBench: false });
    this.atomGroup = new THREE.Group();
    this.scene.add(this.atomGroup);
    this.rebuildAtom('O');
    this.setStep('b', true);
    this.startLoop();
  }

  private clearAtomGroup(): void {
    this.atomGroup.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        obj.geometry.dispose();
        (obj.material as THREE.Material).dispose();
      }
    });
    this.atomGroup.clear();
    this.electronEntries = [];
  }

  private rebuildAtom(key: string): void {
    this.clearAtomGroup();
    const el = ELEMENTS[key] ?? ELEMENTS.O;

    // Nucleus cluster
    this.nucleusGroup = new THREE.Group();
    const totalNuc = el.z + el.n;
    const pMat = new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.25, metalness: 0.15 });
    const nMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.35, metalness: 0.25 });
    const nucGeo = new THREE.SphereGeometry(0.145, 16, 16);

    for (let i = 0; i < totalNuc; i++) {
      const isProton = i % 2 === 0 ? i / 2 < el.z : (i - 1) / 2 >= el.n;
      const phi = Math.acos(1 - (2 * (i + 0.5)) / Math.max(1, totalNuc));
      const theta = Math.PI * (1 + Math.sqrt(5)) * i;
      const r = totalNuc === 1 ? 0 : 0.13 + Math.cbrt(totalNuc) * 0.085;
      const m = new THREE.Mesh(nucGeo, isProton ? pMat : nMat);
      m.position.set(r * Math.sin(phi) * Math.cos(theta), r * Math.cos(phi), r * Math.sin(phi) * Math.sin(theta));
      this.nucleusGroup.add(m);
    }
    this.atomGroup.add(this.nucleusGroup);

    // Electron shells K, L, M
    const shellRadii = [1.05, 1.72, 2.38];
    const shellTilts: [number, number][] = [
      [0.25, 0.12],
      [-0.38, 0.22],
      [0.45, -0.3]
    ];
    const eGeo = new THREE.SphereGeometry(0.09, 16, 16);
    const eMat = new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0284c7,
      emissiveIntensity: 0.9,
      roughness: 0.15
    });

    el.shells.forEach((count, shellIdx) => {
      const radius = shellRadii[shellIdx] ?? 2.4;
      const [tiltX, tiltZ] = shellTilts[shellIdx] ?? [0, 0];

      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(radius, 0.015, 10, 72),
        new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.42 })
      );
      ring.rotation.set(Math.PI / 2 + tiltX, 0, tiltZ);
      this.atomGroup.add(ring);

      for (let eIdx = 0; eIdx < count; eIdx++) {
        const em = new THREE.Mesh(eGeo, eMat);
        this.atomGroup.add(em);
        this.electronEntries.push({
          mesh: em,
          radius,
          phase: (eIdx / count) * Math.PI * 2,
          speed: (1.7 - shellIdx * 0.35) * (shellIdx % 2 === 0 ? 1 : -1),
          tiltX,
          tiltZ
        });
      }
    });
  }

  public setStep(step: StepId, _instant = false): void {
    this.activeStep = step;
    this.elementKey = step === 'a' ? 'C' : step === 'b' ? 'O' : 'Na';
    this.rebuildAtom(this.elementKey);
    this.emitTelemetry(true);
  }

  public setParam(key: string, value: number | string | boolean): void {
    this.autoPlayStatus = 'idle';
    if (key === 'element' && typeof value === 'string' && ELEMENTS[value]) {
      this.elementKey = value;
      this.rebuildAtom(value);
      const z = ELEMENTS[value].z;
      this.activeStep = z <= 6 ? 'a' : z <= 8 ? 'b' : 'c';
    }
    if (key === 'orbitSpeed' && typeof value === 'number') this.orbitSpeed = value;
    this.emitTelemetry(true);
  }

  protected onUpdate(dt: number, elapsed: number): void {
    this.nucleusGroup.rotation.y += dt * 0.45;
    this.nucleusGroup.rotation.x = Math.sin(elapsed * 1.4) * 0.15;

    const euler = new THREE.Euler();
    for (const e of this.electronEntries) {
      const angle = e.phase + elapsed * e.speed * this.orbitSpeed;
      const v = new THREE.Vector3(Math.cos(angle) * e.radius, 0, Math.sin(angle) * e.radius);
      euler.set(e.tiltX, 0, e.tiltZ);
      v.applyEuler(euler);
      e.mesh.position.copy(v);
    }
  }

  protected getTelemetry(): LabTelemetry {
    const el = ELEMENTS[this.elementKey] ?? ELEMENTS.O;
    return {
      activeStep: this.activeStep,
      readoutValue: `Z = ${el.z}`,
      readoutUnit: `${this.elementKey} (${el.name})`,
      readoutTone: 'orange',
      secondaryMetric: `${el.z}p · ${el.n}n · ${el.z}e | Lớp: ${el.shells.join(' / ')}`,
      stateText: `${el.shells.length} lớp electron · Lớp ngoài cùng ${el.shells[el.shells.length - 1]}e`,
      statusSubtitle: `Nguyên tử ${el.name} ($Z = ${el.z}$): hạt nhân mang điện tích $+${el.z}$, phân bố electron theo lớp là $${el.shells.join(',\\,')}$.`,
      phaseIndex: this.activeStep === 'a' ? 1 : this.activeStep === 'b' ? 2 : 3,
      progress: el.z / 17,
      autoPlayStatus: this.autoPlayStatus,
      isPaused: this.isPaused,
      params: { element: this.elementKey, orbitSpeed: this.orbitSpeed }
    };
  }
}

// ============================================================================
// 9. KHTN 8 — Bài 5: Định luật bảo toàn khối lượng (BaCl2 + Na2SO4)
// ============================================================================
class MassConservationScene extends BaseLabScene {
  private pourProgress = 0;
  private curPour = 0;

  private beaker1Group!: THREE.Group;
  private liq1!: THREE.Mesh;
  private liq2!: THREE.Mesh;
  private pourStream!: THREE.Mesh;
  private precipLayer!: THREE.Mesh;
  private precipParticles: THREE.Mesh[] = [];

  constructor(container: HTMLElement, onTelemetry: (t: LabTelemetry) => void) {
    super(
      container,
      onTelemetry,
      {
        overview: { pos: [0.1, 2.2, 5.2], target: [0, 1.05, 0] },
        closeup: { pos: [0.25, 1.35, 2.7], target: [0.3, 0.9, 0] },
        top: { pos: [0, 4.9, 1.8], target: [0, 0.7, 0] }
      },
      0x132033
    );

    buildLabStage(this.scene);

    // Digital Scale body
    const scaleBody = new THREE.Mesh(
      new THREE.BoxGeometry(2.65, 0.36, 1.75),
      new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.4, metalness: 0.15 })
    );
    scaleBody.position.set(0, 0.18, 0);
    scaleBody.castShadow = true;
    this.scene.add(scaleBody);

    const pan = new THREE.Mesh(
      new THREE.BoxGeometry(2.35, 0.06, 1.3),
      new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.22, metalness: 0.85 })
    );
    pan.position.set(0, 0.39, -0.08);
    this.scene.add(pan);

    // Crisp LCD screen reading "185.4 g"
    const lcdCanvas = document.createElement('canvas');
    lcdCanvas.width = 512;
    lcdCanvas.height = 128;
    const ctx = lcdCanvas.getContext('2d');
    if (ctx) {
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(0, 0, 512, 128);
      ctx.fillStyle = '#34d399';
      ctx.font = '700 72px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('185.4 g', 256, 66);
    }
    const lcdTex = new THREE.CanvasTexture(lcdCanvas);
    lcdTex.colorSpace = THREE.SRGBColorSpace;
    const lcd = new THREE.Mesh(new THREE.PlaneGeometry(1.15, 0.28), new THREE.MeshBasicMaterial({ map: lcdTex }));
    lcd.position.set(0, 0.2, 0.885);
    this.scene.add(lcd);

    // Beaker 1 (BaCl2 - tilts and pours into Beaker 2)
    this.beaker1Group = new THREE.Group();
    const g1 = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.36, 0.92, 24, 1, true), glassMaterial(0.32));
    g1.position.y = 0.46;
    this.beaker1Group.add(g1);

    const l1Geo = new THREE.CylinderGeometry(0.34, 0.33, 0.52, 24);
    l1Geo.translate(0, 0.26, 0);
    this.liq1 = new THREE.Mesh(
      l1Geo,
      new THREE.MeshPhysicalMaterial({ color: 0xbae6fd, transparent: true, opacity: 0.55, roughness: 0.1 })
    );
    this.liq1.position.y = 0.03;
    this.beaker1Group.add(this.liq1);
    this.beaker1Group.position.set(-0.62, 0.42, -0.05);
    this.scene.add(this.beaker1Group);

    // Beaker 2 (Na2SO4 → BaSO4 white precipitate)
    const g2 = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.4, 1.0, 24, 1, true), glassMaterial(0.32));
    g2.position.set(0.55, 0.92, -0.05);
    this.scene.add(g2);

    const l2Geo = new THREE.CylinderGeometry(0.38, 0.37, 0.46, 24);
    l2Geo.translate(0, 0.23, 0);
    this.liq2 = new THREE.Mesh(
      l2Geo,
      new THREE.MeshPhysicalMaterial({ color: 0xbae6fd, transparent: true, opacity: 0.52, roughness: 0.12 })
    );
    this.liq2.position.set(0.55, 0.44, -0.05);
    this.scene.add(this.liq2);

    this.precipLayer = new THREE.Mesh(
      new THREE.CylinderGeometry(0.37, 0.37, 0.12, 24),
      new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.9 })
    );
    this.precipLayer.position.set(0.55, 0.49, -0.05);
    this.precipLayer.visible = false;
    this.scene.add(this.precipLayer);

    // Suspended precipitate flakes
    const pGeo = new THREE.SphereGeometry(0.03, 8, 8);
    const pMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.9 });
    for (let i = 0; i < 34; i++) {
      const m = new THREE.Mesh(pGeo, pMat);
      m.visible = false;
      this.scene.add(m);
      this.precipParticles.push(m);
    }

    this.pourStream = new THREE.Mesh(
      new THREE.CylinderGeometry(0.025, 0.03, 0.72, 10),
      new THREE.MeshBasicMaterial({ color: 0xe0f2fe, transparent: true, opacity: 0.8 })
    );
    this.pourStream.position.set(0.4, 1.38, -0.05);
    this.pourStream.visible = false;
    this.scene.add(this.pourStream);

    const lbl1 = makeLabelSprite('BaCl₂ (dd)', '#0369a1', '#ffffff', 0.85);
    lbl1.position.set(-0.65, 1.62, -0.05);
    this.scene.add(lbl1);

    const lbl2 = makeLabelSprite('Na₂SO₄ → BaSO₄↓', '#c2410c', '#ffffff', 1.15);
    lbl2.position.set(0.62, 1.68, -0.05);
    this.scene.add(lbl2);

    this.setStep('a', true);
    this.startLoop();
  }

  public setStep(step: StepId, instant = false): void {
    this.activeStep = step;
    this.pourProgress = step === 'a' ? 0 : step === 'b' ? 52 : 100;
    if (instant) this.curPour = this.pourProgress;
    this.emitTelemetry(true);
  }

  public setParam(key: string, value: number | string | boolean): void {
    this.autoPlayStatus = 'idle';
    if (key === 'pourProgress' && typeof value === 'number') this.pourProgress = value;
    this.activeStep = this.pourProgress < 15 ? 'a' : this.pourProgress < 80 ? 'b' : 'c';
    this.emitTelemetry(true);
  }

  protected onUpdate(dt: number, elapsed: number): void {
    this.curPour += (this.pourProgress - this.curPour) * (1 - Math.exp(-5 * dt));
    const p = this.curPour / 100;

    // Beaker 1 lifts, pours (0.15..0.7), then returns onto scale pan (0.7..1.0)
    let x = -0.62;
    let y = 0.42;
    let rotZ = 0;
    let pouring = false;
    if (p > 0.05 && p < 0.72) {
      const k = Math.sin(Math.min(1, (p - 0.05) / 0.67) * Math.PI);
      x = THREE.MathUtils.lerp(-0.62, 0.08, k);
      y = THREE.MathUtils.lerp(0.42, 1.55, k);
      rotZ = -k * 1.18;
      pouring = p > 0.2 && p < 0.65;
    }
    this.beaker1Group.position.set(x, y, -0.05);
    this.beaker1Group.rotation.z = rotZ;

    const transferred = THREE.MathUtils.clamp((p - 0.18) / 0.5, 0, 1);
    this.liq1.scale.y = Math.max(0.001, 1 - transferred);
    this.liq1.visible = transferred < 0.98;
    this.pourStream.visible = pouring;

    // Beaker 2 volume increases & turns cloudy white
    this.liq2.scale.y = 1 + transferred * 0.85;
    const mat2 = this.liq2.material as THREE.MeshPhysicalMaterial;
    mat2.color.setRGB(
      THREE.MathUtils.lerp(0.73, 0.97, transferred),
      THREE.MathUtils.lerp(0.9, 0.98, transferred),
      THREE.MathUtils.lerp(0.99, 1.0, transferred)
    );
    mat2.opacity = THREE.MathUtils.lerp(0.52, 0.88, transferred);

    // Settling white precipitate layer
    const settle = THREE.MathUtils.clamp((p - 0.55) / 0.45, 0, 1);
    this.precipLayer.visible = settle > 0.05;
    this.precipLayer.scale.y = Math.max(0.05, settle * 1.35);

    this.precipParticles.forEach((m, i) => {
      m.visible = transferred > 0.1;
      if (m.visible) {
        const a = i * 1.9 + elapsed * 0.6;
        const r = 0.06 + ((i * 13) % 10) * 0.028;
        const maxH = THREE.MathUtils.lerp(0.75, 0.18, settle);
        const h = ((i * 0.13 + (1 - settle) * Math.sin(elapsed + i) * 0.1) % maxH) + 0.48;
        m.position.set(0.55 + Math.cos(a) * r, h, -0.05 + Math.sin(a) * r);
      }
    });
  }

  protected getTelemetry(): LabTelemetry {
    return {
      activeStep: this.activeStep,
      readoutValue: '185,4',
      readoutUnit: 'g (Tổng m)',
      readoutTone: this.pourProgress >= 80 ? 'emerald' : 'orange',
      secondaryMetric: `Tiến độ phản ứng: ${Math.round(this.pourProgress)}% · Δm = 0,0 g`,
      stateText:
        this.pourProgress < 15
          ? 'Trước phản ứng — 2 dung dịch trong suốt'
          : this.pourProgress < 80
            ? 'Đang phản ứng — Xuất hiện kết tủa trắng BaSO₄'
            : 'Kết tủa lắng đáy — Tổng khối lượng giữ nguyên',
      statusSubtitle:
        'Dù tạo ra chất mới là kết tủa trắng $\\text{BaSO}_4$, số chỉ cân điện tử vẫn giữ nguyên $185,4\\text{ g}$.',
      phaseIndex: this.activeStep === 'a' ? 1 : this.activeStep === 'b' ? 2 : 3,
      progress: this.pourProgress / 100,
      autoPlayStatus: this.autoPlayStatus,
      isPaused: this.isPaused,
      params: { pourProgress: this.pourProgress }
    };
  }
}

// ============================================================================
// 10. KHTN 8 — Bài 9: Thang pH và Chỉ thị Acid – Base
// ============================================================================
const PH_SAMPLES: Record<string, { idx: number; name: string; ph: number; env: string; hex: number }> = {
  hcl: { idx: 0, name: 'HCl (Acid mạnh)', ph: 1, env: 'Acid mạnh · Đỏ đậm', hex: 0xef4444 },
  vinegar: { idx: 1, name: 'Giấm ăn CH₃COOH', ph: 3, env: 'Acid yếu · Cam', hex: 0xf97316 },
  water: { idx: 2, name: 'Nước cất H₂O', ph: 7, env: 'Trung tính · Xanh lục', hex: 0x22c55e },
  soda: { idx: 3, name: 'NaHCO₃ (Baking soda)', ph: 9, env: 'Base yếu · Xanh lam', hex: 0x0284c7 },
  naoh: { idx: 4, name: 'NaOH (Base mạnh)', ph: 13, env: 'Base mạnh · Tím đậm', hex: 0x6d28d9 }
};

class PhScaleScene extends BaseLabScene {
  private sampleKey = 'hcl';
  private dipStrip = true;

  private stripGroup!: THREE.Group;
  private stripTip!: THREE.Mesh;
  private curStripX = -1.6;
  private curStripY = 1.1;

  constructor(container: HTMLElement, onTelemetry: (t: LabTelemetry) => void) {
    super(
      container,
      onTelemetry,
      {
        overview: { pos: [0, 2.05, 5.4], target: [0, 1.15, 0] },
        closeup: { pos: [0, 1.45, 3.0], target: [0, 1.15, 0] },
        top: { pos: [0, 4.9, 1.9], target: [0, 0.9, 0] }
      },
      0x132033
    );

    buildLabStage(this.scene);

    // Wooden rack
    const woodMat = new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.72 });
    const base = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.12, 0.72), woodMat);
    base.position.set(0, 0.06, 0);
    base.castShadow = true;
    this.scene.add(base);

    const topBar = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.08, 0.58), woodMat);
    topBar.position.set(0, 0.85, 0);
    this.scene.add(topBar);

    for (const sx of [-1.95, 1.95]) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.86, 0.56), woodMat);
      post.position.set(sx, 0.45, 0);
      this.scene.add(post);
    }

    // 5 Test Tubes
    const keys = Object.keys(PH_SAMPLES);
    keys.forEach((k, i) => {
      const x = -1.6 + i * 0.8;
      const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 1.45, 22, 1, true), glassMaterial(0.32));
      tube.position.set(x, 0.9, 0);
      this.scene.add(tube);

      const liq = new THREE.Mesh(
        new THREE.CylinderGeometry(0.155, 0.155, 0.82, 20),
        new THREE.MeshPhysicalMaterial({ color: 0xe0f2fe, transparent: true, opacity: 0.58, roughness: 0.1 })
      );
      liq.position.set(x, 0.56, 0);
      this.scene.add(liq);

      const lbl = makeLabelSprite(k.toUpperCase(), '#0f172a', '#f8fafc', 0.62);
      lbl.position.set(x, 0.16, 0.42);
      this.scene.add(lbl);
    });

    // Color scale reference bar behind rack
    const phColors = [0xef4444, 0xf97316, 0xfacc15, 0x84cc16, 0x22c55e, 0x14b8a6, 0x0284c7, 0x4f46e5, 0x6d28d9];
    phColors.forEach((hex, idx) => {
      const tile = new THREE.Mesh(
        new THREE.BoxGeometry(0.42, 0.42, 0.06),
        new THREE.MeshStandardMaterial({ color: hex, roughness: 0.45 })
      );
      tile.position.set(-1.72 + idx * 0.43, 2.35, -0.85);
      this.scene.add(tile);
    });

    // Dipping indicator strip
    this.stripGroup = new THREE.Group();
    const upper = new THREE.Mesh(
      new THREE.BoxGeometry(0.09, 0.72, 0.015),
      new THREE.MeshStandardMaterial({ color: 0xfef08a, roughness: 0.8 })
    );
    upper.position.y = 0.36;
    this.stripTip = new THREE.Mesh(
      new THREE.BoxGeometry(0.09, 0.45, 0.016),
      new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.75 })
    );
    this.stripTip.position.y = -0.22;
    this.stripGroup.add(upper, this.stripTip);
    this.scene.add(this.stripGroup);

    this.setStep('a', true);
    this.startLoop();
  }

  public setStep(step: StepId, instant = false): void {
    this.activeStep = step;
    this.dipStrip = true;
    this.sampleKey = step === 'a' ? 'hcl' : step === 'b' ? 'water' : 'naoh';
    if (instant) {
      const s = PH_SAMPLES[this.sampleKey];
      this.curStripX = -1.6 + s.idx * 0.8;
      this.curStripY = 1.05;
    }
    this.emitTelemetry(true);
  }

  public setParam(key: string, value: number | string | boolean): void {
    this.autoPlayStatus = 'idle';
    if (key === 'sample' && typeof value === 'string' && PH_SAMPLES[value]) this.sampleKey = value;
    if (key === 'dipStrip' && typeof value === 'boolean') this.dipStrip = value;
    const ph = PH_SAMPLES[this.sampleKey].ph;
    this.activeStep = ph < 7 ? 'a' : ph === 7 ? 'b' : 'c';
    this.emitTelemetry(true);
  }

  protected onUpdate(dt: number): void {
    const sample = PH_SAMPLES[this.sampleKey] ?? PH_SAMPLES.hcl;
    const targetX = -1.6 + sample.idx * 0.8;
    const targetY = this.dipStrip ? 1.02 : 1.98;
    const k = 1 - Math.exp(-7 * dt);
    this.curStripX += (targetX - this.curStripX) * k;
    this.curStripY += (targetY - this.curStripY) * k;
    this.stripGroup.position.set(this.curStripX, this.curStripY, 0);

    const targetColor = new THREE.Color(this.dipStrip ? sample.hex : 0xfef08a);
    (this.stripTip.material as THREE.MeshStandardMaterial).color.lerp(targetColor, 1 - Math.exp(-6 * dt));
  }

  protected getTelemetry(): LabTelemetry {
    const s = PH_SAMPLES[this.sampleKey] ?? PH_SAMPLES.hcl;
    return {
      activeStep: this.activeStep,
      readoutValue: `${s.ph},0`,
      readoutUnit: 'pH',
      readoutTone: s.ph < 7 ? 'orange' : s.ph === 7 ? 'emerald' : 'blue',
      secondaryMetric: s.name,
      stateText: s.env,
      statusSubtitle: `${s.name}: giấy chỉ thị vạn năng cho $\\text{pH} = ${s.ph}$ (${s.env}).`,
      phaseIndex: this.activeStep === 'a' ? 1 : this.activeStep === 'b' ? 2 : 3,
      progress: s.ph / 14,
      autoPlayStatus: this.autoPlayStatus,
      isPaused: this.isPaused,
      params: { sample: this.sampleKey, dipStrip: this.dipStrip }
    };
  }
}

// ============================================================================
// 11. KHTN 9 — Bài 19: Dãy hoạt động hóa học kim loại (Zn / Fe / Cu + HCl)
// ============================================================================
class MetalAcidScene extends BaseLabScene {
  private dropped = true;
  private concentration = 1.0;

  private samples: THREE.Mesh[] = [];
  private feLiquid!: THREE.Mesh;
  private znBubbles: { mesh: THREE.Mesh; speed: number; off: number }[] = [];
  private feBubbles: { mesh: THREE.Mesh; speed: number; off: number }[] = [];
  private feColorLerp = 0;

  constructor(container: HTMLElement, onTelemetry: (t: LabTelemetry) => void) {
    super(
      container,
      onTelemetry,
      {
        overview: { pos: [0, 2.0, 5.0], target: [0, 1.05, 0] },
        closeup: { pos: [0, 1.2, 2.8], target: [0, 0.9, 0] },
        top: { pos: [0, 4.8, 1.7], target: [0, 0.8, 0] }
      },
      0x132033
    );

    buildLabStage(this.scene);

    // 3-tube rack
    const wood = new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.72 });
    const base = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.12, 0.72), wood);
    base.position.set(0, 0.06, 0);
    this.scene.add(base);
    const bar = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.08, 0.56), wood);
    bar.position.set(0, 0.85, 0);
    this.scene.add(bar);

    const xs = [-1.0, 0, 1.0];
    const labels = ['Zn + HCl', 'Fe + HCl', 'Cu + HCl'];
    const metalColors = [0xdbeafe, 0x64748b, 0xd97706];

    xs.forEach((x, idx) => {
      const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 1.55, 22, 1, true), glassMaterial(0.3));
      tube.position.set(x, 0.95, 0);
      this.scene.add(tube);

      const liq = new THREE.Mesh(
        new THREE.CylinderGeometry(0.195, 0.195, 0.92, 20),
        new THREE.MeshPhysicalMaterial({ color: 0xe0f2fe, transparent: true, opacity: 0.5, roughness: 0.1 })
      );
      liq.position.set(x, 0.62, 0);
      this.scene.add(liq);
      if (idx === 1) this.feLiquid = liq;

      const piece = new THREE.Mesh(
        new THREE.DodecahedronGeometry(0.11, 0),
        new THREE.MeshStandardMaterial({ color: metalColors[idx], metalness: 0.85, roughness: 0.25 })
      );
      piece.position.set(x, 0.28, 0);
      this.scene.add(piece);
      this.samples.push(piece);

      const lbl = makeLabelSprite(labels[idx], '#0f172a', '#ffffff', 0.82);
      lbl.position.set(x, 2.02, 0);
      this.scene.add(lbl);
    });

    // H2 bubbles in Zn (many, fast) and Fe (moderate)
    const bGeo = new THREE.SphereGeometry(0.026, 8, 8);
    const bMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.85 });
    for (let i = 0; i < 28; i++) {
      const m = new THREE.Mesh(bGeo, bMat);
      this.scene.add(m);
      this.znBubbles.push({ mesh: m, speed: 1.15 + (i % 5) * 0.22, off: i * 0.29 });
    }
    for (let i = 0; i < 12; i++) {
      const m = new THREE.Mesh(bGeo, bMat);
      this.scene.add(m);
      this.feBubbles.push({ mesh: m, speed: 0.65 + (i % 4) * 0.16, off: i * 0.43 });
    }

    this.setStep('b', true);
    this.startLoop();
  }

  public setStep(step: StepId, _instant = false): void {
    this.activeStep = step;
    if (step === 'a') {
      this.dropped = false;
      this.concentration = 1.0;
    } else if (step === 'b') {
      this.dropped = true;
      this.concentration = 1.0;
    } else {
      this.dropped = true;
      this.concentration = 2.0;
    }
    this.emitTelemetry(true);
  }

  public setParam(key: string, value: number | string | boolean): void {
    this.autoPlayStatus = 'idle';
    if (key === 'dropped' && typeof value === 'boolean') this.dropped = value;
    if (key === 'concentration' && typeof value === 'number') this.concentration = value;
    this.activeStep = !this.dropped ? 'a' : this.concentration >= 1.5 ? 'c' : 'b';
    this.emitTelemetry(true);
  }

  protected onUpdate(dt: number, elapsed: number): void {
    const targetY = this.dropped ? 0.28 : 1.78;
    const k = 1 - Math.exp(-7 * dt);
    this.samples.forEach((s) => {
      s.position.y += (targetY - s.position.y) * k;
    });

    const active = this.dropped && this.samples[0].position.y < 0.7;
    const mult = this.concentration;

    this.znBubbles.forEach((b, i) => {
      b.mesh.visible = active;
      if (active) {
        const cyc = (elapsed * b.speed * mult + b.off) % 1;
        const a = i * 2.1;
        const r = 0.03 + (i % 6) * 0.022;
        b.mesh.position.set(-1.0 + Math.cos(a) * r, 0.28 + cyc * 0.8, Math.sin(a) * r);
      }
    });

    this.feBubbles.forEach((b, i) => {
      b.mesh.visible = active;
      if (active) {
        const cyc = (elapsed * b.speed * mult + b.off) % 1;
        const a = i * 2.4;
        const r = 0.03 + (i % 5) * 0.022;
        b.mesh.position.set(0 + Math.cos(a) * r, 0.28 + cyc * 0.8, Math.sin(a) * r);
      }
    });

    // FeCl2 pale green tint
    const targetTint = active ? Math.min(1, this.concentration * 0.5) : 0;
    this.feColorLerp += (targetTint - this.feColorLerp) * (1 - Math.exp(-1.5 * dt));
    const mat = this.feLiquid.material as THREE.MeshPhysicalMaterial;
    mat.color.setRGB(
      THREE.MathUtils.lerp(0.88, 0.65, this.feColorLerp),
      THREE.MathUtils.lerp(0.95, 0.96, this.feColorLerp),
      THREE.MathUtils.lerp(0.99, 0.78, this.feColorLerp)
    );
  }

  protected getTelemetry(): LabTelemetry {
    return {
      activeStep: this.activeStep,
      readoutValue: `${this.concentration.toFixed(1).replace('.', ',')}`,
      readoutUnit: 'M (HCl)',
      readoutTone: this.dropped ? 'orange' : 'teal',
      secondaryMetric: this.dropped ? 'Tốc độ khí H₂: Zn ≫ Fe > Cu (0)' : 'Chưa thả kim loại',
      stateText: this.dropped
        ? 'Zn sủi mạnh · Fe sủi vừa (lục nhạt) · Cu không phản ứng'
        : 'Đang giữ 3 mẫu Zn, Fe, Cu phía trên acid',
      statusSubtitle: this.dropped
        ? `Kim loại đứng trước H ($\\text{Zn, Fe}$) đẩy $\\text{H}_2$ khỏi $\\text{HCl}$ ($${this.concentration.toFixed(1)}\\text{ M}$); $\\text{Cu}$ đứng sau H nên không phản ứng.`
        : 'Bật nút "Thả kim loại vào acid" để so sánh mức độ hoạt động hóa học của Zn, Fe và Cu.',
      phaseIndex: this.activeStep === 'a' ? 1 : this.activeStep === 'b' ? 2 : 3,
      progress: !this.dropped ? 0.1 : this.concentration / 2.0,
      autoPlayStatus: this.autoPlayStatus,
      isPaused: this.isPaused,
      params: { dropped: this.dropped, concentration: this.concentration }
    };
  }
}

export function createChemistryScene(
  experimentId: string,
  container: HTMLElement,
  onTelemetry: (t: LabTelemetry) => void
): SceneController {
  switch (experimentId) {
    case 'khtn6-hoa-chuyen-the-nuoc':
      return new WaterPhaseScene(container, onTelemetry);
    case 'khtn7-hoa-nguyen-tu-bohr':
      return new BohrAtomScene(container, onTelemetry);
    case 'khtn8-hoa-bao-toan-khoi-luong':
      return new MassConservationScene(container, onTelemetry);
    case 'khtn8-hoa-thang-ph':
      return new PhScaleScene(container, onTelemetry);
    case 'khtn9-hoa-phan-ung-kim-loai':
    default:
      return new MetalAcidScene(container, onTelemetry);
  }
}
