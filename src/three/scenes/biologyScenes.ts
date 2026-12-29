import * as THREE from 'three';
import type { LabTelemetry, SceneController, StepId } from '../../types/science';
import { BaseLabScene } from '../rendererPool';
import { buildLabStage, makeLabelSprite } from '../labEnvironment';

// ============================================================================
// 12. KHTN 6 — Bài 18: Cấu tạo Tế bào Thực vật & Động vật 3D
// ============================================================================
class CellAnatomyScene extends BaseLabScene {
  private cellType: 'plant' | 'animal' = 'plant';
  private focusOrganelle = 'all';

  private rootGroup!: THREE.Group;
  private plantWall!: THREE.Mesh;
  private animalMembrane!: THREE.Mesh;
  private nucleusGroup!: THREE.Group;
  private vacuoleMesh!: THREE.Mesh;
  private chloroplasts: THREE.Mesh[] = [];
  private mitochondria: THREE.Mesh[] = [];

  constructor(container: HTMLElement, onTelemetry: (t: LabTelemetry) => void) {
    super(
      container,
      onTelemetry,
      {
        overview: { pos: [0.3, 2.5, 4.9], target: [0, 0.2, 0] },
        closeup: { pos: [0.2, 1.4, 2.6], target: [0, 0.2, 0] },
        top: { pos: [0, 5.2, 0.7], target: [0, 0, 0] }
      },
      0x0b1f1c
    );

    buildLabStage(this.scene, { showBench: false });
    this.rootGroup = new THREE.Group();
    this.scene.add(this.rootGroup);

    // Plant hexagonal outer wall (cutaway half-height prism)
    const hex = new THREE.Shape();
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI) / 3;
      const x = Math.cos(a) * 1.68;
      const y = Math.sin(a) * 1.68;
      if (i === 0) hex.moveTo(x, y);
      else hex.lineTo(x, y);
    }
    hex.closePath();
    const wallGeo = new THREE.ExtrudeGeometry(hex, { depth: 0.75, bevelEnabled: true, bevelSize: 0.08, bevelThickness: 0.08 });
    wallGeo.rotateX(Math.PI / 2);
    wallGeo.center();
    this.plantWall = new THREE.Mesh(
      wallGeo,
      new THREE.MeshPhysicalMaterial({ color: 0x15803d, roughness: 0.45, transparent: true, opacity: 0.55 })
    );
    this.rootGroup.add(this.plantWall);

    // Animal spherical membrane (cutaway dome)
    this.animalMembrane = new THREE.Mesh(
      new THREE.SphereGeometry(1.52, 32, 24, 0, Math.PI * 2, Math.PI * 0.38, Math.PI * 0.62),
      new THREE.MeshPhysicalMaterial({ color: 0x38bdf8, roughness: 0.25, transparent: true, opacity: 0.42, side: THREE.DoubleSide })
    );
    this.animalMembrane.visible = false;
    this.rootGroup.add(this.animalMembrane);

    // Nucleus + Nucleolus
    this.nucleusGroup = new THREE.Group();
    const nuc = new THREE.Mesh(
      new THREE.SphereGeometry(0.45, 24, 24),
      new THREE.MeshStandardMaterial({ color: 0x7c3aed, roughness: 0.32, emissive: 0x4c1d95, emissiveIntensity: 0.2 })
    );
    const nucleolus = new THREE.Mesh(
      new THREE.SphereGeometry(0.16, 16, 16),
      new THREE.MeshStandardMaterial({ color: 0xc4b5fd, roughness: 0.2 })
    );
    nucleolus.position.set(0.12, 0.14, 0.24);
    this.nucleusGroup.add(nuc, nucleolus);
    this.nucleusGroup.position.set(-0.48, 0.18, 0.28);
    this.rootGroup.add(this.nucleusGroup);

    // Central Vacuole (plant)
    this.vacuoleMesh = new THREE.Mesh(
      new THREE.SphereGeometry(0.62, 24, 24),
      new THREE.MeshPhysicalMaterial({ color: 0x38bdf8, roughness: 0.15, transparent: true, opacity: 0.68 })
    );
    this.vacuoleMesh.scale.set(1.25, 0.72, 0.95);
    this.vacuoleMesh.position.set(0.45, 0.12, -0.18);
    this.rootGroup.add(this.vacuoleMesh);

    // Chloroplasts (plant only)
    const chlGeo = new THREE.CapsuleGeometry(0.13, 0.22, 8, 16);
    const chlPos: [number, number, number][] = [
      [-0.82, 0.24, -0.58],
      [0.85, 0.22, 0.56],
      [-0.12, 0.25, 0.92],
      [0.24, 0.24, -0.92],
      [-0.96, 0.2, 0.35]
    ];
    chlPos.forEach(([x, y, z], i) => {
      const m = new THREE.Mesh(
        chlGeo,
        new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.35, emissive: 0x15803d, emissiveIntensity: 0.18 })
      );
      m.position.set(x, y, z);
      m.rotation.set(Math.PI / 2, i * 0.7, 0.4);
      this.rootGroup.add(m);
      this.chloroplasts.push(m);
    });

    // Mitochondria (both plant & animal)
    const mitGeo = new THREE.CapsuleGeometry(0.1, 0.22, 8, 14);
    const mitPos: [number, number, number][] = [
      [0.65, 0.26, 0.65],
      [-0.55, 0.22, -0.72],
      [0.82, 0.24, -0.42],
      [-0.22, 0.24, -0.25]
    ];
    mitPos.forEach(([x, y, z], i) => {
      const m = new THREE.Mesh(
        mitGeo,
        new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.35, emissive: 0x9a3412, emissiveIntensity: 0.2 })
      );
      m.position.set(x, y, z);
      m.rotation.set(0.9, i * 1.1, 0.5);
      this.rootGroup.add(m);
      this.mitochondria.push(m);
    });

    const lblN = makeLabelSprite('Nhân tế bào', '#6d28d9', '#ffffff', 0.85);
    lblN.position.set(-0.48, 0.95, 0.28);
    this.rootGroup.add(lblN);

    this.setStep('a', true);
    this.startLoop();
  }

  public setStep(step: StepId, _instant = false): void {
    this.activeStep = step;
    if (step === 'a') {
      this.cellType = 'plant';
      this.focusOrganelle = 'all';
    } else if (step === 'b') {
      this.cellType = 'animal';
      this.focusOrganelle = 'all';
    } else {
      this.cellType = 'plant';
      this.focusOrganelle = 'chloroplast';
    }
    this.applyVisibility();
    this.emitTelemetry(true);
  }

  public setParam(key: string, value: number | string | boolean): void {
    this.autoPlayStatus = 'idle';
    if (key === 'cellType' && (value === 'plant' || value === 'animal')) this.cellType = value;
    if (key === 'focusOrganelle' && typeof value === 'string') this.focusOrganelle = value;
    this.activeStep = this.focusOrganelle !== 'all' ? 'c' : this.cellType === 'plant' ? 'a' : 'b';
    this.applyVisibility();
    this.emitTelemetry(true);
  }

  private applyVisibility(): void {
    const isPlant = this.cellType === 'plant';
    this.plantWall.visible = isPlant;
    this.animalMembrane.visible = !isPlant;
    this.vacuoleMesh.visible = isPlant;
    this.chloroplasts.forEach((c) => (c.visible = isPlant));
    this.nucleusGroup.position.set(isPlant ? -0.48 : 0, 0.18, isPlant ? 0.28 : 0);

    const setEmissive = (mesh: THREE.Mesh, active: boolean) => {
      const m = mesh.material as THREE.MeshStandardMaterial;
      if ('emissiveIntensity' in m) m.emissiveIntensity = active ? 0.9 : 0.15;
    };
    const f = this.focusOrganelle;
    setEmissive(this.nucleusGroup.children[0] as THREE.Mesh, f === 'nucleus');
    this.chloroplasts.forEach((c) => setEmissive(c, f === 'chloroplast'));
    this.mitochondria.forEach((m) => setEmissive(m, f === 'mitochondria'));
    (this.vacuoleMesh.material as THREE.MeshPhysicalMaterial).opacity = f === 'vacuole' ? 0.95 : 0.65;
  }

  protected onUpdate(dt: number, elapsed: number): void {
    this.rootGroup.rotation.y += dt * 0.22;
    const pulse = 1 + Math.sin(elapsed * 3.2) * 0.06;
    if (this.focusOrganelle === 'nucleus') this.nucleusGroup.scale.setScalar(pulse);
    else this.nucleusGroup.scale.setScalar(1);
  }

  protected getTelemetry(): LabTelemetry {
    const focusMap: Record<string, string> = {
      all: 'Toàn bộ cấu trúc tế bào',
      nucleus: 'Nhân tế bào — Điều khiển di truyền',
      chloroplast: 'Lục lạp — Quang hợp (chỉ có ở Thực vật)',
      mitochondria: 'Ti thể — Hô hấp tạo năng lượng',
      vacuole: 'Không bào trung tâm — Dự trữ nước'
    };
    return {
      activeStep: this.activeStep,
      readoutValue: this.cellType === 'plant' ? 'Thực vật' : 'Động vật',
      readoutUnit: 'Tế bào 3D',
      readoutTone: 'emerald',
      secondaryMetric: focusMap[this.focusOrganelle] ?? 'Toàn bộ tế bào',
      stateText: this.cellType === 'plant' ? 'Có thành cellulose, lục lạp, không bào lớn' : 'Không có thành tế bào & lục lạp',
      statusSubtitle:
        this.cellType === 'plant'
          ? 'Tế bào Thực vật có hình khối vững chắc nhờ thành cellulose, chứa lục lạp xanh để quang hợp.'
          : 'Tế bào Động vật có màng sinh chất mềm dẻo, nhân ở trung tâm và nhiều ti thể cung cấp năng lượng.',
      phaseIndex: this.activeStep === 'a' ? 1 : this.activeStep === 'b' ? 2 : 3,
      progress: this.activeStep === 'a' ? 0.33 : this.activeStep === 'b' ? 0.66 : 1,
      autoPlayStatus: this.autoPlayStatus,
      isPaused: this.isPaused,
      params: { cellType: this.cellType, focusOrganelle: this.focusOrganelle }
    };
  }
}

