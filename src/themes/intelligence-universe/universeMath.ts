export type UniverseWorldId =
  | 'ai-core'
  | 'live-trading'
  | 'robotics'
  | 'automation'
  | 'ecosystem';

export interface UniverseWorldMeta {
  id: UniverseWorldId;
  index: number;
  shortLabel: string;
  title: string;
  start: number;
  end: number;
  anchor: number;
  accentHex: string;
  fogHex: string;
  fogDensity: number;
  rimHex: string;
  rimIntensity: number;
  keyHex: string;
  keyIntensity: number;
}

export const UNIVERSE_WORLDS: readonly UniverseWorldMeta[] = [
  {
    id: 'ai-core',
    index: 0,
    shortLabel: 'AI Core',
    title: 'AI Intelligence & Neural Systems',
    start: 0.0,
    end: 0.22,
    anchor: 0.02,
    accentHex: '#FFDE1A',
    fogHex: '#04050A',
    fogDensity: 0.024,
    rimHex: '#38BDF8',
    rimIntensity: 2.2,
    keyHex: '#FFE4A0',
    keyIntensity: 2.6,
  },
  {
    id: 'live-trading',
    index: 1,
    shortLabel: 'Live Trading',
    title: 'Live Trading Technology & Market Intelligence',
    start: 0.22,
    end: 0.44,
    anchor: 0.31,
    accentHex: '#10B981',
    fogHex: '#03080D',
    fogDensity: 0.022,
    rimHex: '#10B981',
    rimIntensity: 2.5,
    keyHex: '#D8F5FF',
    keyIntensity: 2.4,
  },
  {
    id: 'robotics',
    index: 2,
    shortLabel: 'Robotics',
    title: 'Robotics & Advanced Engineering',
    start: 0.44,
    end: 0.66,
    anchor: 0.54,
    accentHex: '#F59E0B',
    fogHex: '#070608',
    fogDensity: 0.021,
    rimHex: '#FFDE1A',
    rimIntensity: 2.6,
    keyHex: '#FFD599',
    keyIntensity: 2.9,
  },
  {
    id: 'automation',
    index: 3,
    shortLabel: 'Automation',
    title: 'Autonomous AI Agents & Automation',
    start: 0.66,
    end: 0.85,
    anchor: 0.75,
    accentHex: '#A855F7',
    fogHex: '#06040D',
    fogDensity: 0.020,
    rimHex: '#A855F7',
    rimIntensity: 2.5,
    keyHex: '#E9DDFF',
    keyIntensity: 2.5,
  },
  {
    id: 'ecosystem',
    index: 4,
    shortLabel: 'Universe',
    title: 'Unified Intelligence Universe',
    start: 0.85,
    end: 1.0,
    anchor: 0.94,
    accentHex: '#FFDE1A',
    fogHex: '#040509',
    fogDensity: 0.014,
    rimHex: '#38BDF8',
    rimIntensity: 2.2,
    keyHex: '#FFE4A0',
    keyIntensity: 2.7,
  },
] as const;

/** Spatial Z coordinates of each world chamber along one continuous architectural axis */
export const WORLD_POSITIONS_Z = {
  aiCore: 0,
  trading: -34,
  robotics: -68,
  automation: -102,
} as const;

export interface CameraKeyframe {
  p: number;
  pos: [number, number, number];
  look: [number, number, number];
  fov: number;
}

