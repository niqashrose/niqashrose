import { useEffect, useState } from 'react';
import { AlertTriangle, Lock, LogIn, ShieldCheck, UserPlus, X } from 'lucide-react';
import { useOptionalWebsiteTheme } from '../context/WebsiteThemeContext';

function GoogleGlyph() {
  return (
    <svg className="h-4 w-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#EA4335"
        d="M12 5c1.6 0 3 .6 4.1 1.6l3.1-3.1C17.3 1.7 14.8 1 12 1 7.4 1 3.5 3.6 1.6 7.4l3.7 2.8C6.2 7.2 8.9 5 12 5z"
      />
      <path
        fill="#4285F4"
        d="M23.5 12.3c0-.8-.1-1.6-.2-2.3H12v4.5h6.5c-.3 1.5-1.1 2.8-2.4 3.6l3.7 2.9c2.2-2 3.7-5 3.7-8.7z"
      />
      <path
        fill="#FBBC05"
        d="M5.3 14.8c-.2-.8-.4-1.8-.4-2.8s.2-2 .4-2.8L1.6 6.4C.6 8.1 0 10 0 12s.6 3.9 1.6 5.6l3.7-2.8z"
      />
      <path
        fill="#34A853"
        d="M12 23c3.2 0 6-1.1 8-2.9l-3.7-2.9c-1.1.7-2.5 1.2-4.3 1.2-3.1 0-5.8-2.1-6.7-5L1.6 16.2C3.5 20.1 7.4 23 12 23z"
      />
    </svg>
  );
}

export interface AuthCardProps {
  initialMode?: 'login' | 'signup';
  title?: string;
  subtitle?: string;
  error?: string | null;
  sessionNotice?: string | null;
  busy?: boolean;
  onGoogleAuth: () => void | Promise<void>;
  onDismiss?: () => void;
  onBack?: () => void;
  backLabel?: string;
  accentTheme?: 'default' | 'solar-signal' | 'animated-pro';
}

