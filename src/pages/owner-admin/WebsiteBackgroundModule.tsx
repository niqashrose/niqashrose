import { CheckCircle2, Film, Layers, Moon, Palette, RotateCcw, Save, Sparkles } from 'lucide-react';
import { DEFAULT_SITE_CONFIG, type SiteConfig, type WebsiteBackgroundMode } from '../../types/cms';
import { mergeSiteConfig } from '../../context/SiteContext';

const BACKGROUND_MODES: Array<{
  id: WebsiteBackgroundMode;
  title: string;
  badge: string;
  description: string;
  icon: typeof Layers;
}> = [
  {
    id: 'original',
    title: 'Original Background Mode',
    badge: 'Original',
    description:
      'Restores the clean original Trade With Rose background across every website section — pure midnight navy gradients with zero video, multicolor, or extra animated backdrop overlays.',
    icon: RotateCcw,
  },
  {
    id: 'real',
    title: 'Real Mode',
    badge: 'Ambient Default',
    description:
      'Standard Trade With Rose ambient background with subtle glow beams, architectural grids, and live candlestick silhouettes.',
    icon: Layers,
  },
  {
    id: 'dark',
    title: 'Dark Mode',
    badge: 'Pure Black BG',
    description:
      'Turns only the background behind every website section into pure dark black (#000000). Fonts, tabs, cards, and layout remain completely unchanged.',
    icon: Moon,
  },
  {
    id: 'multicolor',
    title: 'Multi Colour Mode',
    badge: 'Mixed Colors',
    description:
      'Applies a rich multi-color mixed gradient background (cyan, electric blue, purple, pink, emerald, and gold) behind every website section.',
    icon: Palette,
  },
  {
    id: 'video',
    title: 'Video Mode',
    badge: 'Home Screen 3D Video',
    description:
      'Plays full-screen animated technology circuits, trending candlestick charts, and Bitcoin videos on the Home screen across both desktop and mobile views while keeping all other sections dark and focused.',
    icon: Film,
  },
];

