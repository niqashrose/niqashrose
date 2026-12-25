import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import type { Experience3DDesignId } from '../../types/experience3d';
import type { LiveUniverseMarketSnapshot } from '../intelligence-universe/useLiveUniverseMarket';
import {
  createExchangeShadowTexture,
  createRealMarketWatchMonitor,
  createRealTradingViewChartWall,
  type LiveExchangeTextureHandle,
} from '../living-worlds/liveBtcRobotExchangeTextures';

export type CommunityRole =
  | 'manager'
  | 'security'
  | 'sweeper'
  | 'file-carrier'
  | 'phone-user'
  | 'runner'
  | 'mechanic'
  | 'trader'
  | 'enjoying'
  | 'seated';

export type ActorSpecies = 'human' | 'robot';

export interface CommunityActorPlacement {
  species: ActorSpecies;
  role: CommunityRole;
  /** Index into 10-color metallic robot palette or human outfit/skin variation */
  colorIndex: number;
  /** Stationary position or path anchor (grounded at floorY) */
  position: [number, number];
  /** Facing yaw in radians (ignored for path walkers/runners) */
  yaw?: number;
  /** Closed CatmullRom XZ waypoints for walking/running/patrol/file-carrying/phone-walking */
  path?: Array<[number, number]>;
  speed?: number;
  phaseOffset: number;
  scale?: number;
}

/**
 * Pure Actor-Only Profile — ZERO extra kiosks, desks, walls, benches, cabinets, or lights
 * so every 3D world's original architectural design stays 100% untouched.
 */
export interface WorldEcosystemProfile {
  floorY: number;
  actorScale: number;
  actors: CommunityActorPlacement[];
}

export interface BuiltCommunityEcosystem {
  root: THREE.Group;
  actorCount: number;
  rolesPresent: CommunityRole[];
  update: (elapsed: number, delta: number, market: LiveUniverseMarketSnapshot) => void;
  dispose: () => void;
}

// Module-scope scratch vectors (ZERO garbage collection inside render loop)
const _ptPos = new THREE.Vector3();
const _ptAhead = new THREE.Vector3();

interface ArticulatedRig {
  root: THREE.Group;
  hips: THREE.Group;
  torso: THREE.Group;
  head: THREE.Group;
  leftHip: THREE.Group;
  leftKnee: THREE.Group;
  rightHip: THREE.Group;
  rightKnee: THREE.Group;
  leftShoulder: THREE.Group;
  leftElbow: THREE.Group;
  rightShoulder: THREE.Group;
  rightElbow: THREE.Group;
  propGroup?: THREE.Group;
  visorEyeLeft?: THREE.Mesh;
  visorEyeRight?: THREE.Mesh;
  visorBar?: THREE.Mesh;
  chestCore?: THREE.Mesh;
  species: ActorSpecies;
  role: CommunityRole;
  phaseOffset: number;
  baseScale: number;
  baseY: number;
  curve?: THREE.CatmullRomCurve3;
  speed: number;
  homeX: number;
  homeZ: number;
  homeYaw: number;
}

interface SharedCharacterResources {
  geos: THREE.BufferGeometry[];
  mats: THREE.Material[];
  textures: THREE.Texture[];
  // Contact shadow
  shadowPlane: THREE.PlaneGeometry;
  // Sculpted Realistic Robot Chassis Geometries (RoundedBox + Capsule + Lathe/Torus)
  robotPelvisGeo: RoundedBoxGeometry;
  robotAbdomenGeo: THREE.CylinderGeometry;
  robotChestGeo: RoundedBoxGeometry;
  robotChestPlateGeo: RoundedBoxGeometry;
  robotCollarGeo: THREE.TorusGeometry;
  robotBackPackGeo: RoundedBoxGeometry;
  robotCoreRingGeo: THREE.TorusGeometry;
  robotCoreLensGeo: THREE.CylinderGeometry;
  robotHeadDomeGeo: THREE.SphereGeometry;
  robotJawGeo: RoundedBoxGeometry;
  robotVisorCurveGeo: THREE.CylinderGeometry;
  robotEyeDotGeo: THREE.SphereGeometry;
  robotVisorBarGeo: RoundedBoxGeometry;
  robotEarPodGeo: THREE.CylinderGeometry;
  robotAntennaGeo: THREE.CylinderGeometry;
  robotPauldronGeo: THREE.SphereGeometry;
  robotLimbUpperGeo: THREE.CapsuleGeometry;
  robotLimbLowerGeo: THREE.CapsuleGeometry;
  robotJointRingGeo: THREE.TorusGeometry;
  robotThighGeo: THREE.CapsuleGeometry;
  robotShinGeo: THREE.CapsuleGeometry;
  robotFootBaseGeo: RoundedBoxGeometry;
  robotFootToeGeo: RoundedBoxGeometry;
  robotHandPalmGeo: RoundedBoxGeometry;
  // Articulated Human Geometries
  pelvisHumanGeo: RoundedBoxGeometry;
  torsoHumanGeo: RoundedBoxGeometry;
  neckGeo: THREE.CylinderGeometry;
  headHumanGeo: THREE.SphereGeometry;
  hairCapGeo: THREE.SphereGeometry;
  humanUpperArmGeo: THREE.CapsuleGeometry;
  humanForearmGeo: THREE.CapsuleGeometry;
  humanThighGeo: THREE.CapsuleGeometry;
  humanShinGeo: THREE.CapsuleGeometry;
  handGeo: THREE.SphereGeometry;
  shoeGeo: RoundedBoxGeometry;
  // Role Accessories & Handheld Props (zero room furniture!)
  capCrownGeo: THREE.CylinderGeometry;
  capBrimGeo: RoundedBoxGeometry;
  hardHatGeo: THREE.SphereGeometry;
  hardHatRimGeo: THREE.CylinderGeometry;
  tieGeo: THREE.BoxGeometry;
  badgeGeo: THREE.BoxGeometry;
  vestGeo: RoundedBoxGeometry;
  broomHandleGeo: THREE.CylinderGeometry;
  broomHeadGeo: RoundedBoxGeometry;
  broomBristleGeo: THREE.BoxGeometry;
  folderGeo: THREE.BoxGeometry;
  phoneBodyGeo: RoundedBoxGeometry;
  phoneScreenGeo: THREE.PlaneGeometry;
  tabletBodyGeo: RoundedBoxGeometry;
  tabletScreenGeo: THREE.PlaneGeometry;
  clipboardGeo: THREE.BoxGeometry;
  batonGeo: THREE.CylinderGeometry;
  wrenchShaftGeo: THREE.BoxGeometry;
  wrenchHeadGeo: THREE.TorusGeometry;
  coffeeCupGeo: THREE.CylinderGeometry;
  // Materials
  shadowMat: THREE.MeshBasicMaterial;
  skinMats: THREE.MeshStandardMaterial[];
  hairMats: THREE.MeshStandardMaterial[];
  eyeMat: THREE.MeshStandardMaterial;
  suitDarkMat: THREE.MeshStandardMaterial;
  shirtWhiteMat: THREE.MeshStandardMaterial;
  tieRedMat: THREE.MeshStandardMaterial;
  tieGoldMat: THREE.MeshStandardMaterial;
  securityNavyMat: THREE.MeshStandardMaterial;
  securityVestMat: THREE.MeshStandardMaterial;
  badgeGoldMat: THREE.MeshStandardMaterial;
  cleanerTealMat: THREE.MeshStandardMaterial;
  hiVisOrangeMat: THREE.MeshStandardMaterial;
  hardHatYellowMat: THREE.MeshStandardMaterial;
  denimMat: THREE.MeshStandardMaterial;
  shoeDarkMat: THREE.MeshStandardMaterial;
  casualOutfitMats: THREE.MeshStandardMaterial[];
  // 10 Luxury Multi-Color Sculpted Robot Palettes
  robotPalettes: Array<{
    shell: THREE.MeshPhysicalMaterial;
    secondary: THREE.MeshPhysicalMaterial;
    accent: THREE.MeshPhysicalMaterial;
    led: THREE.MeshStandardMaterial;
  }>;
  robotCarbonMat: THREE.MeshStandardMaterial;
  robotChromeMat: THREE.MeshStandardMaterial;
  robotVisorMat: THREE.MeshPhysicalMaterial;
  // Handheld prop materials
  woodHandleMat: THREE.MeshStandardMaterial;
  broomStrawMat: THREE.MeshStandardMaterial;
  folderMats: THREE.MeshStandardMaterial[];
  phoneBodyMat: THREE.MeshStandardMaterial;
  phoneScreenMat: THREE.MeshBasicMaterial;
  chartTabletMat: THREE.MeshBasicMaterial;
  marketsTabletMat: THREE.MeshBasicMaterial;
  clipboardMat: THREE.MeshStandardMaterial;
  clipboardPaperMat: THREE.MeshStandardMaterial;
  batonMat: THREE.MeshStandardMaterial;
  batonTipMat: THREE.MeshStandardMaterial;
  chromeToolMat: THREE.MeshStandardMaterial;
  coffeeCupMat: THREE.MeshStandardMaterial;
}

function createPhoneChartTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 224;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#090e1a';
  ctx.fillRect(0, 0, 128, 224);
  ctx.fillStyle = '#141e33';
  ctx.fillRect(0, 0, 128, 34);
  ctx.fillStyle = '#f7c53b';
  ctx.font = '800 15px ui-monospace, monospace';
  ctx.fillText('BTC/USDT', 10, 22);
  ctx.fillStyle = '#34d399';
  ctx.font = '900 18px ui-monospace, monospace';
  ctx.fillText('LIVE ▲', 10, 58);

  const heights = [36, 48, 42, 58, 66, 60, 74, 86, 80, 96];
  for (let i = 0; i < heights.length; i++) {
    const bull = i % 3 !== 2;
    ctx.fillStyle = bull ? '#10b981' : '#f43f5e';
    const x = 10 + i * 11;
    const h = 16 + (i % 4) * 6;
    const y = 175 - heights[i];
    ctx.fillRect(x + 3, y - 8, 2, h + 16);
    ctx.fillRect(x, y, 8, h);
  }
  ctx.fillStyle = '#10b981';
  ctx.fillRect(10, 190, 50, 22);
  ctx.fillStyle = '#f43f5e';
  ctx.fillRect(68, 190, 50, 22);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createSharedResources(
  chartTex: THREE.CanvasTexture,
  marketsTex: THREE.CanvasTexture,
): SharedCharacterResources {
  const geos: THREE.BufferGeometry[] = [];
  const mats: THREE.Material[] = [];
  const textures: THREE.Texture[] = [];

  const g = <T extends THREE.BufferGeometry>(geo: T): T => {
    geos.push(geo);
    return geo;
  };
  const m = <T extends THREE.Material>(mat: T): T => {
    mats.push(mat);
    return mat;
  };

  const shadowTex = createExchangeShadowTexture();
  textures.push(shadowTex);
  const phoneTex = createPhoneChartTexture();
  textures.push(phoneTex);

  const shadowMat = m(
    new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.72,
    }),
  );

  const skinMats = [0xf2c8a8, 0xdfb088, 0xc68856, 0x935d36, 0xf7dac2].map((hex) =>
    m(new THREE.MeshStandardMaterial({ color: hex, roughness: 0.72, metalness: 0.02 })),
  );
  const hairMats = [0x1c1714, 0x3b2618, 0x5d4026, 0x222630, 0x7c7f86].map((hex) =>
    m(new THREE.MeshStandardMaterial({ color: hex, roughness: 0.85, metalness: 0.04 })),
  );
  const eyeMat = m(new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.25 }));

  const suitDarkMat = m(new THREE.MeshStandardMaterial({ color: 0x1b2436, roughness: 0.78, metalness: 0.05 }));
  const shirtWhiteMat = m(new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.76, metalness: 0.02 }));
  const tieRedMat = m(new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.55, metalness: 0.08 }));
  const tieGoldMat = m(new THREE.MeshStandardMaterial({ color: 0xd99b1e, roughness: 0.45, metalness: 0.25 }));
  const securityNavyMat = m(new THREE.MeshStandardMaterial({ color: 0x172554, roughness: 0.76, metalness: 0.06 }));
  const securityVestMat = m(new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.68, metalness: 0.14 }));
  const badgeGoldMat = m(
    new THREE.MeshStandardMaterial({
      color: 0xf5c451,
      roughness: 0.22,
      metalness: 0.9,
      emissive: 0x5c3e04,
      emissiveIntensity: 0.3,
    }),
  );
  const cleanerTealMat = m(new THREE.MeshStandardMaterial({ color: 0x0f766e, roughness: 0.78, metalness: 0.04 }));
  const hiVisOrangeMat = m(
    new THREE.MeshStandardMaterial({
      color: 0xf97316,
      roughness: 0.52,
      metalness: 0.08,
      emissive: 0x4a1d04,
      emissiveIntensity: 0.25,
    }),
  );
  const hardHatYellowMat = m(
    new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.3, metalness: 0.12 }),
  );
  const denimMat = m(new THREE.MeshStandardMaterial({ color: 0x26354d, roughness: 0.86, metalness: 0.03 }));
  const shoeDarkMat = m(new THREE.MeshStandardMaterial({ color: 0x141820, roughness: 0.5, metalness: 0.12 }));

  const casualOutfitMats = [
    0x2563eb, 0x0d9488, 0x9f1239, 0x4f46e5, 0x334155, 0xb45309,
  ].map((hex) => m(new THREE.MeshStandardMaterial({ color: hex, roughness: 0.78, metalness: 0.04 })));

  // 10 High-Craft Multi-Color Sculpted Metallic Robot Finishes (layered primary + secondary + chrome/gold accent + glowing LED)
  const robotDefs = [
    { shell: 0xf1f6fc, secondary: 0xd8e4f2, accent: 0x38bdf8, led: 0x38bdf8, metalness: 0.44 }, // 0: Pearl White & Cyan
    { shell: 0x131822, secondary: 0x1f2736, accent: 0xf5c451, led: 0xffde45, metalness: 0.68 }, // 1: Obsidian Black & 24K Gold
    { shell: 0x1d4ed8, secondary: 0x1e3a8a, accent: 0xe2e8f0, led: 0x60a5fa, metalness: 0.62 }, // 2: Royal Cobalt & Silver
    { shell: 0x059669, secondary: 0x065f46, accent: 0xd1fae5, led: 0x34d399, metalness: 0.6 },  // 3: Emerald Green & Mint
    { shell: 0xbe123c, secondary: 0x881337, accent: 0xf8fafc, led: 0xfb7185, metalness: 0.62 }, // 4: Crimson Ruby & Chrome
    { shell: 0xea580c, secondary: 0x9a3412, accent: 0xfef08a, led: 0xfbbf24, metalness: 0.58 }, // 5: Solar Orange & Amber
    { shell: 0x7c3aed, secondary: 0x4c1d95, accent: 0xddd6fe, led: 0xc4b5fd, metalness: 0.62 }, // 6: Amethyst Violet & Ice
    { shell: 0xd99b1e, secondary: 0x92610c, accent: 0x1e293b, led: 0xffe066, metalness: 0.86 }, // 7: Sovereign Gold & Graphite
    { shell: 0x0891b2, secondary: 0x155e75, accent: 0xf1f5f9, led: 0x22d3ee, metalness: 0.6 },  // 8: Arctic Teal & Silver
    { shell: 0xcbd5e1, secondary: 0x64748b, accent: 0xf59e0b, led: 0xfbbf24, metalness: 0.82 }, // 9: Brushed Titanium & Amber
  ];

  const robotPalettes = robotDefs.map((d) => ({
    shell: m(
      new THREE.MeshPhysicalMaterial({
        color: d.shell,
        metalness: d.metalness,
        roughness: 0.2,
        clearcoat: 0.92,
        clearcoatRoughness: 0.1,
      }),
    ),
    secondary: m(
      new THREE.MeshPhysicalMaterial({
        color: d.secondary,
        metalness: Math.min(0.9, d.metalness + 0.1),
        roughness: 0.34,
        clearcoat: 0.45,
      }),
    ),
    accent: m(
      new THREE.MeshPhysicalMaterial({
        color: d.accent,
        metalness: 0.84,
        roughness: 0.18,
        clearcoat: 0.6,
      }),
    ),
    led: m(
      new THREE.MeshStandardMaterial({
        color: d.led,
        emissive: d.led,
        emissiveIntensity: 1.75,
        roughness: 0.15,
      }),
    ),
  }));

  // Matte dark carbon-fiber inner skeleton vs glossy painted outer armor (high PBR roughness contrast!)
  const robotCarbonMat = m(
    new THREE.MeshStandardMaterial({ color: 0x1e2636, metalness: 0.45, roughness: 0.62 }),
  );
  const robotChromeMat = m(
    new THREE.MeshStandardMaterial({ color: 0xdbe4f0, metalness: 0.94, roughness: 0.16 }),
  );
  const robotVisorMat = m(
    new THREE.MeshPhysicalMaterial({
      color: 0x040710,
      metalness: 0.22,
      roughness: 0.06,
      clearcoat: 1.0,
      clearcoatRoughness: 0.04,
    }),
  );

  // Handheld prop materials
  const woodHandleMat = m(new THREE.MeshStandardMaterial({ color: 0xb6864c, roughness: 0.68, metalness: 0.04 }));
  const broomStrawMat = m(new THREE.MeshStandardMaterial({ color: 0xd9a84e, roughness: 0.9, metalness: 0.0 }));
  const folderMats = [0xeab308, 0x2563eb, 0xdc2626, 0xf8fafc, 0x10b981].map((hex) =>
    m(new THREE.MeshStandardMaterial({ color: hex, roughness: 0.62, metalness: 0.05 })),
  );
  const phoneBodyMat = m(new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.28, metalness: 0.78 }));
  const phoneScreenMat = m(new THREE.MeshBasicMaterial({ map: phoneTex }));
  const chartTabletMat = m(new THREE.MeshBasicMaterial({ map: chartTex }));
  const marketsTabletMat = m(new THREE.MeshBasicMaterial({ map: marketsTex }));
  const clipboardMat = m(new THREE.MeshStandardMaterial({ color: 0x7c4a21, roughness: 0.65, metalness: 0.08 }));
  const clipboardPaperMat = m(new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.85 }));
  const batonMat = m(new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.42, metalness: 0.65 }));
  const batonTipMat = m(
    new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x38bdf8,
      emissiveIntensity: 1.6,
      roughness: 0.2,
    }),
  );
  const chromeToolMat = m(new THREE.MeshStandardMaterial({ color: 0xdbe3ee, roughness: 0.2, metalness: 0.94 }));
  const coffeeCupMat = m(new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.55, metalness: 0.05 }));

  return {
    geos,
    mats,
    textures,
    shadowPlane: g(new THREE.PlaneGeometry(1.18, 1.18)),
    // Sculpted Realistic Robot Chassis Geometries
    robotPelvisGeo: g(new RoundedBoxGeometry(0.42, 0.16, 0.25, 3, 0.04)),
    robotAbdomenGeo: g(new THREE.CylinderGeometry(0.16, 0.145, 0.24, 12)),
    robotChestGeo: g(new RoundedBoxGeometry(0.52, 0.38, 0.3, 4, 0.075)),
    robotChestPlateGeo: g(new RoundedBoxGeometry(0.38, 0.26, 0.08, 3, 0.03)),
    robotCollarGeo: g(new THREE.TorusGeometry(0.135, 0.028, 8, 18)),
    robotBackPackGeo: g(new RoundedBoxGeometry(0.34, 0.34, 0.14, 3, 0.04)),
    robotCoreRingGeo: g(new THREE.TorusGeometry(0.068, 0.015, 8, 18)),
    robotCoreLensGeo: g(new THREE.CylinderGeometry(0.054, 0.054, 0.03, 16)),
    robotHeadDomeGeo: g(new THREE.SphereGeometry(0.155, 16, 14)),
    robotJawGeo: g(new RoundedBoxGeometry(0.21, 0.11, 0.2, 3, 0.035)),
    robotVisorCurveGeo: g(
      new THREE.CylinderGeometry(0.16, 0.155, 0.105, 16, 1, false, -Math.PI * 0.38, Math.PI * 0.76),
    ),
    robotEyeDotGeo: g(new THREE.SphereGeometry(0.022, 8, 8)),
    robotVisorBarGeo: g(new RoundedBoxGeometry(0.16, 0.022, 0.022, 2, 0.008)),
    robotEarPodGeo: g(new THREE.CylinderGeometry(0.052, 0.046, 0.045, 12)),
    robotAntennaGeo: g(new THREE.CylinderGeometry(0.008, 0.013, 0.12, 6)),
    robotPauldronGeo: g(new THREE.SphereGeometry(0.115, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.65)),
    robotLimbUpperGeo: g(new THREE.CapsuleGeometry(0.058, 0.22, 6, 10)),
    robotLimbLowerGeo: g(new THREE.CapsuleGeometry(0.05, 0.22, 6, 10)),
    robotJointRingGeo: g(new THREE.TorusGeometry(0.056, 0.012, 6, 14)),
    robotThighGeo: g(new THREE.CapsuleGeometry(0.084, 0.28, 6, 10)),
    robotShinGeo: g(new THREE.CapsuleGeometry(0.068, 0.3, 6, 10)),
    robotFootBaseGeo: g(new RoundedBoxGeometry(0.16, 0.075, 0.22, 2, 0.02)),
    robotFootToeGeo: g(new RoundedBoxGeometry(0.15, 0.058, 0.13, 2, 0.02)),
    robotHandPalmGeo: g(new RoundedBoxGeometry(0.078, 0.1, 0.055, 2, 0.018)),
    // Human Geometries
    pelvisHumanGeo: g(new RoundedBoxGeometry(0.4, 0.15, 0.23, 2, 0.035)),
    torsoHumanGeo: g(new RoundedBoxGeometry(0.45, 0.56, 0.24, 3, 0.05)),
    neckGeo: g(new THREE.CylinderGeometry(0.062, 0.074, 0.11, 10)),
    headHumanGeo: g(new THREE.SphereGeometry(0.145, 14, 12)),
    hairCapGeo: g(new THREE.SphereGeometry(0.155, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.58)),
    humanUpperArmGeo: g(new THREE.CapsuleGeometry(0.054, 0.22, 5, 10)),
    humanForearmGeo: g(new THREE.CapsuleGeometry(0.045, 0.21, 5, 10)),
    humanThighGeo: g(new THREE.CapsuleGeometry(0.078, 0.28, 5, 10)),
    humanShinGeo: g(new THREE.CapsuleGeometry(0.06, 0.3, 5, 10)),
    handGeo: g(new THREE.SphereGeometry(0.05, 8, 8)),
    shoeGeo: g(new RoundedBoxGeometry(0.14, 0.08, 0.26, 2, 0.022)),
    // Accessories & Handheld Props
    capCrownGeo: g(new THREE.CylinderGeometry(0.152, 0.155, 0.09, 14)),
    capBrimGeo: g(new RoundedBoxGeometry(0.22, 0.025, 0.16, 2, 0.008)),
    hardHatGeo: g(new THREE.SphereGeometry(0.172, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.55)),
    hardHatRimGeo: g(new THREE.CylinderGeometry(0.195, 0.2, 0.025, 16)),
    tieGeo: g(new THREE.BoxGeometry(0.055, 0.35, 0.028)),
    badgeGeo: g(new THREE.BoxGeometry(0.06, 0.06, 0.025)),
    vestGeo: g(new RoundedBoxGeometry(0.5, 0.42, 0.28, 2, 0.04)),
    broomHandleGeo: g(new THREE.CylinderGeometry(0.022, 0.022, 1.55, 8)),
    broomHeadGeo: g(new RoundedBoxGeometry(0.36, 0.07, 0.08, 2, 0.015)),
    broomBristleGeo: g(new THREE.BoxGeometry(0.42, 0.2, 0.09)),
    folderGeo: g(new THREE.BoxGeometry(0.34, 0.042, 0.25)),
    phoneBodyGeo: g(new RoundedBoxGeometry(0.092, 0.168, 0.018, 2, 0.006)),
    phoneScreenGeo: g(new THREE.PlaneGeometry(0.078, 0.145)),
    tabletBodyGeo: g(new RoundedBoxGeometry(0.46, 0.3, 0.024, 2, 0.008)),
    tabletScreenGeo: g(new THREE.PlaneGeometry(0.42, 0.26)),
    clipboardGeo: g(new THREE.BoxGeometry(0.24, 0.32, 0.02)),
    batonGeo: g(new THREE.CylinderGeometry(0.024, 0.028, 0.46, 8)),
    wrenchShaftGeo: g(new THREE.BoxGeometry(0.04, 0.34, 0.02)),
    wrenchHeadGeo: g(new THREE.TorusGeometry(0.055, 0.018, 6, 12, Math.PI * 1.45)),
    coffeeCupGeo: g(new THREE.CylinderGeometry(0.046, 0.036, 0.11, 10)),
    // Materials
    shadowMat,
    skinMats,
    hairMats,
    eyeMat,
    suitDarkMat,
    shirtWhiteMat,
    tieRedMat,
    tieGoldMat,
    securityNavyMat,
    securityVestMat,
    badgeGoldMat,
    cleanerTealMat,
    hiVisOrangeMat,
    hardHatYellowMat,
    denimMat,
    shoeDarkMat,
    casualOutfitMats,
    robotPalettes,
    robotCarbonMat,
    robotChromeMat,
    robotVisorMat,
    woodHandleMat,
    broomStrawMat,
    folderMats,
    phoneBodyMat,
    phoneScreenMat,
    chartTabletMat,
    marketsTabletMat,
    clipboardMat,
    clipboardPaperMat,
    batonMat,
    batonTipMat,
    chromeToolMat,
    coffeeCupMat,
  };
}

