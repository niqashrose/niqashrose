import * as THREE from 'three';
import type { LuxuryMaterialPack } from './pbrMaterialLibrary';

export interface EagleWingRig {
  shoulder: THREE.Group;
  elbow: THREE.Group;
  wrist: THREE.Group;
  primaryFeathers: THREE.Mesh[];
}

export interface GoldenEagle3DRig {
  root: THREE.Group;
  bodyGroup: THREE.Group;
  headGroup: THREE.Group;
  upperLids: THREE.Mesh[];
  lowerLids: THREE.Mesh[];
  leftWing: EagleWingRig;
  rightWing: EagleWingRig;
  tailGroup: THREE.Group;
  legsGroup: THREE.Group;
  geometries: THREE.BufferGeometry[];
  materials: THREE.Material[];
}

/** Creates a single sculpted beveled airfoil feather blade geometry anchored at its quill root. */
function makeFeatherBladeGeometry(
  length: number,
  width: number,
  curveBack = 0.04,
): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(0, 0);
  shape.quadraticCurveTo(width * 0.56, length * 0.28, width * 0.44, length * 0.78);
  shape.quadraticCurveTo(width * 0.12, length * 1.0, 0, length * 1.04);
  shape.quadraticCurveTo(-width * 0.18, length * 0.96, -width * 0.36, length * 0.72);
  shape.quadraticCurveTo(-width * 0.48, length * 0.28, 0, 0);

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: Math.max(0.012, width * 0.08),
    bevelEnabled: true,
    bevelThickness: 0.008,
    bevelSize: 0.008,
    bevelSegments: 2,
    curveSegments: 10,
  });

  // Gentle airfoil camber curve along feather length
  const pos = geo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    const y = pos.getY(i);
    const t = Math.max(0, Math.min(1, y / Math.max(0.01, length)));
    pos.setZ(i, pos.getZ(i) + Math.sin(t * Math.PI) * curveBack);
  }
  geo.computeVertexNormals();
  return geo;
}

/**
 * High-craft sculptural 3D Golden Eagle (`THREE.Group`) with:
 * - Sculpted aerodynamic LatheGeometry torso & golden-nape hackle collar
 * - Fierce supraorbital brow ridges, hooked obsidian beak & yellow cere
 * - Optical amber glass eyes (`MeshPhysicalMaterial`) with animated blinking eyelids
 * - Articulated 3-stage wings (`shoulder -> elbow -> wrist`) with 14 individual sculpted
 *   overlapping airfoil primary & secondary feathers per wing
 * - Fanned 11-blade sculpted tail & feathered thighs with gripping curved obsidian talons
 */
