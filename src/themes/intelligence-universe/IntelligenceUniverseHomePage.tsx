import { useCallback, useEffect, useRef, useState } from 'react';
import { useSite } from '../../context/SiteContext';
import { UniverseEngine3D } from './UniverseEngine3D';
import { UniverseScrollOverlay } from './UniverseScrollOverlay';
import { useLiveUniverseMarket } from './useLiveUniverseMarket';
import {
  clamp01,
  getActiveWorld,
  type UniverseWorldId,
} from './universeMath';

export interface IntelligenceUniverseHomePageProps {
  onOpenEnquiry: (topic?: string) => void;
  external3DStageActive?: boolean;
}

/**
 * Full-page Intelligence Universe homepage experience.
 * One continuous native-scroll-driven Three.js WebGL world sits behind the
 * interactive DOM storytelling overlay — zero scroll-jacking, real live
 * market telemetry, complete disposal on unmount.
 */
export function IntelligenceUniverseHomePage({
  onOpenEnquiry,
  external3DStageActive = false,
}: IntelligenceUniverseHomePageProps) {
  const { reducedMotion } = useSite();
  const market = useLiveUniverseMarket();

  const scrollProgressRef = useRef(0);
  const marketRef = useRef(market);
  marketRef.current = market;

  const [activeWorldId, setActiveWorldId] = useState<UniverseWorldId>('ai-core');
  const [scrollProgress, setScrollProgress] = useState(0);
  const [webglUnavailable, setWebglUnavailable] = useState(false);

  const lastWorldRef = useRef<UniverseWorldId>('ai-core');
  const lastUiProgressRef = useRef(0);

  // Sync native document scroll position to the 3D camera rig ref
  useEffect(() => {
    let rafId = 0;

    const updateScroll = () => {
      rafId = 0;
      const doc = document.documentElement;
      const maxScroll = Math.max(1, doc.scrollHeight - window.innerHeight);
      const next = clamp01(window.scrollY / maxScroll);
      scrollProgressRef.current = next;

      const world = getActiveWorld(next);
      if (world.id !== lastWorldRef.current) {
        lastWorldRef.current = world.id;
        setActiveWorldId(world.id);
      }
      if (Math.abs(next - lastUiProgressRef.current) >= 0.008 || next === 0 || next === 1) {
        lastUiProgressRef.current = next;
        setScrollProgress(next);
      }
    };

    const schedule = () => {
      if (!rafId) {
        rafId = window.requestAnimationFrame(updateScroll);
      }
    };

    updateScroll();
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule, { passive: true });

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
    };
  }, []);

  const handleJumpToWorld = useCallback(
    (worldId: UniverseWorldId) => {
      const target = document.getElementById(`universe-world-${worldId}`);
      if (!target) return;
      const top = Math.max(0, target.getBoundingClientRect().top + window.scrollY - 64);
      window.scrollTo({
        top,
        behavior: reducedMotion ? 'auto' : 'smooth',
      });
    },
    [reducedMotion],
  );

  const handleContextLost = useCallback(() => {
    setWebglUnavailable(true);
  }, []);

  return (
    <div
      data-testid="intelligence-universe-page"
      className={`relative w-full min-h-screen ${external3DStageActive ? 'bg-transparent' : 'bg-[#04050A]'} overflow-x-clip`}
    >
      {/* Single Full-Viewport Persistent WebGL Canvas (suppressed when website-wide stage is active) */}
      {!external3DStageActive && (
        <div className="fixed inset-0 z-0 pointer-events-auto">
          {!webglUnavailable ? (
            <UniverseEngine3D
              scrollProgressRef={scrollProgressRef}
              marketRef={marketRef}
              reducedMotion={reducedMotion}
              onSelectWorld={handleJumpToWorld}
              onContextLost={handleContextLost}
            />
          ) : (
            <div
              aria-hidden="true"
              className="h-full w-full bg-[radial-gradient(ellipse_65%_50%_at_70%_25%,rgba(56,189,248,0.16),transparent_65%),radial-gradient(ellipse_60%_50%_at_25%_65%,rgba(255,222,26,0.12),transparent_70%),#04050A]"
            />
          )}
        </div>
      )}

      {/* Interactive Semantic DOM Storytelling Overlay */}
      <UniverseScrollOverlay
        activeWorldId={activeWorldId}
        scrollProgress={scrollProgress}
        market={market}
        webglUnavailable={webglUnavailable}
        onJumpToWorld={handleJumpToWorld}
        onOpenEnquiry={onOpenEnquiry}
      />
    </div>
  );
}