/**
 * Builds a high-craft sculpted multi-color Humanoid Robot OR realistic articulated Human
 * grounded cleanly at y = 0 with role uniform, headgear, and handheld interactive props.
 */
function buildArticulatedCharacter(
  res: SharedCharacterResources,
  placement: CommunityActorPlacement,
  worldScale: number,
  floorY: number,
): ArticulatedRig {
  const root = new THREE.Group();
  const s = (placement.scale ?? 1.0) * worldScale;
  const idx = Math.abs(placement.colorIndex);
  const isRobot = placement.species === 'robot';
  const role = placement.role;

  // Ground contact shadow
  const shadow = new THREE.Mesh(res.shadowPlane, res.shadowMat);
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.018;
  shadow.scale.setScalar(s);
  root.add(shadow);

  const hips = new THREE.Group();
  hips.position.y = 0.99 * s;
  hips.scale.setScalar(s);
  root.add(hips);

  const rPal = res.robotPalettes[idx % res.robotPalettes.length];
  const skinMat = res.skinMats[idx % res.skinMats.length];
  const hairMat = res.hairMats[(idx + 1) % res.hairMats.length];

  let torsoMat: THREE.Material = rPal.shell;
  let sleeveMat: THREE.Material = rPal.shell;
  let pantsMat: THREE.Material = rPal.shell;
  let handMat: THREE.Material = res.robotCarbonMat;

  if (!isRobot) {
    handMat = skinMat;
    switch (role) {
      case 'manager':
        torsoMat = res.suitDarkMat;
        sleeveMat = res.suitDarkMat;
        pantsMat = res.suitDarkMat;
        break;
      case 'security':
        torsoMat = res.securityNavyMat;
        sleeveMat = res.securityNavyMat;
        pantsMat = res.securityNavyMat;
        break;
      case 'sweeper':
        torsoMat = res.cleanerTealMat;
        sleeveMat = res.cleanerTealMat;
        pantsMat = res.denimMat;
        break;
      case 'mechanic':
        torsoMat = res.denimMat;
        sleeveMat = res.denimMat;
        pantsMat = res.denimMat;
        break;
      default:
        torsoMat = res.casualOutfitMats[idx % res.casualOutfitMats.length];
        sleeveMat = torsoMat;
        pantsMat = idx % 2 === 0 ? res.suitDarkMat : res.denimMat;
        break;
    }
  }

  // Pelvis
  const pelvis = new THREE.Mesh(
    isRobot ? res.robotPelvisGeo : res.pelvisHumanGeo,
    isRobot ? res.robotCarbonMat : pantsMat,
  );
  hips.add(pelvis);

  if (isRobot) {
    // Sleek armored hip guard plates
    const hipArmor = new THREE.Mesh(res.robotPelvisGeo, rPal.secondary);
    hipArmor.scale.set(1.04, 0.56, 1.06);
    hipArmor.position.y = 0.02;
    hips.add(hipArmor);
  }

  // Articulated Legs
  const buildLeg = (side: -1 | 1) => {
    const hipJoint = new THREE.Group();
    hipJoint.position.set(side * 0.14, -0.06, 0);
    hips.add(hipJoint);

    if (isRobot) {
      const hipRing = new THREE.Mesh(res.robotJointRingGeo, res.robotChromeMat);
      hipRing.rotation.y = Math.PI / 2;
      hipJoint.add(hipRing);

      const thigh = new THREE.Mesh(res.robotThighGeo, rPal.shell);
      thigh.position.y = -0.22;
      hipJoint.add(thigh);

      const kneeJoint = new THREE.Group();
      kneeJoint.position.y = -0.45;
      hipJoint.add(kneeJoint);

      const kneeCap = new THREE.Mesh(res.robotJointRingGeo, rPal.accent);
      kneeCap.rotation.y = Math.PI / 2;
      kneeCap.scale.setScalar(1.25);
      kneeJoint.add(kneeCap);

      const shin = new THREE.Mesh(res.robotShinGeo, rPal.secondary);
      shin.position.y = -0.22;
      kneeJoint.add(shin);

      // Glowing ankle actuator ring + sculpted 2-part foot
      const ankleRing = new THREE.Mesh(res.robotJointRingGeo, rPal.led);
      ankleRing.rotation.x = Math.PI / 2;
      ankleRing.position.y = -0.41;
      kneeJoint.add(ankleRing);

      const heel = new THREE.Mesh(res.robotFootBaseGeo, res.robotCarbonMat);
      heel.position.set(0, -0.445, 0.02);
      kneeJoint.add(heel);

      const toe = new THREE.Mesh(res.robotFootToeGeo, rPal.shell);
      toe.position.set(0, -0.452, 0.145);
      kneeJoint.add(toe);

      return { hipJoint, kneeJoint };
    } else {
      const thigh = new THREE.Mesh(res.humanThighGeo, pantsMat);
      thigh.position.y = -0.22;
      hipJoint.add(thigh);

      const kneeJoint = new THREE.Group();
      kneeJoint.position.y = -0.45;
      hipJoint.add(kneeJoint);

      const shin = new THREE.Mesh(res.humanShinGeo, pantsMat);
      shin.position.y = -0.22;
      kneeJoint.add(shin);

      const shoe = new THREE.Mesh(res.shoeGeo, res.shoeDarkMat);
      shoe.position.set(0, -0.445, 0.055);
      kneeJoint.add(shoe);

      return { hipJoint, kneeJoint };
    }
  };

  const leftLeg = buildLeg(-1);
  const rightLeg = buildLeg(1);

  // Torso
  const torso = new THREE.Group();
  torso.position.y = 0.08;
  hips.add(torso);

  let chestCore: THREE.Mesh | undefined;

  if (isRobot) {
    // Tapered dark carbon mechanical abdomen + sculpted armored chest carapace
    const abdomen = new THREE.Mesh(res.robotAbdomenGeo, res.robotCarbonMat);
    abdomen.position.y = 0.13;
    torso.add(abdomen);

    const chest = new THREE.Mesh(res.robotChestGeo, rPal.shell);
    chest.position.y = 0.39;
    torso.add(chest);

    const frontPlate = new THREE.Mesh(res.robotChestPlateGeo, rPal.secondary);
    frontPlate.position.set(0, 0.4, 0.13);
    torso.add(frontPlate);

    // Glowing holographic arc/reactor core on chest!
    const coreRing = new THREE.Mesh(res.robotCoreRingGeo, rPal.accent);
    coreRing.position.set(0, 0.42, 0.172);
    torso.add(coreRing);

    chestCore = new THREE.Mesh(res.robotCoreLensGeo, rPal.led);
    chestCore.rotation.x = Math.PI / 2;
    chestCore.position.set(0, 0.42, 0.17);
    torso.add(chestCore);

    // Metallic neck collar ring & sculpted power backpack
    const collar = new THREE.Mesh(res.robotCollarGeo, res.robotChromeMat);
    collar.rotation.x = Math.PI / 2;
    collar.position.y = 0.59;
    torso.add(collar);

    const pack = new THREE.Mesh(res.robotBackPackGeo, rPal.secondary);
    pack.position.set(0, 0.39, -0.18);
    torso.add(pack);

    // Glowing back spine LED strip
    const spineLed = new THREE.Mesh(res.robotVisorBarGeo, rPal.led);
    spineLed.rotation.z = Math.PI / 2;
    spineLed.scale.set(1.3, 1.0, 1.0);
    spineLed.position.set(0, 0.39, -0.255);
    torso.add(spineLed);

    if (role === 'manager') {
      const tie = new THREE.Mesh(res.tieGeo, res.tieGoldMat);
      tie.scale.set(0.95, 0.85, 1.0);
      tie.position.set(0, 0.3, 0.175);
      torso.add(tie);
    } else if (role === 'security') {
      const badge = new THREE.Mesh(res.badgeGeo, res.badgeGoldMat);
      badge.position.set(0.15, 0.47, 0.176);
      torso.add(badge);
    } else if (role === 'mechanic') {
      const vest = new THREE.Mesh(res.vestGeo, res.hiVisOrangeMat);
      vest.scale.set(1.06, 0.86, 1.14);
      vest.position.set(0, 0.38, 0);
      torso.add(vest);
    }
  } else {
    const chest = new THREE.Mesh(res.torsoHumanGeo, torsoMat);
    chest.position.y = 0.29;
    torso.add(chest);

    if (role === 'manager' || role === 'trader' || role === 'file-carrier') {
      const shirtStrip = new THREE.Mesh(res.tieGeo, res.shirtWhiteMat);
      shirtStrip.scale.set(2.2, 1.15, 0.7);
      shirtStrip.position.set(0, 0.33, 0.115);
      torso.add(shirtStrip);

      const tie = new THREE.Mesh(res.tieGeo, role === 'manager' ? res.tieGoldMat : res.tieRedMat);
      tie.position.set(0, 0.3, 0.128);
      torso.add(tie);
    } else if (role === 'security') {
      const vest = new THREE.Mesh(res.vestGeo, res.securityVestMat);
      vest.position.set(0, 0.28, 0);
      torso.add(vest);
      const badge = new THREE.Mesh(res.badgeGeo, res.badgeGoldMat);
      badge.position.set(0.13, 0.41, 0.148);
      torso.add(badge);
    } else if (role === 'mechanic') {
      const vest = new THREE.Mesh(res.vestGeo, res.hiVisOrangeMat);
      vest.position.set(0, 0.28, 0);
      torso.add(vest);
    }
  }

  // Neck + Sculpted Head
  const neck = new THREE.Mesh(res.neckGeo, isRobot ? res.robotCarbonMat : skinMat);
  neck.position.y = 0.63;
  torso.add(neck);

  const head = new THREE.Group();
  head.position.y = 0.78;
  torso.add(head);

  let visorEyeLeft: THREE.Mesh | undefined;
  let visorEyeRight: THREE.Mesh | undefined;
  let visorBar: THREE.Mesh | undefined;

  if (isRobot) {
    // Sleek aerodynamic domed humanoid helmet + chin guard + curved glass visor + expressive glowing eyes!
    const dome = new THREE.Mesh(res.robotHeadDomeGeo, rPal.shell);
    dome.scale.set(0.96, 1.04, 1.02);
    head.add(dome);

    const jaw = new THREE.Mesh(res.robotJawGeo, rPal.secondary);
    jaw.position.set(0, -0.075, 0.025);
    head.add(jaw);

    const visor = new THREE.Mesh(res.robotVisorCurveGeo, res.robotVisorMat);
    visor.position.set(0, 0.015, 0.008);
    head.add(visor);

    // Expressive dual glowing optical robot eyes + subtle scanner bar inside the curved visor
    visorEyeLeft = new THREE.Mesh(res.robotEyeDotGeo, rPal.led);
    visorEyeLeft.position.set(-0.056, 0.022, 0.156);
    head.add(visorEyeLeft);

    visorEyeRight = new THREE.Mesh(res.robotEyeDotGeo, rPal.led);
    visorEyeRight.position.set(0.056, 0.022, 0.156);
    head.add(visorEyeRight);

    visorBar = new THREE.Mesh(res.robotVisorBarGeo, rPal.led);
    visorBar.scale.set(0.55, 0.65, 0.8);
    visorBar.position.set(0, -0.025, 0.156);
    head.add(visorBar);

    // Dual sculpted ear sensor pods + communication micro-antenna
    for (const side of [-1, 1] as const) {
      const ear = new THREE.Mesh(res.robotEarPodGeo, rPal.accent);
      ear.rotation.z = Math.PI / 2;
      ear.position.set(side * 0.155, 0.01, -0.01);
      head.add(ear);
    }
    const antenna = new THREE.Mesh(res.robotAntennaGeo, res.robotChromeMat);
    antenna.position.set(0.145, 0.12, -0.02);
    antenna.rotation.z = -0.15;
    head.add(antenna);
  } else {
    const skull = new THREE.Mesh(res.headHumanGeo, skinMat);
    head.add(skull);

    for (const ex of [-0.048, 0.048]) {
      const eye = new THREE.Mesh(res.robotEyeDotGeo, res.eyeMat);
      eye.scale.set(0.75, 0.75, 0.6);
      eye.position.set(ex, 0.02, 0.134);
      head.add(eye);
    }

    if (role !== 'mechanic') {
      const hair = new THREE.Mesh(res.hairCapGeo, hairMat);
      hair.position.set(0, 0.02, -0.01);
      head.add(hair);
    }
  }

  // Role Headgear
  if (role === 'security') {
    const crown = new THREE.Mesh(res.capCrownGeo, res.securityNavyMat);
    crown.position.y = isRobot ? 0.15 : 0.13;
    head.add(crown);
    const brim = new THREE.Mesh(res.capBrimGeo, res.securityVestMat);
    brim.position.set(0, isRobot ? 0.115 : 0.095, 0.11);
    head.add(brim);
    const capBadge = new THREE.Mesh(res.badgeGeo, res.badgeGoldMat);
    capBadge.scale.setScalar(0.65);
    capBadge.position.set(0, isRobot ? 0.155 : 0.135, 0.155);
    head.add(capBadge);
  } else if (role === 'mechanic') {
    const hat = new THREE.Mesh(res.hardHatGeo, res.hardHatYellowMat);
    hat.position.y = isRobot ? 0.11 : 0.08;
    head.add(hat);
    const rim = new THREE.Mesh(res.hardHatRimGeo, res.hardHatYellowMat);
    rim.position.y = isRobot ? 0.11 : 0.085;
    head.add(rim);
  }

  // Articulated Arms
  const buildArm = (side: -1 | 1) => {
    const shoulder = new THREE.Group();
    shoulder.position.set(side * (isRobot ? 0.33 : 0.295), 0.51, 0);
    torso.add(shoulder);

    if (isRobot) {
      // Sculpted armored shoulder pauldron + glowing joint trim!
      const pauldron = new THREE.Mesh(res.robotPauldronGeo, rPal.accent);
      pauldron.position.set(side * 0.02, 0.02, 0);
      pauldron.rotation.z = -side * 0.35;
      shoulder.add(pauldron);

      const upperArm = new THREE.Mesh(res.robotLimbUpperGeo, rPal.shell);
      upperArm.position.y = -0.17;
      shoulder.add(upperArm);

      const elbow = new THREE.Group();
      elbow.position.y = -0.34;
      shoulder.add(elbow);

      const elbowRing = new THREE.Mesh(res.robotJointRingGeo, res.robotChromeMat);
      elbowRing.rotation.y = Math.PI / 2;
      elbow.add(elbowRing);

      const forearm = new THREE.Mesh(res.robotLimbLowerGeo, rPal.secondary);
      forearm.position.y = -0.16;
      elbow.add(forearm);

      const wristLed = new THREE.Mesh(res.robotJointRingGeo, rPal.led);
      wristLed.rotation.x = Math.PI / 2;
      wristLed.scale.setScalar(0.82);
      wristLed.position.y = -0.29;
      elbow.add(wristLed);

      const hand = new THREE.Mesh(res.robotHandPalmGeo, res.robotCarbonMat);
      hand.position.y = -0.345;
      elbow.add(hand);

      return { shoulder, elbow, hand };
    } else {
      const upperArm = new THREE.Mesh(res.humanUpperArmGeo, sleeveMat);
      upperArm.position.y = -0.17;
      shoulder.add(upperArm);

      const elbow = new THREE.Group();
      elbow.position.y = -0.34;
      shoulder.add(elbow);

      const forearm = new THREE.Mesh(res.humanForearmGeo, sleeveMat);
      forearm.position.y = -0.16;
      elbow.add(forearm);

      const hand = new THREE.Mesh(res.handGeo, handMat);
      hand.position.y = -0.33;
      elbow.add(hand);

      return { shoulder, elbow, hand };
    }
  };

  const leftArm = buildArm(-1);
  const rightArm = buildArm(1);

  // Handheld Role Props (strictly carried by actors — zero room furniture!)
  let propGroup: THREE.Group | undefined;

  if (role === 'sweeper') {
    propGroup = new THREE.Group();
    propGroup.position.set(0, 0.55, 0.45);
    const handle = new THREE.Mesh(res.broomHandleGeo, res.woodHandleMat);
    handle.position.y = 0.25;
    propGroup.add(handle);
    const bHead = new THREE.Mesh(res.broomHeadGeo, res.cleanerTealMat);
    bHead.position.y = -0.5;
    propGroup.add(bHead);
    const bristles = new THREE.Mesh(res.broomBristleGeo, res.broomStrawMat);
    bristles.position.y = -0.62;
    propGroup.add(bristles);
    torso.add(propGroup);
  } else if (role === 'file-carrier') {
    propGroup = new THREE.Group();
    propGroup.position.set(0, 0.22, 0.31);
    for (let f = 0; f < 5; f++) {
      const folder = new THREE.Mesh(res.folderGeo, res.folderMats[(idx + f) % res.folderMats.length]);
      folder.position.set(f % 2 === 0 ? -0.015 : 0.015, f * 0.044, (f - 2) * 0.008);
      folder.rotation.y = (f - 2) * 0.05;
      propGroup.add(folder);
    }
    torso.add(propGroup);
  } else if (role === 'phone-user' || (role === 'seated' && !isRobot)) {
    const phone = new THREE.Group();
    phone.position.set(0, -0.36, 0.07);
    phone.rotation.set(-0.65, 0.15, 0);
    const body = new THREE.Mesh(res.phoneBodyGeo, res.phoneBodyMat);
    phone.add(body);
    const screen = new THREE.Mesh(res.phoneScreenGeo, res.phoneScreenMat);
    screen.position.z = 0.011;
    phone.add(screen);
    leftArm.elbow.add(phone);
    propGroup = phone;
  } else if (role === 'trader') {
    // Sleek handheld glowing live BTC/USDT trading tablet (zero extra desk furniture!)
    const tablet = new THREE.Group();
    tablet.position.set(0.04, -0.34, 0.14);
    tablet.rotation.set(-0.72, 0.18, 0);
    const frame = new THREE.Mesh(res.tabletBodyGeo, res.phoneBodyMat);
    tablet.add(frame);
    const screen = new THREE.Mesh(
      res.tabletScreenGeo,
      idx % 2 === 0 ? res.chartTabletMat : res.marketsTabletMat,
    );
    screen.position.z = 0.014;
    tablet.add(screen);
    leftArm.elbow.add(tablet);
    propGroup = tablet;
  } else if (role === 'manager') {
    const clip = new THREE.Group();
    clip.position.set(0.02, -0.34, 0.1);
    clip.rotation.set(-0.75, 0.25, 0);
    const board = new THREE.Mesh(res.clipboardGeo, res.clipboardMat);
    clip.add(board);
    const paper = new THREE.Mesh(res.clipboardGeo, res.clipboardPaperMat);
    paper.scale.set(0.84, 0.84, 0.4);
    paper.position.z = 0.012;
    clip.add(paper);
    leftArm.elbow.add(clip);
    propGroup = clip;
  } else if (role === 'security') {
    const baton = new THREE.Group();
    baton.position.set(0, -0.35, 0.14);
    baton.rotation.x = Math.PI * 0.42;
    const shaft = new THREE.Mesh(res.batonGeo, res.batonMat);
    baton.add(shaft);
    const tip = new THREE.Mesh(res.batonGeo, res.batonTipMat);
    tip.scale.set(0.95, 0.25, 0.95);
    tip.position.y = 0.22;
    baton.add(tip);
    rightArm.elbow.add(baton);
    propGroup = baton;
  } else if (role === 'mechanic') {
    const wrench = new THREE.Group();
    wrench.position.set(0, -0.35, 0.12);
    wrench.rotation.x = Math.PI * 0.48;
    const shaft = new THREE.Mesh(res.wrenchShaftGeo, res.chromeToolMat);
    wrench.add(shaft);
    const jaw = new THREE.Mesh(res.wrenchHeadGeo, res.chromeToolMat);
    jaw.position.y = 0.19;
    wrench.add(jaw);
    rightArm.elbow.add(wrench);
    propGroup = wrench;
  } else if (role === 'enjoying' && !isRobot) {
    const cup = new THREE.Mesh(res.coffeeCupGeo, res.coffeeCupMat);
    cup.position.set(0, -0.35, 0.06);
    leftArm.elbow.add(cup);
  }

  let curve: THREE.CatmullRomCurve3 | undefined;
  if (placement.path && placement.path.length >= 3) {
    curve = new THREE.CatmullRomCurve3(
      placement.path.map(([px, pz]) => new THREE.Vector3(px, floorY, pz)),
      true,
      'catmullrom',
      0.5,
    );
  }

  root.position.set(placement.position[0], floorY, placement.position[1]);
  root.rotation.y = placement.yaw ?? 0;

  return {
    root,
    hips,
    torso,
    head,
    leftHip: leftLeg.hipJoint,
    leftKnee: leftLeg.kneeJoint,
    rightHip: rightLeg.hipJoint,
    rightKnee: rightLeg.kneeJoint,
    leftShoulder: leftArm.shoulder,
    leftElbow: leftArm.elbow,
    rightShoulder: rightArm.shoulder,
    rightElbow: rightArm.elbow,
    propGroup,
    visorEyeLeft,
    visorEyeRight,
    visorBar,
    chestCore,
    species: placement.species,
    role,
    phaseOffset: placement.phaseOffset,
    baseScale: s,
    baseY: floorY,
    curve,
    speed: placement.speed ?? (role === 'runner' ? 0.085 : 0.036),
    homeX: placement.position[0],
    homeZ: placement.position[1],
    homeYaw: placement.yaw ?? 0,
  };
}

