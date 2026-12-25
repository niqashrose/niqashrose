import type * as THREE from 'three';
import type { LiveUniverseMarketSnapshot } from '../intelligence-universe/useLiveUniverseMarket';

export type LivingWorldNumber = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11;

export type LivingWorldKey =
  | 'world-03-robotic-trading-floor'
  | 'world-04-future-trading-city'
  | 'world-05-crypto-trading-mining'
  | 'world-06-crypto-data-trading'
  | 'world-07-crypto-ai-robot-nexus'
  | 'world-08-btc-eth-forex-trading'
  | 'world-09-all-crypto-tokens-trading'
  | 'world-10-btc-crypto-ai-robot-trading'
  | 'world-11-live-btc-robot-exchange';

export interface LivingWorldCameraPose {
  /** Normalized homepage scroll progress [0..1] */
  t: number;
  pos: [number, number, number];
  lookAt: [number, number, number];
  fov?: number;
}

export interface LivingWorldBuildOptions {
  scene: THREE.Scene;
  maxAnisotropy: number;
  isSoftwareGl: boolean;
}

export interface LivingWorldFrameState {
  elapsed: number;
  delta: number;
  scrollProgress: number;
  /** 0 = fully clear, 1 = peak transition veil */
  transitionFade: number;
  /** Smooth atmospheric phase [0..1] for gentle lighting evolution during idle cycles */
  moodPhase: number;
  pointerX: number;
  pointerY: number;
  isMobileLayout: boolean;
  market: LiveUniverseMarketSnapshot;
}

export interface BuiltLivingWorld {
  key: LivingWorldKey;
  worldNumber: LivingWorldNumber;
  title: string;
  root: THREE.Group;
  fogColor: number;
  fogDensity: number;
  exposure: number;
  desktopCameraTrack: readonly LivingWorldCameraPose[];
  mobileCameraTrack: readonly LivingWorldCameraPose[];
  update: (state: LivingWorldFrameState) => void;
  dispose: () => void;
}

export interface LivingWorldDescriptor {
  key: LivingWorldKey;
  worldNumber: LivingWorldNumber;
  title: string;
  build: (opts: LivingWorldBuildOptions) => BuiltLivingWorld;
}

function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = clamp01((x - edge0) / Math.max(0.0001, edge1 - edge0));
  return t * t * (3 - 2 * t);
}

/**
 * Smoothly samples a camera trajectory along normalized scroll progress [0..1]
 * writing directly into pre-allocated target vectors (zero GC allocations per frame).
 */
export function sampleCameraTrack(
  track: readonly LivingWorldCameraPose[],
  scrollProgress: number,
  outPos: THREE.Vector3,
  outLook: THREE.Vector3,
): number {
  const p = clamp01(scrollProgress);
  if (track.length === 0) {
    outPos.set(0, 12, 34);
    outLook.set(0, 8, 0);
    return 44;
  }
  if (p <= track[0].t) {
    outPos.set(...track[0].pos);
    outLook.set(...track[0].lookAt);
    return track[0].fov ?? 44;
  }
  const last = track[track.length - 1];
  if (p >= last.t) {
    outPos.set(...last.pos);
    outLook.set(...last.lookAt);
    return last.fov ?? 44;
  }

  for (let i = 0; i < track.length - 1; i++) {
    const a = track[i];
    const b = track[i + 1];
    if (p >= a.t && p <= b.t) {
      const k = smoothstep(a.t, b.t, p);
      outPos.set(
        a.pos[0] + (b.pos[0] - a.pos[0]) * k,
        a.pos[1] + (b.pos[1] - a.pos[1]) * k,
        a.pos[2] + (b.pos[2] - a.pos[2]) * k,
      );
      outLook.set(
        a.lookAt[0] + (b.lookAt[0] - a.lookAt[0]) * k,
        a.lookAt[1] + (b.lookAt[1] - a.lookAt[1]) * k,
        a.lookAt[2] + (b.lookAt[2] - a.lookAt[2]) * k,
      );
      const fovA = a.fov ?? 44;
      const fovB = b.fov ?? 44;
      return fovA + (fovB - fovA) * k;
    }
  }

  outPos.set(...last.pos);
  outLook.set(...last.lookAt);
  return last.fov ?? 44;
}
