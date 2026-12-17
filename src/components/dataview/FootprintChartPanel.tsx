import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Grid3X3, Maximize2, Minimize2 } from 'lucide-react';
import type { DataViewFootprintCandle } from '../../types/dataView';

interface FootprintChartPanelProps {
  footprintCandles: DataViewFootprintCandle[];
  historicalNote: string;
}

function fmtVol(v: number): string {
  if (v >= 1000) return `${(v / 1000).toFixed(1)}k`;
  if (v >= 10) return v.toFixed(1);
  return v.toFixed(2);
}

function fmtPrice(p: number): string {
  if (p >= 1000) return p.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  if (p >= 1) return p.toFixed(4);
  return p.toFixed(6);
}

export function FootprintChartPanel({
  footprintCandles,
  historicalNote,
}: FootprintChartPanelProps) {
  const [isFullscreen, setIsFullscreen] = useState(false);
  // Show the most recent 6 active session footprint candles horizontally
  const visible = footprintCandles.slice(-6);

  useEffect(() => {
    if (!isFullscreen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsFullscreen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKey);
    };
  }, [isFullscreen]);

  const panelNode = (
    <div
      role={isFullscreen ? 'dialog' : undefined}
      aria-modal={isFullscreen ? true : undefined}
      aria-label={isFullscreen ? 'Full Screen Footprint Clusters' : undefined}
      className={
        isFullscreen
          ? 'fixed inset-0 z-50 flex h-screen w-screen flex-col overflow-hidden bg-[#0b1220]'
          : 'dv-glass-card flex flex-col overflow-hidden'
      }
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-sky-400/15 bg-[#081020]/80 px-4 py-3 shrink-0">
        <div className="flex items-center gap-2">
          <Grid3X3 className="h-4 w-4 text-[#00F0FF]" />
          <h3 className="font-display text-[15px] font-extrabold tracking-wide text-white uppercase">
            Price-Level Footprint Clusters (Bid × Ask)
          </h3>
        </div>
        <div className="flex flex-wrap items-center gap-3 text-xs font-mono-tabular font-bold text-slate-300">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 border border-amber-400 inline-block" /> POC
          </span>
          <span className="text-[#00E676]">Buy Imbalance (&ge;3x)</span>
          <span className="text-[#FF3B5C]">Sell Imbalance (&ge;3x)</span>
          <button
            type="button"
            aria-label={isFullscreen ? 'Exit full screen' : 'Expand footprint chart'}
            onClick={() => setIsFullscreen((v) => !v)}
            title={isFullscreen ? 'Exit full screen (Esc)' : 'Expand full screen'}
            className={`inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-xs transition cursor-pointer ${
              isFullscreen
                ? 'border-rose-400/60 bg-rose-500/15 text-rose-200 hover:bg-rose-500/25'
                : 'border-sky-400/20 bg-[#05080F]/80 text-slate-200 hover:border-[#00F0FF]/50 hover:text-white'
            }`}
          >
            {isFullscreen ? (
              <>
                <Minimize2 className="h-3.5 w-3.5" />
                <span>Exit (Esc)</span>
              </>
            ) : (
              <Maximize2 className="h-3.5 w-3.5" />
            )}
          </button>
        </div>
      </div>

      {visible.length === 0 ? (
        <div
          className={`flex ${isFullscreen ? 'flex-1 min-h-0' : 'h-[260px]'} flex-col items-center justify-center p-6 text-center text-sm text-slate-400`}
        >
          <p className="font-display font-bold text-slate-200">
            Accumulating live Futures trades into price-level Footprint clusters...
          </p>
          <p className="mt-1.5 max-w-md text-xs leading-relaxed">{historicalNote}</p>
        </div>
      ) : (
        <div className={`overflow-x-auto twr-tabs-scroll p-3.5 ${isFullscreen ? 'flex-1 min-h-0 overflow-y-auto' : ''}`}>
          <div className="flex gap-3.5 min-w-max">
            {visible.map((fp) => {
              const maxLevelVol = Math.max(1e-9, ...fp.levels.map((l) => l.totalVol));
              const isPos = fp.delta >= 0;
              return (
                <div
                  key={fp.time}
                  className="w-[248px] shrink-0 rounded-xl border border-sky-400/15 bg-[#060A13]/90 overflow-hidden flex flex-col"
                >
                  {/* Candle Header */}
                  <div className="border-b border-sky-400/15 bg-[#0A1224] px-3 py-2 font-mono-tabular text-xs font-bold">
                    <div className="flex items-center justify-between">
                      <span className="font-extrabold text-slate-100">
                        {new Date(fp.time * 1000).toLocaleTimeString([], {
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </span>
                      <span className={`font-extrabold ${isPos ? 'text-[#00E676]' : 'text-[#FF3B5C]'}`}>
                        Δ {isPos ? '+' : ''}
                        {fmtVol(fp.delta)}
                      </span>
                    </div>
                    {(fp.stackedBuyImbalances > 0 || fp.stackedSellImbalances > 0) && (
                      <div className="mt-1 flex items-center gap-2 text-xs">
                        {fp.stackedBuyImbalances > 0 && (
                          <span className="text-[#00E676] font-bold">
                            Stacked Buy ({fp.stackedBuyImbalances})
                          </span>
                        )}
                        {fp.stackedSellImbalances > 0 && (
                          <span className="text-[#FF3B5C] font-bold">
                            Stacked Sell ({fp.stackedSellImbalances})
                          </span>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Levels */}
                  <div className="max-h-[290px] overflow-y-auto divide-y divide-slate-800/45 font-mono-tabular text-xs font-bold">
                    {fp.levels.slice(0, 22).map((lvl) => {
                      const isPoc = fp.pocPrice !== null && Math.abs(lvl.price - fp.pocPrice) < fp.step * 0.25;
                      const barPct = Math.min(100, (lvl.totalVol / maxLevelVol) * 100);
                      return (
                        <div
                          key={lvl.price}
                          className={`relative grid grid-cols-12 items-center px-2.5 py-1.5 ${
                            isPoc ? 'ring-1 ring-inset ring-amber-400/80 bg-amber-500/10' : ''
                          }`}
                        >
                          <div
                            className={`absolute inset-y-0 left-0 ${
                              lvl.delta >= 0 ? 'bg-[#00E676]/12' : 'bg-[#FF3B5C]/12'
                            }`}
                            style={{ width: `${barPct}%` }}
                          />
                          <span
                            className={`relative col-span-4 text-left ${
                              lvl.imbalance === 'sell'
                                ? 'font-extrabold text-[#FF3B5C]'
                                : 'text-rose-300/90'
                            }`}
                          >
                            {fmtVol(lvl.bidVol)}
                          </span>
                          <span className="relative col-span-4 text-center text-slate-200 font-bold">
                            {fmtPrice(lvl.price)}
                          </span>
                          <span
                            className={`relative col-span-4 text-right ${
                              lvl.imbalance === 'buy'
                                ? 'font-extrabold text-[#00E676]'
                                : 'text-emerald-300/90'
                            }`}
                          >
                            {fmtVol(lvl.askVol)}
                          </span>
                        </div>
                      );
                    })}
                  </div>

                  {/* Footer Totals */}
                  <div className="border-t border-sky-400/15 bg-[#070E1D] px-3 py-1.5 flex items-center justify-between font-mono-tabular text-xs font-bold text-slate-400">
                    <span>S: {fmtVol(fp.totalSellVol)}</span>
                    <span>B: {fmtVol(fp.totalBuyVol)}</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      <div className="border-t border-sky-400/15 bg-[#060C18]/90 px-4 py-2.5 text-xs text-slate-400 shrink-0">
        {historicalNote}
      </div>
    </div>
  );

  if (isFullscreen && typeof document !== 'undefined') {
    return createPortal(panelNode, document.body);
  }
  return panelNode;
}
