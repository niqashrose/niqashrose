import { useState } from 'react';
import type { User } from 'firebase/auth';
import {
  CheckCircle2,
  Clock,
  Eye,
  Monitor,
  RefreshCw,
  RotateCcw,
  ShieldCheck,
  Smartphone,
  Sparkles,
} from 'lucide-react';
import { useWebsiteTheme } from '../../context/WebsiteThemeContext';
import { logAudit } from './adminHelpers';
import {
  PAGE_WEBSITE_THEME_IDS,
  SITE_WEBSITE_THEME_IDS,
  WEBSITE_THEME_IDS,
  type WebsiteThemeId,
} from '../../types/websiteTheme';

interface WebsiteThemesModuleProps {
  user: User;
  onNotify: (msg: string) => void;
  onError: (msg: string) => void;
  onOpen3DExperienceManager?: () => void;
}

const THEME_ACCENTS: Record<WebsiteThemeId, { primary: string; secondary: string; badge: string }> = {
  'original-view': { primary: '#38BDF8', secondary: '#2563EB', badge: 'Baseline' },
  'animated-pro-view': { primary: '#FFDE1A', secondary: '#EC4899', badge: 'Live Site' },
  'intelligence-universe': { primary: '#38BDF8', secondary: '#FFDE1A', badge: '3D Home 01' },
  'robotics-empire': { primary: '#F59E0B', secondary: '#38BDF8', badge: '3D Home 03' },
  'autonomous-trading-universe': { primary: '#10B981', secondary: '#FFDE1A', badge: '3D Home 05' },
  'future-tech-metropolis': { primary: '#FFDE1A', secondary: '#38BDF8', badge: '3D Home 06' },
  'services-universe': { primary: '#FFDE1A', secondary: '#22D3EE', badge: '/services 3D' },
  'web3-dimension': { primary: '#22D3EE', secondary: '#A855F7', badge: '/web3 3D' },
  'ai-intelligence-lab': { primary: '#A855F7', secondary: '#38BDF8', badge: '/intelligence 3D' },
  'world-03-robotic-trading-floor': { primary: '#22C55E', secondary: '#FFDE1A', badge: 'World 03 / 10' },
  'world-04-future-trading-city': { primary: '#10B981', secondary: '#22D3EE', badge: 'World 04 / 10' },
  'world-05-crypto-trading-mining': { primary: '#E6B245', secondary: '#22D3EE', badge: 'World 05 / 10' },
  'world-06-crypto-data-trading': { primary: '#38BDF8', secondary: '#F4C95D', badge: 'World 06 / 10' },
  'world-07-crypto-ai-robot-nexus': { primary: '#A78BFA', secondary: '#F5C451', badge: 'World 07 / 10' },
  'world-08-btc-eth-forex-trading': { primary: '#F5C451', secondary: '#818CF8', badge: 'World 08 / 10' },
  'world-09-all-crypto-tokens-trading': { primary: '#14F195', secondary: '#F7931A', badge: 'World 09 / 10' },
  'world-10-btc-crypto-ai-robot-trading': { primary: '#F7C948', secondary: '#38BDF8', badge: 'World 10 / 10' },
  'world-11-live-btc-robot-exchange': { primary: '#F7931A', secondary: '#26A69A', badge: 'World 01 / #1 Live' },
};