// ============================================================================
// 13. KHTN 7 — Bài 22: Quang hợp ở lá cây 3D
// ============================================================================
class PhotosynthesisScene extends BaseLabScene {
  private lightPct = 75;
  private co2Pct = 70;

  private sunOrb!: THREE.Mesh;
  private sunRays: THREE.Mesh[] = [];
  private guardLeft!: THREE.Mesh;
  private guardRight!: THREE.Mesh;
  private o2Bubbles: { mesh: THREE.Mesh; off: number }[] = [];
  private co2Particles: { mesh: THREE.Mesh; off: number }[] = [];

  constructor(container: HTMLElement, onTelemetry: (t: LabTelemetry) => void) {
    super(
      container,
      onTelemetry,
      {
        overview: { pos: [0.3, 2.35, 5.4], target: [0, 1.15, 0] },
        closeup: { pos: [0.2, 1.45, 2.9], target: [0, 1.15, 0] },
        top: { pos: [0, 5.0, 1.8], target: [0, 1.0, 0] }
      },
      0x0a1e1c
    );

    buildLabStage(this.scene, { benchColor: 0x1e293b, wallColor: 0x0b1718 });

    // Leaf cross-section slab
    const upperEp = new THREE.Mesh(
      new THREE.BoxGeometry(3.4, 0.14, 1.5),
      new THREE.MeshStandardMaterial({ color: 0x86efac, roughness: 0.45 })
    );
    upperEp.position.set(0, 1.55, 0);
    this.scene.add(upperEp);

    const lowerEp = new THREE.Mesh(
      new THREE.BoxGeometry(3.4, 0.14, 1.5),
      new THREE.MeshStandardMaterial({ color: 0x4ade80, roughness: 0.5 })
    );
    lowerEp.position.set(0, 0.55, 0);
    this.scene.add(lowerEp);

    // Palisade cells containing chloroplasts
    const cellGeo = new THREE.CylinderGeometry(0.22, 0.22, 0.84, 14);
    const cellMat = new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.4 });
    for (let i = -3; i <= 3; i++) {
      const cell = new THREE.Mesh(cellGeo, cellMat);
      cell.position.set(i * 0.46, 1.05, 0);
      cell.castShadow = true;
      this.scene.add(cell);
    }

    // Stoma guard cells on underside
    const gMat = new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.35 });
    this.guardLeft = new THREE.Mesh(new THREE.CapsuleGeometry(0.09, 0.28, 6, 12), gMat);
    this.guardLeft.rotation.z = Math.PI / 2;
    this.guardLeft.position.set(-0.22, 0.44, 0.45);
    this.guardRight = new THREE.Mesh(new THREE.CapsuleGeometry(0.09, 0.28, 6, 12), gMat);
    this.guardRight.rotation.z = Math.PI / 2;
    this.guardRight.position.set(0.22, 0.44, 0.45);
    this.scene.add(this.guardLeft, this.guardRight);

    // Sun + rays above
    this.sunOrb = new THREE.Mesh(
      new THREE.SphereGeometry(0.32, 20, 20),
      new THREE.MeshBasicMaterial({ color: 0xfacc15 })
    );
    this.sunOrb.position.set(-1.35, 2.75, -0.2);
    this.scene.add(this.sunOrb);

    const rayGeo = new THREE.CylinderGeometry(0.025, 0.045, 1.45, 8);
    for (let i = 0; i < 4; i++) {
      const ray = new THREE.Mesh(rayGeo, new THREE.MeshBasicMaterial({ color: 0xfde047, transparent: true, opacity: 0.55 }));
      ray.position.set(-0.8 + i * 0.55, 2.15, 0);
      ray.rotation.z = 0.22;
      this.scene.add(ray);
      this.sunRays.push(ray);
    }

    // O2 bubbles rising up & CO2 particles entering from bottom
    const pGeo = new THREE.SphereGeometry(0.055, 12, 12);
    const o2Mat = new THREE.MeshBasicMaterial({ color: 0x34d399 });
    const co2Mat = new THREE.MeshBasicMaterial({ color: 0x94a3b8 });
    for (let i = 0; i < 16; i++) {
      const o2 = new THREE.Mesh(pGeo, o2Mat);
      this.scene.add(o2);
      this.o2Bubbles.push({ mesh: o2, off: i * 0.21 });

      const co2 = new THREE.Mesh(pGeo, co2Mat);
      this.scene.add(co2);
      this.co2Particles.push({ mesh: co2, off: i * 0.24 });
    }

    const lblO2 = makeLabelSprite('O₂ giải phóng', '#059669', '#ffffff', 0.95);
    lblO2.position.set(1.2, 2.45, 0);
    this.scene.add(lblO2);

    this.setStep('b', true);
    this.startLoop();
  }

  public setStep(step: StepId, _instant = false): void {
    this.activeStep = step;
    if (step === 'a') {
      this.lightPct = 0;
      this.co2Pct = 60;
    } else if (step === 'b') {
      this.lightPct = 60;
      this.co2Pct = 65;
    } else {
      this.lightPct = 100;
      this.co2Pct = 95;
    }
    this.emitTelemetry(true);
  }

  public setParam(key: string, value: number | string | boolean): void {
    this.autoPlayStatus = 'idle';
    if (key === 'lightPct' && typeof value === 'number') this.lightPct = value;
    if (key === 'co2Pct' && typeof value === 'number') this.co2Pct = value;
    this.activeStep = this.lightPct < 10 ? 'a' : this.lightPct < 80 ? 'b' : 'c';
    this.emitTelemetry(true);
  }

  private calcRate(): number {
    if (this.lightPct <= 0) return 0;
    return Math.round(Math.min(100, (this.lightPct * 0.65 + this.co2Pct * 0.35) * (this.lightPct / 100) ** 0.35));
  }

  protected onUpdate(_dt: number, elapsed: number): void {
    const rate = this.calcRate() / 100;
    this.sunOrb.visible = this.lightPct > 0;
    this.sunOrb.scale.setScalar(0.65 + (this.lightPct / 100) * 0.55);
    this.sunRays.forEach((r) => {
      r.visible = this.lightPct > 5;
      (r.material as THREE.MeshBasicMaterial).opacity = (this.lightPct / 100) * 0.6;
    });

    // Stoma opening proportional to light
    const gap = 0.14 + (this.lightPct / 100) * 0.18;
    this.guardLeft.position.x = -gap;
    this.guardRight.position.x = gap;

    this.o2Bubbles.forEach((b, i) => {
      b.mesh.visible = rate > 0.05;
      if (b.mesh.visible) {
        const c = (elapsed * (0.4 + rate * 0.9) + b.off) % 1;
        b.mesh.position.set(-1.1 + (i % 6) * 0.44 + Math.sin(elapsed + i) * 0.08, 1.6 + c * 1.4, (i % 3 - 1) * 0.3);
      }
    });

    this.co2Particles.forEach((b, i) => {
      b.mesh.visible = rate > 0.05;
      if (b.mesh.visible) {
        const c = (elapsed * (0.35 + rate * 0.75) + b.off) % 1;
        b.mesh.position.set(Math.sin(i * 1.7) * 0.35 * (1 - c), 0.05 + c * 0.55, 0.45);
      }
    });
  }

  protected getTelemetry(): LabTelemetry {
    const rate = this.calcRate();
    return {
      activeStep: this.activeStep,
      readoutValue: `${rate}%`,
      readoutUnit: 'Hiệu suất QH',
      readoutTone: rate >= 75 ? 'emerald' : rate > 0 ? 'teal' : 'amber',
      secondaryMetric: `Ánh sáng: ${this.lightPct}% · CO₂: ${this.co2Pct}%`,
      stateText: rate === 0 ? 'Bóng tối — Ngừng quang hợp' : rate < 75 ? 'Quang hợp trung bình' : 'Quang hợp mạnh — Giải phóng nhiều O₂',
      statusSubtitle:
        rate === 0
          ? 'Không có ánh sáng Mặt Trời: khí khổng khép hẹp, lục lạp không quang hợp.'
          : `Ánh sáng ${this.lightPct}% + $\\text{CO}_2$ ${this.co2Pct}% → hiệu suất quang hợp đạt **${rate}%**, tạo glucose và khí $\\text{O}_2$.`,
      phaseIndex: this.activeStep === 'a' ? 1 : this.activeStep === 'b' ? 2 : 3,
      progress: rate / 100,
      autoPlayStatus: this.autoPlayStatus,
      isPaused: this.isPaused,
      params: { lightPct: this.lightPct, co2Pct: this.co2Pct }
    };
  }
}

// ============================================================================
// 14. KHTN 8 — Bài 33: Tim và Vòng tuần hoàn máu 3D
// ============================================================================
class HeartCirculationScene extends BaseLabScene {
  private bpm = 75;
  private circuitFocus: 'both' | 'pulmonary' | 'systemic' = 'both';

  private heartGroup!: THREE.Group;
  private pulmTube!: THREE.Mesh;
  private sysTube!: THREE.Mesh;
  private pulmCurve!: THREE.CatmullRomCurve3;
  private sysCurve!: THREE.CatmullRomCurve3;
  private pulmCells: THREE.Mesh[] = [];
  private sysCells: THREE.Mesh[] = [];
  private flowT = 0;

