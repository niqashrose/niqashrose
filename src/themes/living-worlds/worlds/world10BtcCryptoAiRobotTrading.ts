import * as THREE from 'three';
import type {
  BuiltLivingWorld,
  LivingWorldBuildOptions,
  LivingWorldCameraPose,
  LivingWorldFrameState,
} from '../types';
import {
  createAiServerRackTexture,
  createBitcoinCoinFaceTexture,
  createCircularCryptoTickerTexture,
  createContactShadowTexture,
  createLiveBtcCommandWallTexture,
  createLiveMultiCryptoBoardTexture,
  createLiveOrderBookWallTexture,
  createSanctumFloorTexture,
} from '../btcCryptoAiRobotTextures';

const DESKTOP_CAMERA_TRACK: readonly LivingWorldCameraPose[] = [
  { t: 0.0, pos: [0.0, 7.6, 22.8], lookAt: [0.0, 5.1, -3.5], fov: 44 },
  { t: 0.25, pos: [-14.2, 5.2, 13.8], lookAt: [0.0, 4.4, -2.5], fov: 43 },
  { t: 0.5, pos: [0.0, 12.6, 17.5], lookAt: [0.0, 4.8, -4.5], fov: 46 },
  { t: 0.75, pos: [14.4, 5.5, 12.6], lookAt: [0.0, 4.9, -3.0], fov: 43 },
  { t: 1.0, pos: [0.0, 9.4, 25.5], lookAt: [0.0, 6.2, -5.0], fov: 47 },
];

const MOBILE_CAMERA_TRACK: readonly LivingWorldCameraPose[] = [
  { t: 0.0, pos: [0.0, 8.2, 26.5], lookAt: [0.0, 5.0, -3.0], fov: 50 },
  { t: 0.25, pos: [-14.5, 6.0, 17.5], lookAt: [0.0, 4.6, -2.5], fov: 50 },
  { t: 0.5, pos: [0.0, 13.4, 21.5], lookAt: [0.0, 4.8, -4.0], fov: 52 },
  { t: 0.75, pos: [14.5, 6.2, 16.5], lookAt: [0.0, 4.8, -3.0], fov: 50 },
  { t: 1.0, pos: [0.0, 10.2, 28.5], lookAt: [0.0, 6.0, -4.5], fov: 52 },
];

interface ArticulatedRobotRig {
  group: THREE.Group;
  torso: THREE.Group;
  head: THREE.Group;
  visorBeam: THREE.Mesh;
  leftShoulder: THREE.Group;
  rightShoulder: THREE.Group;
  leftForearm: THREE.Group;
  rightForearm: THREE.Group;
  chestCore: THREE.Mesh;
  phase: number;
  isCommander: boolean;
}

interface DataPacketMeta {
  curve: THREE.CatmullRomCurve3;
  speed: number;
  offset: number;
  direction: 1 | -1;
}

interface CandleMeshSlot {
  body: THREE.Mesh;
  wick: THREE.Mesh;
}

const _dummyObj = new THREE.Object3D();
const _tmpPos = new THREE.Vector3();
const _tmpTan = new THREE.Vector3();
const _upAxis = new THREE.Vector3(0, 1, 0);

/**
 * Builds a composite 14-part articulated humanoid AI Trading Robot (bottom-center grounded at y=0).
 */
