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
    case 'khtn9-sinh-dna':
    default:
      return new DnaReplicationScene(container, onTelemetry);
  }
}