  constructor(container: HTMLElement, onTelemetry: (t: LabTelemetry) => void) {
    super(
      container,
      onTelemetry,
      {
        overview: { pos: [0, 1.5, 5.8], target: [0, 1.1, 0] },
        closeup: { pos: [0, 1.35, 3.0], target: [0, 1.15, 0] },
        top: { pos: [0, 5.5, 1.2], target: [0, 1.0, 0] }
      },
      0x13111c
    );

    buildLabStage(this.scene, { showBench: false });

    // Stylized 4-chamber 3D heart at center (y = 1.15)
    this.heartGroup = new THREE.Group();
    this.heartGroup.position.set(0, 1.15, 0);

    const leftMat = new THREE.MeshStandardMaterial({ color: 0xe11d48, roughness: 0.35 });
    const rightMat = new THREE.MeshStandardMaterial({ color: 0x2563eb, roughness: 0.35 });

    const lv = new THREE.Mesh(new THREE.SphereGeometry(0.38, 22, 22), leftMat);
    lv.scale.set(0.9, 1.25, 0.9);
    lv.position.set(0.24, -0.14, 0);

    const rv = new THREE.Mesh(new THREE.SphereGeometry(0.34, 22, 22), rightMat);
    rv.scale.set(0.9, 1.2, 0.88);
    rv.position.set(-0.22, -0.12, 0);

    const la = new THREE.Mesh(new THREE.SphereGeometry(0.24, 18, 18), leftMat);
    la.position.set(0.26, 0.28, -0.02);

    const ra = new THREE.Mesh(new THREE.SphereGeometry(0.24, 18, 18), rightMat);
    ra.position.set(-0.26, 0.28, -0.02);

    this.heartGroup.add(lv, rv, la, ra);
    this.scene.add(this.heartGroup);

    // Upper Pulmonary Loop (Heart Right → Lungs → Heart Left)
    this.pulmCurve = new THREE.CatmullRomCurve3(
      [
        new THREE.Vector3(-0.22, 1.3, 0),
        new THREE.Vector3(-0.95, 2.1, 0),
        new THREE.Vector3(-0.45, 2.75, 0),
        new THREE.Vector3(0.45, 2.75, 0),
        new THREE.Vector3(0.95, 2.1, 0),
        new THREE.Vector3(0.26, 1.4, 0)
      ],
      true
    );
    this.pulmTube = new THREE.Mesh(
      new THREE.TubeGeometry(this.pulmCurve, 64, 0.08, 12, true),
      new THREE.MeshPhysicalMaterial({ color: 0x94a3b8, transparent: true, opacity: 0.25, roughness: 0.2 })
    );
    this.scene.add(this.pulmTube);

    // Lower Systemic Loop (Heart Left → Body Organs → Heart Right)
    this.sysCurve = new THREE.CatmullRomCurve3(
      [
        new THREE.Vector3(0.24, 0.95, 0),
        new THREE.Vector3(1.45, 0.4, 0),
        new THREE.Vector3(0.95, -0.55, 0),
        new THREE.Vector3(-0.95, -0.55, 0),
        new THREE.Vector3(-1.45, 0.4, 0),
        new THREE.Vector3(-0.26, 1.35, 0)
      ],
      true
    );
    this.sysTube = new THREE.Mesh(
      new THREE.TubeGeometry(this.sysCurve, 72, 0.085, 12, true),
      new THREE.MeshPhysicalMaterial({ color: 0x94a3b8, transparent: true, opacity: 0.25, roughness: 0.2 })
    );
    this.scene.add(this.sysTube);

    // Organ badges
    const lungLbl = makeLabelSprite('Phổi (Trao đổi khí)', '#0284c7', '#ffffff', 1.25);
    lungLbl.position.set(0, 3.05, 0);
    this.scene.add(lungLbl);

    const bodyLbl = makeLabelSprite('Cơ quan & Tế bào', '#be123c', '#ffffff', 1.25);
    bodyLbl.position.set(0, -0.92, 0);
    this.scene.add(bodyLbl);

    // Red blood cells changing O2 color along loop
    const rbcGeo = new THREE.SphereGeometry(0.068, 12, 12);
    rbcGeo.scale(1, 0.55, 1);
    for (let i = 0; i < 18; i++) {
      const m = new THREE.Mesh(rbcGeo, new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.3 }));
      this.scene.add(m);
      this.pulmCells.push(m);
    }
    for (let i = 0; i < 24; i++) {
      const m = new THREE.Mesh(rbcGeo, new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.3 }));
      this.scene.add(m);
      this.sysCells.push(m);
    }

    this.setStep('a', true);
    this.startLoop();
  }

  public setStep(step: StepId, _instant = false): void {
    this.activeStep = step;
    this.bpm = step === 'a' ? 72 : step === 'b' ? 100 : 135;
    this.emitTelemetry(true);
  }

  public setParam(key: string, value: number | string | boolean): void {
    this.autoPlayStatus = 'idle';
    if (key === 'bpm' && typeof value === 'number') this.bpm = value;
    if (key === 'circuitFocus' && (value === 'both' || value === 'pulmonary' || value === 'systemic')) {
      this.circuitFocus = value;
    }
    this.activeStep = this.bpm <= 80 ? 'a' : this.bpm <= 115 ? 'b' : 'c';
    this.emitTelemetry(true);
  }

  protected onUpdate(dt: number, elapsed: number): void {
    const beatsPerSec = this.bpm / 60;
    const beatWave = Math.pow(Math.max(0, Math.sin(elapsed * beatsPerSec * Math.PI * 2)), 4);
    this.heartGroup.scale.setScalar(1 + beatWave * 0.13);

    this.flowT = (this.flowT + dt * beatsPerSec * 0.18) % 1;

    const showPulm = this.circuitFocus === 'both' || this.circuitFocus === 'pulmonary';
    const showSys = this.circuitFocus === 'both' || this.circuitFocus === 'systemic';
    this.pulmTube.visible = showPulm;
    this.sysTube.visible = showSys;

    this.pulmCells.forEach((m, i) => {
      m.visible = showPulm;
      const u = (i / this.pulmCells.length + this.flowT) % 1;
      this.pulmCurve.getPointAt(u, m.position);
      // Blue going to lungs (u < 0.5), bright red returning from lungs (u >= 0.5)
      (m.material as THREE.MeshStandardMaterial).color.setHex(u < 0.48 ? 0x3b82f6 : 0xef4444);
    });

    this.sysCells.forEach((m, i) => {
      m.visible = showSys;
      const u = (i / this.sysCells.length + this.flowT) % 1;
      this.sysCurve.getPointAt(u, m.position);
      // Bright red going to organs (u < 0.5), blue returning to heart (u >= 0.5)
      (m.material as THREE.MeshStandardMaterial).color.setHex(u < 0.48 ? 0xef4444 : 0x3b82f6);
    });
  }

  protected getTelemetry(): LabTelemetry {
    const flowL = (this.bpm * 0.07).toFixed(1).replace('.', ',');
    return {
      activeStep: this.activeStep,
      readoutValue: `${this.bpm}`,
      readoutUnit: 'nhịp/phút',
      readoutTone: this.bpm > 115 ? 'orange' : this.bpm > 85 ? 'amber' : 'emerald',
      secondaryMetric: `Lưu lượng tim ≈ ${flowL} L/phút`,
      stateText: this.bpm <= 80 ? 'Nghỉ ngơi' : this.bpm <= 115 ? 'Vận động nhẹ' : 'Vận động mạnh',
      statusSubtitle: `Tim đập ${this.bpm} nhịp/phút bơm ≈ ${flowL} L máu/phút qua vòng tuần hoàn nhỏ (phổi) và lớn (cơ thể).`,
      phaseIndex: this.activeStep === 'a' ? 1 : this.activeStep === 'b' ? 2 : 3,
      progress: (this.bpm - 55) / 90,
      autoPlayStatus: this.autoPlayStatus,
      isPaused: this.isPaused,
      params: { bpm: this.bpm, circuitFocus: this.circuitFocus }
    };
  }
}

// ============================================================================
// 15. KHTN 8 — Bài 34: Hệ hô hấp & Thông khí phổi 3D
// ============================================================================
class RespiratoryScene extends BaseLabScene {
  private breathRate = 16;
  private depth = 70;

  private leftLung!: THREE.Mesh;
  private rightLung!: THREE.Mesh;
  private diaphragm!: THREE.Mesh;
  private airParticles: { mesh: THREE.Mesh; off: number }[] = [];
  private breathPhase = 0;

