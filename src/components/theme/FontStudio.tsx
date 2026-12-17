import React from 'react';
import { RotateCcw, Type } from 'lucide-react';
import type { FontFamilyName, FontPreferences, ThemeId } from '../../types/themeEngine';
import {
  FONT_METADATA,
  STUDIO_FONT_FAMILIES,
  buildThemeDefaultsForId,
} from '../../utils/themeManager';

interface FontStudioProps {
  font: FontPreferences;
  activeThemeId: ThemeId;
  onChange: (nextFont: FontPreferences) => void;
}

const WEIGHT_OPTIONS = [
  { value: 400, label: 'Regular (400)' },
  { value: 500, label: 'Medium (500)' },
  { value: 600, label: 'SemiBold (600)' },
  { value: 700, label: 'Bold (700)' },
];

export function FontStudio({ font, activeThemeId, onChange }: FontStudioProps) {
  const applyMainFontToAll = (family: FontFamilyName) => {
    onChange({
      ...font,
      mainFont: family,
      headingFont: family,
      bodyFont: family,
    });
  };

  const resetFonts = () => {
    const def = buildThemeDefaultsForId(activeThemeId);
    onChange({ ...def.font });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="flex items-center gap-2 text-sm font-bold text-white">
            <Type className="h-4 w-4 text-cyan-300" />
            Advanced Font Studio
          </h3>
          <p className="text-xs text-slate-400">
            Customize main, heading, and body typography across the entire platform. Saved exclusively for your profile.
          </p>
        </div>
        <button
          type="button"
          onClick={resetFonts}
          className="inline-flex items-center gap-1.5 rounded-lg border border-white/12 bg-white/5 px-3 py-1.5 text-xs font-semibold text-slate-200 transition hover:bg-white/10"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          Reset Typography
        </button>
      </div>

      {/* Quick Main Font Gallery (all 7 required fonts) */}
      <div className="space-y-2.5">
        <label className="block text-xs font-semibold tracking-wide text-slate-300 uppercase">
          Main Font Family (Quick Apply)
        </label>
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
          {STUDIO_FONT_FAMILIES.map((family) => {
            const meta = FONT_METADATA[family];
            const selected = font.mainFont === family;
            return (
              <button
                key={family}
                type="button"
                onClick={() => applyMainFontToAll(family)}
                className={`flex flex-col items-start rounded-xl border p-3.5 text-left transition ${
                  selected
                    ? 'border-cyan-400/70 bg-cyan-500/12 shadow-[0_0_20px_rgba(6,182,212,0.16)]'
                    : 'border-white/10 bg-white/[0.03] hover:border-white/25 hover:bg-white/[0.06]'
                }`}
              >
                <div className="flex w-full items-center justify-between gap-2">
                  <span
                    className="text-base font-bold text-white"
                    style={{
                      fontFamily:
                        family === 'Playfair Display'
                          ? '"Playfair Display", Georgia, serif'
                          : `"${family}", sans-serif`,
                    }}
                  >
                    {meta.label}
                  </span>
                  <span className="rounded bg-white/8 px-1.5 py-0.5 text-[10px] font-semibold text-slate-300">
                    {meta.category}
                  </span>
                </div>
                <p
                  className="mt-1.5 text-xs text-slate-400"
                  style={{
                    fontFamily:
                      family === 'Playfair Display'
                        ? '"Playfair Display", Georgia, serif'
                        : `"${family}", sans-serif`,
                  }}
                >
                  {meta.sample}
                </p>
              </button>
            );
          })}
        </div>
      </div>

      {/* Granular Heading vs Body Font Pairing */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <div>
          <label
            htmlFor="twr-main-font"
            className="mb-1.5 block text-xs font-semibold text-slate-300"
          >
            Main Interface Font
          </label>
          <select
            id="twr-main-font"
            value={font.mainFont}
            onChange={(e) =>
              onChange({ ...font, mainFont: e.target.value as FontFamilyName })
            }
            className="w-full rounded-lg border border-white/15 bg-[#081022] px-3 py-2 text-xs font-medium text-white outline-none focus:border-cyan-400"
          >
            {STUDIO_FONT_FAMILIES.map((f) => (
              <option key={f} value={f}>
                {f}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label
            htmlFor="twr-heading-font"
            className="mb-1.5 block text-xs font-semibold text-slate-300"
          >
            Heading Display Font
          </label>
          <select
            id="twr-heading-font"
            value={font.headingFont}
            onChange={(e) =>
              onChange({ ...font, headingFont: e.target.value as FontFamilyName })
            }
            className="w-full rounded-lg border border-white/15 bg-[#081022] px-3 py-2 text-xs font-medium text-white outline-none focus:border-cyan-400"
          >
            {STUDIO_FONT_FAMILIES.map((f) => (
              <option key={f} value={f}>
                {f}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label
            htmlFor="twr-body-font"
            className="mb-1.5 block text-xs font-semibold text-slate-300"
          >
            Body & Paragraph Font
          </label>
          <select
            id="twr-body-font"
            value={font.bodyFont}
            onChange={(e) =>
              onChange({ ...font, bodyFont: e.target.value as FontFamilyName })
            }
            className="w-full rounded-lg border border-white/15 bg-[#081022] px-3 py-2 text-xs font-medium text-white outline-none focus:border-cyan-400"
          >
            {STUDIO_FONT_FAMILIES.map((f) => (
              <option key={f} value={f}>
                {f}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Typography Sliders */}
      <div className="grid grid-cols-1 gap-4 rounded-xl border border-white/10 bg-white/[0.03] p-4 sm:grid-cols-2">
        <div>
          <div className="mb-1.5 flex items-center justify-between text-xs">
            <label htmlFor="twr-font-size" className="font-semibold text-slate-300">
              Font Size Scale
            </label>
            <span className="font-mono text-cyan-300">{font.fontSizeScale}%</span>
          </div>
          <input
            id="twr-font-size"
            type="range"
            min={85}
            max={120}
            step={1}
            value={font.fontSizeScale}
            onChange={(e) => onChange({ ...font, fontSizeScale: Number(e.target.value) })}
            className="w-full accent-cyan-400"
          />
        </div>

        <div>
          <div className="mb-1.5 flex items-center justify-between text-xs">
            <label htmlFor="twr-font-weight" className="font-semibold text-slate-300">
              Body Font Weight
            </label>
            <span className="font-mono text-cyan-300">{font.fontWeight}</span>
          </div>
          <select
            id="twr-font-weight"
            value={font.fontWeight}
            onChange={(e) => onChange({ ...font, fontWeight: Number(e.target.value) })}
            className="w-full rounded-lg border border-white/15 bg-[#081022] px-3 py-1.5 text-xs font-medium text-white outline-none focus:border-cyan-400"
          >
            {WEIGHT_OPTIONS.map((w) => (
              <option key={w.value} value={w.value}>
                {w.label}
              </option>
            ))}
          </select>
        </div>

        <div>
          <div className="mb-1.5 flex items-center justify-between text-xs">
            <label htmlFor="twr-letter-spacing" className="font-semibold text-slate-300">
              Letter Spacing
            </label>
            <span className="font-mono text-cyan-300">{font.letterSpacing.toFixed(3)}em</span>
          </div>
          <input
            id="twr-letter-spacing"
            type="range"
            min={-0.04}
            max={0.12}
            step={0.005}
            value={font.letterSpacing}
            onChange={(e) => onChange({ ...font, letterSpacing: Number(e.target.value) })}
            className="w-full accent-cyan-400"
          />
        </div>

        <div>
          <div className="mb-1.5 flex items-center justify-between text-xs">
            <label htmlFor="twr-line-height" className="font-semibold text-slate-300">
              Line Height
            </label>
            <span className="font-mono text-cyan-300">{font.lineHeight.toFixed(2)}</span>
          </div>
          <input
            id="twr-line-height"
            type="range"
            min={1.25}
            max={2.1}
            step={0.05}
            value={font.lineHeight}
            onChange={(e) => onChange({ ...font, lineHeight: Number(e.target.value) })}
            className="w-full accent-cyan-400"
          />
        </div>
      </div>

      {/* Live Typography Specimen */}
      <div className="rounded-xl border border-white/10 bg-[#070e20] p-4">
        <p className="mb-2 text-[10px] font-bold tracking-widest text-cyan-300 uppercase">
          Typography Specimen
        </p>
        <h4
          className="text-xl font-bold text-white"
          style={{
            fontFamily:
              font.headingFont === 'Playfair Display'
                ? '"Playfair Display", Georgia, serif'
                : `"${font.headingFont}", sans-serif`,
            letterSpacing: `${font.letterSpacing}em`,
          }}
        >
          TRADE WITH ROSE — Quantitative Digital Markets
        </h4>
        <p
          className="mt-2 text-sm text-slate-300"
          style={{
            fontFamily:
              font.bodyFont === 'Playfair Display'
                ? '"Playfair Display", Georgia, serif'
                : `"${font.bodyFont}", sans-serif`,
            fontWeight: font.fontWeight,
            letterSpacing: `${font.letterSpacing}em`,
            lineHeight: font.lineHeight,
            fontSize: `${Math.round((14 * font.fontSizeScale) / 100)}px`,
          }}
        >
          BTC/USDT +4.82% · Institutional liquidity intelligence, DeepMap orderflow clustering, and
          disciplined portfolio execution across every market cycle.
        </p>
      </div>
    </div>
  );
}
