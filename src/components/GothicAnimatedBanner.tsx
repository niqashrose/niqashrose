import { useEffect, useRef } from 'react';
import { useSite } from '../context/SiteContext';
import {
  WAVE_BANNER_LOGICAL_HEIGHT,
  WAVE_BANNER_PERIOD_MS,
  computeWaveBannerLogicalWidth,
  draw3DWaveBannerFrame,
} from '../utils/waveBannerRenderer';

export interface GothicAnimatedBannerProps {
  text: string;
  className?: string;
}

/**
 * Live 60fps high-DPI HTML5 Canvas 3D rolling-wave animated typography:
 * Matches the exact glossy red + thick white/sage-mint 3D rolling wave look of the user's GIF
 * rendered sharply in 4K Retina quality inside the dark black button plate.
 */
export function GothicAnimatedBanner({ text, className = '' }: GothicAnimatedBannerProps) {
  const { config, reducedMotion } = useSite();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const animEnabled = config.designTheme.animations.enabled && !reducedMotion;

  const logicalWidth = computeWaveBannerLogicalWidth(text);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let disposed = false;
    let rafId = 0;

    const dpr = Math.min(3, Math.max(2, window.devicePixelRatio || 2));
    canvas.width = logicalWidth * dpr;
    canvas.height = WAVE_BANNER_LOGICAL_HEIGHT * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const startTime = performance.now();

    const renderFrame = (now: number) => {
      if (disposed) return;
      const progress = animEnabled ? ((now - startTime) % WAVE_BANNER_PERIOD_MS) / WAVE_BANNER_PERIOD_MS : 0;
      draw3DWaveBannerFrame(ctx, text, logicalWidth, WAVE_BANNER_LOGICAL_HEIGHT, progress);
      if (animEnabled) {
        rafId = window.requestAnimationFrame(renderFrame);
      }
    };

    rafId = window.requestAnimationFrame(renderFrame);
    if (document.fonts?.ready) {
      document.fonts.ready
        .then(() => {
          if (!disposed && !animEnabled) {
            draw3DWaveBannerFrame(ctx, text, logicalWidth, WAVE_BANNER_LOGICAL_HEIGHT, 0);
          }
        })
        .catch(() => {});
    }

    return () => {
      disposed = true;
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [text, logicalWidth, animEnabled]);

  return (
    <span className={`inline-flex items-center justify-center ${className}`}>
      <span className="sr-only">{text}</span>
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        width={logicalWidth * 2}
        height={WAVE_BANNER_LOGICAL_HEIGHT * 2}
        style={{ aspectRatio: `${logicalWidth} / ${WAVE_BANNER_LOGICAL_HEIGHT}` }}
        className="block h-full w-auto max-w-full"
      />
    </span>
  );
}