function ThemeMiniPreview({
  themeId,
  name,
  mode,
}: {
  themeId: WebsiteThemeId;
  name: string;
  mode: 'desktop' | 'mobile';
}) {
  const palette = THEME_ACCENTS[themeId];

  if (mode === 'mobile') {
    return (
      <div className="flex items-center justify-center rounded-xl border border-slate-800/80 bg-[#040710] py-4 px-3">
        <div
          className="relative w-[132px] overflow-hidden rounded-[22px] border-2 bg-[#05070E] p-2 shadow-2xl"
          style={{ borderColor: `${palette.primary}99` }}
        >
          <div className="mx-auto mb-2 h-1.5 w-10 rounded-full bg-white/25" />
          <div className="space-y-2">
            <div className="relative overflow-hidden rounded-xl bg-[#070B14] p-2.5 border border-white/10">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -top-3 right-0 h-14 w-14 rounded-full blur-lg opacity-45"
                style={{ backgroundColor: palette.primary }}
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -bottom-3 -left-2 h-12 w-12 rounded-full blur-lg opacity-40"
                style={{ backgroundColor: palette.secondary }}
              />
              <div className="relative z-10 space-y-1.5">
                <div className="h-1.5 w-12 rounded" style={{ backgroundColor: palette.primary }} />
                <div className="h-3 w-20 rounded bg-white/95" />
                <div
                  className="mx-auto my-1.5 h-8 w-8 rounded-full border-2 bg-[#0E131D]"
                  style={{ borderColor: palette.primary }}
                />
              </div>
            </div>
            <div className="grid grid-cols-3 gap-1">
              <div className="h-4 rounded border border-white/15" style={{ backgroundColor: `${palette.primary}45` }} />
              <div className="h-4 rounded border border-white/15" style={{ backgroundColor: `${palette.secondary}45` }} />
              <div className="h-4 rounded border border-white/15 bg-white/10" />
            </div>
            <div className="h-5 rounded-lg border border-white/15 bg-[#090B11]" />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-xl border border-slate-800/80 bg-[#040710] p-3">
      <div
        className="relative aspect-[16/10] w-full overflow-hidden rounded-lg border bg-[#05070E]"
        style={{ borderColor: `${palette.primary}66` }}
      >
        <div className="flex h-full flex-col justify-between p-3 relative">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-6 right-4 h-28 w-28 rounded-full blur-2xl opacity-35"
            style={{ backgroundColor: palette.primary }}
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute bottom-3 left-10 h-24 w-24 rounded-full blur-2xl opacity-30"
            style={{ backgroundColor: palette.secondary }}
          />
          <div className="relative z-10 flex items-center justify-between border-b border-white/10 pb-2">
            <div className="flex items-center gap-1.5 min-w-0">
              <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ backgroundColor: palette.primary }} />
              <span className="text-[10px] font-bold tracking-tight text-white truncate">
                {name}
              </span>
            </div>
            <span
              className="text-[9px] font-bold uppercase tracking-wider shrink-0"
              style={{ color: palette.primary }}
            >
              {palette.badge}
            </span>
          </div>

          <div className="relative z-10 grid grid-cols-12 gap-2 items-center my-auto py-1">
            <div className="col-span-6 space-y-1.5">
              <div className="h-1.5 w-14 rounded" style={{ backgroundColor: palette.primary }} />
              <div className="h-3 w-28 rounded bg-white/95" />
              <div className="h-2 w-24 rounded bg-slate-400/70" />
              <div className="flex gap-1 pt-1">
                <span className="h-3.5 w-14 rounded-md" style={{ backgroundColor: palette.primary }} />
                <span className="h-3.5 w-12 rounded-md border border-white/20 bg-white/10" />
              </div>
            </div>
            <div className="col-span-6 flex items-center justify-center">
              <div
                className="relative flex h-16 w-16 items-center justify-center rounded-full border"
                style={{ borderColor: `${palette.secondary}AA` }}
              >
                <div
                  className="flex h-11 w-11 items-center justify-center rounded-full border"
                  style={{ borderColor: palette.primary }}
                >
                  <div
                    className="h-5 w-5 rotate-45 rounded-sm"
                    style={{ backgroundColor: palette.primary }}
                  />
                </div>
              </div>
            </div>
          </div>

          <div className="relative z-10 grid grid-cols-5 gap-1 rounded-md border border-white/12 bg-[#090B11]/95 p-1">
            <div className="h-2.5 rounded-sm" style={{ backgroundColor: palette.primary }} />
            <div className="h-2.5 rounded-sm" style={{ backgroundColor: `${palette.secondary}80` }} />
            <div className="h-2.5 rounded-sm bg-white/20" />
            <div className="h-2.5 rounded-sm bg-white/15" />
            <div className="h-2.5 rounded-sm bg-white/10" />
          </div>
        </div>
      </div>
    </div>
  );
}

