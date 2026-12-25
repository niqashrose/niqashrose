import { useEffect, useRef, useState, type ReactNode } from 'react';
import { motion, useInView, useScroll, useTransform } from 'motion/react';

interface ScrollFloatPictureProps {
  children: ReactNode;
  reducedMotion?: boolean;
  parallaxRange?: number;
  floatAmplitude?: number;
  floatDuration?: number;
  floatDelay?: number;
  className?: string;
}

/**
 * Combines scroll-driven vertical parallax ("oper nechy aana" while scrolling)
 * with subtle GPU-composited levitation when motion is enabled.
 */
export function ScrollFloatPicture({
  children,
  reducedMotion = false,
  parallaxRange = 36,
  floatAmplitude = 7,
  floatDuration = 4.6,
  floatDelay = 0,
  className = '',
}: ScrollFloatPictureProps) {
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ['start end', 'end start'],
  });
  const scrollY = useTransform(
    scrollYProgress,
    [0, 1],
    reducedMotion ? [0, 0] : [parallaxRange, -parallaxRange],
  );

  return (
    <div ref={ref} className={className}>
      <motion.div style={{ y: scrollY }}>
        <motion.div
          animate={
            reducedMotion
              ? undefined
              : { y: [-floatAmplitude, floatAmplitude, -floatAmplitude] }
          }
          transition={
            reducedMotion
              ? undefined
              : {
                  duration: floatDuration,
                  delay: floatDelay,
                  repeat: Infinity,
                  ease: 'easeInOut',
                }
          }
        >
          {children}
        </motion.div>
      </motion.div>
    </div>
  );
}

interface Web3RevealProps {
  children: ReactNode;
  delay?: number;
  reducedMotion?: boolean;
  className?: string;
  yOffset?: number;
}

/**
 * Staggered fadeInUp reveal matching digitalroar.ae WOW.js timing down the Web 3.0 page.
 */
export function Web3Reveal({
  children,
  delay = 0,
  reducedMotion = false,
  className = '',
  yOffset = 20,
}: Web3RevealProps) {
  if (reducedMotion) {
    return <div className={className}>{children}</div>;
  }

  return (
    <motion.div
      initial={{ opacity: 0.72, y: yOffset }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 'some' }}
      transition={{
        duration: 0.4,
        delay: Math.min(delay * 0.55, 0.18),
        ease: [0.16, 1, 0.3, 1],
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

interface Web3AnimatedCounterProps {
  value: string;
  reducedMotion?: boolean;
}

/**
 * Animated scroll-triggered counter (e.g. "12 +", "150 +") matching dg-counterup behavior.
 */
export function Web3AnimatedCounter({
  value,
  reducedMotion = false,
}: Web3AnimatedCounterProps) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true, amount: 0.4 });
  const match = value.match(/^(\d+)(.*)$/);
  const target = match ? parseInt(match[1], 10) : 0;
  const suffix = match ? match[2] : '';
  const [displayNum, setDisplayNum] = useState(reducedMotion ? target : 0);

  useEffect(() => {
    if (!match || reducedMotion) {
      setDisplayNum(target);
      return;
    }
    if (!inView) return;

    let raf = 0;
    const duration = 1100;
    const start = performance.now();
    const step = (now: number) => {
      const progress = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplayNum(Math.max(1, Math.round(eased * target)));
      if (progress < 1) {
        raf = requestAnimationFrame(step);
      }
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [inView, reducedMotion, target]);

  return (
    <span ref={ref}>
      {match ? `${displayNum}${suffix}` : value}
    </span>
  );
}

/* Floating golden wireframe gem bottom-left beside consultation form */
export function Web3FloatingCrystal({ reducedMotion = false }: { reducedMotion?: boolean }) {
  return (
    <motion.div
      aria-hidden="true"
      animate={
        reducedMotion
          ? undefined
          : { y: [-10, 10, -10], rotate: [-4, 5, -4] }
      }
      transition={
        reducedMotion
          ? undefined
          : { duration: 6.5, repeat: Infinity, ease: 'easeInOut' }
      }
      className="pointer-events-none select-none opacity-85"
    >
      <svg viewBox="0 0 180 180" className="h-28 w-28 sm:h-36 sm:w-36 drop-shadow-[0_0_24px_rgba(255,222,26,0.35)]">
        <polygon
          points="90,14 156,52 156,128 90,166 24,128 24,52"
          fill="rgba(255,222,26,0.06)"
          stroke="#FFDE1A"
          strokeWidth="2.2"
        />
        <polygon
          points="90,26 142,58 90,94 38,58"
          fill="rgba(255,222,26,0.12)"
          stroke="#FFDE1A"
          strokeWidth="1.4"
        />
        <polygon
          points="38,58 90,94 90,152 38,122"
          fill="rgba(255,222,26,0.04)"
          stroke="rgba(255,222,26,0.7)"
          strokeWidth="1.3"
        />
        <polygon
          points="142,58 90,94 90,152 142,122"
          fill="rgba(255,222,26,0.09)"
          stroke="rgba(255,222,26,0.8)"
          strokeWidth="1.3"
        />
        <circle cx="90" cy="94" r="3.5" fill="#FFDE1A" />
        <circle cx="90" cy="14" r="2.5" fill="#FFFFFF" />
        <circle cx="156" cy="128" r="2.5" fill="#FFDE1A" />
        <circle cx="24" cy="128" r="2.5" fill="#FFDE1A" />
      </svg>
    </motion.div>
  );
}
