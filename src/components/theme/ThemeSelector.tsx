import React from 'react';
import {
  Check,
  Crown,
  Eye,
  Film,
  Layers,
  RotateCcw,
  Sparkles,
  Wand2,
} from 'lucide-react';
import type { CustomThemePreset, ThemeDefinition, ThemeId, UserThemePreferences } from '../../types/themeEngine';
import {
  applyCustomPresetToUser,
  switchSingleThemePreserveUserIdentity,
} from '../../utils/themeManager';

interface ThemeSelectorProps {
  availableThemes: ThemeDefinition[];
  draftPrefs: UserThemePreferences;
  savedThemeId: ThemeId;
  customPresets: CustomThemePreset[];
  isAdmin: boolean;
  saving: boolean;
  onUpdateDraft: (next: UserThemePreferences) => void;
  onPreviewTheme: (next: UserThemePreferences) => void;
  onApplyTheme: (themeId: ThemeId) => Promise<void>;
  onApplyPreset: (preset: CustomThemePreset) => Promise<void>;
  onApplyAllThemes: () => Promise<void>;
  onRestoreOriginal: () => Promise<void>;
  onResetCurrent: () => Promise<void>;
}

function getThemeIcon(id: ThemeId) {
  switch (id) {
    case 'video':
      return <Film className="h-4 w-4 text-cyan-300" />;
    case 'animated':
      return <Wand2 className="h-4 w-4 text-violet-300" />;
    case 'glass':
      return <Layers className="h-4 w-4 text-sky-300" />;
    case 'royal-gold':
      return <Crown className="h-4 w-4 text-amber-300" />;
    default:
      return <Sparkles className="h-4 w-4 text-blue-300" />;
  }
}

