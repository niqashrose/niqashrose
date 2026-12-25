import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import type { WorldCameraKeyframe } from '../gallery-worlds/worldCatalog';
import {
  createHeavyRobotArm,
  type BuiltGalleryWorld,
  type WorldSharedMaterials,
} from '../gallery-worlds/worldPrimitives';

const _v = new THREE.Vector3();
const _q = new THREE.Quaternion();
const _s = new THREE.Vector3();
const _m = new THREE.Matrix4();
const _c = new THREE.Color();

export const SERVICES_UNIVERSE_DESKTOP_FRAMES: readonly WorldCameraKeyframe[] = [
  { p: 0.0, pos: [-6.5, 5.2, 14.0], look: [2.2, 3.0, -4.0], fov: 45 },
  { p: 0.16, pos: [-6.2, 4.2, 2.5], look: [2.6, 3.2, -6.5], fov: 44 },
  { p: 0.34, pos: [6.8, 4.4, -17.5], look: [-2.4, 3.0, -26.0], fov: 44 },
  { p: 0.52, pos: [-6.8, 4.6, -37.5], look: [2.4, 3.1, -46.0], fov: 45 },
  { p: 0.70, pos: [6.6, 4.5, -57.5], look: [-2.2, 3.2, -66.0], fov: 44 },
  { p: 0.86, pos: [-6.5, 5.6, -77.0], look: [2.2, 4.2, -86.0], fov: 46 },
  { p: 1.0, pos: [0.0, 17.5, -112.0], look: [0.0, 3.5, -48.0], fov: 52 },
];

export const SERVICES_UNIVERSE_MOBILE_FRAMES: readonly WorldCameraKeyframe[] = [
  { p: 0.0, pos: [0.0, 6.2, 18.0], look: [0.0, 3.0, -6.0], fov: 55 },
  { p: 0.20, pos: [-3.2, 5.0, 4.0], look: [2.2, 3.2, -6.5], fov: 54 },
  { p: 0.40, pos: [3.4, 5.0, -15.5], look: [-2.2, 3.0, -26.0], fov: 54 },
  { p: 0.60, pos: [-3.4, 5.2, -35.5], look: [2.2, 3.1, -46.0], fov: 55 },
  { p: 0.80, pos: [3.2, 5.2, -55.5], look: [-2.0, 3.2, -66.0], fov: 54 },
  { p: 1.0, pos: [0.0, 19.5, -116.0], look: [0.0, 3.5, -48.0], fov: 59 },
];

