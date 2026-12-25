import React from 'react';
import { Check, Eye, RotateCcw, Sparkles, X } from 'lucide-react';
import type { OwnerThemeCatalog, UserThemePreferences } from '../../types/themeEngine';
import { THEME_DEFINITIONS, computeThemeCssVariables } from '../../utils/themeManager';
import { useThemeEngine } from '../../context/ThemeProvider';

interface ThemeLiveCardPreviewProps {
  prefs: UserThemePreferences;
  catalog: OwnerThemeCatalog;
}

export function ThemeLiveCardPreview({ prefs, catalog }: ThemeLiveCardPreviewProps) {
  const vars = computeThemeCssVariables(prefs, catalog, false);
  const def = THEME_DEFINITIONS[prefs.activeThemeId] || THEME_DEFINITIONS.original;
  const isGlass = prefs.activeThemeId === 'glass' || prefs.cardStyle === 'frosted';
  const isGold = prefs.activeThemeId === 'royal-gold' || prefs.cardStyle === 'luxury';

  const bgPreviewStyle: React.CSSProperties = {
    backgroundColor: vars['--twr-bg'],
    fontFamily: vars['--twr-font-body'],
    color: vars['--twr-text'],
    letterSpacing: vars['--twr-letter-spacing'],
    lineHeight: vars['--twr-line-height'],
  };

  return (
    <div
      className="relative overflow-hidden rounded-xl border transition-all duration-300"
      style={{
        ...bgPreviewStyle,
        borderColor: isGold ? 'rgba(212, 175, 55, 0.45)' : 'rgba(148, 163, 184, 0.25)',
      }}
    >
      {/* Background layer */}
      {(prefs.background.mode === 'image' || prefs.background.mode === 'video' || prefs.activeThemeId === 'video') && (
        <img
          src={
            prefs.background.mode === 'image' && prefs.background.imageUrl
              ? prefs.background.imageUrl
              : prefs.background.fallbackImageUrl || def.previewImage
          }
          alt="Theme preview background"
          className="pointer-events-none absolute inset-0 h-full w-full object-cover"
          style={{
            filter: `brightness(${prefs.background.brightness}%) blur(${Math.min(prefs.background.blur, 10)}px)`,
            objectPosition: prefs.background.position,
          }}
        />
      )}

      {/* Ambient theme gradient */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            prefs.activeThemeId === 'animated' || prefs.background.mode === 'animated'
              ? `radial-gradient(circle at 20% 20%, ${vars['--twr-primary']}55, transparent 58%), radial-gradient(circle at 82% 78%, ${vars['--twr-accent']}48, transparent 55%)`
              : `linear-gradient(135deg, ${vars['--twr-bg']}cc, ${vars['--twr-surface']}aa)`,
          opacity: Math.max(0.25, prefs.background.overlayOpacity / 100),
        }}
      />

      <div className="relative z-10 p-3.5 sm:p-4">
        {/* Mini header bar */}
        <div
          className="mb-3 flex items-center justify-between rounded-lg border px-3 py-2"
          style={{
            backgroundColor: isGlass ? 'rgba(15, 33, 64, 0.48)' : vars['--twr-nav-bg'],
            backdropFilter: isGlass ? 'blur(14px)' : undefined,
            borderColor: `${vars['--twr-border']}66`,
          }}
        >
          <div className="flex items-center gap-2">
            <span
              className="h-2.5 w-2.5 rounded-full"
              style={{
                background: `linear-gradient(135deg, ${vars['--twr-grad-from']}, ${vars['--twr-grad-to']})`,
                boxShadow: `0 0 10px ${vars['--twr-glow']}`,
              }}
            />
            <span
              className="text-[11px] font-bold tracking-wider uppercase"
              style={{ fontFamily: vars['--twr-font-heading'], color: vars['--twr-heading'] }}
            >
              TRADE WITH ROSE
            </span>
          </div>
          <div className="flex items-center gap-1.5 text-[10px]" style={{ color: vars['--twr-text-muted'] }}>
            <span>Markets</span>
            <span>DeepMap</span>
            <span>AI</span>
          </div>
        </div>

        {/* Mini hero + card preview */}
        <div
          className="rounded-xl border p-3.5"
          style={{
            backgroundColor: isGlass ? 'rgba(15, 33, 64, 0.42)' : `${vars['--twr-surface']}e6`,
            backdropFilter: isGlass ? 'blur(16px)' : undefined,
            borderColor: `${vars['--twr-border']}88`,
            boxShadow: isGold
              ? '0 10px 28px rgba(0,0,0,0.55), inset 0 1px 0 rgba(250,204,21,0.22)'
              : '0 8px 22px rgba(2,6,23,0.45)',
          }}
        >
          <div className="mb-1 flex items-center justify-between gap-2">
            <span
              className="text-[10px] font-semibold tracking-widest uppercase"
              style={{ color: vars['--twr-accent'] }}
            >
              {def.name}
            </span>
            <span
              className="rounded px-1.5 py-0.5 text-[9px] font-semibold"
              style={{
                backgroundColor: `${vars['--twr-primary']}28`,
                color: vars['--twr-hover'],
              }}
            >
              LIVE PREVIEW
            </span>
          </div>

          <h4
            className="mb-1 text-base font-bold leading-snug"
            style={{
              fontFamily: vars['--twr-font-heading'],
              color: vars['--twr-heading'],
            }}
          >
            Institutional Crypto Intelligence
          </h4>
          <p
            className="mb-3 text-xs"
            style={{
              fontFamily: vars['--twr-font-body'],
              fontWeight: prefs.font.fontWeight,
              color: vars['--twr-text-muted'],
            }}
          >
            Real-time signals, DeepMap heatmaps, and precision risk execution tailored to your workspace.
          </p>

          <div className="flex flex-wrap items-center gap-2">
            <span
              className="inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-[11px] font-semibold"
              style={{
                background: `linear-gradient(135deg, ${vars['--twr-grad-from']}, ${vars['--twr-grad-to']})`,
                color: vars['--twr-btn-text'],
                boxShadow: `0 4px 16px ${vars['--twr-glow']}`,
              }}
            >
              Explore Signals
            </span>
            <span
              className="inline-flex items-center rounded-lg border px-2.5 py-1.5 text-[11px] font-medium"
              style={{
                borderColor: `${vars['--twr-border']}99`,
                color: vars['--twr-text'],
                backgroundColor: 'rgba(255,255,255,0.03)',
              }}
            >
              {prefs.font.headingFont} / {prefs.font.bodyFont}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}

