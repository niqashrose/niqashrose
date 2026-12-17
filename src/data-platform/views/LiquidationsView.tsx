import { useCallback, useEffect, useState } from 'react';
import { Flame, RefreshCw } from 'lucide-react';
import type {
  DataViewExchange,
  LiquidationEvent,
  LiquidationStats,
} from '../../types/dataView';
import { dataPlatformApiUrl } from '../apiClient';

function fmtUsd(v: number): string {
  if (!Number.isFinite(v)) return '$0';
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

interface LiquidationsViewProps {
  symbol: string;
  authToken?: string | null;
  onSelectSymbol?: (sym: string) => void;
}

export function LiquidationsView({ symbol, authToken, onSelectSymbol }: LiquidationsViewProps) {
  const [scope, setScope] = useState<'ALL' | 'SYMBOL'>('ALL');
  const [exchangeFilter, setExchangeFilter] = useState<'all' | 'binance' | 'bybit' | 'okx'>('all');
  const [events, setEvents] = useState<LiquidationEvent[]>([]);
  const [stats, setStats] = useState<LiquidationStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchFeed = useCallback(async () => {
    try {
      const targetSym = scope === 'SYMBOL' ? symbol : 'ALL';
      const resp = await fetch(
        dataPlatformApiUrl(
          `/api/data-platform/liquidations?symbol=${encodeURIComponent(targetSym)}&exchange=${encodeURIComponent(exchangeFilter)}&limit=120`,
        ),
        { headers: authToken ? { Authorization: `Bearer ${authToken}` } : undefined },
      );
      if (!resp.ok) {
        const errJson = (await resp.json().catch(() => ({}))) as { error?: string };
        throw new Error(errJson.error || `HTTP ${resp.status}`);
      }
      const json = (await resp.json()) as {
        events?: LiquidationEvent[];
        stats?: LiquidationStats;
      };
      setEvents(Array.isArray(json.events) ? json.events : []);
      if (json.stats) setStats(json.stats);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to fetch live liquidations.');
    } finally {
      setLoading(false);
    }
  }, [scope, symbol, exchangeFilter, authToken]);

  useEffect(() => {
    setLoading(true);
    void fetchFeed();
    const id = window.setInterval(() => {
      void fetchFeed();
    }, 4500);
    return () => window.clearInterval(id);
  }, [fetchFeed]);

  const totalLong = stats?.longLiquidatedUsd ?? 0;
  const totalShort = stats?.shortLiquidatedUsd ?? 0;
  const sumUsd = totalLong + totalShort;
  const longPct = sumUsd > 0 ? Math.round((totalLong / sumUsd) * 100) : 50;

  return (
    <div className="space-y-4">
      {/* Top KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3">
        <div className="rounded-xl border border-slate-800/90 bg-[#061024] p-4 space-y-1">
          <div className="flex items-center justify-between text-xs uppercase tracking-wider text-slate-400">
            <span>Verified Total Liquidated</span>
            <span className="text-emerald-400 font-semibold">Real Exchange WS</span>
          </div>
          <div className="font-mono-tabular text-2xl font-bold text-white">
            {fmtUsd(stats?.totalUsd ?? 0)}
          </div>
          <div className="text-xs text-slate-400">
            {stats?.windowLabel || 'Awaiting forced liquidation packets'}
          </div>
        </div>

        <div className="rounded-xl border border-slate-800/90 bg-[#061024] p-4 space-y-1">
          <div className="text-xs uppercase tracking-wider text-slate-400">Longs Liquidated</div>
          <div className="font-mono-tabular text-2xl font-bold text-rose-400">
            {fmtUsd(totalLong)}
          </div>
          <div className="h-1.5 w-full rounded-full bg-slate-800 overflow-hidden mt-1">
            <div className="h-full bg-rose-500" style={{ width: `${longPct}%` }} />
          </div>
        </div>

        <div className="rounded-xl border border-slate-800/90 bg-[#061024] p-4 space-y-1">
          <div className="text-xs uppercase tracking-wider text-slate-400">Shorts Liquidated</div>
          <div className="font-mono-tabular text-2xl font-bold text-emerald-400">
            {fmtUsd(totalShort)}
          </div>
          <div className="h-1.5 w-full rounded-full bg-slate-800 overflow-hidden mt-1">
            <div className="h-full bg-emerald-500" style={{ width: `${100 - longPct}%` }} />
          </div>
        </div>

        <div className="rounded-xl border border-slate-800/90 bg-[#061024] p-4 space-y-1">
          <div className="text-xs uppercase tracking-wider text-slate-400">Largest Forced Order</div>
          <div className="font-mono-tabular text-2xl font-bold text-amber-300">
            {stats?.largestEvent ? fmtUsd(stats.largestEvent.usdValue) : '—'}
          </div>
          <div className="text-xs font-mono-tabular text-slate-300">
            {stats?.largestEvent
              ? `${stats.largestEvent.symbol} · ${stats.largestEvent.exchange.toUpperCase()} (${stats.largestEvent.side.toUpperCase()})`
              : 'Monitoring live streams...'}
          </div>
        </div>
      </div>

      {/* Exchange WS Status & Filters */}
      <div className="rounded-xl border border-slate-800/90 bg-[#061024] p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3 text-xs font-mono-tabular">
          {(['binance', 'bybit', 'okx'] as const).map((ex) => {
            const st = stats?.streamStatus?.[ex] || 'connecting';
            const exStat = stats?.byExchange?.[ex as DataViewExchange];
            return (
              <div
                key={ex}
                className="inline-flex items-center gap-2 rounded-lg border border-slate-800 bg-[#040B1A] px-3 py-1.5"
              >
                <span
                  className={`h-2 w-2 rounded-full ${
                    st === 'connected' ? 'bg-emerald-400' : st === 'offline' ? 'bg-rose-500' : 'bg-amber-400'
                  }`}
                />
                <span className="font-bold uppercase text-slate-200">{ex}</span>
                <span className="text-slate-400">
                  {exStat ? `${exStat.count} (${fmtUsd(exStat.totalUsd)})` : st}
                </span>
              </div>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex rounded-lg border border-slate-800 bg-[#040B1A] p-0.5 text-xs">
            <button
              type="button"
              onClick={() => setScope('ALL')}
              className={`rounded-md px-3 py-1.5 font-semibold cursor-pointer ${
                scope === 'ALL' ? 'bg-blue-600 text-white' : 'text-slate-400 hover:text-white'
              }`}
            >
              All Market Pairs
            </button>
            <button
              type="button"
              onClick={() => setScope('SYMBOL')}
              className={`rounded-md px-3 py-1.5 font-semibold cursor-pointer ${
                scope === 'SYMBOL' ? 'bg-blue-600 text-white' : 'text-slate-400 hover:text-white'
              }`}
            >
              {symbol} Only
            </button>
          </div>

          <select
            value={exchangeFilter}
            onChange={(e) => setExchangeFilter(e.target.value as typeof exchangeFilter)}
            className="rounded-lg border border-slate-700 bg-[#040B1A] px-3 py-1.5 text-xs text-slate-200 focus:border-cyan-500 focus:outline-none"
          >
            <option value="all">All Liquidation Feeds</option>
            <option value="binance">Binance !forceOrder</option>
            <option value="bybit">Bybit allLiquidation</option>
            <option value="okx">OKX SWAP Liquidations</option>
          </select>

          <button
            type="button"
            onClick={() => void fetchFeed()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-[#040B1A] px-3 py-1.5 text-xs text-slate-300 hover:text-white cursor-pointer"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin text-cyan-400' : ''}`} />
            Refresh
          </button>
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-500/40 bg-rose-950/40 px-4 py-3 text-sm text-rose-200">
          {error}
        </div>
      )}

      {/* Live Forced Liquidations Tape */}
      <div className="rounded-xl border border-slate-800/90 bg-[#061024] overflow-hidden">
        <div className="flex items-center justify-between border-b border-slate-800/90 bg-[#08152E] px-4 py-3">
          <div className="flex items-center gap-2">
            <Flame className="h-4 w-4 text-rose-400" />
            <h3 className="font-display text-[15px] font-bold uppercase tracking-wide text-white">
              Live Forced Futures Liquidations Tape ({events.length})
            </h3>
          </div>
          <span className="text-xs text-slate-400">
            Persisted in SQLite warehouse · 30-day rolling retention
          </span>
        </div>

        <div className="max-h-[540px] overflow-auto">
          <table className="w-full text-left font-mono-tabular text-[13px]">
            <thead className="sticky top-0 bg-[#050D1E] text-xs uppercase tracking-wider text-slate-400">
              <tr>
                <th className="px-4 py-2.5">Time</th>
                <th className="px-3 py-2.5">Exchange</th>
                <th className="px-3 py-2.5">Contract</th>
                <th className="px-3 py-2.5">Position Liquidated</th>
                <th className="px-3 py-2.5 text-right">Price</th>
                <th className="px-3 py-2.5 text-right">Size (Base)</th>
                <th className="px-4 py-2.5 text-right">Notional (USD)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/50">
              {events.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-12 text-center text-sm text-slate-400">
                    {loading
                      ? 'Connecting to Binance, Bybit & OKX liquidation streams...'
                      : 'No forced liquidation orders captured for this filter yet. Live WebSockets remain listening.'}
                  </td>
                </tr>
              ) : (
                events.map((ev) => {
                  const isLong = ev.side === 'long';
                  return (
                    <tr
                      key={ev.id}
                      onClick={() => onSelectSymbol?.(ev.symbol)}
                      className={`hover:bg-slate-800/45 transition ${
                        onSelectSymbol ? 'cursor-pointer' : ''
                      } ${ev.isWhale ? 'bg-amber-950/15' : ''}`}
                    >
                      <td className="px-4 py-2 text-slate-400 whitespace-nowrap">
                        {new Date(ev.timestamp).toLocaleTimeString()}
                      </td>
                      <td className="px-3 py-2 uppercase font-semibold text-slate-200">
                        {ev.exchange}
                      </td>
                      <td className="px-3 py-2 font-bold text-white">{ev.symbol}</td>
                      <td
                        className={`px-3 py-2 font-bold uppercase ${
                          isLong ? 'text-rose-400' : 'text-emerald-400'
                        }`}
                      >
                        {isLong ? 'Long Liquidated' : 'Short Liquidated'}
                      </td>
                      <td className="px-3 py-2 text-right text-slate-100">${fmtPrice(ev.price)}</td>
                      <td className="px-3 py-2 text-right text-slate-300">{ev.baseQty.toFixed(3)}</td>
                      <td
                        className={`px-4 py-2 text-right font-bold ${
                          ev.isWhale ? 'text-amber-300' : 'text-slate-100'
                        }`}
                      >
                        {fmtUsd(ev.usdValue)}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