function buildAiTradingRobot(
  mats: {
    armor: THREE.MeshPhysicalMaterial;
    joint: THREE.MeshStandardMaterial;
    goldTrim: THREE.MeshPhysicalMaterial;
    visor: THREE.MeshPhysicalMaterial;
    cyanGlow: THREE.MeshStandardMaterial;
    goldGlow: THREE.MeshStandardMaterial;
  },
  isCommander: boolean,
  phase: number,
  geos: THREE.BufferGeometry[],
): ArticulatedRobotRig {
  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geos.push(g);
    return g;
  };

  const scale = isCommander ? 1.24 : 1.0;
  const group = new THREE.Group();
  group.scale.setScalar(scale);

  // 1. Grounded armored feet & lower hydraulic legs
  const footGeo = trackGeo(new THREE.BoxGeometry(0.28, 0.1, 0.44));
  const shinGeo = trackGeo(new THREE.CylinderGeometry(0.095, 0.12, 0.62, 12));
  const kneeGeo = trackGeo(new THREE.SphereGeometry(0.11, 12, 10));
  const thighGeo = trackGeo(new THREE.CylinderGeometry(0.125, 0.1, 0.54, 12));

  for (const side of [-1, 1]) {
    const lx = side * 0.21;
    const foot = new THREE.Mesh(footGeo, mats.joint);
    foot.position.set(lx, 0.05, 0.05);
    foot.castShadow = true;
    group.add(foot);

    const shin = new THREE.Mesh(shinGeo, mats.armor);
    shin.position.set(lx, 0.41, 0);
    shin.castShadow = true;
    group.add(shin);

    const knee = new THREE.Mesh(kneeGeo, mats.goldTrim);
    knee.position.set(lx, 0.74, 0.03);
    group.add(knee);

    const thigh = new THREE.Mesh(thighGeo, mats.armor);
    thigh.position.set(lx, 1.03, 0);
    thigh.castShadow = true;
    group.add(thigh);
  }

  // 2. Pelvis & hydraulic waist core
  const pelvis = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.62, 0.2, 0.34)), mats.joint);
  pelvis.position.set(0, 1.32, 0);
  group.add(pelvis);

  // 3. Articulated upper torso group
  const torso = new THREE.Group();
  torso.position.set(0, 1.44, 0);
  group.add(torso);

  const abdomen = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.22, 0.19, 0.28, 12)), mats.joint);
  abdomen.position.set(0, 0.14, 0);
  torso.add(abdomen);

  // Sculpted upper chest shell + gold clavicle trim
  const chest = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.76, 0.48, 0.38)), mats.armor);
  chest.position.set(0, 0.48, 0);
  chest.castShadow = true;
  torso.add(chest);

  const collarTrim = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.24, 0.035, 10, 24)), mats.goldTrim);
  collarTrim.rotation.x = Math.PI / 2;
  collarTrim.position.set(0, 0.72, 0.02);
  torso.add(collarTrim);

  // Illuminated neural chest core
  const chestCore = new THREE.Mesh(
    trackGeo(new THREE.OctahedronGeometry(0.11, 0)),
    isCommander ? mats.goldGlow : mats.cyanGlow,
  );
  chestCore.position.set(0, 0.5, 0.2);
  torso.add(chestCore);

  // Commander dorsal stabilizer fins
  if (isCommander) {
    const finGeo = trackGeo(new THREE.BoxGeometry(0.06, 0.62, 0.24));
    for (const side of [-1, 1]) {
      const fin = new THREE.Mesh(finGeo, mats.goldTrim);
      fin.position.set(side * 0.24, 0.56, -0.26);
      fin.rotation.z = side * -0.18;
      fin.rotation.x = -0.14;
      torso.add(fin);
    }
  }

  // 4. Articulated Neck & Sculpted Humanoid Head + Optical Visor
  const head = new THREE.Group();
  head.position.set(0, 0.78, 0.02);
  torso.add(head);

  const neck = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.085, 0.1, 0.14, 12)), mats.joint);
  neck.position.set(0, 0.05, 0);
  head.add(neck);

  const cranium = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.32, 0.34, 0.34)), mats.armor);
  cranium.position.set(0, 0.26, 0);
  cranium.castShadow = true;
  head.add(cranium);

  const crest = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.08, 0.12, 0.36)), mats.goldTrim);
  crest.position.set(0, 0.44, -0.02);
  head.add(crest);

  const visor = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.3, 0.13, 0.08)), mats.visor);
  visor.position.set(0, 0.27, 0.155);
  head.add(visor);

  const visorBeam = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.11, 0.032, 0.02)),
    isCommander ? mats.goldGlow : mats.cyanGlow,
  );
  visorBeam.position.set(0, 0.27, 0.198);
  head.add(visorBeam);

  // 5. Left & Right Articulated Arms (Shoulder -> Upper Arm -> Elbow -> Forearm -> Hand)
  const pauldronGeo = trackGeo(new THREE.BoxGeometry(0.24, 0.22, 0.34));
  const upperArmGeo = trackGeo(new THREE.CylinderGeometry(0.08, 0.07, 0.42, 10));
  const elbowGeo = trackGeo(new THREE.SphereGeometry(0.082, 10, 10));
  const forearmGeo = trackGeo(new THREE.CylinderGeometry(0.072, 0.06, 0.38, 10));
  const handGeo = trackGeo(new THREE.BoxGeometry(0.1, 0.06, 0.16));

  const makeArm = (side: -1 | 1) => {
    const shoulder = new THREE.Group();
    shoulder.position.set(side * 0.48, 0.62, 0);
    torso.add(shoulder);

    const pauldron = new THREE.Mesh(pauldronGeo, isCommander ? mats.goldTrim : mats.armor);
    pauldron.position.set(side * 0.03, 0.04, 0);
    pauldron.castShadow = true;
    shoulder.add(pauldron);

    const upperArm = new THREE.Mesh(upperArmGeo, mats.joint);
    upperArm.position.set(0, -0.22, 0);
    shoulder.add(upperArm);

    const forearm = new THREE.Group();
    forearm.position.set(0, -0.44, 0);
    shoulder.add(forearm);

    const elbow = new THREE.Mesh(elbowGeo, mats.goldTrim);
    forearm.add(elbow);

    const lowerMesh = new THREE.Mesh(forearmGeo, mats.armor);
    lowerMesh.position.set(0, -0.2, 0);
    forearm.add(lowerMesh);

    const hand = new THREE.Mesh(handGeo, mats.joint);
    hand.position.set(0, -0.42, 0.05);
    forearm.add(hand);

    // Wrist holographic emitter band
    const wristBand = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(0.068, 0.016, 8, 16)),
      isCommander ? mats.goldGlow : mats.cyanGlow,
    );
    wristBand.rotation.x = Math.PI / 2;
    wristBand.position.set(0, -0.35, 0);
    forearm.add(wristBand);

    return { shoulder, forearm };
  };

  const leftArm = makeArm(-1);
  const rightArm = makeArm(1);

  // Initial working stance (arms raised forward over holographic trading decks)
  leftArm.shoulder.rotation.x = isCommander ? -0.58 : -0.78;
  rightArm.shoulder.rotation.x = isCommander ? -0.46 : -0.82;
  leftArm.forearm.rotation.x = isCommander ? -0.85 : -0.92;
  rightArm.forearm.rotation.x = isCommander ? -0.75 : -0.88;

  return {
    group,
    torso,
    head,
    visorBeam,
    leftShoulder: leftArm.shoulder,
    rightShoulder: rightArm.shoulder,
    leftForearm: leftArm.forearm,
    rightForearm: rightArm.forearm,
    chestCore,
    phase,
    isCommander,
  };
}

/**
 * Builds sculpted 3D beveled Bitcoin (₿) double-bars and arches mounted on the gold coin face.
 */
function buildSculptedBitcoinRelief(
  goldMat: THREE.MeshPhysicalMaterial,
  geos: THREE.BufferGeometry[],
): THREE.Group {
  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geos.push(g);
    return g;
  };
  const g = new THREE.Group();

  // Vertical double-stroke bars
  const barGeo = trackGeo(new THREE.BoxGeometry(0.14, 2.38, 0.12));
  const barL = new THREE.Mesh(barGeo, goldMat);
  barL.position.set(-0.24, 0, 0);
  const barR = new THREE.Mesh(barGeo, goldMat);
  barR.position.set(0.18, 0, 0);
  g.add(barL, barR);

  // Spine bar
  const spine = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.24, 1.78, 0.13)), goldMat);
  spine.position.set(-0.46, 0, 0);
  g.add(spine);

  // Upper & lower curved bowls of the ₿ emblem
  const upperBowl = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(0.42, 0.115, 12, 26, Math.PI * 1.15)),
    goldMat,
  );
  upperBowl.rotation.z = -Math.PI * 0.57;
  upperBowl.position.set(0.05, 0.42, 0);
  g.add(upperBowl);

  const lowerBowl = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(0.48, 0.12, 12, 26, Math.PI * 1.15)),
    goldMat,
  );
  lowerBowl.rotation.z = -Math.PI * 0.57;
  lowerBowl.position.set(0.12, -0.42, 0);
  g.add(lowerBowl);

  return g;
}