// ---------------------------------------------------------------------------
// Pure Actor-Only Layout Generators (ZERO added kiosks/desks/cabinets/benches)
// ---------------------------------------------------------------------------
function createPlazaProfile(opts: {
  cx?: number;
  cz?: number;
  ringR: number;
  outerR: number;
  actorScale?: number;
  colorShift?: number;
}): WorldEcosystemProfile {
  const cx = opts.cx ?? 0;
  const cz = opts.cz ?? 0;
  const r = opts.ringR;
  const o = opts.outerR;
  const cs = opts.colorShift ?? 0;

  const walkLoop: Array<[number, number]> = [
    [cx - r, cz + r * 0.68],
    [cx + r * 0.15, cz + r * 0.96],
    [cx + r, cz + r * 0.55],
    [cx + r * 0.95, cz - r * 0.55],
    [cx, cz - r * 0.88],
    [cx - r * 0.95, cz - r * 0.55],
  ];
  const runnerLoop: Array<[number, number]> = [
    [cx - o, cz + o * 0.52],
    [cx - o * 0.2, cz + o * 0.86],
    [cx + o * 0.72, cz + o * 0.72],
    [cx + o, cz - o * 0.15],
    [cx + o * 0.45, cz - o * 0.78],
    [cx - o * 0.68, cz - o * 0.65],
  ];
  const patrolLoop: Array<[number, number]> = [
    [cx - o * 0.78, cz + o * 0.76],
    [cx + o * 0.78, cz + o * 0.76],
    [cx + o * 0.88, cz + r * 0.12],
    [cx - o * 0.88, cz + r * 0.12],
  ];

  const actors: CommunityActorPlacement[] = [
    // 1. Managers (Human + Obsidian/Gold Executive Robot)
    { species: 'human', role: 'manager', colorIndex: 0 + cs, position: [cx - r * 0.62, cz + r * 0.88], yaw: 0.48, phaseOffset: 0.2 },
    { species: 'robot', role: 'manager', colorIndex: 1 + cs, position: [cx - r * 0.46, cz + r * 0.82], yaw: -2.45, phaseOffset: 1.1 },
    // 2. Security Guards (Patrolling Human Guard + Royal Cobalt Security Robot)
    { species: 'human', role: 'security', colorIndex: 2 + cs, position: [cx - o * 0.6, cz + o * 0.74], path: patrolLoop, speed: 0.024, phaseOffset: 0.0 },
    { species: 'robot', role: 'security', colorIndex: 2 + cs, position: [cx + r * 0.72, cz + r * 0.82], yaw: -0.55, phaseOffset: 2.3 },
    // 3. Sweepers / Cleaners with animated brooms! (Human + Emerald Robot)
    { species: 'human', role: 'sweeper', colorIndex: 3 + cs, position: [cx + r * 0.34, cz + r * 0.92], yaw: -0.35, phaseOffset: 0.7 },
    { species: 'robot', role: 'sweeper', colorIndex: 3 + cs, position: [cx - r * 0.92, cz + r * 0.35], yaw: 1.1, phaseOffset: 2.8 },
    // 4. File Carriers walking briskly with colorful stacked folders (Human + Pearl-White/Cyan Robot)
    { species: 'human', role: 'file-carrier', colorIndex: 1 + cs, position: [cx - r * 0.5, cz + r * 0.5], path: walkLoop, speed: 0.036, phaseOffset: 0.14 },
    { species: 'robot', role: 'file-carrier', colorIndex: 0 + cs, position: [cx + r * 0.5, cz - r * 0.4], path: walkLoop, speed: 0.034, phaseOffset: 0.62 },
    // 5. Mobile Phone Users checking live crypto prices (Walking Human + Amethyst-Violet Robot)
    { species: 'human', role: 'phone-user', colorIndex: 4 + cs, position: [cx + r * 0.2, cz + r * 0.8], path: walkLoop, speed: 0.028, phaseOffset: 0.38 },
    { species: 'robot', role: 'phone-user', colorIndex: 6 + cs, position: [cx + r * 0.12, cz + r * 1.02], yaw: 0.18, phaseOffset: 1.9 },
    // 6. Fast Runners zipping along clear walkways (Human + Crimson-Ruby Robot + Arctic-Teal Robot)
    { species: 'human', role: 'runner', colorIndex: 2 + cs, position: [cx - o, cz + o * 0.5], path: runnerLoop, speed: 0.068, phaseOffset: 0.05 },
    { species: 'robot', role: 'runner', colorIndex: 4 + cs, position: [cx + o, cz - o * 0.2], path: runnerLoop, speed: 0.074, phaseOffset: 0.52 },
    { species: 'robot', role: 'runner', colorIndex: 8 + cs, position: [cx, cz - o * 0.6], path: runnerLoop, speed: 0.062, phaseOffset: 0.82 },
    // 7. Active Live-Chart Tablet Traders (Human + Multi-Color Robots trading side-by-side — zero extra desks!)
    { species: 'human', role: 'trader', colorIndex: 1 + cs, position: [cx - o * 0.76, cz + r * 0.24], yaw: 0.72, phaseOffset: 0.6 },
    { species: 'robot', role: 'trader', colorIndex: 9 + cs, position: [cx - o * 0.66, cz + r * 0.14], yaw: 0.45, phaseOffset: 1.8 },
    { species: 'human', role: 'trader', colorIndex: 4 + cs, position: [cx + o * 0.76, cz + r * 0.18], yaw: -0.72, phaseOffset: 1.2 },
    { species: 'robot', role: 'trader', colorIndex: 6 + cs, position: [cx + o * 0.66, cz + r * 0.08], yaw: -0.45, phaseOffset: 2.6 },
    // 8. Mechanics / Engineers (Human in Hard Hat + Solar-Orange Engineer Robot calibrating together with wrenches!)
    { species: 'human', role: 'mechanic', colorIndex: 3 + cs, position: [cx - o * 0.66, cz + o * 0.62], yaw: 0.65, phaseOffset: 0.3 },
    { species: 'robot', role: 'mechanic', colorIndex: 5 + cs, position: [cx - o * 0.55, cz + o * 0.56], yaw: -2.4, phaseOffset: 1.7 },
    // 9. Friendly Socializing & Enjoying Pairs (Waving, chatting & cheering together!)
    { species: 'human', role: 'enjoying', colorIndex: 0 + cs, position: [cx + r * 0.88, cz + r * 0.44], yaw: -1.2, phaseOffset: 0.4 },
    { species: 'robot', role: 'enjoying', colorIndex: 7 + cs, position: [cx + r * 0.74, cz + r * 0.36], yaw: 1.85, phaseOffset: 1.6 },
    { species: 'human', role: 'enjoying', colorIndex: 3 + cs, position: [cx - r * 0.18, cz + r * 1.04], yaw: 0.3, phaseOffset: 2.5 },
    { species: 'robot', role: 'enjoying', colorIndex: 5 + cs, position: [cx - r * 0.02, cz + r * 0.99], yaw: -2.6, phaseOffset: 3.1 },
    // 10. Relaxing / Seated-Break Pair (Crouched/seated chill break checking phone & chatting — zero extra bench furniture!)
    { species: 'human', role: 'seated', colorIndex: 2 + cs, position: [cx + o * 0.52, cz + o * 0.72], yaw: -0.45, phaseOffset: 0.9 },
    { species: 'robot', role: 'seated', colorIndex: 3 + cs, position: [cx + o * 0.62, cz + o * 0.67], yaw: -0.75, phaseOffset: 2.2 },
  ];

  return {
    floorY: 0,
    actorScale: opts.actorScale ?? 1.0,
    actors,
  };
}

