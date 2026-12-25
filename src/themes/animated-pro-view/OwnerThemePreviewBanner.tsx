import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Eye,
  Layers,
  Lock,
  Monitor,
  ShieldCheck,
  Smartphone,
  Sparkles,
  X,
} from 'lucide-react';
import { useWebsiteTheme } from '../../context/WebsiteThemeContext';
import { useExperience3D } from '../../context/Experience3DContext';
import { useSite } from '../../context/SiteContext';
import type { WebsiteThemeId } from '../../types/websiteTheme';
import { EXPERIENCE_3D_DESIGN_IDS, EXPERIENCE_3D_DESIGN_MAP } from '../../types/experience3d';

const PAGE_PREVIEW_ITEMS: ReadonlyArray<{ id: WebsiteThemeId; label: string }> = [
  { id: 'services-universe', label: '1. Services 3D' },
  { id: 'web3-dimension', label: '2. Web3 3D' },
  { id: 'ai-intelligence-lab', label: '3. AI Lab 3D' },
];

const HOME_PREVIEW_ITEMS: ReadonlyArray<{ id: WebsiteThemeId; label: string }> = [
  { id: 'world-11-live-btc-robot-exchange', label: '#1 RoseAI Live BTC' },
  { id: 'world-10-btc-crypto-ai-robot-trading', label: 'World 10: BTC AI Robots' },
  { id: 'world-09-all-crypto-tokens-trading', label: 'World 09: All Crypto Tokens' },
  { id: 'world-08-btc-eth-forex-trading', label: 'World 08: BTC · ETH · Forex' },
  { id: 'world-07-crypto-ai-robot-nexus', label: 'World 07: Crypto + AI Mix' },
  { id: 'world-06-crypto-data-trading', label: 'World 06: Crypto Data' },
  { id: 'world-05-crypto-trading-mining', label: 'World 05: Crypto Mining' },
  { id: 'world-04-future-trading-city', label: 'World 04: Trading City' },
  { id: 'world-03-robotic-trading-floor', label: 'World 03: Trading Floor' },
  { id: 'intelligence-universe', label: 'Universe' },
  { id: 'robotics-empire', label: 'Robotics' },
  { id: 'autonomous-trading-universe', label: 'Auto Ops' },
  { id: 'future-tech-metropolis', label: 'Future City' },
  { id: 'animated-pro-view', label: 'Pro' },
  { id: 'original-view', label: 'Original' },
];

