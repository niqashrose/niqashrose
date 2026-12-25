import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import type { WorldCameraKeyframe } from '../gallery-worlds/worldCatalog';
import type { LiveUniverseMarketSnapshot } from '../intelligence-universe/useLiveUniverseMarket';
import {
  createHeavyRobotArm,
  createHumanoidRobot,
  createLiveMarketScreen,
  createServerRackTexture,
  createToothedGearGeometry,
  updateLiveMarketScreen,
  type BuiltGalleryWorld,
  type HumanoidRobotRig,
  type WorldSharedMaterials,
} from '../gallery-worlds/worldPrimitives';

const _v = new THREE.Vector3();
const _q = new THREE.Quaternion();
const _s = new THREE.Vector3();
const _m = new THREE.Matrix4();
const _c = new THREE.Color();

export const AI_LAB_DESKTOP_FRAMES: readonly WorldCameraKeyframe[] = [
  { p: 0.0, pos: [-7.0, 5.2, 14.5], look: [1.8, 2.8, -5.0], fov: 45 },
  { p: 0.24, pos: [7.6, 5.8, -16.0], look: [-0.8, 5.0, -34.0], fov: 45 },
  { p: 0.50, pos: [-5.4, 4.4, -46.0], look: [0.4, 3.6, -64.0], fov: 46 },
  { p: 0.76, pos: [6.8, 4.8, -74.0], look: [-0.6, 3.0, -92.0], fov: 45 },
  { p: 1.0, pos: [0.0, 17.5, -118.0], look: [0.0, 3.8, -52.0], fov: 52 },
];

export const AI_LAB_MOBILE_FRAMES: readonly WorldCameraKeyframe[] = [
  { p: 0.0, pos: [0.0, 6.2, 18.5], look: [0.0, 2.8, -5.0], fov: 55 },
  { p: 0.30, pos: [3.6, 6.4, -14.0], look: [0.0, 4.8, -34.0], fov: 55 },
  { p: 0.60, pos: [-3.2, 5.2, -44.0], look: [0.0, 3.4, -64.0], fov: 55 },
  { p: 0.84, pos: [3.2, 5.4, -72.0], look: [0.0, 3.0, -92.0], fov: 54 },
  { p: 1.0, pos: [0.0, 20.0, -122.0], look: [0.0, 3.6, -50.0], fov: 60 },
];

