import React, { useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import { useSite } from '../context/SiteContext';
import { DEFAULT_SITE_CONFIG } from '../types/cms';
import { useOptionalThemeEngine } from '../context/ThemeProvider';
import { useOptionalWebsiteTheme } from '../context/WebsiteThemeContext';
import {
  formatHeroVideoAssetUrl,
  shouldPlayThemeVideoOnSurface,
  type HomeSectionVideoAssignment,
} from '../utils/themeVideoScope';

export type BackdropVariant =
  | 'global'
  | 'ecosystem'
  | 'live-market'
  | 'intelligence'
  | 'videos'
  | 'social'
  | 'footer';

function CyberMarketCanvas({ animated }: { animated: boolean }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let width = 0;
    let height = 0;

    interface Particle {
      x: number;
      y: number;
      vx: number;
      vy: number;
      r: number;
      hue: 'cyan' | 'gold' | 'blue' | 'pink';
      phase: number;
    }

    const palette: Record<Particle['hue'], string> = {
      cyan: 'rgba(34, 211, 238, ',
      blue: 'rgba(59, 130, 246, ',
      gold: 'rgba(250, 204, 21, ',
      pink: 'rgba(244, 114, 182, ',
    };

    const particles: Particle[] = [];
    const COUNT = 54;

    const resize = () => {
      const parent = canvas.parentElement;
      width = parent ? parent.clientWidth : window.innerWidth;
      height = parent ? parent.clientHeight : window.innerHeight;
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      canvas.width = Math.max(1, Math.floor(width * dpr));
      canvas.height = Math.max(1, Math.floor(height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      if (particles.length === 0) {
        const hues: Particle['hue'][] = ['cyan', 'cyan', 'blue', 'gold', 'pink'];
        for (let i = 0; i < COUNT; i++) {
          particles.push({
            x: ((i * 197) % 1000) / 1000 * width,
            y: ((i * 313) % 1000) / 1000 * Math.min(height, 1400),
            vx: (((i % 7) - 3) * 0.14) || 0.12,
            vy: (((i % 5) - 2) * 0.11) || -0.1,
            r: 1.4 + (i % 3) * 0.9,
            hue: hues[i % hues.length],
            phase: i * 0.7,
          });
        }
      }
    };

    resize();
    window.addEventListener('resize', resize);

    let tick = 0;
    const render = () => {
      tick += animated ? 0.016 : 0;
      ctx.clearRect(0, 0, width, height);

      // 1. Cyber 3D horizon & upper mesh grid
      const horizonY = Math.min(height * 0.44, 420);
      const gridBottom = Math.min(height, 1450);

      // Subtle architectural grid lines
      ctx.save();
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.075)';
      ctx.lineWidth = 1;
      const spacing = 56;
      for (let gx = 0; gx < width; gx += spacing) {
        ctx.beginPath();
        ctx.moveTo(gx, 0);
        ctx.lineTo(gx, horizonY);
        ctx.stroke();
      }
      for (let gy = 0; gy <= horizonY; gy += spacing) {
        ctx.beginPath();
        ctx.moveTo(0, gy);
        ctx.lineTo(width, gy);
        ctx.stroke();
      }

      // Perspective 3D receding floor lines below horizon
      const vanishX = width * 0.5;
      ctx.strokeStyle = 'rgba(34, 211, 238, 0.11)';
      for (let i = -14; i <= 14; i++) {
        const bx = vanishX + i * (width / 12);
        ctx.beginPath();
        ctx.moveTo(vanishX + i * 22, horizonY);
        ctx.lineTo(bx, gridBottom);
        ctx.stroke();
      }
      const scrollOffset = animated ? (tick * 18) % 52 : 0;
      for (let row = 0; row < 16; row++) {
        const p = (row + scrollOffset / 52) / 16;
        const y = horizonY + Math.pow(p, 1.85) * (gridBottom - horizonY);
        ctx.strokeStyle = `rgba(56, 189, 248, ${(0.04 + p * 0.12).toFixed(3)})`;
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(width, y);
        ctx.stroke();
      }
      ctx.restore();

      // 2. Network constellation lines & glowing particle nodes
      const fieldH = Math.min(height, 1400);
      for (let i = 0; i < particles.length; i++) {
        const pt = particles[i];
        if (animated) {
          pt.x += pt.vx;
          pt.y += pt.vy;
          if (pt.x < -20) pt.x = width + 20;
          if (pt.x > width + 20) pt.x = -20;
          if (pt.y < -20) pt.y = fieldH + 20;
          if (pt.y > fieldH + 20) pt.y = -20;
        }
      }

      const maxDist = 185;
      for (let i = 0; i < particles.length; i++) {
        const a = particles[i];
        for (let j = i + 1; j < particles.length; j++) {
          const b = particles[j];
          const dx = a.x - b.x;
          const dy = a.y - b.y;
          const dist = Math.hypot(dx, dy);
          if (dist < maxDist) {
            const alpha = (1 - dist / maxDist) * 0.28;
            ctx.strokeStyle =
              a.hue === 'gold' || b.hue === 'gold'
                ? `rgba(250, 204, 21, ${(alpha * 0.72).toFixed(3)})`
                : `rgba(56, 189, 248, ${alpha.toFixed(3)})`;
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(a.x, a.y);
            ctx.lineTo(b.x, b.y);
            ctx.stroke();
          }
        }
      }

      for (let i = 0; i < particles.length; i++) {
        const pt = particles[i];
        const pulse = 0.65 + 0.35 * Math.sin(tick * 2.2 + pt.phase);
        const col = palette[pt.hue];
        const glowRadius = pt.r * 5.5;
        const grad = ctx.createRadialGradient(pt.x, pt.y, 0, pt.x, pt.y, glowRadius);
        grad.addColorStop(0, `${col}${(0.85 * pulse).toFixed(2)})`);
        grad.addColorStop(0.45, `${col}${(0.28 * pulse).toFixed(2)})`);
        grad.addColorStop(1, `${col}0)`);
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, glowRadius, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = `${col}0.95)`;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, pt.r, 0, Math.PI * 2);
        ctx.fill();
      }

      if (animated) {
        rafId = window.requestAnimationFrame(render);
      }
    };

    render();
    return () => {
      window.removeEventListener('resize', resize);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [animated]);

  return <canvas ref={canvasRef} className="absolute inset-0 h-full w-full opacity-95" />;
}


const MULTICOLOR_GRADIENTS: Record<BackdropVariant, string> = {
  global:
    'radial-gradient(circle at 14% 18%, rgba(6,182,212,0.34) 0%, transparent 46%), radial-gradient(circle at 86% 20%, rgba(236,72,153,0.30) 0%, transparent 48%), radial-gradient(circle at 52% 52%, rgba(124,58,237,0.32) 0%, transparent 52%), radial-gradient(circle at 20% 84%, rgba(16,185,129,0.28) 0%, transparent 46%), radial-gradient(circle at 84% 82%, rgba(245,158,11,0.24) 0%, transparent 46%), linear-gradient(155deg, #070514 0%, #100926 50%, #05131f 100%)',
  ecosystem:
    'radial-gradient(circle at 18% 22%, rgba(56,189,248,0.36) 0%, transparent 46%), radial-gradient(circle at 82% 24%, rgba(168,85,247,0.36) 0%, transparent 48%), radial-gradient(circle at 50% 82%, rgba(236,72,153,0.30) 0%, transparent 50%), radial-gradient(circle at 12% 80%, rgba(16,185,129,0.28) 0%, transparent 44%), linear-gradient(160deg, #060919 0%, #15092b 52%, #071925 100%)',
  'live-market':
    'radial-gradient(circle at 15% 15%, rgba(16,185,129,0.34) 0%, transparent 44%), radial-gradient(circle at 85% 18%, rgba(59,130,246,0.36) 0%, transparent 46%), radial-gradient(circle at 50% 50%, rgba(236,72,153,0.28) 0%, transparent 50%), radial-gradient(circle at 78% 82%, rgba(245,158,11,0.28) 0%, transparent 46%), radial-gradient(circle at 22% 85%, rgba(124,58,237,0.32) 0%, transparent 48%), linear-gradient(165deg, #050a18 0%, #110824 50%, #05151d 100%)',
  intelligence:
    'radial-gradient(circle at 20% 20%, rgba(124,58,237,0.38) 0%, transparent 48%), radial-gradient(circle at 84% 22%, rgba(6,182,212,0.34) 0%, transparent 46%), radial-gradient(circle at 60% 80%, rgba(244,114,182,0.32) 0%, transparent 48%), radial-gradient(circle at 15% 82%, rgba(250,204,21,0.22) 0%, transparent 44%), linear-gradient(160deg, #0b061c 0%, #16092e 52%, #061724 100%)',
  videos:
    'radial-gradient(circle at 16% 24%, rgba(236,72,153,0.34) 0%, transparent 46%), radial-gradient(circle at 82% 20%, rgba(245,158,11,0.28) 0%, transparent 46%), radial-gradient(circle at 52% 62%, rgba(59,130,246,0.34) 0%, transparent 50%), radial-gradient(circle at 22% 86%, rgba(16,185,129,0.28) 0%, transparent 46%), linear-gradient(155deg, #090617 0%, #170a27 50%, #061423 100%)',
  social:
    'radial-gradient(circle at 18% 20%, rgba(6,182,212,0.36) 0%, transparent 46%), radial-gradient(circle at 82% 25%, rgba(16,185,129,0.32) 0%, transparent 46%), radial-gradient(circle at 48% 80%, rgba(168,85,247,0.36) 0%, transparent 50%), radial-gradient(circle at 84% 82%, rgba(236,72,153,0.28) 0%, transparent 46%), linear-gradient(160deg, #060918 0%, #100b29 52%, #061a1e 100%)',
  footer:
    'radial-gradient(circle at 18% 30%, rgba(124,58,237,0.30) 0%, transparent 48%), radial-gradient(circle at 52% 50%, rgba(6,182,212,0.26) 0%, transparent 50%), radial-gradient(circle at 85% 40%, rgba(236,72,153,0.28) 0%, transparent 48%), linear-gradient(175deg, #060512 0%, #0d0821 55%, #040914 100%)',
};

function MultiColorSectionBackdrop({
  variant,
  animOn,
}: {
  variant: BackdropVariant;
  animOn: boolean;
}) {
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
      <div
        className="absolute inset-0"
        style={{ background: MULTICOLOR_GRADIENTS[variant] || MULTICOLOR_GRADIENTS.global }}
      />
      {animOn && (
        <>
          <motion.div
            animate={{ x: ['-10%', '14%', '-10%'], y: ['-6%', '10%', '-6%'] }}
            transition={{ duration: 16, repeat: Infinity, ease: 'easeInOut' }}
            className="absolute -left-24 top-6 h-80 w-[620px] rounded-full blur-3xl opacity-45"
            style={{
              background:
                'linear-gradient(120deg, rgba(6,182,212,0.52), rgba(168,85,247,0.48), rgba(236,72,153,0.44))',
            }}
          />
          <motion.div
            animate={{ x: ['12%', '-14%', '12%'], y: ['6%', '-8%', '6%'] }}
            transition={{ duration: 20, repeat: Infinity, ease: 'easeInOut' }}
            className="absolute -right-24 bottom-6 h-80 w-[580px] rounded-full blur-3xl opacity-40"
            style={{
              background:
                'linear-gradient(120deg, rgba(16,185,129,0.46), rgba(59,130,246,0.46), rgba(245,158,11,0.40))',
            }}
          />
        </>
      )}
      <div className="absolute inset-0 bg-[#05040d]/28" />
    </div>
  );
}

