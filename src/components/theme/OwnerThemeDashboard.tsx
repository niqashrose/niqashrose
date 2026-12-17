import React, { useEffect, useRef, useState } from 'react';
import {
  Check,
  Crown,
  Plus,
  RotateCcw,
  Save,
  ShieldCheck,
  Sparkles,
  Trash2,
  Upload,
} from 'lucide-react';
import type {
  AnimationIntensity,
  ButtonStyleMode,
  CardStyleMode,
  CustomThemePreset,
  FontFamilyName,
  OwnerThemeCatalog,
  ThemeId,
  ThemeOverrideConfig,
  UserThemePreferences,
} from '../../types/themeEngine';
import {
  ALL_THEME_IDS,
  STUDIO_FONT_FAMILIES,
  THEME_DEFINITIONS,
  createDefaultOwnerThemeCatalog,
  enableAllThemesInCatalog,
} from '../../utils/themeManager';
import { useThemeEngine } from '../../context/ThemeProvider';

interface OwnerThemeDashboardProps {
  /** Optional current draft from Theme Studio so Owner can save it as a published Custom Preset */
  currentDraftPrefs?: UserThemePreferences;
}

export function OwnerThemeDashboard({ currentDraftPrefs }: OwnerThemeDashboardProps) {
  const {
    isAdmin,
    catalog,
    activePrefs,
    catalogSaving,
    saveOwnerCatalog,
    uploadThemeMedia,
  } = useThemeEngine();

  const [draftCatalog, setDraftCatalog] = useState<OwnerThemeCatalog>(catalog);
  const [selectedOverrideTheme, setSelectedOverrideTheme] = useState<ThemeId>('original');
  const [presetName, setPresetName] = useState('');
  const [presetDesc, setPresetDesc] = useState('');
  const [statusError, setStatusError] = useState<string | null>(null);
  const [uploadingKind, setUploadingKind] = useState<'preview' | 'video' | null>(null);

  const previewUploadRef = useRef<HTMLInputElement>(null);
  const videoUploadRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setDraftCatalog(catalog);
  }, [catalog]);

  // Strict frontend gate (backed by Firestore isAdmin() rules & Express requireAdmin middleware)
  if (!isAdmin) return null;

  const currentOverride: ThemeOverrideConfig =
    draftCatalog.themeOverrides[selectedOverrideTheme] || {};
  const baseDef = THEME_DEFINITIONS[selectedOverrideTheme];

  const updateThemeOverride = (patch: Partial<ThemeOverrideConfig>) => {
    setDraftCatalog((prev) => ({
      ...prev,
      themeOverrides: {
        ...prev.themeOverrides,
        [selectedOverrideTheme]: {
          ...(prev.themeOverrides[selectedOverrideTheme] || {}),
          ...patch,
        },
      },
    }));
  };

  const handlePublishCatalog = async (nextCatalog: OwnerThemeCatalog, message?: string) => {
    setStatusError(null);
    try {
      await saveOwnerCatalog(nextCatalog, message);
    } catch (err) {
      setStatusError(err instanceof Error ? err.message : 'Failed to publish Owner theme settings.');
    }
  };

  const handleMediaUpload = async (
    ev: React.ChangeEvent<HTMLInputElement>,
    kind: 'preview' | 'video',
  ) => {
    const file = ev.target.files?.[0];
    ev.target.value = '';
    if (!file) return;
    setStatusError(null);
    setUploadingKind(kind);
    try {
      const res = await uploadThemeMedia(file);
      if (kind === 'video') {
        updateThemeOverride({ videoUrl: res.url });
      } else {
        updateThemeOverride({ previewImage: res.url });
      }
    } catch (err) {
      setStatusError(err instanceof Error ? err.message : 'Upload failed.');
    } finally {
      setUploadingKind(null);
    }
  };

  const handleCreateCustomPreset = async () => {
    const cleanName = presetName.trim();
    if (!cleanName) {
      setStatusError('Enter a preset name before saving.');
      return;
    }
    const source = currentDraftPrefs || activePrefs;
    const newPreset: CustomThemePreset = {
      id: `preset_${Date.now()}`,
      name: cleanName.slice(0, 60),
      description:
        presetDesc.trim().slice(0, 180) ||
        `Custom ${THEME_DEFINITIONS[source.activeThemeId].name} preset`,
      baseThemeId: source.activeThemeId,
      colors: { ...source.colors },
      font: { ...source.font },
      background: { ...source.background },
      animations: { ...source.animations },
      buttonStyle: source.buttonStyle,
      cardStyle: source.cardStyle,
      createdAt: new Date().toISOString(),
    };

    const nextCatalog: OwnerThemeCatalog = {
      ...draftCatalog,
      customPresets: [newPreset, ...draftCatalog.customPresets].slice(0, 12),
    };
    setDraftCatalog(nextCatalog);
    setPresetName('');
    setPresetDesc('');
    await handlePublishCatalog(nextCatalog, `Custom preset "${newPreset.name}" published to users.`);
  };

  const handleDeletePreset = async (presetId: string) => {
    const nextCatalog: OwnerThemeCatalog = {
      ...draftCatalog,
      customPresets: draftCatalog.customPresets.filter((p) => p.id !== presetId),
    };
    setDraftCatalog(nextCatalog);
    await handlePublishCatalog(nextCatalog, 'Custom preset removed from catalog.');
  };

  const handleRestoreGlobalDefaults = async () => {
    const fresh = createDefaultOwnerThemeCatalog();
    setDraftCatalog(fresh);
    await handlePublishCatalog(fresh, 'Global Owner theme catalog restored to original defaults.');
  };

  return (
    <div className="space-y-6">
      {/* Owner Authority Header */}
      <div className="rounded-xl border border-amber-400/30 bg-amber-500/10 p-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-amber-500/20 text-amber-300">
              <ShieldCheck className="h-5 w-5" />
            </span>
            <div>
              <h3 className="text-sm font-bold text-amber-100">
                Owner Theme Management Dashboard
              </h3>
              <p className="mt-0.5 text-xs text-amber-200/80">
                Control which themes are published to users, configure new-user defaults, upload custom media, and curate presets. Your own personal theme stays strictly independent from all users.
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={catalogSaving}
              onClick={() => {
                const all = enableAllThemesInCatalog(draftCatalog);
                setDraftCatalog(all);
                void handlePublishCatalog(
                  all,
                  'All 5 themes are now enabled and published for users.',
                );
              }}
              className="inline-flex items-center gap-1.5 rounded-lg border border-cyan-400/40 bg-cyan-500/15 px-3 py-2 text-xs font-bold text-cyan-100 transition hover:bg-cyan-500/25 disabled:opacity-50"
            >
              <Sparkles className="h-3.5 w-3.5" />
              Publish All 5 Themes
            </button>
            <button
              type="button"
              disabled={catalogSaving}
              onClick={() => void handleRestoreGlobalDefaults()}
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-white/5 px-3 py-2 text-xs font-semibold text-slate-200 transition hover:bg-white/10 disabled:opacity-50"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Restore Original Catalog
            </button>
          </div>
        </div>
      </div>

      {statusError && (
        <div className="rounded-lg border border-rose-400/40 bg-rose-500/15 px-3.5 py-2.5 text-xs font-medium text-rose-200">
          {statusError}
        </div>
      )}

      {/* 1. Theme Availability & New-User Defaults */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div className="rounded-xl border border-white/10 bg-white/[0.03] p-4 space-y-3">
          <h4 className="text-xs font-bold tracking-wider text-white uppercase">
            Published Themes (User Availability)
          </h4>
          <div className="space-y-2">
            {ALL_THEME_IDS.map((id) => {
              const def = THEME_DEFINITIONS[id];
              const enabled = draftCatalog.enabledThemes[id] !== false;
              const isOriginal = id === 'original';
              return (
                <label
                  key={id}
                  className="flex cursor-pointer items-center justify-between gap-3 rounded-lg border border-white/8 bg-[#081022]/80 px-3 py-2.5"
                >
                  <div>
                    <span className="block text-xs font-bold text-white">{def.name}</span>
                    <span className="block text-[11px] text-slate-400">{def.tagline}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span
                      className={`text-[10px] font-bold uppercase ${
                        enabled ? 'text-emerald-400' : 'text-slate-500'
                      }`}
                    >
                      {isOriginal ? 'Always On' : enabled ? 'Published' : 'Hidden'}
                    </span>
                    <input
                      type="checkbox"
                      disabled={isOriginal}
                      checked={enabled}
                      onChange={(e) =>
                        setDraftCatalog((prev) => ({
                          ...prev,
                          enabledThemes: {
                            ...prev.enabledThemes,
                            [id]: e.target.checked,
                          },
                        }))
                      }
                      className="h-4 w-4 accent-cyan-400 disabled:opacity-50"
                    />
                  </div>
                </label>
              );
            })}
          </div>
        </div>

        <div className="rounded-xl border border-white/10 bg-white/[0.03] p-4 space-y-4">
          <h4 className="text-xs font-bold tracking-wider text-white uppercase">
            Global Defaults & Permissions
          </h4>

          <div>
            <label
              htmlFor="owner-default-theme"
              className="mb-1.5 block text-xs font-semibold text-slate-300"
            >
              Default Theme for New Users & Guests
            </label>
            <select
              id="owner-default-theme"
              value={draftCatalog.defaultThemeId}
              onChange={(e) =>
                setDraftCatalog((prev) => ({
                  ...prev,
                  defaultThemeId: e.target.value as ThemeId,
                }))
              }
              className="w-full rounded-lg border border-white/15 bg-[#081022] px-3 py-2 text-xs text-white outline-none focus:border-cyan-400"
            >
              {ALL_THEME_IDS.map((id) => (
                <option key={id} value={id} disabled={draftCatalog.enabledThemes[id] === false}>
                  {THEME_DEFINITIONS[id].name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="owner-global-anim"
              className="mb-1.5 block text-xs font-semibold text-slate-300"
            >
              Default Animation Intensity
            </label>
            <select
              id="owner-global-anim"
              value={draftCatalog.globalAnimationIntensity}
              onChange={(e) =>
                setDraftCatalog((prev) => ({
                  ...prev,
                  globalAnimationIntensity: e.target.value as AnimationIntensity,
                }))
              }
              className="w-full rounded-lg border border-white/15 bg-[#081022] px-3 py-2 text-xs text-white outline-none focus:border-cyan-400"
            >
              <option value="subtle">Subtle</option>
              <option value="balanced">Balanced</option>
              <option value="cinematic">Cinematic</option>
            </select>
          </div>

          <label className="flex cursor-pointer items-center justify-between gap-3 rounded-lg border border-white/8 bg-[#081022]/80 px-3 py-2.5">
            <div>
              <span className="block text-xs font-bold text-white">
                Allow Signed-In Users to Upload Custom Backgrounds
              </span>
              <span className="block text-[11px] text-slate-400">
                Enforced on the backend upload API as well as the UI.
              </span>
            </div>
            <input
              type="checkbox"
              checked={draftCatalog.allowUserBackgroundUploads}
              onChange={(e) =>
                setDraftCatalog((prev) => ({
                  ...prev,
                  allowUserBackgroundUploads: e.target.checked,
                }))
              }
              className="h-4 w-4 accent-cyan-400"
            />
          </label>
        </div>
      </div>

      {/* 2. Per-Theme Default Overrides (Colors, Fonts, Buttons, Cards, Previews & Videos) */}
      <div className="rounded-xl border border-white/10 bg-white/[0.03] p-4 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h4 className="text-xs font-bold tracking-wider text-white uppercase">
              Customize Theme Defaults & Media Assets
            </h4>
            <p className="text-[11px] text-slate-400">
              Override default palette, fonts, preview cover, or background video for any of the 5 core themes.
            </p>
          </div>
          <select
            aria-label="Select theme to customize"
            value={selectedOverrideTheme}
            onChange={(e) => setSelectedOverrideTheme(e.target.value as ThemeId)}
            className="rounded-lg border border-cyan-400/40 bg-[#081022] px-3 py-1.5 text-xs font-semibold text-white outline-none"
          >
            {ALL_THEME_IDS.map((id) => (
              <option key={id} value={id}>
                {THEME_DEFINITIONS[id].name}
              </option>
            ))}
          </select>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
          {(
            [
              ['primary', 'Primary'],
              ['secondary', 'Secondary'],
              ['accent', 'Accent'],
              ['background', 'Background'],
              ['cardBackground', 'Card Bg'],
            ] as const
          ).map(([field, label]) => (
            <div key={field} className="rounded-lg border border-white/10 bg-[#081022] p-2">
              <span className="block text-[10px] font-semibold text-slate-400">{label}</span>
              <div className="mt-1 flex items-center gap-1.5">
                <input
                  type="color"
                  aria-label={`${selectedOverrideTheme} ${label} color`}
                  value={currentOverride[field] || baseDef.tokens[field]}
                  onChange={(e) => updateThemeOverride({ [field]: e.target.value.toUpperCase() })}
                  className="h-6 w-8 cursor-pointer rounded border border-white/20 bg-transparent"
                />
                <span className="font-mono text-[10px] text-slate-300">
                  {currentOverride[field] || baseDef.tokens[field]}
                </span>
              </div>
            </div>
          ))}
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <label className="mb-1 block text-[11px] font-semibold text-slate-300">
              Heading Font
            </label>
            <select
              value={currentOverride.headingFont || baseDef.defaultHeadingFont}
              onChange={(e) =>
                updateThemeOverride({ headingFont: e.target.value as FontFamilyName })
              }
              className="w-full rounded-lg border border-white/15 bg-[#081022] px-2.5 py-1.5 text-xs text-white"
            >
              {STUDIO_FONT_FAMILIES.map((f) => (
                <option key={f} value={f}>
                  {f}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-[11px] font-semibold text-slate-300">Body Font</label>
            <select
              value={currentOverride.bodyFont || baseDef.defaultBodyFont}
              onChange={(e) => updateThemeOverride({ bodyFont: e.target.value as FontFamilyName })}
              className="w-full rounded-lg border border-white/15 bg-[#081022] px-2.5 py-1.5 text-xs text-white"
            >
              {STUDIO_FONT_FAMILIES.map((f) => (
                <option key={f} value={f}>
                  {f}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-[11px] font-semibold text-slate-300">
              Button Style
            </label>
            <select
              value={currentOverride.buttonStyle || 'theme-default'}
              onChange={(e) =>
                updateThemeOverride({ buttonStyle: e.target.value as ButtonStyleMode })
              }
              className="w-full rounded-lg border border-white/15 bg-[#081022] px-2.5 py-1.5 text-xs text-white"
            >
              <option value="theme-default">Default</option>
              <option value="glow">Glow</option>
              <option value="glass">Glass</option>
              <option value="solid">Solid</option>
              <option value="luxury">Luxury Gold</option>
            </select>
          </div>

          <div>
            <label className="mb-1 block text-[11px] font-semibold text-slate-300">Card Style</label>
            <select
              value={currentOverride.cardStyle || 'theme-default'}
              onChange={(e) => updateThemeOverride({ cardStyle: e.target.value as CardStyleMode })}
              className="w-full rounded-lg border border-white/15 bg-[#081022] px-2.5 py-1.5 text-xs text-white"
            >
              <option value="theme-default">Default</option>
              <option value="frosted">Frosted</option>
              <option value="elevated">Elevated</option>
              <option value="bordered">Bordered</option>
              <option value="luxury">Luxury</option>
            </select>
          </div>
        </div>

        {/* Preview Image & Background Video Uploaders */}
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          <div className="space-y-1.5">
            <label className="block text-[11px] font-semibold text-slate-300">
              Theme Preview Image URL
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                value={currentOverride.previewImage ?? baseDef.previewImage}
                onChange={(e) => updateThemeOverride({ previewImage: e.target.value })}
                className="flex-1 rounded-lg border border-white/15 bg-[#081022] px-2.5 py-1.5 text-xs text-white"
              />
              <input
                ref={previewUploadRef}
                type="file"
                accept="image/png,image/jpeg,image/webp"
                onChange={(e) => void handleMediaUpload(e, 'preview')}
                className="hidden"
              />
              <button
                type="button"
                disabled={uploadingKind !== null}
                onClick={() => previewUploadRef.current?.click()}
                className="inline-flex items-center gap-1 rounded-lg border border-white/15 bg-white/8 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-white/15 disabled:opacity-50"
              >
                <Upload className="h-3.5 w-3.5" />
                {uploadingKind === 'preview' ? '...' : 'Upload'}
              </button>
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="block text-[11px] font-semibold text-slate-300">
              Theme Background Video URL
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                value={currentOverride.videoUrl ?? baseDef.defaultVideoUrl}
                onChange={(e) => updateThemeOverride({ videoUrl: e.target.value })}
                className="flex-1 rounded-lg border border-white/15 bg-[#081022] px-2.5 py-1.5 text-xs text-white"
              />
              <input
                ref={videoUploadRef}
                type="file"
                accept="video/mp4,video/webm"
                onChange={(e) => void handleMediaUpload(e, 'video')}
                className="hidden"
              />
              <button
                type="button"
                disabled={uploadingKind !== null}
                onClick={() => videoUploadRef.current?.click()}
                className="inline-flex items-center gap-1 rounded-lg border border-white/15 bg-white/8 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-white/15 disabled:opacity-50"
              >
                <Upload className="h-3.5 w-3.5" />
                {uploadingKind === 'video' ? '...' : 'Upload'}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* 3. Custom Theme Presets Publisher */}
      <div className="rounded-xl border border-white/10 bg-white/[0.03] p-4 space-y-4">
        <div className="flex items-center gap-2">
          <Crown className="h-4 w-4 text-amber-300" />
          <h4 className="text-xs font-bold tracking-wider text-white uppercase">
            Create & Publish Custom Theme Presets
          </h4>
        </div>
        <p className="text-[11px] text-slate-400">
          Capture your current Theme Studio palette, font pairing, background, and animations as a reusable preset published to every user&apos;s Theme Studio.
        </p>

        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
          <input
            type="text"
            value={presetName}
            onChange={(e) => setPresetName(e.target.value)}
            placeholder="Preset name (e.g., Sovereign VIP Gold)"
            className="rounded-lg border border-white/15 bg-[#081022] px-3 py-2 text-xs text-white placeholder-slate-500 outline-none focus:border-cyan-400"
          />
          <input
            type="text"
            value={presetDesc}
            onChange={(e) => setPresetDesc(e.target.value)}
            placeholder="Short description..."
            className="rounded-lg border border-white/15 bg-[#081022] px-3 py-2 text-xs text-white placeholder-slate-500 outline-none focus:border-cyan-400"
          />
          <button
            type="button"
            disabled={catalogSaving}
            onClick={() => void handleCreateCustomPreset()}
            className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-gradient-to-r from-amber-500 to-yellow-400 px-3 py-2 text-xs font-bold text-slate-950 transition hover:brightness-105 disabled:opacity-50"
          >
            <Plus className="h-3.5 w-3.5" />
            Save Current Style as Preset
          </button>
        </div>

        {draftCatalog.customPresets.length > 0 && (
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            {draftCatalog.customPresets.map((preset) => (
              <div
                key={preset.id}
                className="flex items-center justify-between gap-3 rounded-lg border border-white/10 bg-[#081022]/90 px-3 py-2.5"
              >
                <div className="min-w-0">
                  <p className="truncate text-xs font-bold text-white">{preset.name}</p>
                  <p className="truncate text-[11px] text-slate-400">{preset.description}</p>
                </div>
                <button
                  type="button"
                  disabled={catalogSaving}
                  onClick={() => void handleDeletePreset(preset.id)}
                  aria-label={`Delete preset ${preset.name}`}
                  className="rounded-lg border border-rose-500/30 bg-rose-500/10 p-1.5 text-rose-300 transition hover:bg-rose-500/20"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Save Global Catalog Footer */}
      <div className="flex flex-wrap items-center justify-end gap-3 border-t border-white/10 pt-4">
        <button
          type="button"
          disabled={catalogSaving}
          onClick={() => void handlePublishCatalog(draftCatalog)}
          className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-cyan-500 px-5 py-2.5 text-xs font-bold text-white shadow-lg transition hover:brightness-110 disabled:opacity-50"
        >
          {catalogSaving ? <Check className="h-4 w-4 animate-pulse" /> : <Save className="h-4 w-4" />}
          {catalogSaving ? 'Publishing Global Settings...' : 'Save & Publish Owner Theme Settings'}
        </button>
      </div>
    </div>
  );
}