export function ThemeSelector({
  availableThemes,
  draftPrefs,
  savedThemeId,
  customPresets,
  isAdmin,
  saving,
  onUpdateDraft,
  onPreviewTheme,
  onApplyTheme,
  onApplyPreset,
  onApplyAllThemes,
  onRestoreOriginal,
  onResetCurrent,
}: ThemeSelectorProps) {
  return (
    <div className="space-y-6">
      {/* Core Action Bar: Apply All Themes + Bulk Theme Combination + Restore Original + Reset */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/10 bg-white/[0.03] p-3.5">
        <div>
          <h3 className="text-sm font-bold text-white">Theme Library & Multi-Theme Combination</h3>
          <p className="text-xs text-slate-400">
            Combine 1 to 5 themes simultaneously or select individual themes below.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={saving}
            onClick={() => {
              const currentActiveIds = (draftPrefs as any).activeThemeIds || [draftPrefs.activeThemeId];
              const allIds = availableThemes.map((t) => t.id);
              const nextIds = currentActiveIds.length === allIds.length ? [allIds[0]] : allIds;
              onUpdateDraft({
                ...draftPrefs,
                activeThemeIds: nextIds,
                activeThemeId: nextIds[0],
              } as any);
              onPreviewTheme({
                ...draftPrefs,
                activeThemeIds: nextIds,
                activeThemeId: nextIds[0],
              } as any);
            }}
            className="inline-flex items-center gap-1.5 rounded-lg border border-amber-400/40 bg-amber-500/15 px-3 py-2 text-xs font-semibold text-amber-200 transition hover:bg-amber-500/25 disabled:opacity-50"
          >
            <Sparkles className="h-3.5 w-3.5" />
            {((draftPrefs as any).activeThemeIds || []).length > 1
              ? `Active Themes Combination (${((draftPrefs as any).activeThemeIds || []).length}/5)`
              : 'Combine 1 to 5 Themes'}
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={() => void onApplyAllThemes()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-cyan-400/35 bg-cyan-500/12 px-3 py-2 text-xs font-semibold text-cyan-200 transition hover:bg-cyan-500/20 disabled:opacity-50"
          >
            <Sparkles className="h-3.5 w-3.5" />
            {isAdmin ? 'Apply All Themes (Publish 5)' : 'Apply All Themes'}
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={() => void onResetCurrent()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-white/12 bg-white/5 px-3 py-2 text-xs font-semibold text-slate-200 transition hover:bg-white/10 disabled:opacity-50"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={() => void onRestoreOriginal()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-blue-400/35 bg-blue-600/20 px-3 py-2 text-xs font-semibold text-blue-100 transition hover:bg-blue-600/30 disabled:opacity-50"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Original
          </button>
        </div>
      </div>

      {/* 5 Premium Theme Cards */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
        {availableThemes.map((theme) => {
          const isSelected = draftPrefs.activeThemeId === theme.id;
          const isSavedActive = savedThemeId === theme.id;
          const isGold = theme.id === 'royal-gold';

          return (
            <article
              key={theme.id}
              data-theme-card={theme.id}
              className={`group relative flex flex-col overflow-hidden rounded-2xl border transition-all duration-300 ${
                isSelected
                  ? isGold
                    ? 'border-amber-400/70 bg-amber-950/20 shadow-[0_0_28px_rgba(212,175,55,0.22)]'
                    : 'border-cyan-400/70 bg-cyan-950/20 shadow-[0_0_28px_rgba(6,182,212,0.2)]'
                  : 'border-white/10 bg-[#0b1326]/80 hover:border-white/25'
              }`}
            >
              {/* Visual Preview Banner */}
              <div className="relative h-32 w-full overflow-hidden">
                <img
                  src={theme.previewImage}
                  alt={`${theme.name} preview`}
                  loading="lazy"
                  className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                />
                <div
                  className="absolute inset-0"
                  style={{
                    background:
                      theme.id === 'royal-gold'
                        ? 'linear-gradient(180deg, rgba(7,6,4,0.25) 0%, rgba(12,9,5,0.88) 100%)'
                        : theme.id === 'animated'
                          ? 'linear-gradient(135deg, rgba(124,58,237,0.45) 0%, rgba(6,182,212,0.28) 50%, rgba(5,4,20,0.88) 100%)'
                          : theme.id === 'glass'
                            ? 'linear-gradient(135deg, rgba(56,189,248,0.28) 0%, rgba(15,33,64,0.82) 100%)'
                            : 'linear-gradient(180deg, rgba(3,7,18,0.22) 0%, rgba(7,15,34,0.88) 100%)',
                  }}
                />

                {/* Swatch Strip & Status */}
                <div className="absolute inset-x-3 top-3 flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 rounded-md border border-white/15 bg-black/55 px-2 py-1 text-[10px] font-bold tracking-wider text-white uppercase backdrop-blur-md">
                    {getThemeIcon(theme.id)}
                    {theme.badge}
                  </span>
                  <div className="flex items-center gap-1.5">
                    <label
                      onClick={(e) => e.stopPropagation()}
                      className="inline-flex cursor-pointer items-center gap-1 rounded-md border border-white/20 bg-black/65 px-2 py-1 text-[10px] font-bold text-slate-200 backdrop-blur-md"
                      title="Combine this theme concurrently"
                    >
                      <input
                        type="checkbox"
                        checked={((draftPrefs as any).activeThemeIds || [draftPrefs.activeThemeId]).includes(theme.id)}
                        onChange={(e) => {
                          const currentIds = (draftPrefs as any).activeThemeIds || [draftPrefs.activeThemeId];
                          const nextIds = e.target.checked
                            ? Array.from(new Set([...currentIds, theme.id]))
                            : currentIds.filter((id: string) => id !== theme.id);
                          const safeIds = nextIds.length > 0 ? nextIds : [theme.id];
                          const next = {
                            ...draftPrefs,
                            activeThemeIds: safeIds,
                            activeThemeId: safeIds[0],
                          };
                          onUpdateDraft(next as any);
                          onPreviewTheme(next as any);
                        }}
                        className="accent-cyan-400 h-3 w-3"
                      />
                      Combine
                    </label>
                    {isSavedActive && (
                      <span className="inline-flex items-center gap-1 rounded-md bg-emerald-500/90 px-2 py-0.5 text-[10px] font-bold text-slate-950 shadow">
                        <Check className="h-3 w-3" />
                        Active
                      </span>
                    )}
                  </div>
                </div>

                {/* Palette dots */}
                <div className="absolute right-3 bottom-3 flex items-center gap-1.5">
                  {[
                    theme.tokens.background,
                    theme.tokens.primary,
                    theme.tokens.accent,
                    theme.tokens.secondary,
                  ].map((hex, i) => (
                    <span
                      key={`${theme.id}-dot-${i}`}
                      className="h-3.5 w-3.5 rounded-full border border-white/30 shadow-sm"
                      style={{ backgroundColor: hex }}
                    />
                  ))}
                </div>

                <div className="absolute bottom-3 left-3 pr-20">
                  <h4 className="text-sm font-bold text-white drop-shadow">{theme.name}</h4>
                  <p className="text-[11px] font-medium text-slate-200/90">{theme.tagline}</p>
                </div>
              </div>

              {/* Body */}
              <div className="flex flex-1 flex-col justify-between gap-3 p-4">
                <div className="space-y-2.5">
                  <p className="text-xs leading-relaxed text-slate-300">{theme.description}</p>
                  <ul className="space-y-1 text-[11px] text-slate-400">
                    {theme.highlights.map((item) => (
                      <li key={item} className="flex items-start gap-1.5">
                        <span
                          className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full"
                          style={{ backgroundColor: theme.tokens.accent }}
                        />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="flex items-center gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      const next = switchSingleThemePreserveUserIdentity(draftPrefs, theme.id);
                      onUpdateDraft(next);
                      onPreviewTheme(next);
                    }}
                    className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-white/15 bg-white/5 px-3 py-2 text-xs font-semibold text-slate-100 transition hover:bg-white/12"
                  >
                    <Eye className="h-3.5 w-3.5" />
                    Preview
                  </button>
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => {
                      const next = switchSingleThemePreserveUserIdentity(draftPrefs, theme.id);
                      onUpdateDraft(next);
                      void onApplyTheme(theme.id);
                    }}
                    className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-xs font-bold transition hover:brightness-110 disabled:opacity-50"
                    style={{
                      background: `linear-gradient(135deg, ${theme.tokens.gradientFrom}, ${theme.tokens.gradientTo})`,
                      color: theme.tokens.buttonText,
                    }}
                  >
                    <Check className="h-3.5 w-3.5" />
                    {isSavedActive ? 'Applied' : 'Apply Theme'}
                  </button>
                </div>
              </div>
            </article>
          );
        })}
      </div>

      {/* Owner-Published Custom Theme Presets */}
      {customPresets.length > 0 && (
        <div className="space-y-3 pt-2">
          <div>
            <h3 className="text-sm font-bold text-white">Curated Owner Theme Presets</h3>
            <p className="text-xs text-slate-400">
              Signature custom presets crafted and published by the Trade With Rose Owner.
            </p>
          </div>
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {customPresets.map((preset) => (
              <div
                key={preset.id}
                className="flex flex-col justify-between gap-3 rounded-xl border border-white/10 bg-white/[0.03] p-4"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h4 className="text-sm font-bold text-white">{preset.name}</h4>
                    <p className="mt-0.5 text-xs text-slate-400">
                      {preset.description || `Based on ${preset.baseThemeId} theme`}
                    </p>
                  </div>
                  <div className="flex items-center gap-1">
                    <span
                      className="h-3.5 w-3.5 rounded-full border border-white/25"
                      style={{ backgroundColor: preset.colors.primary }}
                    />
                    <span
                      className="h-3.5 w-3.5 rounded-full border border-white/25"
                      style={{ backgroundColor: preset.colors.accent }}
                    />
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      const next = applyCustomPresetToUser(draftPrefs.userId, preset);
                      onUpdateDraft(next);
                      onPreviewTheme(next);
                    }}
                    className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-white/12 bg-white/5 px-3 py-1.5 text-xs font-semibold text-slate-200 transition hover:bg-white/10"
                  >
                    <Eye className="h-3.5 w-3.5" />
                    Preview
                  </button>
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => {
                      const next = applyCustomPresetToUser(draftPrefs.userId, preset);
                      onUpdateDraft(next);
                      void onApplyPreset(preset);
                    }}
                    className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-gradient-to-r from-blue-600 to-cyan-500 px-3 py-1.5 text-xs font-bold text-white transition hover:brightness-110 disabled:opacity-50"
                  >
                    <Check className="h-3.5 w-3.5" />
                    Apply Preset
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
