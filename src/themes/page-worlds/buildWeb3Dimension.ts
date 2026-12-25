import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import type { WorldCameraKeyframe } from '../gallery-worlds/worldCatalog';
import {
  createToothedGearGeometry,
  type BuiltGalleryWorld,
  type WorldSharedMaterials,
} from '../gallery-worlds/worldPrimitives';

const _v = new THREE.Vector3();
const _q = new THREE.Quaternion();
const _s = new THREE.Vector3();
const _m = new THREE.Matrix4();
const _c = new THREE.Color();

export const WEB3_DIMENSION_DESKTOP_FRAMES: readonly WorldCameraKeyframe[] = [
  { p: 0.0, pos: [-7.2, 5.4, 14.5], look: [2.4, 3.4, -4.0], fov: 45 },
  { p: 0.22, pos: [6.5, 5.0, -14.0], look: [-1.2, 3.4, -32.0], fov: 45 },
  { p: 0.44, pos: [-7.4, 4.8, -42.0], look: [1.4, 3.2, -60.0], fov: 44 },
  { p: 0.68, pos: [7.2, 5.6, -70.0], look: [-1.0, 4.0, -88.0], fov: 46 },
  { p: 0.88, pos: [-10.0, 12.5, -106.0], look: [0.0, 3.8, -56.0], fov: 49 },
  { p: 1.0, pos: [0.0, 17.0, -118.0], look: [0.0, 3.6, -46.0], fov: 52 },
];

export const WEB3_DIMENSION_MOBILE_FRAMES: readonly WorldCameraKeyframe[] = [
  { p: 0.0, pos: [0.0, 6.2, 18.5], look: [0.0, 3.4, -4.0], fov: 55 },
  { p: 0.28, pos: [3.4, 5.8, -13.0], look: [0.0, 3.4, -32.0], fov: 55 },
  { p: 0.54, pos: [-3.6, 5.4, -40.0], look: [0.0, 3.2, -60.0], fov: 54 },
  { p: 0.78, pos: [3.4, 6.4, -68.0], look: [0.0, 4.0, -88.0], fov: 55 },
  { p: 1.0, pos: [0.0, 19.5, -122.0], look: [0.0, 3.6, -46.0], fov: 60 },
];

