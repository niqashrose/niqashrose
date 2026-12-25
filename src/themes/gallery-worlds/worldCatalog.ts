import { clamp01, smoothstep } from '../intelligence-universe/universeMath';

export type GalleryWorldDesignId =
  | 'robotics-empire'
  | 'autonomous-trading-universe'
  | 'future-tech-metropolis';

export interface WorldChapterMeta {
  id: string;
  shortLabel: string;
  eyebrow: string;
  title: string;
  accentHex: string;
  start: number;
  end: number;
}

export interface WorldCameraKeyframe {
  p: number;
  pos: [number, number, number];
  look: [number, number, number];
  fov: number;
}

export interface GalleryWorldSpec {
  id: GalleryWorldDesignId;
  slotCode: string;
  name: string;
  shortName: string;
  tagline: string;
  description: string;
  heroEyebrow: string;
  heroAccentWord: string;
  accentHex: string;
  secondaryHex: string;
  surfaceHex: string;
  bgHex: string;
  borderTint: string;
  /** Distinct layout chrome style so each world feels structurally unique */
  layoutStyle: 'cyber-grid' | 'foundry-blueprint' | 'quantum-glass' | 'command-ops' | 'metropolis-horizon';
  visualRepresentationNote?: string;
  chapters: readonly WorldChapterMeta[];
  desktopKeyframes: readonly WorldCameraKeyframe[];
  mobileKeyframes: readonly WorldCameraKeyframe[];
}