  constructor(container: HTMLElement, onTelemetry: (t: LabTelemetry) => void) {
    super(
      container,
      onTelemetry,
      {
        overview: { pos: [0, 1.75, 5.2], target: [0, 1.3, 0] },
        closeup: { pos: [0, 1.5, 3.0], target: [0, 1.3, 0] },
        top: { pos: [0, 5.0, 1.5], target: [0, 1.2, 0] }
      },
      0x0d1b2a
    );

    buildLabStage(this.scene, { showBench: false });

    // Trachea with cartilage C-rings
    const tracheaMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.45 });
    const trachea = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 1.1, 18), tracheaMat);
    trachea.position.set(0, 2.35, 0);
    this.scene.add(trachea);

    for (let i = 0; i < 6; i++) {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.155, 0.022, 8, 20), tracheaMat);
      ring.rotation.x = Math.PI / 2;
      ring.position.set(0, 1.95 + i * 0.15, 0);
      this.scene.add(ring);
    }

    // Bronchi branches
    for (const dir of [-1, 1]) {
      const bronchus = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.08, 0.65, 14), tracheaMat);
      bronchus.position.set(dir * 0.25, 1.68, 0);
      bronchus.rotation.z = dir * 0.72;
      this.scene.add(bronchus);
    }

    // Left & Right Lungs
    const lungMat = new THREE.MeshPhysicalMaterial({
      color: 0xfb7185,
      roughness: 0.42,
      transparent: true,
      opacity: 0.85
    });
    this.leftLung = new THREE.Mesh(new THREE.SphereGeometry(0.62, 26, 26), lungMat);
    this.leftLung.scale.set(0.88, 1.48, 0.78);
    this.leftLung.position.set(-0.78, 1.25, 0);
    this.scene.add(this.leftLung);

    this.rightLung = new THREE.Mesh(new THREE.SphereGeometry(0.62, 26, 26), lungMat);
    this.rightLung.scale.set(0.88, 1.48, 0.78);
    this.rightLung.position.set(0.78, 1.25, 0);
    this.scene.add(this.rightLung);

    // Arched diaphragm dome
    this.diaphragm = new THREE.Mesh(
      new THREE.SphereGeometry(1.42, 28, 16, 0, Math.PI * 2, 0, Math.PI * 0.38),
      new THREE.MeshStandardMaterial({ color: 0x10b981, roughness: 0.45, side: THREE.DoubleSide })
    );
    this.diaphragm.position.set(0, -0.32, 0);
    this.scene.add(this.diaphragm);

    const dLbl = makeLabelSprite('Cơ hoành', '#047857', '#ffffff', 0.85);
    dLbl.position.set(0, 0.08, 0.85);
    this.scene.add(dLbl);

    // Airflow O2/CO2 particles inside trachea
    const pGeo = new THREE.SphereGeometry(0.045, 10, 10);
    for (let i = 0; i < 14; i++) {
      const m = new THREE.Mesh(pGeo, new THREE.MeshBasicMaterial({ color: 0x38bdf8 }));
      this.scene.add(m);
      this.airParticles.push({ mesh: m, off: i / 14 });
    }

    this.setStep('a', true);
    this.startLoop();
  }

  public setStep(step: StepId, _instant = false): void {
    this.activeStep = step;
    if (step === 'a') {
      this.breathRate = 16;
      this.depth = 65;
    } else if (step === 'b') {
      this.breathRate = 12;
      this.depth = 100;
    } else {
      this.breathRate = 30;
      this.depth = 85;
    }
    this.emitTelemetry(true);
  }

  public setParam(key: string, value: number | string | boolean): void {
    this.autoPlayStatus = 'idle';
    if (key === 'breathRate' && typeof value === 'number') this.breathRate = value;
    if (key === 'depth' && typeof value === 'number') this.depth = value;
    this.activeStep = this.breathRate >= 24 ? 'c' : this.depth >= 90 ? 'b' : 'a';
    this.emitTelemetry(true);
  }

  protected onUpdate(dt: number): void {
    const hz = this.breathRate / 60;
    this.breathPhase = (this.breathPhase + dt * hz * Math.PI * 2) % (Math.PI * 2);
    const wave = (Math.sin(this.breathPhase) + 1) / 2; // 0 = exhaled, 1 = inhaled
    const inhaling = Math.cos(this.breathPhase) >= 0;
    const amp = (this.depth / 100) * 0.24;

    // Lungs expand on inhale
    const sx = 0.88 + wave * amp;
    const sy = 1.44 + wave * amp * 1.15;
    const sz = 0.78 + wave * amp;
    this.leftLung.scale.set(sx, sy, sz);
    this.rightLung.scale.set(sx, sy, sz);

    // Diaphragm contracts downward on inhale, relaxes upward on exhale
    this.diaphragm.position.y = -0.26 - wave * (0.34 * (this.depth / 100));
    this.diaphragm.scale.y = 1 - wave * 0.28;

    // Airflow particles down (O2 cyan) on inhale, up (CO2 orange) on exhale
    for (const p of this.airParticles) {
      const prog = ((this.breathPhase / (Math.PI * 2)) * 2 + p.off) % 1;
      const y = inhaling ? THREE.MathUtils.lerp(2.95, 1.6, prog) : THREE.MathUtils.lerp(1.6, 2.95, prog);
      p.mesh.position.set(Math.sin(p.off * 18) * 0.06, y, 0.18);
      (p.mesh.material as THREE.MeshBasicMaterial).color.setHex(inhaling ? 0x38bdf8 : 0xfb923c);
    }
  }

  protected getTelemetry(): LabTelemetry {
    const inhaling = Math.cos(this.breathPhase) >= 0;
    const tidalMl = Math.round(350 + (this.depth / 100) * 450);
    const ventL = ((tidalMl * this.breathRate) / 1000).toFixed(1).replace('.', ',');
    return {
      activeStep: this.activeStep,
      readoutValue: `${this.breathRate}`,
      readoutUnit: 'lần/phút',
      readoutTone: inhaling ? 'blue' : 'orange',
      secondaryMetric: `Khí lưu thông: ${tidalMl} mL · Thông khí: ${ventL} L/phút`,
      stateText: inhaling ? 'Hít vào — Cơ hoành hạ, phổi nở rộng' : 'Thở ra — Cơ hoành nâng, đẩy CO₂ ra ngoài',
      statusSubtitle: inhaling
        ? 'Đang hít vào: cơ hoành hạ xuống làm $V_{\\text{lồng ngực}}$ tăng → áp suất phổi giảm → $\\text{O}_2$ tràn vào phế nang.'
        : 'Đang thở ra: cơ hoành dãn nâng lên ép phổi đẩy khí giàu $\\text{CO}_2$ qua khí quản ra ngoài.',
      phaseIndex: this.activeStep === 'a' ? 1 : this.activeStep === 'b' ? 2 : 3,
      progress: (this.breathRate - 10) / 24,
      autoPlayStatus: this.autoPlayStatus,
      isPaused: this.isPaused,
      params: { breathRate: this.breathRate, depth: this.depth }
    };
  }
}

// ============================================================================
// 16. KHTN 9 — Bài 38: Cấu trúc xoắn kép DNA & Nhân đôi bán bảo toàn 3D
// ============================================================================
interface BasePairNodes {
  leftBackbone: THREE.Mesh;
  rightBackbone: THREE.Mesh;
  leftBase: THREE.Mesh;
  rightBase: THREE.Mesh;
  newRightBackbone: THREE.Mesh;
  newLeftBackbone: THREE.Mesh;
  newRightBase: THREE.Mesh;
  newLeftBase: THREE.Mesh;
  baseIdx: number;
}

const SEQUENCE: ('AT' | 'TA' | 'GC' | 'CG')[] = [
  'AT', 'GC', 'TA', 'CG', 'GC', 'AT', 'CG', 'TA',
  'AT', 'GC', 'CG', 'TA', 'GC', 'AT', 'TA', 'CG'
];
const BASE_COLOR: Record<string, number> = { A: 0xef4444, T: 0xf59e0b, G: 0x10b981, C: 0x3b82f6 };

class DnaReplicationScene extends BaseLabScene {
  private unzip = 0;
  private curUnzip = 0;
  private spinSpeed = 0.8;

  private dnaGroup!: THREE.Group;
  private pairs: BasePairNodes[] = [];

