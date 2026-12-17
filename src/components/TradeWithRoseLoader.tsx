import React from 'react';

interface TradeWithRoseLoaderProps {
  size?: 'sm' | 'md' | 'lg';
  inline?: boolean;
  message?: string;
  className?: string;
}

export function TradeWithRoseLoader({
  size = 'md',
  inline = false,
  message,
  className = '',
}: TradeWithRoseLoaderProps) {
  if (inline) {
    return (
      <span
        className={`relative inline-flex h-5 w-5 shrink-0 items-center justify-center ${className}`}
        role="status"
        aria-label="Trade With Rose loading"
      >
        <svg viewBox="0 0 40 40" className="h-full w-full twr-ring-cw" aria-hidden="true">
          <defs>
            <linearGradient id="twrInlineGrad" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#22C55E" />
              <stop offset="50%" stopColor="#06B6D4" />
              <stop offset="100%" stopColor="#7C3AED" />
            </linearGradient>
          </defs>
          <circle
            cx="20"
            cy="20"
            r="16"
            fill="none"
            stroke="url(#twrInlineGrad)"
            strokeWidth="3"
            strokeLinecap="round"
            strokeDasharray="68 32"
          />
        </svg>
        <span className="absolute text-[6px] font-display font-extrabold tracking-tighter text-cyan-200">
          TWR
        </span>
      </span>
    );
  }

  const dims =
    size === 'lg'
      ? { box: 'h-40 w-40 sm:h-48 sm:w-48', title: 'text-[12px] sm:text-[13px]', sub: 'text-[9px]' }
      : size === 'sm'
        ? { box: 'h-24 w-24 sm:h-28 sm:w-28', title: 'text-[8.5px] sm:text-[9px]', sub: 'text-[7px]' }
        : { box: 'h-32 w-32 sm:h-36 sm:w-36', title: 'text-[10px] sm:text-[11px]', sub: 'text-[8px]' };

  return (
    <div
      className={`flex flex-col items-center justify-center gap-3 py-4 select-none ${className}`}
      role="status"
      aria-live="polite"
    >
      <div className={`relative flex items-center justify-center ${dims.box}`}>
        {/* Ambient luminous backdrop glow */}
        <div
          className="pointer-events-none absolute inset-2 rounded-full blur-xl opacity-55"
          style={{
            background:
              'radial-gradient(circle, rgba(6,182,212,0.34) 0%, rgba(124,58,237,0.22) 55%, transparent 78%)',
          }}
        />

        {/* Outer rotating luminous arc ring */}
        <svg
          viewBox="0 0 140 140"
          className="absolute inset-0 h-full w-full twr-ring-cw drop-shadow-[0_0_12px_rgba(6,182,212,0.45)]"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id="twrLoaderOuter" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#22C55E" />
              <stop offset="35%" stopColor="#06B6D4" />
              <stop offset="70%" stopColor="#38BDF8" />
              <stop offset="100%" stopColor="#A855F7" />
            </linearGradient>
          </defs>
          <circle
            cx="70"
            cy="70"
            r="64"
            fill="none"
            stroke="rgba(56, 189, 248, 0.14)"
            strokeWidth="2"
          />
          <circle
            cx="70"
            cy="70"
            r="64"
            fill="none"
            stroke="url(#twrLoaderOuter)"
            strokeWidth="3.2"
            strokeLinecap="round"
            strokeDasharray="115 65 45 175"
          />
          {/* Orbital energy node */}
          <circle cx="70" cy="6" r="3.4" fill="#38BDF8" />
          <circle cx="70" cy="134" r="2.8" fill="#22C55E" />
        </svg>

        {/* Inner counter-rotating dashed intelligence ring */}
        <svg
          viewBox="0 0 140 140"
          className="absolute inset-0 h-full w-full twr-ring-ccw"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id="twrLoaderInner" x1="100%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#38BDF8" />
              <stop offset="50%" stopColor="#7C3AED" />
              <stop offset="100%" stopColor="#10B981" />
            </linearGradient>
          </defs>
          <circle
            cx="70"
            cy="70"
            r="53"
            fill="none"
            stroke="url(#twrLoaderInner)"
            strokeWidth="2"
            strokeLinecap="round"
            strokeDasharray="16 10 38 12"
            opacity="0.82"
          />
        </svg>

        {/* Core dark orbital medallion housing centered brand typography */}
        <div className="relative z-10 flex h-[68%] w-[68%] flex-col items-center justify-center rounded-full border border-cyan-400/30 bg-[#040B1B]/95 px-2 text-center shadow-[inset_0_0_18px_rgba(6,182,212,0.22)]">
          {/* Subtle miniature trading candle bars above text */}
          <div className="mb-1 flex items-end gap-0.5" aria-hidden="true">
            <span className="h-2 w-0.5 rounded-full bg-rose-400/80" />
            <span className="h-3 w-0.5 rounded-full bg-emerald-400/90" />
            <span className="h-2.5 w-0.5 rounded-full bg-cyan-400" />
            <span className="h-3.5 w-0.5 rounded-full bg-emerald-400" />
          </div>
          <span
            className={`font-display font-extrabold leading-[1.12] tracking-[0.14em] uppercase twr-strategy-title ${dims.title}`}
          >
            TRADE WITH
            <br />
            ROSE
          </span>
          <span className={`mt-1 font-mono-tabular tracking-[0.18em] text-cyan-300/85 uppercase ${dims.sub}`}>
            LIVE SYNC
          </span>
        </div>
      </div>

      {message && (
        <p className="max-w-xs text-center text-xs font-medium text-slate-300 leading-relaxed">
          {message}
        </p>
      )}
    </div>
  );
}