export function OwnerThemePreviewBanner() {
  const { isAdmin, navigate, openAuthModal } = useSite();
  const {
    state,
    canPreview,
    previewThemeId,
    previewViewport,
    busy,
    startPreview,
    setPreviewViewport,
    exitPreview,
    performAdminAction,
  } = useWebsiteTheme();
  const {
    previewOverride,
    playback,
    startCombinedHomepageDemo,
    exitExperiencePreview,
    stepPlaylist,
  } = useExperience3D();

  if (!canPreview || (!previewThemeId && !previewOverride)) return null;

  const open3DExperienceManager = () => {
    try {
      window.sessionStorage.setItem('twr_owner_open_module', 'experience-3d-manager');
    } catch {
      // ignore storage unavailability
    }
    exitExperiencePreview();
    exitPreview();
    navigate('/owner-admin');
  };

  // --- Mode A: 3D Experience Manager Private Multi-World / Combined Rotation Preview ---
  if (previewOverride) {
    const activeMeta = playback.activeDesignId
      ? EXPERIENCE_3D_DESIGN_MAP[playback.activeDesignId]
      : EXPERIENCE_3D_DESIGN_MAP[previewOverride.assignment.designIds[0]];
    const total = previewOverride.assignment.designIds.length;
    const displayIndex = Math.min(total, playback.activeIndex + 1);

    return (
      <div
        data-testid="owner-experience-3d-preview-banner"
        className="sticky top-0 z-[290] w-full border-b border-[#FFDE1A]/45 bg-[#090C16]/95 px-2.5 sm:px-6 lg:px-8 py-1.5 sm:py-2 text-[11px] sm:text-xs text-[#F9E7A2]"
      >
        <div className="flex w-full flex-wrap items-center justify-between gap-2">
          {/* Active World & 40s Rotation Readout */}
          <div className="flex flex-wrap items-center gap-2 min-w-0">
            <span className="inline-flex items-center gap-1 rounded-md border border-[#FFDE1A]/40 bg-[#FFDE1A]/15 px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-[#FFDE1A] whitespace-nowrap">
              <Sparkles className="h-3 w-3" />
              <span>Private Preview · Unpublished</span>
            </span>
            <span className="font-bold text-white truncate max-w-[210px] sm:max-w-[320px]">
              {activeMeta?.name || previewOverride.label}
            </span>
            {total > 1 && (
              <span className="inline-flex items-center gap-1.5 rounded-md border border-cyan-400/35 bg-cyan-500/10 px-2 py-0.5 font-mono text-[11px] font-bold text-cyan-200 whitespace-nowrap">
                <span>
                  {displayIndex}/{total}
                </span>
                <span className="text-slate-500">·</span>
                <Clock className="h-3 w-3 text-[#FFDE1A]" />
                <span>
                  {playback.isTransitioning ? 'Transforming…' : `${playback.secondsRemaining}s`}
                </span>
              </span>
            )}
          </div>

          {/* Controls: Prev/Next transition check, Single-World switch, Desktop/Mobile, 3D Manager, Exit */}
          <div className="flex flex-wrap items-center gap-1.5">
            {total > 1 && (
              <div className="inline-flex items-center gap-0.5 rounded-lg border border-white/15 bg-black/70 p-0.5">
                <button
                  type="button"
                  onClick={() => stepPlaylist(-1)}
                  title="Previous 3D World"
                  className="inline-flex items-center gap-0.5 rounded-md px-2 py-1 text-[11px] font-semibold text-slate-200 hover:bg-white/10 hover:text-white cursor-pointer"
                >
                  <ChevronLeft className="h-3.5 w-3.5" />
                  <span className="hidden md:inline">Prev</span>
                </button>
                <button
                  type="button"
                  onClick={() => stepPlaylist(1)}
                  title="Preview smooth transition to next 3D World now"
                  className="inline-flex items-center gap-0.5 rounded-md px-2 py-1 text-[11px] font-semibold text-[#FFDE1A] hover:bg-[#FFDE1A]/15 cursor-pointer"
                >
                  <span className="hidden md:inline">Next World</span>
                  <ChevronRight className="h-3.5 w-3.5" />
                </button>
              </div>
            )}

            {/* Desktop / Mobile Preview Viewport Switch */}
            <div className="inline-flex rounded-lg border border-white/15 bg-black/60 p-0.5">
              <button
                type="button"
                onClick={() => setPreviewViewport('desktop')}
                className={`inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-semibold cursor-pointer ${
                  previewViewport === 'desktop'
                    ? 'bg-[#FFDE1A] text-black'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                <Monitor className="h-3.5 w-3.5" />
                <span>Desktop</span>
              </button>
              <button
                type="button"
                onClick={() => setPreviewViewport('mobile')}
                className={`inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-semibold cursor-pointer ${
                  previewViewport === 'mobile'
                    ? 'bg-[#FFDE1A] text-black'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                <Smartphone className="h-3.5 w-3.5" />
                <span>Mobile</span>
              </button>
            </div>

            <button
              type="button"
              onClick={open3DExperienceManager}
              className="inline-flex items-center gap-1 rounded-lg border border-cyan-400/45 bg-cyan-500/15 px-2.5 py-1 text-[11px] font-bold text-cyan-200 hover:bg-cyan-500/25 cursor-pointer whitespace-nowrap"
            >
              <Layers className="h-3.5 w-3.5" />
              <span>3D Manager</span>
            </button>

            <button
              type="button"
              onClick={() => {
                exitExperiencePreview();
                exitPreview();
              }}
              aria-label="Exit Private Preview"
              className="inline-flex items-center gap-1 rounded-lg border border-white/20 bg-white/5 px-2 py-1 text-[11px] font-semibold text-white hover:border-[#FFDE1A] cursor-pointer whitespace-nowrap"
            >
              <X className="h-3.5 w-3.5" />
              <span className="hidden md:inline">Live Site</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  // --- Mode B: Single Gallery Design Preview ---
  if (!previewThemeId) return null;

  const theme = state.themes[previewThemeId];
  const isApproved = theme.approvalStatus === 'approved';
  const isAlreadyLive =
    theme.targetPage === 'site'
      ? state.activeThemeId === previewThemeId
      : state.activePageThemes[theme.targetPage] === previewThemeId;

  const handleApproveAndActivate = async () => {
    try {
      await performAdminAction(
        previewThemeId !== 'original-view' && !isApproved ? 'approve_and_activate' : 'activate',
        previewThemeId,
      );
    } catch {
      // handled in context
    }
  };

  return (
    <div
      data-testid="owner-theme-preview-banner"
      className="sticky top-0 z-[290] w-full border-b border-[#FFDE1A]/40 bg-[#0E0C05]/95 px-2.5 sm:px-6 lg:px-8 py-1.5 sm:py-2 text-[11px] sm:text-xs text-[#F9E7A2]"
    >
      <div className="flex w-full flex-wrap items-center justify-between gap-1.5 sm:gap-2">
        <div className="flex items-center gap-1.5 min-w-0">
          <Eye className="h-3.5 w-3.5 shrink-0 text-[#FFDE1A]" />
          <span className="font-bold text-white truncate max-w-[175px] sm:max-w-none">
            {theme.name}
          </span>
          <span className="hidden xl:inline text-[#D6C58D]">
            · {isApproved ? 'Approved' : 'Pending Approval (Private Preview)'}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {/* Quick switch to Combined All Worlds 40s Experience */}
          <button
            type="button"
            onClick={() => startCombinedHomepageDemo(previewViewport)}
            className="inline-flex items-center gap-1 rounded-lg border border-[#FFDE1A]/50 bg-[#FFDE1A]/15 px-2.5 py-1 text-[11px] font-bold text-[#FFDE1A] hover:bg-[#FFDE1A]/25 cursor-pointer whitespace-nowrap"
          >
            <Sparkles className="h-3 w-3" />
            <span>All {EXPERIENCE_3D_DESIGN_IDS.length} Worlds (40s)</span>
          </button>

          {/* Dedicated 3D Page Previews */}
          <div className="inline-flex items-center gap-0.5 rounded-lg border border-cyan-400/35 bg-black/75 p-0.5 overflow-x-auto max-w-full">
            {PAGE_PREVIEW_ITEMS.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => startPreview(item.id, previewViewport)}
                className={`rounded-md px-2 py-1 text-[11px] font-bold cursor-pointer whitespace-nowrap transition ${
                  previewThemeId === item.id
                    ? 'bg-cyan-400 text-black'
                    : 'text-cyan-200 hover:text-white'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          {/* Homepage Gallery Switcher */}
          <div className="inline-flex items-center gap-0.5 rounded-lg border border-white/15 bg-black/70 p-0.5 overflow-x-auto max-w-full">
            {HOME_PREVIEW_ITEMS.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => startPreview(item.id, previewViewport)}
                className={`rounded-md px-2 py-1 text-[11px] font-semibold cursor-pointer whitespace-nowrap transition ${
                  previewThemeId === item.id
                    ? 'bg-[#FFDE1A] text-black'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          {/* Desktop / Mobile viewport switch */}
          <div className="hidden sm:inline-flex rounded-lg border border-white/15 bg-black/60 p-0.5">
            <button
              type="button"
              onClick={() => setPreviewViewport('desktop')}
              className={`inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-semibold cursor-pointer ${
                previewViewport === 'desktop'
                  ? 'bg-[#FFDE1A] text-black'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              <Monitor className="h-3.5 w-3.5" />
              <span>Desktop</span>
            </button>
            <button
              type="button"
              onClick={() => setPreviewViewport('mobile')}
              className={`inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-semibold cursor-pointer ${
                previewViewport === 'mobile'
                  ? 'bg-[#FFDE1A] text-black'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              <Smartphone className="h-3.5 w-3.5" />
              <span>Mobile</span>
            </button>
          </div>

          <button
            type="button"
            onClick={open3DExperienceManager}
            className="inline-flex items-center gap-1 rounded-lg border border-cyan-400/40 bg-cyan-500/15 px-2 py-1 text-[11px] font-bold text-cyan-200 hover:bg-cyan-500/25 cursor-pointer whitespace-nowrap"
          >
            <Layers className="h-3.5 w-3.5" />
            <span>3D Manager</span>
          </button>

          {isAdmin ? (
            !isAlreadyLive && (
              <button
                type="button"
                disabled={busy}
                onClick={() => void handleApproveAndActivate()}
                className="inline-flex items-center gap-1 rounded-lg bg-[#FFDE1A] px-2.5 py-1 text-[11px] font-extrabold text-black hover:brightness-105 disabled:opacity-50 cursor-pointer whitespace-nowrap"
              >
                {isApproved ? (
                  <>
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    <span>Activate</span>
                  </>
                ) : (
                  <>
                    <ShieldCheck className="h-3.5 w-3.5" />
                    <span>Approve</span>
                  </>
                )}
              </button>
            )
          ) : (
            <button
              type="button"
              onClick={() => openAuthModal('login')}
              className="inline-flex items-center gap-1 rounded-lg bg-[#FFDE1A] px-2.5 py-1 text-[11px] font-extrabold text-black hover:brightness-105 cursor-pointer whitespace-nowrap"
            >
              <Lock className="h-3 w-3" />
              <span>Approve</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => {
              exitPreview();
              if (isAdmin) navigate('/owner-admin');
            }}
            aria-label={isAdmin ? 'Exit Preview' : 'Show Live Site'}
            className="inline-flex items-center gap-1 rounded-lg border border-white/20 bg-white/5 px-2 py-1 text-[11px] font-semibold text-white hover:border-[#FFDE1A] cursor-pointer whitespace-nowrap"
          >
            <X className="h-3.5 w-3.5" />
            <span className="hidden md:inline">{isAdmin ? 'Exit' : 'Live Site'}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