export function buildWeb3Dimension(
  scene: THREE.Scene,
  mats: WorldSharedMaterials,
  _maxAniso: number,
  isSoftwareGl: boolean,
): BuiltGalleryWorld {
  const root = new THREE.Group();
  scene.add(root);
  const disposables: Array<{ dispose: () => void }> = [];

  // Chromatic zone lighting (Gold + Cyan + Violet + Emerald)
  const l1 = new THREE.PointLight(0xffde1a, 30, 46, 1.35);
  l1.position.set(2.2, 7.5, -4);
  const l2 = new THREE.PointLight(0x22d3ee, 28, 48, 1.35);
  l2.position.set(0, 7.5, -32);
  const l3 = new THREE.PointLight(0xa855f7, 30, 48, 1.35);
  l3.position.set(0, 8.0, -60);
  const l4 = new THREE.PointLight(0x10b981, 30, 52, 1.35);
  l4.position.set(0, 8.5, -88);
  root.add(l1, l2, l3, l4);

  // =========================================================================
  // ZONE 01 (Z = -4): DECENTRALIZED GENESIS VALIDATOR GLOBE
  // =========================================================================
  const z1 = new THREE.Group();
  z1.position.set(2.2, 0, -4);
  root.add(z1);

  const z1Plinth = new THREE.Mesh(new THREE.CylinderGeometry(4.2, 4.8, 0.36, 36), mats.obsidian);
  z1Plinth.position.y = 0.18;
  const z1Ring = new THREE.Mesh(new THREE.TorusGeometry(4.15, 0.06, 10, 64), mats.gold);
  z1Ring.rotation.x = Math.PI / 2;
  z1Ring.position.y = 0.38;
  z1.add(z1Plinth, z1Ring);

  const globeGroup = new THREE.Group();
  globeGroup.position.y = 3.8;
  z1.add(globeGroup);

  const globeCore = new THREE.Mesh(
    new THREE.IcosahedronGeometry(1.45, 1),
    new THREE.MeshStandardMaterial({
      color: 0x0f172a,
      metalness: 0.85,
      roughness: 0.2,
      emissive: 0x3b2e04,
      emissiveIntensity: 0.5,
    }),
  );
  const globeLattice = new THREE.Mesh(
    new THREE.IcosahedronGeometry(2.15, 2),
    new THREE.MeshBasicMaterial({ color: 0xffde1a, wireframe: true, transparent: true, opacity: 0.42 }),
  );
  const meridianA = new THREE.Mesh(new THREE.TorusGeometry(2.75, 0.055, 10, 64), mats.cyanEmit);
  const meridianB = new THREE.Mesh(new THREE.TorusGeometry(3.15, 0.05, 10, 64), mats.gold);
  meridianB.rotation.x = Math.PI * 0.4;
  globeGroup.add(globeCore, globeLattice, meridianA, meridianB);
  disposables.push(
    globeCore.geometry,
    globeCore.material as THREE.Material,
    globeLattice.geometry,
    globeLattice.material as THREE.Material,
  );

  // 36 Orbiting Validator Nodes
  const valCount = 36;
  const valGeo = new THREE.OctahedronGeometry(0.14, 0);
  const valMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const valNodes = new THREE.InstancedMesh(valGeo, valMat, valCount);
  valNodes.frustumCulled = false;
  const valMeta: Array<{ r: number; speed: number; inc: number; phase: number }> = [];
  for (let i = 0; i < valCount; i++) {
    valMeta.push({
      r: 2.55 + (i % 4) * 0.48,
      speed: 0.25 + (i % 5) * 0.09,
      inc: ((i % 7) - 3) * 0.38,
      phase: (i / valCount) * Math.PI * 2,
    });
    _c.setHex(i % 3 === 0 ? 0xffde1a : i % 2 === 0 ? 0x22d3ee : 0xa855f7);
    valNodes.setColorAt(i, _c);
  }
  if (valNodes.instanceColor) valNodes.instanceColor.needsUpdate = true;
  globeGroup.add(valNodes);
  disposables.push(valGeo, valMat);

  // =========================================================================
  // ZONE 02 (Z = -32): IMMUTABLE CRYPTOGRAPHIC BLOCKCHAIN SPINE
  // =========================================================================
  const blockNodes: THREE.Group[] = [];
  const blockPts: THREE.Vector3[] = [];
  for (let i = 0; i < 10; i++) {
    const t = i / 9;
    const bx = Math.sin(t * Math.PI * 1.4) * 4.4;
    const by = 2.4 + Math.sin(t * Math.PI) * 2.2;
    const bz = -18 - i * 3.1;
    blockPts.push(new THREE.Vector3(bx, by, bz));

    const blk = new THREE.Group();
    blk.position.set(bx, by, bz);
    const outer = new THREE.Mesh(new RoundedBoxGeometry(1.45, 1.45, 1.45, 2, 0.1), mats.obsidian);
    const frame = new THREE.Mesh(
      new THREE.BoxGeometry(1.56, 1.56, 1.56),
      new THREE.MeshBasicMaterial({
        color: i % 2 === 0 ? 0xffde1a : 0x22d3ee,
        wireframe: true,
        transparent: true,
        opacity: 0.55,
      }),
    );
    const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.42, 0), i % 2 === 0 ? mats.goldEmit : mats.cyanEmit);
    blk.add(outer, frame, core);
    root.add(blk);
    blockNodes.push(blk);
    disposables.push(frame.geometry, frame.material as THREE.Material);
  }

  const spineCurve = new THREE.CatmullRomCurve3(blockPts);
  const spineTubeGeo = new THREE.TubeGeometry(spineCurve, 64, 0.08, 8, false);
  const spineTubeMat = new THREE.MeshBasicMaterial({ color: 0x22d3ee, transparent: true, opacity: 0.52 });
  root.add(new THREE.Mesh(spineTubeGeo, spineTubeMat));
  disposables.push(spineTubeGeo, spineTubeMat);

  const packetCount = isSoftwareGl ? 36 : 60;
  const pktGeo = new THREE.SphereGeometry(0.14, 8, 8);
  const pktMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const spinePackets = new THREE.InstancedMesh(pktGeo, pktMat, packetCount);
  spinePackets.frustumCulled = false;
  for (let i = 0; i < packetCount; i++) {
    _c.setHex(i % 3 === 0 ? 0xffde1a : i % 2 === 0 ? 0x22d3ee : 0x10b981);
    spinePackets.setColorAt(i, _c);
  }
  if (spinePackets.instanceColor) spinePackets.instanceColor.needsUpdate = true;
  root.add(spinePackets);
  disposables.push(pktGeo, pktMat);

  // =========================================================================
  // ZONE 03 (Z = -60): SMART CONTRACT EXECUTION CHAMBER
  // =========================================================================
  const z3 = new THREE.Group();
  z3.position.set(0, 0, -60);
  root.add(z3);

  const z3Floor = new THREE.Mesh(new THREE.CylinderGeometry(6.8, 7.4, 0.42, 8), mats.obsidian);
  z3Floor.position.y = 0.21;
  const z3Ring = new THREE.Mesh(new THREE.TorusGeometry(6.85, 0.07, 10, 64), mats.violetEmit);
  z3Ring.rotation.x = Math.PI / 2;
  z3Ring.position.y = 0.44;
  z3.add(z3Floor, z3Ring);

  const logicGearGeoA = createToothedGearGeometry(20, 3.2, 2.75, 1.85, 0.24);
  const logicGearGeoB = createToothedGearGeometry(14, 2.1, 1.75, 0.85, 0.28);
  const logicGearA = new THREE.Mesh(logicGearGeoA, mats.titanium);
  logicGearA.rotation.x = Math.PI / 2;
  logicGearA.position.y = 0.72;
  const logicGearB = new THREE.Mesh(logicGearGeoB, mats.gold);
  logicGearB.rotation.x = Math.PI / 2;
  logicGearB.position.y = 0.92;
  z3.add(logicGearA, logicGearB);
  disposables.push(logicGearGeoA, logicGearGeoB);

  const contractPrism = new THREE.Mesh(new THREE.OctahedronGeometry(1.15, 0), mats.violetEmit);
  contractPrism.position.y = 3.6;
  const contractHalo = new THREE.Mesh(new THREE.TorusGeometry(2.2, 0.06, 10, 56), mats.gold);
  contractHalo.position.y = 3.6;
  z3.add(contractPrism, contractHalo);

  // 6 Radial Oracle Relay Pylons
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const pylon = new THREE.Group();
    pylon.position.set(Math.cos(a) * 5.8, 0.42, Math.sin(a) * 5.8);
    const shaft = new THREE.Mesh(new RoundedBoxGeometry(0.62, 4.6, 0.62, 2, 0.05), mats.gunmetal);
    shaft.position.y = 2.3;
    const tip = new THREE.Mesh(new THREE.OctahedronGeometry(0.32, 0), i % 2 === 0 ? mats.cyanEmit : mats.goldEmit);
    tip.position.y = 4.95;
    pylon.add(shaft, tip);
    z3.add(pylon);
  }

  // =========================================================================
  // ZONE 04 (Z = -88): DIGITAL ASSET & dAPP INFRASTRUCTURE CITADEL
  // =========================================================================
  const z4 = new THREE.Group();
  z4.position.set(0, 0, -88);
  root.add(z4);

  const bridgeArch = new THREE.Mesh(new THREE.TorusGeometry(7.8, 0.24, 12, 64, Math.PI), mats.gold);
  const bridgeArchInner = new THREE.Mesh(new THREE.TorusGeometry(6.4, 0.14, 10, 56, Math.PI), mats.emeraldEmit);
  z4.add(bridgeArch, bridgeArchInner);

  const citadelMonoliths: THREE.Group[] = [];
  for (const [mx, mz, matEmit] of [
    [-4.8, 0, mats.emeraldEmit],
    [4.8, 0, mats.cyanEmit],
    [0, -4.6, mats.goldEmit],
  ] as const) {
    const mono = new THREE.Group();
    mono.position.set(mx, 0, mz);
    const col = new THREE.Mesh(new RoundedBoxGeometry(2.1, 7.6, 2.1, 2, 0.08), mats.obsidian);
    col.position.y = 3.8;
    const band = new THREE.Mesh(new THREE.BoxGeometry(2.24, 0.24, 2.24), matEmit);
    band.position.y = 6.2;
    const crown = new THREE.Mesh(new THREE.OctahedronGeometry(0.76, 0), matEmit);
    crown.position.y = 8.6;
    mono.add(col, band, crown);
    z4.add(mono);
    citadelMonoliths.push(mono);
  }

  return {
    fogColor: 0x05060f,
    fogDensity: 0.014,
    update(elapsed) {
      // Zone 1: Validator Globe
      globeGroup.position.y = 3.8 + Math.sin(elapsed * 0.9) * 0.18;
      globeCore.rotation.y = elapsed * 0.35;
      globeLattice.rotation.y = -elapsed * 0.22;
      meridianA.rotation.x = elapsed * 0.45;
      meridianA.rotation.y = elapsed * 0.25;
      meridianB.rotation.y = -elapsed * 0.38;
      meridianB.rotation.z = elapsed * 0.28;

      for (let i = 0; i < valCount; i++) {
        const vm = valMeta[i];
        const a = elapsed * vm.speed + vm.phase;
        _v.set(Math.cos(a) * vm.r, Math.sin(a * 0.9 + vm.inc) * vm.r * 0.65, Math.sin(a) * vm.r);
        _s.setScalar(0.8 + Math.sin(elapsed * 2.1 + vm.phase) * 0.28);
        _q.identity();
        _m.compose(_v, _q, _s);
        valNodes.setMatrixAt(i, _m);
      }
      valNodes.instanceMatrix.needsUpdate = true;

      // Zone 2: Cryptographic blocks & sync photons
      blockNodes.forEach((b, idx) => {
        b.rotation.y = elapsed * 0.45 + idx * 0.4;
        b.rotation.x = Math.sin(elapsed * 0.5 + idx) * 0.18;
      });
      for (let i = 0; i < packetCount; i++) {
        const t = (elapsed * (0.16 + (i % 4) * 0.035) + i / packetCount) % 1;
        spineCurve.getPointAt(t, _v);
        _s.setScalar(0.72 + Math.sin(t * Math.PI) * 0.6);
        _q.identity();
        _m.compose(_v, _q, _s);
        spinePackets.setMatrixAt(i, _m);
      }
      spinePackets.instanceMatrix.needsUpdate = true;

      // Zone 3: Smart Contract Chamber
      logicGearA.rotation.z = elapsed * 0.34;
      logicGearB.rotation.z = -elapsed * 0.52;
      contractPrism.rotation.y = elapsed * 0.75;
      contractPrism.rotation.x = elapsed * 0.4;
      contractPrism.position.y = 3.6 + Math.sin(elapsed * 1.2) * 0.22;
      contractHalo.rotation.x = Math.PI * 0.32 + elapsed * 0.48;
      contractHalo.rotation.y = elapsed * 0.35;

      // Zone 4: Digital Asset Citadel crowns
      citadelMonoliths.forEach((m, idx) => {
        const crown = m.children[2];
        if (crown) {
          crown.rotation.y = elapsed * 0.8 + idx;
          crown.position.y = 8.6 + Math.sin(elapsed * 1.4 + idx) * 0.25;
        }
      });
    },
    dispose() {
      scene.remove(root);
      disposables.forEach((d) => d.dispose());
    },
  };
}
