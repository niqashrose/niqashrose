import { useEffect, useState } from 'react';
import { ShieldAlert, Layers, ArrowUpRight, ArrowDownRight, Radio } from 'lucide-react';
import type { DataViewTrade, DataViewWhaleOrder } from '../../types/dataView';

type WhalePanelTab = 'executed' | 'resting' | 'tape';

interface WhaleOrdersPanelProps {
  executedWhales: DataViewWhaleOrder[];
  restingWhales: DataViewWhaleOrder[];
  recentTrades: DataViewTrade[];
  whaleThresholdUsd: number;
  onChangeThreshold: (usd: number) => void;
  defaultTab?: WhalePanelTab;
  allowedTabs?: WhalePanelTab[];
  title?: string;
  compactHeight?: boolean;
}

const THRESHOLD_PRESETS = [25_000, 50_000, 100_000, 250_000, 500_000, 1_000_000];

function fmtUsd(v: number): string {
  if (v >= 1_000_000) return `$${(v / 1_000_000).toFixed(2)}M`;
  if (v >= 1_000) return `$${(v / 1_000).toFixed(1)}K`;
  return `$${v.toFixed(0)}`;
}

function fmtPrice(p: number): string {
  if (p >= 1000) return p.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  if (p >= 1) return p.toFixed(4);
  return p.toFixed(6);
}