function HomeSectionVideoLayer({
  variant,
  video,
}: {
  variant: BackdropVariant;
  video: HomeSectionVideoAssignment;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const [ready, setReady] = useState(false);

  const src = formatHeroVideoAssetUrl(video.videoUrl);
  const poster = formatHeroVideoAssetUrl(video.posterUrl);

  useEffect(() => {
    setReady(false);
  }, [src]);

  useEffect(() => {
    const vid = videoRef.current;
    if (!vid) return;

    vid.muted = true;
    vid.defaultMuted = true;
    vid.playsInline = true;

    const tryPlay = () => {
      vid.muted = true;
      void vid.play().catch(() => {});
    };

    if (vid.readyState >= 2) {
      setReady(true);
    }
    tryPlay();

    const node = containerRef.current;
    if (!node || typeof IntersectionObserver === 'undefined') return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          tryPlay();
        }
      },
      { threshold: 0, rootMargin: '260px 0px' },
    );
    observer.observe(node);

    return () => {
      observer.disconnect();
    };
  }, [src]);

  return (
    <div
      ref={containerRef}
      className="pointer-events-none absolute inset-0 overflow-hidden bg-[#02050E]"
      aria-hidden="true"
    >
      {/* Mobile: unzoomed full-width video anchored at the very top of the section; Desktop: full-bleed cover */}
      <div className="relative w-full aspect-video overflow-hidden bg-[#02050E] md:absolute md:inset-0 md:h-full md:aspect-auto">
        {poster && (
          <img
            src={poster}
            alt=""
            referrerPolicy="no-referrer"
            className={`absolute inset-0 h-full w-full object-contain object-top md:object-cover md:object-center transition-opacity duration-500 ${
              ready ? 'opacity-20' : 'opacity-70'
            }`}
          />
        )}
        <video
          ref={videoRef}
          key={src}
          src={src}
          poster={poster || undefined}
          autoPlay
          loop
          muted
          playsInline
          disablePictureInPicture
          preload="auto"
          data-testid={`home-section-video-${variant}`}
          data-video-src={video.videoUrl}
          onLoadedData={() => setReady(true)}
          onCanPlay={(e) => {
            setReady(true);
            e.currentTarget.muted = true;
            e.currentTarget.play().catch(() => {});
          }}
          onPlaying={() => setReady(true)}
          className={`absolute inset-0 h-full w-full object-contain object-top md:object-cover md:object-center contrast-[1.06] saturate-[1.08] transition-opacity duration-500 ${
            ready ? 'opacity-85 md:opacity-72' : 'opacity-0'
          }`}
        />
        {/* Smooth mobile bottom fade into #02050E; balanced full-bleed scrim on desktop */}
        <div className="absolute inset-0 bg-gradient-to-b from-[#02050E]/28 via-[#02050E]/38 to-[#02050E] md:from-[#02050E]/74 md:via-[#020612]/58 md:to-[#02050E]/78" />
      </div>
      <div
        className="absolute inset-x-0 top-0 h-px opacity-55"
        style={{
          background:
            'linear-gradient(90deg, transparent 6%, rgba(34,211,238,0.5) 50%, transparent 94%)',
        }}
      />
    </div>
  );
}

