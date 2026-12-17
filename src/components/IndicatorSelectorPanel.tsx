import { useState } from 'react';
import {
  Activity,
  ChevronDown,
  ChevronUp,
  Eye,
  EyeOff,
  Layers,
  RotateCcw,
  SlidersHorizontal,
  Trash2,
  X,
} from 'lucide-react';
import {
  DEFAULT_INDICATOR_SETTINGS,
  type IndicatorSettingsMap,
} from '../types/indicators';

export function IndicatorSelectorPanel({
  settings,
  onChange,
  onReset,
  onRemoveAll,
}: {
  settings: IndicatorSettingsMap;
  onChange: (next: IndicatorSettingsMap) => void;
  onReset: () => void;
  onRemoveAll: () => void;
}) {
  const [configuring, setConfiguring] = useState(false);
  const [mobileExpanded, setMobileExpanded] = useState(false);

  const fvg = settings.fvg;
  const isActive = fvg.enabled;

  const toggleFvg = () => {
    const nextEnabled = !fvg.enabled;
    onChange({
      ...settings,
      fvg: {
        ...fvg,
        enabled: nextEnabled,
        visible: nextEnabled ? true : fvg.visible,
      },
    });
    if (!nextEnabled) setConfiguring(false);
  };

  const toggleVisibility = () => {
    onChange({
      ...settings,
      fvg: {
        ...fvg,
        visible: !fvg.visible,
      },
    });
  };

  return (
    <div className="rounded-xl sm:rounded-2xl border border-slate-800 bg-[#081022] p-2.5 sm:p-4 space-y-2.5 sm:space-y-3.5">
      {/* Section Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 sm:gap-3 md:border-b md:border-slate-800/80 md:pb-3">
        <div className="flex items-center gap-2 sm:gap-2.5 min-w-0">
          <Activity className="h-4 w-4 text-cyan-300 shrink-0" />
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h3 className="font-display text-sm sm:text-base font-bold tracking-wider text-white uppercase">
                INDICATOR
              </h3>
              <span className="md:hidden text-xs font-mono-tabular text-cyan-300">
                {isActive ? 'FVG On' : 'Off'}
              </span>
            </div>
            <p className="hidden md:block text-xs sm:text-sm text-slate-400">
              Standard Fair Value Gap (FVG) zone indicator computed directly from live exchange candles.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2">
          <button
            type="button"
            onClick={() => setMobileExpanded((v) => !v)}
            className="md:hidden inline-flex items-center gap-1 rounded-lg border border-cyan-500/40 bg-cyan-500/10 px-2.5 py-1.5 text-xs font-semibold text-cyan-200 cursor-pointer whitespace-nowrap"
          >
            <span>{mobileExpanded ? 'Hide Indicator' : 'Indicator'}</span>
            {mobileExpanded ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
          </button>
          <button
            type="button"
            onClick={() => {
              onReset();
              setConfiguring(false);
            }}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-[#050B18] px-2.5 py-1.5 text-xs sm:text-sm font-medium text-slate-200 hover:border-cyan-400 cursor-pointer whitespace-nowrap"
          >
            <RotateCcw className="h-3.5 w-3.5 text-cyan-300" />
            <span className="hidden sm:inline">Reset FVG</span>
            <span className="sm:hidden">Reset</span>
          </button>
          <button
            type="button"
            onClick={() => {
              onRemoveAll();
              setConfiguring(false);
            }}
            className="inline-flex items-center gap-1.5 rounded-lg border border-rose-500/30 bg-rose-950/20 px-2.5 py-1.5 text-xs sm:text-sm font-medium text-rose-200 hover:border-rose-400 cursor-pointer whitespace-nowrap"
          >
            <Trash2 className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Remove</span>
          </button>
        </div>
      </div>

      {/* Collapsible Body on Mobile (always visible on md+) */}
      <div className={`${mobileExpanded ? 'block' : 'hidden'} md:block space-y-3`}>
        {/* Single Normal Fair Value Gap (FVG) Control Card */}
        <div
          className={`flex flex-wrap items-center justify-between gap-3 rounded-xl border p-3.5 transition-colors ${
            isActive
              ? 'border-emerald-500/40 bg-emerald-950/20 text-emerald-100'
              : 'border-slate-800 bg-[#050B18] text-slate-300'
          }`}
        >
          <button
            type="button"
            onClick={toggleFvg}
            className="flex flex-1 items-center gap-3 text-left cursor-pointer min-w-[200px]"
          >
            <span
              className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${
                isActive ? 'bg-emerald-500/20 text-emerald-300' : 'bg-slate-800 text-slate-400'
              }`}
            >
              <Layers className="h-4 w-4" />
            </span>
            <div className="min-w-0">
              <div className="text-sm sm:text-base font-bold text-white">
                Fair Value Gap (FVG)
              </div>
              <p className="text-xs sm:text-sm text-slate-400">
                Standard 3-candle bullish &amp; bearish FVG zones with automatic mitigation tracking.
              </p>
            </div>
          </button>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={toggleFvg}
              className={`rounded-lg px-3 py-1.5 text-xs sm:text-sm font-semibold uppercase tracking-wide cursor-pointer ${
                isActive
                  ? 'bg-emerald-500/25 text-emerald-200 border border-emerald-400/40'
                  : 'bg-slate-800 text-slate-300 hover:text-white'
              }`}
            >
              {isActive ? 'On' : 'Enable'}
            </button>
            {isActive && (
              <>
                <button
                  type="button"
                  onClick={toggleVisibility}
                  title={fvg.visible ? 'Hide FVG Zones' : 'Show FVG Zones'}
                  className="rounded-lg border border-slate-700 bg-[#050B18] p-2 text-slate-300 hover:text-white cursor-pointer"
                >
                  {fvg.visible ? <Eye className="h-4 w-4 text-emerald-300" /> : <EyeOff className="h-4 w-4" />}
                </button>
                <button
                  type="button"
                  onClick={() => setConfiguring((v) => !v)}
                  title="Configure FVG Settings"
                  className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs sm:text-sm font-medium cursor-pointer ${
                    configuring
                      ? 'border-amber-400/60 bg-amber-500/15 text-amber-200'
                      : 'border-slate-700 bg-[#050B18] text-slate-200 hover:border-cyan-400'
                  }`}
                >
                  <SlidersHorizontal className="h-3.5 w-3.5" />
                  <span>Settings</span>
                </button>
              </>
            )}
          </div>
        </div>

        {/* Standard FVG Parameter Editor */}
        {configuring && isActive && (
          <div className="rounded-xl border border-slate-700 bg-[#050B18] p-4 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-2.5">
              <div className="text-sm font-bold uppercase tracking-wider text-cyan-300">
                Fair Value Gap (FVG) Settings
              </div>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() =>
                    onChange({
                      ...settings,
                      fvg: {
                        ...DEFAULT_INDICATOR_SETTINGS.fvg,
                        enabled: true,
                        visible: true,
                      },
                    })
                  }
                  className="text-xs sm:text-sm text-amber-300 hover:underline cursor-pointer"
                >
                  Restore Defaults
                </button>
                <button
                  type="button"
                  onClick={() => setConfiguring(false)}
                  className="text-slate-400 hover:text-white cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4 text-xs sm:text-sm">
              <label className="space-y-1">
                <span className="text-slate-300">Min Gap Threshold (%)</span>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  max="5"
                  value={fvg.minGapPct}
                  onChange={(e) =>
                    onChange({
                      ...settings,
                      fvg: { ...fvg, minGapPct: Math.max(0, Number(e.target.value) || 0) },
                    })
                  }
                  className="w-full rounded-lg border border-slate-800 bg-[#0A1328] px-2.5 py-1.5 font-mono-tabular text-white"
                />
              </label>
              <label className="space-y-1">
                <span className="text-slate-300">Zone Opacity ({Math.round(fvg.opacity * 100)}%)</span>
                <input
                  type="range"
                  min="0.08"
                  max="0.55"
                  step="0.02"
                  value={fvg.opacity}
                  onChange={(e) =>
                    onChange({
                      ...settings,
                      fvg: { ...fvg, opacity: Number(e.target.value) },
                    })
                  }
                  className="w-full accent-cyan-400"
                />
              </label>
              <div className="flex items-center gap-4">
                <label className="space-y-1">
                  <span className="block text-slate-300">Bull</span>
                  <input
                    type="color"
                    value={fvg.bullColor}
                    onChange={(e) =>
                      onChange({ ...settings, fvg: { ...fvg, bullColor: e.target.value } })
                    }
                    className="h-8 w-12 rounded border border-slate-700 bg-transparent cursor-pointer"
                  />
                </label>
                <label className="space-y-1">
                  <span className="block text-slate-300">Bear</span>
                  <input
                    type="color"
                    value={fvg.bearColor}
                    onChange={(e) =>
                      onChange({ ...settings, fvg: { ...fvg, bearColor: e.target.value } })
                    }
                    className="h-8 w-12 rounded border border-slate-700 bg-transparent cursor-pointer"
                  />
                </label>
                <label className="space-y-1">
                  <span className="block text-slate-300">Partial</span>
                  <input
                    type="color"
                    value={fvg.partialColor}
                    onChange={(e) =>
                      onChange({ ...settings, fvg: { ...fvg, partialColor: e.target.value } })
                    }
                    className="h-8 w-12 rounded border border-slate-700 bg-transparent cursor-pointer"
                  />
                </label>
              </div>
              <div className="flex flex-col justify-center gap-2">
                <label className="inline-flex items-center gap-2 text-slate-200 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={fvg.onlyUnfilled}
                    onChange={(e) =>
                      onChange({ ...settings, fvg: { ...fvg, onlyUnfilled: e.target.checked } })
                    }
                    className="accent-cyan-400"
                  />
                  <span>Show only unfilled FVGs</span>
                </label>
                <label className="inline-flex items-center gap-2 text-slate-200 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={fvg.showTimeframeLabel}
                    onChange={(e) =>
                      onChange({
                        ...settings,
                        fvg: { ...fvg, showTimeframeLabel: e.target.checked },
                      })
                    }
                    className="accent-cyan-400"
                  />
                  <span>Show timeframe &amp; fill % badge</span>
                </label>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