export function WebsiteBackgroundModule({
  draft,
  setDraft,
  onSaveDraft,
  onPublishDirect,
  onNotify,
  saving,
}: {
  draft: SiteConfig;
  setDraft: (next: SiteConfig) => void;
  onSaveDraft: () => Promise<void>;
  onPublishDirect: (nextConfig: SiteConfig, label: string) => Promise<void>;
  onNotify: (msg: string) => void;
  saving: boolean;
}) {
  const merged = mergeSiteConfig(draft);
  const currentMode: WebsiteBackgroundMode = merged.designTheme.backgroundMode || 'real';

  const buildModeConfig = (mode: WebsiteBackgroundMode): SiteConfig => ({
    ...merged,
    designTheme: {
      ...merged.designTheme,
      backgroundMode: mode,
      ...(mode === 'original'
        ? {
            backgroundColor: DEFAULT_SITE_CONFIG.designTheme.backgroundColor,
            sectionThemes: { ...DEFAULT_SITE_CONFIG.designTheme.sectionThemes },
          }
        : {}),
    },
  });

  const selectMode = (mode: WebsiteBackgroundMode) => {
    const nextConfig = buildModeConfig(mode);
    setDraft(nextConfig);
    const meta = BACKGROUND_MODES.find((m) => m.id === mode);
    onNotify(`Selected ${meta?.title || mode} in draft. Click "Apply & Publish Live" to update the live site.`);
  };

  const handlePublishMode = async (modeOverride?: WebsiteBackgroundMode) => {
    const targetMode = modeOverride || currentMode;
    const nextConfig = buildModeConfig(targetMode);
    setDraft(nextConfig);
    const meta = BACKGROUND_MODES.find((m) => m.id === targetMode);
    await onPublishDirect(nextConfig, `Website Background: ${meta?.title || targetMode}`);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-widest text-cyan-300">
            <Sparkles className="h-3.5 w-3.5" />
            <span>Global Section Background Control</span>
          </div>
          <h2 className="mt-1 font-display text-2xl font-bold text-white">
            Website Background Modes
          </h2>
          <p className="mt-1 text-sm text-slate-400">
            Switch the background behind every website section between Original Background Mode, Real Mode, Dark Mode, Multi Colour Mode, and animated Video Mode.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            disabled={saving}
            onClick={() => void onSaveDraft()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-[#0A1328] px-4 py-2 text-xs font-semibold text-white hover:border-cyan-400 cursor-pointer disabled:opacity-50"
          >
            <Save className="h-3.5 w-3.5 text-cyan-300" />
            <span>Save Draft</span>
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={() => void handlePublishMode()}
            className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-500 cursor-pointer disabled:opacity-50"
          >
            <CheckCircle2 className="h-3.5 w-3.5" />
            <span>{saving ? 'Applying...' : 'Apply & Publish Live'}</span>
          </button>
        </div>
      </div>

      {/* 5 Mode Cards */}
      <div className="grid gap-4 md:grid-cols-2">
        {BACKGROUND_MODES.map((mode) => {
          const Icon = mode.icon;
          const isSelected = currentMode === mode.id;

          return (
            <div
              key={mode.id}
              onClick={() => selectMode(mode.id)}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  selectMode(mode.id);
                }
              }}
              className={`group relative flex flex-col overflow-hidden rounded-2xl border p-4 sm:p-5 text-left transition-all cursor-pointer ${
                isSelected
                  ? 'border-cyan-400 bg-[#0C1834] shadow-[0_0_28px_-8px_rgba(34,211,238,0.45)]'
                  : 'border-slate-800 bg-[#0A1328] hover:border-slate-600'
              }`}
            >
              {/* Live Visual Background Preview Box */}
              <div className="relative mb-4 h-32 w-full overflow-hidden rounded-xl border border-slate-700/70">
                {mode.id === 'original' && (
                  <div
                    className="relative h-full w-full"
                    style={{
                      background:
                        'linear-gradient(170deg, #030712 0%, #071329 55%, #02050F 100%)',
                    }}
                  >
                    <div
                      className="absolute inset-x-0 top-0 h-px opacity-70"
                      style={{
                        background:
                          'linear-gradient(90deg, transparent 8%, rgba(6,182,212,0.55) 50%, transparent 92%)',
                      }}
                    />
                  </div>
                )}

                {mode.id === 'real' && (
                  <div
                    className="h-full w-full"
                    style={{
                      background:
                        'radial-gradient(circle at 20% 25%, rgba(6,182,212,0.22), transparent 50%), radial-gradient(circle at 80% 75%, rgba(124,58,237,0.2), transparent 50%), linear-gradient(165deg, #030712 0%, #07142E 55%, #030712 100%)',
                    }}
                  />
                )}

                {mode.id === 'dark' && (
                  <div className="h-full w-full bg-[#000000]" />
                )}

                {mode.id === 'multicolor' && (
                  <div
                    className="h-full w-full"
                    style={{
                      background:
                        'radial-gradient(circle at 18% 22%, rgba(6,182,212,0.52), transparent 48%), radial-gradient(circle at 82% 20%, rgba(236,72,153,0.46), transparent 48%), radial-gradient(circle at 52% 82%, rgba(124,58,237,0.52), transparent 52%), radial-gradient(circle at 18% 85%, rgba(16,185,129,0.42), transparent 45%), radial-gradient(circle at 86% 80%, rgba(245,158,11,0.36), transparent 45%), #070512',
                    }}
                  />
                )}

                {mode.id === 'video' && (
                  <div className="relative h-full w-full bg-[#02040a]">
                    <video
                      src="/videos/hero/02-ai-bot-cyan-amber-terminal.mp4"
                      autoPlay
                      loop
                      muted
                      playsInline
                      preload="metadata"
                      className="h-full w-full object-cover opacity-85"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#02040a]/75 via-[#02040a]/25 to-transparent" />
                  </div>
                )}

                {/* Sample Mini Section Overlay to show readability */}
                <div className="pointer-events-none absolute inset-x-3 bottom-2.5 flex items-center justify-between">
                  <span className="rounded-md bg-black/55 px-2 py-0.5 text-[11px] font-semibold text-white backdrop-blur-sm">
                    {mode.badge}
                  </span>
                  {isSelected && (
                    <span className="inline-flex items-center gap-1 rounded-md bg-cyan-500/90 px-2 py-0.5 text-[11px] font-bold text-slate-950">
                      <CheckCircle2 className="h-3 w-3" />
                      Active
                    </span>
                  )}
                </div>
              </div>

              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <span
                    className={`inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border ${
                      isSelected
                        ? 'border-cyan-400/60 bg-cyan-500/15 text-cyan-300'
                        : 'border-slate-700 bg-[#050B18] text-slate-300'
                    }`}
                  >
                    <Icon className="h-4.5 w-4.5" />
                  </span>
                  <h3 className="font-display text-lg font-bold text-white">{mode.title}</h3>
                </div>
              </div>

              <p className="mt-2.5 flex-1 text-xs sm:text-sm leading-relaxed text-slate-300">
                {mode.description}
              </p>

              <div className="mt-4 flex items-center justify-end gap-2 pt-3 border-t border-slate-800/80">
                <button
                  type="button"
                  disabled={saving}
                  onClick={(e) => {
                    e.stopPropagation();
                    void handlePublishMode(mode.id);
                  }}
                  className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer disabled:opacity-50 ${
                    isSelected
                      ? 'bg-cyan-500 text-slate-950 hover:bg-cyan-400'
                      : 'border border-slate-700 bg-[#050B18] text-slate-200 hover:border-cyan-400 hover:text-white'
                  }`}
                >
                  {isSelected ? 'Published / Re-Apply Live' : `Activate ${mode.title}`}
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
