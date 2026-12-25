import type { Experience3DDesignId } from '../../types/experience3d';

/**
 * How early (in milliseconds) before a scheduled rotation swap to silently preload,
 * compile, and warm-up the next 3D world in GPU memory so the transition begins on
 * the exact beat with zero loading stall and zero black frames.
 */
export const PRELOAD_LEAD_MS = 5500;

/**
 * Minimum number of offscreen warm-up frames rendered into the staging WebGLRenderTarget
 * before a newly built 3D world is allowed to enter the live morph transition.
 */
export const MIN_WARMUP_FRAMES = 2;

export interface TransitionTimingProfile {
  isSoftwareGl: boolean;
  isMobile: boolean;
  reducedMotion: boolean;
}

/**
 * Computes the natural cinematic morph duration tailored to device capability and
 * accessibility preferences. Never instantaneous (no visual shock), never sluggish.
 */
export function resolveTransitionDurationMs(profile: TransitionTimingProfile): number {
  if (profile.reducedMotion) return 750;
  if (profile.isSoftwareGl) return 1200;
  if (profile.isMobile) return 1800;
  return 2800;
}

/**
 * Ken Perlin's C2-continuous smootherstep easing curve:
 * zero velocity AND zero acceleration at both endpoints (0 and 1),
 * making world transformations feel organic and nearly invisible at entry/exit.
 */
export function computeSmootherstep(t: number): number {
  const x = Math.max(0, Math.min(1, t));
  return x * x * x * (x * (x * 6 - 15) + 10);
}

/**
 * Determines whether the engine should start preparing the next world in the playlist
 * ahead of the scheduled rotation interval.
 */
export function shouldPreloadNextWorld(
  elapsedMs: number,
  intervalMs: number,
  totalWorlds: number,
): boolean {
  if (totalWorlds <= 1) return false;
  const threshold = Math.max(0, intervalMs - PRELOAD_LEAD_MS);
  return elapsedMs >= threshold;
}

/**
 * Hard zero-black-screen invariant:
 * Never permit a morph transition to start unless the target world is different from
 * the currently visible world AND its staging scene has finished building, shader
 * compilation, and warm-up frame rendering.
 */
export function canBeginSeamlessMorph(params: {
  activeDesignId: Experience3DDesignId | null;
  targetDesignId: Experience3DDesignId | null;
  stagingDesignId: Experience3DDesignId | null;
  stagingWarmupFrames: number;
  stagingFailed: boolean;
}): boolean {
  if (!params.targetDesignId) return false;
  if (params.stagingFailed) return false;
  if (params.activeDesignId === params.targetDesignId) return false;
  if (params.stagingDesignId !== params.targetDesignId) return false;
  return params.stagingWarmupFrames >= MIN_WARMUP_FRAMES;
}

/**
 * Computes the next cyclic index in a multi-world assignment playlist.
 */
export function computeNextPlaylistIndex(
  currentIndex: number,
  totalWorlds: number,
  delta: number = 1,
): number {
  if (totalWorlds <= 1) return 0;
  return (((currentIndex + delta) % totalWorlds) + totalWorlds) % totalWorlds;
}

/**
 * Computes safe pixel ratio caps so desktop remains razor-sharp while mobile devices
 * stay cool and responsive during dual-world morph compositing.
 */
export function resolveSafePixelRatio(params: {
  devicePixelRatio: number;
  isSoftwareGl: boolean;
  isMobile: boolean;
  isMorphing: boolean;
}): { canvasDpr: number; targetDpr: number } {
  const rawDpr = Math.max(1, Number.isFinite(params.devicePixelRatio) ? params.devicePixelRatio : 1);
  if (params.isSoftwareGl) {
    return { canvasDpr: 1, targetDpr: 0.85 };
  }
  if (params.isMobile) {
    const canvasDpr = Math.min(rawDpr, 1.5);
    const targetDpr = params.isMorphing ? Math.min(canvasDpr, 1.0) : canvasDpr;
    return { canvasDpr, targetDpr };
  }
  const canvasDpr = Math.min(rawDpr, 2.0);
  const targetDpr = params.isMorphing ? Math.min(canvasDpr, 1.5) : canvasDpr;
  return { canvasDpr, targetDpr };
}