export function buildWorld10BtcCryptoAiRobotTrading(
  opts: LivingWorldBuildOptions,
): BuiltLivingWorld {
  const { scene, maxAnisotropy, isSoftwareGl } = opts;
  const root = new THREE.Group();
  root.name = 'World10_BtcCryptoAiRobotTrading';
  scene.add(root);

  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];
  const textures: THREE.Texture[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geometries.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    materials.push(m);
    return m;
  };
  const trackTex = <T extends THREE.Texture>(t: T): T => {
    textures.push(t);
    return t;
  };

  // --- Procedural PBR Textures & Live Exchange Canvas Handles ---
  const floorTex = trackTex(createSanctumFloorTexture(maxAnisotropy));
  const coinFaceTex = trackTex(createBitcoinCoinFaceTexture(maxAnisotropy));
  const serverRackTex = trackTex(createAiServerRackTexture(maxAnisotropy));
  const contactShadowTex = trackTex(createContactShadowTexture());

  const mainBtcWall = createLiveBtcCommandWallTexture(maxAnisotropy);
  const leftCryptoWall = createLiveMultiCryptoBoardTexture(maxAnisotropy);
  const rightOrderBookWall = createLiveOrderBookWallTexture(maxAnisotropy);
  const tickerHaloHandle = createCircularCryptoTickerTexture(maxAnisotropy);

  // --- Physically-Based Material Library (high roughness/metalness contrast) ---
  const obsidianMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x0d1322,
      roughness: 0.58,
      metalness: 0.35,
    }),
  );

  const brushedSteelMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0x3b4861,
      roughness: 0.24,
      metalness: 0.88,
      clearcoat: 0.35,
    }),
  );

  const gold24kMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xf7c948,
      roughness: 0.18,
      metalness: 0.96,
      clearcoat: 0.7,
      clearcoatRoughness: 0.14,
      emissive: 0x3a2404,
      emissiveIntensity: 0.35,
    }),
  );

  const coinFaceMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      map: coinFaceTex,
      roughness: 0.2,
      metalness: 0.92,
      clearcoat: 0.65,
      emissive: 0x5c3906,
      emissiveIntensity: 0.28,
    }),
  );

  const copperRingMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xc87a3b,
      roughness: 0.26,
      metalness: 0.92,
    }),
  );

  const robotPearlArmorMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xdbe6f6,
      roughness: 0.22,
      metalness: 0.32,
      clearcoat: 0.85,
      clearcoatRoughness: 0.12,
    }),
  );

  const commanderArmorMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0x161d2e,
      roughness: 0.25,
      metalness: 0.78,
      clearcoat: 0.9,
      clearcoatRoughness: 0.1,
    }),
  );

  const robotJointMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x1b2334,
      roughness: 0.62,
      metalness: 0.65,
    }),
  );

  const visorMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0x050b18,
      roughness: 0.08,
      metalness: 0.9,
      clearcoat: 1.0,
    }),
  );

  const cyanGlowMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x38bdf8,
      emissiveIntensity: 2.2,
      roughness: 0.15,
      metalness: 0.1,
    }),
  );

  const goldGlowMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xfde047,
      emissive: 0xf59e0b,
      emissiveIntensity: 2.0,
      roughness: 0.15,
      metalness: 0.2,
    }),
  );

  const bullCandleMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x10b981,
      emissive: 0x10b981,
      emissiveIntensity: 1.15,
      roughness: 0.22,
      metalness: 0.35,
    }),
  );

  const bearCandleMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xf43f5e,
      emissive: 0xf43f5e,
      emissiveIntensity: 1.15,
      roughness: 0.22,
      metalness: 0.35,
    }),
  );

  const glassRailMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0x7dd3fc,
      roughness: 0.1,
      metalness: 0.05,
      transparent: true,
      opacity: 0.22,
      depthWrite: false,
      side: THREE.DoubleSide,
    }),
  );

  const contactShadowMat = trackMat(
    new THREE.MeshBasicMaterial({
      map: contactShadowTex,
      transparent: true,
      opacity: 0.58,
      depthWrite: false,
    }),
  );

  // --- Balanced 3-Point Warm/Cool Studio + Cathedral Lighting Rig (<= 1 Shadow Caster) ---
  const hemiLight = new THREE.HemisphereLight(0x88c4ff, 0x1b1520, 0.85);
  hemiLight.position.set(0, 32, 0);
  root.add(hemiLight);

  const keyLight = new THREE.DirectionalLight(0xffe6b8, 2.35);
  keyLight.position.set(16, 26, 18);
  if (!isSoftwareGl) {
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.near = 4;
    keyLight.shadow.camera.far = 68;
    const d = 24;
    keyLight.shadow.camera.left = -d;
    keyLight.shadow.camera.right = d;
    keyLight.shadow.camera.top = d;
    keyLight.shadow.camera.bottom = -d;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
  }
  root.add(keyLight);

  const rimLight = new THREE.DirectionalLight(0x38bdf8, 1.35);
  rimLight.position.set(-18, 14, -22);
  root.add(rimLight);

  const btcReactorLight = new THREE.PointLight(0xf5b942, 22, 26, 1.6);
  btcReactorLight.position.set(0, 5.4, -2.0);
  root.add(btcReactorLight);

  const aiCoreLight = new THREE.PointLight(0x38bdf8, 18, 30, 1.5);
  aiCoreLight.position.set(0, 14.5, -2.0);
  root.add(aiCoreLight);

  // --- 1. Architectural Basalt-Granite & Inlaid-Brass Sanctum Floor ---
  const floorMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: floorTex,
      roughness: 0.34,
      metalness: 0.42,
    }),
  );
  const floorMesh = new THREE.Mesh(trackGeo(new THREE.CircleGeometry(62, 64)), floorMat);
  floorMesh.rotation.x = -Math.PI / 2;
  floorMesh.receiveShadow = true;
  root.add(floorMesh);

  // Subtle radial inlaid gold floor ring around trading arena
  const arenaRing = new THREE.Mesh(trackGeo(new THREE.RingGeometry(11.4, 11.75, 64)), goldGlowMat);
  arenaRing.rotation.x = -Math.PI / 2;
  arenaRing.position.set(0, 0.02, -2.0);
  root.add(arenaRing);

  const outerArenaRing = new THREE.Mesh(trackGeo(new THREE.RingGeometry(18.6, 18.85, 64)), cyanGlowMat);
  outerArenaRing.rotation.x = -Math.PI / 2;
  outerArenaRing.position.set(0, 0.02, -2.0);
  root.add(outerArenaRing);

  // --- 2. Central Sovereign 24K Gold Bitcoin Reactor & 3D Candlestick Dais ---
  const daisCenterZ = -2.0;
  const reactorGroup = new THREE.Group();
  reactorGroup.position.set(0, 0, daisCenterZ);
  root.add(reactorGroup);

  // Contact shadow under dais
  const daisShadow = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(18.5, 18.5)), contactShadowMat);
  daisShadow.rotation.x = -Math.PI / 2;
  daisShadow.position.y = 0.015;
  reactorGroup.add(daisShadow);

  // Two-tier machined obsidian & brass podium
  const baseTier = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(7.2, 7.8, 0.46, 32)), obsidianMat);
  baseTier.position.y = 0.23;
  baseTier.receiveShadow = true;
  reactorGroup.add(baseTier);

  const baseTrim = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(7.45, 0.08, 10, 48)), gold24kMat);
  baseTrim.rotation.x = Math.PI / 2;
  baseTrim.position.y = 0.46;
  reactorGroup.add(baseTrim);

  const upperTier = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(5.2, 5.7, 0.42, 32)), brushedSteelMat);
  upperTier.position.y = 0.67;
  upperTier.receiveShadow = true;
  reactorGroup.add(upperTier);

  const innerPedestal = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(2.35, 2.9, 1.35, 24)), obsidianMat);
  innerPedestal.position.y = 1.55;
  innerPedestal.castShadow = true;
  reactorGroup.add(innerPedestal);

  const pedestalGlowRing = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(2.45, 0.06, 10, 36)), goldGlowMat);
  pedestalGlowRing.rotation.x = Math.PI / 2;
  pedestalGlowRing.position.y = 2.22;
  reactorGroup.add(pedestalGlowRing);

  // Glass safety balustrade ring around dais
  const glassWall = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(7.05, 7.05, 0.92, 48, 1, true)),
    glassRailMat,
  );
  glassWall.position.y = 0.94;
  glassWall.renderOrder = 3;
  reactorGroup.add(glassWall);

  // Rotating 24K Gold Bitcoin Monumental Bullion Coin (sculpted double-sided ₿ relief!)
  const btcCoinGroup = new THREE.Group();
  btcCoinGroup.position.set(0, 5.35, 0);
  reactorGroup.add(btcCoinGroup);

  const coinRim = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(2.15, 2.15, 0.34, 48)), gold24kMat);
  coinRim.rotation.x = Math.PI / 2;
  coinRim.castShadow = true;
  btcCoinGroup.add(coinRim);

  // Front & back minted metallic coin discs
  const faceGeo = trackGeo(new THREE.CircleGeometry(2.02, 48));
  const frontFace = new THREE.Mesh(faceGeo, coinFaceMat);
  frontFace.position.z = 0.176;
  const backFace = new THREE.Mesh(faceGeo, coinFaceMat);
  backFace.position.z = -0.176;
  backFace.rotation.y = Math.PI;
  btcCoinGroup.add(frontFace, backFace);

  // Raised 3D beveled ₿ reliefs on both faces
  const reliefFront = buildSculptedBitcoinRelief(gold24kMat, geometries);
  reliefFront.position.z = 0.22;
  const reliefBack = buildSculptedBitcoinRelief(gold24kMat, geometries);
  reliefBack.position.z = -0.22;
  reliefBack.rotation.y = Math.PI;
  btcCoinGroup.add(reliefFront, reliefBack);

  // Three counter-rotating gyroscopic containment rings around the Bitcoin coin
  const gyroRing1 = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(2.85, 0.085, 14, 56)), brushedSteelMat);
  gyroRing1.position.set(0, 5.35, 0);
  reactorGroup.add(gyroRing1);

  const gyroRing2 = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(3.25, 0.065, 12, 56)), copperRingMat);
  gyroRing2.position.set(0, 5.35, 0);
  reactorGroup.add(gyroRing2);

  const gyroRing3 = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(3.65, 0.05, 10, 56)), cyanGlowMat);
  gyroRing3.position.set(0, 5.35, 0);
  reactorGroup.add(gyroRing3);

  // 28 Live 3D Physical Bull/Bear Candlesticks encircling the Bitcoin Pedestal
  const candleSlots: CandleMeshSlot[] = [];
  const candleBodyGeo = trackGeo(new THREE.BoxGeometry(0.24, 1.0, 0.24));
  const candleWickGeo = trackGeo(new THREE.CylinderGeometry(0.025, 0.025, 1.0, 6));
  const candleRingRadius = 4.45;
  for (let i = 0; i < 28; i++) {
    const angle = (i / 28) * Math.PI * 2 - Math.PI * 0.5;
    const cx = Math.cos(angle) * candleRingRadius;
    const cz = Math.sin(angle) * candleRingRadius;
    const body = new THREE.Mesh(candleBodyGeo, i % 2 === 0 ? bullCandleMat : bearCandleMat);
    body.position.set(cx, 1.45, cz);
    body.rotation.y = -angle;
    const wick = new THREE.Mesh(candleWickGeo, brushedSteelMat);
    wick.position.set(cx, 1.45, cz);
    reactorGroup.add(body, wick);
    candleSlots.push({ body, wick });
  }

  // --- 3. 4 Curved Specialist AI Robot Trading Consoles + 4 Humanoid AI Trading Robots ---
  const robots: ArticulatedRobotRig[] = [];
  const consoleAngles = [
    Math.PI * 0.22,
    Math.PI * 0.78,
    -Math.PI * 0.22,
    -Math.PI * 0.78,
  ];
  const consoleRadius = 9.9;
  const consoleScreenGeo = trackGeo(new THREE.PlaneGeometry(1.85, 1.05));
  const consoleDeskGeo = trackGeo(new THREE.BoxGeometry(3.6, 0.2, 1.25));
  const consolePedestalGeo = trackGeo(new THREE.BoxGeometry(2.6, 0.95, 0.85));
  const deskKeyGlowGeo = trackGeo(new THREE.PlaneGeometry(2.9, 0.62));

  const consoleBoardMats = [
    trackMat(new THREE.MeshBasicMaterial({ map: mainBtcWall.texture })),
    trackMat(new THREE.MeshBasicMaterial({ map: leftCryptoWall.texture })),
    trackMat(new THREE.MeshBasicMaterial({ map: rightOrderBookWall.texture })),
  ];

  const robotAnchorPoints: THREE.Vector3[] = [];

  consoleAngles.forEach((angle, idx) => {
    const cx = Math.cos(angle) * consoleRadius;
    const cz = daisCenterZ + Math.sin(angle) * consoleRadius;

    const station = new THREE.Group();
    station.position.set(cx, 0, cz);
    // Face inward toward the central Bitcoin Reactor
    station.lookAt(0, 0, daisCenterZ);
    root.add(station);

    // Ground contact shadow
    const sh = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(4.8, 3.8)), contactShadowMat);
    sh.rotation.x = -Math.PI / 2;
    sh.position.y = 0.015;
    station.add(sh);

    // Desk structure
    const pedestal = new THREE.Mesh(consolePedestalGeo, obsidianMat);
    pedestal.position.set(0, 0.475, 0.45);
    pedestal.castShadow = true;
    station.add(pedestal);

    const deskTop = new THREE.Mesh(consoleDeskGeo, brushedSteelMat);
    deskTop.position.set(0, 1.02, 0.45);
    deskTop.castShadow = true;
    station.add(deskTop);

    // Glowing holographic touch surface
    const keyDeck = new THREE.Mesh(deskKeyGlowGeo, cyanGlowMat);
    keyDeck.rotation.x = -Math.PI / 2;
    keyDeck.position.set(0, 1.13, 0.42);
    station.add(keyDeck);

    // Dual angled live crypto trading displays
    for (const side of [-1, 1]) {
      const frame = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.96, 1.16, 0.08)), obsidianMat);
      frame.position.set(side * 1.04, 1.85, 0.92);
      frame.rotation.y = side * -0.22;
      frame.rotation.x = -0.1;
      station.add(frame);

      const screenMat = consoleBoardMats[(idx + (side > 0 ? 1 : 0)) % consoleBoardMats.length];
      const screen = new THREE.Mesh(consoleScreenGeo, screenMat);
      screen.position.set(0, 0, -0.048);
      screen.rotation.y = Math.PI;
      frame.add(screen);
    }

    // Humanoid AI Trading Robot operating the station
    const robotRig = buildAiTradingRobot(
      {
        armor: robotPearlArmorMat,
        joint: robotJointMat,
        goldTrim: gold24kMat,
        visor: visorMat,
        cyanGlow: cyanGlowMat,
        goldGlow: goldGlowMat,
      },
      false,
      idx * 1.55,
      geometries,
    );
    robotRig.group.position.set(0, 0, -0.58);
    station.add(robotRig.group);
    robots.push(robotRig);

    // World anchor above console for fiber-optic data arches
    const anchor = new THREE.Vector3(cx, 2.6, cz);
    robotAnchorPoints.push(anchor);
  });

  // --- 4. 2 Tall Prestige Commander AI Orchestrator Robots on Flanking Command Podiums ---
  for (const side of [-1, 1]) {
    const podiumGroup = new THREE.Group();
    const px = side * 10.6;
    const pz = -12.8;
    podiumGroup.position.set(px, 0, pz);
    podiumGroup.lookAt(0, 0, 4);
    root.add(podiumGroup);

    const podiumBase = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(2.1, 2.45, 0.85, 16)), obsidianMat);
    podiumBase.position.y = 0.425;
    podiumBase.receiveShadow = true;
    podiumGroup.add(podiumBase);

    const podiumTrim = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(2.15, 0.06, 10, 32)), gold24kMat);
    podiumTrim.rotation.x = Math.PI / 2;
    podiumTrim.position.y = 0.85;
    podiumGroup.add(podiumTrim);

    const commander = buildAiTradingRobot(
      {
        armor: commanderArmorMat,
        joint: robotJointMat,
        goldTrim: gold24kMat,
        visor: visorMat,
        cyanGlow: cyanGlowMat,
        goldGlow: goldGlowMat,
      },
      true,
      side > 0 ? 0.6 : 2.9,
      geometries,
    );
    commander.group.position.set(0, 0.85, 0);
    podiumGroup.add(commander.group);
    robots.push(commander);

    robotAnchorPoints.push(new THREE.Vector3(px, 3.8, pz));
  }

  // --- 5. Monumental 3-Panel Curved Panoramic Live Bitcoin & Crypto Command Wall ---
  const wallGroup = new THREE.Group();
  wallGroup.position.set(0, 0, -18.5);
  root.add(wallGroup);

  // Center BTC Candlestick Institutional Wall (14.4m x 8.1m)
  const centerFrame = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(15.2, 8.9, 0.75)), obsidianMat);
  centerFrame.position.set(0, 6.2, 0);
  centerFrame.castShadow = true;
  wallGroup.add(centerFrame);

  const centerGoldTrim = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(15.5, 0.22, 0.88)), gold24kMat);
  centerGoldTrim.position.set(0, 10.72, 0);
  const centerGoldBottom = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(15.5, 0.22, 0.88)), gold24kMat);
  centerGoldBottom.position.set(0, 1.68, 0);
  wallGroup.add(centerGoldTrim, centerGoldBottom);

  const centerScreenMat = trackMat(new THREE.MeshBasicMaterial({ map: mainBtcWall.texture }));
  const centerScreen = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(14.4, 8.1)), centerScreenMat);
  centerScreen.position.set(0, 6.2, 0.42);
  wallGroup.add(centerScreen);

  // Left Wing Multi-Crypto Board (angled inward)
  const leftWing = new THREE.Group();
  leftWing.position.set(-11.4, 5.9, 2.4);
  leftWing.rotation.y = 0.34;
  wallGroup.add(leftWing);

  const wingFrameGeo = trackGeo(new THREE.BoxGeometry(7.9, 7.1, 0.65));
  const wingScreenGeo = trackGeo(new THREE.PlaneGeometry(7.3, 6.45));
  const leftFrame = new THREE.Mesh(wingFrameGeo, obsidianMat);
  const leftScreen = new THREE.Mesh(
    wingScreenGeo,
    trackMat(new THREE.MeshBasicMaterial({ map: leftCryptoWall.texture })),
  );
  leftScreen.position.z = 0.36;
  leftWing.add(leftFrame, leftScreen);

  // Right Wing Live BTC Order-Book Depth Ladder (angled inward)
  const rightWing = new THREE.Group();
  rightWing.position.set(11.4, 5.9, 2.4);
  rightWing.rotation.y = -0.34;
  wallGroup.add(rightWing);

  const rightFrame = new THREE.Mesh(wingFrameGeo, obsidianMat);
  const rightScreen = new THREE.Mesh(
    wingScreenGeo,
    trackMat(new THREE.MeshBasicMaterial({ map: rightOrderBookWall.texture })),
  );
  rightScreen.position.z = 0.36;
  rightWing.add(rightFrame, rightScreen);

  // Structural vertical pilasters supporting the panoramic triptych
  const pilasterGeo = trackGeo(new THREE.BoxGeometry(0.95, 16.5, 1.4));
  [-15.2, -7.8, 7.8, 15.2].forEach((px) => {
    const pil = new THREE.Mesh(pilasterGeo, brushedSteelMat);
    pil.position.set(px, 8.25, Math.abs(px) > 10 ? 3.4 : 0);
    wallGroup.add(pil);
  });

  // --- 6. Overhead 360° Live Crypto Exchange Ticker Halo ---
  const tickerHaloMat = trackMat(
    new THREE.MeshBasicMaterial({
      map: tickerHaloHandle.texture,
      side: THREE.DoubleSide,
    }),
  );
  const tickerHalo = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(11.8, 11.8, 1.05, 64, 1, true)),
    tickerHaloMat,
  );
  tickerHalo.position.set(0, 11.8, daisCenterZ);
  root.add(tickerHalo);

  // Upper & lower machined gold bezels for ticker halo
  const haloRimGeo = trackGeo(new THREE.TorusGeometry(11.82, 0.09, 10, 64));
  const haloTop = new THREE.Mesh(haloRimGeo, gold24kMat);
  haloTop.rotation.x = Math.PI / 2;
  haloTop.position.set(0, 12.36, daisCenterZ);
  const haloBot = new THREE.Mesh(haloRimGeo, gold24kMat);
  haloBot.rotation.x = Math.PI / 2;
  haloBot.position.set(0, 11.24, daisCenterZ);
  root.add(haloTop, haloBot);

  // --- 7. Overhead Suspended Octagonal AI Neural Supercomputer Core ---
  const aiCoreGroup = new THREE.Group();
  aiCoreGroup.position.set(0, 15.2, daisCenterZ);
  root.add(aiCoreGroup);

  const coreHousing = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(3.2, 2.2, 2.4, 8)), brushedSteelMat);
  aiCoreGroup.add(coreHousing);

  const coreWafer1 = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(3.7, 0.12, 12, 32)), cyanGlowMat);
  coreWafer1.rotation.x = Math.PI / 2;
  coreWafer1.position.y = -0.5;
  aiCoreGroup.add(coreWafer1);

  const coreWafer2 = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(2.8, 0.1, 12, 32)), goldGlowMat);
  coreWafer2.rotation.x = Math.PI / 2;
  coreWafer2.position.y = -1.25;
  aiCoreGroup.add(coreWafer2);

  // --- 8. Curved Optical Fiber Data Arches & 72 Instanced Streaming Data Packets ---
  const packetMetas: DataPacketMeta[] = [];
  const conduitMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x1e3a5f,
      emissive: 0x0ea5e9,
      emissiveIntensity: 0.45,
      roughness: 0.25,
      metalness: 0.6,
      transparent: true,
      opacity: 0.55,
    }),
  );

  robotAnchorPoints.forEach((anchor, idx) => {
    const mid = new THREE.Vector3(
      anchor.x * 0.55,
      10.6 + (idx % 2) * 1.4,
      (anchor.z + daisCenterZ) * 0.5,
    );
    const topTarget = new THREE.Vector3(
      Math.cos((idx / robotAnchorPoints.length) * Math.PI * 2) * 2.4,
      14.2,
      daisCenterZ + Math.sin((idx / robotAnchorPoints.length) * Math.PI * 2) * 2.4,
    );
    const curve = new THREE.CatmullRomCurve3([anchor, mid, topTarget]);
    const tube = new THREE.Mesh(trackGeo(new THREE.TubeGeometry(curve, 28, 0.045, 6, false)), conduitMat);
    root.add(tube);

    // 12 optical packets per arch (72 total instanced)
    for (let p = 0; p < 12; p++) {
      packetMetas.push({
        curve,
        speed: 0.14 + (p % 3) * 0.045,
        offset: p / 12,
        direction: p % 2 === 0 ? 1 : -1,
      });
    }
  });

  const packetGeo = trackGeo(new THREE.BoxGeometry(0.11, 0.11, 0.42));
  const packetMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xffffff,
    }),
  );
  const packetInstanced = new THREE.InstancedMesh(packetGeo, packetMat, packetMetas.length);
  packetInstanced.frustumCulled = false;
  const _goldCol = new THREE.Color(0xfde047);
  const _cyanCol = new THREE.Color(0x38bdf8);
  for (let i = 0; i < packetMetas.length; i++) {
    packetInstanced.setColorAt(i, i % 2 === 0 ? _goldCol : _cyanCol);
  }
  if (packetInstanced.instanceColor) packetInstanced.instanceColor.needsUpdate = true;
  root.add(packetInstanced);

  // --- 9. 4 Overhead Autonomous Telemetry Scanner Drones on Circular Ceiling Rail ---
  const droneRail = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(14.5, 0.11, 10, 64)), brushedSteelMat);
  droneRail.rotation.x = Math.PI / 2;
  droneRail.position.set(0, 10.6, daisCenterZ);
  root.add(droneRail);

  const scannerDrones: THREE.Group[] = [];
  const droneBodyGeo = trackGeo(new THREE.BoxGeometry(0.95, 0.34, 0.65));
  const droneLensGeo = trackGeo(new THREE.CylinderGeometry(0.16, 0.22, 0.24, 12));
  for (let i = 0; i < 4; i++) {
    const drone = new THREE.Group();
    const hull = new THREE.Mesh(droneBodyGeo, robotPearlArmorMat);
    const lens = new THREE.Mesh(droneLensGeo, i % 2 === 0 ? goldGlowMat : cyanGlowMat);
    lens.position.y = -0.22;
    const finL = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.12, 0.18, 0.5)), gold24kMat);
    finL.position.set(-0.52, 0, 0);
    const finR = finL.clone();
    finR.position.set(0.52, 0, 0);
    drone.add(hull, lens, finL, finR);
    root.add(drone);
    scannerDrones.push(drone);
  }

  // --- 10. Perimeter Octagonal Sovereign AI Compute Server Vault Pillars (8 Pillars) ---
  const serverFaceMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: serverRackTex,
      emissive: 0x16243e,
      emissiveMap: serverRackTex,
      emissiveIntensity: 0.75,
      roughness: 0.35,
      metalness: 0.6,
    }),
  );

  const vaultPillarGeo = trackGeo(new THREE.BoxGeometry(3.2, 20, 2.2));
  const vaultScreenGeo = trackGeo(new THREE.PlaneGeometry(2.4, 16.2));
  const vaultRadius = 25.5;
  for (let i = 0; i < 8; i++) {
    const angle = (i / 8) * Math.PI * 2 + Math.PI / 8;
    const px = Math.cos(angle) * vaultRadius;
    const pz = daisCenterZ + Math.sin(angle) * vaultRadius;
    // Skip right behind the center panoramic wall so it stays open and grand
    if (pz < -22 && Math.abs(px) < 12) continue;

    const pillar = new THREE.Group();
    pillar.position.set(px, 0, pz);
    pillar.lookAt(0, 0, daisCenterZ);

    const body = new THREE.Mesh(vaultPillarGeo, obsidianMat);
    body.position.y = 10;
    pillar.add(body);

    const rackFace = new THREE.Mesh(vaultScreenGeo, serverFaceMat);
    rackFace.position.set(0, 9.6, 1.12);
    pillar.add(rackFace);

    const goldStrip = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.12, 18.8, 0.18)), gold24kMat);
    goldStrip.position.set(-1.52, 9.6, 1.08);
    const goldStripR = goldStrip.clone();
    goldStripR.position.x = 1.52;
    pillar.add(goldStrip, goldStripR);

    root.add(pillar);
  }

  // Overhead cathedral radial ceiling ribs converging into the AI Neural Core
  const ribGeo = trackGeo(new THREE.BoxGeometry(0.55, 0.85, 25.5));
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const rib = new THREE.Mesh(ribGeo, brushedSteelMat);
    rib.position.set(
      Math.cos(a) * 12.5,
      19.2,
      daisCenterZ + Math.sin(a) * 12.5,
    );
    rib.rotation.y = -a + Math.PI / 2;
    root.add(rib);
  }

  let lastCandleSignature = '';

  const update = (frame: LivingWorldFrameState) => {
    const { elapsed, market, moodPhase } = frame;

    // 1. Update genuine live exchange canvases
    mainBtcWall.update(market, elapsed);
    leftCryptoWall.update(market, elapsed);
    rightOrderBookWall.update(market, elapsed);
    tickerHaloHandle.update(market, elapsed);

    // Scroll 360° overhead live crypto ticker ribbon smoothly
    tickerHaloHandle.texture.offset.x = (elapsed * 0.045) % 1;

    // 2. Rotate sculpted 24K Gold Bitcoin Bullion Monument & counter-rotating gyro rings
    btcCoinGroup.rotation.y = elapsed * 0.42;
    btcCoinGroup.position.y = 5.35 + Math.sin(elapsed * 1.15) * 0.14;

    gyroRing1.rotation.x = Math.sin(elapsed * 0.45) * 0.55;
    gyroRing1.rotation.y = elapsed * 0.36;
    gyroRing2.rotation.x = Math.PI * 0.35 + Math.cos(elapsed * 0.38) * 0.4;
    gyroRing2.rotation.z = -elapsed * 0.48;
    gyroRing3.rotation.y = -elapsed * 0.28;
    gyroRing3.rotation.x = Math.PI * 0.5 + Math.sin(elapsed * 0.6) * 0.22;

    // 3. Synchronize 28 physical 3D Candlesticks strictly to live BTC/USDT candles
    const candles = market.candles;
    if (candles.length > 0) {
      const sig = `${candles.length}|${candles[candles.length - 1].close}|${candles[0].open}`;
      if (sig !== lastCandleSignature) {
        lastCandleSignature = sig;
        let minP = Infinity;
        let maxP = -Infinity;
        for (const c of candles) {
          if (c.low < minP) minP = c.low;
          if (c.high > maxP) maxP = c.high;
        }
        const span = Math.max(0.0001, maxP - minP);
        for (let i = 0; i < candleSlots.length; i++) {
          const c = candles[i % candles.length];
          const bullish = c.close >= c.open;
          const bodyNorm = Math.max(0.06, Math.abs(c.close - c.open) / span);
          const wickNorm = Math.max(bodyNorm + 0.08, (c.high - c.low) / span);
          const midNorm = ((c.open + c.close) * 0.5 - minP) / span;
          const baseY = 1.05 + midNorm * 1.65;

          const slot = candleSlots[i];
          slot.body.material = bullish ? bullCandleMat : bearCandleMat;
          slot.body.scale.y = Math.max(0.18, bodyNorm * 2.2);
          slot.body.position.y = baseY;

          slot.wick.scale.y = Math.max(0.35, wickNorm * 2.4);
          slot.wick.position.y = 1.05 + (((c.high + c.low) * 0.5 - minP) / span) * 1.65;
        }
      }
    } else {
      // Gentle neutral calibration wave while awaiting initial exchange snapshot
      for (let i = 0; i < candleSlots.length; i++) {
        const h = 0.45 + 0.25 * Math.sin(elapsed * 1.6 + i * 0.45);
        candleSlots[i].body.scale.y = h;
        candleSlots[i].body.position.y = 1.15 + h * 0.5;
        candleSlots[i].wick.scale.y = h + 0.3;
        candleSlots[i].wick.position.y = 1.15 + h * 0.5;
      }
    }

    // 4. Animate all 6 Articulated Humanoid AI Trading Robots
    for (let i = 0; i < robots.length; i++) {
      const r = robots[i];
      const t = elapsed + r.phase;
      // Analytical head scan between central Bitcoin core and live chart walls
      r.head.rotation.y = Math.sin(t * 0.72) * 0.34;
      r.head.rotation.x = Math.sin(t * 0.48) * 0.12 - (r.isCommander ? 0.04 : 0.1);
      r.visorBeam.position.x = Math.sin(t * 2.1) * 0.075;

      // Subtle breathing & torso engagement
      r.torso.rotation.y = Math.sin(t * 0.45) * 0.09;
      r.torso.position.y = 1.44 + Math.sin(t * 1.4) * 0.015;

      // Active dual-hand trading console gestures
      if (r.isCommander) {
        r.leftShoulder.rotation.x = -0.58 + Math.sin(t * 1.1) * 0.14;
        r.rightShoulder.rotation.x = -0.46 + Math.cos(t * 0.95) * 0.18;
        r.leftForearm.rotation.x = -0.82 + Math.cos(t * 1.35) * 0.15;
        r.rightForearm.rotation.x = -0.74 + Math.sin(t * 1.25) * 0.18;
      } else {
        r.leftShoulder.rotation.x = -0.78 + Math.sin(t * 2.2) * 0.07;
        r.rightShoulder.rotation.x = -0.82 + Math.cos(t * 2.4) * 0.07;
        r.leftForearm.rotation.x = -0.92 + Math.sin(t * 3.1) * 0.12;
        r.rightForearm.rotation.x = -0.88 + Math.cos(t * 3.4) * 0.12;
      }

      r.chestCore.rotation.y = elapsed * 1.8 + r.phase;
    }

    // 5. Rotate overhead AI Neural Supercomputer Core wafers
    aiCoreGroup.rotation.y = elapsed * 0.22;
    coreWafer1.rotation.z = elapsed * 0.65;
    coreWafer2.rotation.z = -elapsed * 0.85;

    // 6. Stream 72 instanced optical data packets along the 6 curved arches (zero GC!)
    for (let i = 0; i < packetMetas.length; i++) {
      const m = packetMetas[i];
      let u = (m.offset + elapsed * m.speed * m.direction) % 1;
      if (u < 0) u += 1;
      m.curve.getPointAt(u, _tmpPos);
      m.curve.getTangentAt(u, _tmpTan);
      _dummyObj.position.copy(_tmpPos);
      _dummyObj.quaternion.setFromUnitVectors(_upAxis, _tmpTan);
      _dummyObj.scale.setScalar(1);
      _dummyObj.updateMatrix();
      packetInstanced.setMatrixAt(i, _dummyObj.matrix);
    }
    packetInstanced.instanceMatrix.needsUpdate = true;

    // 7. Orbit 4 Overhead Autonomous Telemetry Scanner Drones
    for (let i = 0; i < scannerDrones.length; i++) {
      const a = elapsed * 0.24 + (i / scannerDrones.length) * Math.PI * 2;
      const d = scannerDrones[i];
      d.position.set(Math.cos(a) * 14.5, 10.18 + Math.sin(elapsed * 2 + i) * 0.06, daisCenterZ + Math.sin(a) * 14.5);
      d.lookAt(0, 4.5, daisCenterZ);
    }

    // 8. Gentle warm/cool lighting breath tied to idle moodPhase
    btcReactorLight.intensity = 20 + Math.sin(elapsed * 1.4 + moodPhase * Math.PI * 2) * 3.2;
    aiCoreLight.intensity = 16 + Math.cos(elapsed * 1.1) * 2.5;
  };

  const dispose = () => {
    scene.remove(root);
    mainBtcWall.dispose();
    leftCryptoWall.dispose();
    rightOrderBookWall.dispose();
    tickerHaloHandle.dispose();
    for (const g of geometries) g.dispose();
    for (const m of materials) m.dispose();
    for (const t of textures) t.dispose();
  };

  return {
    key: 'world-10-btc-crypto-ai-robot-trading',
    worldNumber: 10,
    title: 'Bitcoin & Crypto AI Robot Trading World',
    root,
    fogColor: 0x060a14,
    fogDensity: 0.0115,
    exposure: 1.14,
    desktopCameraTrack: DESKTOP_CAMERA_TRACK,
    mobileCameraTrack: MOBILE_CAMERA_TRACK,
    update,
    dispose,
  };
}
