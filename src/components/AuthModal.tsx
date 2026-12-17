import { useState } from 'react';
import { AlertTriangle, Lock, LogIn, ShieldCheck, UserPlus, X } from 'lucide-react';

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
}: AuthCardProps) {
  const [mode, setMode] = useState<'login' | 'signup'>(initialMode);
  const isSignup = mode === 'signup';

  const heading =
    title || (isSignup ? 'Create Your Trading Account' : 'Sign In to Trade With Rose');
  const desc =
    subtitle ||
    (isSignup
      ? 'Register securely with your Gmail account. Only one active device session is permitted per Gmail for account protection.'
      : 'Sign in with your Gmail account to unlock live multi-exchange charts, DeepMap, Data View, and AI Market Intelligence.');

  return (
    <div className="relative w-full max-w-md rounded-2xl border border-cyan-400/30 bg-[#0A1328]/95 p-6 sm:p-7 shadow-[0_24px_70px_-15px_rgba(0,0,0,0.85),0_0_32px_-8px_rgba(34,211,238,0.28)] backdrop-blur-xl">
      {onDismiss && (
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Close authentication modal"
          className="absolute right-4 top-4 rounded-lg border border-slate-700/80 bg-slate-900/80 p-1.5 text-slate-400 hover:border-cyan-400/50 hover:text-white cursor-pointer"
        >
          <X className="h-4 w-4" />
        </button>
      )}

      <div className="mb-5 flex items-center gap-3">
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-cyan-400/35 bg-gradient-to-br from-blue-600/25 to-cyan-500/20 text-cyan-300 shadow-[0_0_16px_-4px_rgba(34,211,238,0.45)]">
          {isSignup ? <UserPlus className="h-5 w-5" /> : <Lock className="h-5 w-5" />}
        </div>
        <div>
          <h2 className="font-display text-xl font-extrabold text-white">{heading}</h2>
          <p className="text-xs font-medium text-cyan-300/85">
            Protected Single-Device Gmail Session
          </p>
        </div>
      </div>

      {/* Mode Switch Tabs */}
      <div className="mb-5 grid grid-cols-2 gap-1.5 rounded-xl border border-slate-800 bg-[#040B1C] p-1">
        <button
          type="button"
          onClick={() => setMode('login')}
          className={`inline-flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs sm:text-sm font-bold transition-all cursor-pointer ${
            !isSignup
              ? 'bg-gradient-to-r from-blue-600/80 to-cyan-500/80 text-white shadow-[0_0_14px_-4px_rgba(34,211,238,0.6)]'
              : 'text-slate-400 hover:text-white'
          }`}
        >
          <LogIn className="h-3.5 w-3.5" />
          <span>Sign In</span>
        </button>
        <button
          type="button"
          onClick={() => setMode('signup')}
          className={`inline-flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs sm:text-sm font-bold transition-all cursor-pointer ${
            isSignup
              ? 'bg-gradient-to-r from-blue-600/80 to-cyan-500/80 text-white shadow-[0_0_14px_-4px_rgba(34,211,238,0.6)]'
              : 'text-slate-400 hover:text-white'
          }`}
        >
          <UserPlus className="h-3.5 w-3.5" />
          <span>Create Account</span>
        </button>
      </div>

      <p className="mb-4 text-xs sm:text-sm leading-relaxed text-slate-300">{desc}</p>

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
        className="flex w-full items-center justify-center gap-2.5 rounded-xl border border-cyan-300/60 bg-gradient-to-r from-blue-600 via-sky-500 to-cyan-500 px-5 py-3 text-sm font-extrabold text-white shadow-[0_0_24px_-4px_rgba(34,211,238,0.6)] transition-all hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-60 cursor-pointer"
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

      <div className="mt-4 flex items-start gap-2 rounded-xl border border-slate-800/90 bg-[#050D20]/90 px-3 py-2.5 text-[11.5px] leading-relaxed text-slate-400">
        <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-cyan-400" />
        <span>
          One Gmail = One Active Device. Signing in on another browser or device automatically
          signs out the previous session on the server.
        </span>
      </div>

      {onBack && (
        <button
          type="button"
          onClick={onBack}
          className="mt-4 w-full rounded-xl border border-slate-700/80 bg-slate-900/60 px-4 py-2 text-xs font-semibold text-slate-300 hover:border-slate-500 hover:text-white cursor-pointer"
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
      className="fixed inset-0 z-[320] flex items-center justify-center bg-black/75 px-4 py-6 backdrop-blur-md"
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