function createCorridorProfile(opts: {
  heroZ: number;
  midZ: number;
  laneX: number;
  actorScale?: number;
  colorShift?: number;
}): WorldEcosystemProfile {
  const hz = opts.heroZ;
  const mz = opts.midZ;
  const lx = opts.laneX;
  const cs = opts.colorShift ?? 0;

  const frontLoop: Array<[number, number]> = [
    [-lx * 0.95, hz + 3.2],
    [lx * 0.95, hz + 3.2],
    [lx * 1.05, hz - 5.2],
    [-lx * 1.05, hz - 5.2],
  ];
  const runnerBoulevard: Array<[number, number]> = [
    [-lx * 0.72, hz + 4.4],
    [-lx * 0.72, mz + 2.0],
    [lx * 0.72, mz + 2.0],
    [lx * 0.72, hz + 4.4],
  ];
  const patrolLoop: Array<[number, number]> = [
    [-lx * 1.1, hz + 1.8],
    [lx * 1.1, hz + 1.8],
    [lx * 1.1, hz - 1.2],
    [-lx * 1.1, hz - 1.2],
  ];

  return {
    floorY: 0,
    actorScale: opts.actorScale ?? 1.0,
    actors: [
      { species: 'human', role: 'manager', colorIndex: 0 + cs, position: [-lx * 0.58, hz + 2.4], yaw: 0.6, phaseOffset: 0.3 },
      { species: 'robot', role: 'manager', colorIndex: 1 + cs, position: [-lx * 0.35, hz + 2.1], yaw: -2.4, phaseOffset: 1.4 },
      { species: 'human', role: 'security', colorIndex: 2 + cs, position: [lx * 0.8, hz + 1.8], path: patrolLoop, speed: 0.025, phaseOffset: 0.1 },
      { species: 'robot', role: 'security', colorIndex: 2 + cs, position: [lx * 0.76, hz - 2.6], yaw: -0.7, phaseOffset: 2.1 },
      { species: 'human', role: 'sweeper', colorIndex: 3 + cs, position: [lx * 0.32, hz + 2.8], yaw: -0.4, phaseOffset: 0.8 },
      { species: 'robot', role: 'sweeper', colorIndex: 3 + cs, position: [-lx * 0.78, hz - 3.0], yaw: 0.85, phaseOffset: 2.5 },
      { species: 'human', role: 'file-carrier', colorIndex: 1 + cs, position: [-lx * 0.5, hz], path: frontLoop, speed: 0.036, phaseOffset: 0.18 },
      { species: 'robot', role: 'file-carrier', colorIndex: 0 + cs, position: [lx * 0.5, hz - 2], path: frontLoop, speed: 0.035, phaseOffset: 0.68 },
      { species: 'human', role: 'phone-user', colorIndex: 4 + cs, position: [0, hz + 2.6], path: frontLoop, speed: 0.027, phaseOffset: 0.42 },
      { species: 'robot', role: 'phone-user', colorIndex: 6 + cs, position: [lx * 0.12, hz + 3.4], yaw: 0.25, phaseOffset: 1.7 },
      { species: 'human', role: 'runner', colorIndex: 2 + cs, position: [-lx * 0.7, hz + 4], path: runnerBoulevard, speed: 0.055, phaseOffset: 0.05 },
      { species: 'robot', role: 'runner', colorIndex: 4 + cs, position: [lx * 0.7, mz + 2], path: runnerBoulevard, speed: 0.06, phaseOffset: 0.55 },
      { species: 'robot', role: 'runner', colorIndex: 8 + cs, position: [0, mz + 4], path: runnerBoulevard, speed: 0.052, phaseOffset: 0.82 },
      { species: 'human', role: 'trader', colorIndex: 1 + cs, position: [-lx * 1.12, hz - 0.6], yaw: 0.85, phaseOffset: 0.5 },
      { species: 'robot', role: 'trader', colorIndex: 9 + cs, position: [-lx * 0.96, hz - 1.1], yaw: 0.55, phaseOffset: 1.9 },
      { species: 'human', role: 'trader', colorIndex: 4 + cs, position: [lx * 1.12, hz - 1.4], yaw: -0.85, phaseOffset: 1.2 },
      { species: 'robot', role: 'trader', colorIndex: 6 + cs, position: [lx * 0.96, hz - 1.9], yaw: -0.55, phaseOffset: 2.7 },
      { species: 'human', role: 'mechanic', colorIndex: 3 + cs, position: [-lx * 1.05, hz + 3.4], yaw: 0.72, phaseOffset: 0.3 },
      { species: 'robot', role: 'mechanic', colorIndex: 5 + cs, position: [-lx * 0.86, hz + 3.2], yaw: -2.4, phaseOffset: 1.7 },
      { species: 'human', role: 'enjoying', colorIndex: 0 + cs, position: [lx * 0.54, hz + 0.8], yaw: -1.4, phaseOffset: 0.5 },
      { species: 'robot', role: 'enjoying', colorIndex: 7 + cs, position: [lx * 0.34, hz + 0.65], yaw: 1.7, phaseOffset: 1.8 },
      { species: 'human', role: 'enjoying', colorIndex: 3 + cs, position: [-lx * 0.38, mz + 3.2], yaw: 0.9, phaseOffset: 2.2 },
      { species: 'robot', role: 'enjoying', colorIndex: 5 + cs, position: [-lx * 0.18, mz + 3.0], yaw: -2.1, phaseOffset: 3.0 },
      { species: 'human', role: 'seated', colorIndex: 2 + cs, position: [lx * 0.86, hz + 3.8], yaw: -0.55, phaseOffset: 0.9 },
      { species: 'robot', role: 'seated', colorIndex: 3 + cs, position: [lx * 1.02, hz + 3.5], yaw: -0.85, phaseOffset: 2.1 },
    ],
  };
}

