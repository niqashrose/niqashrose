import * as THREE from 'three';
import type { LuxuryMaterialPack } from './pbrMaterialLibrary';

export interface SentinelRobotRig {
  root: THREE.Group;
  torsoPivot: THREE.Group;
  headPivot: THREE.Group;
  leftShoulder: THREE.Group;
  rightShoulder: THREE.Group;
  leftElbow: THREE.Group;
  rightElbow: THREE.Group;
  eyeSlitMat: THREE.MeshStandardMaterial;
  geometries: THREE.BufferGeometry[];
  materials: THREE.Material[];
}

/**
 * High-craft luxury industrial-design humanoid AI robot ("The Sentinel") built from
 * smooth LatheGeometry armor shells, beveled ExtrudeGeometry chest plates, articulated
 * ball joints, carbon-ceramic core, brushed platinum-titanium limbs, and recessed
 * emerald fiber-optic seams. Pivoted cleanly at bottom-center (y = 0) between boots.
 */
export function buildSentinelRobot3D(mats: LuxuryMaterialPack): SentinelRobotRig {
  const root = new THREE.Group();
  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];

  const eyeSlitMat = new THREE.MeshStandardMaterial({
    color: 0xd1fae5,
    emissive: 0x34d399,
    emissiveIntensity: 2.2,
    roughness: 0.2,
  });
  materials.push(eyeSlitMat);

  // Pelvis / hip core
  const hipGeo = new THREE.LatheGeometry(
    [
      new THREE.Vector2(0.0, 0.0),
      new THREE.Vector2(0.16, 0.04),
      new THREE.Vector2(0.21, 0.14),
      new THREE.Vector2(0.18, 0.26),
      new THREE.Vector2(0.15, 0.30),
    ],
    24,
  );
  geometries.push(hipGeo);
  const pelvis = new THREE.Mesh(hipGeo, mats.brushedTitanium);
  pelvis.position.y = 0.86;
  pelvis.castShadow = true;
  root.add(pelvis);

  // Legs (sculpted thighs, titanium knee caps, tapered shin armor, grounded boots)
  const buildLeg = (side: -1 | 1) => {
    const leg = new THREE.Group();
    leg.position.set(side * 0.16, 0.96, 0);

    const thighGeo = new THREE.LatheGeometry(
      [
        new THREE.Vector2(0.068, -0.44),
        new THREE.Vector2(0.088, -0.22),
        new THREE.Vector2(0.112, -0.04),
        new THREE.Vector2(0.085, 0.05),
      ],
      20,
    );
    geometries.push(thighGeo);
    const thigh = new THREE.Mesh(thighGeo, mats.carbonArmor);
    thigh.castShadow = true;
    leg.add(thigh);

    // Outer titanium thigh guard plate
    const plateGeo = new THREE.CylinderGeometry(0.095, 0.072, 0.32, 16, 1, false, side > 0 ? -0.8 : Math.PI - 0.8, 1.6);
    geometries.push(plateGeo);
    const thighPlate = new THREE.Mesh(plateGeo, mats.brushedTitanium);
    thighPlate.position.set(side * 0.02, -0.22, 0.022);
    leg.add(thighPlate);

    const kneeGeo = new THREE.SphereGeometry(0.072, 18, 14);
    geometries.push(kneeGeo);
    const knee = new THREE.Mesh(kneeGeo, mats.brushedGold);
    knee.position.set(0, -0.46, 0.02);
    leg.add(knee);

    const shinGeo = new THREE.LatheGeometry(
      [
        new THREE.Vector2(0.056, -0.86),
        new THREE.Vector2(0.066, -0.68),
        new THREE.Vector2(0.082, -0.52),
        new THREE.Vector2(0.068, -0.46),
      ],
      20,
    );
    geometries.push(shinGeo);
    const shin = new THREE.Mesh(shinGeo, mats.brushedTitanium);
    shin.castShadow = true;
    leg.add(shin);

    // Grounded sculpted boot resting flush at y = 0
    const bootShape = new THREE.Shape();
    bootShape.moveTo(-0.065, -0.08);
    bootShape.lineTo(0.065, -0.08);
    bootShape.quadraticCurveTo(0.078, 0.06, 0.045, 0.14);
    bootShape.lineTo(-0.045, 0.14);
    bootShape.quadraticCurveTo(-0.078, 0.06, -0.065, -0.08);
    const bootGeo = new THREE.ExtrudeGeometry(bootShape, {
      depth: 0.075,
      bevelEnabled: true,
      bevelThickness: 0.02,
      bevelSize: 0.015,
      bevelSegments: 3,
    });
    bootGeo.rotateX(Math.PI / 2);
    geometries.push(bootGeo);
    const boot = new THREE.Mesh(bootGeo, mats.carbonArmor);
    boot.position.set(0, -0.875, 0.04);
    boot.castShadow = true;
    leg.add(boot);

    root.add(leg);
  };
  buildLeg(-1);
  buildLeg(1);

  // Upper torso pivot (for graceful breathing & inspection turns)
  const torsoPivot = new THREE.Group();
  torsoPivot.position.y = 1.12;
  root.add(torsoPivot);

  // Tapered athletic carbon-ceramic abdomen + chest core
  const torsoGeo = new THREE.LatheGeometry(
    [
      new THREE.Vector2(0.145, 0.0),
      new THREE.Vector2(0.165, 0.14),
      new THREE.Vector2(0.215, 0.34),
      new THREE.Vector2(0.245, 0.48),
      new THREE.Vector2(0.175, 0.62),
      new THREE.Vector2(0.09, 0.66),
    ],
    28,
  );
  torsoGeo.scale(1.08, 1.0, 0.78);
  geometries.push(torsoGeo);
  const torso = new THREE.Mesh(torsoGeo, mats.carbonArmor);
  torso.castShadow = true;
  torsoPivot.add(torso);

  // Sculpted beveled brushed-titanium pectoral chest armor
  const chestShape = new THREE.Shape();
  chestShape.moveTo(-0.22, 0.56);
  chestShape.lineTo(0.22, 0.56);
  chestShape.quadraticCurveTo(0.26, 0.42, 0.18, 0.28);
  chestShape.lineTo(0, 0.22);
  chestShape.lineTo(-0.18, 0.28);
  chestShape.quadraticCurveTo(-0.26, 0.42, -0.22, 0.56);
  const chestGeo = new THREE.ExtrudeGeometry(chestShape, {
    depth: 0.08,
    bevelEnabled: true,
    bevelThickness: 0.032,
    bevelSize: 0.022,
    bevelSegments: 4,
  });
  geometries.push(chestGeo);
  const chestArmor = new THREE.Mesh(chestGeo, mats.brushedTitanium);
  chestArmor.position.set(0, 0.02, 0.11);
  chestArmor.castShadow = true;
  torsoPivot.add(chestArmor);

  // Restrained central emerald AI core slit inlaid across sternum
  const coreSlitGeo = new THREE.BoxGeometry(0.028, 0.16, 0.03);
  geometries.push(coreSlitGeo);
  const coreSlit = new THREE.Mesh(coreSlitGeo, mats.emeraldEmissive);
  coreSlit.position.set(0, 0.41, 0.222);
  torsoPivot.add(coreSlit);

  // Brushed-gold machined collar ring
  const collarGeo = new THREE.TorusGeometry(0.115, 0.02, 14, 32);
  collarGeo.rotateX(Math.PI / 2);
  geometries.push(collarGeo);
  const collar = new THREE.Mesh(collarGeo, mats.brushedGold);
  collar.position.set(0, 0.65, 0);
  torsoPivot.add(collar);

  // Ribbed abdominal bands for authentic mechanical articulation
  const ribGeo = new THREE.TorusGeometry(0.155, 0.012, 10, 28);
  ribGeo.rotateX(Math.PI / 2);
  ribGeo.scale(1.08, 0.78, 1);
  geometries.push(ribGeo);
  for (let i = 0; i < 3; i++) {
    const rib = new THREE.Mesh(ribGeo, mats.brushedTitanium);
    rib.position.y = 0.07 + i * 0.068;
    torsoPivot.add(rib);
  }

  // Head pivot (sleek aerodynamic teardrop head + glossy curved sapphire visor)
  const headPivot = new THREE.Group();
  headPivot.position.set(0, 0.72, 0);
  torsoPivot.add(headPivot);

  const neckGeo = new THREE.CylinderGeometry(0.062, 0.078, 0.12, 20);
  geometries.push(neckGeo);
  const neck = new THREE.Mesh(neckGeo, mats.carbonArmor);
  neck.position.y = 0.02;
  headPivot.add(neck);

  const craniumGeo = new THREE.SphereGeometry(0.145, 28, 22);
  craniumGeo.scale(0.86, 1.15, 1.04);
  geometries.push(craniumGeo);
  const cranium = new THREE.Mesh(craniumGeo, mats.brushedTitanium);
  cranium.position.set(0, 0.19, -0.01);
  cranium.castShadow = true;
  headPivot.add(cranium);

  // Curved obsidian visor mask
  const visorGeo = new THREE.SphereGeometry(0.138, 28, 20, -Math.PI * 0.42, Math.PI * 0.84, Math.PI * 0.16, Math.PI * 0.72);
  visorGeo.scale(0.85, 1.1, 1.08);
  visorGeo.rotateY(Math.PI / 2);
  geometries.push(visorGeo);
  const visor = new THREE.Mesh(visorGeo, mats.darkVisor);
  visor.position.set(0, 0.185, 0.015);
  headPivot.add(visor);

  // Thin emerald optic eye-scan slit across the obsidian visor
  const slitGeo = new THREE.BoxGeometry(0.135, 0.012, 0.02);
  geometries.push(slitGeo);
  const eyeSlit = new THREE.Mesh(slitGeo, eyeSlitMat);
  eyeSlit.position.set(0, 0.21, 0.155);
  headPivot.add(eyeSlit);

  // Articulated shoulders & multi-joint arms
  const buildArm = (side: -1 | 1) => {
    const shoulder = new THREE.Group();
    shoulder.position.set(side * 0.30, 0.56, 0);

    const pauldronGeo = new THREE.SphereGeometry(0.105, 22, 16);
    pauldronGeo.scale(1.12, 0.96, 0.96);
    geometries.push(pauldronGeo);
    const pauldron = new THREE.Mesh(pauldronGeo, mats.brushedTitanium);
    pauldron.castShadow = true;
    shoulder.add(pauldron);

    const goldRingGeo = new THREE.TorusGeometry(0.088, 0.012, 10, 24);
    goldRingGeo.rotateY(Math.PI / 2);
    geometries.push(goldRingGeo);
    const ring = new THREE.Mesh(goldRingGeo, mats.brushedGold);
    ring.position.set(side * 0.055, -0.02, 0);
    shoulder.add(ring);

    const bicepGeo = new THREE.CylinderGeometry(0.062, 0.052, 0.34, 18);
    geometries.push(bicepGeo);
    const bicep = new THREE.Mesh(bicepGeo, mats.carbonArmor);
    bicep.position.set(side * 0.03, -0.22, 0);
    bicep.castShadow = true;
    shoulder.add(bicep);

    const elbow = new THREE.Group();
    elbow.position.set(side * 0.03, -0.40, 0);
    shoulder.add(elbow);

    const jointGeo = new THREE.SphereGeometry(0.054, 16, 12);
    geometries.push(jointGeo);
    elbow.add(new THREE.Mesh(jointGeo, mats.brushedGold));

    const forearmGeo = new THREE.LatheGeometry(
      [
        new THREE.Vector2(0.038, -0.34),
        new THREE.Vector2(0.056, -0.18),
        new THREE.Vector2(0.052, -0.02),
      ],
      18,
    );
    geometries.push(forearmGeo);
    const forearm = new THREE.Mesh(forearmGeo, mats.brushedTitanium);
    forearm.castShadow = true;
    elbow.add(forearm);

    // Sculpted palm hand
    const handGeo = new THREE.BoxGeometry(0.062, 0.11, 0.032);
    geometries.push(handGeo);
    const hand = new THREE.Mesh(handGeo, mats.carbonArmor);
    hand.position.set(0, -0.39, 0.01);
    elbow.add(hand);

    torsoPivot.add(shoulder);
    return { shoulder, elbow };
  };

  const leftArm = buildArm(-1);
  const rightArm = buildArm(1);

  return {
    root,
    torsoPivot,
    headPivot,
    leftShoulder: leftArm.shoulder,
    rightShoulder: rightArm.shoulder,
    leftElbow: leftArm.elbow,
    rightElbow: rightArm.elbow,
    eyeSlitMat,
    geometries,
    materials,
  };
}
