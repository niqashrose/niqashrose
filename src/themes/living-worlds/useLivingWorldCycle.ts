import { useEffect, useRef, useState } from 'react';
import type { LivingWorldKey } from './types';

export interface LivingWorldCycleState {
  activeIndex: number;
  activeKey: LivingWorldKey;
  /** True during the smooth cross-transition window between worlds */
  isTransitioning: boolean;
  /** Mutable ref [0..1] read inside WebGL animation loop without React re-renders */
  transitionFadeRef: React.MutableRefObject<number>;
  /** Mutable ref [0..1] tracking smooth atmospheric lighting phase during idle dwell */
  moodPhaseRef: React.MutableRefObject<number>;
}

const IDLE_DWELL_MS = 8500; // 8.5s (within required 7–10s idle window)
const TRANSITION_HALF_MS = 950; // Smooth 1.9s total cinematic cross-transformation

/**
 * Activity-aware scene-cycle controller for the Rose 10 Living 3D Worlds experience:
 * - While the visitor scrolls, keeps the current world locked & cancels pending transitions.
 * - After ~8.5 seconds of scroll inactivity, smoothly transforms into the next approved world
 *   while preserving the visitor's exact scroll position (never jumps or resets scrollY).
 * - If scrolling resumes during the wait or fade-in, cleanly cancels/reverses back to full clarity.
 */
export function useLivingWorldCycle(
  registeredWorlds: readonly LivingWorldKey[],
  reducedMotion: boolean,
): LivingWorldCycleState {
  const [activeIndex, setActiveIndex] = useState(0);
  const [isTransitioning, setIsTransitioning] = useState(false);

  const activeIndexRef = useRef(0);
  const transitionFadeRef = useRef(0);
  const moodPhaseRef = useRef(0);
  const worldCount = Math.max(1, registeredWorlds.length);

  activeIndexRef.current = activeIndex % worldCount;

  useEffect(() => {
    if (activeIndex >= worldCount) {
      setActiveIndex(0);
    }
  }, [activeIndex, worldCount]);

  useEffect(() => {
    if (reducedMotion || typeof window === 'undefined') {
      transitionFadeRef.current = 0;
      setIsTransitioning(false);
      return;
    }

    let idleTimer: number | null = null;
    let rafId = 0;
    let phase: 'idle' | 'fading_out' | 'fading_in' = 'idle';
    let phaseStart = 0;
    let lastScrollY = window.scrollY;

    const cancelTransition = () => {
      if (idleTimer !== null) {
        window.clearTimeout(idleTimer);
        idleTimer = null;
      }
      if (rafId) {
        window.cancelAnimationFrame(rafId);
        rafId = 0;
      }
      if (phase !== 'idle') {
        phase = 'idle';
        transitionFadeRef.current = 0;
        setIsTransitioning(false);
      }
    };

    const scheduleIdleCheck = () => {
      if (idleTimer !== null) window.clearTimeout(idleTimer);
      idleTimer = window.setTimeout(() => {
        idleTimer = null;
        beginTransition();
      }, IDLE_DWELL_MS);
    };

    const stepTransition = (now: number) => {
      const elapsed = now - phaseStart;
      if (phase === 'fading_out') {
        const p = Math.min(1, elapsed / TRANSITION_HALF_MS);
        // Smooth ease-in-out
        transitionFadeRef.current = p * p * (3 - 2 * p);
        if (p >= 1) {
          // Preserve exact scroll position while swapping world / atmospheric cycle
          const savedScrollY = window.scrollY;
          if (worldCount > 1) {
            const nextIdx = (activeIndexRef.current + 1) % worldCount;
            activeIndexRef.current = nextIdx;
            setActiveIndex(nextIdx);
          } else {
            // Single approved world active (World 01): smoothly advance atmospheric lighting mood
            moodPhaseRef.current = (moodPhaseRef.current + 0.34) % 1;
          }
          if (Math.abs(window.scrollY - savedScrollY) > 1) {
            window.scrollTo({ top: savedScrollY, behavior: 'auto' });
          }
          phase = 'fading_in';
          phaseStart = now;
        }
        rafId = window.requestAnimationFrame(stepTransition);
        return;
      }

      if (phase === 'fading_in') {
        const p = Math.min(1, elapsed / TRANSITION_HALF_MS);
        const eased = p * p * (3 - 2 * p);
        transitionFadeRef.current = 1 - eased;
        if (p >= 1) {
          transitionFadeRef.current = 0;
          phase = 'idle';
          setIsTransitioning(false);
          rafId = 0;
          scheduleIdleCheck();
          return;
        }
        rafId = window.requestAnimationFrame(stepTransition);
      }
    };

    const beginTransition = () => {
      if (worldCount <= 1) {
        // With only World 01 approved so far, gently shift city atmospheric lighting smoothly
        // without flashing a veil — ready for instant multi-world morphing once World 02 is approved.
        moodPhaseRef.current = (moodPhaseRef.current + 0.25) % 1;
        scheduleIdleCheck();
        return;
      }
      phase = 'fading_out';
      phaseStart = performance.now();
      setIsTransitioning(true);
      rafId = window.requestAnimationFrame(stepTransition);
    };

    const onScrollActivity = () => {
      const currentY = window.scrollY;
      if (Math.abs(currentY - lastScrollY) < 2) return;
      lastScrollY = currentY;
      cancelTransition();
      scheduleIdleCheck();
    };

    scheduleIdleCheck();
    window.addEventListener('scroll', onScrollActivity, { passive: true });
    window.addEventListener('wheel', onScrollActivity, { passive: true });
    window.addEventListener('touchmove', onScrollActivity, { passive: true });

    return () => {
      cancelTransition();
      window.removeEventListener('scroll', onScrollActivity);
      window.removeEventListener('wheel', onScrollActivity);
      window.removeEventListener('touchmove', onScrollActivity);
    };
  }, [reducedMotion, worldCount]);

  return {
    activeIndex: activeIndex % worldCount,
    activeKey: registeredWorlds[activeIndex % worldCount] || 'world-03-robotic-trading-floor',
    isTransitioning,
    transitionFadeRef,
    moodPhaseRef,
  };
}
