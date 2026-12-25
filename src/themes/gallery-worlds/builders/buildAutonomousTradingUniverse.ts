import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import type { LiveUniverseMarketSnapshot } from '../../intelligence-universe/useLiveUniverseMarket';
import {
  createHumanoidRobot,
  createLiveMarketScreen,
  updateLiveMarketScreen,
  type BuiltGalleryWorld,
  type HumanoidRobotRig,
  type WorldSharedMaterials,
} from '../worldPrimitives';

const _v = new THREE.Vector3();
const _q = new THREE.Quaternion();
const _s = new THREE.Vector3();
const _m = new THREE.Matrix4();

export function buildAutonomousTradingUniverse(
  scene: THREE.Scene,
  mats: WorldSharedMaterials,
  maxAniso: number,
  isSoftwareGl: boolean,
): BuiltGalleryWorld {
  const root = new THREE.Group();
  scene.add(root);
  const disposables: Array<{ dispose: () => void }> = [];

  // Mission-control emerald & gold lighting
  const opsGreen = new THREE.PointLight(0x10b981, 30, 56, 1.35);
  opsGreen.position.set(0, 9.5, -2);
  const wallGold = new THREE.PointLight(0xffde1a, 24, 48, 1.4);
  wallGold.position.set(0, 8, -14);
  root.add(opsGreen, wallGold);

  // Amphitheater concentric floor decks
  const deckOuter = new THREE.Mesh(new THREE.CylinderGeometry(16.5, 17.2, 0.34, 48), mats.obsidian);
  deckOuter.position.set(0, 0.17, -4);
  const deckMid = new THREE.Mesh(new THREE.CylinderGeometry(11.4, 11.8, 0.42, 48), mats.gunmetal);
  deckMid.position.set(0, 0.21, -4);
  const deckRing = new THREE.Mesh(new THREE.TorusGeometry(11.45, 0.07, 10, 72), mats.emeraldEmit);
  deckRing.rotation.x = Math.PI / 2;
  deckRing.position.set(0, 0.44, -4);
  root.add(deckOuter, deckMid, deckRing);

  // Central Strategy Consensus Core & Holographic War Table
  const warTable = new THREE.Group();
  warTable.position.set(0, 0.42, -5.2);
  const tablePed = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 3.1, 0.92, 32), mats.obsidian);
  tablePed.position.y = 0.46;
  const tableRim = new THREE.Mesh(new THREE.TorusGeometry(2.65, 0.06, 10, 48), mats.gold);
  tableRim.rotation.x = Math.PI / 2;
  tableRim.position.y = 0.95;
  const consensusRingA = new THREE.Mesh(new THREE.TorusGeometry(1.55, 0.055, 12, 48), mats.emeraldEmit);
  consensusRingA.position.y = 2.65;
  const consensusRingB = new THREE.Mesh(new THREE.TorusGeometry(1.15, 0.045, 10, 40), mats.gold);
  consensusRingB.position.y = 2.65;
  const consensusCore = new THREE.Mesh(new THREE.OctahedronGeometry(0.56, 0), mats.cyanEmit);
  consensusCore.position.y = 2.65;
  warTable.add(tablePed, tableRim, consensusRingA, consensusRingB, consensusCore);
  root.add(warTable);

  // Live Market CanvasTexture (REAL Trade With Rose feeds)
  const liveScreen = createLiveMarketScreen(maxAniso);
  disposables.push(liveScreen);
  const screenMat = new THREE.MeshBasicMaterial({ map: liveScreen.texture });
  disposables.push(screenMat);

  // 6 Curved Triple-Monitor AI Operator Pods staffed by 6 Animated Humanoid Robot Operators
  const operators: Array<{ rig: HumanoidRobotRig; phase: number }> = [];
  const relayCurves: THREE.CatmullRomCurve3[] = [];
  const deskGeo = new RoundedBoxGeometry(2.5, 0.14, 1.05, 2, 0.03);
  const monCenterGeo = new THREE.PlaneGeometry(1.65, 0.85);
  const monSideGeo = new THREE.PlaneGeometry(1.0, 0.72);
  disposables.push(deskGeo, monCenterGeo, monSideGeo);

  for (let i = 0; i < 6; i++) {
    const angle = Math.PI * (0.14 + (i / 5) * 0.72);
    const radius = 8.4;
    const px = Math.cos(angle) * radius;
    const pz = -5.2 + Math.sin(angle) * radius;

    const pod = new THREE.Group();
    pod.position.set(px, 0.42, pz);
    pod.lookAt(0, 0.42, -14.5);

    const desk = new THREE.Mesh(deskGeo, mats.titanium);
    desk.position.set(0, 0.96, 0.72);
    const monC = new THREE.Mesh(monCenterGeo, screenMat);
    monC.position.set(0, 1.56, 1.02);
    monC.rotation.y = Math.PI;
    const monL = new THREE.Mesh(monSideGeo, screenMat);
    monL.position.set(-1.18, 1.52, 0.82);
    monL.rotation.y = Math.PI - 0.36;
    const monR = new THREE.Mesh(monSideGeo, screenMat);
    monR.position.set(1.18, 1.52, 0.82);
    monR.rotation.y = Math.PI + 0.36;
    pod.add(desk, monC, monL, monR);

    const robot = createHumanoidRobot(mats, i % 2 === 0 ? mats.emeraldEmit : mats.cyanEmit, true);
    pod.add(robot.root);
    root.add(pod);
    operators.push({ rig: robot, phase: i * 1.15 });

    // Overhead glowing inter-agent signal relay arc -> Consensus Core
    const arcToCore = new THREE.CatmullRomCurve3([
      new THREE.Vector3(px, 2.4, pz),
      new THREE.Vector3(px * 0.52, 5.2 + (i % 2) * 0.9, (pz - 5.2) * 0.5),
      new THREE.Vector3(0, 3.1, -5.2),
    ]);
    relayCurves.push(arcToCore);
    const arcGeo = new THREE.TubeGeometry(arcToCore, 24, 0.042, 6, false);
    const arcMat = new THREE.MeshBasicMaterial({
      color: i % 2 === 0 ? 0x10b981 : 0xffde1a,
      transparent: true,
      opacity: 0.46,
    });
    root.add(new THREE.Mesh(arcGeo, arcMat));
    disposables.push(arcGeo, arcMat);
  }

  // 48 Traveling Inter-Agent Signal Pulses
  const pulseCount = isSoftwareGl ? 30 : 48;
  const pulseGeo = new THREE.SphereGeometry(0.13, 8, 8);
  const pulseMesh = new THREE.InstancedMesh(pulseGeo, mats.goldEmit, pulseCount);
  pulseMesh.frustumCulled = false;
  root.add(pulseMesh);
  disposables.push(pulseGeo);

  // 18m Panoramic 3-Panel Live Market Strategy Wall (Z = -16.5)
  const addWallPanel = (x: number, z: number, w: number, h: number, rotY: number) => {
    const grp = new THREE.Group();
    grp.position.set(x, 4.4, z);
    grp.rotation.y = rotY;
    const back = new THREE.Mesh(new RoundedBoxGeometry(w + 0.4, h + 0.4, 0.3, 2, 0.05), mats.obsidian);
    const bar = new THREE.Mesh(new THREE.BoxGeometry(w + 0.48, 0.12, 0.36), mats.emeraldEmit);
    bar.position.y = h / 2 + 0.22;
    const face = new THREE.Mesh(new THREE.PlaneGeometry(w, h), screenMat);
    face.position.z = 0.17;
    grp.add(back, bar, face);
    root.add(grp);
    disposables.push(back.geometry, bar.geometry, face.geometry);
  };

  addWallPanel(0, -16.8, 9.2, 4.6, 0);
  addWallPanel(-7.8, -14.6, 6.2, 3.6, 0.38);
  addWallPanel(7.8, -14.6, 6.2, 3.6, -0.38);

  // Real 3D Bid/Ask Orderbook Depth Towers flanking the Strategy Wall
  const DEPTH_SLOTS = 10;
  const dGeo = new THREE.BoxGeometry(0.38, 1, 0.46);
  const bidMat = new THREE.MeshStandardMaterial({ color: 0x10b981, emissive: 0x047857, emissiveIntensity: 0.7 });
  const askMat = new THREE.MeshStandardMaterial({ color: 0xf43f5e, emissive: 0x9f1239, emissiveIntensity: 0.7 });
  const bidWall = new THREE.InstancedMesh(dGeo, bidMat, DEPTH_SLOTS);
  const askWall = new THREE.InstancedMesh(dGeo, askMat, DEPTH_SLOTS);
  bidWall.frustumCulled = false;
  askWall.frustumCulled = false;
  root.add(bidWall, askWall);
  disposables.push(dGeo, bidMat, askMat);

  let lastDepthSig = '';
  const syncDepth = (snap: LiveUniverseMarketSnapshot) => {
    const sig = `${snap.bids[0]?.qty ?? 0}|${snap.asks[0]?.qty ?? 0}|${snap.status}`;
    if (sig === lastDepthSig) return;
    lastDepthSig = sig;
    const maxB = Math.max(1e-6, ...snap.bids.map((b) => b.qty));
    const maxA = Math.max(1e-6, ...snap.asks.map((a) => a.qty));
    for (let i = 0; i < DEPTH_SLOTS; i++) {
      const bh = snap.bids[i] ? Math.max(0.2, (snap.bids[i].qty / maxB) * 2.8) : 0.12;
      const ah = snap.asks[i] ? Math.max(0.2, (snap.asks[i].qty / maxA) * 2.8) : 0.12;
      _q.identity();
      _v.set(-10.5 + i * 0.48, 0.44 + bh / 2, -10.8);
      _s.set(1, bh, 1);
      _m.compose(_v, _q, _s);
      bidWall.setMatrixAt(i, _m);

      _v.set(6.2 + i * 0.48, 0.44 + ah / 2, -10.8);
      _s.set(1, ah, 1);
      _m.compose(_v, _q, _s);
      askWall.setMatrixAt(i, _m);
    }
    bidWall.instanceMatrix.needsUpdate = true;
    askWall.instanceMatrix.needsUpdate = true;
  };

  return {
    fogColor: 0x04080c,
    fogDensity: 0.015,
    update(elapsed, _smoothProgress, market) {
      updateLiveMarketScreen(liveScreen, market, 'AUTONOMOUS OPS · LIVE MARKET WALL', '#10B981');
      syncDepth(market);

      consensusRingA.rotation.x = elapsed * 0.55;
      consensusRingA.rotation.y = elapsed * 0.35;
      consensusRingB.rotation.y = -elapsed * 0.65;
      consensusRingB.rotation.z = elapsed * 0.4;
      consensusCore.rotation.y = elapsed * 0.9;
      consensusCore.position.y = 2.65 + Math.sin(elapsed * 1.4) * 0.16;

      for (const op of operators) {
        const w = Math.sin(elapsed * 1.5 + op.phase);
        const c = Math.cos(elapsed * 1.15 + op.phase);
        op.rig.head.rotation.y = w * 0.38;
        op.rig.leftShoulder.rotation.x = -0.92 + w * 0.18;
        op.rig.leftElbow.rotation.x = -0.58 - c * 0.16;
        op.rig.rightShoulder.rotation.x = -0.92 - c * 0.18;
        op.rig.rightElbow.rotation.x = -0.58 + w * 0.16;
      }

      for (let i = 0; i < pulseCount; i++) {
        const curve = relayCurves[i % relayCurves.length];
        const t = (elapsed * (0.28 + (i % 4) * 0.05) + i / pulseCount) % 1;
        curve.getPointAt(t, _v);
        _s.setScalar(0.7 + Math.sin(t * Math.PI) * 0.55);
        _q.identity();
        _m.compose(_v, _q, _s);
        pulseMesh.setMatrixAt(i, _m);
      }
      pulseMesh.instanceMatrix.needsUpdate = true;
    },
    dispose() {
      scene.remove(root);
      disposables.forEach((d) => d.dispose());
    },
  };
}