/**
 * Actor-only layout profiles for ALL 16 saved 3D worlds (zero extra structures/design changes).
 */
export const WORLD_ECOSYSTEM_PROFILES: Record<Experience3DDesignId, WorldEcosystemProfile> = {
  'world-11-live-btc-robot-exchange': createPlazaProfile({ cx: 0, cz: -1.5, ringR: 7.4, outerR: 11.4, actorScale: 1.0, colorShift: 0 }),
  'world-10-btc-crypto-ai-robot-trading': createPlazaProfile({ cx: 0, cz: -2.0, ringR: 7.2, outerR: 11.2, actorScale: 1.02, colorShift: 1 }),
  'world-09-all-crypto-tokens-trading': createPlazaProfile({ cx: 0, cz: -2.2, ringR: 6.4, outerR: 10.2, actorScale: 1.0, colorShift: 2 }),
  'world-08-btc-eth-forex-trading': createPlazaProfile({ cx: 0, cz: -2.5, ringR: 6.2, outerR: 9.8, actorScale: 1.0, colorShift: 3 }),
  'world-07-crypto-ai-robot-nexus': createPlazaProfile({ cx: 0, cz: -1.8, ringR: 6.8, outerR: 10.6, actorScale: 1.02, colorShift: 4 }),
  'world-06-crypto-data-trading': createPlazaProfile({ cx: 0, cz: 0.0, ringR: 6.8, outerR: 10.8, actorScale: 1.02, colorShift: 5 }),
  'world-05-crypto-trading-mining': createPlazaProfile({ cx: 3.5, cz: -4.2, ringR: 6.2, outerR: 9.8, actorScale: 1.02, colorShift: 6 }),
  'world-04-future-trading-city': createCorridorProfile({ heroZ: 12.5, midZ: -6.0, laneX: 6.2, actorScale: 1.15, colorShift: 7 }),
  'world-03-robotic-trading-floor': createPlazaProfile({ cx: 2.2, cz: -2.8, ringR: 6.2, outerR: 9.8, actorScale: 1.02, colorShift: 2 }),
  'intelligence-universe': createCorridorProfile({ heroZ: 4.5, midZ: -20.0, laneX: 4.8, actorScale: 0.92, colorShift: 1 }),
  'robotics-empire': createCorridorProfile({ heroZ: 4.2, midZ: -22.0, laneX: 5.2, actorScale: 0.96, colorShift: 3 }),
  'autonomous-trading-universe': createPlazaProfile({ cx: 0, cz: -2.8, ringR: 5.6, outerR: 8.8, actorScale: 0.96, colorShift: 4 }),
  'future-tech-metropolis': createPlazaProfile({ cx: 0, cz: 2.5, ringR: 7.5, outerR: 12.0, actorScale: 1.12, colorShift: 5 }),
  'services-universe': createCorridorProfile({ heroZ: 3.2, midZ: -18.0, laneX: 5.0, actorScale: 0.95, colorShift: 6 }),
  'web3-dimension': createCorridorProfile({ heroZ: 3.5, midZ: -20.0, laneX: 5.0, actorScale: 0.95, colorShift: 0 }),
  'ai-intelligence-lab': createCorridorProfile({ heroZ: 3.5, midZ: -20.0, laneX: 5.0, actorScale: 0.95, colorShift: 2 }),
};

