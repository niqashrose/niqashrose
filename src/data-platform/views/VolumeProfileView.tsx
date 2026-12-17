import { useCallback, useEffect, useState } from 'react';
import { BarChart2, RefreshCw } from 'lucide-react';
import type {
  DataViewExchangeMode,
  DataViewTimeframe,
  VolumeProfilePayload,
} from '../../types/dataView';
import { dataPlatformApiUrl } from '../apiClient';

function fmtPrice(p: number): string {
  if (!Number.isFinite(p) || p <= 0) return '—';
  if (p >= 1000) return p.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  if (p >= 1) return p.toFixed(4);
  return p.toFixed(6);
}

interface VolumeProfileViewProps {
  symbol: string;
  exchangeMode: DataViewExchangeMode;
  timeframe: DataViewTimeframe;
  authToken?: string | null;
}

export function VolumeProfileView({
  symbol,
  exchangeMode,
  timeframe,
  authToken,
}: VolumeProfileViewProps) {
  const [profile, setProfile] = useState<VolumeProfilePayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadProfile = useCallback(async () => {
    setLoading(true);
    try {
      const resp = await fetch(
        dataPlatformApiUrl(
          `/api/data-platform/volume-profile?symbol=${encodeURIComponent(symbol)}&exchange=${encodeURIComponent(exchangeMode)}&timeframe=${encodeURIComponent(timeframe)}&limit=150`,
        ),
        { headers: authToken ? { Authorization: `Bearer ${authToken}` } : undefined },
      );
      if (!resp.ok) {
        const errJson = (await resp.json().catch(() => ({}))) as { error?: string };
        throw new Error(errJson.error || `HTTP ${resp.status}`);
      }
      const data = (await resp.json()) as VolumeProfilePayload;
      setProfile(data);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to compute Volume Profile.');
    } finally {
      setLoading(false);
    }
  }, [symbol, exchangeMode, timeframe, authToken]);

  useEffect(() => {
    void loadProfile();
  }, [loadProfile]);

  const maxLevelVol = profile
    ? profile.levels.reduce((m, lv) => Math.max(m, lv.volume), 0.0001)
    : 1;

  return (
    <div className="space-y-4">
      {/* Key Value Area Metrics */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="rounded-xl border border-amber-500/35 bg-[#061024] p-4">
          <div className="text-xs uppercase tracking-wider text-amber-300">Point of Control (POC)</div>
          <div className="font-mono-tabular text-2xl font-bold text-white mt-1">
            ${profile ? fmtPrice(profile.pocPrice) : '—'}
          </div>
          <div className="text-xs text-slate-400 mt-0.5">Highest traded volume node</div>
        </div>
        <div className="rounded-xl border border-cyan-500/30 bg-[#061024] p-4">
          <div className="text-xs uppercase tracking-wider text-cyan-300">Value Area High (VAH)</div>
          <div className="font-mono-tabular text-2xl font-bold text-cyan-200 mt-1">
            ${profile ? fmtPrice(profile.vahPrice) : '—'}
          </div>
          <div className="text-xs text-slate-400 mt-0.5">Upper 70% accepted value boundary</div>
        </div>
        <div className="rounded-xl border border-cyan-500/30 bg-[#061024] p-4">
          <div className="text-xs uppercase tracking-wider text-cyan-300">Value Area Low (VAL)</div>
          <div className="font-mono-tabular text-2xl font-bold text-cyan-200 mt-1">
            ${profile ? fmtPrice(profile.valPrice) : '—'}
          </div>
          <div className="text-xs text-slate-400 mt-0.5">Lower 70% accepted value boundary</div>
        </div>
        <div className="rounded-xl border border-slate-800/90 bg-[#061024] p-4 flex items-center justify-between">
          <div>
            <div className="text-xs uppercase tracking-wider text-slate-400">HVN / LVN Nodes</div>
            <div className="font-mono-tabular text-xl font-bold text-white mt-1">
              {profile ? `${profile.hvnPrices.length} HVN · ${profile.lvnPrices.length} LVN` : '—'}
            </div>
            <div className="text-xs text-slate-400 mt-0.5">
              {profile ? `${profile.candleCount} bars analyzed` : 'Derived Calculation'}
            </div>
          </div>
          <button
            type="button"
            onClick={() => void loadProfile()}
            className="rounded-lg border border-slate-700 bg-[#040B1A] p-2 text-slate-300 hover:text-white cursor-pointer"
            aria-label="Refresh volume profile"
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

      {/* Horizontal Volume Profile + TPO Histogram */}
      <div className="rounded-xl border border-slate-800/90 bg-[#061024] overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800/90 bg-[#08152E] px-4 py-3">
          <div className="flex items-center gap-2">
            <BarChart2 className="h-4 w-4 text-sky-400" />
            <h3 className="font-display text-[15px] font-bold uppercase tracking-wide text-white">
              {symbol} · {timeframe} Volume Profile &amp; TPO Ladder
            </h3>
          </div>
          <span className="text-xs text-slate-400">
            {profile?.sourceNote || 'Derived calculation from verified exchange OHLCV + live footprint buckets'}
          </span>
        </div>

        <div className="p-4 max-h-[560px] overflow-y-auto space-y-1">
          {!profile || profile.levels.length === 0 ? (
            <div className="py-12 text-center text-sm text-slate-400">
              {loading ? 'Building price-bucket volume histogram...' : 'No profile buckets computed yet.'}
            </div>
          ) : (
            profile.levels.map((lv) => {
              const totalPct = Math.max(2, (lv.volume / maxLevelVol) * 100);
              const buyShare = lv.volume > 0 ? (lv.buyVolume / lv.volume) * 100 : 50;
              return (
                <div
                  key={lv.price}
                  className={`grid grid-cols-12 items-center gap-2 rounded px-2.5 py-1.5 font-mono-tabular text-xs border ${
                    lv.isPoc
                      ? 'border-amber-400/70 bg-amber-950/30'
                      : lv.isValueArea
                        ? 'border-cyan-500/20 bg-[#08152D]'
                        : 'border-transparent bg-[#040B1A]'
                  }`}
                >
                  <div className="col-span-3 sm:col-span-2 font-bold text-slate-100 flex items-center gap-1.5">
                    <span>${fmtPrice(lv.price)}</span>
                    {lv.isPoc && <span className="text-[10px] font-bold text-amber-300">POC</span>}
                    {!lv.isPoc && lv.nodeType !== 'NORMAL' && (
                      <span
                        className={`text-[10px] font-bold ${
                          lv.nodeType === 'HVN' ? 'text-cyan-300' : 'text-slate-500'
                        }`}
                      >
                        {lv.nodeType}
                      </span>
                    )}
                  </div>

                  <div className="col-span-6 sm:col-span-7">
                    <div className="h-3.5 w-full rounded bg-slate-900 overflow-hidden">
                      <div
                        className="h-full flex overflow-hidden rounded"
                        style={{ width: `${totalPct}%` }}
                      >
                        <div className="h-full bg-emerald-500/80" style={{ width: `${buyShare}%` }} />
                        <div className="h-full bg-rose-500/80" style={{ width: `${100 - buyShare}%` }} />
                      </div>
                    </div>
                  </div>

                  <div className="col-span-3 text-right text-slate-300 flex items-center justify-end gap-3">
                    <span>{lv.volume.toFixed(1)}</span>
                    <span className="hidden sm:inline text-slate-500">{lv.tpoCount} TPO</span>
                    <span className="text-cyan-300 w-12">{lv.pctOfTotal.toFixed(1)}%</span>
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
