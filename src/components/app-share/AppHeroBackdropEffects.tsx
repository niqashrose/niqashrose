import { motion } from 'motion/react';
import type { AppThemeVariant } from './appThemeLogic';

interface AppHeroBackdropEffectsProps {
  variant: AppThemeVariant;
  reducedMotion?: boolean;
}

export function AppHeroBackdropEffects({
  variant,
  reducedMotion = false,
}: AppHeroBackdropEffectsProps) {
  if (variant === 'signals-radar') {
    return (
      <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
        {/* Crisp Radar Range Rings */}
        <svg
          viewBox="0 0 800 500"
          className="absolute -right-24 -top-16 h-[560px] w-[860px] opacity-30"
          fill="none"
        >
          <circle cx="520" cy="220" r="95" stroke="#10B981" strokeOpacity="0.28" strokeWidth="1" />
          <circle cx="520" cy="220" r="175" stroke="#10B981" strokeOpacity="0.18" strokeDasharray="6 8" strokeWidth="1" />
          <circle cx="520" cy="220" r="255" stroke="#FFDE1A" strokeOpacity="0.16" strokeWidth="1" />
          <line x1="220" y1="220" x2="780" y2="220" stroke="#10B981" strokeOpacity="0.14" />
          <line x1="520" y1="0" x2="520" y2="480" stroke="#10B981" strokeOpacity="0.14" />
        </svg>

        {!reducedMotion && (
          <motion.div
            className="absolute right-[10%] top-[6%] h-[420px] w-[420px] rounded-full opacity-25"
            style={{
              background:
                'conic-gradient(from 0deg, rgba(16,185,129,0.42), transparent 55deg, transparent 360deg)',
            }}
            animate={{ rotate: 360 }}
            transition={{ duration: 14, repeat: Infinity, ease: 'linear' }}
          />
        )}
      </div>
    );
  }

  if (variant === 'bot-engine') {
    return (
      <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
        <svg
          viewBox="0 0 1440 520"
          className="h-full w-full opacity-35"
          preserveAspectRatio="none"
          fill="none"
        >
          <defs>
            <linearGradient id="bot-beam-a" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#FFDE1A" stopOpacity="0" />
              <stop offset="50%" stopColor="#FFDE1A" stopOpacity="0.55" />
              <stop offset="100%" stopColor="#F59E0B" stopOpacity="0" />
            </linearGradient>
          </defs>
          <path d="M0 110 H480 L560 180 H1440" stroke="url(#bot-beam-a)" strokeWidth="1.2" />
          <path d="M0 360 H620 L700 280 H1440" stroke="url(#bot-beam-a)" strokeWidth="1.2" />
          <path d="M220 0 V520" stroke="#FFDE1A" strokeOpacity="0.06" strokeWidth="1" />
          <path d="M1220 0 V520" stroke="#FFDE1A" strokeOpacity="0.06" strokeWidth="1" />
        </svg>

        {!reducedMotion && (
          <motion.div
            className="absolute inset-y-0 left-0 w-44"
            style={{
              background:
                'linear-gradient(90deg, transparent, rgba(255,222,26,0.08), transparent)',
            }}
            animate={{ x: ['-15vw', '110vw'] }}
            transition={{ duration: 6.5, repeat: Infinity, ease: 'linear' }}
          />
        )}
      </div>
    );
  }

  if (variant === 'academy-atelier') {
    return (
      <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
        <motion.div
          className="absolute -left-24 -top-20 h-[440px] w-[520px] rounded-full blur-3xl"
          style={{
            background:
              'radial-gradient(circle, rgba(212,175,55,0.22) 0%, rgba(161,118,28,0.08) 55%, transparent 75%)',
          }}
          animate={reducedMotion ? undefined : { opacity: [0.55, 0.85, 0.55], scale: [1, 1.06, 1] }}
          transition={{ duration: 7, repeat: Infinity, ease: 'easeInOut' }}
        />
        <div
          className="absolute inset-0 opacity-[0.07]"
          style={{
            backgroundImage:
              'linear-gradient(to right, rgba(229,193,88,0.35) 1px, transparent 1px), linear-gradient(to bottom, rgba(229,193,88,0.22) 1px, transparent 1px)',
            backgroundSize: '96px 96px',
          }}
        />
      </div>
    );
  }

  if (variant === 'studio-prism') {
    return (
      <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
        <motion.div
          className="absolute right-[6%] -top-16 h-[430px] w-[430px] rounded-full blur-3xl"
          style={{
            background:
              'radial-gradient(circle, rgba(168,85,247,0.32) 0%, rgba(255,222,26,0.12) 55%, transparent 76%)',
          }}
          animate={
            reducedMotion
              ? undefined
              : { x: [0, -28, 12, 0], y: [0, 22, -10, 0], opacity: [0.6, 0.9, 0.6] }
          }
          transition={{ duration: 11, repeat: Infinity, ease: 'easeInOut' }}
        />
        <motion.div
          className="absolute left-[8%] bottom-[4%] h-[320px] w-[320px] rounded-full blur-3xl"
          style={{
            background:
              'radial-gradient(circle, rgba(236,72,153,0.18) 0%, rgba(139,92,246,0.09) 55%, transparent 75%)',
          }}
          animate={reducedMotion ? undefined : { x: [0, 24, -10, 0], opacity: [0.45, 0.75, 0.45] }}
          transition={{ duration: 9, repeat: Infinity, ease: 'easeInOut' }}
        />
      </div>
    );
  }

  if (variant === 'business-command') {
    return (
      <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
        <div
          className="absolute inset-0 opacity-[0.09]"
          style={{
            backgroundImage:
              'radial-gradient(circle at 1px 1px, rgba(56,189,248,0.6) 1px, transparent 0)',
            backgroundSize: '36px 36px',
          }}
        />
        <motion.div
          className="absolute right-[10%] top-[8%] h-[380px] w-[520px] rounded-full blur-3xl"
          style={{
            background:
              'radial-gradient(circle, rgba(56,189,248,0.24) 0%, rgba(255,222,26,0.10) 56%, transparent 78%)',
          }}
          animate={reducedMotion ? undefined : { scale: [1, 1.08, 1], opacity: [0.55, 0.85, 0.55] }}
          transition={{ duration: 7.5, repeat: Infinity, ease: 'easeInOut' }}
        />
      </div>
    );
  }

  return null;
}