/**
 * Instantiates ONLY sculpted multi-color humanoid robots + realistic humans performing all
 * workplace & friendly roles inside ANY of the 16 3D worlds without modifying any world design.
 */
export function createLivingCommunityEcosystem(params: {
  designId: Experience3DDesignId;
  maxAnisotropy: number;
  isSoftwareGl: boolean;
}): BuiltCommunityEcosystem {
  const { designId, maxAnisotropy, isSoftwareGl } = params;
  const profile =
    WORLD_ECOSYSTEM_PROFILES[designId] ||
    WORLD_ECOSYSTEM_PROFILES['world-11-live-btc-robot-exchange'];

  const root = new THREE.Group();
  root.name = `LivingCommunityActors_${designId}`;

  // Compact live handheld tablet textures for trader robots/humans (zero extra walls/kiosks!)
  const chartHandle: LiveExchangeTextureHandle = createRealTradingViewChartWall(maxAnisotropy);
  const marketsHandle: LiveExchangeTextureHandle = createRealMarketWatchMonitor(maxAnisotropy);

  const res = createSharedResources(chartHandle.texture, marketsHandle.texture);

  const rigs: ArticulatedRig[] = [];
  const roleSet = new Set<CommunityRole>();

  for (const placement of profile.actors) {
    const rig = buildArticulatedCharacter(res, placement, profile.actorScale, profile.floorY);
    root.add(rig.root);
    rigs.push(rig);
    roleSet.add(placement.role);
  }

  let lastTexUpdate = -10;
  const texMinInterval = isSoftwareGl ? 0.5 : 0.32;

  const update = (elapsed: number, _delta: number, market: LiveUniverseMarketSnapshot) => {
    if (elapsed - lastTexUpdate >= texMinInterval) {
      lastTexUpdate = elapsed;
      chartHandle.update(market, elapsed);
      marketsHandle.update(market, elapsed);
    }

    for (let i = 0; i < rigs.length; i++) {
      const rig = rigs[i];
      const t = elapsed + rig.phaseOffset * 2.1;
      const s = rig.baseScale;

      // Expressive robot optical visor eyes blink/scan + subtle chest core heartbeat
      if (rig.visorEyeLeft && rig.visorEyeRight) {
        const blink = Math.sin(t * 0.9) > 0.97 ? 0.2 : 1.0;
        rig.visorEyeLeft.scale.y = blink;
        rig.visorEyeRight.scale.y = blink;
      }
      if (rig.visorBar) {
        rig.visorBar.position.x = Math.sin(t * 2.8) * 0.02;
      }

      if (rig.curve) {
        const u = ((elapsed * rig.speed + rig.phaseOffset) % 1 + 1) % 1;
        const uAhead = (u + 0.008) % 1;
        rig.curve.getPointAt(u, _ptPos);
        rig.curve.getPointAt(uAhead, _ptAhead);

        rig.root.position.set(_ptPos.x, rig.baseY, _ptPos.z);
        rig.root.rotation.y = Math.atan2(_ptAhead.x - _ptPos.x, _ptAhead.z - _ptPos.z);

        const isRun = rig.role === 'runner';
        const cadence = isRun ? 10.6 : 5.5;
        const phase = elapsed * cadence + rig.phaseOffset * 6.0;
        const stride = Math.sin(phase);
        const oppStride = Math.sin(phase + Math.PI);

        rig.hips.position.y = (0.99 + Math.abs(Math.cos(phase)) * (isRun ? 0.095 : 0.036)) * s;
        rig.torso.rotation.x = isRun ? 0.24 : 0.05;
        rig.torso.rotation.y = -stride * (isRun ? 0.14 : 0.07);

        rig.leftHip.rotation.x = stride * (isRun ? 0.84 : 0.45);
        rig.rightHip.rotation.x = oppStride * (isRun ? 0.84 : 0.45);
        rig.leftKnee.rotation.x = Math.max(0, -stride) * (isRun ? 1.12 : 0.54);
        rig.rightKnee.rotation.x = Math.max(0, -oppStride) * (isRun ? 1.12 : 0.54);

        if (rig.role === 'file-carrier') {
          rig.leftShoulder.rotation.set(-0.62, 0, 0.12);
          rig.leftElbow.rotation.x = -1.05;
          rig.rightShoulder.rotation.set(-0.62, 0, -0.12);
          rig.rightElbow.rotation.x = -1.05;
          rig.head.rotation.y = Math.sin(t * 1.1) * 0.22;
        } else if (rig.role === 'phone-user') {
          rig.leftShoulder.rotation.set(-0.78, 0, 0.24);
          rig.leftElbow.rotation.x = -1.15;
          rig.rightShoulder.rotation.set(-0.65, 0, -0.22);
          rig.rightElbow.rotation.x = -1.05 + Math.sin(t * 7.5) * 0.14;
          rig.head.rotation.set(0.28, Math.sin(t * 0.9) * 0.14, 0);
        } else if (rig.role === 'security') {
          rig.leftShoulder.rotation.x = oppStride * 0.36;
          rig.leftElbow.rotation.x = -0.2;
          rig.rightShoulder.rotation.set(-0.48, 0, -0.08);
          rig.rightElbow.rotation.x = -0.65 + Math.sin(t * 2.2) * 0.12;
          rig.head.rotation.y = Math.sin(t * 1.4) * 0.45;
        } else {
          rig.leftShoulder.rotation.x = oppStride * 0.92;
          rig.rightShoulder.rotation.x = stride * 0.92;
          rig.leftElbow.rotation.x = -1.25;
          rig.rightElbow.rotation.x = -1.25;
          rig.head.rotation.set(-0.08, Math.sin(t * 1.2) * 0.12, 0);
        }
        continue;
      }

      rig.root.position.set(rig.homeX, rig.baseY, rig.homeZ);
      rig.root.rotation.y = rig.homeYaw;

      if (rig.role === 'sweeper') {
        const sweep = Math.sin(t * 3.8);
        rig.hips.position.y = (0.97 + Math.abs(sweep) * 0.025) * s;
        rig.torso.rotation.set(0.18, sweep * 0.28, sweep * 0.06);
        rig.head.rotation.set(0.22, -sweep * 0.18, 0);
        rig.leftHip.rotation.x = 0.12;
        rig.rightHip.rotation.x = -0.14;
        rig.leftKnee.rotation.x = 0.14;
        rig.rightKnee.rotation.x = 0.14;

        rig.leftShoulder.rotation.set(-0.62 + sweep * 0.2, 0, 0.25);
        rig.leftElbow.rotation.x = -0.75;
        rig.rightShoulder.rotation.set(-0.78 - sweep * 0.22, 0, -0.22);
        rig.rightElbow.rotation.x = -0.65;
        if (rig.propGroup) {
          rig.propGroup.position.x = sweep * 0.24;
          rig.propGroup.rotation.z = -sweep * 0.36;
          rig.propGroup.rotation.x = 0.22;
        }
      } else if (rig.role === 'manager') {
        rig.hips.position.y = 0.99 * s;
        rig.torso.rotation.set(0.03, Math.sin(t * 0.85) * 0.16, 0);
        rig.head.rotation.set(Math.sin(t * 2.1) * 0.09, Math.sin(t * 1.1) * 0.32, 0);
        rig.leftShoulder.rotation.set(-0.55, 0, 0.16);
        rig.leftElbow.rotation.x = -1.05;
        rig.rightShoulder.rotation.set(
          -0.65 - Math.max(0, Math.sin(t * 2.4)) * 0.45,
          0,
          -0.18 - Math.sin(t * 1.6) * 0.12,
        );
        rig.rightElbow.rotation.x = -0.75 + Math.sin(t * 3.1) * 0.25;
      } else if (rig.role === 'security') {
        rig.hips.position.y = 0.99 * s;
        rig.torso.rotation.y = Math.sin(t * 0.7) * 0.18;
        rig.head.rotation.y = Math.sin(t * 1.35) * 0.55;
        rig.leftShoulder.rotation.set(-0.15, 0, 0.12);
        rig.leftElbow.rotation.x = -0.35;
        rig.rightShoulder.rotation.set(-0.58 + Math.sin(t * 1.8) * 0.14, 0, -0.14);
        rig.rightElbow.rotation.x = -0.72;
      } else if (rig.role === 'phone-user') {
        rig.hips.position.y = 0.99 * s;
        rig.torso.rotation.set(0.06, Math.sin(t * 0.65) * 0.12, 0);
        rig.head.rotation.set(0.32, Math.sin(t * 1.2) * 0.12, 0);
        rig.leftShoulder.rotation.set(-0.82, 0, 0.24);
        rig.leftElbow.rotation.x = -1.18;
        rig.rightShoulder.rotation.set(-0.68, 0, -0.24);
        rig.rightElbow.rotation.x = -1.06 + Math.sin(t * 8.2) * 0.16;
      } else if (rig.role === 'mechanic') {
        const crank = Math.sin(t * 5.2);
        rig.hips.position.y = 0.89 * s;
        rig.torso.rotation.set(0.26, Math.sin(t * 0.9) * 0.14, 0);
        rig.head.rotation.set(-0.12, Math.sin(t * 1.5) * 0.22, 0);
        rig.leftHip.rotation.x = -0.34;
        rig.rightHip.rotation.x = -0.24;
        rig.leftKnee.rotation.x = 0.52;
        rig.rightKnee.rotation.x = 0.4;
        rig.leftShoulder.rotation.set(-0.82, 0, 0.22);
        rig.leftElbow.rotation.x = -0.62;
        rig.rightShoulder.rotation.set(-0.95 + crank * 0.22, 0, -0.18);
        rig.rightElbow.rotation.set(-0.72 + crank * 0.38, 0, crank * 0.28);
      } else if (rig.role === 'trader') {
        // Holding live glowing BTC/USDT trading tablet and actively executing trades!
        rig.hips.position.y = 0.99 * s;
        rig.torso.rotation.set(0.07, Math.sin(t * 0.8) * 0.15, 0);
        rig.head.rotation.set(0.22, Math.sin(t * 1.35) * 0.2, 0);
        rig.leftShoulder.rotation.set(-0.72, 0, 0.18);
        rig.leftElbow.rotation.x = -1.08;
        rig.rightShoulder.rotation.set(-0.68 + Math.sin(t * 5.5) * 0.08, 0, -0.22);
        rig.rightElbow.rotation.x = -1.02 + Math.cos(t * 7.8) * 0.18;
      } else if (rig.role === 'seated') {
        // Relaxed squat/kneeling chill break checking phone & chatting (zero added bench furniture!)
        rig.hips.position.y = 0.68 * s;
        rig.leftHip.rotation.x = -1.05;
        rig.rightHip.rotation.x = -0.82;
        rig.leftKnee.rotation.x = 1.48;
        rig.rightKnee.rotation.x = 1.15;
        rig.torso.rotation.set(0.12, Math.sin(t * 0.7) * 0.14, 0);
        rig.head.rotation.set(
          rig.species === 'human' ? 0.2 : Math.sin(t * 1.6) * 0.08,
          Math.sin(t * 1.05) * 0.32,
          0,
        );
        if (rig.species === 'human') {
          rig.leftShoulder.rotation.set(-0.78, 0, 0.22);
          rig.leftElbow.rotation.x = -1.1;
          rig.rightShoulder.rotation.set(-0.62, 0, -0.2);
          rig.rightElbow.rotation.x = -0.95 + Math.sin(t * 6.4) * 0.14;
        } else {
          rig.leftShoulder.rotation.set(-0.35, 0, 0.18);
          rig.leftElbow.rotation.x = -0.65;
          rig.rightShoulder.rotation.set(-0.55 - Math.max(0, Math.sin(t * 2.0)) * 0.35, 0, -0.2);
          rig.rightElbow.rotation.x = -0.75 + Math.sin(t * 3.0) * 0.2;
        }
      } else {
        const cheerWave = Math.sin(t * 1.15) > 0.35;
        rig.hips.position.y = (0.99 + (cheerWave ? Math.abs(Math.sin(t * 5.2)) * 0.05 : 0)) * s;
        rig.torso.rotation.set(0, Math.sin(t * 1.1) * 0.16, Math.sin(t * 2.2) * 0.04);
        rig.head.rotation.set(Math.sin(t * 2.4) * 0.1, Math.sin(t * 1.4) * 0.28, 0);
        rig.leftShoulder.rotation.set(-0.45, 0, 0.18);
        rig.leftElbow.rotation.x = -0.82;
        if (cheerWave) {
          rig.rightShoulder.rotation.set(-2.35, 0, -0.35 + Math.sin(t * 8.0) * 0.25);
          rig.rightElbow.rotation.x = -0.45 + Math.sin(t * 8.0) * 0.22;
        } else {
          rig.rightShoulder.rotation.set(-0.58 + Math.sin(t * 2.8) * 0.18, 0, -0.18);
          rig.rightElbow.rotation.x = -0.85 + Math.cos(t * 3.2) * 0.2;
        }
      }
    }
  };

  const dispose = () => {
    chartHandle.dispose();
    marketsHandle.dispose();
    res.textures.forEach((t) => t.dispose());
    res.geos.forEach((geo) => geo.dispose());
    res.mats.forEach((mat) => mat.dispose());
  };

  return {
    root,
    actorCount: rigs.length,
    rolesPresent: Array.from(roleSet),
    update,
    dispose,
  };
}
