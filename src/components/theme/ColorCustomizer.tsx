import React from 'react';
import { Palette, RotateCcw, Sparkles } from 'lucide-react';
import type {
  AnimationIntensity,
  AnimationPreferences,
  ButtonStyleMode,
  CardStyleMode,
  ColorPreferences,
  ThemeId,
} from '../../types/themeEngine';
import {
  PREDEFINED_COLOR_COMBOS,
  buildThemeDefaultsForId,
} from '../../utils/themeManager';

interface ColorCustomizerProps {
  colors: ColorPreferences;
  animations: AnimationPreferences;
  buttonStyle: ButtonStyleMode;
  cardStyle: CardStyleMode;
  activeThemeId: ThemeId;
  onChangeColors: (next: ColorPreferences) => void;
  onChangeAnimations: (next: AnimationPreferences) => void;
  onChangeButtonStyle: (next: ButtonStyleMode) => void;
  onChangeCardStyle: (next: CardStyleMode) => void;
}

const COLOR_FIELDS: { key: keyof Omit<ColorPreferences, 'useCustomColors'>; label: string }[] = [
  { key: 'primary', label: 'Primary Color' },
  { key: 'secondary', label: 'Secondary Color' },
  { key: 'accent', label: 'Accent Color' },
  { key: 'background', label: 'Background Color' },
  { key: 'cardBackground', label: 'Card Background' },
  { key: 'text', label: 'Text Color' },
  { key: 'heading', label: 'Heading Color' },
  { key: 'button', label: 'Button Color' },
  { key: 'border', label: 'Border Color' },
  { key: 'hover', label: 'Hover Color' },
  { key: 'gradientFrom', label: 'Gradient Start' },
  { key: 'gradientTo', label: 'Gradient End' },
];

