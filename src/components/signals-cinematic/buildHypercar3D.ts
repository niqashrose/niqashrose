import * as THREE from 'three';
import type { LuxuryMaterialPack } from './pbrMaterialLibrary';

export interface HypercarWheelRig {
  spinGroup: THREE.Group;
}

export interface Hypercar3DRig {
  root: THREE.Group;
  bodyGroup: THREE.Group;
  wheels: HypercarWheelRig[];
  headlightBeamL: THREE.Mesh;
  headlightBeamR: THREE.Mesh;
  tailGlowMat: THREE.MeshStandardMaterial;
  headlightMat: THREE.MeshStandardMaterial;
  tunnelGroup: THREE.Group;
  speedStreaks: THREE.InstancedMesh;
  streakSeeds: Float32Array;
  geometries: THREE.BufferGeometry[];
  materials: THREE.Material[];
  textures: THREE.Texture[];
}

/** Procedural wet dark-asphalt & emerald/gold speed-lane highway texture for high-speed tunnel. */
function buildTunnelRoadTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 1024;
  const ctx = c.getContext('2d')!;

  ctx.fillStyle = '#070a0b';
  ctx.fillRect(0, 0, 512, 1024);

  // Subtle wet brushed asphalt streaks along Z direction
  for (let i = 0; i < 650; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 1024;
    const h = 40 + Math.random() * 160;
    const lum = 12 + Math.round(Math.random() * 18);
    ctx.fillStyle = `rgba(${lum}, ${lum + 3}, ${lum + 4}, 0.35)`;
    ctx.fillRect(x, y, 2, h);
  }

  // Outer sleek emerald racing curb lines
  ctx.fillStyle = 'rgba(16, 185, 129, 0.85)';
  ctx.fillRect(18, 0, 8, 1024);
  ctx.fillRect(486, 0, 8, 1024);

  // Subtle warm gold shoulder pin-stripes
  ctx.fillStyle = 'rgba(212, 175, 55, 0.55)';
  ctx.fillRect(36, 0, 3, 1024);
  ctx.fillRect(473, 0, 3, 1024);

  // Dashed center lane guide
  ctx.fillStyle = 'rgba(212, 175, 55, 0.65)';
  for (let y = 24; y < 1024; y += 160) {
    ctx.fillRect(253, y, 6, 78);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1, 14);
  tex.needsUpdate = true;
  return tex;
}

/** Creates a detailed forged multi-spoke luxury hypercar wheel with rubber tire, rotor & caliper. */
function makeWheel(
  radius: number,
  width: number,
  tireMat: THREE.Material,
  rimMat: THREE.Material,
  rotorMat: THREE.Material,
  caliperMat: THREE.Material,
  side: -1 | 1,
  geometries: THREE.BufferGeometry[],
): { pivot: THREE.Group; spinGroup: THREE.Group } {
  const pivot = new THREE.Group();
  const spinGroup = new THREE.Group();
  pivot.add(spinGroup);

  // Low-profile radial rubber tire (cylinder + torus sidewall lip)
  const tireGeo = new THREE.CylinderGeometry(radius, radius, width, 32);
  tireGeo.rotateZ(Math.PI / 2);
  geometries.push(tireGeo);
  const tire = new THREE.Mesh(tireGeo, tireMat);
  tire.castShadow = true;
  spinGroup.add(tire);

  const lipGeo = new THREE.TorusGeometry(radius * 0.77, radius * 0.14, 14, 32);
  lipGeo.rotateY(Math.PI / 2);
  geometries.push(lipGeo);
  const outerLip = new THREE.Mesh(lipGeo, tireMat);
  outerLip.position.x = side * width * 0.34;
  spinGroup.add(outerLip);

  // Forged brushed-gold rim barrel
  const barrelGeo = new THREE.TorusGeometry(radius * 0.68, radius * 0.05, 12, 32);
  barrelGeo.rotateY(Math.PI / 2);
  geometries.push(barrelGeo);
  const barrel = new THREE.Mesh(barrelGeo, rimMat);
  barrel.position.x = side * width * 0.42;
  spinGroup.add(barrel);

  // Center lock nut hub
  const hubGeo = new THREE.CylinderGeometry(radius * 0.16, radius * 0.19, width * 0.3, 18);
  hubGeo.rotateZ(Math.PI / 2);
  geometries.push(hubGeo);
  const hub = new THREE.Mesh(hubGeo, rimMat);
  hub.position.x = side * width * 0.36;
  spinGroup.add(hub);

  // 10 crisp forged Y-spokes
  const spokeGeo = new THREE.BoxGeometry(0.028, radius * 0.62, 0.036);
  geometries.push(spokeGeo);
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    const spoke = new THREE.Mesh(spokeGeo, rimMat);
    spoke.position.set(
      side * width * 0.41,
      Math.cos(a) * radius * 0.38,
      Math.sin(a) * radius * 0.38,
    );
    spoke.rotation.x = a;
    spinGroup.add(spoke);
  }

  // Slotted steel brake rotor (rotates with wheel)
  const rotorGeo = new THREE.CylinderGeometry(radius * 0.50, radius * 0.50, 0.035, 24);
  rotorGeo.rotateZ(Math.PI / 2);
  geometries.push(rotorGeo);
  const rotor = new THREE.Mesh(rotorGeo, rotorMat);
  rotor.position.x = side * width * 0.22;
  spinGroup.add(rotor);

  // Stationary emerald-gold brake caliper mounted on pivot (does not spin!)
  const caliperGeo = new THREE.BoxGeometry(0.09, radius * 0.34, radius * 0.22);
  geometries.push(caliperGeo);
  const caliper = new THREE.Mesh(caliperGeo, caliperMat);
  caliper.position.set(side * width * 0.23, radius * 0.12, -radius * 0.38);
  pivot.add(caliper);

  return { pivot, spinGroup };
}

