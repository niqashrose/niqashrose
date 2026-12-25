import { useCallback, useEffect, useRef, useState } from 'react';
import { useSite } from '../../context/SiteContext';
import { useExperience3D } from '../../context/Experience3DContext';
import { useLiveUniverseMarket } from '../intelligence-universe/useLiveUniverseMarket';
import {
  DEFAULT_ROTATION_INTERVAL_SEC,
  type Experience3DDesignId,
  type Page3DAssignment,
} from '../../types/experience3d';
import {
  computeNextPlaylistIndex,
  shouldPreloadNextWorld,
} from './transitionController';
import { Seamless3DTransitionEngine } from './Seamless3DTransitionEngine';

export interface Universal3DStageProps {
  assignment: Page3DAssignment;
  forceMobileFraming?: boolean;
  /**
   * When true, reports active playlist index, countdown, and transition state
   * to Experience3DContext for the Owner preview banner controls.
   */
  reportToContext?: boolean;
}

/**
 * Website-Wide Persistent Seamless 3D World Stage.
 *
 * Driven by a SINGLE persistent WebGLRenderer (`Seamless3DTransitionEngine`) that never
 * tears down WebGL or flashes black between worlds or across page transitions:
 * - Plays 1 assigned 3D world continuously with zero rotation, OR
 * - Automatically preloads ONLY the next upcoming 3D world ~5.5s before rotation,
 *   warms up its shaders & offscreen render target, and executes a smooth HDR GLSL
 *   cinematic morph every configured interval (default 40s) with continuous camera
 *   movement, zero black screens, and zero scroll-position reset.
 */
