import { useEffect, useRef } from 'react';
import { motion } from 'motion/react';
import { useOptionalThemeEngine } from '../../context/ThemeProvider';
import { useOptionalSite } from '../../context/SiteContext';
import type { AnimatedBackgroundPreset, ThemeId } from '../../types/themeEngine';
import { shouldPlayThemeVideoOnSurface } from '../../utils/themeVideoScope';

function InteractiveParticleCanvas({
  preset,
  animated,
  intensity,
}: {
  preset: AnimatedBackgroundPreset;
  animated: boolean;
  intensity: 'subtle' | 'balanced' | 'cinematic';
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let width = window.innerWidth;
    let height = window.innerHeight;
    let mouseX = -9999;
    let mouseY = -9999;

    const paletteByPreset: Record<AnimatedBackgroundPreset, string[]> = {
      'aurora-cyber': ['rgba(56,189,248,', 'rgba(6,182,212,', 'rgba(37,99,235,'],
      'particle-nebula': ['rgba(139,92,246,', 'rgba(236,72,153,', 'rgba(34,211,238,'],
      'gold-stardust': ['rgba(250,204,21,', 'rgba(212,175,55,', 'rgba(254,240,138,'],
      'prism-wave': ['rgba(125,211,252,', 'rgba(129,140,248,', 'rgba(94,234,212,'],
    };

    const colors = paletteByPreset[preset] || paletteByPreset['particle-nebula'];
    const isMobile = width < 768;
    const baseCount = intensity === 'cinematic' ? 64 : intensity === 'subtle' ? 28 : 44;
    const count = isMobile ? Math.min(26, baseCount) : baseCount;

    interface Dot {
      x: number;
      y: number;
      vx: number;
      vy: number;
      r: number;
      color: string;
      phase: number;
    }

    const dots: Dot[] = [];

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      canvas.width = Math.max(1, Math.floor(width * dpr));
      canvas.height = Math.max(1, Math.floor(height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (dots.length === 0) {
        for (let i = 0; i < count; i++) {
          const speedMult = intensity === 'cinematic' ? 0.55 : intensity === 'subtle' ? 0.2 : 0.35;
          dots.push({
            x: ((i * 193) % 1000) / 1000 * width,
            y: ((i * 317) % 1000) / 1000 * height,
            vx: ((((i % 7) - 3) * 0.22) || 0.16) * speedMult,
            vy: ((((i % 5) - 2) * 0.18) || -0.14) * speedMult,
            r: 1.3 + (i % 3) * 0.9,
            color: colors[i % colors.length],
            phase: i * 0.85,
          });
        }
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      mouseX = e.clientX;
      mouseY = e.clientY;
    };

    resize();
    window.addEventListener('resize', resize);
    if (animated) {
      window.addEventListener('pointermove', onPointerMove, { passive: true });
    }

    let t = 0;
    const draw = () => {
      t += animated ? 0.016 : 0;
      ctx.clearRect(0, 0, width, height);

      for (let i = 0; i < dots.length; i++) {
        const d = dots[i];
        if (animated) {
          d.x += d.vx;
          d.y += d.vy;
          // Subtle pointer repulsion
          const mdx = d.x - mouseX;
          const mdy = d.y - mouseY;
          const mDist = Math.hypot(mdx, mdy);
          if (mDist > 0 && mDist < 120) {
            d.x += (mdx / mDist) * 0.45;
            d.y += (mdy / mDist) * 0.45;
          }
          if (d.x < -16) d.x = width + 16;
          if (d.x > width + 16) d.x = -16;
          if (d.y < -16) d.y = height + 16;
          if (d.y > height + 16) d.y = -16;
        }
      }

      const maxLink = isMobile ? 120 : 165;
      for (let i = 0; i < dots.length; i++) {
        const a = dots[i];
        for (let j = i + 1; j < dots.length; j++) {
          const b = dots[j];
          const dist = Math.hypot(a.x - b.x, a.y - b.y);
          if (dist < maxLink) {
            const alpha = (1 - dist / maxLink) * 0.22;
            ctx.strokeStyle = `${a.color}${alpha.toFixed(3)})`;
            ctx.lineWidth = 0.9;
            ctx.beginPath();
            ctx.moveTo(a.x, a.y);
            ctx.lineTo(b.x, b.y);
            ctx.stroke();
          }
        }
      }

      for (let i = 0; i < dots.length; i++) {
        const d = dots[i];
        const pulse = 0.55 + 0.45 * Math.sin(t * 2 + d.phase);
        const glowR = d.r * 5;
        const grad = ctx.createRadialGradient(d.x, d.y, 0, d.x, d.y, glowR);
        grad.addColorStop(0, `${d.color}${(0.82 * pulse).toFixed(2)})`);
        grad.addColorStop(0.5, `${d.color}${(0.22 * pulse).toFixed(2)})`);
        grad.addColorStop(1, `${d.color}0)`);
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(d.x, d.y, glowR, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = `${d.color}0.95)`;
        ctx.beginPath();
        ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
        ctx.fill();
      }

      if (animated) {
        rafId = window.requestAnimationFrame(draw);
      }
    };

    draw();
    return () => {
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointermove', onPointerMove);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [preset, animated, intensity]);

  return <canvas ref={canvasRef} className="absolute inset-0 h-full w-full opacity-90" />;
}

export function GlobalThemeBackdrop() {
  const theme = useOptionalThemeEngine();
  const site = useOptionalSite();

  const prefs = theme?.activePrefs;
  const activeThemeId = prefs?.activeThemeId || 'original';
  const bg = prefs?.background;
  const reducedMotion = site?.reducedMotion || false;
  const animEnabled = Boolean(prefs?.animations.enabled) && !reducedMotion;
  const intensity = prefs?.animations.intensity || 'balanced';

  const effectiveMode =
    bg?.mode && bg.mode !== 'theme-default'
      ? bg.mode
      : activeThemeId === 'video'
        ? 'video'
        : activeThemeId === 'animated'
          ? 'animated'
          : 'theme-default';

  if (!prefs) return null;

  const activeThemeIds: ThemeId[] = (prefs as any).activeThemeIds?.length
    ? (prefs as any).activeThemeIds
    : [activeThemeId];

  // If multiple themes are combined concurrently, render layered backdrops for each active theme
  if (activeThemeIds.length > 1) {
    return (
      <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden" aria-hidden="true">
        {activeThemeIds.map((tid, idx) => {
          if (tid === 'video' && shouldPlayThemeVideoOnSurface('global-backdrop')) {
            return (
              <div key={`comb-${tid}-${idx}`} className="absolute inset-0 opacity-75">
                <video
                  src={bg?.videoUrl || '/videos/hero/01-ai-bot-gold-hologram-desk.mp4'}
                  autoPlay
                  loop
                  muted
                  playsInline
                  className="h-full w-full object-cover"
                />
              </div>
            );
          }
          if (tid === 'royal-gold') {
            return (
              <div
                key={`comb-${tid}-${idx}`}
                className="absolute inset-0 opacity-80"
                style={{
                  background:
                    'radial-gradient(circle at 25% 25%, rgba(212,175,55,0.28), transparent 50%), radial-gradient(circle at 75% 75%, rgba(180,83,9,0.2), transparent 50%)',
                }}
              />
            );
          }
          if (tid === 'animated' || tid === 'glass') {
            return (
              <div
                key={`comb-${tid}-${idx}`}
                className="absolute inset-0 opacity-70 mix-blend-screen"
                style={{
                  background:
                    tid === 'animated'
                      ? 'radial-gradient(circle at 50% 20%, rgba(139,92,246,0.32), transparent 55%), radial-gradient(circle at 20% 80%, rgba(6,182,212,0.28), transparent 55%)'
                      : 'radial-gradient(circle at 80% 20%, rgba(56,189,248,0.3), transparent 55%), radial-gradient(circle at 30% 70%, rgba(129,140,248,0.25), transparent 55%)',
                }}
              />
            );
          }
          return (
            <div
              key={`comb-${tid}-${idx}`}
              className="absolute inset-0 opacity-60 mix-blend-overlay"
              style={{
                background:
                  'radial-gradient(circle at 50% 50%, rgba(37,99,235,0.24), rgba(3,7,18,0.85))',
              }}
            />
          );
        })}
        <div className="absolute inset-0 bg-[#030712]/50" />
      </div>
    );
  }

  // Original theme with theme-default background defers seamlessly to CinematicSectionBackdrop
  if (activeThemeId === 'original' && effectiveMode === 'theme-default') {
    return null;
  }

  const brightnessPct = bg?.brightness ?? 100;
  const blurPx = bg?.blur ?? 0;
  const overlayAlpha = Math.min(0.92, Math.max(0.15, (bg?.overlayOpacity ?? 48) / 100));
  const objectPos = bg?.position || 'center';
  const objectFit = bg?.size === 'contain' ? 'object-contain' : 'object-cover';
  const filterStyle = `brightness(${brightnessPct}%)${blurPx > 0 ? ` blur(${blurPx}px)` : ''}`;
  const fallbackPoster =
    bg?.fallbackImageUrl || '/videos/hero/posters/01-ai-bot-gold-hologram-desk.jpg';

  if (effectiveMode === 'video' && !shouldPlayThemeVideoOnSurface('global-backdrop')) {
    // Video Theme playback is restricted exclusively to the Home screen hero.
    // All lower sections and sub-pages keep the sleek dark Video HUD palette without background videos.
    return (
      <div
        className="pointer-events-none fixed inset-0 z-0 overflow-hidden bg-[#02050D]"
        aria-hidden="true"
      >
        <div
          className="absolute inset-0"
          style={{
            background:
              'radial-gradient(circle at 18% 18%, rgba(14,165,233,0.14), transparent 46%), radial-gradient(circle at 82% 24%, rgba(99,102,241,0.12), transparent 48%), linear-gradient(180deg, #02050D 0%, #040B19 52%, #02050D 100%)',
          }}
        />
      </div>
    );
  }

  if (effectiveMode === 'image' && bg?.imageUrl) {
    return (
      <div
        className="pointer-events-none fixed inset-0 z-0 overflow-hidden bg-[#030712]"
        aria-hidden="true"
      >
        <img
          src={bg.imageUrl}
          alt=""
          onError={(e) => {
            const target = e.currentTarget;
            if (target.src !== fallbackPoster) target.src = fallbackPoster;
          }}
          className={`absolute inset-0 h-full w-full ${objectFit}`}
          style={{ objectPosition: objectPos, filter: filterStyle }}
        />
        <div
          className="absolute inset-0"
          style={{
            background: `linear-gradient(180deg, rgba(3,7,18,${Math.min(0.94, overlayAlpha + 0.12)}) 0%, rgba(3,7,18,${overlayAlpha}) 55%, rgba(3,7,18,${Math.min(0.95, overlayAlpha + 0.16)}) 100%)`,
          }}
        />
      </div>
    );
  }

  if (effectiveMode === 'animated' || activeThemeId === 'animated') {
    const preset: AnimatedBackgroundPreset = bg?.animatedPreset || 'particle-nebula';
    const gradientMap: Record<AnimatedBackgroundPreset, string> = {
      'aurora-cyber':
        'radial-gradient(circle at 18% 20%, rgba(14,165,233,0.34), transparent 46%), radial-gradient(circle at 82% 24%, rgba(37,99,235,0.32), transparent 48%), radial-gradient(circle at 50% 82%, rgba(6,182,212,0.28), transparent 50%), linear-gradient(160deg, #030712 0%, #06132b 52%, #030916 100%)',
      'particle-nebula':
        'radial-gradient(circle at 16% 18%, rgba(139,92,246,0.36), transparent 46%), radial-gradient(circle at 84% 22%, rgba(236,72,153,0.3), transparent 46%), radial-gradient(circle at 48% 82%, rgba(6,182,212,0.3), transparent 50%), linear-gradient(160deg, #060414 0%, #12082a 52%, #051122 100%)',
      'gold-stardust':
        'radial-gradient(circle at 20% 18%, rgba(212,175,55,0.28), transparent 46%), radial-gradient(circle at 80% 24%, rgba(245,158,11,0.22), transparent 46%), radial-gradient(circle at 52% 84%, rgba(180,83,9,0.24), transparent 50%), linear-gradient(165deg, #070604 0%, #130e07 52%, #060503 100%)',
      'prism-wave':
        'radial-gradient(circle at 14% 20%, rgba(56,189,248,0.3), transparent 46%), radial-gradient(circle at 86% 20%, rgba(129,140,248,0.3), transparent 46%), radial-gradient(circle at 50% 84%, rgba(94,234,212,0.24), transparent 48%), linear-gradient(160deg, #061228 0%, #0d2144 52%, #061124 100%)',
    };

    const orbDuration = intensity === 'cinematic' ? 11 : intensity === 'subtle' ? 24 : 16;

    return (
      <div
        className="pointer-events-none fixed inset-0 z-0 overflow-hidden"
        style={{ filter: filterStyle }}
        aria-hidden="true"
      >
        <div className="absolute inset-0" style={{ background: gradientMap[preset] }} />
        {animEnabled && (
          <>
            <motion.div
              animate={{ x: ['-12%', '16%', '-12%'], y: ['-8%', '10%', '-8%'] }}
              transition={{ duration: orbDuration, repeat: Infinity, ease: 'easeInOut' }}
              className="absolute -left-24 top-10 h-96 w-[620px] rounded-full blur-3xl opacity-45"
              style={{
                background:
                  preset === 'gold-stardust'
                    ? 'linear-gradient(120deg, rgba(212,175,55,0.42), rgba(245,158,11,0.32))'
                    : 'linear-gradient(120deg, rgba(139,92,246,0.48), rgba(6,182,212,0.42), rgba(236,72,153,0.36))',
              }}
            />
            <motion.div
              animate={{ x: ['14%', '-14%', '14%'], y: ['8%', '-10%', '8%'] }}
              transition={{ duration: orbDuration * 1.25, repeat: Infinity, ease: 'easeInOut' }}
              className="absolute -right-24 bottom-8 h-96 w-[580px] rounded-full blur-3xl opacity-40"
              style={{
                background:
                  preset === 'gold-stardust'
                    ? 'linear-gradient(120deg, rgba(250,204,21,0.36), rgba(180,83,9,0.3))'
                    : 'linear-gradient(120deg, rgba(34,211,238,0.44), rgba(59,130,246,0.4), rgba(168,85,247,0.36))',
              }}
            />
          </>
        )}
        {prefs.animations.floatingParticles && (
          <InteractiveParticleCanvas preset={preset} animated={animEnabled} intensity={intensity} />
        )}
        <div
          className="absolute inset-0"
          style={{ backgroundColor: `rgba(4, 4, 14, ${Math.min(0.6, overlayAlpha * 0.65)})` }}
        />
      </div>
    );
  }

  if (activeThemeId === 'glass') {
    return (
      <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden" aria-hidden="true">
        <div
          className="absolute inset-0"
          style={{
            background:
              'radial-gradient(circle at 14% 16%, rgba(56,189,248,0.28), transparent 44%), radial-gradient(circle at 84% 18%, rgba(129,140,248,0.26), transparent 46%), radial-gradient(circle at 52% 84%, rgba(94,234,212,0.22), transparent 48%), linear-gradient(160deg, #061228 0%, #0b2042 50%, #051124 100%)',
          }}
        />
        {animEnabled && (
          <>
            <motion.div
              animate={{ x: ['-8%', '10%', '-8%'], y: ['-4%', '6%', '-4%'] }}
              transition={{ duration: 18, repeat: Infinity, ease: 'easeInOut' }}
              className="absolute left-[8%] top-[12%] h-80 w-80 rounded-full bg-sky-400/22 blur-3xl"
            />
            <motion.div
              animate={{ x: ['8%', '-10%', '8%'], y: ['6%', '-6%', '6%'] }}
              transition={{ duration: 22, repeat: Infinity, ease: 'easeInOut' }}
              className="absolute right-[10%] bottom-[16%] h-96 w-96 rounded-full bg-indigo-400/22 blur-3xl"
            />
          </>
        )}
      </div>
    );
  }

  if (activeThemeId === 'royal-gold') {
    return (
      <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden" aria-hidden="true">
        <div
          className="absolute inset-0"
          style={{
            background:
              'radial-gradient(circle at 18% 12%, rgba(212,175,55,0.22), transparent 44%), radial-gradient(circle at 82% 20%, rgba(245,158,11,0.16), transparent 46%), radial-gradient(circle at 50% 88%, rgba(180,83,9,0.18), transparent 48%), linear-gradient(175deg, #070604 0%, #100c06 54%, #050402 100%)',
          }}
        />
        {prefs.animations.floatingParticles && (
          <InteractiveParticleCanvas
            preset="gold-stardust"
            animated={animEnabled}
            intensity={intensity === 'cinematic' ? 'balanced' : 'subtle'}
          />
        )}
      </div>
    );
  }

  return null;
}