export function buildGoldenEagle3D(mats: LuxuryMaterialPack): GoldenEagle3DRig {
  const root = new THREE.Group();
  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);

  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];

  // 1. Sculpted aerodynamic muscular torso (aligned along +Z forward -> -Z tail)
  const torsoGeo = new THREE.LatheGeometry(
    [
      new THREE.Vector2(0.01, -0.58),
      new THREE.Vector2(0.16, -0.44),
      new THREE.Vector2(0.28, -0.18),
      new THREE.Vector2(0.32, 0.14),
      new THREE.Vector2(0.26, 0.42),
      new THREE.Vector2(0.17, 0.56),
    ],
    28,
  );
  torsoGeo.rotateX(Math.PI / 2);
  torsoGeo.scale(0.92, 1.02, 1.05);
  geometries.push(torsoGeo);
  const torso = new THREE.Mesh(torsoGeo, mats.eagleDarkFeather);
  torso.position.set(0, 0.52, 0);
  torso.castShadow = true;
  bodyGroup.add(torso);

  // Overlapping burnished golden-nape collar mantle feathers
  const napeGeo = new THREE.LatheGeometry(
    [
      new THREE.Vector2(0.21, -0.10),
      new THREE.Vector2(0.25, 0.06),
      new THREE.Vector2(0.20, 0.22),
      new THREE.Vector2(0.14, 0.34),
    ],
    24,
  );
  napeGeo.rotateX(Math.PI / 2 - 0.38);
  geometries.push(napeGeo);
  const nape = new THREE.Mesh(napeGeo, mats.eagleGoldenNape);
  nape.position.set(0, 0.72, 0.42);
  nape.castShadow = true;
  bodyGroup.add(nape);

  // 2. Sculpted head, golden crown, fierce brow, hooked beak, optical amber eyes & eyelids
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.88, 0.62);
  bodyGroup.add(headGroup);

  const skullGeo = new THREE.SphereGeometry(0.165, 24, 20);
  skullGeo.scale(0.88, 0.88, 1.18);
  geometries.push(skullGeo);
  const skull = new THREE.Mesh(skullGeo, mats.eagleGoldenNape);
  skull.castShadow = true;
  headGroup.add(skull);

  // Golden cere base of beak
  const cereGeo = new THREE.ConeGeometry(0.072, 0.14, 16);
  cereGeo.rotateX(Math.PI / 2);
  geometries.push(cereGeo);
  const cere = new THREE.Mesh(cereGeo, mats.eagleCere);
  cere.position.set(0, -0.012, 0.19);
  headGroup.add(cere);

  // Curved hooked obsidian raptor beak (extruded profile)
  const beakShape = new THREE.Shape();
  beakShape.moveTo(0, 0.055);
  beakShape.quadraticCurveTo(0.14, 0.05, 0.20, -0.04);
  beakShape.quadraticCurveTo(0.22, -0.095, 0.175, -0.14);
  beakShape.quadraticCurveTo(0.14, -0.05, 0.06, -0.035);
  beakShape.lineTo(0, -0.035);
  beakShape.closePath();
  const beakGeo = new THREE.ExtrudeGeometry(beakShape, {
    depth: 0.055,
    bevelEnabled: true,
    bevelThickness: 0.015,
    bevelSize: 0.012,
    bevelSegments: 2,
  });
  beakGeo.translate(0, 0, -0.0275);
  beakGeo.rotateY(-Math.PI / 2);
  geometries.push(beakGeo);
  const beak = new THREE.Mesh(beakGeo, mats.eagleBeak);
  beak.position.set(0, -0.012, 0.19);
  headGroup.add(beak);

  // Glossy amber glass eyes + fierce brow ridge + animated blinking upper/lower eyelids
  const upperLids: THREE.Mesh[] = [];
  const lowerLids: THREE.Mesh[] = [];
  const eyeGeo = new THREE.SphereGeometry(0.036, 18, 14);
  const pupilGeo = new THREE.SphereGeometry(0.018, 12, 10);
  const lidGeo = new THREE.SphereGeometry(0.041, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.55);
  const browGeo = new THREE.BoxGeometry(0.042, 0.024, 0.11);
  geometries.push(eyeGeo, pupilGeo, lidGeo, browGeo);

  const pupilMat = new THREE.MeshBasicMaterial({ color: 0x050505 });
  materials.push(pupilMat);

  ([-1, 1] as const).forEach((side) => {
    const eyePivot = new THREE.Group();
    eyePivot.position.set(side * 0.112, 0.035, 0.095);
    eyePivot.rotation.y = side * 0.34;
    headGroup.add(eyePivot);

    const iris = new THREE.Mesh(eyeGeo, mats.eagleEyeIris);
    eyePivot.add(iris);

    const pupil = new THREE.Mesh(pupilGeo, pupilMat);
    pupil.position.set(0, 0, 0.024);
    eyePivot.add(pupil);

    const upperLid = new THREE.Mesh(lidGeo, mats.eagleEyelid);
    upperLid.rotation.x = -0.85; // open pose by default
    eyePivot.add(upperLid);
    upperLids.push(upperLid);

    const lowerLid = new THREE.Mesh(lidGeo, mats.eagleEyelid);
    lowerLid.rotation.x = Math.PI + 0.95; // open pose by default
    eyePivot.add(lowerLid);
    lowerLids.push(lowerLid);

    // Raptor supraorbital brow ridge giving unmistakable living fierce gaze
    const brow = new THREE.Mesh(browGeo, mats.eagleDarkFeather);
    brow.position.set(side * 0.116, 0.068, 0.105);
    brow.rotation.set(0.18, side * 0.3, side * -0.18);
    headGroup.add(brow);
  });

  // 3. Articulated 3-Stage Wings (Left & Right) with individual sculpted overlapping flight feathers
  const covertGeo = new THREE.SphereGeometry(0.24, 18, 12);
  covertGeo.scale(1.65, 0.24, 0.92);
  const secFeatherGeo = makeFeatherBladeGeometry(0.76, 0.18, 0.045);
  const priFeatherGeo = makeFeatherBladeGeometry(1.08, 0.155, 0.075);
  geometries.push(covertGeo, secFeatherGeo, priFeatherGeo);

  const buildWing = (side: -1 | 1): EagleWingRig => {
    const shoulder = new THREE.Group();
    shoulder.position.set(side * 0.25, 0.64, 0.24);
    bodyGroup.add(shoulder);

    // Cambered inner wing covert shell
    const innerCovert = new THREE.Mesh(covertGeo, mats.eagleDarkFeather);
    innerCovert.position.set(side * 0.36, 0.02, -0.06);
    innerCovert.castShadow = true;
    shoulder.add(innerCovert);

    // 4 inner tertial feathers trailing behind shoulder
    for (let i = 0; i < 4; i++) {
      const f = new THREE.Mesh(secFeatherGeo, mats.eagleFlightFeather);
      f.position.set(side * (0.14 + i * 0.13), 0.0, -0.10);
      f.rotation.set(-Math.PI / 2 - 0.08, 0, side * -0.18 + i * side * 0.04);
      f.scale.setScalar(0.82 + i * 0.04);
      f.castShadow = true;
      shoulder.add(f);
    }

    const elbow = new THREE.Group();
    elbow.position.set(side * 0.66, 0.02, 0.04);
    shoulder.add(elbow);

    const midCovert = new THREE.Mesh(covertGeo, mats.eagleDarkFeather);
    midCovert.position.set(side * 0.38, 0.01, -0.05);
    midCovert.scale.set(1.02, 0.85, 0.88);
    midCovert.castShadow = true;
    elbow.add(midCovert);

    // 6 sculpted secondary flight feathers
    for (let i = 0; i < 6; i++) {
      const f = new THREE.Mesh(secFeatherGeo, mats.eagleFlightFeather);
      f.position.set(side * (0.08 + i * 0.125), 0.0, -0.12);
      f.rotation.set(-Math.PI / 2 - 0.06, 0, side * (0.05 + i * 0.03));
      f.scale.setScalar(0.95 + i * 0.03);
      f.castShadow = true;
      elbow.add(f);
    }

    const wrist = new THREE.Group();
    wrist.position.set(side * 0.72, 0.0, 0.02);
    elbow.add(wrist);

    // 7 splayed individual primary wingtip "finger" feathers
    const primaryFeathers: THREE.Mesh[] = [];
    for (let i = 0; i < 7; i++) {
      const spread = (i / 6) * 0.92;
      const f = new THREE.Mesh(priFeatherGeo, mats.eagleFlightFeather);
      f.position.set(side * (0.04 + i * 0.07), 0.015 * i, 0.06 - i * 0.045);
      f.rotation.set(
        -Math.PI / 2 + spread * 0.22,
        0,
        side * (-1.38 + spread * 1.18),
      );
      f.scale.set(0.92, 0.88 + Math.sin(spread * Math.PI) * 0.24, 1);
      f.castShadow = true;
      wrist.add(f);
      primaryFeathers.push(f);
    }

    return { shoulder, elbow, wrist, primaryFeathers };
  };

  const leftWing = buildWing(-1);
  const rightWing = buildWing(1);

  // 4. Fanned 11-feather sculpted raptor tail
  const tailGroup = new THREE.Group();
  tailGroup.position.set(0, 0.44, -0.46);
  bodyGroup.add(tailGroup);

  const tailBladeGeo = makeFeatherBladeGeometry(0.84, 0.17, 0.03);
  geometries.push(tailBladeGeo);
  for (let i = 0; i < 11; i++) {
    const t = i / 10 - 0.5;
    const f = new THREE.Mesh(tailBladeGeo, mats.eagleFlightFeather);
    f.rotation.set(-Math.PI / 2 + 0.16, 0, t * 1.05);
    f.scale.setScalar(1.0 - Math.abs(t) * 0.22);
    f.position.set(t * 0.16, Math.abs(t) * -0.02, -0.02);
    f.castShadow = true;
    tailGroup.add(f);
  }

  // 5. Feathered legs & gripping curved obsidian talons anchored cleanly at y = 0
  const legsGroup = new THREE.Group();
  root.add(legsGroup);

  const thighGeo = new THREE.CylinderGeometry(0.11, 0.062, 0.34, 14);
  const ankleGeo = new THREE.CylinderGeometry(0.032, 0.028, 0.18, 12);
  const clawGeo = new THREE.ConeGeometry(0.015, 0.10, 8);
  clawGeo.rotateX(Math.PI * 0.72);
  geometries.push(thighGeo, ankleGeo, clawGeo);

  ([-1, 1] as const).forEach((side) => {
    const leg = new THREE.Group();
    leg.position.set(side * 0.15, 0.28, 0.05);

    const thigh = new THREE.Mesh(thighGeo, mats.eagleDarkFeather);
    thigh.position.y = 0.08;
    leg.add(thigh);

    const ankle = new THREE.Mesh(ankleGeo, mats.eagleTalon);
    ankle.position.y = -0.14;
    leg.add(ankle);

    // 3 forward + 1 rear curved gripping talons flush at y = 0
    [-0.045, 0, 0.045].forEach((tx, idx) => {
      const toe = new THREE.Mesh(clawGeo, mats.eagleBeak);
      toe.position.set(tx, -0.25, 0.07 + (idx === 1 ? 0.025 : 0));
      toe.rotation.y = (idx - 1) * 0.34;
      leg.add(toe);
    });
    const rearToe = new THREE.Mesh(clawGeo, mats.eagleBeak);
    rearToe.position.set(0, -0.25, -0.06);
    rearToe.rotation.y = Math.PI;
    leg.add(rearToe);

    legsGroup.add(leg);
  });

  return {
    root,
    bodyGroup,
    headGroup,
    upperLids,
    lowerLids,
    leftWing,
    rightWing,
    tailGroup,
    legsGroup,
    geometries,
    materials,
  };
}
