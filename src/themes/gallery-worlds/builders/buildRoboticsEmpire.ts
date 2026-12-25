import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import {
  createHeavyRobotArm,
  createHumanoidRobot,
  createToothedGearGeometry,
  type BuiltGalleryWorld,
  type HeavyRobotArmRig,
  type HumanoidRobotRig,
  type WorldSharedMaterials,
} from '../worldPrimitives';

export function buildRoboticsEmpire(
  scene: THREE.Scene,
  mats: WorldSharedMaterials,
  _maxAniso: number,
  _isSoftwareGl: boolean,
): BuiltGalleryWorld {
  const root = new THREE.Group();
  scene.add(root);
  const disposables: Array<{ dispose: () => void }> = [];

  // Foundry warm amber & calibration cyan industrial lighting
  const bayLight1 = new THREE.PointLight(0xf59e0b, 30, 50, 1.35);
  bayLight1.position.set(0, 10, -24);
  const labLight = new THREE.PointLight(0x38bdf8, 28, 46, 1.35);
  labLight.position.set(0, 8.5, -58);
  const forgeLight = new THREE.PointLight(0xf97316, 32, 52, 1.35);
  forgeLight.position.set(0, 9.5, -86);
  root.add(bayLight1, labLight, forgeLight);

  // Heavy arched steel I-beam foundry hall trusses (Z = 10 -> -98)
  const pillarGeo = new THREE.BoxGeometry(0.72, 11.5, 0.78);
  const beamGeo = new THREE.BoxGeometry(20.6, 0.75, 0.78);
  const trimGeo = new THREE.BoxGeometry(19.6, 0.1, 0.84);
  disposables.push(pillarGeo, beamGeo, trimGeo);

  for (let i = 0; i < 9; i++) {
    const z = 8 - i * 12.5;
    const leftP = new THREE.Mesh(pillarGeo, mats.gunmetal);
    leftP.position.set(-10, 5.75, z);
    const rightP = new THREE.Mesh(pillarGeo, mats.gunmetal);
    rightP.position.set(10, 5.75, z);
    const beam = new THREE.Mesh(beamGeo, mats.titanium);
    beam.position.set(0, 11.5, z);
    const trim = new THREE.Mesh(trimGeo, i % 2 === 0 ? mats.amberEmit : mats.gold);
    trim.position.set(0, 11.08, z);
    root.add(leftP, rightP, beam, trim);
  }

  // Ceiling crane rails + animated traveling overhead gantry crane
  const railGeo = new THREE.BoxGeometry(0.32, 0.42, 112);
  for (const rx of [-8.8, 8.8]) {
    const rail = new THREE.Mesh(railGeo, mats.gold);
    rail.position.set(rx, 10.4, -42);
    root.add(rail);
  }
  disposables.push(railGeo);

  const gantryBridge = new THREE.Group();
  gantryBridge.position.set(0, 10.2, -16);
  const gBeam = new THREE.Mesh(new THREE.BoxGeometry(18.2, 0.56, 0.9), mats.gold);
  const gTrolley = new THREE.Group();
  const trolleyBox = new THREE.Mesh(new RoundedBoxGeometry(2.2, 0.65, 1.3, 2, 0.05), mats.obsidian);
  trolleyBox.position.y = -0.5;
  const cable = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 3.2, 8), mats.chrome);
  cable.position.y = -2.2;
  const payload = new THREE.Mesh(new RoundedBoxGeometry(1.5, 0.8, 1.1, 2, 0.06), mats.titanium);
  payload.position.y = -3.9;
  const payloadStrip = new THREE.Mesh(new THREE.BoxGeometry(1.54, 0.1, 1.14), mats.amberEmit);
  payloadStrip.position.y = -3.9;
  gTrolley.add(trolleyBox, cable, payload, payloadStrip);
  gantryBridge.add(gBeam, gTrolley);
  root.add(gantryBridge);

  // BAY 2: Autonomous Assembly Conveyor (Z = -10 -> -44) + 4 Synchronized 5-DOF Robotic Arms
  const conveyorDeck = new THREE.Mesh(new RoundedBoxGeometry(3.2, 0.46, 36, 2, 0.05), mats.obsidian);
  conveyorDeck.position.set(0, 0.23, -27);
  const conveyorRailL = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.12, 36), mats.amberEmit);
  conveyorRailL.position.set(-1.55, 0.52, -27);
  const conveyorRailR = conveyorRailL.clone();
  conveyorRailR.position.x = 1.55;
  root.add(conveyorDeck, conveyorRailL, conveyorRailR);

  const chassisUnits: THREE.Group[] = [];
  for (let i = 0; i < 6; i++) {
    const unit = new THREE.Group();
    const base = new THREE.Mesh(new RoundedBoxGeometry(1.6, 0.36, 1.9, 2, 0.04), mats.gunmetal);
    base.position.y = 0.68;
    const core = new THREE.Mesh(new RoundedBoxGeometry(0.95, 0.85, 0.85, 2, 0.06), mats.titanium);
    core.position.y = 1.28;
    const badge = new THREE.Mesh(new THREE.OctahedronGeometry(0.16, 0), mats.cyanEmit);
    badge.position.set(0, 1.32, 0.48);
    unit.add(base, core, badge);
    unit.position.set(0, 0, -12 - i * 5.8);
    root.add(unit);
    chassisUnits.push(unit);
  }

  const arms: Array<{ rig: HeavyRobotArmRig; side: -1 | 1; phase: number }> = [];
  for (const [ax, az, side, phase] of [
    [-4.3, -19, -1, 0.0],
    [4.3, -23, 1, 1.4],
    [-4.3, -31, -1, 2.7],
    [4.3, -35, 1, 4.1],
  ] as const) {
    const arm = createHeavyRobotArm(mats, side < 0 ? mats.amberEmit : mats.cyanEmit, 1.08);
    arm.root.position.set(ax, 0, az);
    root.add(arm.root);
    arms.push({ rig: arm, side, phase });
  }

  // BAY 3: Humanoid Robotics Calibration Lab (Z = -58) with 3 Standing Humanoids + Laser Scanners
  const labGroup = new THREE.Group();
  labGroup.position.set(0, 0, -58);
  root.add(labGroup);

  const daisBase = new THREE.Mesh(new THREE.CylinderGeometry(6.2, 6.8, 0.44, 40), mats.obsidian);
  daisBase.position.y = 0.22;
  const daisRing = new THREE.Mesh(new THREE.TorusGeometry(6.15, 0.07, 10, 64), mats.cyanEmit);
  daisRing.rotation.x = Math.PI / 2;
  daisRing.position.y = 0.46;
  labGroup.add(daisBase, daisRing);

  const turntable = new THREE.Group();
  turntable.position.y = 0.46;
  const turnPlate = new THREE.Mesh(new THREE.CylinderGeometry(2.1, 2.25, 0.18, 32), mats.gunmetal);
  turnPlate.position.y = 0.09;
  const turnRim = new THREE.Mesh(new THREE.TorusGeometry(2.12, 0.045, 10, 48), mats.gold);
  turnRim.rotation.x = Math.PI / 2;
  turnRim.position.y = 0.19;
  turntable.add(turnPlate, turnRim);
  labGroup.add(turntable);

  // Center Hero Humanoid + 2 Flanking Calibration Humanoids
  const heroBot = createHumanoidRobot(mats, mats.cyanEmit, false);
  heroBot.root.scale.setScalar(1.38);
  heroBot.root.position.y = 0.18;
  turntable.add(heroBot.root);

  const flankBots: Array<{ rig: HumanoidRobotRig; phase: number }> = [];
  for (const [fx, fz, rotY, phase] of [
    [-3.9, 1.4, 0.55, 0.8],
    [3.9, 1.4, -0.55, 2.2],
  ] as const) {
    const pod = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.3, 0.26, 24), mats.gunmetal);
    pod.position.set(fx, 0.56, fz);
    const bot = createHumanoidRobot(mats, mats.goldEmit, false);
    bot.root.scale.setScalar(1.22);
    bot.root.position.set(fx, 0.69, fz);
    bot.root.rotation.y = rotY;
    labGroup.add(pod, bot.root);
    flankBots.push({ rig: bot, phase });
  }

  // Sweeping vertical optical calibration scanner rings
  const scanRingA = new THREE.Mesh(new THREE.TorusGeometry(2.35, 0.04, 10, 56), mats.cyanEmit);
  scanRingA.rotation.x = Math.PI / 2;
  const scanRingB = new THREE.Mesh(new THREE.TorusGeometry(2.05, 0.03, 10, 48), mats.goldEmit);
  scanRingB.rotation.x = Math.PI / 2;
  labGroup.add(scanRingA, scanRingB);

  // BAY 4: Mechanical Gear & Hydraulic Piston Forge (Z = -86)
  const forgeGroup = new THREE.Group();
  forgeGroup.position.set(0, 0, -86);
  root.add(forgeGroup);

  const bigGearGeo = createToothedGearGeometry(24, 3.6, 3.05, 1.65, 0.42);
  const medGearGeo = createToothedGearGeometry(16, 2.25, 1.85, 0.72, 0.46);
  disposables.push(bigGearGeo, medGearGeo);

  const gearL = new THREE.Mesh(bigGearGeo, mats.titanium);
  gearL.position.set(-3.1, 4.4, -2.2);
  const gearR = new THREE.Mesh(bigGearGeo, mats.gold);
  gearR.position.set(3.2, 4.4, -2.2);
  const gearTop = new THREE.Mesh(medGearGeo, mats.gunmetal);
  gearTop.position.set(0, 7.6, -1.6);
  forgeGroup.add(gearL, gearR, gearTop);

  // 6 Reciprocating hydraulic forge pistons
  const pistons: Array<{ rod: THREE.Mesh; phase: number }> = [];
  for (let i = 0; i < 6; i++) {
    const px = -5.0 + i * 2.0;
    const housing = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.34, 2.2, 14), mats.obsidian);
    housing.position.set(px, 1.1, 2.4);
    const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 2.4, 12), mats.chrome);
    rod.position.set(px, 2.5, 2.4);
    const cap = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.04, 8, 20), mats.amberEmit);
    cap.rotation.x = Math.PI / 2;
    cap.position.set(px, 2.2, 2.4);
    forgeGroup.add(housing, rod, cap);
    pistons.push({ rod, phase: i * 0.9 });
  }

  return {
    fogColor: 0x090707,
    fogDensity: 0.016,
    update(elapsed) {
      // Overhead gantry crane patrol
      gantryBridge.position.z = -18 + Math.sin(elapsed * 0.25) * 14;
      gTrolley.position.x = Math.cos(elapsed * 0.42) * 5.2;

      // Conveyor chassis flow
      for (let i = 0; i < chassisUnits.length; i++) {
        const u = chassisUnits[i];
        const raw = ((-10 - i * 5.8 - elapsed * 2.1) + 46) % 34.8;
        u.position.z = -10 - raw;
      }

      // 4 Synchronized welding robotic arms
      for (const a of arms) {
        const s = Math.sin(elapsed * 1.15 + a.phase);
        const c = Math.cos(elapsed * 0.85 + a.phase);
        a.rig.turret.rotation.y = -a.side * (1.25 + s * 0.32);
        a.rig.shoulder.rotation.z = a.side * (0.45 + c * 0.18);
        a.rig.elbow.rotation.z = a.side * (1.15 - s * 0.22);
        a.rig.wrist.rotation.z = a.side * (0.4 + c * 0.25);
      }

      // Humanoid Calibration Lab turntable & scanning rings
      turntable.rotation.y = elapsed * 0.36;
      heroBot.head.rotation.y = Math.sin(elapsed * 0.9) * 0.35;
      heroBot.leftShoulder.rotation.z = 0.22 + Math.sin(elapsed * 1.1) * 0.18;
      heroBot.rightShoulder.rotation.z = -0.22 - Math.sin(elapsed * 1.1) * 0.18;

      for (const fb of flankBots) {
        fb.rig.head.rotation.y = Math.sin(elapsed * 0.8 + fb.phase) * 0.32;
        fb.rig.rightShoulder.rotation.x = -0.45 + Math.cos(elapsed * 1.1 + fb.phase) * 0.22;
      }

      scanRingA.position.y = 1.95 + Math.sin(elapsed * 1.35) * 1.35;
      scanRingB.position.y = 1.95 + Math.cos(elapsed * 1.35) * 1.35;

      // Interlocking gears & pistons
      gearL.rotation.z = elapsed * 0.42;
      gearR.rotation.z = -elapsed * 0.42 + 0.13;
      gearTop.rotation.z = elapsed * 0.65;
      for (const p of pistons) {
        p.rod.position.y = 2.4 + Math.sin(elapsed * 2.2 + p.phase) * 0.65;
      }
    },
    dispose() {
      scene.remove(root);
      disposables.forEach((d) => d.dispose());
    },
  };
}
