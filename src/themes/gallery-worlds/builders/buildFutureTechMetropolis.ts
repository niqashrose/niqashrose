import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import type { LiveUniverseMarketSnapshot } from '../../intelligence-universe/useLiveUniverseMarket';
import {
  createBuildingFacadeTexture,
  createHeavyRobotArm,
  createHumanoidRobot,
  createLiveMarketScreen,
  createServerRackTexture,
  createToothedGearGeometry,
  updateLiveMarketScreen,
  type BuiltGalleryWorld,
  type WorldSharedMaterials,
} from '../worldPrimitives';

const _v = new THREE.Vector3();
const _q = new THREE.Quaternion();
const _s = new THREE.Vector3();
const _m = new THREE.Matrix4();

export function buildFutureTechMetropolis(
  scene: THREE.Scene,
  mats: WorldSharedMaterials,
  maxAniso: number,
  isSoftwareGl: boolean,
): BuiltGalleryWorld {
  const root = new THREE.Group();
  scene.add(root);
  const disposables: Array<{ dispose: () => void }> = [];

  // District lighting accents
  const nexusGold = new THREE.PointLight(0xffde1a, 34, 64, 1.3);
  nexusGold.position.set(0, 16, 0);
  const eastGreen = new THREE.PointLight(0x10b981, 26, 46, 1.4);
  eastGreen.position.set(16, 10, 0);
  const westAmber = new THREE.PointLight(0xf59e0b, 26, 46, 1.4);
  westAmber.position.set(-16, 10, 0);
  const northViolet = new THREE.PointLight(0xa855f7, 28, 52, 1.35);
  northViolet.position.set(0, 12, -22);
  root.add(nexusGold, eastGreen, westAmber, northViolet);

  // CENTER: Monumental 24m Stepped Golden Nexus Spire + Giant Tilted Orbital Ring
  const center = new THREE.Group();
  root.add(center);
  const tiers: Array<[number, number, number]> = [
    [4.6, 5.2, 1.8],
    [3.4, 4.1, 4.4],
    [2.3, 3.0, 6.2],
    [1.3, 2.0, 6.8],
    [0.4, 1.1, 4.8],
  ];
  let accY = 0;
  tiers.forEach(([rt, rb, h], idx) => {
    const seg = new THREE.Mesh(
      new THREE.CylinderGeometry(rt, rb, h, 8),
      idx % 2 === 0 ? mats.obsidian : mats.titanium,
    );
    seg.position.y = accY + h / 2;
    const collar = new THREE.Mesh(new THREE.TorusGeometry(rt + 0.14, 0.08, 10, 48), mats.gold);
    collar.rotation.x = Math.PI / 2;
    collar.position.y = accY + h;
    center.add(seg, collar);
    accY += h;
  });

  const orbitalRing = new THREE.Mesh(new THREE.TorusGeometry(11.5, 0.22, 12, 84), mats.gold);
  orbitalRing.position.y = 12.2;
  orbitalRing.rotation.x = Math.PI * 0.38;
  center.add(orbitalRing);

  const crownOrb = new THREE.Mesh(new THREE.OctahedronGeometry(1.1, 0), mats.goldEmit);
  crownOrb.position.y = accY + 1.4;
  center.add(crownOrb);

  // Radial fiber-optic transit avenues connecting Center <-> East, West, North districts
  const avenueCurves = [
    new THREE.CatmullRomCurve3([new THREE.Vector3(0, 0.2, 0), new THREE.Vector3(8, 0.6, 1), new THREE.Vector3(16, 0.2, 0)]),
    new THREE.CatmullRomCurve3([new THREE.Vector3(0, 0.2, 0), new THREE.Vector3(-8, 0.6, 1), new THREE.Vector3(-16, 0.2, 0)]),
    new THREE.CatmullRomCurve3([new THREE.Vector3(0, 0.2, 0), new THREE.Vector3(0, 0.8, -11), new THREE.Vector3(0, 0.2, -22)]),
    new THREE.CatmullRomCurve3([new THREE.Vector3(14, 9.5, 4), new THREE.Vector3(0, 14.5, 11), new THREE.Vector3(-14, 9.5, 4)]),
    new THREE.CatmullRomCurve3([new THREE.Vector3(-14, 10.5, -6), new THREE.Vector3(0, 13.5, -18), new THREE.Vector3(14, 10.5, -6)]),
  ];
  avenueCurves.forEach((c, idx) => {
    const g = new THREE.TubeGeometry(c, 32, idx < 3 ? 0.18 : 0.06, 8, false);
    const m = new THREE.MeshBasicMaterial({
      color: idx === 0 ? 0x10b981 : idx === 1 ? 0xf59e0b : idx === 2 ? 0xa855f7 : 0x38bdf8,
      transparent: true,
      opacity: idx < 3 ? 0.65 : 0.35,
    });
    root.add(new THREE.Mesh(g, m));
    disposables.push(g, m);
  });

  // 48 Autonomous Aerial Shuttles & Fiber Data Packets
  const shuttleCount = isSoftwareGl ? 30 : 48;
  const shuttleGeo = new RoundedBoxGeometry(0.68, 0.22, 0.3, 2, 0.05);
  const shuttleMesh = new THREE.InstancedMesh(shuttleGeo, mats.cyanEmit, shuttleCount);
  shuttleMesh.frustumCulled = false;
  root.add(shuttleMesh);
  disposables.push(shuttleGeo);

  // EAST DISTRICT (X = +16): Financial Exchange Quarter + Live Market Billboard + 3D Candles
  const east = new THREE.Group();
  east.position.set(16, 0, -2);
  root.add(east);
  const facadeTex = createBuildingFacadeTexture('#10B981', '#FFDE1A', maxAniso);
  const facadeMat = new THREE.MeshStandardMaterial({
    color: 0x0e1726,
    emissive: 0xffffff,
    emissiveMap: facadeTex,
    emissiveIntensity: 0.85,
    metalness: 0.72,
    roughness: 0.28,
  });
  disposables.push(facadeTex, facadeMat);

  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const h = 7.5 + (i % 3) * 3.8;
    const bGeo = new THREE.BoxGeometry(2.6, h, 2.6);
    const b = new THREE.Mesh(bGeo, facadeMat);
    b.position.set(Math.cos(a) * 6.4, h / 2, Math.sin(a) * 6.4);
    east.add(b);
    disposables.push(bGeo);
  }

  const liveScreen = createLiveMarketScreen(maxAniso);
  disposables.push(liveScreen);
  const screenMat = new THREE.MeshBasicMaterial({ map: liveScreen.texture });
  const billboard = new THREE.Mesh(new THREE.PlaneGeometry(7.6, 3.8), screenMat);
  billboard.position.set(0, 4.4, -2.5);
  const bbFrame = new THREE.Mesh(new RoundedBoxGeometry(8.0, 4.2, 0.28, 2, 0.05), mats.obsidian);
  bbFrame.position.set(0, 4.4, -2.68);
  east.add(bbFrame, billboard);
  disposables.push(screenMat, billboard.geometry, bbFrame.geometry);

  // WEST DISTRICT (X = -16): Mega-Robotics Foundry Quarter
  const west = new THREE.Group();
  west.position.set(-16, 0, -2);
  root.add(west);
  const gearGeo = createToothedGearGeometry(20, 4.6, 3.9, 2.0, 0.34);
  const baseGear = new THREE.Mesh(gearGeo, mats.titanium);
  baseGear.rotation.x = Math.PI / 2;
  baseGear.position.y = 0.22;
  west.add(baseGear);
  disposables.push(gearGeo);

  const megaArmL = createHeavyRobotArm(mats, mats.amberEmit, 1.32);
  megaArmL.root.position.set(-3.4, 0.34, 0);
  const megaArmR = createHeavyRobotArm(mats, mats.cyanEmit, 1.32);
  megaArmR.root.position.set(3.4, 0.34, 0);
  const testHumanoid = createHumanoidRobot(mats, mats.goldEmit, false);
  testHumanoid.root.scale.setScalar(1.45);
  testHumanoid.root.position.set(0, 0.4, 0);
  west.add(megaArmL.root, megaArmR.root, testHumanoid.root);

  // NORTH DISTRICT (Z = -22): AI Supercomputer Citadel
  const north = new THREE.Group();
  north.position.set(0, 0, -22);
  root.add(north);
  const rackTex = createServerRackTexture('#A855F7', maxAniso);
  const rackMat = new THREE.MeshStandardMaterial({
    color: 0x0b0d1b,
    emissive: 0xffffff,
    emissiveMap: rackTex,
    emissiveIntensity: 0.9,
    metalness: 0.72,
    roughness: 0.28,
  });
  disposables.push(rackTex, rackMat);

  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const mGeo = new RoundedBoxGeometry(1.8, 9.2 + (i % 2) * 3.0, 1.8, 2, 0.05);
    const mono = new THREE.Mesh(mGeo, rackMat);
    mono.position.set(Math.cos(a) * 5.8, (9.2 + (i % 2) * 3.0) / 2, Math.sin(a) * 5.8);
    north.add(mono);
    disposables.push(mGeo);
  }
  const northCore = new THREE.Mesh(new THREE.OctahedronGeometry(1.5, 0), mats.violetEmit);
  northCore.position.y = 5.4;
  const northRing = new THREE.Mesh(new THREE.TorusGeometry(3.2, 0.08, 10, 56), mats.cyanEmit);
  northRing.position.y = 5.4;
  north.add(northCore, northRing);

  return {
    fogColor: 0x04060e,
    fogDensity: 0.0115,
    update(elapsed, _smoothProgress, market) {
      updateLiveMarketScreen(liveScreen, market, 'METROPOLIS EXCHANGE · LIVE FEED', '#FFDE1A');

      orbitalRing.rotation.z = elapsed * 0.24;
      crownOrb.rotation.y = elapsed * 0.7;
      crownOrb.position.y = accY + 1.4 + Math.sin(elapsed * 1.2) * 0.25;

      baseGear.rotation.z = elapsed * 0.28;
      const w = Math.sin(elapsed * 0.95);
      megaArmL.turret.rotation.y = 1.2 + w * 0.35;
      megaArmL.shoulder.rotation.z = -0.35 + w * 0.16;
      megaArmL.elbow.rotation.z = -1.1 - w * 0.2;
      megaArmR.turret.rotation.y = -1.2 - w * 0.35;
      megaArmR.shoulder.rotation.z = 0.35 - w * 0.16;
      megaArmR.elbow.rotation.z = 1.1 + w * 0.2;
      testHumanoid.head.rotation.y = Math.sin(elapsed * 0.85) * 0.4;

      northCore.rotation.y = elapsed * 0.8;
      northCore.rotation.x = elapsed * 0.45;
      northRing.rotation.x = elapsed * 0.5;
      northRing.rotation.y = elapsed * 0.3;

      for (let i = 0; i < shuttleCount; i++) {
        const c = avenueCurves[i % avenueCurves.length];
        const t = (elapsed * (0.18 + (i % 4) * 0.04) + i / shuttleCount) % 1;
        c.getPointAt(t, _v);
        _v.y += 0.35;
        _s.set(1, 1, 1);
        _q.identity();
        _m.compose(_v, _q, _s);
        shuttleMesh.setMatrixAt(i, _m);
      }
      shuttleMesh.instanceMatrix.needsUpdate = true;
    },
    dispose() {
      scene.remove(root);
      disposables.forEach((d) => d.dispose());
    },
  };
}