const DESKTOP_CAMERA_KEYFRAMES: readonly CameraKeyframe[] = [
  // World 1: AI Core framed cleanly right-of-center while editorial hero lives left
  { p: 0.0, pos: [-2.8, 3.2, 13.8], look: [2.1, 1.35, -1.2], fov: 44 },
  { p: 0.12, pos: [-1.4, 2.8, 8.6], look: [0.6, 1.35, -3.5], fov: 46 },
  { p: 0.21, pos: [0.0, 4.4, -14.5], look: [0.0, 1.2, -32.0], fov: 48 },
  // World 2: Live Trading chamber three-quarter cockpit sweep
  { p: 0.31, pos: [-6.4, 4.8, -22.2], look: [1.6, 1.5, -34.2], fov: 44 },
  { p: 0.41, pos: [4.2, 3.8, -28.0], look: [-0.8, 1.3, -46.0], fov: 46 },
  // World 3: Robotics & Engineering Bay sweeping orbit around dual arms
  { p: 0.50, pos: [6.8, 3.4, -55.8], look: [-1.2, 2.2, -68.0], fov: 44 },
  { p: 0.61, pos: [-5.6, 4.2, -60.5], look: [0.4, 2.3, -72.0], fov: 45 },
  // World 4: Autonomous AI & Agent Matrix overview
  { p: 0.72, pos: [0.0, 7.6, -86.5], look: [0.0, 1.4, -103.5], fov: 46 },
  { p: 0.81, pos: [-5.2, 6.2, -93.0], look: [0.8, 1.8, -104.5], fov: 46 },
  // World 5: Commanding panoramic pullback seeing the entire unified axis
  { p: 0.92, pos: [14.0, 13.5, -124.0], look: [0.0, 1.6, -68.0], fov: 50 },
  { p: 1.0, pos: [0.0, 18.0, -132.0], look: [0.0, 1.0, -64.0], fov: 52 },
];

const MOBILE_CAMERA_KEYFRAMES: readonly CameraKeyframe[] = [
  // Portrait mobile: pull back slightly & elevate look target so 3D core breathes below headline
  { p: 0.0, pos: [0.0, 4.2, 17.5], look: [0.0, 2.1, -1.0], fov: 54 },
  { p: 0.14, pos: [0.0, 3.6, 10.5], look: [0.0, 1.5, -4.5], fov: 55 },
  { p: 0.22, pos: [0.0, 5.2, -13.0], look: [0.0, 1.5, -33.5], fov: 56 },
  { p: 0.32, pos: [-3.2, 6.0, -18.5], look: [0.0, 1.4, -34.0], fov: 54 },
  { p: 0.42, pos: [2.2, 4.8, -26.0], look: [0.0, 1.4, -48.0], fov: 55 },
  { p: 0.52, pos: [3.2, 4.4, -51.5], look: [0.0, 2.3, -68.0], fov: 54 },
  { p: 0.62, pos: [-2.8, 5.0, -56.5], look: [0.0, 2.3, -72.0], fov: 55 },
  { p: 0.74, pos: [0.0, 9.2, -82.0], look: [0.0, 1.5, -102.5], fov: 56 },
  { p: 0.83, pos: [-2.0, 7.6, -89.0], look: [0.0, 1.8, -103.5], fov: 56 },
  { p: 0.94, pos: [8.0, 16.5, -128.0], look: [0.0, 1.4, -68.0], fov: 58 },
  { p: 1.0, pos: [0.0, 21.0, -136.0], look: [0.0, 1.0, -64.0], fov: 60 },
];

export function clamp01(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.max(0, Math.min(1, value));
}

export function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = clamp01((x - edge0) / Math.max(1e-6, edge1 - edge0));
  return t * t * (3 - 2 * t);
}

export function getActiveWorld(progress: number): UniverseWorldMeta {
  const p = clamp01(progress);
  for (let i = UNIVERSE_WORLDS.length - 1; i >= 0; i--) {
    if (p >= UNIVERSE_WORLDS[i].start) {
      return UNIVERSE_WORLDS[i];
    }
  }
  return UNIVERSE_WORLDS[0];
}

export function getWorldActivityWeight(progress: number, worldId: UniverseWorldId): number {
  const meta = UNIVERSE_WORLDS.find((w) => w.id === worldId);
  if (!meta) return 0;
  const p = clamp01(progress);
  if (worldId === 'ecosystem') {
    return smoothstep(meta.start - 0.08, meta.start + 0.06, p);
  }
  const fadeIn = worldId === 'ai-core' ? 1 : smoothstep(meta.start - 0.12, meta.start + 0.04, p);
  const fadeOut = 1 - smoothstep(meta.end - 0.04, meta.end + 0.14, p);
  return Math.max(0, Math.min(1, fadeIn * fadeOut));
}

