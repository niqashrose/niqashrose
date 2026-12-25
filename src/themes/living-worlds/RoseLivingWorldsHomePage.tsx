import { useMemo, useEffect, useRef, useState } from 'react';
import { useSite } from '../../context/SiteContext';
import { useWebsiteTheme } from '../../context/WebsiteThemeContext';
import { AnimatedProHomePage } from '../animated-pro-view/AnimatedProHomePage';
import { useLiveUniverseMarket } from '../intelligence-universe/useLiveUniverseMarket';
import { LivingWorldsEngine3D } from './LivingWorldsEngine3D';
import type { LivingWorldKey } from './types';
import { useLivingWorldCycle } from './useLivingWorldCycle';

interface RoseLivingWorldsHomePageProps {
  worldKey: LivingWorldKey;
  onOpenEnquiry: (topic?: string) => void;
  external3DStageActive?: boolean;
}

/**
 * Rose 10 Living 3D Worlds — Independent Homepage World Host.
 *
 * Strictly preserves 100% of the existing homepage's buttons, button colors/shapes/sizes/positions,
 * navigation, headings, descriptions, sections, cards, icons, images, forms, contact details,
 * social links, header, footer, routes, APIs, and live market integrations by rendering the
 * unmodified AnimatedProHomePage directly over the living full-viewport 3D world.
 */
export function RoseLivingWorldsHomePage({
  worldKey,
  onOpenEnquiry,
  external3DStageActive = false,
}: RoseLivingWorldsHomePageProps) {
  const { reducedMotion } = useSite();
  const { previewViewport, previewThemeId } = useWebsiteTheme();
  const market = useLiveUniverseMarket();

  const scrollProgressRef = useRef(0);
  const marketRef = useRef(market);
  marketRef.current = market;

  const [webglLost, setWebglLost] = useState(false);

  const worldsForView = useMemo<readonly LivingWorldKey[]>(() => [worldKey], [worldKey]);
  const cycle = useLivingWorldCycle(worldsForView, reducedMotion);
  const forceMobileFraming = Boolean(previewThemeId) && previewViewport === 'mobile';

  // Track real homepage scroll progress [0..1] to guide the 3D city camera smoothly
  useEffect(() => {
    if (external3DStageActive) return;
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
  }, [external3DStageActive]);

  return (
    <div
      data-testid="rose-living-worlds-home"
      data-living-world={cycle.activeKey}
      className="relative w-full"
    >
      {/* Full-Viewport Fixed 3D Living World Stage (suppressed when persistent website-wide stage is active) */}
      {!external3DStageActive && (
        <div
          aria-hidden="true"
          className="fixed inset-0 z-0 h-[100dvh] w-full overflow-hidden bg-[#060A14]"
        >
          {webglLost ? (
            <div
              className="h-full w-full"
              style={{
                background:
                  'radial-gradient(circle at 72% 38%, rgba(230, 193, 90, 0.22), rgba(11, 19, 34, 0.96) 62%, #050811 100%)',
              }}
            />
          ) : (
            <LivingWorldsEngine3D
              activeWorldKey={cycle.activeKey}
              scrollProgressRef={scrollProgressRef}
              transitionFadeRef={cycle.transitionFadeRef}
              moodPhaseRef={cycle.moodPhaseRef}
              marketRef={marketRef}
              reducedMotion={reducedMotion}
              forceMobileFraming={forceMobileFraming}
              onContextLost={() => setWebglLost(true)}
            />
          )}
        </div>
      )}

      {/* Preserved Existing Homepage Content — ZERO changes to any button, heading, card, form, or section */}
      <div className="relative z-10 w-full">
        <AnimatedProHomePage
          onOpenEnquiry={onOpenEnquiry}
          livingWorldsStageMode
          forceMobileStagePreview={forceMobileFraming}
        />
      </div>
    </div>
  );
}
