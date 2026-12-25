import test from 'node:test';
import assert from 'node:assert/strict';
import {
  MIN_WARMUP_FRAMES,
  PRELOAD_LEAD_MS,
  canBeginSeamlessMorph,
  computeNextPlaylistIndex,
  computeSmootherstep,
  resolveSafePixelRatio,
  resolveTransitionDurationMs,
  shouldPreloadNextWorld,
} from './transitionController.ts';

test('seamless morph never begins until incoming world finishes warmup (prevents black screens)', () => {
  assert.equal(
    canBeginSeamlessMorph({
      activeDesignId: 'world-11-live-btc-robot-exchange',
      targetDesignId: 'world-10-btc-crypto-ai-robot-trading',
      stagingDesignId: 'world-10-btc-crypto-ai-robot-trading',
      stagingWarmupFrames: 0,
      stagingFailed: false,
    }),
    false,
  );

  assert.equal(
    canBeginSeamlessMorph({
      activeDesignId: 'world-11-live-btc-robot-exchange',
      targetDesignId: 'world-10-btc-crypto-ai-robot-trading',
      stagingDesignId: 'world-10-btc-crypto-ai-robot-trading',
      stagingWarmupFrames: MIN_WARMUP_FRAMES - 1,
      stagingFailed: false,
    }),
    false,
  );

  // If staging failed to build, keep current world visible instead of transitioning to black
  assert.equal(
    canBeginSeamlessMorph({
      activeDesignId: 'world-11-live-btc-robot-exchange',
      targetDesignId: 'world-10-btc-crypto-ai-robot-trading',
      stagingDesignId: 'world-10-btc-crypto-ai-robot-trading',
      stagingWarmupFrames: MIN_WARMUP_FRAMES,
      stagingFailed: true,
    }),
    false,
  );

  // Ready once warm-up frames complete on matching target
  assert.equal(
    canBeginSeamlessMorph({
      activeDesignId: 'world-11-live-btc-robot-exchange',
      targetDesignId: 'world-10-btc-crypto-ai-robot-trading',
      stagingDesignId: 'world-10-btc-crypto-ai-robot-trading',
      stagingWarmupFrames: MIN_WARMUP_FRAMES,
      stagingFailed: false,
    }),
    true,
  );
});

test('intelligent preload triggers ahead of 40s rotation only when multiple worlds are assigned', () => {
  const intervalMs = 40_000;
  // Single assigned world never preloads or rotates
  assert.equal(shouldPreloadNextWorld(39_000, intervalMs, 1), false);
  // Multi-world playlist waits until PRELOAD_LEAD_MS before swap
  assert.equal(shouldPreloadNextWorld(intervalMs - PRELOAD_LEAD_MS - 500, intervalMs, 4), false);
  assert.equal(shouldPreloadNextWorld(intervalMs - PRELOAD_LEAD_MS, intervalMs, 4), true);
  assert.equal(shouldPreloadNextWorld(intervalMs, intervalMs, 4), true);
});

test('smootherstep curve is monotonic, bounded [0..1], and symmetric at 0.5', () => {
  assert.equal(computeSmootherstep(-0.2), 0);
  assert.equal(computeSmootherstep(0), 0);
  assert.equal(computeSmootherstep(0.5), 0.5);
  assert.equal(computeSmootherstep(1), 1);
  assert.equal(computeSmootherstep(1.5), 1);
  assert.ok(computeSmootherstep(0.25) < 0.25);
  assert.ok(computeSmootherstep(0.75) > 0.75);
});

test('transition durations and pixel ratios adapt cleanly for desktop, mobile, software WebGL, and reduced motion', () => {
  assert.equal(
    resolveTransitionDurationMs({ isSoftwareGl: false, isMobile: false, reducedMotion: false }),
    2800,
  );
  assert.equal(
    resolveTransitionDurationMs({ isSoftwareGl: false, isMobile: true, reducedMotion: false }),
    1800,
  );
  assert.equal(
    resolveTransitionDurationMs({ isSoftwareGl: true, isMobile: false, reducedMotion: false }),
    1200,
  );
  assert.equal(
    resolveTransitionDurationMs({ isSoftwareGl: false, isMobile: false, reducedMotion: true }),
    750,
  );

  const mobileMorph = resolveSafePixelRatio({
    devicePixelRatio: 3,
    isSoftwareGl: false,
    isMobile: true,
    isMorphing: true,
  });
  assert.equal(mobileMorph.canvasDpr, 1.5);
  assert.equal(mobileMorph.targetDpr, 1.0);

  const sw = resolveSafePixelRatio({
    devicePixelRatio: 2,
    isSoftwareGl: true,
    isMobile: false,
    isMorphing: true,
  });
  assert.equal(sw.canvasDpr, 1);
  assert.ok(sw.targetDpr <= 1);
});

test('cyclic playlist indexing wraps cleanly forward and backward', () => {
  assert.equal(computeNextPlaylistIndex(0, 1, 1), 0);
  assert.equal(computeNextPlaylistIndex(15, 16, 1), 0);
  assert.equal(computeNextPlaylistIndex(0, 16, -1), 15);
  assert.equal(computeNextPlaylistIndex(3, 16, 1), 4);
});