export const GALLERY_WORLD_SPECS: Record<GalleryWorldDesignId, GalleryWorldSpec> = {
  'robotics-empire': {
    id: 'robotics-empire',
    slotCode: 'Design 05 · Engineering Foundry',
    name: 'Rose Robotics Empire',
    shortName: 'Robotics Empire',
    tagline: 'Heavy Engineering Foundry · Humanoid Lab · Autonomous Production',
    description:
      'A monumental aerospace robotics empire with overhead gantry cranes, synchronized 5-DOF welding arms along a moving production line, a glass humanoid calibration lab, and interlocking mechanical gear walls.',
    heroEyebrow: 'Robotics Empire · Bay 01 Heavy Foundry',
    heroAccentWord: 'Robotics Engineering',
    accentHex: '#F59E0B',
    secondaryHex: '#38BDF8',
    surfaceHex: '#120E0B',
    bgHex: '#090707',
    borderTint: 'rgba(245, 158, 11, 0.38)',
    layoutStyle: 'foundry-blueprint',
    chapters: [
      { id: 'chapter-1', shortLabel: 'Foundry', eyebrow: 'Bay 01 · Structural Hall', title: 'Heavy Gantry & Crane Bay', accentHex: '#F59E0B', start: 0.0, end: 0.22 },
      { id: 'chapter-2', shortLabel: 'Assembly', eyebrow: 'Bay 02 · Production Line', title: 'Autonomous Robotic Arms', accentHex: '#FFDE1A', start: 0.22, end: 0.45 },
      { id: 'chapter-3', shortLabel: 'Humanoids', eyebrow: 'Bay 03 · Calibration Dais', title: 'Humanoid Robotics Lab', accentHex: '#38BDF8', start: 0.45, end: 0.68 },
      { id: 'chapter-4', shortLabel: 'Hydraulics', eyebrow: 'Bay 04 · Mechanical Forge', title: 'Gear & Piston Core', accentHex: '#F97316', start: 0.68, end: 0.86 },
      { id: 'chapter-5', shortLabel: 'Catwalk', eyebrow: 'Bay 05 · Command Overlook', title: 'Empire Production View', accentHex: '#FFDE1A', start: 0.86, end: 1.0 },
    ],
    desktopKeyframes: [
      { p: 0.0, pos: [-5.5, 4.4, 16.0], look: [2.2, 2.8, -6.0], fov: 44 },
      { p: 0.16, pos: [-4.2, 3.8, 3.0], look: [0.6, 2.2, -24.0], fov: 45 },
      { p: 0.32, pos: [7.2, 3.6, -18.0], look: [-0.8, 2.0, -30.0], fov: 44 },
      { p: 0.50, pos: [-6.6, 3.8, -46.0], look: [0.6, 2.6, -58.0], fov: 43 },
      { p: 0.64, pos: [6.2, 4.2, -52.0], look: [-0.4, 2.6, -60.0], fov: 44 },
      { p: 0.79, pos: [-5.4, 5.8, -74.0], look: [0.0, 3.4, -88.0], fov: 46 },
      { p: 0.92, pos: [12.5, 11.5, -104.0], look: [0.0, 2.4, -52.0], fov: 50 },
      { p: 1.0, pos: [0.0, 14.5, -112.0], look: [0.0, 2.2, -48.0], fov: 52 },
    ],
    mobileKeyframes: [
      { p: 0.0, pos: [0.0, 5.2, 20.0], look: [0.0, 3.0, -6.0], fov: 54 },
      { p: 0.28, pos: [3.2, 4.4, -15.0], look: [0.0, 2.2, -30.0], fov: 54 },
      { p: 0.54, pos: [-3.4, 4.6, -44.0], look: [0.0, 2.6, -58.0], fov: 53 },
      { p: 0.78, pos: [2.8, 6.2, -72.0], look: [0.0, 3.2, -88.0], fov: 55 },
      { p: 1.0, pos: [0.0, 17.0, -116.0], look: [0.0, 2.2, -48.0], fov: 59 },
    ],
  },

  'autonomous-trading-universe': {
    id: 'autonomous-trading-universe',
    slotCode: 'Design 07 · AI Operations Center',
    name: 'Rose Autonomous Trading Universe',
    shortName: 'Auto Ops',
    tagline: 'Multi-Agent Operations Deck · Robot Stations · Strategy Consensus',
    description:
      'A sleek amphitheater trading operations center where six articulated humanoid robot operators work at curved triple-monitor desks, exchange luminous inter-agent signal arcs, and study live market walls.',
    heroEyebrow: 'Autonomous Trading Universe · Deck 01 Mission Control',
    heroAccentWord: 'Autonomous Operations',
    accentHex: '#10B981',
    secondaryHex: '#FFDE1A',
    surfaceHex: '#061112',
    bgHex: '#04080C',
    borderTint: 'rgba(16, 185, 129, 0.38)',
    layoutStyle: 'command-ops',
    visualRepresentationNote:
      'Displays stream real market telemetry from Trade With Rose endpoints. Humanoid robot trading stations and strategy arcs are visual representations only — never live exchange order execution.',
    chapters: [
      { id: 'chapter-1', shortLabel: 'Ops Deck', eyebrow: 'Deck 01 · Amphitheater Entry', title: 'AI Operations Center', accentHex: '#10B981', start: 0.0, end: 0.22 },
      { id: 'chapter-2', shortLabel: 'Robot Desks', eyebrow: 'Deck 02 · Active Stations', title: 'Humanoid Operator Pods', accentHex: '#22D3EE', start: 0.22, end: 0.45 },
      { id: 'chapter-3', shortLabel: 'Signal Mesh', eyebrow: 'Deck 03 · Agent Relay', title: 'Inter-Agent Signal Arcs', accentHex: '#FFDE1A', start: 0.45, end: 0.68 },
      { id: 'chapter-4', shortLabel: 'Strategy Wall', eyebrow: 'Deck 04 · Live Telemetry', title: 'Panoramic Market Displays', accentHex: '#34D399', start: 0.68, end: 0.86 },
      { id: 'chapter-5', shortLabel: 'Overlook', eyebrow: 'Deck 05 · Command Balcony', title: 'Full Operations Vista', accentHex: '#FFDE1A', start: 0.86, end: 1.0 },
    ],
    desktopKeyframes: [
      { p: 0.0, pos: [-7.5, 6.2, 16.5], look: [1.5, 2.2, -4.0], fov: 44 },
      { p: 0.18, pos: [-10.2, 3.6, 5.5], look: [-3.2, 2.0, -4.8], fov: 43 },
      { p: 0.35, pos: [9.8, 3.8, 4.2], look: [2.8, 2.1, -5.2], fov: 43 },
      { p: 0.52, pos: [0.0, 5.2, 3.8], look: [0.0, 3.6, -12.5], fov: 46 },
      { p: 0.70, pos: [-5.6, 4.4, -3.5], look: [0.4, 3.8, -16.5], fov: 44 },
      { p: 0.86, pos: [11.5, 11.2, 17.0], look: [0.0, 2.6, -7.5], fov: 48 },
      { p: 1.0, pos: [0.0, 14.2, 22.5], look: [0.0, 2.2, -8.0], fov: 50 },
    ],
    mobileKeyframes: [
      { p: 0.0, pos: [0.0, 7.6, 20.5], look: [0.0, 2.4, -4.5], fov: 55 },
      { p: 0.28, pos: [-6.4, 4.6, 8.5], look: [-1.5, 2.0, -4.5], fov: 54 },
      { p: 0.54, pos: [0.0, 6.4, 6.0], look: [0.0, 3.6, -13.0], fov: 55 },
      { p: 0.78, pos: [3.2, 5.6, -1.5], look: [0.0, 3.6, -16.5], fov: 54 },
      { p: 1.0, pos: [0.0, 16.5, 26.0], look: [0.0, 2.2, -8.0], fov: 58 },
    ],
  },

  'future-tech-metropolis': {
    id: 'future-tech-metropolis',
    slotCode: 'Design 08 · Unified Tech City',
    name: 'Rose Future Technology Metropolis',
    shortName: 'Future City',
    tagline: 'Connected 4-District Metropolis · Orbital Ring · Unified Ecosystem',
    description:
      'A vast interconnected futuristic technology metropolis uniting a live financial skyline district, a heavy robotics foundry quarter, an AI supercomputer citadel, and autonomous transit around a central golden orbital nexus spire.',
    heroEyebrow: 'Future Technology Metropolis · Grand Nexus Spire',
    heroAccentWord: 'Unified Metropolis',
    accentHex: '#FFDE1A',
    secondaryHex: '#38BDF8',
    surfaceHex: '#0A0D18',
    bgHex: '#04060E',
    borderTint: 'rgba(255, 222, 26, 0.36)',
    layoutStyle: 'metropolis-horizon',
    visualRepresentationNote:
      'Financial district displays stream real market data from Trade With Rose feeds. Automated city operations and trading scenes are visual representations only.',
    chapters: [
      { id: 'chapter-1', shortLabel: 'Nexus Spire', eyebrow: 'Zone 01 · Central Arcology', title: 'Golden Orbital Nexus', accentHex: '#FFDE1A', start: 0.0, end: 0.22 },
      { id: 'chapter-2', shortLabel: 'Market Quarter', eyebrow: 'Zone 02 · East District', title: 'Live Exchange Skyline', accentHex: '#10B981', start: 0.22, end: 0.45 },
      { id: 'chapter-3', shortLabel: 'Robotics Bay', eyebrow: 'Zone 03 · West District', title: 'Mega-Robotics Foundry', accentHex: '#F59E0B', start: 0.45, end: 0.68 },
      { id: 'chapter-4', shortLabel: 'AI Citadel', eyebrow: 'Zone 04 · North District', title: 'Neural Compute Monoliths', accentHex: '#A855F7', start: 0.68, end: 0.86 },
      { id: 'chapter-5', shortLabel: 'Metropolis', eyebrow: 'Zone 05 · Aerial Panorama', title: 'Connected City Horizon', accentHex: '#38BDF8', start: 0.86, end: 1.0 },
    ],
    desktopKeyframes: [
      { p: 0.0, pos: [-9.0, 12.0, 28.0], look: [3.2, 6.4, 0.0], fov: 46 },
      { p: 0.18, pos: [6.0, 9.5, 22.0], look: [14.0, 4.5, 4.0], fov: 46 },
      { p: 0.34, pos: [24.0, 7.2, 13.5], look: [15.5, 3.8, -2.0], fov: 45 },
      { p: 0.50, pos: [-4.0, 9.0, 14.0], look: [-15.5, 3.6, -2.0], fov: 46 },
      { p: 0.64, pos: [-25.0, 6.8, 9.5], look: [-15.5, 3.4, -3.0], fov: 45 },
      { p: 0.78, pos: [-7.5, 9.6, -10.0], look: [0.0, 5.2, -22.0], fov: 46 },
      { p: 0.91, pos: [22.0, 22.0, -34.0], look: [0.0, 5.0, 0.0], fov: 50 },
      { p: 1.0, pos: [0.0, 28.0, 42.0], look: [0.0, 5.5, -2.0], fov: 52 },
    ],
    mobileKeyframes: [
      { p: 0.0, pos: [0.0, 14.5, 34.0], look: [0.0, 6.5, 0.0], fov: 56 },
      { p: 0.30, pos: [22.0, 9.2, 18.0], look: [14.0, 4.0, -1.0], fov: 55 },
      { p: 0.56, pos: [-23.0, 8.8, 15.0], look: [-14.5, 3.6, -2.0], fov: 55 },
      { p: 0.78, pos: [0.0, 11.5, -6.0], look: [0.0, 5.2, -22.0], fov: 56 },
      { p: 1.0, pos: [0.0, 32.0, 48.0], look: [0.0, 5.0, -2.0], fov: 60 },
    ],
  },
};

export const GALLERY_WORLD_IDS: readonly GalleryWorldDesignId[] = [
  'robotics-empire',
  'autonomous-trading-universe',
  'future-tech-metropolis',
] as const;

export function isGalleryWorldDesignId(id: string): id is GalleryWorldDesignId {
  return (GALLERY_WORLD_IDS as readonly string[]).includes(id);
}

export function sampleWorldCamera(
  frames: readonly WorldCameraKeyframe[],
  progress: number,
): { pos: [number, number, number]; look: [number, number, number]; fov: number } {
  const p = clamp01(progress);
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

export function getActiveChapter(
  chapters: readonly WorldChapterMeta[],
  progress: number,
): WorldChapterMeta {
  const p = clamp01(progress);
  for (let i = chapters.length - 1; i >= 0; i--) {
    if (p >= chapters[i].start) return chapters[i];
  }
  return chapters[0];
}