export function AuthCard({
  initialMode = 'login',
  title,
  subtitle,
  error,
  sessionNotice,
  busy = false,
  onGoogleAuth,
  onDismiss,
  onBack,
  backLabel = 'Back to Homepage',
  accentTheme = 'default',
}: AuthCardProps) {
  const websiteTheme = useOptionalWebsiteTheme();
  const [mode, setMode] = useState<'login' | 'signup'>(initialMode);

  useEffect(() => {
    setMode(initialMode);
  }, [initialMode]);

  const isSignup = mode === 'signup';
  const domAnimatedPro =
    typeof document !== 'undefined' &&
    document.documentElement.getAttribute('data-website-theme') === 'animated-pro-view';
  const isAnimatedPro =
    accentTheme === 'animated-pro' ||
    websiteTheme?.effectiveThemeId === 'animated-pro-view' ||
    domAnimatedPro;
  const isSolarSignal = !isAnimatedPro && accentTheme === 'solar-signal';

  const heading =
    title || (isSignup ? 'Create Your Trading Account' : 'Sign In to Trade With Rose');
  const desc =
    subtitle ||
    (isSignup
      ? 'Register securely with your Gmail account. Only one active device session is permitted per Gmail for account protection.'
      : 'Sign in with your Gmail account to unlock live multi-exchange charts, DeepMap, Data View, and AI Market Intelligence.');

  return (
    <div
      className={
        isAnimatedPro
          ? 'relative w-full max-w-md overflow-hidden rounded-2xl border border-white/15 bg-[#07070E]/82 p-6 sm:p-7 shadow-[0_32px_90px_-18px_rgba(0,0,0,0.96),0_0_48px_-14px_rgba(255,222,26,0.28)] backdrop-blur-2xl'
          : isSolarSignal
            ? 'relative w-full max-w-md rounded-2xl border border-amber-400/40 bg-[#120A0A]/90 p-6 sm:p-7 shadow-[0_28px_80px_-14px_rgba(0,0,0,0.92),0_0_44px_-10px_rgba(245,158,11,0.34),0_0_24px_-8px_rgba(225,29,72,0.28)] backdrop-blur-xl'
            : 'relative w-full max-w-md rounded-2xl border border-cyan-400/30 bg-[#0A1328]/95 p-6 sm:p-7 shadow-[0_24px_70px_-15px_rgba(0,0,0,0.85),0_0_32px_-8px_rgba(34,211,238,0.28)] backdrop-blur-xl'
      }
      style={isAnimatedPro ? { fontFamily: '"Montserrat", "Plus Jakarta Sans", sans-serif' } : undefined}
    >
      {isAnimatedPro && (
        <div
          className="pointer-events-none absolute inset-x-0 top-0 h-[3px]"
          style={{
            background:
              'linear-gradient(90deg, #FF7A18 0%, #EC4899 28%, #8B5CF6 52%, #06B6D4 76%, #10B981 100%)',
          }}
        />
      )}

      {onDismiss && (
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Close authentication modal"
          className={
            isAnimatedPro
              ? 'absolute right-4 top-4 rounded-xl border border-white/15 bg-white/5 p-1.5 text-slate-300 transition hover:border-[#FFDE1A]/60 hover:text-[#FFDE1A] cursor-pointer'
              : isSolarSignal
                ? 'absolute right-4 top-4 rounded-lg border border-stone-700/80 bg-stone-950/80 p-1.5 text-stone-400 hover:border-amber-400/50 hover:text-white cursor-pointer'
                : 'absolute right-4 top-4 rounded-lg border border-slate-700/80 bg-slate-900/80 p-1.5 text-slate-400 hover:border-cyan-400/50 hover:text-white cursor-pointer'
          }
        >
          <X className="h-4 w-4" />
        </button>
      )}

      <div className="mb-5 flex items-center gap-3">
        <div
          className={
            isAnimatedPro
              ? 'flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#FFDE1A] via-[#F5C518] to-[#B8860B] text-black shadow-[0_0_24px_-4px_rgba(255,222,26,0.65)]'
              : isSolarSignal
                ? 'flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-amber-400/45 bg-gradient-to-br from-rose-600/30 via-orange-500/25 to-amber-400/25 text-amber-300 shadow-[0_0_20px_-4px_rgba(245,158,11,0.5)]'
                : 'flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-cyan-400/35 bg-gradient-to-br from-blue-600/25 to-cyan-500/20 text-cyan-300 shadow-[0_0_16px_-4px_rgba(34,211,238,0.45)]'
          }
        >
          {isSignup ? <UserPlus className="h-5 w-5" /> : <Lock className="h-5 w-5" />}
        </div>
        <div className="min-w-0 pr-6">
          <h2 className="font-display text-xl font-extrabold text-white">{heading}</h2>
          <p
            className={
              isAnimatedPro
                ? 'text-xs font-semibold text-[#FFDE1A]'
                : isSolarSignal
                  ? 'text-xs font-medium text-amber-300/90'
                  : 'text-xs font-medium text-cyan-300/85'
            }
          >
            Protected Single-Device Gmail Session
          </p>
        </div>
      </div>

      {/* Mode Switch Tabs */}
      <div
        className={
          isAnimatedPro
            ? 'mb-5 grid grid-cols-2 gap-1.5 rounded-xl border border-white/12 bg-black/60 p-1'
            : isSolarSignal
              ? 'mb-5 grid grid-cols-2 gap-1.5 rounded-xl border border-amber-500/20 bg-[#0A0506] p-1'
              : 'mb-5 grid grid-cols-2 gap-1.5 rounded-xl border border-slate-800 bg-[#040B1C] p-1'
        }
      >
        <button
          type="button"
          onClick={() => setMode('login')}
          className={`inline-flex items-center justify-center gap-1.5 rounded-lg py-2.5 text-xs sm:text-sm font-bold transition-all cursor-pointer ${
            !isSignup
              ? isAnimatedPro
                ? 'bg-[#FFDE1A] text-black shadow-[0_8px_20px_-6px_rgba(255,222,26,0.7)]'
                : isSolarSignal
                  ? 'bg-gradient-to-r from-rose-600 via-orange-600 to-amber-500 text-white shadow-[0_0_16px_-4px_rgba(245,158,11,0.65)]'
                  : 'bg-gradient-to-r from-blue-600/80 to-cyan-500/80 text-white shadow-[0_0_14px_-4px_rgba(34,211,238,0.6)]'
              : isAnimatedPro
                ? 'text-slate-300 hover:text-white'
                : isSolarSignal
                  ? 'text-stone-400 hover:text-amber-100'
                  : 'text-slate-400 hover:text-white'
          }`}
        >
          <LogIn className="h-3.5 w-3.5" />
          <span>Sign In</span>
        </button>
        <button
          type="button"
          onClick={() => setMode('signup')}
          className={`inline-flex items-center justify-center gap-1.5 rounded-lg py-2.5 text-xs sm:text-sm font-bold transition-all cursor-pointer ${
            isSignup
              ? isAnimatedPro
                ? 'bg-[#FFDE1A] text-black shadow-[0_8px_20px_-6px_rgba(255,222,26,0.7)]'
                : isSolarSignal
                  ? 'bg-gradient-to-r from-rose-600 via-orange-600 to-amber-500 text-white shadow-[0_0_16px_-4px_rgba(245,158,11,0.65)]'
                  : 'bg-gradient-to-r from-blue-600/80 to-cyan-500/80 text-white shadow-[0_0_14px_-4px_rgba(34,211,238,0.6)]'
              : isAnimatedPro
                ? 'text-slate-300 hover:text-white'
                : isSolarSignal
                  ? 'text-stone-400 hover:text-amber-100'
                  : 'text-slate-400 hover:text-white'
          }`}
        >
          <UserPlus className="h-3.5 w-3.5" />
          <span>Create Account</span>
        </button>
      </div>

      <p
        className={
          isSolarSignal
            ? 'mb-4 text-xs sm:text-sm leading-relaxed text-stone-300'
            : 'mb-4 text-xs sm:text-sm leading-relaxed text-slate-300'
        }
      >
        {desc}
      </p>

      {sessionNotice && (
        <div className="mb-4 flex items-start gap-2.5 rounded-xl border border-amber-400/45 bg-amber-950/45 px-3.5 py-2.5 text-xs text-amber-200">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" />
          <span>{sessionNotice}</span>
        </div>
      )}

      {error && (
        <div className="mb-4 flex items-start gap-2.5 rounded-xl border border-rose-500/45 bg-rose-950/45 px-3.5 py-2.5 text-xs text-rose-200">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-300" />
          <span>{error}</span>
        </div>
      )}

      <button
        type="button"
        disabled={busy}
        onClick={() => void onGoogleAuth()}
        className={
          isAnimatedPro
            ? 'flex w-full min-h-[48px] items-center justify-center gap-2.5 rounded-xl bg-[#FFDE1A] px-5 py-3 text-sm font-extrabold text-black shadow-[0_14px_34px_-10px_rgba(255,222,26,0.75)] transition-all hover:brightness-105 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60 cursor-pointer'
            : isSolarSignal
              ? 'flex w-full items-center justify-center gap-2.5 rounded-xl border border-amber-300/65 bg-gradient-to-r from-rose-600 via-orange-500 to-amber-500 px-5 py-3 text-sm font-extrabold text-white shadow-[0_0_28px_-4px_rgba(245,158,11,0.65)] transition-all hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-60 cursor-pointer'
              : 'flex w-full items-center justify-center gap-2.5 rounded-xl border border-cyan-300/60 bg-gradient-to-r from-blue-600 via-sky-500 to-cyan-500 px-5 py-3 text-sm font-extrabold text-white shadow-[0_0_24px_-4px_rgba(34,211,238,0.6)] transition-all hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-60 cursor-pointer'
        }
      >
        <span className="flex h-6 w-6 items-center justify-center rounded-full bg-white shadow-sm">
          <GoogleGlyph />
        </span>
        <span>
          {busy
            ? 'Verifying Gmail Session...'
            : isSignup
              ? 'Create Account with Gmail'
              : 'Continue with Gmail'}
        </span>
      </button>

      <div
        className={
          isAnimatedPro
            ? 'mt-4 flex items-start gap-2.5 rounded-xl border border-white/10 bg-black/55 px-3.5 py-2.5 text-[11.5px] leading-relaxed text-slate-300'
            : isSolarSignal
              ? 'mt-4 flex items-start gap-2 rounded-xl border border-amber-500/20 bg-[#0B0606]/90 px-3 py-2.5 text-[11.5px] leading-relaxed text-stone-300'
              : 'mt-4 flex items-start gap-2 rounded-xl border border-slate-800/90 bg-[#050D20]/90 px-3 py-2.5 text-[11.5px] leading-relaxed text-slate-400'
        }
      >
        <ShieldCheck
          className={
            isAnimatedPro
              ? 'mt-0.5 h-4 w-4 shrink-0 text-[#FFDE1A]'
              : isSolarSignal
                ? 'mt-0.5 h-4 w-4 shrink-0 text-emerald-400'
                : 'mt-0.5 h-4 w-4 shrink-0 text-cyan-400'
          }
        />
        <span>
          One Gmail = One Active Device. Signing in on another browser or device automatically
          signs out the previous session on the server.
        </span>
      </div>

      {onBack && (
        <button
          type="button"
          onClick={onBack}
          className={
            isAnimatedPro
              ? 'mt-4 w-full min-h-[42px] rounded-xl border border-white/15 bg-white/5 px-4 py-2 text-xs font-semibold text-slate-200 transition hover:border-[#FFDE1A]/60 hover:text-[#FFDE1A] cursor-pointer'
              : isSolarSignal
                ? 'mt-4 w-full rounded-xl border border-amber-500/25 bg-[#190E0E]/80 px-4 py-2 text-xs font-semibold text-amber-100/90 hover:border-amber-400/55 hover:text-white cursor-pointer'
                : 'mt-4 w-full rounded-xl border border-slate-700/80 bg-slate-900/60 px-4 py-2 text-xs font-semibold text-slate-300 hover:border-slate-500 hover:text-white cursor-pointer'
          }
        >
          {backLabel}
        </button>
      )}
    </div>
  );
}

export interface AuthModalProps {
  open: boolean;
  initialMode?: 'login' | 'signup';
  error?: string | null;
  sessionNotice?: string | null;
  busy?: boolean;
  onClose: () => void;
  onGoogleAuth: () => void | Promise<void>;
}

export function AuthModal({
  open,
  initialMode = 'login',
  error,
  sessionNotice,
  busy,
  onClose,
  onGoogleAuth,
}: AuthModalProps) {
  if (!open) return null;
  return (
    <div
      className="fixed inset-0 z-[320] flex items-center justify-center bg-black/75 px-4 py-6 backdrop-blur-lg"
      role="dialog"
      aria-modal="true"
      aria-label="Gmail Authentication"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <AuthCard
        initialMode={initialMode}
        error={error}
        sessionNotice={sessionNotice}
        busy={busy}
        onGoogleAuth={onGoogleAuth}
        onDismiss={onClose}
      />
    </div>
  );
}