export function buildAiIntelligenceLab(
  scene: THREE.Scene,
  mats: WorldSharedMaterials,
  maxAniso: number,
  isSoftwareGl: boolean,
): BuiltGalleryWorld {
  const root = new THREE.Group();
  scene.add(root);
  const disposables: Array<{ dispose: () => void }> = [];

  // Research Facility Chromatic Lighting (Violet + Cyan + Gold + Amber)
  const lAgents = new THREE.PointLight(0x38bdf8, 28, 46, 1.35);
  lAgents.position.set(0, 7.8, -4);
  const lNeural = new THREE.PointLight(0xa855f7, 34, 54, 1.3);
  lNeural.position.set(0, 9.2, -34);
  const lVault = new THREE.PointLight(0x818cf8, 28, 52, 1.35);
  lVault.position.set(0, 7.2, -64);
  const lRobot = new THREE.PointLight(0xffde1a, 28, 48, 1.35);
  lRobot.position.set(0, 7.5, -92);
  root.add(lAgents, lNeural, lVault, lRobot);

  // =========================================================================
  // CHAMBER 01 (Z = -4): 5 AUTONOMOUS AI AGENT RESEARCH BAYS + COORDINATION ARCS
  // =========================================================================
  const ch1 = new THREE.Group();
  ch1.position.set(0, 0, -4);
  root.add(ch1);

  const atriumFloor = new THREE.Mesh(new THREE.CylinderGeometry(10.8, 11.4, 0.34, 48), mats.obsidian);
  atriumFloor.position.y = 0.17;
  const atriumRing = new THREE.Mesh(new THREE.TorusGeometry(10.85, 0.06, 10, 64), mats.violetEmit);
  atriumRing.rotation.x = Math.PI / 2;
  atriumRing.position.y = 0.36;
  ch1.add(atriumFloor, atriumRing);

  // Central AI Coordinator Hub
  const coordSpire = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.35, 3.2, 6), mats.gunmetal);
  coordSpire.position.y = 1.8;
  const coordOrb = new THREE.Mesh(new THREE.OctahedronGeometry(0.82, 0), mats.violetEmit);
  coordOrb.position.y = 4.25;
  const coordHalo = new THREE.Mesh(new THREE.TorusGeometry(1.55, 0.055, 10, 48), mats.cyanEmit);
  coordHalo.position.y = 4.25;
  ch1.add(coordSpire, coordOrb, coordHalo);

  // Live Market Telemetry Screen (REAL Trade With Rose feeds)
  const liveScreen = createLiveMarketScreen(maxAniso);
  disposables.push(liveScreen);
  const screenMat = new THREE.MeshBasicMaterial({ map: liveScreen.texture });
  disposables.push(screenMat);

  const labAgents: Array<{ rig: HumanoidRobotRig; phase: number }> = [];
  const relayCurves: THREE.CatmullRomCurve3[] = [];
  const visorMats = [mats.cyanEmit, mats.violetEmit, mats.goldEmit, mats.emeraldEmit, mats.cyanEmit];

  for (let i = 0; i < 5; i++) {
    const a = Math.PI * (0.12 + (i / 4) * 0.76) + Math.PI;
    const r = 7.4;
    const bx = Math.cos(a) * r;
    const bz = Math.sin(a) * r;

    const bay = new THREE.Group();
    bay.position.set(bx, 0.34, bz);
    bay.lookAt(0, 0.34, 0);

    const bayPad = new THREE.Mesh(new THREE.CylinderGeometry(1.75, 1.9, 0.22, 6), mats.gunmetal);
    bayPad.position.y = 0.11;
    const bayGlass = new THREE.Mesh(new THREE.CylinderGeometry(1.72, 1.72, 3.1, 6, 1, true), mats.glassDark);
    bayGlass.position.y = 1.75;
    const bayTop = new THREE.Mesh(new THREE.TorusGeometry(1.75, 0.055, 8, 6), visorMats[i]);
    bayTop.rotation.x = Math.PI / 2;
    bayTop.position.y = 3.32;

    const consoleDesk = new THREE.Mesh(new RoundedBoxGeometry(1.65, 0.12, 0.72, 2, 0.03), mats.titanium);
    consoleDesk.position.set(0, 1.0, 0.78);
    const consoleMon = new THREE.Mesh(new THREE.PlaneGeometry(1.35, 0.68), screenMat);
    consoleMon.position.set(0, 1.54, 0.96);
    consoleMon.rotation.y = Math.PI;

    const agent = createHumanoidRobot(mats, visorMats[i], true);
    agent.root.position.set(0, 0.22, -0.05);
    bay.add(bayPad, bayGlass, bayTop, consoleDesk, consoleMon, agent.root);
    ch1.add(bay);
    labAgents.push({ rig: agent, phase: i * 1.25 });

    // Coordination arc linking each AI Agent Bay -> Central Coordinator Hub
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(bx, 3.6, bz - 4),
      new THREE.Vector3(bx * 0.5, 5.8 + (i % 2) * 0.8, bz * 0.5 - 4),
      new THREE.Vector3(0, 4.3, -4),
    ]);
    relayCurves.push(curve);
    const tGeo = new THREE.TubeGeometry(curve, 24, 0.04, 6, false);
    const tMat = new THREE.MeshBasicMaterial({
      color: i % 2 === 0 ? 0xa855f7 : 0x38bdf8,
      transparent: true,
      opacity: 0.45,
    });
    root.add(new THREE.Mesh(tGeo, tMat));
    disposables.push(tGeo, tMat);
  }

  const pulseCount = isSoftwareGl ? 30 : 48;
  const pGeo = new THREE.SphereGeometry(0.13, 8, 8);
  const pMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const pulseMesh = new THREE.InstancedMesh(pGeo, pMat, pulseCount);
  pulseMesh.frustumCulled = false;
  for (let i = 0; i < pulseCount; i++) {
    _c.setHex(i % 3 === 0 ? 0xffde1a : i % 2 === 0 ? 0xa855f7 : 0x38bdf8);
    pulseMesh.setColorAt(i, _c);
  }
  if (pulseMesh.instanceColor) pulseMesh.instanceColor.needsUpdate = true;
  root.add(pulseMesh);
  disposables.push(pGeo, pMat);

  // =========================================================================
  // CHAMBER 02 (Z = -34): MULTI-LAYER 3D DEEP NEURAL ARCHITECTURE SPIRE
  // =========================================================================
  const ch2 = new THREE.Group();
  ch2.position.set(0, 0, -34);
  root.add(ch2);

  const neuralPlinth = new THREE.Mesh(new THREE.CylinderGeometry(5.6, 6.2, 0.44, 36), mats.obsidian);
  neuralPlinth.position.y = 0.22;
  const neuralSpine = new THREE.Mesh(
    new THREE.CylinderGeometry(0.32, 0.48, 12.6, 16),
    new THREE.MeshBasicMaterial({ color: 0xa855f7, transparent: true, opacity: 0.58 }),
  );
  neuralSpine.position.y = 6.5;
  ch2.add(neuralPlinth, neuralSpine);
  disposables.push(neuralSpine.geometry, neuralSpine.material as THREE.Material);

  const attentionRings: THREE.Mesh[] = [];
  for (let i = 0; i < 4; i++) {
    const r = 4.2 - i * 0.52;
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(r, 0.07, 10, 56),
      i % 2 === 0 ? mats.violetEmit : mats.gold,
    );
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 2.4 + i * 2.55;
    ch2.add(ring);
    attentionRings.push(ring);
  }

  // 64 Instanced Neural Layer Synapses + Inter-Layer Connections
  const SYN_COUNT = 64;
  const synGeo = new THREE.SphereGeometry(0.18, 10, 10);
  const synMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const synMesh = new THREE.InstancedMesh(synGeo, synMat, SYN_COUNT);
  synMesh.frustumCulled = false;
  const synMeta: Array<{ layer: number; r: number; a: number; y: number }> = [];
  const lineCoords: number[] = [];

  for (let i = 0; i < SYN_COUNT; i++) {
    const layer = Math.floor(i / 16);
    const slot = i % 16;
    const r = 4.2 - layer * 0.52;
    const a = (slot / 16) * Math.PI * 2;
    const y = 2.4 + layer * 2.55;
    synMeta.push({ layer, r, a, y });
    _c.setHex(layer === 0 ? 0x38bdf8 : layer === 1 ? 0xa855f7 : layer === 2 ? 0xc084fc : 0xffde1a);
    synMesh.setColorAt(i, _c);
    if (layer > 0) {
      const prevIdx = (layer - 1) * 16 + ((slot + 2) % 16);
      const prev = synMeta[prevIdx];
      lineCoords.push(
        Math.cos(prev.a) * prev.r, prev.y, Math.sin(prev.a) * prev.r,
        Math.cos(a) * r, y, Math.sin(a) * r,
      );
    }
  }
  if (synMesh.instanceColor) synMesh.instanceColor.needsUpdate = true;
  const synLinesGeo = new THREE.BufferGeometry();
  synLinesGeo.setAttribute('position', new THREE.Float32BufferAttribute(lineCoords, 3));
  const synLinesMat = new THREE.LineBasicMaterial({ color: 0x818cf8, transparent: true, opacity: 0.42 });
  const synLines = new THREE.LineSegments(synLinesGeo, synLinesMat);
  ch2.add(synMesh, synLines);
  disposables.push(synGeo, synMat, synLinesGeo, synLinesMat);

  // =========================================================================
  // CHAMBER 03 (Z = -64): LIQUID-COOLED SUPERCOMPUTER SERVER VAULT + TELEMETRY WALL
  // =========================================================================
  const ch3 = new THREE.Group();
  ch3.position.set(0, 0, -64);
  root.add(ch3);

  const rackTex = createServerRackTexture('#A855F7', maxAniso);
  const rackMat = new THREE.MeshStandardMaterial({
    color: 0x0b0e1e,
    emissive: 0xffffff,
    emissiveMap: rackTex,
    emissiveIntensity: 0.92,
    metalness: 0.72,
    roughness: 0.28,
  });
  disposables.push(rackTex, rackMat);

  const cabGeo = new RoundedBoxGeometry(1.5, 6.2, 2.2, 2, 0.05);
  const cabFaceGeo = new THREE.PlaneGeometry(2.0, 5.7);
  disposables.push(cabGeo, cabFaceGeo);

  for (let i = 0; i < 8; i++) {
    const rz = 10 - i * 3.1;
    for (const side of [-1, 1] as const) {
      const rack = new THREE.Group();
      rack.position.set(side * 6.2, 0, rz);
      const body = new THREE.Mesh(cabGeo, mats.obsidian);
      body.position.y = 3.1;
      const face = new THREE.Mesh(cabFaceGeo, rackMat);
      face.position.set(-side * 0.76, 3.1, 0);
      face.rotation.y = side < 0 ? Math.PI / 2 : -Math.PI / 2;
      rack.add(body, face);
      ch3.add(rack);
    }
  }

  // Live Command Telemetry Display at back of Supercomputer Chamber
  const wallFrame = new THREE.Mesh(new RoundedBoxGeometry(8.6, 4.4, 0.28, 2, 0.05), mats.obsidian);
  wallFrame.position.set(0, 3.8, -14.5);
  const wallFace = new THREE.Mesh(new THREE.PlaneGeometry(8.2, 4.1), screenMat);
  wallFace.position.set(0, 3.8, -14.32);
  ch3.add(wallFrame, wallFace);
  disposables.push(wallFrame.geometry, wallFace.geometry);

  // =========================================================================
  // CHAMBER 04 (Z = -92): ROBOTICS & AUTONOMOUS AUTOMATION TEST BAY
  // =========================================================================
  const ch4 = new THREE.Group();
  ch4.position.set(0, 0, -92);
  root.add(ch4);

  const gearGeoA = createToothedGearGeometry(22, 3.8, 3.25, 1.9, 0.26);
  const gearGeoB = createToothedGearGeometry(14, 2.2, 1.85, 0.9, 0.3);
  const labGearA = new THREE.Mesh(gearGeoA, mats.titanium);
  labGearA.rotation.x = Math.PI / 2;
  labGearA.position.y = 0.25;
  const labGearB = new THREE.Mesh(gearGeoB, mats.gold);
  labGearB.rotation.x = Math.PI / 2;
  labGearB.position.y = 0.45;
  ch4.add(labGearA, labGearB);
  disposables.push(gearGeoA, gearGeoB);

  const testCore = new THREE.Mesh(new THREE.IcosahedronGeometry(0.95, 1), mats.cyanEmit);
  testCore.position.y = 3.2;
  const testRing = new THREE.Mesh(new THREE.TorusGeometry(1.75, 0.06, 10, 48), mats.gold);
  testRing.position.y = 3.2;
  ch4.add(testCore, testRing);

  const armL = createHeavyRobotArm(mats, mats.violetEmit, 1.15);
  armL.root.position.set(-4.1, 0, 0);
  const armR = createHeavyRobotArm(mats, mats.cyanEmit, 1.15);
  armR.root.position.set(4.1, 0, 0);
  ch4.add(armL.root, armR.root);

  return {
    fogColor: 0x05040f,
    fogDensity: 0.014,
    update(elapsed, _smoothProgress, market: LiveUniverseMarketSnapshot) {
      updateLiveMarketScreen(liveScreen, market, 'ROSE AI LAB · LIVE MARKET FEED', '#A855F7');

      // Chamber 1: Coordinator Hub + 5 Animated AI Agents + Signal Pulses
      coordOrb.rotation.y = elapsed * 0.85;
      coordOrb.position.y = 4.25 + Math.sin(elapsed * 1.2) * 0.18;
      coordHalo.rotation.x = elapsed * 0.55;
      coordHalo.rotation.y = elapsed * 0.35;

      for (const a of labAgents) {
        const w = Math.sin(elapsed * 1.35 + a.phase);
        const c = Math.cos(elapsed * 1.05 + a.phase);
        a.rig.head.rotation.y = w * 0.36;
        a.rig.leftShoulder.rotation.x = -0.9 + w * 0.16;
        a.rig.leftElbow.rotation.x = -0.55 - c * 0.14;
        a.rig.rightShoulder.rotation.x = -0.9 - c * 0.16;
        a.rig.rightElbow.rotation.x = -0.55 + w * 0.14;
      }

      for (let i = 0; i < pulseCount; i++) {
        const curve = relayCurves[i % relayCurves.length];
        const t = (elapsed * (0.24 + (i % 4) * 0.045) + i / pulseCount) % 1;
        curve.getPointAt(t, _v);
        _s.setScalar(0.75 + Math.sin(t * Math.PI) * 0.55);
        _q.identity();
        _m.compose(_v, _q, _s);
        pulseMesh.setMatrixAt(i, _m);
      }
      pulseMesh.instanceMatrix.needsUpdate = true;

      // Chamber 2: Deep Neural Spire
      attentionRings.forEach((r, idx) => {
        r.rotation.z = elapsed * (idx % 2 === 0 ? 0.36 : -0.44);
      });
      synLines.rotation.y = elapsed * 0.18;
      for (let i = 0; i < SYN_COUNT; i++) {
        const sm = synMeta[i];
        const ang = sm.a + elapsed * (sm.layer % 2 === 0 ? 0.24 : -0.24);
        _v.set(Math.cos(ang) * sm.r, sm.y + Math.sin(elapsed * 1.5 + i) * 0.22, Math.sin(ang) * sm.r);
        _s.setScalar(0.8 + Math.sin(elapsed * 2.2 + i) * 0.28);
        _q.identity();
        _m.compose(_v, _q, _s);
        synMesh.setMatrixAt(i, _m);
      }
      synMesh.instanceMatrix.needsUpdate = true;

      // Chamber 4: Robotics Test Bay
      labGearA.rotation.z = elapsed * 0.32;
      labGearB.rotation.z = -elapsed * 0.52;
      testCore.rotation.y = elapsed * 0.75;
      testCore.position.y = 3.2 + Math.sin(elapsed * 1.3) * 0.18;
      testRing.rotation.x = elapsed * 0.5;
      testRing.rotation.y = elapsed * 0.3;

      const wArm = Math.sin(elapsed * 0.95);
      armL.turret.rotation.y = 1.25 + wArm * 0.3;
      armL.shoulder.rotation.z = -0.36 + wArm * 0.16;
      armL.elbow.rotation.z = -1.15 - wArm * 0.2;
      armR.turret.rotation.y = -1.25 - wArm * 0.3;
      armR.shoulder.rotation.z = 0.36 - wArm * 0.16;
      armR.elbow.rotation.z = 1.15 + wArm * 0.2;
    },
    dispose() {
      scene.remove(root);
      disposables.forEach((d) => d.dispose());
    },
  };
}
