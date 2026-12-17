import { useState, type ChangeEvent } from 'react';
import type { User } from 'firebase/auth';
import {
  ArrowDown,
  ArrowUp,
  Eye,
  EyeOff,
  GripVertical,
  History,
  Monitor,
  RotateCcw,
  Save,
  Smartphone,
  Upload,
} from 'lucide-react';
import {
  DEFAULT_SITE_CONFIG,
  type DesignThemeConfig,
  type HomepageSectionConfig,
  type RevisionItem,
  type SiteConfig,
} from '../../types/cms';
import { mergeSiteConfig } from '../../context/SiteContext';
import { uploadAssetFile } from './adminHelpers';

export function DesignEditorModule({
  user,
  draft,
  setDraft,
  revisions,
  onSaveDraft,
  onPublish,
  onRestoreRevision,
  onNotify,
  onError,
  saving,
}: {
  user: User;
  draft: SiteConfig;
  setDraft: (next: SiteConfig) => void;
  revisions: RevisionItem[];
  onSaveDraft: () => Promise<void>;
  onPublish: (label: string) => Promise<void>;
  onRestoreRevision: (rev: RevisionItem) => Promise<void>;
  onNotify: (msg: string) => void;
  onError: (msg: string) => void;
  saving: boolean;
}) {
  const [previewMode, setPreviewMode] = useState<'desktop' | 'mobile'>('desktop');
  const [activeSubTab, setActiveSubTab] = useState<
    'colors-fonts' | 'hero-brand' | 'sections' | 'nav-footer' | 'revisions'
  >('colors-fonts');
  const [uploadingField, setUploadingField] = useState<string | null>(null);
  const [dragIndex, setDragIndex] = useState<number | null>(null);

  const dt = mergeSiteConfig(draft).designTheme;

  const updateTheme = (patch: Partial<DesignThemeConfig>) => {
    const nextSectionThemes = { ...dt.sectionThemes };
    if (patch.sectionThemes) {
      (Object.keys(patch.sectionThemes) as Array<keyof DesignThemeConfig['sectionThemes']>).forEach(
        (key) => {
          nextSectionThemes[key] = {
            ...dt.sectionThemes[key],
            ...(patch.sectionThemes?.[key] || {}),
          };
        },
      );
    }

    setDraft({
      ...draft,
      designTheme: {
        ...dt,
        ...patch,
        animations: {
          ...dt.animations,
          ...(patch.animations || {}),
        },
        sectionThemes: nextSectionThemes,
        socialConfig: {
          ...dt.socialConfig,
          ...(patch.socialConfig || {}),
        },
      },
    });
  };

  const updateSectionTheme = (
    sectionKey: keyof DesignThemeConfig['sectionThemes'],
    field: 'backgroundColor' | 'gradientTo' | 'accentColor',
    value: string,
  ) => {
    updateTheme({
      sectionThemes: {
        ...dt.sectionThemes,
        [sectionKey]: {
          ...dt.sectionThemes[sectionKey],
          [field]: value,
        },
      },
    });
  };

  const handleFileUpload = async (
    e: ChangeEvent<HTMLInputElement>,
    field: 'logoUrl' | 'heroBannerUrl' | 'heroVideoUrl',
    folder: string,
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingField(field);
    try {
      const res = await uploadAssetFile(user, file, folder);
      setDraft({ ...draft, [field]: res.url });
      onNotify(`Uploaded ${res.originalName} and updated ${field}.`);
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Upload failed.');
    } finally {
      setUploadingField(null);
      e.target.value = '';
    }
  };

  const moveSection = (index: number, dir: -1 | 1) => {
    const next = [...draft.homepageLayout.sections];
    const target = index + dir;
    if (target < 0 || target >= next.length) return;
    const [item] = next.splice(index, 1);
    next.splice(target, 0, item);
    setDraft({ ...draft, homepageLayout: { sections: next } });
  };

  const handleSectionDrop = (dropIndex: number) => {
    if (dragIndex === null || dragIndex === dropIndex) return;
    const next = [...draft.homepageLayout.sections];
    const [moved] = next.splice(dragIndex, 1);
    next.splice(dropIndex, 0, moved);
    setDraft({ ...draft, homepageLayout: { sections: next } });
    setDragIndex(null);
  };

  const toggleSectionVisibility = (idx: number) => {
    const next: HomepageSectionConfig[] = draft.homepageLayout.sections.map((s, i) =>
      i === idx ? { ...s, visible: !s.visible } : s,
    );
    setDraft({ ...draft, homepageLayout: { sections: next } });
  };

  const resetThemeDefaults = () => {
    setDraft({
      ...draft,
      designTheme: DEFAULT_SITE_CONFIG.designTheme,
    });
    onNotify('Reset theme colors, typography, and animation switches to Midnight Navy defaults.');
  };

  return (
    <div className="space-y-6">
      {/* Header Controls */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-bold text-white">Visual Website Design Editor</h2>
          <p className="text-sm text-slate-400">
            Customize colors, fonts, animations, homepage section layout, branding, navigation, and preview Desktop vs Mobile live.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            disabled={saving}
            onClick={onSaveDraft}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-[#0A1328] px-4 py-2 text-xs font-semibold text-white hover:border-cyan-400 cursor-pointer disabled:opacity-50"
          >
            <Save className="h-3.5 w-3.5 text-cyan-300" />
            <span>Save Draft</span>
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={() => onPublish('Visual Design Editor Publish')}
            className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-500 cursor-pointer disabled:opacity-50"
          >
            <span>Publish to Live</span>
          </button>
        </div>
      </div>

      {/* Sub-Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-slate-800 pb-3">
        {[
          { id: 'colors-fonts', label: 'Colors, Fonts & Animations' },
          { id: 'hero-brand', label: 'Hero, Logo & Media' },
          { id: 'sections', label: 'Homepage Section Builder' },
          { id: 'nav-footer', label: 'Header Navigation & Footer' },
          { id: 'revisions', label: `Revision History (${revisions.length})` },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setActiveSubTab(t.id as typeof activeSubTab)}
            className={`rounded-lg px-3.5 py-2 text-xs font-semibold cursor-pointer transition-colors ${
              activeSubTab === t.id
                ? 'bg-blue-600 text-white'
                : 'border border-slate-800 bg-[#0A1328] text-slate-300 hover:border-slate-700'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Split Workspace: Controls Left + Live Desktop/Mobile Preview Right */}
      <div className="grid gap-6 xl:grid-cols-12 items-start">
        <div className="xl:col-span-7 space-y-6 rounded-2xl border border-slate-800 bg-[#0A1328] p-5 sm:p-6">
          {activeSubTab === 'colors-fonts' && (
            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <h3 className="font-display text-lg font-bold text-white">Theme Colors & Surface Palette</h3>
                <button
                  type="button"
                  onClick={resetThemeDefaults}
                  className="inline-flex items-center gap-1.5 text-xs text-cyan-300 hover:text-cyan-200 cursor-pointer"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>Reset Defaults</span>
                </button>
              </div>

              <div className="grid gap-4 sm:grid-cols-3 lg:grid-cols-4">
                {[
                  { key: 'primaryColor', label: 'Electric Blue (Primary)' },
                  { key: 'accentColor', label: 'Neon Cyan (Accent)' },
                  { key: 'skyBlueColor', label: 'Light Sky Blue' },
                  { key: 'secondaryGlowColor', label: 'Glowing Purple' },
                  { key: 'backgroundColor', label: 'Midnight Background' },
                  { key: 'surfaceColor', label: 'Card Surface Navy' },
                  { key: 'textColor', label: 'Primary Text' },
                ].map((c) => (
                  <label key={c.key} className="block space-y-1.5">
                    <span className="text-xs font-medium text-slate-300">{c.label}</span>
                    <div className="flex items-center gap-2 rounded-lg border border-slate-800 bg-[#050B18] px-2.5 py-1.5">
                      <input
                        type="color"
                        value={dt[c.key as keyof DesignThemeConfig] as string}
                        onChange={(e) => updateTheme({ [c.key]: e.target.value })}
                        className="h-7 w-9 cursor-pointer rounded border-0 bg-transparent"
                      />
                      <input
                        type="text"
                        value={dt[c.key as keyof DesignThemeConfig] as string}
                        onChange={(e) => updateTheme({ [c.key]: e.target.value })}
                        className="w-full bg-transparent font-mono-tabular text-xs text-white focus:outline-none"
                      />
                    </div>
                  </label>
                ))}
              </div>

              <div className="grid gap-4 sm:grid-cols-3 border-t border-slate-800 pt-5">
                <label className="block space-y-1.5">
                  <span className="text-xs font-medium text-slate-300">Display Font</span>
                  <select
                    value={dt.displayFont}
                    onChange={(e) =>
                      updateTheme({ displayFont: e.target.value as DesignThemeConfig['displayFont'] })
                    }
                    className="w-full rounded-lg border border-slate-800 bg-[#050B18] px-3 py-2 text-xs text-white"
                  >
                    {['Outfit', 'Plus Jakarta Sans', 'Manrope', 'Urbanist', 'Bricolage Grotesque'].map(
                      (f) => (
                        <option key={f} value={f}>
                          {f}
                        </option>
                      ),
                    )}
                  </select>
                </label>

                <label className="block space-y-1.5">
                  <span className="text-xs font-medium text-slate-300">Body Font</span>
                  <select
                    value={dt.bodyFont}
                    onChange={(e) =>
                      updateTheme({ bodyFont: e.target.value as DesignThemeConfig['bodyFont'] })
                    }
                    className="w-full rounded-lg border border-slate-800 bg-[#050B18] px-3 py-2 text-xs text-white"
                  >
                    {['Plus Jakarta Sans', 'DM Sans', 'Manrope', 'Public Sans'].map((f) => (
                      <option key={f} value={f}>
                        {f}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="block space-y-1.5">
                  <span className="text-xs font-medium text-slate-300">Font Size Scale</span>
                  <select
                    value={dt.fontSizeScale}
                    onChange={(e) =>
                      updateTheme({ fontSizeScale: e.target.value as DesignThemeConfig['fontSizeScale'] })
                    }
                    className="w-full rounded-lg border border-slate-800 bg-[#050B18] px-3 py-2 text-xs text-white"
                  >
                    <option value="compact">Compact (15px)</option>
                    <option value="standard">Standard (16px)</option>
                    <option value="large">Large (17px)</option>
                  </select>
                </label>
              </div>

              <div className="grid gap-4 sm:grid-cols-3 border-t border-slate-800 pt-5">
                <label className="block space-y-1.5">
                  <span className="text-xs font-medium text-slate-300">Button Style</span>
                  <select
                    value={dt.buttonStyle}
                    onChange={(e) =>
                      updateTheme({ buttonStyle: e.target.value as DesignThemeConfig['buttonStyle'] })
                    }
                    className="w-full rounded-lg border border-slate-800 bg-[#050B18] px-3 py-2 text-xs text-white"
                  >
                    <option value="solid">Solid Color</option>
                    <option value="gradient">Futuristic Gradient</option>
                    <option value="outline">Neon Outline</option>
                  </select>
                </label>

                <label className="block space-y-1.5">
                  <span className="text-xs font-medium text-slate-300">Border Radius</span>
                  <select
                    value={dt.borderRadius}
                    onChange={(e) =>
                      updateTheme({ borderRadius: e.target.value as DesignThemeConfig['borderRadius'] })
                    }
                    className="w-full rounded-lg border border-slate-800 bg-[#050B18] px-3 py-2 text-xs text-white"
                  >
                    <option value="sharp">Sharp Architectural</option>
                    <option value="rounded">Modern Rounded</option>
                    <option value="pill">Smooth Pill</option>
                  </select>
                </label>

                <label className="block space-y-1.5">
                  <span className="text-xs font-medium text-slate-300">Section Spacing</span>
                  <select
                    value={dt.sectionSpacing}
                    onChange={(e) =>
                      updateTheme({ sectionSpacing: e.target.value as DesignThemeConfig['sectionSpacing'] })
                    }
                    className="w-full rounded-lg border border-slate-800 bg-[#050B18] px-3 py-2 text-xs text-white"
                  >
                    <option value="compact">Compact</option>
                    <option value="standard">Standard</option>
                    <option value="airy">Airy Cinematic</option>
                  </select>
                </label>
              </div>

              <div className="border-t border-slate-800 pt-5 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <h4 className="text-xs font-semibold uppercase tracking-wider text-cyan-300">
                      Global Animation Engine & Motion Controls
                    </h4>
                    <p className="text-[11px] text-slate-400 mt-0.5">
                      Control overall motion speed, glow intensity, 3D graphics, and section backdrops across the site.
                    </p>
                  </div>
                  <label className="inline-flex items-center gap-2 rounded-lg border border-cyan-500/40 bg-cyan-950/30 px-3 py-2 cursor-pointer shrink-0">
                    <input
                      type="checkbox"
                      checked={dt.animations.enabled}
                      onChange={(e) =>
                        updateTheme({
                          animations: { ...dt.animations, enabled: e.target.checked },
                        })
                      }
                      className="h-4 w-4 accent-cyan-400"
                    />
                    <span className="text-xs font-semibold text-white">Enable Website Animations</span>
                  </label>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <label className="block space-y-1.5">
                    <span className="text-xs font-medium text-slate-300">Animation Intensity</span>
                    <select
                      value={dt.animations.intensity}
                      onChange={(e) =>
                        updateTheme({
                          animations: {
                            ...dt.animations,
                            intensity: e.target.value as DesignThemeConfig['animations']['intensity'],
                          },
                        })
                      }
                      className="w-full rounded-lg border border-slate-800 bg-[#050B18] px-3 py-2 text-xs text-white"
                    >
                      <option value="subtle">Subtle (Minimal Glow & Motion)</option>
                      <option value="balanced">Balanced (Recommended)</option>
                      <option value="cinematic">Cinematic (High Multicolor Glow)</option>
                    </select>
                  </label>

                  <label className="block space-y-1.5">
                    <span className="text-xs font-medium text-slate-300">Animation Speed</span>
                    <select
                      value={dt.animations.speed}
                      onChange={(e) =>
                        updateTheme({
                          animations: {
                            ...dt.animations,
                            speed: e.target.value as DesignThemeConfig['animations']['speed'],
                          },
                        })
                      }
                      className="w-full rounded-lg border border-slate-800 bg-[#050B18] px-3 py-2 text-xs text-white"
                    >
                      <option value="slow">Slow & Calm</option>
                      <option value="normal">Normal Flow</option>
                      <option value="dynamic">Dynamic & Energetic</option>
                    </select>
                  </label>
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  {[
                    { key: 'hero3d', label: '3D WebGL Hero Environment' },
                    { key: 'floatingCoins', label: '3D Floating Bitcoin & Ethereum' },
                    { key: 'candlestickWaves', label: 'Animated 3D Candlestick Waves' },
                    { key: 'sectionBackdrops', label: 'Multicolor Section Backdrops & Beams' },
                    { key: 'scrollReveals', label: 'Smooth Scroll Reveal Transitions' },
                    { key: 'hoverLift', label: 'Interactive Card Hover Lift' },
                    { key: 'socialFloat', label: 'Social Channel Floating Effects' },
                  ].map((anim) => {
                    const checked = Boolean(
                      dt.animations[anim.key as keyof typeof dt.animations],
                    );
                    return (
                      <label
                        key={anim.key}
                        className="flex items-center justify-between rounded-lg border border-slate-800 bg-[#050B18] px-3.5 py-2.5 cursor-pointer"
                      >
                        <span className="text-xs font-medium text-slate-200">{anim.label}</span>
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={(e) =>
                            updateTheme({
                              animations: {
                                ...dt.animations,
                                [anim.key]: e.target.checked,
                              },
                            })
                          }
                          className="h-4 w-4 accent-cyan-400"
                        />
                      </label>
                    );
                  })}
                </div>
              </div>

              <div className="border-t border-slate-800 pt-5 space-y-3">
                <div>
                  <h4 className="text-xs font-semibold uppercase tracking-wider text-sky-300">
                    Per-Section Multicolor Background & Accent Palette
                  </h4>
                  <p className="text-[11px] text-slate-400 mt-0.5">
                    Give each major Trade With Rose section its own distinct dark navy, black, cyan, sky-blue, or purple gradient identity.
                  </p>
                </div>

                <div className="space-y-2.5">
                  {(
                    [
                      { key: 'hero', label: 'Hero Showcase' },
                      { key: 'ecosystem', label: 'Three Integrated Pillars (Apps)' },
                      { key: 'live-market', label: 'Live Market Ticker & Charts' },
                      { key: 'intelligence', label: 'AI & Trading Intelligence' },
                      { key: 'videos', label: 'Cinematic Video Gallery' },
                      { key: 'social', label: 'Global Social Channels' },
                      { key: 'footer', label: 'Website Footer' },
                    ] as const
                  ).map((sec) => {
                    const cfg = dt.sectionThemes[sec.key];
                    return (
                      <div
                        key={sec.key}
                        className="rounded-xl border border-slate-800 bg-[#050B18] p-3 grid gap-3 sm:grid-cols-4 items-center"
                      >
                        <div className="text-xs font-semibold text-white">{sec.label}</div>
                        {(
                          [
                            { field: 'backgroundColor', label: 'Base BG' },
                            { field: 'gradientTo', label: 'Gradient To' },
                            { field: 'accentColor', label: 'Accent Glow' },
                          ] as const
                        ).map((col) => (
                          <label key={col.field} className="block space-y-1">
                            <span className="text-[10px] uppercase tracking-wider text-slate-400">
                              {col.label}
                            </span>
                            <div className="flex items-center gap-1.5 rounded border border-slate-800 bg-[#0A1328] px-2 py-1">
                              <input
                                type="color"
                                value={cfg[col.field]}
                                onChange={(e) =>
                                  updateSectionTheme(sec.key, col.field, e.target.value)
                                }
                                className="h-5 w-7 cursor-pointer rounded border-0 bg-transparent"
                              />
                              <input
                                type="text"
                                value={cfg[col.field]}
                                onChange={(e) =>
                                  updateSectionTheme(sec.key, col.field, e.target.value)
                                }
                                className="w-full bg-transparent font-mono-tabular text-[11px] text-white focus:outline-none"
                              />
                            </div>
                          </label>
                        ))}
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="border-t border-slate-800 pt-5 space-y-3">
                <div>
                  <h4 className="text-xs font-semibold uppercase tracking-wider text-violet-300">
                    Social Media Section Icon & Name Animation Settings
                  </h4>
                  <p className="text-[11px] text-slate-400 mt-0.5">
                    Configure how verified brand icons and platform titles animate. Edit channel URLs inside the Social Media Links tab.
                  </p>
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <label className="flex items-center justify-between rounded-lg border border-slate-800 bg-[#050B18] px-3.5 py-2.5 cursor-pointer">
                    <span className="text-xs font-medium text-slate-200">
                      Animate Brand SVG Icons (Float & Tilt)
                    </span>
                    <input
                      type="checkbox"
                      checked={dt.socialConfig.animateIcons}
                      onChange={(e) =>
                        updateTheme({
                          socialConfig: { ...dt.socialConfig, animateIcons: e.target.checked },
                        })
                      }
                      className="h-4 w-4 accent-cyan-400"
                    />
                  </label>

                  <label className="flex items-center justify-between rounded-lg border border-slate-800 bg-[#050B18] px-3.5 py-2.5 cursor-pointer">
                    <span className="text-xs font-medium text-slate-200">
                      Animate Platform Names (Gradient Flow)
                    </span>
                    <input
                      type="checkbox"
                      checked={dt.socialConfig.animateNames}
                      onChange={(e) =>
                        updateTheme({
                          socialConfig: { ...dt.socialConfig, animateNames: e.target.checked },
                        })
                      }
                      className="h-4 w-4 accent-cyan-400"
                    />
                  </label>

                  <label className="flex items-center justify-between rounded-lg border border-slate-800 bg-[#050B18] px-3.5 py-2.5 cursor-pointer">
                    <span className="text-xs font-medium text-slate-200">
                      Show Platform Subtitle Labels
                    </span>
                    <input
                      type="checkbox"
                      checked={dt.socialConfig.showLabels}
                      onChange={(e) =>
                        updateTheme({
                          socialConfig: { ...dt.socialConfig, showLabels: e.target.checked },
                        })
                      }
                      className="h-4 w-4 accent-cyan-400"
                    />
                  </label>

                  <label className="block space-y-1">
                    <span className="text-xs font-medium text-slate-300">Social Card Visual Style</span>
                    <select
                      value={dt.socialConfig.cardStyle}
                      onChange={(e) =>
                        updateTheme({
                          socialConfig: {
                            ...dt.socialConfig,
                            cardStyle: e.target.value as DesignThemeConfig['socialConfig']['cardStyle'],
                          },
                        })
                      }
                      className="w-full rounded-lg border border-slate-800 bg-[#050B18] px-3 py-2 text-xs text-white"
                    >
                      <option value="multicolor-glow">Multicolor Platform Glow</option>
                      <option value="glass-minimal">Minimal Translucent Glass</option>
                      <option value="bordered-tile">Sharp Bordered Tile</option>
                    </select>
                  </label>
                </div>
              </div>
            </div>
          )}

          {activeSubTab === 'hero-brand' && (
            <div className="space-y-4">
              <h3 className="font-display text-lg font-bold text-white">Homepage Hero, Logo & Background Media</h3>

              <div className="grid gap-4 sm:grid-cols-2">
                <label className="block space-y-1.5">
                  <span className="text-xs font-medium text-slate-300">Brand Name</span>
                  <input
                    type="text"
                    value={draft.brandName}
                    onChange={(e) => setDraft({ ...draft, brandName: e.target.value })}
                    className="w-full rounded-lg border border-slate-800 bg-[#050B18] px-3 py-2 text-sm text-white"
                  />
                </label>

                <label className="block space-y-1.5">
                  <span className="text-xs font-medium text-slate-300">Main Hero Tagline</span>
                  <input
                    type="text"
                    value={draft.tagline}
                    onChange={(e) => setDraft({ ...draft, tagline: e.target.value })}
                    className="w-full rounded-lg border border-slate-800 bg-[#050B18] px-3 py-2 text-sm text-white"
                  />
                </label>
              </div>

              <label className="block space-y-1.5">
                <span className="text-xs font-medium text-slate-300">Hero Subtitle / Description</span>
                <textarea
                  rows={3}
                  value={draft.heroSubtitle}
                  onChange={(e) => setDraft({ ...draft, heroSubtitle: e.target.value })}
                  className="w-full rounded-lg border border-slate-800 bg-[#050B18] px-3 py-2 text-sm text-white"
                />
              </label>

              <div className="grid gap-4 sm:grid-cols-2">
                <label className="block space-y-1.5">
                  <span className="text-xs font-medium text-slate-300">Primary CTA Label</span>
                  <input
                    type="text"
                    value={draft.primaryCtaLabel}
                    onChange={(e) => setDraft({ ...draft, primaryCtaLabel: e.target.value })}
                    className="w-full rounded-lg border border-slate-800 bg-[#050B18] px-3 py-2 text-sm text-white"
                  />
                </label>
                <label className="block space-y-1.5">
                  <span className="text-xs font-medium text-slate-300">Secondary CTA Label</span>
                  <input
                    type="text"
                    value={draft.secondaryCtaLabel}
                    onChange={(e) => setDraft({ ...draft, secondaryCtaLabel: e.target.value })}
                    className="w-full rounded-lg border border-slate-800 bg-[#050B18] px-3 py-2 text-sm text-white"
                  />
                </label>
              </div>

              {/* Uploadable Brand Logo, Hero Banner, Hero Video */}
              <div className="space-y-3 border-t border-slate-800 pt-4">
                {[
                  {
                    field: 'logoUrl' as const,
                    label: 'Brand Logo Image URL',
                    folder: 'logos',
                    accept: 'image/*',
                  },
                  {
                    field: 'heroBannerUrl' as const,
                    label: 'Hero Background / Fallback Banner URL',
                    folder: 'banners',
                    accept: 'image/*',
                  },
                  {
                    field: 'heroVideoUrl' as const,
                    label: 'Hero Full-Screen Looping Background Video (MP4/WebM)',
                    folder: 'videos',
                    accept: 'video/mp4,video/webm',
                  },
                ].map((item) => (
                  <div key={item.field} className="space-y-1.5">
                    <span className="text-xs font-medium text-slate-300">{item.label}</span>
                    <div className="flex flex-col sm:flex-row gap-2">
                      <input
                        type="text"
                        value={draft[item.field]}
                        onChange={(e) => setDraft({ ...draft, [item.field]: e.target.value })}
                        placeholder="Paste media URL or upload file..."
                        className="flex-1 rounded-lg border border-slate-800 bg-[#050B18] px-3 py-2 text-xs text-white"
                      />
                      <label className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-700 bg-[#050B18] px-3.5 py-2 text-xs font-medium text-cyan-300 hover:border-cyan-400 cursor-pointer shrink-0">
                        <Upload className="h-3.5 w-3.5" />
                        <span>{uploadingField === item.field ? 'Uploading...' : 'Upload File'}</span>
                        <input
                          type="file"
                          accept={item.accept}
                          onChange={(e) => handleFileUpload(e, item.field, item.folder)}
                          className="hidden"
                        />
                      </label>
                    </div>
                    {item.field === 'heroVideoUrl' && (
                      <p className="text-[11px] text-slate-500">
                        For multi-video 3D homepage rotation, enable/disable, upload, and live preview, use the{' '}
                        <span className="text-cyan-300 font-medium">3D Hero Videos</span> sidebar tab.
                      </p>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {activeSubTab === 'sections' && (
            <div className="space-y-4">
              <div>
                <h3 className="font-display text-lg font-bold text-white">Homepage Section Order & Visibility</h3>
                <p className="text-xs text-slate-400">
                  Drag and drop sections or use arrows to reorder the public homepage layout.
                </p>
              </div>

              <div className="space-y-2.5">
                {draft.homepageLayout.sections.map((section, idx) => (
                  <div
                    key={section.id}
                    draggable
                    onDragStart={() => setDragIndex(idx)}
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={() => handleSectionDrop(idx)}
                    className="flex items-center justify-between gap-3 rounded-xl border border-slate-800 bg-[#050B18] px-4 py-3"
                  >
                    <div className="flex items-center gap-3">
                      <GripVertical className="h-4 w-4 text-slate-500 cursor-grab" />
                      <div>
                        <div className="text-sm font-semibold text-white">{section.label}</div>
                        <div className="text-[11px] font-mono-tabular text-slate-400">
                          Position #{idx + 1} · ID: {section.id}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => moveSection(idx, -1)}
                        disabled={idx === 0}
                        className="rounded border border-slate-800 p-1.5 text-slate-300 hover:text-white disabled:opacity-30 cursor-pointer"
                        title="Move Up"
                      >
                        <ArrowUp className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => moveSection(idx, 1)}
                        disabled={idx === draft.homepageLayout.sections.length - 1}
                        className="rounded border border-slate-800 p-1.5 text-slate-300 hover:text-white disabled:opacity-30 cursor-pointer"
                        title="Move Down"
                      >
                        <ArrowDown className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => toggleSectionVisibility(idx)}
                        className={`inline-flex items-center gap-1 rounded px-2.5 py-1.5 text-xs font-medium cursor-pointer ${
                          section.visible
                            ? 'bg-emerald-950/60 text-emerald-300 border border-emerald-700/50'
                            : 'bg-slate-900 text-slate-400 border border-slate-800'
                        }`}
                      >
                        {section.visible ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
                        <span>{section.visible ? 'Visible' : 'Hidden'}</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {activeSubTab === 'nav-footer' && (
            <div className="space-y-6">
              <div className="space-y-3">
                <h3 className="font-display text-lg font-bold text-white">Header Navigation Links</h3>
                <div className="space-y-2.5">
                  {draft.navigation.items.map((item, idx) => (
                    <div key={item.id} className="grid grid-cols-12 gap-2 items-center">
                      <input
                        type="text"
                        value={item.label}
                        onChange={(e) => {
                          const next = [...draft.navigation.items];
                          next[idx] = { ...item, label: e.target.value };
                          setDraft({ ...draft, navigation: { ...draft.navigation, items: next } });
                        }}
                        className="col-span-5 rounded-lg border border-slate-800 bg-[#050B18] px-3 py-2 text-xs text-white"
                      />
                      <input
                        type="text"
                        value={item.path}
                        onChange={(e) => {
                          const next = [...draft.navigation.items];
                          next[idx] = { ...item, path: e.target.value };
                          setDraft({ ...draft, navigation: { ...draft.navigation, items: next } });
                        }}
                        className="col-span-5 rounded-lg border border-slate-800 bg-[#050B18] px-3 py-2 font-mono-tabular text-xs text-slate-300"
                      />
                      <label className="col-span-2 flex items-center justify-center gap-1.5 text-xs text-slate-300 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={item.visible}
                          onChange={(e) => {
                            const next = [...draft.navigation.items];
                            next[idx] = { ...item, visible: e.target.checked };
                            setDraft({ ...draft, navigation: { ...draft.navigation, items: next } });
                          }}
                          className="accent-cyan-400"
                        />
                        <span>Show</span>
                      </label>
                    </div>
                  ))}
                </div>

                <div className="grid gap-3 sm:grid-cols-2 pt-2">
                  <label className="block space-y-1">
                    <span className="text-xs text-slate-400">Navbar Action Button Label</span>
                    <input
                      type="text"
                      value={draft.navigation.primaryActionLabel}
                      onChange={(e) =>
                        setDraft({
                          ...draft,
                          navigation: { ...draft.navigation, primaryActionLabel: e.target.value },
                        })
                      }
                      className="w-full rounded-lg border border-slate-800 bg-[#050B18] px-3 py-2 text-xs text-white"
                    />
                  </label>
                  <label className="block space-y-1">
                    <span className="text-xs text-slate-400">Navbar Action Path</span>
                    <input
                      type="text"
                      value={draft.navigation.primaryActionPath}
                      onChange={(e) =>
                        setDraft({
                          ...draft,
                          navigation: { ...draft.navigation, primaryActionPath: e.target.value },
                        })
                      }
                      className="w-full rounded-lg border border-slate-800 bg-[#050B18] px-3 py-2 font-mono-tabular text-xs text-white"
                    />
                  </label>
                </div>
              </div>

              <div className="border-t border-slate-800 pt-5 space-y-3">
                <h3 className="font-display text-lg font-bold text-white">Footer Configuration</h3>
                <label className="block space-y-1.5">
                  <span className="text-xs text-slate-300">Footer Brand Summary</span>
                  <textarea
                    rows={2}
                    value={draft.footer.tagline}
                    onChange={(e) =>
                      setDraft({ ...draft, footer: { ...draft.footer, tagline: e.target.value } })
                    }
                    className="w-full rounded-lg border border-slate-800 bg-[#050B18] px-3 py-2 text-xs text-white"
                  />
                </label>
                <div className="grid gap-3 sm:grid-cols-2 items-center">
                  <label className="block space-y-1">
                    <span className="text-xs text-slate-300">Copyright Text</span>
                    <input
                      type="text"
                      value={draft.footer.copyrightText}
                      onChange={(e) =>
                        setDraft({
                          ...draft,
                          footer: { ...draft.footer, copyrightText: e.target.value },
                        })
                      }
                      className="w-full rounded-lg border border-slate-800 bg-[#050B18] px-3 py-2 text-xs text-white"
                    />
                  </label>
                  <label className="flex items-center gap-2 text-xs text-slate-300 pt-4 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={draft.footer.showReducedMotionToggle}
                      onChange={(e) =>
                        setDraft({
                          ...draft,
                          footer: { ...draft.footer, showReducedMotionToggle: e.target.checked },
                        })
                      }
                      className="accent-cyan-400"
                    />
                    <span>Show Reduced-Motion Accessibility Toggle</span>
                  </label>
                </div>
              </div>
            </div>
          )}

          {activeSubTab === 'revisions' && (
            <div className="space-y-4">
              <div className="flex items-center gap-2">
                <History className="h-5 w-5 text-cyan-300" />
                <h3 className="font-display text-lg font-bold text-white">Published Snapshot Revision History</h3>
              </div>
              {revisions.length === 0 ? (
                <p className="text-sm text-slate-400">
                  No revision snapshots recorded yet. Every time you publish, a restore point is stored here.
                </p>
              ) : (
                <div className="space-y-2.5">
                  {revisions.map((rev) => (
                    <div
                      key={rev.id}
                      className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-slate-800 bg-[#050B18] p-4"
                    >
                      <div>
                        <div className="text-sm font-semibold text-white">{rev.label}</div>
                        <div className="text-xs text-slate-400">
                          By {rev.createdByEmail} · Brand: {rev.snapshot?.brandName || 'TRADE WITH ROSE'}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => onRestoreRevision(rev)}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-cyan-500/40 bg-cyan-950/30 px-3 py-1.5 text-xs font-semibold text-cyan-300 hover:bg-cyan-900/40 cursor-pointer shrink-0"
                      >
                        <RotateCcw className="h-3.5 w-3.5" />
                        <span>Load Into Draft</span>
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Interactive Live Preview Canvas (Desktop & Mobile) */}
        <div className="xl:col-span-5 rounded-2xl border border-slate-800 bg-[#060C1C] p-4 space-y-4">
          <div className="flex items-center justify-between border-b border-slate-800 pb-3">
            <span className="text-xs font-semibold uppercase tracking-wider text-cyan-300">
              Interactive Live Theme Preview
            </span>
            <div className="flex items-center gap-1 rounded-lg border border-slate-800 bg-[#040917] p-1">
              <button
                type="button"
                onClick={() => setPreviewMode('desktop')}
                className={`inline-flex items-center gap-1 rounded px-2.5 py-1 text-xs font-medium cursor-pointer ${
                  previewMode === 'desktop' ? 'bg-blue-600 text-white' : 'text-slate-400 hover:text-white'
                }`}
              >
                <Monitor className="h-3.5 w-3.5" />
                <span>Desktop</span>
              </button>
              <button
                type="button"
                onClick={() => setPreviewMode('mobile')}
                className={`inline-flex items-center gap-1 rounded px-2.5 py-1 text-xs font-medium cursor-pointer ${
                  previewMode === 'mobile' ? 'bg-blue-600 text-white' : 'text-slate-400 hover:text-white'
                }`}
              >
                <Smartphone className="h-3.5 w-3.5" />
                <span>Mobile</span>
              </button>
            </div>
          </div>

          <div className="flex justify-center">
            <div
              style={{
                backgroundColor: dt.backgroundColor,
                color: dt.textColor,
                fontFamily: `"${dt.bodyFont}", system-ui, sans-serif`,
              }}
              className={`border border-slate-700/80 rounded-2xl overflow-hidden transition-all duration-300 ${
                previewMode === 'mobile' ? 'w-[340px]' : 'w-full'
              }`}
            >
              {/* Simulated Navbar */}
              <div className="flex items-center justify-between border-b border-white/10 px-4 py-3">
                <div className="flex items-center gap-2">
                  {draft.logoUrl && (
                    <img src={draft.logoUrl} alt="" className="h-5 w-5 rounded object-cover" />
                  )}
                  <span
                    style={{ fontFamily: `"${dt.displayFont}", system-ui, sans-serif` }}
                    className="text-xs font-bold tracking-wider"
                  >
                    {draft.brandName}
                  </span>
                </div>
                <span
                  style={{
                    backgroundColor: dt.primaryColor,
                    borderRadius:
                      dt.borderRadius === 'sharp' ? '4px' : dt.borderRadius === 'pill' ? '999px' : '8px',
                  }}
                  className="px-2.5 py-1 text-[10px] font-semibold text-white"
                >
                  {draft.navigation.primaryActionLabel}
                </span>
              </div>

              {/* Simulated Hero */}
              <div
                style={{
                  background: `linear-gradient(155deg, ${dt.sectionThemes.hero.backgroundColor}, ${dt.sectionThemes.hero.gradientTo})`,
                }}
                className="relative p-5 space-y-3 overflow-hidden"
              >
                {draft.heroBannerUrl && (
                  <img
                    src={draft.heroBannerUrl}
                    alt=""
                    className="absolute inset-0 h-full w-full object-cover opacity-25"
                  />
                )}
                <div className="relative z-10 space-y-2.5">
                  <p style={{ color: dt.skyBlueColor }} className="text-[10px] font-semibold uppercase tracking-widest">
                    {draft.brandName}
                  </p>
                  <h4
                    style={{ fontFamily: `"${dt.displayFont}", system-ui, sans-serif` }}
                    className={`${previewMode === 'mobile' ? 'text-xl' : 'text-2xl'} font-bold leading-tight`}
                  >
                    {draft.tagline}
                  </h4>
                  <p className="text-xs opacity-80 leading-relaxed line-clamp-3">
                    {draft.heroSubtitle}
                  </p>
                  <div className="flex flex-wrap gap-2 pt-1">
                    <span
                      style={{
                        background:
                          dt.buttonStyle === 'gradient'
                            ? `linear-gradient(135deg, ${dt.primaryColor}, ${dt.accentColor}, ${dt.secondaryGlowColor})`
                            : dt.buttonStyle === 'outline'
                              ? 'transparent'
                              : dt.primaryColor,
                        border: dt.buttonStyle === 'outline' ? `1px solid ${dt.accentColor}` : 'none',
                        borderRadius:
                          dt.borderRadius === 'sharp'
                            ? '4px'
                            : dt.borderRadius === 'pill'
                              ? '999px'
                              : '10px',
                      }}
                      className="px-3.5 py-2 text-[11px] font-semibold text-white"
                    >
                      {draft.primaryCtaLabel}
                    </span>
                    <span
                      style={{
                        backgroundColor: dt.surfaceColor,
                        borderRadius:
                          dt.borderRadius === 'sharp'
                            ? '4px'
                            : dt.borderRadius === 'pill'
                              ? '999px'
                              : '10px',
                      }}
                      className="border border-white/15 px-3.5 py-2 text-[11px] font-medium"
                    >
                      {draft.secondaryCtaLabel}
                    </span>
                  </div>
                </div>
              </div>

              {/* Simulated Ordered Sections */}
              <div className="px-4 pb-4 pt-3 space-y-2">
                {mergeSiteConfig(draft)
                  .homepageLayout.sections.filter((s) => s.visible && s.id !== 'hero')
                  .map((s) => {
                    const secTheme =
                      dt.sectionThemes[s.id as keyof DesignThemeConfig['sectionThemes']] || null;
                    return (
                      <div
                        key={s.id}
                        style={{
                          background: secTheme
                            ? `linear-gradient(135deg, ${secTheme.backgroundColor}, ${secTheme.gradientTo})`
                            : dt.surfaceColor,
                          borderRadius:
                            dt.borderRadius === 'sharp'
                              ? '4px'
                              : dt.borderRadius === 'pill'
                                ? '16px'
                                : '10px',
                        }}
                        className="border border-white/10 px-3 py-2 flex items-center justify-between text-[11px]"
                      >
                        <span className="font-medium">{s.label}</span>
                        <span
                          style={{ color: secTheme?.accentColor || dt.accentColor }}
                          className="font-mono-tabular text-[10px]"
                        >
                          {dt.animations.enabled ? `${dt.animations.intensity}` : 'Static'}
                        </span>
                      </div>
                    );
                  })}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