export function WebsiteThemesModule({
  user,
  onNotify,
  onError,
  onOpen3DExperienceManager,
}: WebsiteThemesModuleProps) {
  const {
    state,
    activeThemeId,
    activePageThemes,
    busy,
    refreshThemes,
    startPreview,
    performAdminAction,
  } = useWebsiteTheme();

  const [cardPreviewMode, setCardPreviewMode] = useState<Record<WebsiteThemeId, 'desktop' | 'mobile'>>(
    () =>
      Object.fromEntries(WEBSITE_THEME_IDS.map((id) => [id, 'desktop'])) as Record<
        WebsiteThemeId,
        'desktop' | 'mobile'
      >,
  );

  const [confirmAction, setConfirmAction] = useState<{
    action: 'approve' | 'activate' | 'approve_and_activate' | 'rollback';
    themeId: WebsiteThemeId;
    title: string;
    message: string;
    confirmLabel: string;
  } | null>(null);

  const executeConfirmedAction = async () => {
    if (!confirmAction) return;
    const { action, themeId } = confirmAction;
    const label = state.themes[themeId]?.name || themeId;
    setConfirmAction(null);
    try {
      await performAdminAction(action, themeId);
      await logAudit(
        user,
        `WEBSITE_THEME_${action.toUpperCase()}`,
        themeId,
        `Owner executed "${action}" for website design "${label}"`,
      );
      if (action === 'approve') {
        onNotify(`${label} approved. Your live website stays untouched until you activate it.`);
      } else if (action === 'approve_and_activate') {
        onNotify(`${label} approved and activated live.`);
      } else if (action === 'activate') {
        onNotify(`${label} is now live.`);
      } else if (action === 'rollback') {
        onNotify(`Rolled back immediately from ${label}.`);
      }
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Unable to update website design.');
    }
  };

  const renderThemeCard = (themeId: WebsiteThemeId, slotLabel: string) => {
    const rec = state.themes[themeId];
    const isPageDesign = rec.targetPage !== 'site';
    const isActive = isPageDesign
      ? activePageThemes[rec.targetPage as 'services' | 'web3' | 'intelligence'] === themeId
      : activeThemeId === themeId;
    const isApproved = rec.approvalStatus === 'approved';
    const previewMode = cardPreviewMode[themeId] || 'desktop';
    const palette = THEME_ACCENTS[themeId];

    return (
      <div
        key={themeId}
        data-testid={`website-theme-card-${themeId}`}
        className={`flex flex-col justify-between rounded-2xl border p-5 space-y-5 transition-colors ${
          isActive ? 'border-emerald-400/55 bg-[#0A172D]' : 'border-slate-800 bg-[#090E1C]'
        }`}
      >
        <div className="space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div className="min-w-0">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                {slotLabel}
              </p>
              <h3 className="mt-1 font-display text-lg font-bold text-white flex items-center gap-2">
                {themeId !== 'original-view' && (
                  <Sparkles className="h-4 w-4 shrink-0" style={{ color: palette.primary }} />
                )}
                <span className="truncate">{rec.name}</span>
              </h3>
            </div>

            <div className="flex flex-col items-end gap-1 text-right text-xs font-semibold shrink-0">
              <span className={isActive ? 'text-emerald-300' : 'text-slate-400'}>
                {isActive ? (isPageDesign ? `Live on ${rec.previewRoute}` : 'Active on Live Site') : 'Inactive'}
              </span>
              <span
                className={
                  isApproved
                    ? 'inline-flex items-center gap-1 text-cyan-300'
                    : 'inline-flex items-center gap-1 text-amber-300'
                }
              >
                {isApproved ? (
                  <>
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    <span>Approved</span>
                  </>
                ) : (
                  <>
                    <Clock className="h-3.5 w-3.5" />
                    <span>Pending Approval</span>
                  </>
                )}
              </span>
            </div>
          </div>

          <p className="text-xs sm:text-sm leading-relaxed text-slate-300">{rec.description}</p>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-400">
                {isPageDesign ? `Route: ${rec.previewRoute}` : 'Homepage Preview'}
              </span>
              <div className="inline-flex rounded-lg border border-slate-800 bg-[#050B18] p-0.5">
                <button
                  type="button"
                  onClick={() => setCardPreviewMode((p) => ({ ...p, [themeId]: 'desktop' }))}
                  className={`inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-semibold cursor-pointer ${
                    previewMode === 'desktop' ? 'bg-slate-800 text-white' : 'text-slate-400 hover:text-white'
                  }`}
                >
                  <Monitor className="h-3.5 w-3.5" />
                  <span>Desktop</span>
                </button>
                <button
                  type="button"
                  onClick={() => setCardPreviewMode((p) => ({ ...p, [themeId]: 'mobile' }))}
                  className={`inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-semibold cursor-pointer ${
                    previewMode === 'mobile' ? 'bg-slate-800 text-white' : 'text-slate-400 hover:text-white'
                  }`}
                >
                  <Smartphone className="h-3.5 w-3.5" />
                  <span>Mobile</span>
                </button>
              </div>
            </div>

            <ThemeMiniPreview themeId={themeId} name={rec.name} mode={previewMode} />
          </div>
        </div>

        <div className="space-y-2.5 border-t border-slate-800/80 pt-4">
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              data-testid={`preview-desktop-${themeId}`}
              onClick={() => startPreview(themeId, 'desktop')}
              className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl border border-slate-700 bg-[#060E20] px-2.5 py-2 text-xs font-semibold text-slate-100 hover:border-cyan-400/60 hover:text-white transition cursor-pointer"
            >
              <Eye className="h-3.5 w-3.5 text-cyan-300" />
              <span>Desktop Preview</span>
            </button>
            <button
              type="button"
              data-testid={`preview-mobile-${themeId}`}
              onClick={() => startPreview(themeId, 'mobile')}
              className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl border border-slate-700 bg-[#060E20] px-2.5 py-2 text-xs font-semibold text-slate-100 hover:border-cyan-400/60 hover:text-white transition cursor-pointer"
            >
              <Smartphone className="h-3.5 w-3.5 text-cyan-300" />
              <span>Mobile Preview</span>
            </button>
          </div>

          {themeId === 'original-view' ? (
            <button
              type="button"
              disabled={busy || isActive}
              onClick={() =>
                setConfirmAction({
                  action: 'rollback',
                  themeId: 'original-view',
                  title: 'Switch Public Website to Original View',
                  message:
                    'Immediately switch the public-facing website back to Original View? All content and backend data stay untouched.',
                  confirmLabel: 'Activate Original View',
                })
              }
              className={`w-full inline-flex min-h-[42px] items-center justify-center gap-2 rounded-xl px-4 py-2 text-xs sm:text-sm font-bold transition ${
                isActive
                  ? 'border border-emerald-500/40 bg-emerald-500/15 text-emerald-300 cursor-default'
                  : 'bg-blue-600 text-white hover:bg-blue-500 cursor-pointer'
              }`}
            >
              {isActive ? (
                <>
                  <CheckCircle2 className="h-4 w-4" />
                  <span>Currently Active</span>
                </>
              ) : (
                <>
                  <RotateCcw className="h-4 w-4" />
                  <span>Rollback to Original View</span>
                </>
              )}
            </button>
          ) : !isApproved ? (
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                disabled={busy}
                onClick={() =>
                  setConfirmAction({
                    action: 'approve',
                    themeId,
                    title: `Approve ${rec.name}`,
                    message: `Mark ${rec.name} as Owner Approved? Your live website stays untouched until you choose to activate it.`,
                    confirmLabel: 'Approve Only',
                  })
                }
                className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl border border-[#FFDE1A]/50 bg-[#1B1707] px-2.5 py-2 text-xs font-bold text-[#FFDE1A] hover:bg-[#262009] cursor-pointer"
              >
                <ShieldCheck className="h-3.5 w-3.5" />
                <span>Approve</span>
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() =>
                  setConfirmAction({
                    action: 'approve_and_activate',
                    themeId,
                    title: `Approve & Activate ${rec.name}`,
                    message: isPageDesign
                      ? `Approve ${rec.name} and activate it on ${rec.previewRoute}? Your live homepage and all other pages stay untouched.`
                      : `Approve ${rec.name} and publish it live? Original View and Animated Pro View stay saved for instant rollback.`,
                    confirmLabel: 'Approve & Activate',
                  })
                }
                className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl bg-[#FFDE1A] px-2.5 py-2 text-xs font-bold text-black hover:brightness-105 cursor-pointer"
              >
                <Sparkles className="h-3.5 w-3.5" />
                <span>Activate</span>
              </button>
            </div>
          ) : isActive ? (
            <button
              type="button"
              disabled={busy}
              onClick={() =>
                setConfirmAction({
                  action: 'rollback',
                  themeId: isPageDesign ? themeId : 'original-view',
                  title: isPageDesign
                    ? `Restore Original Live ${rec.previewRoute} Page`
                    : 'Rollback to Original View',
                  message: isPageDesign
                    ? `Restore the original live ${rec.previewRoute} page immediately? ${rec.name} remains approved in your gallery.`
                    : `Switch the public website back to Original View immediately? ${rec.name} remains approved in your gallery.`,
                  confirmLabel: 'Rollback Now',
                })
              }
              className="w-full inline-flex min-h-[42px] items-center justify-center gap-2 rounded-xl border border-amber-400/45 bg-amber-500/15 px-4 py-2 text-xs sm:text-sm font-bold text-amber-200 hover:bg-amber-500/25 cursor-pointer"
            >
              <RotateCcw className="h-4 w-4" />
              <span>{isPageDesign ? `Restore Original ${rec.previewRoute}` : 'Rollback to Original'}</span>
            </button>
          ) : (
            <button
              type="button"
              disabled={busy}
              onClick={() =>
                setConfirmAction({
                  action: 'activate',
                  themeId,
                  title: `Activate ${rec.name}`,
                  message: isPageDesign
                    ? `Apply ${rec.name} live to ${rec.previewRoute}? Other pages remain untouched.`
                    : `Apply ${rec.name} live across the website? Other designs remain preserved for rollback.`,
                  confirmLabel: 'Activate Live',
                })
              }
              className="w-full inline-flex min-h-[42px] items-center justify-center gap-2 rounded-xl bg-[#FFDE1A] px-4 py-2 text-xs sm:text-sm font-bold text-black hover:brightness-105 cursor-pointer"
            >
              <Sparkles className="h-4 w-4" />
              <span>Activate {rec.name}</span>
            </button>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="rounded-2xl border border-slate-800 bg-[#0A1328] p-5 sm:p-6 flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <p className="text-xs font-semibold uppercase tracking-widest text-cyan-300">
            Website Settings → Website Design Gallery
          </p>
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-white">
            Website Design Gallery &amp; Owner Approval
          </h2>
          <p className="text-sm text-slate-300 max-w-3xl">
            Preview, approve, activate, or roll back independently across your{' '}
            <strong className="text-white">{PAGE_WEBSITE_THEME_IDS.length} Dedicated 3D Page Designs</strong> (Services, Web3, AI
            Intelligence) and <strong className="text-[#FFDE1A]">{SITE_WEBSITE_THEME_IDS.length} Homepage &amp; Site Designs</strong>.
            Public visitors never see unapproved designs.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {onOpen3DExperienceManager && (
            <button
              type="button"
              onClick={onOpen3DExperienceManager}
              className="inline-flex min-h-[40px] items-center gap-2 rounded-xl bg-[#FFDE1A] px-3.5 py-2 text-xs sm:text-sm font-extrabold text-black hover:brightness-105 cursor-pointer"
            >
              <Sparkles className="h-4 w-4" />
              <span>3D Experience Manager</span>
            </button>
          )}
          <button
            type="button"
            disabled={busy}
            onClick={() => void refreshThemes()}
            className="inline-flex min-h-[40px] items-center gap-2 rounded-xl border border-slate-700 bg-[#050B18] px-3.5 py-2 text-xs sm:text-sm font-semibold text-slate-200 hover:border-cyan-400/50 hover:text-white cursor-pointer"
          >
            <RefreshCw className={`h-4 w-4 ${busy ? 'animate-spin' : ''}`} />
            <span>Sync Status</span>
          </button>
        </div>
      </div>

      {/* Section 1: 3 Dedicated Page 3D Designs */}
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-cyan-300">
              Dedicated Inner Page 3D Designs
            </p>
            <h3 className="font-display text-xl font-bold text-white">
              Services, Web3 &amp; AI Intelligence Worlds (Independent Per-Page Activation)
            </h3>
          </div>
        </div>
        <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
          {PAGE_WEBSITE_THEME_IDS.map((id, idx) =>
            renderThemeCard(id, `Page Design 0${idx + 1} · ${state.themes[id].previewRoute}`),
          )}
        </div>
      </div>

      {/* Section 2: 8 Complete Homepage & Website Designs */}
      <div className="space-y-4 pt-2 border-t border-slate-800/80">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-[#FFDE1A]">
            Homepage &amp; Full-Site Designs
          </p>
          <h3 className="font-display text-xl font-bold text-white">
            Original View, Animated Pro View &amp; {SITE_WEBSITE_THEME_IDS.length - 2} 3D Homepage Worlds
          </h3>
        </div>
        <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
          {SITE_WEBSITE_THEME_IDS.map((id, idx) =>
            renderThemeCard(id, `Homepage Design ${String(idx + 1).padStart(2, '0')}`),
          )}
        </div>
      </div>

      {/* Explicit Confirmation Modal */}
      {confirmAction && (
        <div className="fixed inset-0 z-[260] flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl border border-[#FFDE1A]/40 bg-[#0A1328] p-6 space-y-4 shadow-2xl">
            <h3 className="font-display text-xl font-bold text-white">{confirmAction.title}</h3>
            <p className="text-sm sm:text-base leading-relaxed text-slate-300">
              {confirmAction.message}
            </p>
            <div className="flex justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setConfirmAction(null)}
                className="rounded-xl border border-slate-700 px-4 py-2 text-sm font-semibold text-slate-300 hover:text-white cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => void executeConfirmedAction()}
                data-testid="confirm-theme-action-btn"
                className="rounded-xl bg-[#FFDE1A] px-4 py-2 text-sm font-bold text-black hover:brightness-105 disabled:opacity-50 cursor-pointer"
              >
                {busy ? 'Applying…' : confirmAction.confirmLabel}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
