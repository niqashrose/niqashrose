import * as THREE from 'three';
import type { LuxuryMaterialPack } from './pbrMaterialLibrary';
import type { LiveScreenCanvasSet } from './liveHoloScreenPainter';

export interface CommandStageRig {
  group: THREE.Group;
  holoGroup: THREE.Group;
  haloTop: THREE.Mesh;
  haloMid: THREE.Mesh;
  dustMesh: THREE.InstancedMesh;
  dustSeeds: Float32Array;
  perchPosition: THREE.Vector3;
  perchTopY: number;
  geometries: THREE.BufferGeometry[];
  materials: THREE.Material[];
}

export const PERCH_POS_X = -2.75;
export const PERCH_POS_Z = 1.65;
export const PERCH_TOP_Y = 1.62;

/** Builds a curved optical-glass monitor panel wrapping smoothly around the command dais. */
function makeCurvedHoloMesh(
  radius: number,
  height: number,
  arcRad: number,
  texture: THREE.CanvasTexture,
  geometries: THREE.BufferGeometry[],
  materials: THREE.Material[],
): THREE.Mesh {
  const geo = new THREE.CylinderGeometry(
    radius,
    radius,
    height,
    36,
    1,
    true,
    Math.PI - arcRad * 0.5,
    arcRad,
  );
  // Flip UV horizontally on inner concave surface so text reads correctly left-to-right
  const uv = geo.attributes.uv as THREE.BufferAttribute;
  for (let i = 0; i < uv.count; i++) {
    uv.setX(i, 1 - uv.getX(i));
  }
  geo.computeVertexNormals();
  geometries.push(geo);

  const mat = new THREE.MeshBasicMaterial({
    map: texture,
    transparent: true,
    opacity: 0.94,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  materials.push(mat);

  const mesh = new THREE.Mesh(geo, mat);
  mesh.renderOrder = 4;
  return mesh;
}

/**
 * Architectural black-obsidian & brushed-gold AI Command Rotunda with reflective
 * monolithic floor, raised circular dais, curved live holographic glass monitors,
 * beveled monolith arches, machined brass perch plinth, and floating dust motes.
 */
export function buildLuxuryCommandStage(
  mats: LuxuryMaterialPack,
  screens: LiveScreenCanvasSet,
): CommandStageRig {
  const group = new THREE.Group();
  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];

  // 1. Reflective monolithic dark obsidian floor
  const floorGeo = new THREE.CircleGeometry(32, 72);
  floorGeo.rotateX(-Math.PI / 2);
  geometries.push(floorGeo);
  const floor = new THREE.Mesh(floorGeo, mats.obsidianFloor);
  floor.receiveShadow = true;
  group.add(floor);

  // 2. Stepped circular central dais (brushed-gold bevel collar + emerald optic seam)
  const daisOuterGeo = new THREE.CylinderGeometry(3.45, 3.65, 0.22, 64);
  geometries.push(daisOuterGeo);
  const daisOuter = new THREE.Mesh(daisOuterGeo, mats.obsidianArch);
  daisOuter.position.y = 0.11;
  daisOuter.receiveShadow = true;
  daisOuter.castShadow = true;
  group.add(daisOuter);

  const daisRingGeo = new THREE.TorusGeometry(3.48, 0.025, 16, 96);
  daisRingGeo.rotateX(Math.PI / 2);
  geometries.push(daisRingGeo);
  const daisRing = new THREE.Mesh(daisRingGeo, mats.brushedGold);
  daisRing.position.y = 0.22;
  group.add(daisRing);

  const daisGlowGeo = new THREE.TorusGeometry(3.56, 0.015, 12, 96);
  daisGlowGeo.rotateX(Math.PI / 2);
  geometries.push(daisGlowGeo);
  const daisGlow = new THREE.Mesh(daisGlowGeo, mats.emeraldEmissive);
  daisGlow.position.y = 0.12;
  group.add(daisGlow);

  // 3. Towering curved obsidian architectural monolith ribs rimmed with brushed gold
  const archCount = 5;
  const archRadius = 6.2;
  const pillarGeo = new THREE.BoxGeometry(0.46, 7.2, 0.85);
  const trimGeo = new THREE.BoxGeometry(0.06, 7.0, 0.92);
  geometries.push(pillarGeo, trimGeo);

  for (let i = 0; i < archCount; i++) {
    const angle = Math.PI * 0.72 + (i / (archCount - 1)) * Math.PI * 1.56;
    const rib = new THREE.Group();
    rib.position.set(Math.sin(angle) * archRadius, 0, Math.cos(angle) * archRadius - 1.2);
    rib.rotation.y = angle;

    const pillar = new THREE.Mesh(pillarGeo, mats.obsidianArch);
    pillar.position.y = 3.6;
    pillar.castShadow = true;
    pillar.receiveShadow = true;
    rib.add(pillar);

    const goldEdge = new THREE.Mesh(trimGeo, mats.brushedGold);
    goldEdge.position.set(0, 3.6, 0.04);
    rib.add(goldEdge);

    // Subtle vertical emerald architectural light slit on inner monolith faces
    if (i === 1 || i === 2 || i === 3) {
      const slitGeo = new THREE.BoxGeometry(0.035, 5.2, 0.04);
      geometries.push(slitGeo);
      const slit = new THREE.Mesh(slitGeo, mats.emeraldEmissive);
      slit.position.set(0, 3.4, -0.45);
      rib.add(slit);
    }
    group.add(rib);
  }

  // 4. Overhead suspended dual machined-brass & emerald optical halo rings
  const haloTopGeo = new THREE.TorusGeometry(4.2, 0.06, 20, 96);
  haloTopGeo.rotateX(Math.PI / 2);
  geometries.push(haloTopGeo);
  const haloTop = new THREE.Mesh(haloTopGeo, mats.brushedGold);
  haloTop.position.set(0, 5.3, -1.0);
  group.add(haloTop);

  const haloMidGeo = new THREE.TorusGeometry(3.55, 0.024, 14, 96);
  haloMidGeo.rotateX(Math.PI / 2);
  geometries.push(haloMidGeo);
  const haloMid = new THREE.Mesh(haloMidGeo, mats.emeraldEmissive);
  haloMid.position.set(0, 4.95, -1.0);
  group.add(haloMid);

  // 5. Three Curved Floating Optical-Glass Holographic Displays (Live Data!)
  const holoGroup = new THREE.Group();
  holoGroup.position.set(0, 2.35, -0.45);

  const centerScreen = makeCurvedHoloMesh(3.45, 1.85, 0.88, screens.centerHoloTex, geometries, materials);
  centerScreen.position.y = 0.25;
  holoGroup.add(centerScreen);

  const leftScreen = makeCurvedHoloMesh(3.35, 1.55, 0.72, screens.leftHoloTex, geometries, materials);
  leftScreen.rotation.y = 0.94;
  leftScreen.position.y = 0.08;
  holoGroup.add(leftScreen);

  const rightScreen = makeCurvedHoloMesh(3.35, 1.55, 0.72, screens.rightHoloTex, geometries, materials);
  rightScreen.rotation.y = -0.94;
  rightScreen.position.y = 0.08;
  holoGroup.add(rightScreen);

  // Subtle curved outer optical glass shell enclosing the dais back
  const glassBackGeo = new THREE.CylinderGeometry(3.85, 3.85, 3.3, 48, 1, true, Math.PI * 0.58, Math.PI * 0.84);
  geometries.push(glassBackGeo);
  const glassBack = new THREE.Mesh(glassBackGeo, mats.hologramGlass);
  glassBack.position.y = -0.35;
  glassBack.renderOrder = 3;
  holoGroup.add(glassBack);

  group.add(holoGroup);

  // 6. Machined brushed-gold & obsidian Eagle Perch Monolith (grounded flush at y = 0)
  const perch = new THREE.Group();
  perch.position.set(PERCH_POS_X, 0, PERCH_POS_Z);

  const basePlinthGeo = new THREE.BoxGeometry(1.42, 0.14, 1.42);
  geometries.push(basePlinthGeo);
  const basePlinth = new THREE.Mesh(basePlinthGeo, mats.brushedGold);
  basePlinth.position.y = 0.07;
  basePlinth.castShadow = true;
  basePlinth.receiveShadow = true;
  perch.add(basePlinth);

  const coreColGeo = new THREE.BoxGeometry(1.18, 1.32, 1.18);
  geometries.push(coreColGeo);
  const coreCol = new THREE.Mesh(coreColGeo, mats.obsidianArch);
  coreCol.position.y = 0.8;
  coreCol.castShadow = true;
  coreCol.receiveShadow = true;
  perch.add(coreCol);

  // Corner brushed-gold chamfered architectural trim pillars
  const cornerTrimGeo = new THREE.BoxGeometry(0.11, 1.38, 0.11);
  geometries.push(cornerTrimGeo);
  [
    [-0.58, -0.58],
    [0.58, -0.58],
    [-0.58, 0.58],
    [0.58, 0.58],
  ].forEach(([cx, cz]) => {
    const t = new THREE.Mesh(cornerTrimGeo, mats.brushedGold);
    t.position.set(cx, 0.82, cz);
    perch.add(t);
  });

  // Top flat machined brushed-gold perch cap ending cleanly at y = PERCH_TOP_Y
  const capGeo = new THREE.BoxGeometry(1.28, 0.16, 1.28);
  geometries.push(capGeo);
  const cap = new THREE.Mesh(capGeo, mats.brushedGold);
  cap.position.y = PERCH_TOP_Y - 0.08;
  cap.receiveShadow = true;
  cap.castShadow = true;
  perch.add(cap);

  // Thin glowing emerald hairline inlaid under the cap lip
  const capGlowGeo = new THREE.BoxGeometry(1.24, 0.025, 1.24);
  geometries.push(capGlowGeo);
  const capGlow = new THREE.Mesh(capGlowGeo, mats.emeraldEmissive);
  capGlow.position.y = PERCH_TOP_Y - 0.175;
  perch.add(capGlow);

  group.add(perch);

  // 7. Subtle soft volumetric emerald spotlight cone from upper-right
  const coneGeo = new THREE.ConeGeometry(4.4, 9.2, 32, 1, true);
  geometries.push(coneGeo);
  const coneMat = new THREE.MeshBasicMaterial({
    color: 0x10b981,
    transparent: true,
    opacity: 0.055,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
  });
  materials.push(coneMat);
  const beamRight = new THREE.Mesh(coneGeo, coneMat);
  beamRight.position.set(4.5, 4.4, -1.6);
  beamRight.rotation.z = 0.42;
  beamRight.renderOrder = 2;
  group.add(beamRight);

  // 8. InstancedMesh atmospheric emerald & gold dust motes drifting across the hall
  const dustCount = 120;
  const dustGeo = new THREE.SphereGeometry(0.026, 6, 6);
  geometries.push(dustGeo);
  const dustMat = new THREE.MeshBasicMaterial({
    color: 0xa7f3d0,
    transparent: true,
    opacity: 0.55,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  materials.push(dustMat);
  const dustMesh = new THREE.InstancedMesh(dustGeo, dustMat, dustCount);
  dustMesh.frustumCulled = false;

  const dustSeeds = new Float32Array(dustCount * 4);
  const colGold = new THREE.Color(0xf5d77f);
  const colEmerald = new THREE.Color(0x34d399);
  for (let i = 0; i < dustCount; i++) {
    const r = 1.6 + Math.random() * 8.2;
    const a = Math.random() * Math.PI * 2;
    const y = 0.4 + Math.random() * 5.2;
    const speed = 0.25 + Math.random() * 0.55;
    dustSeeds[i * 4] = r;
    dustSeeds[i * 4 + 1] = a;
    dustSeeds[i * 4 + 2] = y;
    dustSeeds[i * 4 + 3] = speed;
    dustMesh.setColorAt(i, i % 3 === 0 ? colGold : colEmerald);
  }
  if (dustMesh.instanceColor) dustMesh.instanceColor.needsUpdate = true;
  group.add(dustMesh);

  return {
    group,
    holoGroup,
    haloTop,
    haloMid,
    dustMesh,
    dustSeeds,
    perchPosition: new THREE.Vector3(PERCH_POS_X, PERCH_TOP_Y, PERCH_POS_Z),
    perchTopY: PERCH_TOP_Y,
    geometries,
    materials,
  };
}