/**
 * Floating Live Preview banner (when previewing outside the Theme Studio modal)
 * + clean confirmation toast notifications.
 */
export function ThemeFloatingStatus() {
  const {
    isAdmin,
    isPreviewing,
    previewPrefs,
    studioOpen,
    toastMessage,
    clearToast,
    savePreferences,
    cancelPreview,
    openStudio,
    saving,
  } = useThemeEngine();

  return (
    <>
      {isAdmin && isPreviewing && previewPrefs && !studioOpen && (
        <div
          role="status"
          className="fixed bottom-4 left-1/2 z-[280] flex w-[min(94vw,540px)] -translate-x-1/2 flex-wrap items-center justify-between gap-2.5 rounded-xl border border-cyan-400/35 bg-[#071024]/95 px-4 py-3 text-white shadow-[0_18px_50px_rgba(0,0,0,0.65)] backdrop-blur-xl"
        >
          <div className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-cyan-500/15 text-cyan-300">
              <Eye className="h-4 w-4" />
            </span>
            <div>
              <p className="text-xs font-bold tracking-wide text-white">
                Live Preview: {THEME_DEFINITIONS[previewPrefs.activeThemeId]?.name}
              </p>
              <p className="text-[11px] text-slate-300">
                Changes are temporary until you save them to your profile.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => openStudio('themes')}
              className="rounded-lg border border-white/15 bg-white/5 px-2.5 py-1.5 text-xs font-semibold text-slate-200 transition hover:bg-white/10"
            >
              Edit
            </button>
            <button
              type="button"
              onClick={cancelPreview}
              className="inline-flex items-center gap-1 rounded-lg border border-white/15 bg-white/5 px-2.5 py-1.5 text-xs font-semibold text-slate-200 transition hover:bg-white/10"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Cancel
            </button>
            <button
              type="button"
              disabled={saving}
              onClick={() => void savePreferences(previewPrefs, 'Previewed theme saved to your workspace.')}
              className="inline-flex items-center gap-1 rounded-lg bg-gradient-to-r from-blue-600 to-cyan-500 px-3 py-1.5 text-xs font-bold text-white shadow-lg transition hover:brightness-110 disabled:opacity-50"
            >
              <Check className="h-3.5 w-3.5" />
              {saving ? 'Saving...' : 'Apply & Save'}
            </button>
          </div>
        </div>
      )}

      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed inset-x-3 bottom-[calc(4.75rem+env(safe-area-inset-bottom,0px))] z-[320] mx-auto flex max-w-sm items-center gap-2.5 rounded-xl border border-cyan-400/35 bg-[#081228]/95 px-4 py-3 text-xs font-medium text-slate-100 shadow-[0_14px_38px_rgba(0,0,0,0.55)] backdrop-blur-xl sm:inset-x-auto sm:right-6 sm:bottom-6"
        >
          <Sparkles className="h-4 w-4 shrink-0 text-cyan-300" />
          <span className="flex-1 leading-relaxed">{toastMessage}</span>
          <button
            type="button"
            onClick={clearToast}
            aria-label="Dismiss notification"
            className="rounded p-1 text-slate-400 transition hover:bg-white/10 hover:text-white"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}
    </>
  );
}