export function CinematicSectionBackdrop({
  variant,
  homeSectionVideo,
}: {
  variant: BackdropVariant;
  homeSectionVideo?: HomeSectionVideoAssignment | null;
}) {
  const { config, reducedMotion } = useSite();
  const themeEngine = useOptionalThemeEngine();
  const websiteTheme = useOptionalWebsiteTheme();

  // Animated Pro View renders one continuous global Rainbow Multi-Color Fluid Glow canvas across all pages
  if (websiteTheme?.effectiveThemeId === 'animated-pro-view') {
    return null;
  }

  const dt = config.designTheme;
  const bgMode = dt.backgroundMode || 'real';

  const activeThemeId = themeEngine?.activeThemeId || 'original';
  const customBgMode = themeEngine?.activePrefs.background.mode || 'theme-default';

  // When Video Theme is active on the Home page, each lower section renders its own distinct existing video
  if (
    variant !== 'global' &&
    homeSectionVideo?.videoUrl &&
    shouldPlayThemeVideoOnSurface('home-section')
  ) {
    return <HomeSectionVideoLayer variant={variant} video={homeSectionVideo} />;
  }

  // When a non-original Dynamic Theme or custom Background Studio mode is active,
  // let GlobalThemeBackdrop own the cohesive full-site canvas and keep section transitions sleek & harmonious.
  if (activeThemeId !== 'original' || customBgMode !== 'theme-default') {
    const isGlobal = variant === 'global';
    if (isGlobal) return null;
    const accent =
      activeThemeId === 'royal-gold'
        ? '#D4AF37'
        : activeThemeId === 'animated'
          ? '#A78BFA'
          : activeThemeId === 'glass'
            ? '#7DD3FC'
            : '#22D3EE';
    return (
      <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
        <div
          className="absolute inset-x-0 top-0 h-px opacity-50"
          style={{
            background: `linear-gradient(90deg, transparent 6%, ${accent}88 50%, transparent 94%)`,
          }}
        />
      </div>
    );
  }

  const animOn =
    dt.animations.enabled && dt.animations.sectionBackdrops && !reducedMotion;

  if (bgMode === 'original') {
    const isGlobalOriginal = variant === 'global';
    const origTheme = isGlobalOriginal
      ? {
          backgroundColor: DEFAULT_SITE_CONFIG.designTheme.backgroundColor,
          gradientTo: '#060E20',
          accentColor: DEFAULT_SITE_CONFIG.designTheme.accentColor,
        }
      : DEFAULT_SITE_CONFIG.designTheme.sectionThemes[variant];

    return (
      <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
        <div
          className="absolute inset-0"
          style={{
            background: isGlobalOriginal
              ? `linear-gradient(180deg, ${origTheme.backgroundColor} 0%, ${origTheme.gradientTo} 55%, ${origTheme.backgroundColor} 100%)`
              : `linear-gradient(165deg, ${origTheme.backgroundColor} 0%, ${origTheme.gradientTo} 55%, ${origTheme.backgroundColor} 100%)`,
          }}
        />
        {!isGlobalOriginal && (
          <div
            className="absolute inset-x-0 top-0 h-px opacity-45"
            style={{
              background: `linear-gradient(90deg, transparent 5%, ${origTheme.accentColor}66 50%, transparent 95%)`,
            }}
          />
        )}
      </div>
    );
  }

  if (bgMode === 'dark') {
    return (
      <div className="pointer-events-none absolute inset-0 bg-[#000000]" aria-hidden="true" />
    );
  }

  if (bgMode === 'multicolor') {
    return <MultiColorSectionBackdrop variant={variant} animOn={animOn} />;
  }

  if (bgMode === 'video' && !shouldPlayThemeVideoOnSurface('section-backdrop')) {
    const isGlobalSection = variant === 'global';
    return (
      <div className="pointer-events-none absolute inset-0 overflow-hidden bg-[#02040a]" aria-hidden="true">
        <div
          className="absolute inset-0"
          style={{
            background: isGlobalSection
              ? 'linear-gradient(180deg, #02040a 0%, #050d1e 55%, #02040a 100%)'
              : 'radial-gradient(circle at 20% 18%, rgba(6,182,212,0.10), transparent 48%), linear-gradient(170deg, #02040a 0%, #061124 55%, #02040a 100%)',
          }}
        />
        {!isGlobalSection && (
          <div
            className="absolute inset-x-0 top-0 h-px opacity-45"
            style={{
              background: 'linear-gradient(90deg, transparent 6%, rgba(34,211,238,0.45) 50%, transparent 94%)',
            }}
          />
        )}
      </div>
    );
  }

  const isGlobal = variant === 'global';
  const theme = isGlobal
    ? {
        backgroundColor: '#030712',
        gradientTo: '#071329',
        accentColor: dt.accentColor || '#06B6D4',
      }
    : dt.sectionThemes[variant];

  const intensityOpacity =
    dt.animations.intensity === 'cinematic'
      ? 0.42
      : dt.animations.intensity === 'subtle'
        ? 0.16
        : 0.28;

  const durationBase =
    dt.animations.speed === 'dynamic' ? 9 : dt.animations.speed === 'slow' ? 22 : 14;

  const secondaryColor =
    variant === 'intelligence' || isGlobal
      ? dt.secondaryGlowColor || '#7C3AED'
      : variant === 'live-market'
        ? '#EC4899'
        : dt.skyBlueColor || '#38BDF8';

  const bullColor = '#10B981';
  const bearColor = '#F43F5E';

  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
      {/* Multi-stop gradient canvas controlled by CMS */}
      <div
        className="absolute inset-0"
        style={{
          background: isGlobal
            ? `radial-gradient(circle at 14% 16%, rgba(6,182,212,0.11) 0%, transparent 44%), radial-gradient(circle at 86% 24%, rgba(124,58,237,0.10) 0%, transparent 46%), radial-gradient(circle at 52% 84%, rgba(16,185,129,0.08) 0%, transparent 48%), linear-gradient(175deg, #030712 0%, #050D21 55%, #030712 100%)`
            : variant === 'live-market'
              ? `radial-gradient(circle at 14% 12%, rgba(6,182,212,0.22) 0%, transparent 42%), radial-gradient(circle at 86% 18%, rgba(59,130,246,0.22) 0%, transparent 44%), radial-gradient(circle at 48% 36%, rgba(236,72,153,0.11) 0%, transparent 46%), radial-gradient(circle at 76% 74%, rgba(250,204,21,0.08) 0%, transparent 44%), linear-gradient(180deg, #020614 0%, #050E24 46%, #030817 100%)`
              : `radial-gradient(circle at 15% 15%, ${theme.accentColor}26 0%, transparent 48%), radial-gradient(circle at 85% 80%, ${secondaryColor}22 0%, transparent 52%), linear-gradient(165deg, ${theme.backgroundColor} 0%, ${theme.gradientTo} 55%, ${theme.backgroundColor} 100%)`,
        }}
      />

      {variant === 'live-market' && <CyberMarketCanvas animated={animOn} />}

      {/* Top glowing hairline transition */}
      {!isGlobal && (
        <div
          className="absolute inset-x-0 top-0 h-px opacity-60"
          style={{
            background: `linear-gradient(90deg, transparent 5%, ${theme.accentColor}88 35%, ${secondaryColor}99 65%, transparent 95%)`,
          }}
        />
      )}

      {/* Slow drifting ambient light beams (compositor transform/opacity only) */}
      {animOn && (
        <>
          <motion.div
            animate={{
              x: ['-12%', '14%', '-12%'],
              y: ['-6%', '8%', '-6%'],
              opacity: [intensityOpacity * 0.45, intensityOpacity * 0.85, intensityOpacity * 0.45],
            }}
            transition={{
              duration: durationBase,
              repeat: Infinity,
              ease: 'easeInOut',
            }}
            className="absolute -left-24 top-10 h-72 w-[680px] rounded-full blur-3xl"
            style={{
              background: `linear-gradient(120deg, ${theme.accentColor}36, ${secondaryColor}28, transparent)`,
              transform: 'rotate(-12deg)',
            }}
          />

          <motion.div
            animate={{
              x: ['10%', '-15%', '10%'],
              opacity: [intensityOpacity * 0.35, intensityOpacity * 0.72, intensityOpacity * 0.35],
            }}
            transition={{
              duration: durationBase * 1.25,
              repeat: Infinity,
              ease: 'easeInOut',
            }}
            className="absolute -right-24 bottom-8 h-64 w-[520px] rounded-full blur-3xl"
            style={{
              background: `linear-gradient(120deg, transparent, ${secondaryColor}30, ${dt.skyBlueColor || '#38BDF8'}24)`,
            }}
          />
        </>
      )}

      {/* Subtle architectural financial grid (skipped when CyberMarketCanvas already draws rich 3D grid) */}
      {variant !== 'live-market' && (
        <div
          className="absolute inset-0 opacity-[0.045]"
          style={{
            backgroundImage: `linear-gradient(to right, ${theme.accentColor} 1px, transparent 1px), linear-gradient(to bottom, ${theme.accentColor} 1px, transparent 1px)`,
            backgroundSize: variant === 'intelligence' ? '48px 48px' : '72px 72px',
          }}
        />
      )}

      {/* Global & section candlestick silhouette layer (bullish emerald + bearish rose, very low opacity) */}
      {(isGlobal || variant === 'live-market' || variant === 'ecosystem') && (
        <motion.svg
          viewBox="0 0 1200 220"
          className={`absolute bottom-0 inset-x-0 w-full ${isGlobal ? 'h-44 opacity-[0.13]' : 'h-40 opacity-[0.16]'}`}
          preserveAspectRatio="none"
          animate={animOn ? { x: [0, -28, 0] } : undefined}
          transition={{ duration: durationBase * 1.2, repeat: Infinity, ease: 'easeInOut' }}
        >
          {[
            40, 90, 140, 190, 240, 290, 340, 390, 440, 490, 540, 590, 640, 690, 740, 790, 840, 890,
            940, 990, 1040, 1090, 1140,
          ].map((x, idx) => {
            const bull = idx % 3 !== 1;
            const h = 24 + ((idx * 23) % 78);
            const y = 175 - h - ((idx * 17) % 38);
            const color = bull ? bullColor : bearColor;
            return (
              <g key={x}>
                <line
                  x1={x}
                  y1={y - 14}
                  x2={x}
                  y2={y + h + 12}
                  stroke={color}
                  strokeWidth="1.8"
                  opacity="0.85"
                />
                <rect x={x - 6} y={y} width="12" height={h} rx="2" fill={color} opacity="0.72" />
                {idx % 6 === 2 && (
                  <polygon
                    points={bull ? `${x},${y + h + 20} ${x - 4},${y + h + 28} ${x + 4},${y + h + 28}` : `${x},${y - 20} ${x - 4},${y - 28} ${x + 4},${y - 28}`}
                    fill={bull ? '#34D399' : '#FB7185'}
                    opacity="0.75"
                  />
                )}
              </g>
            );
          })}
        </motion.svg>
      )}

      {/* AI intelligence neural network mesh & floating signal paths */}
      {(isGlobal || variant === 'intelligence' || variant === 'videos' || variant === 'social') && (
        <motion.svg
          viewBox="0 0 1000 300"
          className={`absolute right-0 ${isGlobal ? 'top-16 opacity-[0.13]' : 'top-6 opacity-20'} w-full max-w-5xl h-64`}
          animate={animOn ? { opacity: isGlobal ? [0.09, 0.16, 0.09] : [0.14, 0.28, 0.14] } : undefined}
          transition={{ duration: durationBase * 0.9, repeat: Infinity, ease: 'easeInOut' }}
        >
          <path
            d="M80 210 L240 130 L420 170 L610 85 L790 140 L940 60"
            fill="none"
            stroke={secondaryColor}
            strokeWidth="1.5"
            strokeDasharray="6 6"
          />
          <path
            d="M120 90 L310 210 L510 100 L700 220 L890 110"
            fill="none"
            stroke="#38BDF8"
            strokeWidth="1.2"
          />
          <path
            d="M240 130 L310 210 M420 170 L510 100 M610 85 L700 220"
            fill="none"
            stroke="#10B981"
            strokeWidth="0.9"
            opacity="0.65"
          />
          {[
            [80, 210],
            [240, 130],
            [420, 170],
            [610, 85],
            [790, 140],
            [940, 60],
            [310, 210],
            [510, 100],
            [700, 220],
          ].map(([cx, cy], i) => (
            <circle
              key={i}
              cx={cx}
              cy={cy}
              r="3.8"
              fill={i % 3 === 0 ? '#10B981' : i % 3 === 1 ? '#38BDF8' : '#A78BFA'}
            />
          ))}
        </motion.svg>
      )}

      {variant === 'ecosystem' && (
        <motion.div
          animate={animOn ? { rotate: 360 } : undefined}
          transition={{ duration: durationBase * 4, repeat: Infinity, ease: 'linear' }}
          className="absolute -right-40 -top-40 h-[460px] w-[460px] rounded-full border border-dashed opacity-15"
          style={{ borderColor: theme.accentColor }}
        />
      )}

      {/* Subtle floating market signal tags & particles on tablet/desktop */}
      {animOn && (
        <div className="absolute inset-0 hidden md:block">
          {[
            { left: '6%', top: '24%', text: '▲ +2.84%', color: '#34D399', delay: 0 },
            { left: '84%', top: '19%', text: 'AI MATRIX · BOS', color: '#38BDF8', delay: 1.4 },
            { left: '12%', top: '76%', text: 'FVG SYNC', color: '#A78BFA', delay: 2.2 },
            { left: '88%', top: '72%', text: '▼ VOL DELTA', color: '#FB7185', delay: 0.9 },
          ].map((tag, idx) => (
            <motion.span
              key={idx}
              animate={{
                y: [0, -14, 0],
                opacity: [0.12, 0.28, 0.12],
              }}
              transition={{
                duration: 7 + idx * 1.1,
                repeat: Infinity,
                delay: tag.delay,
                ease: 'easeInOut',
              }}
              style={{
                left: tag.left,
                top: tag.top,
                color: tag.color,
              }}
              className="absolute font-mono-tabular text-[10px] font-semibold tracking-widest uppercase select-none"
            >
              {tag.text}
            </motion.span>
          ))}

          {[
            { left: '8%', top: '22%', size: 4, delay: 0 },
            { left: '24%', top: '72%', size: 3, delay: 1.1 },
            { left: '46%', top: '18%', size: 5, delay: 0.6 },
            { left: '68%', top: '65%', size: 4, delay: 1.8 },
            { left: '82%', top: '28%', size: 3, delay: 0.9 },
            { left: '92%', top: '78%', size: 4, delay: 2.1 },
          ].map((p, idx) => (
            <motion.span
              key={idx}
              animate={{
                y: [0, -16, 0],
                opacity: [0.22, 0.68, 0.22],
              }}
              transition={{
                duration: 5 + idx * 0.8,
                repeat: Infinity,
                delay: p.delay,
                ease: 'easeInOut',
              }}
              style={{
                left: p.left,
                top: p.top,
                width: p.size,
                height: p.size,
                backgroundColor: idx % 2 === 0 ? theme.accentColor : secondaryColor,
              }}
              className="absolute rounded-full"
            />
          ))}
        </div>
      )}
    </div>
  );
}