/**
 * Builds the high-speed futuristic obsidian tunnel + sculpted luxury hypercar
 * facing **+Z** (nose forward along positive Z) for Scene 1 opening shot.
 */
export function buildHypercarAndTunnel(mats: LuxuryMaterialPack): Hypercar3DRig {
  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];
  const textures: THREE.Texture[] = [];

  // Dedicated high-gloss automotive clearcoat & lighting materials
  const carPaintMat = new THREE.MeshPhysicalMaterial({
    color: 0x091311, // Deep obsidian-emerald metallic clearcoat
    metalness: 0.88,
    roughness: 0.16,
    clearcoat: 1.0,
    clearcoatRoughness: 0.05,
    envMapIntensity: 1.85,
  });
  const carbonSplitMat = new THREE.MeshStandardMaterial({
    color: 0x111516,
    metalness: 0.42,
    roughness: 0.38,
  });
  const tireMat = new THREE.MeshStandardMaterial({
    color: 0x0d0f10,
    metalness: 0.05,
    roughness: 0.88,
  });
  const rotorMat = new THREE.MeshStandardMaterial({
    color: 0x7a8186,
    metalness: 0.86,
    roughness: 0.32,
  });
  const caliperMat = new THREE.MeshStandardMaterial({
    color: 0x10b981,
    emissive: 0x047857,
    emissiveIntensity: 0.4,
    metalness: 0.55,
    roughness: 0.3,
  });
  const headlightMat = new THREE.MeshStandardMaterial({
    color: 0xf0fdfa,
    emissive: 0xa7f3d0,
    emissiveIntensity: 5.5,
    roughness: 0.08,
  });
  const tailGlowMat = new THREE.MeshStandardMaterial({
    color: 0xfb7185,
    emissive: 0xe11d48,
    emissiveIntensity: 4.8,
    roughness: 0.1,
  });
  const glassCanopyMat = new THREE.MeshPhysicalMaterial({
    color: 0x04090a,
    metalness: 0.9,
    roughness: 0.04,
    clearcoat: 1.0,
    clearcoatRoughness: 0.02,
    envMapIntensity: 2.2,
  });
  const roadTex = buildTunnelRoadTexture();
  textures.push(roadTex);
  const roadMat = new THREE.MeshPhysicalMaterial({
    map: roadTex,
    color: 0x263130,
    metalness: 0.48,
    roughness: 0.14,
    clearcoat: 0.95,
    clearcoatRoughness: 0.08,
  });
  const beamMat = new THREE.MeshBasicMaterial({
    color: 0xcffafe,
    transparent: true,
    opacity: 0.13,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });

  materials.push(
    carPaintMat,
    carbonSplitMat,
    tireMat,
    rotorMat,
    caliperMat,
    headlightMat,
    tailGlowMat,
    glassCanopyMat,
    roadMat,
    beamMat,
  );

  // =========================================================================
  // 1. SCULPTED LUXURY HYPERCAR (facing +Z, wheels flush at y = 0)
  // =========================================================================
  const root = new THREE.Group();
  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);

  // Main low-slung side silhouette extruded along X with smooth automotive bevels
  const profile = new THREE.Shape();
  profile.moveTo(-2.22, 0.24); // rear diffuser bottom
  profile.lineTo(-2.28, 0.62); // tail edge
  profile.quadraticCurveTo(-2.15, 0.88, -1.52, 0.96); // rear deck haunch
  profile.quadraticCurveTo(-0.85, 1.02, -0.45, 1.18); // rear fastback slope
  profile.quadraticCurveTo(0.08, 1.24, 0.52, 1.10); // sleek roof arc
  profile.quadraticCurveTo(0.95, 0.90, 1.38, 0.72); // steep windshield
  profile.quadraticCurveTo(1.88, 0.58, 2.28, 0.38); // razor nose hood
  profile.lineTo(2.32, 0.22); // front splitter nose
  profile.lineTo(-2.22, 0.22);
  profile.closePath();

  const mainBodyGeo = new THREE.ExtrudeGeometry(profile, {
    depth: 1.56,
    bevelEnabled: true,
    bevelThickness: 0.19,
    bevelSize: 0.11,
    bevelSegments: 5,
    curveSegments: 24,
  });
  // Center extrusion on X and align front (+X in 2D shape) to +Z world forward
  mainBodyGeo.translate(0, 0, -0.78);
  mainBodyGeo.rotateY(-Math.PI / 2);
  geometries.push(mainBodyGeo);
  const mainBody = new THREE.Mesh(mainBodyGeo, carPaintMat);
  mainBody.castShadow = true;
  mainBody.receiveShadow = true;
  bodyGroup.add(mainBody);

  // Smoked teardrop cockpit glass canopy shell
  const canopyShape = new THREE.Shape();
  canopyShape.moveTo(-1.05, 0.94);
  canopyShape.quadraticCurveTo(-0.35, 1.23, 0.35, 1.20);
  canopyShape.quadraticCurveTo(0.86, 1.10, 1.22, 0.72);
  canopyShape.lineTo(-1.05, 0.88);
  canopyShape.closePath();
  const canopyGeo = new THREE.ExtrudeGeometry(canopyShape, {
    depth: 1.20,
    bevelEnabled: true,
    bevelThickness: 0.12,
    bevelSize: 0.06,
    bevelSegments: 4,
    curveSegments: 20,
  });
  canopyGeo.translate(0, 0, -0.60);
  canopyGeo.rotateY(-Math.PI / 2);
  geometries.push(canopyGeo);
  const canopy = new THREE.Mesh(canopyGeo, glassCanopyMat);
  canopy.position.y = 0.03;
  bodyGroup.add(canopy);

  // Wide-body sculpted fender flares (front & rear)
  const flareGeo = new THREE.CylinderGeometry(0.46, 0.46, 0.34, 24, 1, false, 0, Math.PI);
  flareGeo.rotateZ(Math.PI / 2);
  geometries.push(flareGeo);
  [
    [-0.90, 0.36, 1.38],
    [0.90, 0.36, 1.38],
    [-0.92, 0.39, -1.36],
    [0.92, 0.39, -1.36],
  ].forEach(([fx, fy, fz], i) => {
    const f = new THREE.Mesh(flareGeo, carPaintMat);
    f.position.set(fx, fy, fz);
    if (i >= 2) f.scale.set(1.08, 1.06, 1.06);
    bodyGroup.add(f);
  });

  // Carbon-fiber lower splitter, side skirts & rear diffuser
  const splitterGeo = new THREE.BoxGeometry(2.04, 0.06, 0.65);
  const skirtGeo = new THREE.BoxGeometry(0.18, 0.08, 2.25);
  const diffuserGeo = new THREE.BoxGeometry(1.94, 0.22, 0.50);
  geometries.push(splitterGeo, skirtGeo, diffuserGeo);

  const frontSplitter = new THREE.Mesh(splitterGeo, carbonSplitMat);
  frontSplitter.position.set(0, 0.16, 2.15);
  bodyGroup.add(frontSplitter);

  const skirtL = new THREE.Mesh(skirtGeo, carbonSplitMat);
  skirtL.position.set(-0.96, 0.18, 0.0);
  const skirtR = new THREE.Mesh(skirtGeo, carbonSplitMat);
  skirtR.position.set(0.96, 0.18, 0.0);
  bodyGroup.add(skirtL, skirtR);

  // Subtle emerald under-skirt fiber-optic glow strips
  const stripGeo = new THREE.BoxGeometry(0.03, 0.02, 2.05);
  geometries.push(stripGeo);
  const stripL = new THREE.Mesh(stripGeo, mats.emeraldEmissive);
  stripL.position.set(-1.01, 0.15, 0);
  const stripR = new THREE.Mesh(stripGeo, mats.emeraldEmissive);
  stripR.position.set(1.01, 0.15, 0);
  bodyGroup.add(stripL, stripR);

  const diffuser = new THREE.Mesh(diffuserGeo, carbonSplitMat);
  diffuser.position.set(0, 0.24, -2.14);
  bodyGroup.add(diffuser);

  // Quad brushed-gold titanium exhaust tips
  const exGeo = new THREE.CylinderGeometry(0.055, 0.065, 0.18, 16);
  exGeo.rotateX(Math.PI / 2);
  geometries.push(exGeo);
  [-0.32, -0.18, 0.18, 0.32].forEach((ex) => {
    const pipe = new THREE.Mesh(exGeo, mats.brushedGold);
    pipe.position.set(ex, 0.34, -2.32);
    bodyGroup.add(pipe);
  });

  // Active brushed-gold twin-pylon rear aero GT wing
  const pylonGeo = new THREE.BoxGeometry(0.05, 0.36, 0.32);
  const wingBladeGeo = new THREE.BoxGeometry(2.06, 0.045, 0.38);
  const endplateGeo = new THREE.BoxGeometry(0.035, 0.22, 0.44);
  geometries.push(pylonGeo, wingBladeGeo, endplateGeo);

  const pL = new THREE.Mesh(pylonGeo, carbonSplitMat);
  pL.position.set(-0.56, 0.98, -1.96);
  pL.rotation.x = -0.2;
  const pR = new THREE.Mesh(pylonGeo, carbonSplitMat);
  pR.position.set(0.56, 0.98, -1.96);
  pR.rotation.x = -0.2;
  const blade = new THREE.Mesh(wingBladeGeo, mats.brushedGold);
  blade.position.set(0, 1.15, -2.06);
  blade.rotation.x = 0.12;
  const epL = new THREE.Mesh(endplateGeo, carPaintMat);
  epL.position.set(-1.03, 1.12, -2.06);
  const epR = new THREE.Mesh(endplateGeo, carPaintMat);
  epR.position.set(1.03, 1.12, -2.06);
  bodyGroup.add(pL, pR, blade, epL, epR);

  // Brushed-gold aerodynamic nose emblem crest line
  const spineGeo = new THREE.BoxGeometry(0.04, 0.025, 1.05);
  geometries.push(spineGeo);
  const hoodSpine = new THREE.Mesh(spineGeo, mats.brushedGold);
  hoodSpine.position.set(0, 0.63, 1.56);
  hoodSpine.rotation.x = 0.29;
  bodyGroup.add(hoodSpine);

  // Razor-sharp matrix LED headlights (left/right) + volumetric light cones
  const hlGeo = new THREE.BoxGeometry(0.46, 0.055, 0.16);
  const beamGeo = new THREE.ConeGeometry(1.15, 7.6, 20, 1, true);
  beamGeo.rotateX(-Math.PI / 2);
  beamGeo.translate(0, 0, 3.8);
  geometries.push(hlGeo, beamGeo);

  const hlL = new THREE.Mesh(hlGeo, headlightMat);
  hlL.position.set(-0.62, 0.50, 2.24);
  hlL.rotation.set(0.18, 0.28, 0.14);
  const hlR = new THREE.Mesh(hlGeo, headlightMat);
  hlR.position.set(0.62, 0.50, 2.24);
  hlR.rotation.set(0.18, -0.28, -0.14);
  bodyGroup.add(hlL, hlR);

  const headlightBeamL = new THREE.Mesh(beamGeo, beamMat);
  headlightBeamL.position.set(-0.62, 0.46, 2.26);
  headlightBeamL.rotation.set(0.07, -0.04, 0);
  const headlightBeamR = new THREE.Mesh(beamGeo, beamMat);
  headlightBeamR.position.set(0.62, 0.46, 2.26);
  headlightBeamR.rotation.set(0.07, 0.04, 0);
  bodyGroup.add(headlightBeamL, headlightBeamR);

  // Full-width sculpted crimson LED rear taillight blade
  const tailGeo = new THREE.BoxGeometry(1.76, 0.052, 0.08);
  geometries.push(tailGeo);
  const tailBar = new THREE.Mesh(tailGeo, tailGlowMat);
  tailBar.position.set(0, 0.72, -2.31);
  bodyGroup.add(tailBar);

  // 4 forged wheels anchored cleanly so bottoms touch y = 0
  const wheelSpecs: Array<[number, number, number, -1 | 1, number, number]> = [
    [-0.95, 0.35, 1.38, -1, 0.35, 0.28],
    [0.95, 0.35, 1.38, 1, 0.35, 0.28],
    [-0.98, 0.37, -1.36, -1, 0.37, 0.32],
    [0.98, 0.37, -1.36, 1, 0.37, 0.32],
  ];
  const wheels: HypercarWheelRig[] = [];
  wheelSpecs.forEach(([wx, wy, wz, side, rad, wid]) => {
    const w = makeWheel(rad, wid, tireMat, mats.brushedGold, rotorMat, caliperMat, side, geometries);
    w.pivot.position.set(wx, wy, wz);
    root.add(w.pivot);
    wheels.push({ spinGroup: w.spinGroup });
  });

  // Ground contact shadow beneath chassis
  const shadowGeo = new THREE.PlaneGeometry(2.8, 5.2);
  shadowGeo.rotateX(-Math.PI / 2);
  geometries.push(shadowGeo);
  const shadowMat = new THREE.MeshBasicMaterial({
    color: 0x000000,
    transparent: true,
    opacity: 0.72,
    depthWrite: false,
  });
  materials.push(shadowMat);
  const contactShadow = new THREE.Mesh(shadowGeo, shadowMat);
  contactShadow.position.y = 0.025;
  root.add(contactShadow);

  // Real dynamic light pools illuminating wet asphalt ahead & behind the hypercar
  const frontRoadLight = new THREE.PointLight(0xccfbf1, 28, 22, 1.8);
  frontRoadLight.position.set(0, 0.75, 4.4);
  root.add(frontRoadLight);

  const rearBrakeLight = new THREE.PointLight(0xf43f5e, 18, 12, 1.8);
  rearBrakeLight.position.set(0, 0.65, -3.4);
  root.add(rearBrakeLight);

  // =========================================================================
  // 2. FUTURISTIC HIGH-TECH DARK ARCHITECTURAL TUNNEL
  // =========================================================================
  const tunnelGroup = new THREE.Group();

  // Long wet-reflection dark asphalt road
  const roadGeo = new THREE.PlaneGeometry(12.5, 160);
  roadGeo.rotateX(-Math.PI / 2);
  geometries.push(roadGeo);
  const road = new THREE.Mesh(roadGeo, roadMat);
  road.receiveShadow = true;
  road.position.z = 10;
  tunnelGroup.add(road);

  // Architectural side curbs & overhead emerald/gold rib arches spanning the tunnel
  const archCount = 16;
  const archLegGeo = new THREE.BoxGeometry(0.55, 6.2, 0.72);
  const archTopGeo = new THREE.BoxGeometry(13.6, 0.52, 0.72);
  const archGlowGeo = new THREE.BoxGeometry(11.6, 0.075, 0.14);
  const legGlowGeo = new THREE.BoxGeometry(0.08, 5.0, 0.12);
  geometries.push(archLegGeo, archTopGeo, archGlowGeo, legGlowGeo);

  for (let i = 0; i < archCount; i++) {
    const z = -62 + i * 9.5;
    const isGold = i % 3 === 0;
    const gMat = isGold ? mats.goldEmissive : mats.emeraldEmissive;

    const legL = new THREE.Mesh(archLegGeo, mats.obsidianArch);
    legL.position.set(-6.5, 3.1, z);
    const legR = new THREE.Mesh(archLegGeo, mats.obsidianArch);
    legR.position.set(6.5, 3.1, z);
    const topBar = new THREE.Mesh(archTopGeo, mats.obsidianArch);
    topBar.position.set(0, 6.2, z);

    const glowTop = new THREE.Mesh(archGlowGeo, gMat);
    glowTop.position.set(0, 5.9, z);
    const glowL = new THREE.Mesh(legGlowGeo, gMat);
    glowL.position.set(-6.18, 2.9, z);
    const glowR = new THREE.Mesh(legGlowGeo, gMat);
    glowR.position.set(6.18, 2.9, z);

    tunnelGroup.add(legL, legR, topBar, glowTop, glowL, glowR);
  }

  // Dark arched ceiling enclosure so tunnel reads as a sleek enclosed futuristic bore
  const shellGeo = new THREE.PlaneGeometry(14.5, 160);
  shellGeo.rotateX(Math.PI / 2);
  geometries.push(shellGeo);
  const ceilingMat = new THREE.MeshStandardMaterial({ color: 0x050908, roughness: 0.75, metalness: 0.25 });
  materials.push(ceilingMat);
  const ceiling = new THREE.Mesh(shellGeo, ceilingMat);
  ceiling.position.set(0, 6.5, 10);
  tunnelGroup.add(ceiling);

  // Twin continuous overhead racing light rails & dark reflective tunnel walls
  const railTubeGeo = new THREE.BoxGeometry(0.11, 0.08, 155);
  const sideWallGeo = new THREE.PlaneGeometry(160, 6.6);
  const curbRailGeo = new THREE.BoxGeometry(0.12, 0.12, 155);
  geometries.push(railTubeGeo, sideWallGeo, curbRailGeo);

  const railL = new THREE.Mesh(railTubeGeo, mats.emeraldEmissive);
  railL.position.set(-2.9, 6.18, 10);
  const railR = new THREE.Mesh(railTubeGeo, mats.emeraldEmissive);
  railR.position.set(2.9, 6.18, 10);
  const curbL = new THREE.Mesh(curbRailGeo, mats.goldEmissive);
  curbL.position.set(-6.05, 0.28, 10);
  const curbR = new THREE.Mesh(curbRailGeo, mats.goldEmissive);
  curbR.position.set(6.05, 0.28, 10);

  const wallMat = new THREE.MeshStandardMaterial({
    color: 0x060b0a,
    metalness: 0.42,
    roughness: 0.34,
  });
  materials.push(wallMat);
  const wallL = new THREE.Mesh(sideWallGeo, wallMat);
  wallL.rotation.y = Math.PI / 2;
  wallL.position.set(-6.8, 3.25, 10);
  const wallR = new THREE.Mesh(sideWallGeo, wallMat);
  wallR.rotation.y = -Math.PI / 2;
  wallR.position.set(6.8, 3.25, 10);
  tunnelGroup.add(railL, railR, curbL, curbR, wallL, wallR);

  // InstancedMesh high-speed light streaks blasting past the camera
  const streakCount = 128;
  const streakGeo = new THREE.BoxGeometry(0.032, 0.032, 4.4);
  geometries.push(streakGeo);
  const streakMat = new THREE.MeshBasicMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0.72,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  materials.push(streakMat);
  const speedStreaks = new THREE.InstancedMesh(streakGeo, streakMat, streakCount);
  speedStreaks.frustumCulled = false;

  const streakSeeds = new Float32Array(streakCount * 4);
  const cEmerald = new THREE.Color(0x34d399);
  const cGold = new THREE.Color(0xf5d77f);
  const cIce = new THREE.Color(0xd1fae5);
  for (let i = 0; i < streakCount; i++) {
    const side = i % 2 === 0 ? -1 : 1;
    const x = side * (1.8 + Math.random() * 4.2);
    const y = 0.35 + Math.random() * 5.0;
    const z0 = -70 + Math.random() * 145;
    const sp = 0.7 + Math.random() * 0.9;
    streakSeeds[i * 4] = x;
    streakSeeds[i * 4 + 1] = y;
    streakSeeds[i * 4 + 2] = z0;
    streakSeeds[i * 4 + 3] = sp;
    speedStreaks.setColorAt(i, i % 4 === 0 ? cGold : i % 3 === 0 ? cIce : cEmerald);
  }
  if (speedStreaks.instanceColor) speedStreaks.instanceColor.needsUpdate = true;
  speedStreaks.computeBoundingSphere();
  tunnelGroup.add(speedStreaks);

  return {
    root,
    bodyGroup,
    wheels,
    headlightBeamL,
    headlightBeamR,
    tailGlowMat,
    headlightMat,
    tunnelGroup,
    speedStreaks,
    streakSeeds,
    geometries,
    materials,
    textures,
  };
}