export function WhaleOrdersPanel({
  executedWhales,
  restingWhales,
  recentTrades,
  whaleThresholdUsd,
  onChangeThreshold,
  defaultTab = 'executed',
  allowedTabs = ['executed', 'resting', 'tape'],
  title = 'Large Whale Orders & Tape',
  compactHeight = true,
}: WhaleOrdersPanelProps) {
  const [tab, setTab] = useState<WhalePanelTab>(defaultTab);

  useEffect(() => {
    setTab(defaultTab);
  }, [defaultTab]);

  const visibleTabs = allowedTabs.length > 0 ? allowedTabs : (['executed', 'resting', 'tape'] as WhalePanelTab[]);
  const activeIdx = Math.max(0, visibleTabs.indexOf(tab));
  const gridColsClass =
    visibleTabs.length === 1
      ? 'grid-cols-1'
      : visibleTabs.length === 2
        ? 'grid-cols-2'
        : 'grid-cols-3';

  return (
    <div className="dv-glass-card flex flex-col overflow-hidden h-full">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-sky-400/15 bg-[#081020]/80 px-4 py-3">
        <div className="flex items-center gap-2">
          <ShieldAlert className="h-4 w-4 text-[#00F0FF]" />
          <h3 className="font-display text-[15px] font-extrabold tracking-wide text-white uppercase">
            {title}
          </h3>
        </div>

        <div className="flex items-center gap-2">
          <label
            className="font-display text-[11px] font-bold uppercase tracking-wider text-slate-400"
            htmlFor="whale-threshold-select"
          >
            Min USD
          </label>
          <select
            id="whale-threshold-select"
            value={whaleThresholdUsd}
            onChange={(e) => onChangeThreshold(Number(e.target.value))}
            className="rounded-xl border border-sky-400/25 bg-[#05080F]/90 px-2.5 py-1 font-mono-tabular text-xs font-bold text-[#00F0FF] focus:border-[#00F0FF] focus:outline-none cursor-pointer"
          >
            {THRESHOLD_PRESETS.map((amt) => (
              <option key={amt} value={amt}>
                {fmtUsd(amt)}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Sub-Tabs with bold sliding bottom indicator bar */}
      <div className="relative border-b border-sky-400/15 bg-[#060C18]/90">
        <div className={`grid ${gridColsClass} text-xs font-display font-bold`}>
          {visibleTabs.includes('executed') && (
            <button
              type="button"
              onClick={() => setTab('executed')}
              className={`px-3 py-2.5 text-center transition-colors duration-200 cursor-pointer whitespace-nowrap ${
                tab === 'executed' ? 'text-white' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Executed ({executedWhales.length})
            </button>
          )}
          {visibleTabs.includes('resting') && (
            <button
              type="button"
              onClick={() => setTab('resting')}
              className={`px-3 py-2.5 text-center transition-colors duration-200 cursor-pointer whitespace-nowrap ${
                tab === 'resting' ? 'text-white' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Resting Walls ({restingWhales.length})
            </button>
          )}
          {visibleTabs.includes('tape') && (
            <button
              type="button"
              onClick={() => setTab('tape')}
              className={`px-3 py-2.5 text-center transition-colors duration-200 cursor-pointer whitespace-nowrap ${
                tab === 'tape' ? 'text-white' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Live Tape ({recentTrades.length})
            </button>
          )}
        </div>
        {/* Sliding Indicator Bar */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute bottom-0 left-0 h-[2.5px] bg-[#00F0FF] shadow-[0_0_12px_#00F0FF] transition-transform duration-200 ease-out"
          style={{
            width: `${100 / visibleTabs.length}%`,
            transform: `translateX(${activeIdx * 100}%)`,
          }}
        />
      </div>

      {/* Content */}
      <div
        className={`${
          compactHeight ? 'h-[360px] sm:h-[420px]' : 'h-[480px]'
        } overflow-y-auto overflow-x-auto divide-y divide-slate-800/50`}
      >
        {tab === 'executed' &&
          (executedWhales.length === 0 ? (
            <div className="flex h-full items-center justify-center p-5">
              <div className="dv-radar-box w-full max-w-sm px-6 py-7 text-center">
                <div className="dv-radar-sweep" />
                {/* HUD Corner Brackets */}
                <span className="pointer-events-none absolute top-0 left-0 h-3.5 w-3.5 border-t-2 border-l-2 border-[#00F0FF]" />
                <span className="pointer-events-none absolute top-0 right-0 h-3.5 w-3.5 border-t-2 border-r-2 border-[#00F0FF]" />
                <span className="pointer-events-none absolute bottom-0 left-0 h-3.5 w-3.5 border-b-2 border-l-2 border-[#00F0FF]" />
                <span className="pointer-events-none absolute bottom-0 right-0 h-3.5 w-3.5 border-b-2 border-r-2 border-[#00F0FF]" />

                <div className="relative z-10 flex flex-col items-center">
                  <div className="mb-3 inline-flex h-10 w-10 items-center justify-center rounded-full border border-[#00F0FF]/40 bg-[#00F0FF]/10 text-[#00F0FF] shadow-[0_0_18px_rgba(0,240,255,0.25)]">
                    <Radio className="h-5 w-5 animate-pulse" />
                  </div>
                  <p className="font-display text-[15px] font-extrabold text-white leading-snug">
                    Listening for executed Perpetual prints &ge;{' '}
                    <span className="font-mono-tabular text-[#00F0FF]">
                      {fmtUsd(whaleThresholdUsd)}
                    </span>
                  </p>
                  <p className="mt-2 text-xs text-slate-400 leading-relaxed">
                    Only authentic live WebSocket trades exceeding your USD threshold appear here. Lower Min USD above to observe smaller institutional fills.
                  </p>
                </div>
              </div>
            </div>
          ) : (
            <table className="w-full text-left text-[13px] font-mono-tabular">
              <thead className="sticky top-0 bg-[#070E1D]/95 backdrop-blur-md text-[11px] font-bold uppercase tracking-wider text-slate-400">
                <tr>
                  <th className="px-3 py-2.5">Time</th>
                  <th className="px-2 py-2.5">Venue</th>
                  <th className="px-2 py-2.5">Side</th>
                  <th className="px-2 py-2.5 text-right">Price</th>
                  <th className="px-2 py-2.5 text-right">Qty</th>
                  <th className="px-3 py-2.5 text-right">USD Value</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/45 font-bold">
                {executedWhales.map((w) => (
                  <tr key={w.id} className="hover:bg-white/[0.03] transition-colors">
                    <td className="px-3 py-2 text-slate-400 font-semibold whitespace-nowrap">
                      {new Date(w.timestamp).toLocaleTimeString()}
                    </td>
                    <td className="px-2 py-2 uppercase text-slate-300">{w.exchange}</td>
                    <td className="px-2 py-2">
                      <span
                        className={`inline-flex items-center gap-0.5 font-extrabold uppercase ${
                          w.side === 'buy' ? 'text-[#00E676]' : 'text-[#FF3B5C]'
                        }`}
                      >
                        {w.side === 'buy' ? (
                          <ArrowUpRight className="h-3.5 w-3.5" />
                        ) : (
                          <ArrowDownRight className="h-3.5 w-3.5" />
                        )}
                        {w.side}
                      </span>
                    </td>
                    <td className="px-2 py-2 text-right text-slate-100">${fmtPrice(w.price)}</td>
                    <td className="px-2 py-2 text-right text-slate-300">{w.baseQty.toFixed(3)}</td>
                    <td
                      className={`px-3 py-2 text-right font-extrabold ${
                        w.side === 'buy' ? 'text-[#00E676]' : 'text-[#FF3B5C]'
                      }`}
                    >
                      {fmtUsd(w.usdValue)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          ))}

        {tab === 'resting' &&
          (restingWhales.length === 0 ? (
            <div className="flex h-full items-center justify-center p-5">
              <div className="dv-radar-box w-full max-w-sm px-6 py-7 text-center">
                <div className="dv-radar-sweep" />
                <span className="pointer-events-none absolute top-0 left-0 h-3.5 w-3.5 border-t-2 border-l-2 border-[#00F0FF]" />
                <span className="pointer-events-none absolute top-0 right-0 h-3.5 w-3.5 border-t-2 border-r-2 border-[#00F0FF]" />
                <span className="pointer-events-none absolute bottom-0 left-0 h-3.5 w-3.5 border-b-2 border-l-2 border-[#00F0FF]" />
                <span className="pointer-events-none absolute bottom-0 right-0 h-3.5 w-3.5 border-b-2 border-r-2 border-[#00F0FF]" />

                <div className="relative z-10 flex flex-col items-center">
                  <div className="mb-3 inline-flex h-10 w-10 items-center justify-center rounded-full border border-[#00F0FF]/40 bg-[#00F0FF]/10 text-[#00F0FF]">
                    <Layers className="h-5 w-5" />
                  </div>
                  <p className="font-display text-[15px] font-extrabold text-white leading-snug">
                    No resting L2 walls &ge;{' '}
                    <span className="font-mono-tabular text-[#00F0FF]">
                      {fmtUsd(whaleThresholdUsd)}
                    </span>
                  </p>
                  <p className="mt-2 text-xs text-slate-400 leading-relaxed">
                    Resting limit walls reflect live synchronized L2 order-book bids and asks across connected venues.
                  </p>
                </div>
              </div>
            </div>
          ) : (
            <table className="w-full text-left text-[13px] font-mono-tabular">
              <thead className="sticky top-0 bg-[#070E1D]/95 backdrop-blur-md text-[11px] font-bold uppercase tracking-wider text-slate-400">
                <tr>
                  <th className="px-3 py-2.5">Venue</th>
                  <th className="px-2 py-2.5">Wall</th>
                  <th className="px-2 py-2.5 text-right">Price</th>
                  <th className="px-2 py-2.5 text-right">Qty</th>
                  <th className="px-2 py-2.5 text-right">USD Size</th>
                  <th className="px-3 py-2.5 text-right">State</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/45 font-bold">
                {restingWhales.map((w) => (
                  <tr key={w.id} className="hover:bg-white/[0.03] transition-colors">
                    <td className="px-3 py-2 uppercase text-slate-300">{w.exchange}</td>
                    <td
                      className={`px-2 py-2 font-extrabold uppercase ${
                        w.side === 'buy' ? 'text-[#00E676]' : 'text-[#FF3B5C]'
                      }`}
                    >
                      {w.side === 'buy' ? 'BID WALL' : 'ASK WALL'}
                    </td>
                    <td className="px-2 py-2 text-right text-slate-100">${fmtPrice(w.price)}</td>
                    <td className="px-2 py-2 text-right text-slate-300">{w.baseQty.toFixed(2)}</td>
                    <td className="px-2 py-2 text-right font-extrabold text-[#00F0FF]">
                      {fmtUsd(w.usdValue)}
                    </td>
                    <td className="px-3 py-2 text-right">
                      <span
                        className={`text-xs font-extrabold uppercase ${
                          w.liquidityBehavior === 'STACKING'
                            ? 'text-[#00E676]'
                            : w.liquidityBehavior === 'PULLING'
                              ? 'text-amber-400'
                              : 'text-slate-400'
                        }`}
                      >
                        {w.liquidityBehavior || 'RESTING'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          ))}

        {tab === 'tape' &&
          (recentTrades.length === 0 ? (
            <div className="flex h-full items-center justify-center p-6 text-sm text-slate-400">
              Waiting for live Perpetual trade stream...
            </div>
          ) : (
            <table className="w-full text-left text-[13px] font-mono-tabular">
              <thead className="sticky top-0 bg-[#070E1D]/95 backdrop-blur-md text-[11px] font-bold uppercase tracking-wider text-slate-400">
                <tr>
                  <th className="px-3 py-2.5">Time</th>
                  <th className="px-2 py-2.5">Venue</th>
                  <th className="px-2 py-2.5 text-right">Price</th>
                  <th className="px-2 py-2.5 text-right">Qty</th>
                  <th className="px-3 py-2.5 text-right">USD</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/45 font-bold">
                {recentTrades.map((t) => (
                  <tr
                    key={t.id}
                    className={
                      t.isWhale
                        ? 'bg-[#00F0FF]/10 hover:bg-[#00F0FF]/15'
                        : 'hover:bg-white/[0.03] transition-colors'
                    }
                  >
                    <td className="px-3 py-2 text-slate-400 font-semibold whitespace-nowrap">
                      {new Date(t.timestamp).toLocaleTimeString()}
                    </td>
                    <td className="px-2 py-2 uppercase text-slate-300">{t.exchange}</td>
                    <td
                      className={`px-2 py-2 text-right font-extrabold ${
                        t.side === 'buy' ? 'text-[#00E676]' : 'text-[#FF3B5C]'
                      }`}
                    >
                      ${fmtPrice(t.price)}
                    </td>
                    <td className="px-2 py-2 text-right text-slate-300">{t.baseQty.toFixed(3)}</td>
                    <td className="px-3 py-2 text-right text-slate-100">{fmtUsd(t.usdValue)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ))}
      </div>
    </div>
  );
}