export function Universal3DStage({
  assignment,
  forceMobileFraming = false,
  reportToContext = true,
}: Universal3DStageProps) {
  const { reducedMotion } = useSite();
  const { reportPlayback, stepCommandRef } = useExperience3D();
  const market = useLiveUniverseMarket();

  const designIds = assignment.designIds;
  const intervalSec = Math.max(10, assignment.rotationIntervalSec || DEFAULT_ROTATION_INTERVAL_SEC);
  const playlistKey = designIds.join('|');

  const scrollProgressRef = useRef(0);
  const moodPhaseRef = useRef(0);
  const marketRef = useRef(market);
  marketRef.current = market;

  const [activeIndex, setActiveIndex] = useState(0);
  const [preloadIndex, setPreloadIndex] = useState<number | null>(null);
  const [displayedDesignId, setDisplayedDesignId] = useState<Experience3DDesignId | null>(
    designIds[0] || null,
  );
  const [isTransitioning, setIsTransitioning] = useState(false);
  const [webglLost, setWebglLost] = useState(false);

  const activeIndexRef = useRef(0);
  const preloadIndexRef = useRef<number | null>(null);
  const isTransitioningRef = useRef(false);
  const awaitingMorphRef = useRef(false);
  const lastRotationStartRef = useRef(performance.now());
  const lastStepSeqRef = useRef(stepCommandRef.current.seq);

  // Reset playlist index cleanly when the page's assigned playlist changes
  // WITHOUT unmounting Seamless3DTransitionEngine so cross-page / switcher morphs stay zero-black.
  useEffect(() => {
    setActiveIndex(0);
    activeIndexRef.current = 0;
    setPreloadIndex(null);
    preloadIndexRef.current = null;
    awaitingMorphRef.current = false;
    lastRotationStartRef.current = performance.now();
    setWebglLost(false);
  }, [playlistKey, intervalSec]);

  // Continuously sync native document scroll progress [0..1] without ever altering window.scrollY
  useEffect(() => {
    let raf = 0;
    const sync = () => {
      raf = 0;
      const doc = document.documentElement;
      const maxScroll = Math.max(1, doc.scrollHeight - window.innerHeight);
      scrollProgressRef.current = Math.min(1, Math.max(0, window.scrollY / maxScroll));
    };
    const onScroll = () => {
      if (!raf) raf = window.requestAnimationFrame(sync);
    };
    sync();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    return () => {
      if (raf) window.cancelAnimationFrame(raf);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, []);

  // Receive authoritative transition start/finish notifications from Seamless3DTransitionEngine
  const handleEngineTransitionState = useCallback(
    (info: { displayedDesignId: Experience3DDesignId; isTransitioning: boolean }) => {
      const wasTransitioning = isTransitioningRef.current;
      isTransitioningRef.current = info.isTransitioning;
      setDisplayedDesignId(info.displayedDesignId);
      setIsTransitioning(info.isTransitioning);

      if (info.isTransitioning) {
        awaitingMorphRef.current = false;
      } else if (wasTransitioning) {
        // Fresh countdown begins only after the cinematic morph finishes cleanly
        lastRotationStartRef.current = performance.now();
        preloadIndexRef.current = null;
        setPreloadIndex(null);
        awaitingMorphRef.current = false;
      }
    },
    [],
  );

  // Fail-safe: if a staged scene fails to build, keep current world visible and keep rotation unstuck
  const handleStagingFailed = useCallback(() => {
    awaitingMorphRef.current = false;
    preloadIndexRef.current = null;
    setPreloadIndex(null);
    lastRotationStartRef.current = performance.now();
  }, []);

  // Intelligent rotation scheduler: preloads next world ahead of time & steps cleanly at intervalMs
  useEffect(() => {
    if (designIds.length === 0) return;

    const total = designIds.length;
    const intervalMs = intervalSec * 1000;
    let animRaf = 0;
    let disposed = false;

    const advanceToIndex = (rawTargetIndex: number, now: number) => {
      if (total <= 1) return;
      const safeTarget = ((rawTargetIndex % total) + total) % total;
      if (safeTarget === activeIndexRef.current) return;
      activeIndexRef.current = safeTarget;
      setActiveIndex(safeTarget);
      awaitingMorphRef.current = true;
      lastRotationStartRef.current = now;
    };

    const tick = () => {
      if (disposed) return;
      const now = performance.now();

      // Owner preview manual Prev / Next / Jump command
      if (reportToContext && stepCommandRef.current.seq !== lastStepSeqRef.current) {
        lastStepSeqRef.current = stepCommandRef.current.seq;
        lastRotationStartRef.current = now;
        if (total > 1) {
          advanceToIndex(stepCommandRef.current.targetIndex, now);
        }
      }

      const elapsedMs = now - lastRotationStartRef.current;
      moodPhaseRef.current = (elapsedMs / Math.max(1000, intervalMs)) % 1;

      const transitioningNow = isTransitioningRef.current;

      if (!transitioningNow && !awaitingMorphRef.current && total > 1 && !document.hidden) {
        // 1. Intelligently warm up ONLY the next upcoming world ~5.5s before rotation
        if (shouldPreloadNextWorld(elapsedMs, intervalMs, total)) {
          const nextIdx = computeNextPlaylistIndex(activeIndexRef.current, total, 1);
          if (preloadIndexRef.current !== nextIdx) {
            preloadIndexRef.current = nextIdx;
            setPreloadIndex(nextIdx);
          }
        }

        // 2. Trigger seamless morph when the configured rotation interval completes
        if (elapsedMs >= intervalMs) {
          const nextIdx = computeNextPlaylistIndex(activeIndexRef.current, total, 1);
          advanceToIndex(nextIdx, now);
        }
      }

      if (reportToContext) {
        const visualTransitioning = transitioningNow || awaitingMorphRef.current;
        const remainingSec =
          total > 1
            ? visualTransitioning
              ? intervalSec
              : Math.max(0, Math.ceil((intervalMs - elapsedMs) / 1000))
            : intervalSec;

        reportPlayback({
          activeDesignId: designIds[activeIndexRef.current] || null,
          activeIndex: activeIndexRef.current,
          totalCount: total,
          secondsRemaining: remainingSec,
          intervalSec,
          isTransitioning: visualTransitioning,
        });
      }

      animRaf = window.requestAnimationFrame(tick);
    };

    animRaf = window.requestAnimationFrame(tick);
    return () => {
      disposed = true;
      window.cancelAnimationFrame(animRaf);
    };
  }, [designIds, intervalSec, reportPlayback, reportToContext, stepCommandRef]);

  const safeActiveIndex = Math.min(activeIndex, Math.max(0, designIds.length - 1));
  const targetDesignId = designIds[safeActiveIndex] || designIds[0];
  if (!targetDesignId) return null;

  const preloadDesignId =
    preloadIndex !== null &&
    preloadIndex !== safeActiveIndex &&
    designIds[preloadIndex] &&
    designIds[preloadIndex] !== targetDesignId
      ? designIds[preloadIndex]
      : null;

  return (
    <div
      aria-hidden="true"
      data-testid="universal-3d-experience-stage"
      data-active-3d-world={displayedDesignId || targetDesignId}
      data-transitioning-3d={isTransitioning ? 'true' : 'false'}
      className="pointer-events-none fixed inset-0 z-0 h-[100dvh] w-full overflow-hidden bg-[#050811]"
    >
      {webglLost ? (
        <div
          className="h-full w-full"
          style={{
            background:
              'radial-gradient(circle at 68% 36%, rgba(245, 196, 81, 0.22), rgba(10, 17, 32, 0.96) 62%, #050811 100%)',
          }}
        />
      ) : (
        <Seamless3DTransitionEngine
          targetDesignId={targetDesignId}
          preloadDesignId={preloadDesignId}
          scrollProgressRef={scrollProgressRef}
          moodPhaseRef={moodPhaseRef}
          marketRef={marketRef}
          reducedMotion={reducedMotion}
          forceMobileFraming={forceMobileFraming}
          onTransitionStateChange={handleEngineTransitionState}
          onStagingFailed={handleStagingFailed}
          onContextLost={() => setWebglLost(true)}
        />
      )}
    </div>
  );
}
