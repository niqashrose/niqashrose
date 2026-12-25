import React, { useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';

export type ScrollRevealDirection = 'up' | 'left' | 'right' | 'zoom' | 'fade';

interface ScrollRevealProps {
  children: React.ReactNode;
  direction?: ScrollRevealDirection;
  delay?: number;
  duration?: number;
  className?: string;
  reducedMotion?: boolean;
}

/**
 * Bi-directional smooth GPU scroll-reveal animation.
 * Triggers naturally both when scrolling down AND when scrolling back up (once: false).
 */
export function ScrollReveal({
  children,
  direction = 'up',
  delay = 0,
  duration = 0.58,
  className = '',
  reducedMotion = false,
}: ScrollRevealProps) {
  if (reducedMotion) {
    return <div className={className}>{children}</div>;
  }

  const hiddenState =
    direction === 'left'
      ? { opacity: 0, x: -34, y: 0, scale: 1 }
      : direction === 'right'
        ? { opacity: 0, x: 34, y: 0, scale: 1 }
        : direction === 'zoom'
          ? { opacity: 0, x: 0, y: 14, scale: 0.94 }
          : direction === 'fade'
            ? { opacity: 0, x: 0, y: 0, scale: 1 }
            : { opacity: 0, x: 0, y: 30, scale: 1 };

  return (
    <motion.div
      initial={hiddenState}
      whileInView={{ opacity: 1, x: 0, y: 0, scale: 1 }}
      viewport={{ once: false, amount: 0.12 }}
      transition={{
        duration,
        delay,
        ease: [0.16, 1, 0.3, 1],
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

interface MagneticButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  children: React.ReactNode;
  strength?: number;
  reducedMotion?: boolean;
}

/**
 * Magnetic hover CTA button: gently pulls toward cursor on desktop pointer hover,
 * settles smoothly within 180ms, and stays steady on mobile touch screens.
 */
export function MagneticButton({
  children,
  strength = 0.22,
  reducedMotion = false,
  className = '',
  onMouseMove,
  onMouseLeave,
  ...rest
}: MagneticButtonProps) {
  const ref = useRef<HTMLButtonElement>(null);
  const [offset, setOffset] = useState({ x: 0, y: 0 });

  const handleMove = (e: React.MouseEvent<HTMLButtonElement>) => {
    onMouseMove?.(e);
    if (reducedMotion || window.matchMedia('(pointer: coarse)').matches) return;
    const el = ref.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const relX = e.clientX - (rect.left + rect.width / 2);
    const relY = e.clientY - (rect.top + rect.height / 2);
    setOffset({
      x: Math.max(-10, Math.min(10, relX * strength)),
      y: Math.max(-7, Math.min(7, relY * strength)),
    });
  };

  const handleLeave = (e: React.MouseEvent<HTMLButtonElement>) => {
    onMouseLeave?.(e);
    setOffset({ x: 0, y: 0 });
  };

  return (
    <motion.button
      ref={ref}
      animate={{ x: offset.x, y: offset.y }}
      transition={{ type: 'spring', stiffness: 320, damping: 22, mass: 0.5 }}
      whileTap={reducedMotion ? undefined : { scale: 0.97 }}
      onMouseMove={handleMove}
      onMouseLeave={handleLeave}
      className={className}
      {...(rest as Record<string, unknown>)}
    >
      {children}
    </motion.button>
  );
}

interface TiltGlassCardProps {
  children: React.ReactNode;
  className?: string;
  onClick?: () => void;
  asButton?: boolean;
  reducedMotion?: boolean;
  glowAccent?: 'gold' | 'aurora';
}

/**
 * Premium 3D tilt hover glassmorphism card with gradient border shimmer
 * and cursor-following soft neon spotlight. Automatically flat on touch devices.
 */
export function TiltGlassCard({
  children,
  className = '',
  onClick,
  asButton = false,
  reducedMotion = false,
  glowAccent = 'aurora',
}: TiltGlassCardProps) {
  const ref = useRef<HTMLDivElement>(null);
  const [tilt, setTilt] = useState({ rx: 0, ry: 0, mx: 50, my: 50, active: false });

  const handleMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (reducedMotion || window.matchMedia('(pointer: coarse)').matches) return;
    const el = ref.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const px = (e.clientX - rect.left) / Math.max(1, rect.width);
    const py = (e.clientY - rect.top) / Math.max(1, rect.height);
    const ry = (px - 0.5) * 8; // Subtle refined 3D tilt (+/- 4 deg)
    const rx = (0.5 - py) * 7;
    setTilt({ rx, ry, mx: px * 100, my: py * 100, active: true });
  };

  const handleLeave = () => {
    setTilt((prev) => ({ ...prev, rx: 0, ry: 0, active: false }));
  };

  const spotlightBg =
    glowAccent === 'gold'
      ? `radial-gradient(340px circle at ${tilt.mx}% ${tilt.my}%, rgba(255, 222, 26, 0.16), transparent 65%)`
      : `radial-gradient(360px circle at ${tilt.mx}% ${tilt.my}%, rgba(168, 85, 247, 0.18), rgba(56, 189, 248, 0.1) 40%, transparent 70%)`;

  const innerContent = (
    <div
      ref={ref}
      onMouseMove={handleMove}
      onMouseLeave={handleLeave}
      style={
        reducedMotion
          ? undefined
          : {
              transform: `perspective(950px) rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg) translateZ(0)`,
              transition: tilt.active
                ? 'transform 110ms cubic-bezier(0.16, 1, 0.3, 1)'
                : 'transform 320ms cubic-bezier(0.16, 1, 0.3, 1)',
            }
      }
      className={`group relative overflow-hidden rounded-2xl p-[1px] bg-gradient-to-br from-white/20 via-white/8 to-[#FFDE1A]/25 hover:from-[#FFDE1A]/60 hover:via-[#C084FC]/45 hover:to-[#38BDF8]/55 transition-colors duration-300 shadow-[0_20px_50px_-24px_rgba(0,0,0,0.85)] hover:shadow-[0_24px_60px_-20px_rgba(168,85,247,0.28)] ${className}`}
    >
      <div className="relative flex h-full w-full flex-col overflow-hidden rounded-[15px] bg-[#08080F]/72 backdrop-blur-xl">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-0 transition-opacity duration-300"
          style={{
            opacity: tilt.active ? 1 : 0,
            background: spotlightBg,
          }}
        />
        <div className="relative z-10 flex h-full w-full flex-col">{children}</div>
      </div>
    </div>
  );

  if (asButton && onClick) {
    return (
      <button
        type="button"
        onClick={onClick}
        className="block h-full w-full text-left cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFDE1A] rounded-2xl"
      >
        {innerContent}
      </button>
    );
  }

  return innerContent;
}

/**
 * Subtle drifting background micro-particles layered gently above the WebGL dark aurora.
 * Ultra-lightweight 2D canvas, pauses when tab hidden, zero visual clutter.
 */
export function SubtleAmbientParticles({ reducedMotion = false }: { reducedMotion?: boolean }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (reducedMotion) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let width = window.innerWidth;
    let height = window.innerHeight;
    let rafId = 0;
    let disposed = false;

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    const count = width < 768 ? 16 : 32;
    const palette = [
      'rgba(255, 222, 26, ',
      'rgba(192, 132, 252, ',
      'rgba(56, 189, 248, ',
      'rgba(255, 255, 255, ',
    ];

    const particles = Array.from({ length: count }, (_, idx) => ({
      x: Math.random() * width,
      y: Math.random() * height,
      r: 0.8 + Math.random() * 1.5,
      vx: (Math.random() - 0.5) * 0.18,
      vy: -0.08 - Math.random() * 0.16,
      alpha: 0.14 + Math.random() * 0.24,
      phase: Math.random() * Math.PI * 2,
      color: palette[idx % palette.length],
    }));

    let mx = -999;
    let my = -999;
    const onMove = (e: PointerEvent) => {
      mx = e.clientX;
      my = e.clientY;
    };

    window.addEventListener('pointermove', onMove, { passive: true });
    window.addEventListener('resize', resize, { passive: true });

    let t = 0;
    const tick = () => {
      if (disposed) return;
      if (!document.hidden) {
        t += 0.015;
        ctx.clearRect(0, 0, width, height);

        for (let i = 0; i < particles.length; i++) {
          const p = particles[i];
          p.x += p.vx + Math.sin(t + p.phase) * 0.12;
          p.y += p.vy;

          const dx = p.x - mx;
          const dy = p.y - my;
          const d = Math.hypot(dx, dy);
          if (d < 130 && d > 1) {
            p.x += (dx / d) * 0.45;
            p.y += (dy / d) * 0.45;
          }

          if (p.y < -12) {
            p.y = height + 12;
            p.x = Math.random() * width;
          }
          if (p.x < -12) p.x = width + 12;
          if (p.x > width + 12) p.x = -12;

          const pulse = p.alpha * (0.72 + Math.sin(t * 2 + p.phase) * 0.28);
          ctx.fillStyle = `${p.color}${pulse.toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);

    return () => {
      disposed = true;
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('resize', resize);
    };
  }, [reducedMotion]);

  if (reducedMotion) return null;

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none block h-full w-full"
    />
  );
}