export function ScrollReveal({
  children,
  className = '',
  delay = 0,
}: {
  children: React.ReactNode;
  className?: string;
  delay?: number;
}) {
  const { config, reducedMotion } = useSite();
  const active =
    config.designTheme.animations.enabled &&
    config.designTheme.animations.scrollReveals &&
    !reducedMotion;

  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(!active);

  useEffect(() => {
    if (!active) {
      setVisible(true);
      return;
    }

    const node = ref.current;
    if (!node) {
      setVisible(true);
      return;
    }

    const checkVisible = () => {
      const rect = node.getBoundingClientRect();
      if (rect.top <= window.innerHeight + 140 && rect.bottom >= -140) {
        setVisible(true);
        return true;
      }
      return false;
    };

    if (checkVisible()) return;

    let observer: IntersectionObserver | null = null;
    if (typeof IntersectionObserver !== 'undefined') {
      observer = new IntersectionObserver(
        (entries) => {
          if (entries.some((entry) => entry.isIntersecting)) {
            setVisible(true);
            observer?.disconnect();
          }
        },
        { threshold: 0, rootMargin: '120px 0px' },
      );
      observer.observe(node);
    }

    const onScroll = () => {
      if (checkVisible()) {
        window.removeEventListener('scroll', onScroll);
        observer?.disconnect();
      }
    };
    window.addEventListener('scroll', onScroll, { passive: true });

    const safetyTimer = window.setTimeout(() => {
      checkVisible();
    }, 650);

    return () => {
      observer?.disconnect();
      window.removeEventListener('scroll', onScroll);
      window.clearTimeout(safetyTimer);
    };
  }, [active]);

  if (!active) {
    return <div className={className}>{children}</div>;
  }

  return (
    <motion.div
      ref={ref}
      initial={visible ? false : { opacity: 0, y: 18 }}
      animate={visible ? { opacity: 1, y: 0 } : { opacity: 0, y: 18 }}
      transition={{ duration: 0.45, delay: Math.min(delay, 0.16), ease: [0.16, 1, 0.3, 1] }}
      className={className}
    >
      {children}
    </motion.div>
  );
}