export function sampleCameraRig(
  progress: number,
  isPortrait: boolean,
): { pos: [number, number, number]; look: [number, number, number]; fov: number } {
  const p = clamp01(progress);
  const frames = isPortrait ? MOBILE_CAMERA_KEYFRAMES : DESKTOP_CAMERA_KEYFRAMES;

  if (p <= frames[0].p) {
    return { pos: [...frames[0].pos], look: [...frames[0].look], fov: frames[0].fov };
  }
  const last = frames[frames.length - 1];
  if (p >= last.p) {
    return { pos: [...last.pos], look: [...last.look], fov: last.fov };
  }

  let idx = 0;
  for (let i = 0; i < frames.length - 1; i++) {
    if (p >= frames[i].p && p <= frames[i + 1].p) {
      idx = i;
      break;
    }
  }

  const f0 = frames[Math.max(0, idx - 1)];
  const f1 = frames[idx];
  const f2 = frames[idx + 1];
  const f3 = frames[Math.min(frames.length - 1, idx + 2)];
  const t = clamp01((p - f1.p) / Math.max(1e-6, f2.p - f1.p));

  const catmull = (a: number, b: number, c: number, d: number, u: number) => {
    const u2 = u * u;
    const u3 = u2 * u;
    return (
      0.5 *
      (2 * b +
        (-a + c) * u +
        (2 * a - 5 * b + 4 * c - d) * u2 +
        (-a + 3 * b - 3 * c + d) * u3)
    );
  };

  return {
    pos: [
      catmull(f0.pos[0], f1.pos[0], f2.pos[0], f3.pos[0], t),
      catmull(f0.pos[1], f1.pos[1], f2.pos[1], f3.pos[1], t),
      catmull(f0.pos[2], f1.pos[2], f2.pos[2], f3.pos[2], t),
    ],
    look: [
      catmull(f0.look[0], f1.look[0], f2.look[0], f3.look[0], t),
      catmull(f0.look[1], f1.look[1], f2.look[1], f3.look[1], t),
      catmull(f0.look[2], f1.look[2], f2.look[2], f3.look[2], t),
    ],
    fov: f1.fov + (f2.fov - f1.fov) * smoothstep(0, 1, t),
  };
}

export function hexToRgbTuple(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  const num = parseInt(clean.length === 3 ? clean.replace(/(.)/g, '$1$1') : clean, 16);
  return [((num >> 16) & 255) / 255, ((num >> 8) & 255) / 255, (num & 255) / 255];
}

export function sampleLightingState(progress: number): {
  fogRgb: [number, number, number];
  fogDensity: number;
  rimRgb: [number, number, number];
  rimIntensity: number;
  keyRgb: [number, number, number];
  keyIntensity: number;
} {
  const p = clamp01(progress);
  let a = UNIVERSE_WORLDS[0];
  let b = UNIVERSE_WORLDS[0];
  let t = 0;

  for (let i = 0; i < UNIVERSE_WORLDS.length - 1; i++) {
    const curr = UNIVERSE_WORLDS[i];
    const next = UNIVERSE_WORLDS[i + 1];
    if (p >= curr.anchor && p <= next.anchor) {
      a = curr;
      b = next;
      t = smoothstep(curr.anchor, next.anchor, p);
      break;
    }
    if (p > next.anchor) {
      a = next;
      b = next;
      t = 0;
    }
  }

  const lerp3 = (c1: [number, number, number], c2: [number, number, number], u: number): [number, number, number] => [
    c1[0] + (c2[0] - c1[0]) * u,
    c1[1] + (c2[1] - c1[1]) * u,
    c1[2] + (c2[2] - c1[2]) * u,
  ];

  return {
    fogRgb: lerp3(hexToRgbTuple(a.fogHex), hexToRgbTuple(b.fogHex), t),
    fogDensity: a.fogDensity + (b.fogDensity - a.fogDensity) * t,
    rimRgb: lerp3(hexToRgbTuple(a.rimHex), hexToRgbTuple(b.rimHex), t),
    rimIntensity: a.rimIntensity + (b.rimIntensity - a.rimIntensity) * t,
    keyRgb: lerp3(hexToRgbTuple(a.keyHex), hexToRgbTuple(b.keyHex), t),
    keyIntensity: a.keyIntensity + (b.keyIntensity - a.keyIntensity) * t,
  };
}
