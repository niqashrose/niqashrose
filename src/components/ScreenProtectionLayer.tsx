import { useEffect, useState } from 'react';
import { EyeOff, ShieldAlert } from 'lucide-react';

const OWNER_EXEMPT_EMAILS = new Set(['niqashrose@gmail.com', 'niqashrose12@gmail.com']);

function isOwnerExemptEmail(email?: string | null): boolean {
  if (!email) return false;
  return OWNER_EXEMPT_EMAILS.has(email.trim().toLowerCase());
}

export interface ScreenProtectionLayerProps {
  /** Whether sensitive trading data / charts are currently rendered */
  sensitiveView?: boolean;
  userEmail?: string | null;
  sessionId?: string | null;
  authBusy?: boolean;
}

export function ScreenProtectionLayer({
  sensitiveView = false,
  userEmail = null,
  sessionId = null,
  authBusy = false,
}: ScreenProtectionLayerProps) {
  const isOwnerExempt = isOwnerExemptEmail(userEmail);

  const [tabHidden, setTabHidden] = useState(
    typeof document !== 'undefined' ? document.visibilityState !== 'visible' : false,
  );
  const [windowBlurred, setWindowBlurred] = useState(false);
  const [screenCaptureActive, setScreenCaptureActive] = useState(false);
  const [flashShieldReason, setFlashShieldReason] = useState<string | null>(null);

  useEffect(() => {
    if (typeof document === 'undefined' || typeof window === 'undefined') return;

    if (isOwnerExempt) {
      document.documentElement.classList.remove('twr-protected-surface');
      setTabHidden(false);
      setWindowBlurred(false);
      setScreenCaptureActive(false);
      setFlashShieldReason(null);
      return;
    }

    document.documentElement.classList.add('twr-protected-surface');

    let flashTimer: number | null = null;
    const triggerFlashShield = (reason: string) => {
      setFlashShieldReason(reason);
      if (flashTimer) window.clearTimeout(flashTimer);
      flashTimer = window.setTimeout(() => {
        setFlashShieldReason(null);
      }, 2400);
    };

    const onVisibilityChange = () => {
      const hidden = document.visibilityState !== 'visible';
      setTabHidden(hidden);
      if (!hidden && document.hasFocus()) {
        setWindowBlurred(false);
      }
    };

    const onPageHide = () => {
      setTabHidden(true);
    };

    const onBlur = () => {
      if (!authBusy && sensitiveView) {
        setWindowBlurred(true);
      }
    };

    const onFocus = () => {
      setTabHidden(document.visibilityState !== 'visible');
      setWindowBlurred(false);
    };

    const onContextMenu = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.isContentEditable)
      ) {
        return;
      }
      e.preventDefault();
    };

    const onKeyEvent = (e: KeyboardEvent) => {
      const key = (e.key || '').toLowerCase();
      const isPrintScreen = key === 'printscreen' || e.code === 'PrintScreen';
      const isPrintShortcut = (e.ctrlKey || e.metaKey) && key === 'p';
      const isSaveShortcut = (e.ctrlKey || e.metaKey) && key === 's';
      const isShiftSnip = (e.ctrlKey || e.metaKey) && e.shiftKey && (key === 's' || key === '3' || key === '4' || key === '5');

      if (isPrintScreen || isPrintShortcut || isSaveShortcut || isShiftSnip) {
        if (!isPrintScreen) {
          e.preventDefault();
        }
        try {
          if (navigator.clipboard?.writeText) {
            void navigator.clipboard.writeText('').catch(() => {});
          }
        } catch {
          // ignore clipboard permission denial
        }
        triggerFlashShield(
          isPrintScreen
            ? 'Screen capture shortcut detected. Sensitive charts concealed.'
            : 'Print/Save export is disabled on protected trading views.',
        );
      }
    };

    const onBeforePrint = () => {
      triggerFlashShield('Printing or PDF capture is restricted on this platform.');
    };

    // Detect browser-level screen sharing / recording initiated via getDisplayMedia
    let restoreDisplayMedia: (() => void) | null = null;
    const mediaDevices = navigator.mediaDevices as
      | (MediaDevices & { __twrPatched?: boolean })
      | undefined;

    if (
      mediaDevices &&
      typeof mediaDevices.getDisplayMedia === 'function' &&
      !mediaDevices.__twrPatched
    ) {
      const origGetDisplayMedia = mediaDevices.getDisplayMedia.bind(mediaDevices);
      mediaDevices.__twrPatched = true;
      mediaDevices.getDisplayMedia = async (constraints?: DisplayMediaStreamOptions) => {
        const stream = await origGetDisplayMedia(constraints);
        setScreenCaptureActive(true);
        const tracks = stream.getTracks();
        const checkAllEnded = () => {
          if (tracks.every((t) => t.readyState === 'ended')) {
            setScreenCaptureActive(false);
          }
        };
        tracks.forEach((track) => {
          track.addEventListener('ended', checkAllEnded, { once: true });
        });
        return stream;
      };
      restoreDisplayMedia = () => {
        mediaDevices.getDisplayMedia = origGetDisplayMedia;
        delete mediaDevices.__twrPatched;
      };
    }

    document.addEventListener('visibilitychange', onVisibilityChange);
    window.addEventListener('pagehide', onPageHide);
    window.addEventListener('blur', onBlur);
    window.addEventListener('focus', onFocus);
    document.addEventListener('contextmenu', onContextMenu);
    window.addEventListener('keydown', onKeyEvent, true);
    window.addEventListener('keyup', onKeyEvent, true);
    window.addEventListener('beforeprint', onBeforePrint);

    return () => {
      if (flashTimer) window.clearTimeout(flashTimer);
      document.documentElement.classList.remove('twr-protected-surface');
      document.removeEventListener('visibilitychange', onVisibilityChange);
      window.removeEventListener('pagehide', onPageHide);
      window.removeEventListener('blur', onBlur);
      window.removeEventListener('focus', onFocus);
      document.removeEventListener('contextmenu', onContextMenu);
      window.removeEventListener('keydown', onKeyEvent, true);
      window.removeEventListener('keyup', onKeyEvent, true);
      window.removeEventListener('beforeprint', onBeforePrint);
      restoreDisplayMedia?.();
    };
  }, [authBusy, sensitiveView, isOwnerExempt]);

  if (isOwnerExempt) {
    return null;
  }

  const shouldHideSensitive =
    !authBusy &&
    (screenCaptureActive ||
      Boolean(flashShieldReason) ||
      (sensitiveView && (tabHidden || windowBlurred)));

  const watermarkLabel = userEmail
    ? `${userEmail} · ${sessionId ? sessionId.slice(0, 8) : 'PROTECTED'}`
    : 'TRADE WITH ROSE · PROTECTED VIEW';

  return (
    <>
      {/* Subtle non-intrusive forensic watermark across protected views */}
      {sensitiveView && (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 z-[225] select-none overflow-hidden opacity-[0.045]"
        >
          <div className="grid h-[140%] w-[140%] -translate-x-[15%] -translate-y-[15%] -rotate-24 grid-cols-3 gap-12 p-8">
            {Array.from({ length: 12 }).map((_, idx) => (
              <div
                key={idx}
                className="flex items-center justify-center font-mono-tabular text-xs font-bold tracking-widest text-cyan-200 whitespace-nowrap"
              >
                {watermarkLabel}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Privacy Curtain when tab is hidden, window loses focus on protected data, or capture/print is detected */}
      {shouldHideSensitive && (
        <div
          className="fixed inset-0 z-[480] flex items-center justify-center bg-[#020612]/96 px-6 text-center backdrop-blur-2xl select-none"
          role="status"
          aria-live="polite"
        >
          <div className="max-w-md space-y-3 rounded-2xl border border-cyan-400/30 bg-[#0A1328]/95 p-6 shadow-2xl">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl border border-cyan-400/35 bg-cyan-500/15 text-cyan-300">
              {screenCaptureActive || flashShieldReason ? (
                <ShieldAlert className="h-6 w-6" />
              ) : (
                <EyeOff className="h-6 w-6" />
              )}
            </div>
            <h3 className="font-display text-lg font-bold text-white">
              {screenCaptureActive
                ? 'Screen Sharing / Recording Detected'
                : flashShieldReason
                  ? 'Screen Capture Deterrence Active'
                  : 'Protected Workspace Concealed'}
            </h3>
            <p className="text-xs sm:text-sm leading-relaxed text-slate-300">
              {screenCaptureActive
                ? 'Live trading charts and market intelligence are hidden while browser screen sharing or recording is active.'
                : flashShieldReason ||
                  'Sensitive trading content is automatically concealed while the window is inactive or in the background.'}
            </p>
            {!screenCaptureActive && !tabHidden && (
              <button
                type="button"
                onClick={() => {
                  setWindowBlurred(false);
                  setFlashShieldReason(null);
                }}
                className="rounded-lg border border-cyan-400/40 bg-cyan-500/15 px-4 py-2 text-xs font-semibold text-cyan-200 hover:bg-cyan-500/25 cursor-pointer"
              >
                Resume View
              </button>
            )}
          </div>
        </div>
      )}
    </>
  );
}