  constructor(container: HTMLElement, onTelemetry: (t: LabTelemetry) => void) {
    super(
      container,
      onTelemetry,
      {
        overview: { pos: [0, 0.5, 6.6], target: [0, 0.2, 0] },
        closeup: { pos: [0, 0.3, 3.6], target: [0, 0.2, 0] },
        top: { pos: [0, 6.2, 1.4], target: [0, 0, 0] }
      },
      0x0a1426
    );

    buildLabStage(this.scene, { showBench: false });
    this.dnaGroup = new THREE.Group();
    this.scene.add(this.dnaGroup);

    const bbGeo = new THREE.SphereGeometry(0.115, 14, 14);
    const rungGeo = new THREE.CylinderGeometry(0.052, 0.052, 0.54, 10);
    rungGeo.rotateZ(Math.PI / 2);

    const parentBBMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.3, metalness: 0.25 });
    const daughterBBMat = new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.25, emissive: 0x0369a1, emissiveIntensity: 0.35 });

    SEQUENCE.forEach((pair, idx) => {
      const [b1, b2] = pair.split('');
      const mat1 = new THREE.MeshStandardMaterial({ color: BASE_COLOR[b1], roughness: 0.35 });
      const mat2 = new THREE.MeshStandardMaterial({ color: BASE_COLOR[b2], roughness: 0.35 });

      const leftBackbone = new THREE.Mesh(bbGeo, parentBBMat);
      const rightBackbone = new THREE.Mesh(bbGeo, parentBBMat);
      const leftBase = new THREE.Mesh(rungGeo, mat1);
      const rightBase = new THREE.Mesh(rungGeo, mat2);

      // Complementary newly synthesized strands
      const newRightBackbone = new THREE.Mesh(bbGeo, daughterBBMat);
      const newLeftBackbone = new THREE.Mesh(bbGeo, daughterBBMat);
      const newRightBase = new THREE.Mesh(rungGeo, mat2);
      const newLeftBase = new THREE.Mesh(rungGeo, mat1);

      this.dnaGroup.add(
        leftBackbone,
        rightBackbone,
        leftBase,
        rightBase,
        newRightBackbone,
        newLeftBackbone,
        newRightBase,
        newLeftBase
      );

      this.pairs.push({
        leftBackbone,
        rightBackbone,
        leftBase,
        rightBase,
        newRightBackbone,
        newLeftBackbone,
        newRightBase,
        newLeftBase,
        baseIdx: idx
      });
    });

    this.setStep('a', true);
    this.startLoop();
  }

  public setStep(step: StepId, instant = false): void {
    this.activeStep = step;
    this.unzip = step === 'a' ? 0 : step === 'b' ? 50 : 100;
    if (instant) this.curUnzip = this.unzip;
    this.emitTelemetry(true);
  }

  public setParam(key: string, value: number | string | boolean): void {
    this.autoPlayStatus = 'idle';
    if (key === 'unzip' && typeof value === 'number') this.unzip = value;
    if (key === 'spinSpeed' && typeof value === 'number') this.spinSpeed = value;
    this.activeStep = this.unzip < 15 ? 'a' : this.unzip < 85 ? 'b' : 'c';
    this.emitTelemetry(true);
  }

  protected onUpdate(dt: number): void {
    this.curUnzip += (this.unzip - this.curUnzip) * (1 - Math.exp(-5 * dt));
    this.dnaGroup.rotation.y += dt * 0.45 * this.spinSpeed;

    const uFrac = this.curUnzip / 100;
    const count = this.pairs.length;

    for (const p of this.pairs) {
      const idx = p.baseIdx;
      const y = (idx - (count - 1) / 2) * 0.31;
      const angle = idx * 0.52;
      const rad = 0.62;

      // Bottom pairs unzip first (idx 0..15)
      const pairThreshold = idx / count;
      const openAmt = THREE.MathUtils.clamp((uFrac - pairThreshold * 0.72) / 0.28, 0, 1);
      const forkShift = openAmt * 1.18;

      const cos = Math.cos(angle);
      const sin = Math.sin(angle);

      // Left helix center at -forkShift, right helix center at +forkShift
      p.leftBackbone.position.set(-forkShift + cos * rad, y, sin * rad);
      p.leftBase.position.set(-forkShift + cos * (rad * 0.46), y, sin * (rad * 0.46));
      p.leftBase.rotation.y = -angle;

      p.rightBackbone.position.set(forkShift - cos * rad, y, -sin * rad);
      p.rightBase.position.set(forkShift - cos * (rad * 0.46), y, -sin * (rad * 0.46));
      p.rightBase.rotation.y = -angle;

      // Daughter complementary strands materialize smoothly once unzipped
      const showDaughter = openAmt > 0.35;
      const dScale = THREE.MathUtils.clamp((openAmt - 0.35) / 0.5, 0.001, 1);

      p.newRightBackbone.visible = showDaughter;
      p.newRightBase.visible = showDaughter;
      p.newLeftBackbone.visible = showDaughter;
      p.newLeftBase.visible = showDaughter;

      if (showDaughter) {
        p.newRightBackbone.position.set(-forkShift - cos * rad, y, -sin * rad);
        p.newRightBackbone.scale.setScalar(dScale);
        p.newRightBase.position.set(-forkShift - cos * (rad * 0.46), y, -sin * (rad * 0.46));
        p.newRightBase.rotation.y = -angle;
        p.newRightBase.scale.setScalar(dScale);

        p.newLeftBackbone.position.set(forkShift + cos * rad, y, sin * rad);
        p.newLeftBackbone.scale.setScalar(dScale);
        p.newLeftBase.position.set(forkShift + cos * (rad * 0.46), y, sin * (rad * 0.46));
        p.newLeftBase.rotation.y = -angle;
        p.newLeftBase.scale.setScalar(dScale);
      }
    }
  }

  protected getTelemetry(): LabTelemetry {
    const pct = Math.round(this.unzip);
    return {
      activeStep: this.activeStep,
      readoutValue: `${pct}%`,
      readoutUnit: 'Nhân đôi DNA',
      readoutTone: pct >= 85 ? 'emerald' : pct > 10 ? 'blue' : 'teal',
      secondaryMetric: '16 cặp Nu · A=T (Đỏ–Vàng) · G=C (Lục–Lam)',
      stateText:
        pct < 15
          ? 'Chuỗi xoắn kép DNA nguyên vẹn'
          : pct < 85
            ? 'Đang mở xoắn chạc chữ Y & lắp ghép bổ sung'
            : 'Hoàn tất 2 phân tử DNA con bán bảo toàn',
      statusSubtitle:
        pct < 15
          ? 'Hai mạch polynucleotide xoắn đều, liên kết bổ sung $A - T$ và $G - C$.'
          : 'Mỗi mạch gốc làm khuôn tổng hợp mạch mới (xanh dương) tạo 2 phân tử DNA con giống hệt nhau.',
      phaseIndex: this.activeStep === 'a' ? 1 : this.activeStep === 'b' ? 2 : 3,
      progress: pct / 100,
      autoPlayStatus: this.autoPlayStatus,
      isPaused: this.isPaused,
      params: { unzip: this.unzip, spinSpeed: this.spinSpeed }
    };
  }
}

// ============================================================================
// 17. KHTN 9 — Bài 42: Quần thể sinh vật trên cạn ở Rừng mưa nhiệt đới 3D
// ============================================================================
type DistributionMode = 'group' | 'uniform' | 'random';
type AgeGroup = 'juvenile' | 'adult' | 'elder';

interface DeerActor {
  root: THREE.Group;
  ring: THREE.Mesh;
  ageGroup: AgeGroup;
  baseScale: number;
  phase: number;
  groupTarget: THREE.Vector3;
  uniformTarget: THREE.Vector3;
  randomTarget: THREE.Vector3;
  wanderRadius: number;
}

class RainforestPopulationScene extends BaseLabScene {
  private density = 16;
  private distribution: DistributionMode = 'group';
  private rainfall = 80;
  private showStrata = true;

  private strataGroup!: THREE.Group;
  private canopyMaterials: THREE.MeshStandardMaterial[] = [];
  private canopyCrowns: { mesh: THREE.Object3D; baseRotZ: number; phase: number }[] = [];
  private grassPatches: { mesh: THREE.Mesh; mat: THREE.MeshStandardMaterial; baseScale: number }[] = [];
  private deerActors: DeerActor[] = [];
  private flyers: { group: THREE.Group; radius: number; height: number; speed: number; phase: number }[] = [];
  private sunbeams: THREE.Mesh[] = [];
  private rainPoints!: THREE.Points;
  private rainPositions!: Float32Array;
  private rainMat!: THREE.PointsMaterial;
  private streamShimmer!: THREE.Mesh;
  private labelSprites: THREE.Sprite[] = [];

  private simTime = 0;

  constructor(container: HTMLElement, onTelemetry: (t: LabTelemetry) => void) {
    super(
      container,
      onTelemetry,
      {
        overview: { pos: [6.5, 5.15, 7.65], target: [0.35, 1.35, 0] },
        closeup: { pos: [1.85, 1.45, 3.45], target: [0.0, 0.42, 0.35] },
        top: { pos: [0.0, 8.65, 1.25], target: [0, 0.15, 0] }
      },
      0x071a16
    );

    buildLabStage(this.scene, { showBench: false });

    // Extra warm sunlight directional beam for lush tropical canopy depth
    const sun = new THREE.DirectionalLight(0xfef3c7, 0.95);
    sun.position.set(5.5, 9.0, 4.5);
    this.scene.add(sun);

    this.buildDioramaBase();
    this.buildRainforestStrata();
    this.buildForestFloorFlora();
    this.buildTerrestrialPopulation();
    this.buildCanopyFlyers();
    this.buildClimateEffects();

    this.setStep('b', true);
    this.startLoop();
  }

  private getCarryingCapacity(): number {
    return Math.round(10 + (this.rainfall / 100) * 14);
  }

