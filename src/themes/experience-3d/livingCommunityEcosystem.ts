import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import type { Experience3DDesignId } from '../../types/experience3d';
import type { LiveUniverseMarketSnapshot } from '../intelligence-universe/useLiveUniverseMarket';
import {
  computeLiveTickPulse,
  createExchangeShadowTexture,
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
  | 'seated'
  | 'fighter'
  | 'mediator';

export type ActorSpecies = 'human' | 'robot';

export type RobotVariant =
  | 'standard'
  | 'titan'
  | 'crown-vip'
  | 'halo-ai'
  | 'crest-guard'
  | 'wing-trader';

export interface CommunityActorPlacement {
  species: ActorSpecies;
  role: CommunityRole;
  /** Index into 10-color metallic robot palette or human outfit/skin variation */
  colorIndex: number;
  /** Optional sculpted special hero robot silhouette */
  variant?: RobotVariant;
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

const PATH_SAMPLES = 128;
const FIGHT_CYCLE_SEC = 14.0;
const _colorFlashRed = new THREE.Color(0xff2d46);
const _colorFlashAmber = new THREE.Color(0xffb703);

interface CompactLiveTabletHandle {
  texture: THREE.CanvasTexture;
  update: (market: LiveUniverseMarketSnapshot, elapsed: number) => void;
  dispose: () => void;
}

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
  haloRing?: THREE.Mesh;
  visorEyeLeft?: THREE.Mesh;
  visorEyeRight?: THREE.Mesh;
  fighterEyeMat?: THREE.MeshStandardMaterial;
  species: ActorSpecies;
  role: CommunityRole;
  variant: RobotVariant;
  phaseOffset: number;
  baseScale: number;
  baseY: number;
  /** Pre-sampled closed XZ loop [x0, z0, x1, z1, ...] for O(1) zero-GC movement */
  pathXZ?: Float32Array;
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
  // Streamlined Sculpted Robot Chassis Geometries (~14-16 meshes per robot!)
  robotPelvisGeo: RoundedBoxGeometry;
  robotAbdomenGeo: THREE.CylinderGeometry;
  robotChestGeo: RoundedBoxGeometry;
  robotBackPackGeo: RoundedBoxGeometry;
  robotCoreLensGeo: THREE.CylinderGeometry;
  robotHeadDomeGeo: THREE.SphereGeometry;
  robotVisorCurveGeo: THREE.CylinderGeometry;
  robotEyeDotGeo: THREE.SphereGeometry;
  robotEarPodGeo: THREE.CylinderGeometry;
  robotPauldronGeo: THREE.SphereGeometry;
  robotLimbUpperGeo: THREE.CapsuleGeometry;
  robotLimbLowerGeo: THREE.CapsuleGeometry;
  robotThighGeo: THREE.CapsuleGeometry;
  robotShinGeo: THREE.CapsuleGeometry;
  robotFootGeo: RoundedBoxGeometry;
  // Special Hero Variant Attachments
  crownBaseGeo: THREE.TorusGeometry;
  crownSpikeGeo: THREE.ConeGeometry;
  haloRingGeo: THREE.TorusGeometry;
  vFinGeo: THREE.BoxGeometry;
  wingFinGeo: THREE.BoxGeometry;
  thrusterFinGeo: THREE.CylinderGeometry;
  shieldGeo: RoundedBoxGeometry;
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
  // Role Accessories & Handheld Props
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
  // Materials (only 11 MeshPhysicalMaterials total: 10 robot shells + 1 curved visor)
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
  // 10 Luxury Multi-Color Metallic Robot Palettes
  robotPalettes: Array<{
    shell: THREE.MeshPhysicalMaterial;
    secondary: THREE.MeshStandardMaterial;
    accent: THREE.MeshStandardMaterial;
    led: THREE.MeshStandardMaterial;
    ledHex: number;
  }>;
  robotCarbonMat: THREE.MeshStandardMaterial;
  robotChromeMat: THREE.MeshStandardMaterial;
  robotGoldMat: THREE.MeshStandardMaterial;
  robotVisorMat: THREE.MeshPhysicalMaterial;
  robotShieldMat: THREE.MeshStandardMaterial;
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

function findLiveCoinPrice(market: LiveUniverseMarketSnapshot, symbol: string): number {
  const found = market.coins.find((c) => c.symbol.toUpperCase() === symbol);
  return found && Number.isFinite(found.price) && found.price > 0 ? found.price : 0;
}

/**
 * Lightweight 256×144 live candlestick chart tablet texture anchored to real spot BTC price.
 * Avoids cloning 1600×900 wall textures for small handheld screens.
 */
function createCompactLiveChartTablet(): CompactLiveTabletHandle {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 144;
  const ctx = canvas.getContext('2d')!;
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.generateMipmaps = false;
  tex.minFilter = THREE.LinearFilter;
  tex.magFilter = THREE.LinearFilter;

  let lastBucket = -1;

  const draw = (market: LiveUniverseMarketSnapshot, elapsed: number) => {
    const bucket = Math.floor(elapsed * 1.15);
    if (bucket === lastBucket) return;
    lastBucket = bucket;

    const spot = findLiveCoinPrice(market, 'BTC');
    const pulse = computeLiveTickPulse(spot, 1, bucket);
    const up = pulse.dir >= 0;

    ctx.fillStyle = '#070c17';
    ctx.fillRect(0, 0, 256, 144);

    // Header bar
    ctx.fillStyle = '#0f1a2e';
    ctx.fillRect(0, 0, 256, 26);
    ctx.fillStyle = '#f8c842';
    ctx.font = '800 13px ui-monospace, monospace';
    ctx.fillText('BTC/USDT', 8, 17);

    ctx.fillStyle = spot > 0 ? (up ? '#22c55e' : '#f43f5e') : '#94a3b8';
    ctx.font = '900 14px ui-monospace, monospace';
    const priceStr =
      spot > 0
        ? `$${pulse.displayPrice.toLocaleString('en-US', {
            minimumFractionDigits: 0,
            maximumFractionDigits: 0,
          })} ${up ? '▲' : '▼'}`
        : 'LIVE FEED';
    ctx.fillText(priceStr, 118, 17);

    // Subtle horizontal grid lines
    ctx.strokeStyle = 'rgba(148,163,184,0.16)';
    ctx.lineWidth = 1;
    for (let y = 44; y <= 116; y += 24) {
      ctx.beginPath();
      ctx.moveTo(8, y);
      ctx.lineTo(248, y);
      ctx.stroke();
    }

    // Live color-changing candles sourced from real market.candles when available
    const recent = market.candles.slice(-14);
    if (recent.length >= 2) {
      let minP = Infinity;
      let maxP = -Infinity;
      for (const c of recent) {
        if (c.low < minP) minP = c.low;
        if (c.high > maxP) maxP = c.high;
      }
      const span = Math.max(1e-6, maxP - minP);
      const stepX = 232 / Math.max(1, recent.length);
      for (let i = 0; i < recent.length; i++) {
        const c = recent[i];
        const bull = c.close >= c.open;
        ctx.fillStyle = bull ? '#10b981' : '#f43f5e';
        const x = 12 + i * stepX;
        const yHigh = 34 + (1 - (c.high - minP) / span) * 80;
        const yLow = 34 + (1 - (c.low - minP) / span) * 80;
        const yOpen = 34 + (1 - (c.open - minP) / span) * 80;
        const yClose = 34 + (1 - (c.close - minP) / span) * 80;
        const bodyTop = Math.min(yOpen, yClose);
        const bodyH = Math.max(3, Math.abs(yClose - yOpen));
        const bw = Math.max(4, stepX * 0.62);
        ctx.fillRect(x + bw * 0.5 - 1, yHigh, 2, Math.max(2, yLow - yHigh));
        ctx.fillRect(x, bodyTop, bw, bodyH);
      }
    } else {
      ctx.fillStyle = up ? 'rgba(16,185,129,0.55)' : 'rgba(244,63,94,0.55)';
      ctx.font = '700 12px ui-monospace, monospace';
      ctx.fillText('SYNCING LIVE CANDLES...', 38, 82);
    }

    // Bottom live buy/sell pulse bar
    ctx.fillStyle = '#10b981';
    ctx.fillRect(8, 124, 114, 13);
    ctx.fillStyle = '#f43f5e';
    ctx.fillRect(134, 124, 114, 13);
    ctx.fillStyle = '#04120c';
    ctx.font = '800 9px ui-monospace, monospace';
    ctx.fillText('BUY', 54, 134);
    ctx.fillStyle = '#24050c';
    ctx.fillText('SELL', 178, 134);

    tex.needsUpdate = true;
  };

  return {
    texture: tex,
    update: draw,
    dispose: () => tex.dispose(),
  };
}

/**
 * Lightweight 256×144 live multi-coin watch tablet texture (BTC, ETH, SOL).
 */
function createCompactLiveMarketsTablet(): CompactLiveTabletHandle {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 144;
  const ctx = canvas.getContext('2d')!;
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.generateMipmaps = false;
  tex.minFilter = THREE.LinearFilter;
  tex.magFilter = THREE.LinearFilter;

  let lastBucket = -1;

  const draw = (market: LiveUniverseMarketSnapshot, elapsed: number) => {
    const bucket = Math.floor((elapsed + 0.43) * 1.15);
    if (bucket === lastBucket) return;
    lastBucket = bucket;

    const rows = [
      { sym: 'BTC', price: findLiveCoinPrice(market, 'BTC'), seed: 2, decimals: 0 },
      { sym: 'ETH', price: findLiveCoinPrice(market, 'ETH'), seed: 5, decimals: 0 },
      { sym: 'SOL', price: findLiveCoinPrice(market, 'SOL'), seed: 9, decimals: 1 },
    ];

    ctx.fillStyle = '#070d18';
    ctx.fillRect(0, 0, 256, 144);
    ctx.fillStyle = '#111d34';
    ctx.fillRect(0, 0, 256, 26);
    ctx.fillStyle = '#38bdf8';
    ctx.font = '800 12px ui-monospace, monospace';
    ctx.fillText('LIVE MARKETS', 10, 17);
    ctx.fillStyle = '#22c55e';
    ctx.fillText('● LIVE', 194, 17);

    rows.forEach((row, idx) => {
      const p = computeLiveTickPulse(row.price, row.seed, bucket);
      const up = p.dir >= 0;
      const y = 34 + idx * 35;

      ctx.fillStyle = row.price > 0
        ? (up ? 'rgba(16,185,129,0.14)' : 'rgba(244,63,94,0.14)')
        : 'rgba(148,163,184,0.12)';
      ctx.fillRect(8, y, 240, 29);

      ctx.fillStyle = '#f8fafc';
      ctx.font = '900 14px ui-monospace, monospace';
      ctx.fillText(row.sym, 16, y + 19);

      ctx.fillStyle = row.price > 0 ? (up ? '#34d399' : '#fb7185') : '#94a3b8';
      ctx.font = '800 14px ui-monospace, monospace';
      ctx.fillText(
        row.price > 0
          ? `$${p.displayPrice.toLocaleString('en-US', {
              minimumFractionDigits: row.decimals,
              maximumFractionDigits: row.decimals,
            })}`
          : '—',
        84,
        y + 19,
      );
      if (row.price > 0) {
        ctx.fillText(up ? '+▲' : '-▼', 208, y + 19);
      }
    });

    tex.needsUpdate = true;
  };

  return {
    texture: tex,
    update: draw,
    dispose: () => tex.dispose(),
  };
}

function createPhoneChartTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 96;
  canvas.height = 160;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#090e1a';
  ctx.fillRect(0, 0, 96, 160);
  ctx.fillStyle = '#141e33';
  ctx.fillRect(0, 0, 96, 26);
  ctx.fillStyle = '#f7c53b';
  ctx.font = '800 11px ui-monospace, monospace';
  ctx.fillText('BTC/USDT', 8, 17);
  ctx.fillStyle = '#34d399';
  ctx.font = '900 13px ui-monospace, monospace';
  ctx.fillText('LIVE ▲', 8, 44);

  const heights = [26, 36, 31, 44, 52, 46, 58, 66, 62, 74];
  for (let i = 0; i < heights.length; i++) {
    const bull = i % 3 !== 2;
    ctx.fillStyle = bull ? '#10b981' : '#f43f5e';
    const x = 8 + i * 8;
    const h = 12 + (i % 4) * 5;
    const y = 126 - heights[i];
    ctx.fillRect(x + 2, y - 5, 2, h + 10);
    ctx.fillRect(x, y, 6, h);
  }
  ctx.fillStyle = '#10b981';
  ctx.fillRect(8, 136, 36, 16);
  ctx.fillStyle = '#f43f5e';
  ctx.fillRect(52, 136, 36, 16);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.generateMipmaps = false;
  tex.minFilter = THREE.LinearFilter;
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

  // 10 High-Craft Multi-Color Metallic Robot Finishes (only shell uses clearcoat PhysicalMaterial!)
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
        clearcoat: 0.88,
        clearcoatRoughness: 0.12,
      }),
    ),
    secondary: m(
      new THREE.MeshStandardMaterial({
        color: d.secondary,
        metalness: Math.min(0.9, d.metalness + 0.12),
        roughness: 0.3,
      }),
    ),
    accent: m(
      new THREE.MeshStandardMaterial({
        color: d.accent,
        metalness: 0.86,
        roughness: 0.18,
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
    ledHex: d.led,
  }));

  const robotCarbonMat = m(
    new THREE.MeshStandardMaterial({ color: 0x1e2636, metalness: 0.45, roughness: 0.62 }),
  );
  const robotChromeMat = m(
    new THREE.MeshStandardMaterial({ color: 0xdbe4f0, metalness: 0.94, roughness: 0.16 }),
  );
  const robotGoldMat = m(
    new THREE.MeshStandardMaterial({
      color: 0xf5c451,
      metalness: 0.94,
      roughness: 0.16,
      emissive: 0x5c3e04,
      emissiveIntensity: 0.22,
    }),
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
  const robotShieldMat = m(
    new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0284c7,
      emissiveIntensity: 1.15,
      roughness: 0.18,
      metalness: 0.45,
      transparent: true,
      opacity: 0.82,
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
    // Streamlined high-craft robot chassis geometries (lower segments for silky FPS!)
    robotPelvisGeo: g(new RoundedBoxGeometry(0.42, 0.16, 0.25, 2, 0.04)),
    robotAbdomenGeo: g(new THREE.CylinderGeometry(0.16, 0.145, 0.24, 10)),
    robotChestGeo: g(new RoundedBoxGeometry(0.52, 0.38, 0.3, 2, 0.075)),
    robotBackPackGeo: g(new RoundedBoxGeometry(0.34, 0.34, 0.14, 2, 0.04)),
    robotCoreLensGeo: g(new THREE.CylinderGeometry(0.062, 0.062, 0.032, 12)),
    robotHeadDomeGeo: g(new THREE.SphereGeometry(0.16, 10, 8)),
    robotVisorCurveGeo: g(
      new THREE.CylinderGeometry(0.165, 0.16, 0.11, 10, 1, false, -Math.PI * 0.38, Math.PI * 0.76),
    ),
    robotEyeDotGeo: g(new THREE.SphereGeometry(0.024, 6, 6)),
    robotEarPodGeo: g(new THREE.CylinderGeometry(0.05, 0.045, 0.045, 8)),
    robotPauldronGeo: g(new THREE.SphereGeometry(0.125, 8, 6, 0, Math.PI * 2, 0, Math.PI * 0.65)),
    robotLimbUpperGeo: g(new THREE.CapsuleGeometry(0.06, 0.22, 4, 8)),
    robotLimbLowerGeo: g(new THREE.CapsuleGeometry(0.052, 0.22, 4, 8)),
    robotThighGeo: g(new THREE.CapsuleGeometry(0.086, 0.28, 4, 8)),
    robotShinGeo: g(new THREE.CapsuleGeometry(0.07, 0.3, 4, 8)),
    robotFootGeo: g(new RoundedBoxGeometry(0.16, 0.08, 0.3, 2, 0.022)),
    // Special sculpted hero robot attachments
    crownBaseGeo: g(new THREE.TorusGeometry(0.145, 0.018, 6, 12)),
    crownSpikeGeo: g(new THREE.ConeGeometry(0.03, 0.11, 5)),
    haloRingGeo: g(new THREE.TorusGeometry(0.24, 0.016, 6, 16)),
    vFinGeo: g(new THREE.BoxGeometry(0.22, 0.028, 0.025)),
    wingFinGeo: g(new THREE.BoxGeometry(0.46, 0.11, 0.024)),
    thrusterFinGeo: g(new THREE.CylinderGeometry(0.055, 0.075, 0.36, 8)),
    shieldGeo: g(new RoundedBoxGeometry(0.32, 0.44, 0.04, 2, 0.018)),
    // Human geometries
    pelvisHumanGeo: g(new RoundedBoxGeometry(0.4, 0.15, 0.23, 2, 0.035)),
    torsoHumanGeo: g(new RoundedBoxGeometry(0.45, 0.56, 0.24, 2, 0.05)),
    neckGeo: g(new THREE.CylinderGeometry(0.062, 0.074, 0.11, 8)),
    headHumanGeo: g(new THREE.SphereGeometry(0.145, 10, 8)),
    hairCapGeo: g(new THREE.SphereGeometry(0.155, 10, 7, 0, Math.PI * 2, 0, Math.PI * 0.58)),
    humanUpperArmGeo: g(new THREE.CapsuleGeometry(0.054, 0.22, 4, 8)),
    humanForearmGeo: g(new THREE.CapsuleGeometry(0.045, 0.21, 4, 8)),
    humanThighGeo: g(new THREE.CapsuleGeometry(0.078, 0.28, 4, 8)),
    humanShinGeo: g(new THREE.CapsuleGeometry(0.06, 0.3, 4, 8)),
    handGeo: g(new THREE.SphereGeometry(0.05, 6, 6)),
    shoeGeo: g(new RoundedBoxGeometry(0.14, 0.08, 0.26, 2, 0.022)),
    // Accessories & props
    capCrownGeo: g(new THREE.CylinderGeometry(0.152, 0.155, 0.09, 10)),
    capBrimGeo: g(new RoundedBoxGeometry(0.22, 0.025, 0.16, 2, 0.008)),
    hardHatGeo: g(new THREE.SphereGeometry(0.172, 10, 7, 0, Math.PI * 2, 0, Math.PI * 0.55)),
    hardHatRimGeo: g(new THREE.CylinderGeometry(0.195, 0.2, 0.025, 10)),
    tieGeo: g(new THREE.BoxGeometry(0.055, 0.35, 0.028)),
    badgeGeo: g(new THREE.BoxGeometry(0.06, 0.06, 0.025)),
    vestGeo: g(new RoundedBoxGeometry(0.5, 0.42, 0.28, 2, 0.04)),
    broomHandleGeo: g(new THREE.CylinderGeometry(0.022, 0.022, 1.55, 6)),
    broomHeadGeo: g(new RoundedBoxGeometry(0.36, 0.07, 0.08, 2, 0.015)),
    broomBristleGeo: g(new THREE.BoxGeometry(0.42, 0.2, 0.09)),
    folderGeo: g(new THREE.BoxGeometry(0.34, 0.042, 0.25)),
    phoneBodyGeo: g(new RoundedBoxGeometry(0.092, 0.168, 0.018, 2, 0.006)),
    phoneScreenGeo: g(new THREE.PlaneGeometry(0.078, 0.145)),
    tabletBodyGeo: g(new RoundedBoxGeometry(0.46, 0.3, 0.024, 2, 0.008)),
    tabletScreenGeo: g(new THREE.PlaneGeometry(0.42, 0.26)),
    clipboardGeo: g(new THREE.BoxGeometry(0.24, 0.32, 0.02)),
    batonGeo: g(new THREE.CylinderGeometry(0.024, 0.028, 0.46, 6)),
    wrenchShaftGeo: g(new THREE.BoxGeometry(0.04, 0.34, 0.02)),
    wrenchHeadGeo: g(new THREE.TorusGeometry(0.055, 0.018, 6, 10, Math.PI * 1.45)),
    coffeeCupGeo: g(new THREE.CylinderGeometry(0.046, 0.036, 0.11, 8)),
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
    robotGoldMat,
    robotVisorMat,
    robotShieldMat,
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
 * Pre-samples a closed CatmullRom path into a flat Float32Array [x0, z0, x1, z1, ...]
 * so every frame uses instant O(1) linear interpolation with zero GC allocations.
 */
function bakeClosedPathXZ(waypoints: Array<[number, number]>, floorY: number): Float32Array {
  const curve = new THREE.CatmullRomCurve3(
    waypoints.map(([px, pz]) => new THREE.Vector3(px, floorY, pz)),
    true,
    'catmullrom',
    0.5,
  );
  const out = new Float32Array(PATH_SAMPLES * 2);
  const tmp = new THREE.Vector3();
  for (let i = 0; i < PATH_SAMPLES; i++) {
    curve.getPointAt(i / PATH_SAMPLES, tmp);
    out[i * 2] = tmp.x;
    out[i * 2 + 1] = tmp.z;
  }
  return out;
}

/**
 * Builds a streamlined high-craft multi-color Humanoid Robot (with optional special hero variant)
 * OR realistic articulated Human grounded cleanly at y = 0.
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
  const variant: RobotVariant = isRobot ? (placement.variant ?? 'standard') : 'standard';

  // Ground contact shadow
  const shadow = new THREE.Mesh(res.shadowPlane, res.shadowMat);
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.018;
  shadow.scale.setScalar(s * (variant === 'titan' ? 1.15 : 1.0));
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
      case 'mediator':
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

  // Articulated Legs (streamlined mesh count!)
  const buildLeg = (side: -1 | 1) => {
    const hipJoint = new THREE.Group();
    hipJoint.position.set(side * 0.145, -0.06, 0);
    hips.add(hipJoint);

    if (isRobot) {
      const thigh = new THREE.Mesh(res.robotThighGeo, rPal.shell);
      thigh.position.y = -0.22;
      hipJoint.add(thigh);

      const kneeJoint = new THREE.Group();
      kneeJoint.position.y = -0.45;
      hipJoint.add(kneeJoint);

      const shin = new THREE.Mesh(res.robotShinGeo, rPal.secondary);
      shin.position.y = -0.22;
      kneeJoint.add(shin);

      const foot = new THREE.Mesh(res.robotFootGeo, res.robotCarbonMat);
      foot.position.set(0, -0.445, 0.06);
      kneeJoint.add(foot);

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

  if (isRobot) {
    const abdomen = new THREE.Mesh(res.robotAbdomenGeo, res.robotCarbonMat);
    abdomen.position.y = 0.13;
    torso.add(abdomen);

    const chest = new THREE.Mesh(res.robotChestGeo, rPal.shell);
    chest.position.y = 0.39;
    if (variant === 'titan') chest.scale.set(1.16, 1.12, 1.14);
    torso.add(chest);

    const chestCore = new THREE.Mesh(res.robotCoreLensGeo, rPal.led);
    chestCore.rotation.x = Math.PI / 2;
    chestCore.position.set(0, 0.41, variant === 'titan' ? 0.18 : 0.155);
    torso.add(chestCore);

    const pack = new THREE.Mesh(res.robotBackPackGeo, rPal.secondary);
    pack.position.set(0, 0.39, variant === 'titan' ? -0.2 : -0.175);
    torso.add(pack);

    // Special Variant Dorsal Silhouettes
    if (variant === 'titan') {
      for (const side of [-1, 1] as const) {
        const thruster = new THREE.Mesh(res.thrusterFinGeo, rPal.accent);
        thruster.position.set(side * 0.22, 0.52, -0.22);
        thruster.rotation.set(-0.22, 0, side * 0.18);
        torso.add(thruster);
      }
    } else if (variant === 'wing-trader') {
      for (const side of [-1, 1] as const) {
        const wing = new THREE.Mesh(res.wingFinGeo, rPal.led);
        wing.position.set(side * 0.36, 0.52, -0.22);
        wing.rotation.set(0.12, -side * 0.28, side * 0.38);
        torso.add(wing);
      }
    }

    if (role === 'manager') {
      const tie = new THREE.Mesh(res.tieGeo, res.tieGoldMat);
      tie.scale.set(0.95, 0.82, 1.0);
      tie.position.set(0, 0.29, 0.165);
      torso.add(tie);
    } else if (role === 'security' || role === 'mediator') {
      const badge = new THREE.Mesh(res.badgeGeo, res.badgeGoldMat);
      badge.position.set(0.15, 0.47, 0.165);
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

    if (role === 'manager' || role === 'trader' || role === 'file-carrier' || role === 'mediator') {
      const shirtStrip = new THREE.Mesh(res.tieGeo, res.shirtWhiteMat);
      shirtStrip.scale.set(2.2, 1.15, 0.7);
      shirtStrip.position.set(0, 0.33, 0.115);
      torso.add(shirtStrip);

      const tie = new THREE.Mesh(res.tieGeo, role === 'manager' || role === 'mediator' ? res.tieGoldMat : res.tieRedMat);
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
  let haloRing: THREE.Mesh | undefined;
  let fighterEyeMat: THREE.MeshStandardMaterial | undefined;

  if (isRobot) {
    const dome = new THREE.Mesh(res.robotHeadDomeGeo, rPal.shell);
    dome.scale.set(0.96, 1.04, 1.02);
    head.add(dome);

    const visor = new THREE.Mesh(res.robotVisorCurveGeo, res.robotVisorMat);
    visor.position.set(0, 0.012, 0.008);
    head.add(visor);

    // Fight robots get an independent eye material so ONLY fighters flash crimson/amber
    const eyeMatToUse =
      role === 'fighter'
        ? (() => {
            fighterEyeMat = new THREE.MeshStandardMaterial({
              color: rPal.ledHex,
              emissive: rPal.ledHex,
              emissiveIntensity: 2.2,
              roughness: 0.12,
            });
            res.mats.push(fighterEyeMat);
            return fighterEyeMat;
          })()
        : rPal.led;

    visorEyeLeft = new THREE.Mesh(res.robotEyeDotGeo, eyeMatToUse);
    visorEyeLeft.position.set(-0.056, 0.02, 0.16);
    head.add(visorEyeLeft);

    visorEyeRight = new THREE.Mesh(res.robotEyeDotGeo, eyeMatToUse);
    visorEyeRight.position.set(0.056, 0.02, 0.16);
    head.add(visorEyeRight);

    for (const side of [-1, 1] as const) {
      const ear = new THREE.Mesh(res.robotEarPodGeo, rPal.accent);
      ear.rotation.z = Math.PI / 2;
      ear.position.set(side * 0.155, 0.01, -0.01);
      head.add(ear);
    }

    // Special Hero Headgear Silhouettes
    if (variant === 'crown-vip') {
      const crown = new THREE.Group();
      crown.position.y = 0.14;
      const base = new THREE.Mesh(res.crownBaseGeo, res.robotGoldMat);
      base.rotation.x = Math.PI / 2;
      crown.add(base);
      for (const ang of [-0.6, 0, 0.6]) {
        const spike = new THREE.Mesh(res.crownSpikeGeo, res.robotGoldMat);
        spike.position.set(Math.sin(ang) * 0.13, 0.06, Math.cos(ang) * 0.13);
        crown.add(spike);
      }
      head.add(crown);
    } else if (variant === 'halo-ai') {
      haloRing = new THREE.Mesh(res.haloRingGeo, rPal.led);
      haloRing.position.set(0, 0.12, -0.14);
      head.add(haloRing);
    } else if (variant === 'crest-guard') {
      for (const side of [-1, 1] as const) {
        const fin = new THREE.Mesh(res.vFinGeo, res.robotGoldMat);
        fin.position.set(side * 0.11, 0.16, 0.12);
        fin.rotation.set(0.15, -side * 0.25, side * 0.42);
        head.add(fin);
      }
    }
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
    shoulder.position.set(
      side * (isRobot ? (variant === 'titan' ? 0.37 : 0.335) : 0.295),
      0.51,
      0,
    );
    torso.add(shoulder);

    if (isRobot) {
      const pauldron = new THREE.Mesh(res.robotPauldronGeo, rPal.accent);
      pauldron.position.set(side * 0.02, 0.025, 0);
      pauldron.rotation.z = -side * 0.35;
      if (variant === 'titan') pauldron.scale.setScalar(1.38);
      shoulder.add(pauldron);

      const upperArm = new THREE.Mesh(res.robotLimbUpperGeo, rPal.shell);
      upperArm.position.y = -0.17;
      shoulder.add(upperArm);

      const elbow = new THREE.Group();
      elbow.position.y = -0.34;
      shoulder.add(elbow);

      const forearm = new THREE.Mesh(res.robotLimbLowerGeo, rPal.secondary);
      forearm.position.y = -0.16;
      elbow.add(forearm);

      const hand = new THREE.Mesh(res.handGeo, res.robotCarbonMat);
      hand.position.y = -0.33;
      elbow.add(hand);

      if (variant === 'crest-guard' && side === -1) {
        const shield = new THREE.Mesh(res.shieldGeo, res.robotShieldMat);
        shield.position.set(-0.08, -0.16, 0.08);
        shield.rotation.y = Math.PI * 0.35;
        elbow.add(shield);
      }

      return { shoulder, elbow };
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

      return { shoulder, elbow };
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
    for (let f = 0; f < 4; f++) {
      const folder = new THREE.Mesh(res.folderGeo, res.folderMats[(idx + f) % res.folderMats.length]);
      folder.position.set(f % 2 === 0 ? -0.015 : 0.015, f * 0.045, (f - 1.5) * 0.008);
      folder.rotation.y = (f - 1.5) * 0.05;
      propGroup.add(folder);
    }
    torso.add(propGroup);
  } else if (role === 'phone-user' || (role === 'seated' && !isRobot)) {
    const phone = new THREE.Group();
    phone.position.set(0, -0.36, 0.07);
    phone.rotation.set(-0.65, 0.15, 0);
    phone.add(new THREE.Mesh(res.phoneBodyGeo, res.phoneBodyMat));
    const screen = new THREE.Mesh(res.phoneScreenGeo, res.phoneScreenMat);
    screen.position.z = 0.011;
    phone.add(screen);
    leftArm.elbow.add(phone);
    propGroup = phone;
  } else if (role === 'trader') {
    // Sleek handheld glowing live BTC/USDT trading tablet!
    const tablet = new THREE.Group();
    tablet.position.set(0.04, -0.34, 0.14);
    tablet.rotation.set(-0.72, 0.18, 0);
    tablet.add(new THREE.Mesh(res.tabletBodyGeo, res.phoneBodyMat));
    const screen = new THREE.Mesh(
      res.tabletScreenGeo,
      idx % 2 === 0 ? res.chartTabletMat : res.marketsTabletMat,
    );
    screen.position.z = 0.014;
    tablet.add(screen);
    leftArm.elbow.add(tablet);
    propGroup = tablet;

    // Special wing-trader hero robots carry DUAL live glowing tablets!
    if (variant === 'wing-trader') {
      const tablet2 = new THREE.Group();
      tablet2.position.set(-0.04, -0.34, 0.14);
      tablet2.rotation.set(-0.72, -0.18, 0);
      tablet2.add(new THREE.Mesh(res.tabletBodyGeo, res.phoneBodyMat));
      const screen2 = new THREE.Mesh(
        res.tabletScreenGeo,
        idx % 2 === 0 ? res.marketsTabletMat : res.chartTabletMat,
      );
      screen2.position.z = 0.014;
      tablet2.add(screen2);
      rightArm.elbow.add(tablet2);
    }
  } else if (role === 'manager') {
    const clip = new THREE.Group();
    clip.position.set(0.02, -0.34, 0.1);
    clip.rotation.set(-0.75, 0.25, 0);
    clip.add(new THREE.Mesh(res.clipboardGeo, res.clipboardMat));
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
    baton.add(new THREE.Mesh(res.batonGeo, res.batonMat));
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
    wrench.add(new THREE.Mesh(res.wrenchShaftGeo, res.chromeToolMat));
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

  const pathXZ =
    placement.path && placement.path.length >= 3
      ? bakeClosedPathXZ(placement.path, floorY)
      : undefined;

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
    haloRing,
    visorEyeLeft,
    visorEyeRight,
    fighterEyeMat,
    species: placement.species,
    role,
    variant,
    phaseOffset: placement.phaseOffset,
    baseScale: s,
    baseY: floorY,
    pathXZ,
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
  heroTitanScale?: number;
  heroHaloScale?: number;
  includeFightScene?: boolean;
}): WorldEcosystemProfile {
  const cx = opts.cx ?? 0;
  const cz = opts.cz ?? 0;
  const r = opts.ringR;
  const o = opts.outerR;
  const cs = opts.colorShift ?? 0;
  const giantA = opts.heroTitanScale ?? 1.56;
  const giantB = opts.heroHaloScale ?? 1.48;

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
    // 1. Managers (Human + Big Sovereign Gold Crown-VIP Executive Robot!)
    { species: 'human', role: 'manager', colorIndex: 0 + cs, position: [cx - r * 0.62, cz + r * 0.88], yaw: 0.48, phaseOffset: 0.2 },
    { species: 'robot', role: 'manager', variant: 'crown-vip', colorIndex: 7 + cs, scale: giantA, position: [cx - r * 0.42, cz + r * 0.78], yaw: -2.45, phaseOffset: 1.1 },
    // 2. Security Guards (Patrolling Human Guard + Crest-Guard Shield Security Robot)
    { species: 'human', role: 'security', colorIndex: 2 + cs, position: [cx - o * 0.6, cz + o * 0.74], path: patrolLoop, speed: 0.024, phaseOffset: 0.0 },
    { species: 'robot', role: 'security', variant: 'crest-guard', colorIndex: 2 + cs, scale: 1.24, position: [cx + r * 0.74, cz + r * 0.82], yaw: -0.55, phaseOffset: 2.3 },
    // 3. Sweepers / Cleaners with animated brooms (Human + Emerald Robot)
    { species: 'human', role: 'sweeper', colorIndex: 3 + cs, position: [cx + r * 0.34, cz + r * 0.92], yaw: -0.35, phaseOffset: 0.7 },
    { species: 'robot', role: 'sweeper', colorIndex: 3 + cs, position: [cx - r * 0.92, cz + r * 0.35], yaw: 1.1, phaseOffset: 2.8 },
    // 4. File Carriers walking with stacked folders (Human + Pearl-White/Cyan Robot)
    { species: 'human', role: 'file-carrier', colorIndex: 1 + cs, position: [cx - r * 0.5, cz + r * 0.5], path: walkLoop, speed: 0.036, phaseOffset: 0.14 },
    { species: 'robot', role: 'file-carrier', colorIndex: 0 + cs, position: [cx + r * 0.5, cz - r * 0.4], path: walkLoop, speed: 0.034, phaseOffset: 0.62 },
    // 5. Mobile Phone Users checking live crypto prices (Walking Human + Halo-AI Robot)
    { species: 'human', role: 'phone-user', colorIndex: 4 + cs, position: [cx + r * 0.2, cz + r * 0.8], path: walkLoop, speed: 0.028, phaseOffset: 0.38 },
    { species: 'robot', role: 'phone-user', variant: 'halo-ai', colorIndex: 6 + cs, position: [cx + r * 0.12, cz + r * 1.02], yaw: 0.18, phaseOffset: 1.9 },
    // 6. Fast Runners zipping along clear walkways (Human + Crimson-Ruby Robot + Arctic-Teal Robot)
    { species: 'human', role: 'runner', colorIndex: 2 + cs, position: [cx - o, cz + o * 0.5], path: runnerLoop, speed: 0.068, phaseOffset: 0.05 },
    { species: 'robot', role: 'runner', colorIndex: 4 + cs, position: [cx + o, cz - o * 0.2], path: runnerLoop, speed: 0.074, phaseOffset: 0.52 },
    { species: 'robot', role: 'runner', colorIndex: 8 + cs, position: [cx, cz - o * 0.6], path: runnerLoop, speed: 0.062, phaseOffset: 0.82 },
    // 7. Expanded Active Live-Chart Tablet Traders (Human + 4 Special & Giant Trader Robots!)
    { species: 'human', role: 'trader', colorIndex: 1 + cs, position: [cx - o * 0.76, cz + r * 0.24], yaw: 0.72, phaseOffset: 0.6 },
    { species: 'robot', role: 'trader', variant: 'wing-trader', colorIndex: 9 + cs, scale: 1.18, position: [cx - o * 0.64, cz + r * 0.14], yaw: 0.45, phaseOffset: 1.8 },
    { species: 'human', role: 'trader', colorIndex: 4 + cs, position: [cx + o * 0.76, cz + r * 0.18], yaw: -0.72, phaseOffset: 1.2 },
    { species: 'robot', role: 'trader', variant: 'wing-trader', colorIndex: 6 + cs, scale: 1.16, position: [cx + o * 0.64, cz + r * 0.08], yaw: -0.45, phaseOffset: 2.6 },
    { species: 'robot', role: 'trader', variant: 'halo-ai', colorIndex: 8 + cs, scale: giantB, position: [cx + r * 0.02, cz - r * 0.72], yaw: 0.08, phaseOffset: 0.9 },
    { species: 'robot', role: 'trader', variant: 'titan', colorIndex: 5 + cs, scale: 1.28, position: [cx - r * 0.22, cz - r * 0.82], yaw: 0.26, phaseOffset: 2.1 },
    // 8. Mechanics / Engineers (Human in Hard Hat + Solar-Orange Titan Engineer Robot)
    { species: 'human', role: 'mechanic', colorIndex: 3 + cs, position: [cx - o * 0.66, cz + o * 0.62], yaw: 0.65, phaseOffset: 0.3 },
    { species: 'robot', role: 'mechanic', variant: 'titan', colorIndex: 5 + cs, scale: 1.26, position: [cx - o * 0.54, cz + o * 0.56], yaw: -2.4, phaseOffset: 1.7 },
    // 9. Friendly Socializing & Enjoying Pairs
    { species: 'human', role: 'enjoying', colorIndex: 0 + cs, position: [cx + r * 0.88, cz + r * 0.44], yaw: -1.2, phaseOffset: 0.4 },
    { species: 'robot', role: 'enjoying', colorIndex: 1 + cs, position: [cx + r * 0.74, cz + r * 0.36], yaw: 1.85, phaseOffset: 1.6 },
    { species: 'human', role: 'enjoying', colorIndex: 3 + cs, position: [cx - r * 0.18, cz + r * 1.04], yaw: 0.3, phaseOffset: 2.5 },
    { species: 'robot', role: 'enjoying', colorIndex: 7 + cs, position: [cx - r * 0.02, cz + r * 0.99], yaw: -2.6, phaseOffset: 3.1 },
    // 10. Relaxing / Seated-Break Pair
    { species: 'human', role: 'seated', colorIndex: 2 + cs, position: [cx + o * 0.52, cz + o * 0.72], yaw: -0.45, phaseOffset: 0.9 },
    { species: 'robot', role: 'seated', colorIndex: 3 + cs, position: [cx + o * 0.62, cz + o * 0.67], yaw: -0.75, phaseOffset: 2.2 },
  ];

  // Dramatic Playful Robot Fight & Break-It-Up Scene — ONLY inside World 03 (NOT #1!)
  if (opts.includeFightScene) {
    actors.push(
      // Rival Fighter A (Crimson Ruby Titan) vs Fighter B (Royal Cobalt Crest-Guard) facing each other
      {
        species: 'robot',
        role: 'fighter',
        variant: 'titan',
        colorIndex: 4,
        scale: 1.32,
        position: [cx - 1.05, cz + 6.5],
        yaw: Math.PI * 0.5,
        phaseOffset: 0.0,
      },
      {
        species: 'robot',
        role: 'fighter',
        variant: 'crest-guard',
        colorIndex: 2,
        scale: 1.28,
        position: [cx + 1.05, cz + 6.6],
        yaw: -Math.PI * 0.5,
        phaseOffset: 1.0,
      },
      // 3 Peacemakers stepping in to break it up!
      {
        species: 'robot',
        role: 'mediator',
        variant: 'crown-vip',
        colorIndex: 1,
        scale: 1.44,
        position: [cx, cz + 5.55],
        yaw: 0.0,
        phaseOffset: 0.3,
      },
      {
        species: 'human',
        role: 'mediator',
        colorIndex: 0,
        scale: 1.04,
        position: [cx - 1.88, cz + 7.15],
        yaw: 2.25,
        phaseOffset: 0.6,
      },
      {
        species: 'robot',
        role: 'mediator',
        variant: 'halo-ai',
        colorIndex: 3,
        scale: 1.22,
        position: [cx + 1.9, cz + 7.2],
        yaw: -2.25,
        phaseOffset: 0.9,
      },
      // Two nearby spectators reacting & recording on phone!
      {
        species: 'human',
        role: 'phone-user',
        colorIndex: 1,
        position: [cx - 0.15, cz + 8.65],
        yaw: Math.PI,
        phaseOffset: 1.2,
      },
      {
        species: 'robot',
        role: 'enjoying',
        colorIndex: 5,
        position: [cx + 0.85, cz + 8.55],
        yaw: -2.8,
        phaseOffset: 2.4,
      },
    );
  }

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
  heroTitanScale?: number;
}): WorldEcosystemProfile {
  const hz = opts.heroZ;
  const mz = opts.midZ;
  const lx = opts.laneX;
  const cs = opts.colorShift ?? 0;
  const giantScale = opts.heroTitanScale ?? 1.54;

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
      { species: 'robot', role: 'manager', variant: 'crown-vip', colorIndex: 7 + cs, scale: giantScale, position: [-lx * 0.34, hz + 2.0], yaw: -2.4, phaseOffset: 1.4 },
      { species: 'human', role: 'security', colorIndex: 2 + cs, position: [lx * 0.8, hz + 1.8], path: patrolLoop, speed: 0.025, phaseOffset: 0.1 },
      { species: 'robot', role: 'security', variant: 'crest-guard', colorIndex: 2 + cs, scale: 1.24, position: [lx * 0.76, hz - 2.6], yaw: -0.7, phaseOffset: 2.1 },
      { species: 'human', role: 'sweeper', colorIndex: 3 + cs, position: [lx * 0.32, hz + 2.8], yaw: -0.4, phaseOffset: 0.8 },
      { species: 'robot', role: 'sweeper', colorIndex: 3 + cs, position: [-lx * 0.78, hz - 3.0], yaw: 0.85, phaseOffset: 2.5 },
      { species: 'human', role: 'file-carrier', colorIndex: 1 + cs, position: [-lx * 0.5, hz], path: frontLoop, speed: 0.036, phaseOffset: 0.18 },
      { species: 'robot', role: 'file-carrier', colorIndex: 0 + cs, position: [lx * 0.5, hz - 2], path: frontLoop, speed: 0.035, phaseOffset: 0.68 },
      { species: 'human', role: 'phone-user', colorIndex: 4 + cs, position: [0, hz + 2.6], path: frontLoop, speed: 0.027, phaseOffset: 0.42 },
      { species: 'robot', role: 'phone-user', variant: 'halo-ai', colorIndex: 6 + cs, position: [lx * 0.12, hz + 3.4], yaw: 0.25, phaseOffset: 1.7 },
      { species: 'human', role: 'runner', colorIndex: 2 + cs, position: [-lx * 0.7, hz + 4], path: runnerBoulevard, speed: 0.055, phaseOffset: 0.05 },
      { species: 'robot', role: 'runner', colorIndex: 4 + cs, position: [lx * 0.7, mz + 2], path: runnerBoulevard, speed: 0.06, phaseOffset: 0.55 },
      { species: 'robot', role: 'runner', colorIndex: 8 + cs, position: [0, mz + 4], path: runnerBoulevard, speed: 0.052, phaseOffset: 0.82 },
      // Expanded Live-Chart Tablet Traders + Special Wing-Trader & Titan Robots
      { species: 'human', role: 'trader', colorIndex: 1 + cs, position: [-lx * 1.12, hz - 0.6], yaw: 0.85, phaseOffset: 0.5 },
      { species: 'robot', role: 'trader', variant: 'wing-trader', colorIndex: 9 + cs, scale: 1.18, position: [-lx * 0.94, hz - 1.1], yaw: 0.55, phaseOffset: 1.9 },
      { species: 'human', role: 'trader', colorIndex: 4 + cs, position: [lx * 1.12, hz - 1.4], yaw: -0.85, phaseOffset: 1.2 },
      { species: 'robot', role: 'trader', variant: 'wing-trader', colorIndex: 6 + cs, scale: 1.18, position: [lx * 0.94, hz - 1.9], yaw: -0.55, phaseOffset: 2.7 },
      { species: 'robot', role: 'trader', variant: 'titan', colorIndex: 1 + cs, scale: 1.38, position: [0, hz - 2.6], yaw: 0.0, phaseOffset: 1.1 },
      { species: 'robot', role: 'trader', variant: 'halo-ai', colorIndex: 8 + cs, scale: 1.24, position: [lx * 0.42, mz + 3.8], yaw: -0.22, phaseOffset: 2.3 },
      { species: 'human', role: 'mechanic', colorIndex: 3 + cs, position: [-lx * 1.05, hz + 3.4], yaw: 0.72, phaseOffset: 0.3 },
      { species: 'robot', role: 'mechanic', variant: 'titan', colorIndex: 5 + cs, scale: 1.24, position: [-lx * 0.86, hz + 3.2], yaw: -2.4, phaseOffset: 1.7 },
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
 * NOTE: Playful fight & break-it-up scene lives strictly in `world-03-robotic-trading-floor` ONLY (NOT #1!).
 */
export const WORLD_ECOSYSTEM_PROFILES: Record<
  Exclude<Experience3DDesignId, 'rose-bot-vault-3d'>,
  WorldEcosystemProfile
> = {
  'world-11-live-btc-robot-exchange': createPlazaProfile({
    cx: 0, cz: -1.5, ringR: 7.4, outerR: 11.4, actorScale: 1.0, colorShift: 0, heroTitanScale: 1.66, heroHaloScale: 1.54,
  }),
  'world-10-btc-crypto-ai-robot-trading': createPlazaProfile({
    cx: 0, cz: -2.0, ringR: 7.2, outerR: 11.2, actorScale: 1.02, colorShift: 1, heroTitanScale: 1.62, heroHaloScale: 1.5,
  }),
  'world-09-all-crypto-tokens-trading': createPlazaProfile({
    cx: 0, cz: -2.2, ringR: 6.4, outerR: 10.2, actorScale: 1.0, colorShift: 2, heroTitanScale: 1.56, heroHaloScale: 1.46,
  }),
  'world-08-btc-eth-forex-trading': createPlazaProfile({
    cx: 0, cz: -2.5, ringR: 6.2, outerR: 9.8, actorScale: 1.0, colorShift: 3, heroTitanScale: 1.58, heroHaloScale: 1.48,
  }),
  'world-07-crypto-ai-robot-nexus': createPlazaProfile({
    cx: 0, cz: -1.8, ringR: 6.8, outerR: 10.6, actorScale: 1.02, colorShift: 4, heroTitanScale: 1.64, heroHaloScale: 1.52,
  }),
  'world-06-crypto-data-trading': createPlazaProfile({
    cx: 0, cz: 0.0, ringR: 6.8, outerR: 10.8, actorScale: 1.02, colorShift: 5, heroTitanScale: 1.58, heroHaloScale: 1.48,
  }),
  'world-05-crypto-trading-mining': createPlazaProfile({
    cx: 3.5, cz: -4.2, ringR: 6.2, outerR: 9.8, actorScale: 1.02, colorShift: 6, heroTitanScale: 1.6, heroHaloScale: 1.48,
  }),
  'world-04-future-trading-city': createCorridorProfile({
    heroZ: 12.5, midZ: -6.0, laneX: 6.2, actorScale: 1.15, colorShift: 7, heroTitanScale: 1.62,
  }),
  'world-03-robotic-trading-floor': createPlazaProfile({
    cx: 2.2, cz: -2.8, ringR: 6.2, outerR: 9.8, actorScale: 1.02, colorShift: 2, heroTitanScale: 1.54, heroHaloScale: 1.44, includeFightScene: true,
  }),
  'intelligence-universe': createCorridorProfile({
    heroZ: 4.5, midZ: -20.0, laneX: 4.8, actorScale: 0.92, colorShift: 1, heroTitanScale: 1.52,
  }),
  'robotics-empire': createCorridorProfile({
    heroZ: 4.2, midZ: -22.0, laneX: 5.2, actorScale: 0.96, colorShift: 3, heroTitanScale: 1.68,
  }),
  'autonomous-trading-universe': createPlazaProfile({
    cx: 0, cz: -2.8, ringR: 5.6, outerR: 8.8, actorScale: 0.96, colorShift: 4, heroTitanScale: 1.52, heroHaloScale: 1.46,
  }),
  'future-tech-metropolis': createPlazaProfile({
    cx: 0, cz: 2.5, ringR: 7.5, outerR: 12.0, actorScale: 1.12, colorShift: 5, heroTitanScale: 1.64, heroHaloScale: 1.5,
  }),
  'services-universe': createCorridorProfile({
    heroZ: 3.2, midZ: -18.0, laneX: 5.0, actorScale: 0.95, colorShift: 6, heroTitanScale: 1.5,
  }),
  'web3-dimension': createCorridorProfile({
    heroZ: 3.5, midZ: -20.0, laneX: 5.0, actorScale: 0.95, colorShift: 0, heroTitanScale: 1.54,
  }),
  'ai-intelligence-lab': createCorridorProfile({
    heroZ: 3.5, midZ: -20.0, laneX: 5.0, actorScale: 0.95, colorShift: 2, heroTitanScale: 1.56,
  }),
};

/**
 * Instantiates streamlined, high-craft sculpted multi-color humanoid robots (including giant &
 * special hero variants) + realistic humans performing workplace & friendly roles inside ANY world.
 */
export function createLivingCommunityEcosystem(params: {
  designId: Experience3DDesignId;
  maxAnisotropy: number;
  isSoftwareGl: boolean;
}): BuiltCommunityEcosystem {
  const { designId, isSoftwareGl } = params;
  const profile =
    (designId !== 'rose-bot-vault-3d' && WORLD_ECOSYSTEM_PROFILES[designId]) ||
    WORLD_ECOSYSTEM_PROFILES['world-11-live-btc-robot-exchange'];

  const root = new THREE.Group();
  root.name = `LivingCommunityActors_${designId}`;

  // Compact 256×144 live handheld tablet textures (fast GPU upload, zero giant wall duplicates!)
  const chartHandle = createCompactLiveChartTablet();
  const marketsHandle = createCompactLiveMarketsTablet();

  const res = createSharedResources(chartHandle.texture, marketsHandle.texture);

  const rigs: ArticulatedRig[] = [];
  const roleSet = new Set<CommunityRole>();

  for (const placement of profile.actors) {
    const rig = buildArticulatedCharacter(res, placement, profile.actorScale, profile.floorY);
    root.add(rig.root);
    rigs.push(rig);
    roleSet.add(placement.role);
  }

  // Stagger handheld tablet texture redraws (1 texture per interval so no simultaneous GPU spikes)
  let lastTexUpdate = -10;
  let texTurn = 0;
  const texMinInterval = isSoftwareGl ? 1.8 : 0.95;

  const update = (elapsed: number, _delta: number, market: LiveUniverseMarketSnapshot) => {
    if (elapsed - lastTexUpdate >= texMinInterval) {
      lastTexUpdate = elapsed;
      if (texTurn === 0) chartHandle.update(market, elapsed);
      else marketsHandle.update(market, elapsed);
      texTurn ^= 1;
    }

    // Shared 14-second playful fight & break-it-up cycle for World 03
    const cycleU = (elapsed % FIGHT_CYCLE_SEC) / FIGHT_CYCLE_SEC; // 0..1

    for (let i = 0; i < rigs.length; i++) {
      const rig = rigs[i];
      const t = elapsed + rig.phaseOffset * 2.1;
      const s = rig.baseScale;

      // Expressive robot eye blink + floating halo spin
      if (rig.visorEyeLeft && rig.visorEyeRight) {
        const blink = Math.sin(t * 0.9) > 0.97 ? 0.2 : 1.0;
        rig.visorEyeLeft.scale.y = blink;
        rig.visorEyeRight.scale.y = blink;
      }
      if (rig.haloRing) {
        rig.haloRing.rotation.z = elapsed * 0.9 + rig.phaseOffset;
        rig.haloRing.position.y = 0.12 + Math.sin(t * 2.2) * 0.025;
      }

      // Fast O(1) pre-sampled closed-loop movement
      if (rig.pathXZ) {
        const u = ((elapsed * rig.speed + rig.phaseOffset) % 1 + 1) % 1;
        const fIdx = u * PATH_SAMPLES;
        const i0 = Math.floor(fIdx) % PATH_SAMPLES;
        const i1 = (i0 + 1) % PATH_SAMPLES;
        const frac = fIdx - Math.floor(fIdx);

        const x0 = rig.pathXZ[i0 * 2];
        const z0 = rig.pathXZ[i0 * 2 + 1];
        const x1 = rig.pathXZ[i1 * 2];
        const z1 = rig.pathXZ[i1 * 2 + 1];

        const px = x0 + (x1 - x0) * frac;
        const pz = z0 + (z1 - z0) * frac;
        rig.root.position.set(px, rig.baseY, pz);
        rig.root.rotation.y = Math.atan2(x1 - x0, z1 - z0);

        const isRun = rig.role === 'runner';
        const cadence = isRun ? 10.2 : 5.4;
        const phase = elapsed * cadence + rig.phaseOffset * 6.0;
        const stride = Math.sin(phase);
        const oppStride = -stride;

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

      if (rig.role === 'fighter') {
        // Dramatic playful robot showdown: heated pointing -> jabs/shoves -> pulled back -> flare up!
        const dir = rig.phaseOffset < 0.5 ? 1 : -1;
        let lunge = 0;
        let intensity = 0;
        if (cycleU < 0.22) {
          // Heated arguing & pointing
          lunge = Math.sin(cycleU / 0.22 * Math.PI) * 0.16;
          intensity = 0.45;
        } else if (cycleU < 0.58) {
          // Playful jabs, shoves & dodges!
          const sub = (cycleU - 0.22) / 0.36;
          lunge = 0.28 * Math.sin(sub * Math.PI * 3 + (dir > 0 ? 0 : Math.PI * 0.9));
          intensity = 1.0;
        } else if (cycleU < 0.85) {
          // Pushed back apart by mediators, shaking heads
          lunge = -0.34 * Math.sin(((cycleU - 0.58) / 0.27) * Math.PI);
          intensity = 0.35;
        } else {
          // Short standoff breathing before next flare-up
          lunge = 0.05 * Math.sin(t * 4);
          intensity = 0.2;
        }

        rig.root.position.set(rig.homeX + dir * lunge, rig.baseY, rig.homeZ);
        rig.root.rotation.y = rig.homeYaw + Math.sin(t * 5.2) * 0.14;

        const bounce = Math.abs(Math.sin(t * 7.5)) * (0.045 * intensity + 0.015);
        rig.hips.position.y = (0.95 + bounce) * s;
        rig.torso.rotation.set(0.18 * intensity, Math.sin(t * 8.2) * 0.32 * intensity, dir * 0.06 * intensity);
        rig.head.rotation.set(-0.08, Math.sin(t * 9.0) * (cycleU >= 0.58 && cycleU < 0.85 ? 0.5 : 0.18), 0);

        rig.leftHip.rotation.x = -0.26 * intensity;
        rig.rightHip.rotation.x = 0.22 * intensity;
        rig.leftKnee.rotation.x = 0.32 * intensity;
        rig.rightKnee.rotation.x = 0.28 * intensity;

        const jab = Math.sin(elapsed * 10.5 + (dir > 0 ? 0 : Math.PI));
        const rightJab = Math.max(0, jab) * intensity;
        const leftJab = Math.max(0, -jab) * intensity;

        rig.rightShoulder.rotation.set(-1.1 - rightJab * 0.55, 0, -0.25 + rightJab * 0.18);
        rig.rightElbow.rotation.x = -0.85 + rightJab * 0.72;
        rig.leftShoulder.rotation.set(-0.98 - leftJab * 0.48, 0, 0.28 - leftJab * 0.16);
        rig.leftElbow.rotation.x = -0.95 + leftJab * 0.68;

        if (rig.fighterEyeMat) {
          const flash = Math.sin(elapsed * 14 + dir) > 0;
          rig.fighterEyeMat.emissive.copy(flash ? _colorFlashRed : _colorFlashAmber);
          rig.fighterEyeMat.color.copy(flash ? _colorFlashRed : _colorFlashAmber);
          rig.fighterEyeMat.emissiveIntensity = 1.6 + intensity * 1.4;
        }
        continue;
      }

      if (rig.role === 'mediator') {
        // Peacemakers rushing in with wide outstretched "STOP / CALM DOWN!" arms!
        const intervene =
          cycleU >= 0.2 && cycleU < 0.88
            ? Math.sin(((cycleU - 0.2) / 0.68) * Math.PI)
            : 0.18;
        const stepZ = rig.phaseOffset < 0.5 ? intervene * 0.68 : -intervene * 0.28;
        rig.root.position.set(rig.homeX, rig.baseY, rig.homeZ + stepZ);
        rig.root.rotation.y = rig.homeYaw + Math.sin(t * 2.8) * 0.18;

        const wave = Math.sin(t * 6.5);
        rig.hips.position.y = (0.98 + Math.abs(wave) * 0.028 * intervene) * s;
        rig.torso.rotation.set(0.14 * intervene, wave * 0.16, 0);
        rig.head.rotation.set(-0.04, Math.sin(t * 4.2) * 0.42, 0);

        rig.leftHip.rotation.x = -0.18 * intervene;
        rig.rightHip.rotation.x = 0.16 * intervene;
        rig.leftKnee.rotation.x = 0.22 * intervene;
        rig.rightKnee.rotation.x = 0.18 * intervene;

        // Wide open stopping palms pushing rival fighters apart
        rig.leftShoulder.rotation.set(-1.12 - intervene * 0.3, 0, 0.58 + wave * 0.18);
        rig.leftElbow.rotation.x = -0.35 + wave * 0.14;
        rig.rightShoulder.rotation.set(-1.12 - intervene * 0.3, 0, -0.58 - wave * 0.18);
        rig.rightElbow.rotation.x = -0.35 - wave * 0.14;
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
        rig.hips.position.y = 0.99 * s;
        rig.torso.rotation.set(0.07, Math.sin(t * 0.8) * 0.15, 0);
        rig.head.rotation.set(0.22, Math.sin(t * 1.35) * 0.2, 0);
        rig.leftShoulder.rotation.set(-0.72, 0, 0.18);
        rig.leftElbow.rotation.x = -1.08;
        rig.rightShoulder.rotation.set(-0.68 + Math.sin(t * 5.5) * 0.08, 0, -0.22);
        rig.rightElbow.rotation.x = -1.02 + Math.cos(t * 7.8) * 0.18;
      } else if (rig.role === 'seated') {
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
