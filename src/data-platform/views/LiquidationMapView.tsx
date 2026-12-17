import { useCallback, useEffect, useState } from 'react';
import { AlertTriangle, BarChart3, RefreshCw } from 'lucide-react';
import type {
  DataViewExchangeMode,
  DataViewTimeframe,
  EstimatedLiquidationMapPayload,
} from '../../types/dataView';
import { dataPlatformApiUrl } from '../apiClient';

function fmtUsd(v: number | null): string {
  if (v === null || !Number.isFinite(v)) return '—';
  if (v >= 1_000_000_000) return `$${(v / 1_000_000_000).toFixed(2)}B`;
  if (v >= 1_000_000) return `$${(v / 1_000_000).toFixed(2)}M`;
  if (v >= 1_000) return `$${(v / 1_000).toFixed(1)}K`;
  return `$${v.toFixed(0)}`;
}

function fmtPrice(p: number): string {
  if (!Number.isFinite(p) || p <= 0) return '—';
  if (p >= 1000) return p.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  if (p >= 1) return p.toFixed(4);
  return p.toFixed(6);
}

interface LiquidationMapViewProps {
  symbol: string;
  exchangeMode: DataViewExchangeMode;
  timeframe: DataViewTimeframe;
  authToken?: string | null;
}

export function LiquidationMapView({
  symbol,
  exchangeMode,
  timeframe,
  authToken,
}: LiquidationMapViewProps) {
  const [payload, setPayload] = useState<EstimatedLiquidationMapPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadMap = useCallback(async () => {
    setLoading(true);
    try {
      const resp = await fetch(
        dataPlatformApiUrl(
          `/api/data-platform/liquidation-map?symbol=${encodeURIComponent(symbol)}&exchange=${encodeURIComponent(exchangeMode)}&timeframe=${encodeURIComponent(timeframe)}`,
        ),
        { headers: authToken ? { Authorization: `Bearer ${authToken}` } : undefined },
      );
      if (!resp.ok) {
        const errJson = (await resp.json().catch(() => ({}))) as { error?: string };
        throw new Error(errJson.error || `HTTP ${resp.status}`);
      }
      const data = (await resp.json()) as EstimatedLiquidationMapPayload;
      setPayload(data);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to compute estimated liquidation clusters.');
    } finally {
      setLoading(false);
    }
  }, [symbol, exchangeMode, timeframe, authToken]);

  useEffect(() => {
    void loadMap();
  }, [loadMap]);

  return (
    <div className="space-y-4">
      {/* Strict Honesty Disclosure Banner */}
      <div className="rounded-xl border border-amber-500/40 bg-amber-950/25 px-4 py-3 text-xs sm:text-sm text-amber-100 flex items-start gap-3">
        <AlertTriangle className="h-5 w-5 text-amber-300 shrink-0 mt-0.5" />
        <div className="space-y-1">
          <div className="font-bold uppercase tracking-wider text-amber-300 text-xs">
            Calculated Estimate — Not Confirmed Exchange Orders
          </div>
          <p className="text-slate-200 leading-relaxed">
            {payload?.methodologyNote ||
              'Exchanges do not expose private trader liquidation trigger books. Levels below are derived mathematically from live Open Interest, Long/Short skew, recent exchange volume-weighted candle pivots, and 10x–100x leverage margin offsets.'}
          </p>
        </div>
      </div>

      {/* Reference Inputs */}
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
        <div className="rounded-xl border border-slate-800/90 bg-[#061024] p-4">
          <div className="text-xs uppercase tracking-wider text-slate-400">Reference Price</div>
          <div className="font-mono-tabular text-xl font-bold text-white mt-1">
            ${payload ? fmtPrice(payload.currentPrice) : '—'}
          </div>
        </div>
        <div className="rounded-xl border border-slate-800/90 bg-[#061024] p-4">
          <div className="text-xs uppercase tracking-wider text-slate-400">Model Open Interest</div>
          <div className="font-mono-tabular text-xl font-bold text-cyan-300 mt-1">
            {fmtUsd(payload?.openInterestUsd ?? null)}
          </div>
        </div>
        <div className="rounded-xl border border-slate-800/90 bg-[#061024] p-4">
          <div className="text-xs uppercase tracking-wider text-slate-400">Global L/S Ratio Input</div>
          <div className="font-mono-tabular text-xl font-bold text-slate-100 mt-1">
            {payload?.longShortRatio ? payload.longShortRatio.toFixed(3) : '1.000 (Neutral)'}
          </div>
        </div>
        <div className="rounded-xl border border-slate-800/90 bg-[#061024] p-4 flex items-center justify-between">
          <div>
            <div className="text-xs uppercase tracking-wider text-slate-400">Active Price Bands</div>
            <div className="font-mono-tabular text-xl font-bold text-amber-300 mt-1">
              {payload?.bands.length ?? 0} Zones
            </div>
          </div>
          <button
            type="button"
            onClick={() => void loadMap()}
            className="rounded-lg border border-slate-700 bg-[#040B1A] p-2 text-slate-300 hover:text-white cursor-pointer"
            aria-label="Recalculate liquidation estimate"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin text-cyan-400' : ''}`} />
          </button>
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-500/40 bg-rose-950/40 px-4 py-3 text-sm text-rose-200">
          {error}
        </div>
      )}

      {/* Horizontal Cluster Heatmap Ladder */}
      <div className="rounded-xl border border-slate-800/90 bg-[#061024] overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800/90 bg-[#08152E] px-4 py-3">
          <div className="flex items-center gap-2">
            <BarChart3 className="h-4 w-4 text-amber-400" />
            <h3 className="font-display text-[15px] font-bold uppercase tracking-wide text-white">
              {symbol} Estimated Liquidation Price Clusters (10x · 25x · 50x · 100x)
            </h3>
          </div>
          <div className="flex items-center gap-4 text-xs font-mono-tabular">
            <span className="inline-flex items-center gap-1.5 text-emerald-300">
              <span className="h-2.5 w-2.5 rounded-sm bg-emerald-500/80" /> Short Liquidation Zone (Above Spot)
            </span>
            <span className="inline-flex items-center gap-1.5 text-rose-300">
              <span className="h-2.5 w-2.5 rounded-sm bg-rose-500/80" /> Long Liquidation Zone (Below Spot)
            </span>
          </div>
        </div>

        <div className="p-4 space-y-1.5 max-h-[560px] overflow-y-auto">
          {!payload || payload.bands.length === 0 ? (
            <div className="py-12 text-center text-sm text-slate-400">
              {loading ? 'Calculating OI-weighted liquidation zones...' : 'No estimated bands available.'}
            </div>
          ) : (
            payload.bands.map((b) => {
              const isAboveSpot = b.price >= payload.currentPrice;
              const estUsd = b.estimatedLongLiqUsd + b.estimatedShortLiqUsd;
              return (
                <div
                  key={b.price}
                  className="grid grid-cols-12 items-center gap-2 rounded-lg border border-slate-800/60 bg-[#040B1A] px-3 py-2 font-mono-tabular text-xs"
                >
                  <div className="col-span-3 sm:col-span-2 font-bold text-slate-100">
                    ${fmtPrice(b.price)}
                  </div>
                  <div className="col-span-2 sm:col-span-1 text-center text-amber-300 font-semibold">
                    {b.dominantTier}
                  </div>
                  <div className="col-span-5 sm:col-span-7">
                    <div className="h-4 w-full rounded bg-slate-900 overflow-hidden">
                      <div
                        className={`h-full transition-all ${
                          isAboveSpot
                            ? 'bg-gradient-to-r from-emerald-600/75 to-cyan-400/90'
                            : 'bg-gradient-to-r from-rose-600/75 to-amber-500/90'
                        }`}
                        style={{ width: `${Math.max(4, b.intensityPct)}%` }}
                      />
                    </div>
                  </div>
                  <div
                    className={`col-span-2 text-right font-bold ${
                      isAboveSpot ? 'text-emerald-400' : 'text-rose-400'
                    }`}
                  >
                    {fmtUsd(estUsd)}
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