  private buildDioramaBase(): void {
    const baseGroup = new THREE.Group();
    this.scene.add(baseGroup);

    // Cutaway geological block (1 ha ecological plot = 5.4 x 5.4 units)
    const bedrock = new THREE.Mesh(
      new THREE.BoxGeometry(5.5, 0.38, 5.5),
      new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.92 })
    );
    bedrock.position.y = -0.52;
    baseGroup.add(bedrock);

    const lateriteSoil = new THREE.Mesh(
      new THREE.BoxGeometry(5.52, 0.28, 5.52),
      new THREE.MeshStandardMaterial({ color: 0x6b3a1e, roughness: 0.9 })
    );
    lateriteSoil.position.y = -0.2;
    baseGroup.add(lateriteSoil);

    const humusTop = new THREE.Mesh(
      new THREE.BoxGeometry(5.56, 0.14, 5.56),
      new THREE.MeshStandardMaterial({ color: 0x1c3f26, roughness: 0.88 })
    );
    humusTop.position.y = -0.02;
    humusTop.receiveShadow = true;
    baseGroup.add(humusTop);

    // Subtle 1-hectare ecological survey grid
    const grid = new THREE.GridHelper(5.2, 5, 0x34d399, 0x1d4d38);
    grid.position.y = 0.056;
    const gMat = grid.material as THREE.Material;
    gMat.transparent = true;
    gMat.opacity = 0.24;
    baseGroup.add(grid);

    // Winding tropical stream running across the plot
    const streamShape = new THREE.Shape();
    streamShape.moveTo(-2.72, -0.36);
    streamShape.bezierCurveTo(-1.1, -0.78, 0.9, 0.56, 2.72, 0.14);
    streamShape.lineTo(2.72, 0.68);
    streamShape.bezierCurveTo(0.85, 1.08, -1.15, -0.22, -2.72, 0.16);
    streamShape.closePath();

    const streamGeo = new THREE.ShapeGeometry(streamShape, 24);
    streamGeo.rotateX(-Math.PI / 2);
    const streamMesh = new THREE.Mesh(
      streamGeo,
      new THREE.MeshPhysicalMaterial({
        color: 0x0ea5e9,
        roughness: 0.12,
        metalness: 0.05,
        transmission: 0.25,
        transparent: true,
        opacity: 0.86
      })
    );
    streamMesh.position.y = 0.062;
    baseGroup.add(streamMesh);

    // Shimmer reflection plane on water
    this.streamShimmer = new THREE.Mesh(
      streamGeo,
      new THREE.MeshBasicMaterial({ color: 0xbae6fd, transparent: true, opacity: 0.16 })
    );
    this.streamShimmer.position.y = 0.068;
    baseGroup.add(this.streamShimmer);

    // River pebbles & fallen mossy log (decomposer habitat)
    const rockGeo = new THREE.DodecahedronGeometry(0.13, 0);
    const rockMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.85 });
    const rocks: [number, number, number][] = [
      [-2.1, 0.09, -0.4],
      [-1.3, 0.08, 0.42],
      [0.35, 0.09, -0.42],
      [1.45, 0.08, 0.72],
      [2.25, 0.09, -0.05]
    ];
    rocks.forEach(([x, y, z], i) => {
      const m = new THREE.Mesh(rockGeo, rockMat);
      m.position.set(x, y, z);
      m.scale.set(1.25, 0.55, 0.9 + (i % 2) * 0.35);
      m.rotation.y = i * 0.9;
      baseGroup.add(m);
    });

    // Fallen mossy log with decomposer mushrooms
    const log = new THREE.Mesh(
      new THREE.CylinderGeometry(0.12, 0.14, 1.15, 10),
      new THREE.MeshStandardMaterial({ color: 0x4b3423, roughness: 0.92 })
    );
    log.rotation.z = Math.PI / 2;
    log.rotation.y = 0.42;
    log.position.set(-1.35, 0.15, 1.55);
    baseGroup.add(log);

    const capMat = new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.45 });
    const stemMat = new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.7 });
    for (let i = 0; i < 4; i++) {
      const g = new THREE.Group();
      const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.024, 0.09, 7), stemMat);
      stem.position.y = 0.045;
      const cap = new THREE.Mesh(new THREE.SphereGeometry(0.055, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.55), capMat);
      cap.position.y = 0.09;
      g.add(stem, cap);
      g.position.set(-1.55 + i * 0.15, 0.23, 1.48 + (i % 2) * 0.12);
      g.scale.setScalar(0.8 + (i % 2) * 0.35);
      baseGroup.add(g);
    }
  }

  private buildTree(
    x: number,
    z: number,
    trunkH: number,
    trunkR: number,
    crownR: number,
    crownColor: number,
    emergent: boolean
  ): THREE.Group {
    const tree = new THREE.Group();
    tree.position.set(x, 0.05, z);

    const trunkMat = new THREE.MeshStandardMaterial({
      color: emergent ? 0x5c3d28 : 0x4e3524,
      roughness: 0.92,
      transparent: true,
      opacity: 1
    });
    this.canopyMaterials.push(trunkMat);

    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(trunkR * 0.62, trunkR, trunkH, 10), trunkMat);
    trunk.position.y = trunkH / 2;
    tree.add(trunk);

    // Buttress roots (rễ bạnh vè — hallmark of tropical rainforest giants)
    if (emergent) {
      const finGeo = new THREE.BoxGeometry(trunkR * 0.35, 0.72, trunkR * 2.1);
      for (let i = 0; i < 4; i++) {
        const fin = new THREE.Mesh(finGeo, trunkMat);
        const a = (i * Math.PI) / 2 + 0.35;
        fin.position.set(Math.cos(a) * trunkR * 0.85, 0.28, Math.sin(a) * trunkR * 0.85);
        fin.rotation.y = -a + Math.PI / 2;
        fin.rotation.x = 0.24;
        tree.add(fin);
      }
      // Epiphytic tropical orchid cluster clinging to emergent trunk
      const orchidMat = new THREE.MeshStandardMaterial({
        color: 0xe879f9,
        emissive: 0x86198f,
        emissiveIntensity: 0.25,
        roughness: 0.4,
        transparent: true,
        opacity: 1
      });
      this.canopyMaterials.push(orchidMat);
      for (let k = 0; k < 3; k++) {
        const petal = new THREE.Mesh(new THREE.OctahedronGeometry(0.085, 0), orchidMat);
        petal.position.set(trunkR * 0.88, trunkH * 0.48 + k * 0.09, (k - 1) * 0.08);
        tree.add(petal);
      }
    }

    // Multi-lobed organic canopy crown
    const crownGroup = new THREE.Group();
    crownGroup.position.y = trunkH;
    const crownMat = new THREE.MeshStandardMaterial({
      color: crownColor,
      roughness: 0.78,
      transparent: true,
      opacity: 1
    });
    this.canopyMaterials.push(crownMat);

    const lobes: [number, number, number, number][] = emergent
      ? [
          [0, 0.22, 0, 1.0],
          [-0.65, 0.06, 0.28, 0.74],
          [0.64, 0.08, -0.22, 0.78],
          [0.12, 0.1, 0.62, 0.68],
          [-0.18, 0.06, -0.58, 0.7]
        ]
      : [
          [0, 0.14, 0, 0.92],
          [-0.48, -0.02, 0.24, 0.68],
          [0.46, 0.02, -0.25, 0.66],
          [0.1, 0.04, 0.44, 0.6]
        ];

    const sphereGeo = new THREE.DodecahedronGeometry(crownR, 1);
    lobes.forEach(([lx, ly, lz, sc]) => {
      const m = new THREE.Mesh(sphereGeo, crownMat);
      m.position.set(lx * crownR, ly * crownR, lz * crownR);
      m.scale.set(sc * 1.15, sc * 0.68, sc * 1.05);
      crownGroup.add(m);
    });

    // Hanging liana vine on canopy trees
    const vineMat = new THREE.MeshStandardMaterial({
      color: 0x3f6212,
      roughness: 0.85,
      transparent: true,
      opacity: 0.9
    });
    this.canopyMaterials.push(vineMat);
    const vine = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, trunkH * 0.58, 5), vineMat);
    vine.position.set(crownR * 0.45, -trunkH * 0.3, crownR * 0.2);
    crownGroup.add(vine);

    tree.add(crownGroup);
    this.canopyCrowns.push({ mesh: crownGroup, baseRotZ: 0, phase: x * 1.3 + z * 0.9 });
    return tree;
  }

  private buildRainforestStrata(): void {
    this.strataGroup = new THREE.Group();
    this.scene.add(this.strataGroup);

    // Stratum 1: Emergent giant trees (Tầng vượt tán 35–45m)
    this.strataGroup.add(this.buildTree(-1.82, -1.68, 3.25, 0.22, 0.95, 0x16a34a, true));
    this.strataGroup.add(this.buildTree(1.75, -1.72, 3.05, 0.2, 0.9, 0x22c55e, true));

    // Stratum 2: Dense Canopy trees (Tầng tán rừng 20–30m)
    const canopySpecs: [number, number, number, number, number, number][] = [
      [-2.15, 0.95, 2.05, 0.14, 0.72, 0x15803d],
      [2.12, 0.98, 2.15, 0.14, 0.76, 0x166534],
      [-0.35, -2.02, 2.32, 0.15, 0.78, 0x15803d],
      [0.72, -1.95, 1.98, 0.13, 0.68, 0x14532d],
      [-2.05, -0.58, 1.88, 0.12, 0.64, 0x166534],
      [2.18, -0.52, 1.95, 0.13, 0.66, 0x15803d]
    ];
    canopySpecs.forEach(([x, z, h, r, cr, col]) => {
      this.strataGroup.add(this.buildTree(x, z, h, r, cr, col, false));
    });

    // Stratum 3: Understory saplings & shade-loving shrubs
    const underSpecs: [number, number, number][] = [
      [-1.18, -1.32, 0.95],
      [1.22, -1.25, 0.9],
      [-1.92, 1.88, 0.82],
      [1.92, 1.85, 0.86]
    ];
    underSpecs.forEach(([x, z, h]) => {
      this.strataGroup.add(this.buildTree(x, z, h, 0.075, 0.42, 0x059669, false));
    });

    // Clear 3D educational strata labels positioned cleanly inside default overview frame
    const l1 = makeLabelSprite('Tầng vượt tán (35–45m)', '#15803d', '#f8fafc', 1.15);
    l1.position.set(-1.35, 3.88, -1.55);
    const l2 = makeLabelSprite('Tầng tán rừng (20–30m)', '#047857', '#f8fafc', 1.1);
    l2.position.set(-0.22, 2.86, -1.85);
    const l3 = makeLabelSprite('Tầng dưới tán & Thảm tươi', '#0f766e', '#f8fafc', 1.05);
    l3.position.set(-2.05, 1.38, 1.28);
    const l4 = makeLabelSprite('Quần thể Hươu rừng (1 ha)', '#b45309', '#f8fafc', 1.05);
    l4.position.set(-0.2, 0.92, 2.22);

    this.labelSprites = [l1, l2, l3, l4];
    this.strataGroup.add(l1, l2, l3);
    this.scene.add(l4);
  }

  private buildForestFloorFlora(): void {
    const floraGroup = new THREE.Group();
    this.scene.add(floraGroup);

    // Lush tropical fern rosettes (dương xỉ)
    const fernMat = new THREE.MeshStandardMaterial({ color: 0x10b981, roughness: 0.75, side: THREE.DoubleSide });
    const frondGeo = new THREE.ConeGeometry(0.11, 0.36, 4);
    const fernSpots: [number, number][] = [
      [-1.5, -1.2],
      [1.45, -1.15],
      [-1.85, 0.45],
      [1.82, 0.52],
      [-0.85, 1.98],
      [0.95, 1.95],
      [0.12, -1.52]
    ];
    fernSpots.forEach(([fx, fz]) => {
      const rosette = new THREE.Group();
      rosette.position.set(fx, 0.08, fz);
      for (let i = 0; i < 6; i++) {
        const frond = new THREE.Mesh(frondGeo, fernMat);
        const a = (i * Math.PI) / 3;
        frond.position.set(Math.cos(a) * 0.12, 0.08, Math.sin(a) * 0.12);
        frond.rotation.z = -Math.cos(a) * 0.95;
        frond.rotation.x = Math.sin(a) * 0.95;
        rosette.add(frond);
      }
      floraGroup.add(rosette);
    });

    // Dynamic herb/grass food patches (react to grazing pressure & rainfall!)
    const patchGeo = new THREE.ConeGeometry(0.16, 0.24, 6);
    const patchCoords: [number, number][] = [
      [-0.95, 0.85], [-0.55, 1.25], [-0.15, 0.95], [0.55, 1.15], [1.05, 0.82],
      [1.25, 1.48], [-1.15, -0.58], [-0.45, -0.95], [0.25, -0.82], [0.95, -0.68],
      [1.38, -0.25], [-1.45, 0.18], [-0.12, 1.68], [0.68, 1.72], [-0.72, -1.35],
      [0.52, -1.38], [0.02, 0.15], [-0.88, 0.12]
    ];
    patchCoords.forEach(([px, pz], idx) => {
      const mat = new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.82 });
      const mesh = new THREE.Mesh(patchGeo, mat);
      const baseScale = 0.78 + (idx % 3) * 0.18;
      mesh.position.set(px, 0.14, pz);
      mesh.scale.set(baseScale, baseScale, baseScale);
      floraGroup.add(mesh);
      this.grassPatches.push({ mesh, mat, baseScale });
    });
  }

  private createDeerMesh(ageGroup: AgeGroup): { root: THREE.Group; ring: THREE.Mesh } {
    const root = new THREE.Group();
    const coatHex = ageGroup === 'juvenile' ? 0xf59e0b : ageGroup === 'adult' ? 0xc26a2e : 0x78716c;
    const coatMat = new THREE.MeshStandardMaterial({ color: coatHex, roughness: 0.68 });
    const legMat = new THREE.MeshStandardMaterial({ color: 0x451a03, roughness: 0.85 });
    const whiteMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.5 });

    // Torso
    const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.085, 0.18, 6, 10), coatMat);
    body.rotation.z = Math.PI / 2;
    body.position.set(0, 0.23, 0);
    root.add(body);

    // Juvenile pale spots
    if (ageGroup === 'juvenile') {
      const spotGeo = new THREE.SphereGeometry(0.018, 6, 6);
      for (const [sx, sy, sz] of [
        [-0.04, 0.28, 0.06],
        [0.03, 0.29, 0.06],
        [-0.03, 0.28, -0.06],
        [0.04, 0.29, -0.06]
      ]) {
        const sp = new THREE.Mesh(spotGeo, whiteMat);
        sp.position.set(sx, sy, sz);
        root.add(sp);
      }
    }

    // Neck & Head
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.05, 0.15, 8), coatMat);
    neck.position.set(0.11, 0.31, 0);
    neck.rotation.z = -0.35;
    root.add(neck);

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.055, 10, 8), coatMat);
    head.scale.set(1.3, 0.9, 0.85);
    head.position.set(0.16, 0.38, 0);
    root.add(head);

    // Ears
    const earGeo = new THREE.ConeGeometry(0.018, 0.055, 5);
    for (const side of [-1, 1]) {
      const ear = new THREE.Mesh(earGeo, coatMat);
      ear.position.set(0.14, 0.425, side * 0.036);
      ear.rotation.x = side * 0.4;
      root.add(ear);
    }

    // Branching antlers on adult stags
    if (ageGroup === 'adult') {
      const antlerMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.45 });
      const stemGeo = new THREE.CylinderGeometry(0.008, 0.012, 0.12, 5);
      for (const side of [-1, 1]) {
        const a1 = new THREE.Mesh(stemGeo, antlerMat);
        a1.position.set(0.15, 0.47, side * 0.032);
        a1.rotation.x = side * 0.35;
        a1.rotation.z = 0.18;
        root.add(a1);
      }
    }

    // White tail
    const tail = new THREE.Mesh(new THREE.SphereGeometry(0.028, 6, 6), whiteMat);
    tail.position.set(-0.15, 0.25, 0);
    root.add(tail);

    // 4 slender legs
    const legGeo = new THREE.CylinderGeometry(0.014, 0.012, 0.17, 6);
    for (const [lx, lz] of [
      [-0.08, -0.042],
      [-0.08, 0.042],
      [0.08, -0.042],
      [0.08, 0.042]
    ]) {
      const leg = new THREE.Mesh(legGeo, legMat);
      leg.position.set(lx, 0.09, lz);
      root.add(leg);
    }

    // Competition warning ring (glows when density > K)
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(0.17, 0.23, 20),
      new THREE.MeshBasicMaterial({ color: 0xf97316, transparent: true, opacity: 0, side: THREE.DoubleSide })
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.015;
    root.add(ring);

    return { root, ring };
  }

  private buildTerrestrialPopulation(): void {
    const popGroup = new THREE.Group();
    this.scene.add(popGroup);

    const maxIndividuals = 28;
    // 3 natural herd clusters around the stream & feeding clearings (avoiding trunks)
    const herdCenters: [number, number][] = [
      [-0.85, 1.05],
      [0.88, 1.02],
      [0.08, -0.95]
    ];

    // Deterministic LCG for reproducible random ecological scatter
    let seed = 4209;
    const nextRand = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    };

    for (let i = 0; i < maxIndividuals; i++) {
      // Realistic age pyramid distribution: ~30% juvenile, ~52% adult, ~18% elder
      const ageGroup: AgeGroup = i % 10 < 3 ? 'juvenile' : i % 10 < 8 ? 'adult' : 'elder';
      const baseScale = ageGroup === 'juvenile' ? 0.68 : ageGroup === 'adult' ? 1.02 : 0.92;
      const { root, ring } = this.createDeerMesh(ageGroup);
      root.scale.setScalar(baseScale);

      // 1) Grouped (Theo nhóm): clustered tightly around 3 clearings
      const hc = herdCenters[i % herdCenters.length];
      const angleG = ((Math.floor(i / 3) * 2.399) % (Math.PI * 2)) + 0.2;
      const radG = ageGroup === 'juvenile' ? 0.22 + (i % 3) * 0.1 : 0.35 + (Math.floor(i / 3) % 4) * 0.16;
      const groupTarget = new THREE.Vector3(
        THREE.MathUtils.clamp(hc[0] + Math.cos(angleG) * radG, -1.7, 1.7),
        0.055,
        THREE.MathUtils.clamp(hc[1] + Math.sin(angleG) * radG, -1.45, 1.95)
      );

      // 2) Uniform (Đồng đều): regular staggered grid across the 1-ha plot
      const cols = 7;
      const row = Math.floor(i / cols);
      const col = i % cols;
      const ux = -1.68 + col * 0.56 + (row % 2 === 1 ? 0.14 : 0);
      const uz = -1.32 + row * 0.96;
      const uniformTarget = new THREE.Vector3(THREE.MathUtils.clamp(ux, -1.75, 1.75), 0.055, uz);

      // 3) Random (Ngẫu nhiên): seeded scatter
      const rx = (nextRand() * 2 - 1) * 1.68;
      const rz = -1.35 + nextRand() * 3.15;
      const randomTarget = new THREE.Vector3(rx, 0.055, rz);

      root.position.copy(groupTarget);
      root.rotation.y = nextRand() * Math.PI * 2;
      popGroup.add(root);

      this.deerActors.push({
        root,
        ring,
        ageGroup,
        baseScale,
        phase: i * 0.77,
        groupTarget,
        uniformTarget,
        randomTarget,
        wanderRadius: 0.09 + (i % 3) * 0.03
      });
    }
  }

  private buildCanopyFlyers(): void {
    // 5 colorful tropical butterflies / birds gliding gently around understory & canopy
    const wingColors = [0x38bdf8, 0xfbbf24, 0x34d399, 0xf472b6, 0x60a5fa];
    const wingGeo = new THREE.PlaneGeometry(0.14, 0.09);
    for (let i = 0; i < 5; i++) {
      const g = new THREE.Group();
      const mat = new THREE.MeshStandardMaterial({
        color: wingColors[i],
        emissive: wingColors[i],
        emissiveIntensity: 0.22,
        side: THREE.DoubleSide
      });
      const left = new THREE.Mesh(wingGeo, mat);
      left.position.x = -0.06;
      const right = new THREE.Mesh(wingGeo, mat);
      right.position.x = 0.06;
      g.add(left, right);
      this.scene.add(g);
      this.flyers.push({
        group: g,
        radius: 0.95 + i * 0.32,
        height: 1.35 + (i % 3) * 0.58,
        speed: 0.55 + i * 0.12,
        phase: i * 1.3
      });
    }
  }

  private buildClimateEffects(): void {
    // Diagonal sunlit shafts filtering through canopy
    const beamGeo = new THREE.ConeGeometry(0.75, 4.4, 16, 1, true);
    const beamMat = new THREE.MeshBasicMaterial({
      color: 0xfef08a,
      transparent: true,
      opacity: 0.075,
      side: THREE.DoubleSide,
      depthWrite: false
    });
    for (const [bx, bz] of [
      [-0.65, -0.35],
      [0.75, 0.45]
    ]) {
      const beam = new THREE.Mesh(beamGeo, beamMat.clone());
      beam.position.set(bx, 2.1, bz);
      beam.rotation.z = -0.22;
      this.scene.add(beam);
      this.sunbeams.push(beam);
    }

    // 180 animated tropical raindrops
    const count = 180;
    this.rainPositions = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      this.rainPositions[i * 3] = (Math.random() - 0.5) * 5.2;
      this.rainPositions[i * 3 + 1] = 0.2 + Math.random() * 4.4;
      this.rainPositions[i * 3 + 2] = (Math.random() - 0.5) * 5.2;
    }
    const rainGeo = new THREE.BufferGeometry();
    rainGeo.setAttribute('position', new THREE.BufferAttribute(this.rainPositions, 3));
    this.rainMat = new THREE.PointsMaterial({
      color: 0xbae6fd,
      size: 0.055,
      transparent: true,
      opacity: 0.65
    });
    this.rainPoints = new THREE.Points(rainGeo, this.rainMat);
    this.scene.add(this.rainPoints);
  }

  public setStep(step: StepId, instant = false): void {
    this.activeStep = step;
    if (step === 'a') {
      this.density = 8;
      this.distribution = 'random';
      this.rainfall = 75;
    } else if (step === 'b') {
      this.density = 16;
      this.distribution = 'group';
      this.rainfall = 85;
    } else {
      this.density = 26;
      this.distribution = 'uniform';
      this.rainfall = 45;
    }
    if (instant) {
      for (let i = 0; i < this.deerActors.length; i++) {
        const d = this.deerActors[i];
        const target =
          this.distribution === 'group'
            ? d.groupTarget
            : this.distribution === 'uniform'
              ? d.uniformTarget
              : d.randomTarget;
        d.root.position.copy(target);
      }
    }
    this.emitTelemetry(true);
  }

  public setParam(key: string, value: number | string | boolean): void {
    this.autoPlayStatus = 'idle';
    if (key === 'density' && typeof value === 'number') this.density = Math.round(value);
    if (key === 'distribution' && (value === 'group' || value === 'uniform' || value === 'random')) {
      this.distribution = value;
    }
    if (key === 'rainfall' && typeof value === 'number') this.rainfall = Math.round(value);
    if (key === 'showStrata' && typeof value === 'boolean') this.showStrata = value;

    const k = this.getCarryingCapacity();
    this.activeStep = this.density > k ? 'c' : this.density < k * 0.55 ? 'a' : 'b';
    this.emitTelemetry(true);
  }

  protected onUpdate(dt: number): void {
    this.simTime += dt;
    const K = this.getCarryingCapacity();
    const overcrowdRatio = Math.max(0, (this.density - K) / Math.max(1, K));
    const foodRatio = THREE.MathUtils.clamp((K / Math.max(6, this.density)) * (0.65 + (this.rainfall / 100) * 0.45), 0.3, 1.15);

    // 1. Canopy cutaway visibility & gentle tropical wind sway
    const targetCanopyOpacity = this.showStrata ? 1.0 : 0.14;
    for (const mat of this.canopyMaterials) {
      mat.opacity += (targetCanopyOpacity - mat.opacity) * (1 - Math.exp(-6 * dt));
    }
    for (let i = 0; i < 3; i++) {
      if (this.labelSprites[i]) this.labelSprites[i].visible = this.showStrata;
    }
    for (const c of this.canopyCrowns) {
      c.mesh.rotation.z = c.baseRotZ + Math.sin(this.simTime * 1.1 + c.phase) * 0.025;
    }

    // 2. Dynamic flora color & vigor based on rainfall and grazing pressure
    const lushCol = new THREE.Color(0x22c55e);
    const dryCol = new THREE.Color(0xca8a04);
    const healthT = THREE.MathUtils.clamp((foodRatio - 0.35) / 0.75, 0, 1);
    for (const g of this.grassPatches) {
      g.mat.color.copy(dryCol).lerp(lushCol, healthT);
      const s = g.baseScale * (0.48 + healthT * 0.62);
      g.mesh.scale.set(s, s, s);
    }

    // 3. Stream water shimmer
    (this.streamShimmer.material as THREE.MeshBasicMaterial).opacity =
      (0.1 + 0.08 * Math.sin(this.simTime * 2.5)) * (0.45 + (this.rainfall / 100) * 0.65);

    // 4. Terrestrial population (Deer herd) movement, age groups & competition rings
    const lerpFactor = 1 - Math.exp(-3.4 * dt);
    const tmpTarget = new THREE.Vector3();
    for (let i = 0; i < this.deerActors.length; i++) {
      const actor = this.deerActors[i];
      const active = i < this.density;
      actor.root.visible = active;
      if (!active) continue;

      const baseTarget =
        this.distribution === 'group'
          ? actor.groupTarget
          : this.distribution === 'uniform'
            ? actor.uniformTarget
            : actor.randomTarget;

      // Subtle living grazing orbit around target point
      tmpTarget.set(
        baseTarget.x + Math.cos(this.simTime * 0.65 + actor.phase) * actor.wanderRadius,
        baseTarget.y + Math.abs(Math.sin(this.simTime * 2.8 + actor.phase)) * 0.018,
        baseTarget.z + Math.sin(this.simTime * 0.55 + actor.phase) * actor.wanderRadius
      );

      const dx = tmpTarget.x - actor.root.position.x;
      const dz = tmpTarget.z - actor.root.position.z;
      actor.root.position.lerp(tmpTarget, lerpFactor);

      if (dx * dx + dz * dz > 0.0004) {
        const desiredYaw = Math.atan2(-dz, dx);
        let diff = desiredYaw - actor.root.rotation.y;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        actor.root.rotation.y += diff * (1 - Math.exp(-5 * dt));
      }

      // Highlight intraspecific competition when density exceeds carrying capacity K
      const ringMat = actor.ring.material as THREE.MeshBasicMaterial;
      if (overcrowdRatio > 0) {
        ringMat.opacity = (0.35 + 0.35 * Math.sin(this.simTime * 4.5 + actor.phase)) * Math.min(1, overcrowdRatio * 2.2);
        ringMat.color.setHex(overcrowdRatio > 0.3 ? 0xef4444 : 0xf59e0b);
      } else {
        ringMat.opacity = 0;
      }
    }

    // 5. Canopy butterflies / birds flapping & gliding
    for (const f of this.flyers) {
      const t = this.simTime * f.speed + f.phase;
      f.group.position.set(Math.cos(t) * f.radius, f.height + Math.sin(t * 2.2) * 0.16, Math.sin(t) * f.radius);
      f.group.rotation.y = -t;
      const flap = Math.sin(this.simTime * 14 + f.phase) * 0.65;
      if (f.group.children[0]) f.group.children[0].rotation.z = flap;
      if (f.group.children[1]) f.group.children[1].rotation.z = -flap;
    }

    // 6. Sunbeams vs Tropical Rainfall animation
    const rainStrength = THREE.MathUtils.clamp((this.rainfall - 35) / 65, 0, 1);
    this.rainPoints.visible = rainStrength > 0.05;
    this.rainMat.opacity = rainStrength * 0.72;
    if (this.rainPoints.visible) {
      const fallSpeed = 2.6 + rainStrength * 2.4;
      for (let i = 0; i < this.rainPositions.length; i += 3) {
        this.rainPositions[i + 1] -= fallSpeed * dt;
        this.rainPositions[i] -= 0.35 * dt;
        if (this.rainPositions[i + 1] < 0.08) {
          this.rainPositions[i] = (Math.random() - 0.5) * 5.2;
          this.rainPositions[i + 1] = 4.45;
          this.rainPositions[i + 2] = (Math.random() - 0.5) * 5.2;
        }
      }
      (this.rainPoints.geometry.attributes.position as THREE.BufferAttribute).needsUpdate = true;
    }

    const sunOpacity = this.showStrata ? THREE.MathUtils.clamp(0.11 - rainStrength * 0.075, 0.02, 0.11) : 0;
    for (const b of this.sunbeams) {
      (b.material as THREE.MeshBasicMaterial).opacity = sunOpacity;
    }
  }

  protected getTelemetry(): LabTelemetry {
    const K = this.getCarryingCapacity();
    const distLabel =
      this.distribution === 'group'
        ? 'Theo nhóm'
        : this.distribution === 'uniform'
          ? 'Đồng đều'
          : 'Ngẫu nhiên';

    const juvenileCount = Math.round(this.density * 0.3);
    const adultCount = Math.round(this.density * 0.52);
    const elderCount = Math.max(1, this.density - juvenileCount - adultCount);

    const isLow = this.density < K * 0.55;
    const isOver = this.density > K;

    return {
      activeStep: this.activeStep,
      readoutValue: `${this.density}`,
      readoutUnit: `cá thể/ha (K = ${K})`,
      readoutTone: isOver ? 'orange' : isLow ? 'teal' : 'emerald',
      secondaryMetric: `Phân bố: ${distLabel} · Nhóm tuổi ${juvenileCount} non / ${adultCount} trưởng thành / ${elderCount} già · Ẩm ${this.rainfall}%`,
      stateText: isOver
        ? 'Vượt sức chứa K · Cạnh tranh cùng loài gay gắt'
        : isLow
          ? 'Mật độ thấp · Tài nguyên rừng mưa dư dả'
          : 'Cân bằng sinh thái bền vững ở rừng mưa nhiệt đới',
      statusSubtitle: isOver
        ? `Mật độ $D = ${this.density} > K = ${K}$ cá thể/ha: thức ăn cạn dần, cá thể cạnh tranh và tự điều chỉnh số lượng.`
        : isLow
          ? `Mật độ $D = ${this.density}$ cá thể/ha thấp hơn sức chứa $K = ${K}$, nguồn sống dồi dào giúp quần thể tăng trưởng.`
          : `Quần thể cân bằng ($D = ${this.density} \\le K = ${K}$), sống thành đàn theo 4 tầng rừng mưa nhiệt đới giàu ẩm.`,
      phaseIndex: this.activeStep === 'a' ? 1 : this.activeStep === 'b' ? 2 : 3,
      progress: THREE.MathUtils.clamp((this.density - 6) / 22, 0, 1),
      autoPlayStatus: this.autoPlayStatus,
      isPaused: this.isPaused,
      params: {
        density: this.density,
        distribution: this.distribution,
        rainfall: this.rainfall,
        showStrata: this.showStrata
      }
    };
  }
}

export function createBiologyScene(
  experimentId: string,
  container: HTMLElement,
  onTelemetry: (t: LabTelemetry) => void
): SceneController {
  switch (experimentId) {
    case 'khtn6-sinh-te-bao':
      return new CellAnatomyScene(container, onTelemetry);
    case 'khtn7-sinh-quang-hop':
      return new PhotosynthesisScene(container, onTelemetry);
    case 'khtn8-sinh-tuan-hoan':
      return new HeartCirculationScene(container, onTelemetry);
    case 'khtn8-sinh-ho-hap':
      return new RespiratoryScene(container, onTelemetry);
    case 'khtn9-sinh-quan-the-rung-mua':
      return new RainforestPopulationScene(container, onTelemetry);
    case 'khtn9-sinh-dna':
    default:
      return new DnaReplicationScene(container, onTelemetry);
  }
}