export function buildServicesUniverse(
  scene: THREE.Scene,
  mats: WorldSharedMaterials,
  _maxAniso: number,
  isSoftwareGl: boolean,
): BuiltGalleryWorld {
  const root = new THREE.Group();
  scene.add(root);
  const disposables: Array<{ dispose: () => void }> = [];

  // Station accent lights (5 distinct chromatic signatures along the Service Concourse)
  const lightSpecs: Array<[number, number, number, number]> = [
    [0xffde1a, 2.8, 7.2, -6],
    [0x22d3ee, -2.8, 7.2, -26],
    [0x38bdf8, 2.8, 7.2, -46],
    [0xa855f7, -2.8, 7.2, -66],
    [0x10b981, 2.8, 8.2, -86],
  ];
  for (const [hex, lx, ly, lz] of lightSpecs) {
    const l = new THREE.PointLight(hex, 26, 36, 1.4);
    l.position.set(lx, ly, lz);
    root.add(l);
  }

  // Luminous Orbital Service Concourse Rails & Architectural Arches (Z = +12 -> -98)
  const railGeo = new THREE.BoxGeometry(0.16, 0.06, 120);
  for (const rx of [-3.4, 0, 3.4]) {
    const rail = new THREE.Mesh(railGeo, rx === 0 ? mats.cyanEmit : mats.gold);
    rail.position.set(rx, 0.04, -44);
    root.add(rail);
  }
  disposables.push(railGeo);

  const archGeo = new THREE.TorusGeometry(9.2, 0.16, 10, 52, Math.PI);
  for (let i = 0; i < 6; i++) {
    const arch = new THREE.Mesh(archGeo, i % 2 === 0 ? mats.titanium : mats.gunmetal);
    arch.position.set(0, 0, 4 - i * 20);
    root.add(arch);
  }
  disposables.push(archGeo);

  // Flowing fiber-optic transit spline linking all 5 Service Stations
  const concourseCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(2.8, 1.2, -6),
    new THREE.Vector3(-2.8, 1.5, -26),
    new THREE.Vector3(2.8, 1.5, -46),
    new THREE.Vector3(-2.8, 1.5, -66),
    new THREE.Vector3(2.8, 1.8, -86),
  ]);
  const cTubeGeo = new THREE.TubeGeometry(concourseCurve, 72, 0.075, 8, false);
  const cTubeMat = new THREE.MeshBasicMaterial({ color: 0xffde1a, transparent: true, opacity: 0.48 });
  root.add(new THREE.Mesh(cTubeGeo, cTubeMat));
  disposables.push(cTubeGeo, cTubeMat);

  const pulseCount = isSoftwareGl ? 28 : 48;
  const pGeo = new THREE.SphereGeometry(0.14, 8, 8);
  const pMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const pulseMesh = new THREE.InstancedMesh(pGeo, pMat, pulseCount);
  pulseMesh.frustumCulled = false;
  const stationPalette = [0xffde1a, 0x22d3ee, 0x38bdf8, 0xa855f7, 0x10b981];
  for (let i = 0; i < pulseCount; i++) {
    _c.setHex(stationPalette[i % stationPalette.length]);
    pulseMesh.setColorAt(i, _c);
  }
  if (pulseMesh.instanceColor) pulseMesh.instanceColor.needsUpdate = true;
  root.add(pulseMesh);
  disposables.push(pGeo, pMat);

  // Helper: Grounded stepped station platform
  const addPlatform = (x: number, z: number, ringMat: THREE.Material): THREE.Group => {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    const tier1 = new THREE.Mesh(new THREE.CylinderGeometry(3.8, 4.3, 0.34, 32), mats.obsidian);
    tier1.position.y = 0.17;
    const tier2 = new THREE.Mesh(new THREE.CylinderGeometry(3.1, 3.4, 0.24, 32), mats.gunmetal);
    tier2.position.y = 0.45;
    const ring = new THREE.Mesh(new THREE.TorusGeometry(3.18, 0.06, 10, 56), ringMat);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0.58;
    g.add(tier1, tier2, ring);
    root.add(g);
    return g;
  };

  // =========================================================================
  // STATION 01 (Z = -6, X = +2.8): BLOCKCHAIN — Crystalline Consensus Helix
  // =========================================================================
  const st1 = addPlatform(2.8, -6, mats.gold);
  const chainBlocks: THREE.Group[] = [];
  for (let i = 0; i < 7; i++) {
    const blk = new THREE.Group();
    const box = new THREE.Mesh(new RoundedBoxGeometry(1.15, 0.72, 1.15, 2, 0.08), mats.obsidian);
    const trim = new THREE.Mesh(new THREE.BoxGeometry(1.22, 0.12, 1.22), i % 2 === 0 ? mats.gold : mats.emeraldEmit);
    const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.28, 0), mats.goldEmit);
    core.position.y = 0.46;
    blk.add(box, trim, core);
    blk.position.y = 1.2 + i * 0.88;
    st1.add(blk);
    chainBlocks.push(blk);
  }
  const st1RingA = new THREE.Mesh(new THREE.TorusGeometry(2.55, 0.055, 10, 56), mats.gold);
  st1RingA.position.y = 3.6;
  const st1RingB = new THREE.Mesh(new THREE.TorusGeometry(2.05, 0.045, 10, 48), mats.emeraldEmit);
  st1RingB.position.y = 3.6;
  st1.add(st1RingA, st1RingB);

  // =========================================================================
  // STATION 02 (Z = -26, X = -2.8): MOBILE APP DEVELOPMENT — Holographic Gimbal
  // =========================================================================
  const st2 = addPlatform(-2.8, -26, mats.cyanEmit);
  const mobileGimbal = new THREE.Group();
  mobileGimbal.position.y = 3.2;
  st2.add(mobileGimbal);

  const gimbalOuter = new THREE.Mesh(new THREE.TorusGeometry(2.35, 0.07, 12, 56), mats.titanium);
  const gimbalInner = new THREE.Mesh(new THREE.TorusGeometry(1.85, 0.05, 10, 48), mats.cyanEmit);
  gimbalInner.rotation.y = Math.PI / 2;

  const phoneBody = new THREE.Mesh(new RoundedBoxGeometry(1.38, 2.75, 0.16, 3, 0.06), mats.obsidian);
  const phoneBezel = new THREE.Mesh(new RoundedBoxGeometry(1.42, 2.79, 0.1, 2, 0.06), mats.gold);
  const phoneScreen = new THREE.Mesh(new THREE.PlaneGeometry(1.22, 2.45), mats.glassDark);
  phoneScreen.position.z = 0.095;
  mobileGimbal.add(gimbalOuter, gimbalInner, phoneBezel, phoneBody, phoneScreen);

  const uiCards: THREE.Mesh[] = [];
  for (let i = 0; i < 4; i++) {
    const card = new THREE.Mesh(
      new RoundedBoxGeometry(0.95, 0.42, 0.04, 2, 0.02),
      i % 2 === 0 ? mats.cyanEmit : mats.gold,
    );
    card.position.set(i % 2 === 0 ? -1.45 : 1.45, -0.7 + i * 0.55, 0.55);
    mobileGimbal.add(card);
    uiCards.push(card);
  }

  const testArm = createHeavyRobotArm(mats, mats.cyanEmit, 0.72);
  testArm.root.position.set(-2.4, 0.56, 1.3);
  st2.add(testArm.root);

  // =========================================================================
  // STATION 03 (Z = -46, X = +2.8): WEB DEVELOPMENT — Multi-Tier Browser Vault
  // =========================================================================
  const st3 = addPlatform(2.8, -46, mats.cyanEmit);
  const webStack = new THREE.Group();
  webStack.position.y = 3.1;
  st3.add(webStack);

  const viewportFrames: THREE.Group[] = [];
  for (let i = 0; i < 3; i++) {
    const vf = new THREE.Group();
    const w = 3.1 - i * 0.52;
    const h = 1.95 - i * 0.25;
    const frame = new THREE.Mesh(new RoundedBoxGeometry(w, h, 0.1, 2, 0.04), mats.obsidian);
    const bar = new THREE.Mesh(new THREE.BoxGeometry(w - 0.12, 0.16, 0.12), i === 0 ? mats.gold : mats.cyanEmit);
    bar.position.y = h / 2 - 0.14;
    const pane = new THREE.Mesh(new THREE.PlaneGeometry(w - 0.24, h - 0.42), mats.glassDark);
    pane.position.set(0, -0.1, 0.06);
    vf.add(frame, bar, pane);
    vf.position.set(0, (i - 1) * 0.25, (i - 1) * 0.92);
    webStack.add(vf);
    viewportFrames.push(vf);
  }

  const webCore = new THREE.Mesh(
    new THREE.IcosahedronGeometry(0.68, 1),
    new THREE.MeshBasicMaterial({ color: 0x38bdf8, wireframe: true }),
  );
  webCore.position.set(0, 0, -1.3);
  webStack.add(webCore);
  disposables.push(webCore.geometry, webCore.material as THREE.Material);

  // =========================================================================
  // STATION 04 (Z = -66, X = -2.8): DESIGN — Kinetic Golden Sculpture Atelier
  // =========================================================================
  const st4 = addPlatform(-2.8, -66, mats.violetEmit);
  const designSculpture = new THREE.Mesh(
    new THREE.TorusKnotGeometry(1.18, 0.26, 96, 18),
    mats.gold,
  );
  designSculpture.position.y = 3.35;
  st4.add(designSculpture);
  disposables.push(designSculpture.geometry);

  const designRing = new THREE.Mesh(new THREE.TorusGeometry(2.5, 0.045, 10, 64), mats.violetEmit);
  designRing.position.y = 3.35;
  st4.add(designRing);

  const prisms: Array<{ mesh: THREE.Mesh; angle: number }> = [];
  const prismMats = [mats.goldEmit, mats.cyanEmit, mats.violetEmit, mats.emeraldEmit, mats.roseEmit, mats.amberEmit];
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const pr = new THREE.Mesh(new THREE.OctahedronGeometry(0.28, 0), prismMats[i]);
    pr.position.set(Math.cos(a) * 2.5, 3.35, Math.sin(a) * 2.5);
    st4.add(pr);
    prisms.push({ mesh: pr, angle: a });
  }

  // =========================================================================
  // STATION 05 (Z = -86, X = +2.8): MARKETING — Global Broadcast Relay Spire
  // =========================================================================
  const st5 = addPlatform(2.8, -86, mats.emeraldEmit);
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.65, 6.4, 16), mats.titanium);
  mast.position.y = 3.7;
  const beaconOrb = new THREE.Mesh(new THREE.SphereGeometry(0.45, 16, 16), mats.goldEmit);
  beaconOrb.position.y = 7.1;
  st5.add(mast, beaconOrb);

  const dishGroup = new THREE.Group();
  dishGroup.position.y = 5.1;
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2;
    const arm = new THREE.Group();
    arm.rotation.y = a;
    const strut = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.14, 1.8), mats.gunmetal);
    strut.position.z = 0.9;
    const dish = new THREE.Mesh(new THREE.ConeGeometry(0.95, 0.42, 20, 1, true), mats.chrome);
    dish.rotation.x = Math.PI / 2;
    dish.position.z = 1.9;
    arm.add(strut, dish);
    dishGroup.add(arm);
  }
  st5.add(dishGroup);

  const waveRings: THREE.Mesh[] = [];
  for (let i = 0; i < 4; i++) {
    const wr = new THREE.Mesh(
      new THREE.TorusGeometry(1.4 + i * 0.7, 0.04, 8, 56),
      i % 2 === 0 ? mats.emeraldEmit : mats.goldEmit,
    );
    wr.rotation.x = Math.PI / 2;
    wr.position.y = 6.9;
    st5.add(wr);
    waveRings.push(wr);
  }

  return {
    fogColor: 0x05070e,
    fogDensity: 0.0145,
    update(elapsed) {
      // Concourse photon flow
      for (let i = 0; i < pulseCount; i++) {
        const t = (elapsed * (0.14 + (i % 4) * 0.025) + i / pulseCount) % 1;
        concourseCurve.getPointAt(t, _v);
        _s.setScalar(0.75 + Math.sin(t * Math.PI) * 0.55);
        _q.identity();
        _m.compose(_v, _q, _s);
        pulseMesh.setMatrixAt(i, _m);
      }
      pulseMesh.instanceMatrix.needsUpdate = true;

      // Station 01: Blockchain helix
      chainBlocks.forEach((b, idx) => {
        const a = elapsed * 0.55 + idx * 0.52;
        b.position.x = Math.cos(a) * 0.45;
        b.position.z = Math.sin(a) * 0.45;
        b.rotation.y = a;
      });
      st1RingA.rotation.x = elapsed * 0.45;
      st1RingA.rotation.y = elapsed * 0.3;
      st1RingB.rotation.y = -elapsed * 0.55;
      st1RingB.rotation.z = elapsed * 0.35;

      // Station 02: Mobile gimbal + test arm
      gimbalOuter.rotation.y = elapsed * 0.5;
      gimbalInner.rotation.x = elapsed * 0.65;
      phoneBody.rotation.y = Math.sin(elapsed * 0.7) * 0.35;
      phoneBezel.rotation.y = phoneBody.rotation.y;
      phoneScreen.rotation.y = phoneBody.rotation.y;
      uiCards.forEach((c, idx) => {
        c.position.y = -0.7 + idx * 0.55 + Math.sin(elapsed * 1.6 + idx) * 0.14;
      });
      testArm.turret.rotation.y = 0.6 + Math.sin(elapsed * 0.9) * 0.25;
      testArm.shoulder.rotation.z = -0.35 + Math.cos(elapsed * 0.8) * 0.15;
      testArm.elbow.rotation.z = -1.1 - Math.sin(elapsed * 0.9) * 0.2;

      // Station 03: Web Development layered viewports
      webStack.rotation.y = Math.sin(elapsed * 0.45) * 0.38;
      viewportFrames.forEach((vf, idx) => {
        vf.position.y = (idx - 1) * 0.25 + Math.sin(elapsed * 1.1 + idx * 1.2) * 0.16;
      });
      webCore.rotation.y = elapsed * 0.8;
      webCore.rotation.x = elapsed * 0.4;

      // Station 04: Design sculpture & spectrum prisms
      designSculpture.rotation.y = elapsed * 0.52;
      designSculpture.rotation.x = elapsed * 0.28;
      designRing.rotation.x = Math.PI * 0.35 + elapsed * 0.35;
      prisms.forEach((p, idx) => {
        const a = p.angle + elapsed * 0.5;
        p.mesh.position.set(Math.cos(a) * 2.5, 3.35 + Math.sin(elapsed * 1.5 + idx) * 0.45, Math.sin(a) * 2.5);
        p.mesh.rotation.y = elapsed * 1.2;
      });

      // Station 05: Marketing relay dishes & expanding broadcast rings
      dishGroup.rotation.y = elapsed * 0.55;
      waveRings.forEach((wr, idx) => {
        const cycle = (elapsed * 0.45 + idx * 0.25) % 1;
        wr.scale.setScalar(0.55 + cycle * 1.85);
        wr.position.y = 6.9 + (cycle - 0.5) * 0.6;
      });
    },
    dispose() {
      scene.remove(root);
      disposables.forEach((d) => d.dispose());
    },
  };
}