export function ColorCustomizer({
  colors,
  animations,
  buttonStyle,
  cardStyle,
  activeThemeId,
  onChangeColors,
  onChangeAnimations,
  onChangeButtonStyle,
  onChangeCardStyle,
}: ColorCustomizerProps) {
  const handleReset = () => {
    const def = buildThemeDefaultsForId(activeThemeId);
    onChangeColors({ ...def.colors });
    onChangeAnimations({ ...def.animations });
    onChangeButtonStyle(def.buttonStyle);
    onChangeCardStyle(def.cardStyle);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="flex items-center gap-2 text-sm font-bold text-white">
            <Palette className="h-4 w-4 text-cyan-300" />
            Advanced Color & Motion Studio
          </h3>
          <p className="text-xs text-slate-400">
            Fine-tune every palette token, gradient, surface style, and animation behavior independently for your account.
          </p>
        </div>
        <button
          type="button"
          onClick={handleReset}
          className="inline-flex items-center gap-1.5 rounded-lg border border-white/12 bg-white/5 px-3 py-1.5 text-xs font-semibold text-slate-200 transition hover:bg-white/10"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          Reset Colors & FX
        </button>
      </div>

      {/* Curated Predefined Color Combinations */}
      <div className="space-y-2.5">
        <p className="text-xs font-semibold tracking-wide text-slate-300 uppercase">
          Curated Color Palettes (1-Click Apply)
        </p>
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
          {PREDEFINED_COLOR_COMBOS.map((combo) => (
            <button
              key={combo.id}
              type="button"
              onClick={() =>
                onChangeColors({
                  useCustomColors: true,
                  ...combo.colors,
                })
              }
              className="flex flex-col gap-2 rounded-xl border border-white/10 bg-white/[0.03] p-3 text-left transition hover:border-cyan-400/50 hover:bg-white/[0.06]"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-white">{combo.name}</span>
                <div className="flex items-center gap-1">
                  {[
                    combo.colors.background,
                    combo.colors.primary,
                    combo.colors.accent,
                    combo.colors.secondary,
                  ].map((hex, i) => (
                    <span
                      key={`${combo.id}-${i}`}
                      className="h-3.5 w-3.5 rounded-full border border-white/25"
                      style={{ backgroundColor: hex }}
                    />
                  ))}
                </div>
              </div>
              <p className="text-[11px] text-slate-400">{combo.description}</p>
            </button>
          ))}
        </div>
      </div>

      {/* Enable Custom Colors Toggle + 12 Pickers */}
      <div className="rounded-xl border border-white/10 bg-white/[0.03] p-4 space-y-4">
        <label className="flex cursor-pointer items-center justify-between gap-3">
          <div>
            <span className="block text-xs font-bold text-white">
              Enable Custom Color Overrides
            </span>
            <span className="block text-[11px] text-slate-400">
              Override the active theme&apos;s default palette with your personal colors below.
            </span>
          </div>
          <input
            type="checkbox"
            checked={colors.useCustomColors}
            onChange={(e) => onChangeColors({ ...colors, useCustomColors: e.target.checked })}
            className="h-4 w-4 accent-cyan-400"
          />
        </label>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {COLOR_FIELDS.map(({ key, label }) => (
            <div
              key={key}
              className="flex flex-col gap-1.5 rounded-lg border border-white/10 bg-[#081022]/90 p-2.5"
            >
              <label htmlFor={`twr-color-${key}`} className="text-[11px] font-semibold text-slate-300">
                {label}
              </label>
              <div className="flex items-center gap-2">
                <input
                  id={`twr-color-${key}`}
                  type="color"
                  value={colors[key]}
                  onChange={(e) =>
                    onChangeColors({
                      ...colors,
                      useCustomColors: true,
                      [key]: e.target.value.toUpperCase(),
                    })
                  }
                  className="h-7 w-9 cursor-pointer rounded border border-white/20 bg-transparent p-0.5"
                />
                <input
                  type="text"
                  value={colors[key]}
                  aria-label={`${label} hex value`}
                  onChange={(e) => {
                    const val = e.target.value;
                    if (/^#[0-9a-fA-F]{0,6}$/.test(val)) {
                      onChangeColors({
                        ...colors,
                        useCustomColors: true,
                        [key]: val.toUpperCase(),
                      });
                    }
                  }}
                  className="w-full rounded border border-white/10 bg-black/30 px-2 py-1 font-mono text-[11px] text-slate-200 outline-none focus:border-cyan-400"
                />
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Button, Card & Animation Controls */}
      <div className="grid grid-cols-1 gap-4 rounded-xl border border-white/10 bg-white/[0.03] p-4 md:grid-cols-2">
        <div className="space-y-3">
          <p className="flex items-center gap-1.5 text-xs font-bold text-white">
            <Sparkles className="h-3.5 w-3.5 text-cyan-300" />
            Buttons & Cards Style
          </p>
          <div>
            <label htmlFor="twr-btn-style" className="mb-1 block text-xs font-medium text-slate-300">
              Button Style
            </label>
            <select
              id="twr-btn-style"
              value={buttonStyle}
              onChange={(e) => onChangeButtonStyle(e.target.value as ButtonStyleMode)}
              className="w-full rounded-lg border border-white/15 bg-[#081022] px-3 py-2 text-xs text-white outline-none focus:border-cyan-400"
            >
              <option value="theme-default">Theme Default</option>
              <option value="glow">Cyber Glow</option>
              <option value="glass">Frosted Glass</option>
              <option value="solid">Crisp Solid</option>
              <option value="luxury">Royal Gold Luxury</option>
            </select>
          </div>
          <div>
            <label htmlFor="twr-card-style" className="mb-1 block text-xs font-medium text-slate-300">
              Card Surface Style
            </label>
            <select
              id="twr-card-style"
              value={cardStyle}
              onChange={(e) => onChangeCardStyle(e.target.value as CardStyleMode)}
              className="w-full rounded-lg border border-white/15 bg-[#081022] px-3 py-2 text-xs text-white outline-none focus:border-cyan-400"
            >
              <option value="theme-default">Theme Default</option>
              <option value="frosted">Frosted Glassmorphism</option>
              <option value="elevated">Deep Elevated</option>
              <option value="bordered">Neon Bordered</option>
              <option value="luxury">Royal Obsidian & Gold</option>
            </select>
          </div>
        </div>

        <div className="space-y-3">
          <p className="text-xs font-bold text-white">Motion & Visual Effects</p>
          <div>
            <label htmlFor="twr-anim-intensity" className="mb-1 block text-xs font-medium text-slate-300">
              Animation Intensity
            </label>
            <select
              id="twr-anim-intensity"
              value={animations.intensity}
              onChange={(e) =>
                onChangeAnimations({
                  ...animations,
                  intensity: e.target.value as AnimationIntensity,
                })
              }
              className="w-full rounded-lg border border-white/15 bg-[#081022] px-3 py-2 text-xs text-white outline-none focus:border-cyan-400"
            >
              <option value="subtle">Subtle (Low Power)</option>
              <option value="balanced">Balanced (Recommended)</option>
              <option value="cinematic">Cinematic (High Energy)</option>
            </select>
          </div>

          <div className="space-y-2 pt-1">
            <p className="text-[11px] font-bold text-cyan-300 uppercase tracking-wide">
              Multi-FX Combination (Select 1 to 5 Concurrent FX)
            </p>
            <div className="grid grid-cols-2 gap-2 text-xs text-slate-300">
              {[
                { id: 'particles', label: 'Floating Particles' },
                { id: 'glow', label: 'Glow Borders' },
                { id: 'scanlines', label: 'Cyber Scanlines' },
                { id: 'aurora', label: 'Aurora Mesh Orbs' },
                { id: 'stardust', label: 'Gold Stardust' },
              ].map((fx) => {
                const activeFxList = (animations as any).activeFx || ['particles', 'glow'];
                const checked = activeFxList.includes(fx.id);
                return (
                  <label key={fx.id} className="flex cursor-pointer items-center gap-2">
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={(e) => {
                        const nextList = e.target.checked
                          ? Array.from(new Set([...activeFxList, fx.id]))
                          : activeFxList.filter((id: string) => id !== fx.id);
                        onChangeAnimations({
                          ...animations,
                          activeFx: nextList,
                          floatingParticles: nextList.includes('particles'),
                          glowBorders: nextList.includes('glow'),
                        } as any);
                      }}
                      className="accent-cyan-400"
                    />
                    {fx.label}
                  </label>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
