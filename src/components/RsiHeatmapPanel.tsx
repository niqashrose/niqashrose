import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Building2,
  ChevronDown,
  Clock,
  Flame,
  RefreshCw,
  Search,
  SlidersHorizontal,
  Thermometer,
} from 'lucide-react';
import type {
  ExchangeId,
  KlineInterval,
  MarketTickerItem,
  RsiCondition,
  RsiHeatmapItem,
  RsiHeatmapResponse,
} from '../types/market';
import { TradeWithRoseLoader } from './TradeWithRoseLoader';

interface RsiHeatmapPanelProps {
  futuresTickers: MarketTickerItem[];
  period?: number;
  overbought?: number;
  oversold?: number;
  defaultTimeframe?: KlineInterval;
  availableTimeframes?: KlineInterval[];
  coinCount?: number;
  refreshSeconds?: number;
  activePair: string;
  activeExchangeId: string;
  onSelectToken: (item: RsiHeatmapItem) => void;
}

const REQUIRED_RSI_TIMEFRAMES: KlineInterval[] = ['5m', '15m', '1h', '4h', '1d'];

const EXCHANGES: Array<{ id: 'all' | ExchangeId; label: string }> = [
  { id: 'all', label: 'All Futures' },
  { id: 'binance', label: 'Binance' },
  { id: 'bybit', label: 'Bybit' },
  { id: 'okx', label: 'OKX' },
  { id: 'mexc', label: 'MEXC' },
];

function formatPrice(val: number): string {
  if (!Number.isFinite(val)) return '—';
  if (val >= 1000) return `$${val.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  if (val >= 1) return `$${val.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 4 })}`;
  return `$${val.toLocaleString(undefined, { minimumFractionDigits: 4, maximumFractionDigits: 6 })}`;
}

function getRsiStyle(condition: RsiCondition): {
  card: string;
  valueText: string;
  badgeText: string;
  badgeClass: string;
} {
  switch (condition) {
    case 'overbought':
      return {
        card: 'border-rose-400/80 bg-gradient-to-br from-rose-500/28 via-rose-950/65 to-[#160613] shadow-[0_0_16px_rgba(244,63,94,0.24)]',
        valueText: 'text-rose-200',
        badgeText: 'OB',
        badgeClass: 'bg-rose-500/30 text-rose-200 border border-rose-400/50',
      };
    case 'bullish':
      return {
        card: 'border-amber-500/45 bg-gradient-to-br from-amber-500/18 via-[#171122] to-[#0A1022]',
        valueText: 'text-amber-200',
        badgeText: 'HIGH',
        badgeClass: 'bg-amber-500/20 text-amber-200 border border-amber-400/35',
      };
    case 'oversold':
      return {
        card: 'border-emerald-400/85 bg-gradient-to-br from-emerald-500/30 via-emerald-950/60 to-[#041A18] shadow-[0_0_16px_rgba(16,185,129,0.26)]',
        valueText: 'text-emerald-200',
        badgeText: 'OS',
        badgeClass: 'bg-emerald-500/30 text-emerald-200 border border-emerald-400/50',
      };
    case 'bearish':
      return {
        card: 'border-cyan-500/40 bg-gradient-to-br from-cyan-500/16 via-[#071A2F] to-[#071022]',
        valueText: 'text-cyan-200',
        badgeText: 'LOW',
        badgeClass: 'bg-cyan-500/20 text-cyan-200 border border-cyan-400/35',
      };
    case 'unavailable':
      return {
        card: 'border-slate-800/80 bg-[#070E1F]/80 opacity-80',
        valueText: 'text-slate-500',
        badgeText: 'N/A',
        badgeClass: 'bg-slate-900 text-slate-400 border border-slate-700',
      };
    case 'neutral':
    default:
      return {
        card: 'border-slate-700/80 bg-gradient-to-br from-slate-800/45 to-[#071022]',
        valueText: 'text-slate-100',
        badgeText: 'MID',
        badgeClass: 'bg-slate-800 text-slate-300 border border-slate-700',
      };
  }
}

export function RsiHeatmapPanel({
  futuresTickers,
  period = 14,
  overbought = 70,
  oversold = 30,
  defaultTimeframe = '1h',
  availableTimeframes,
  coinCount = 28,
  refreshSeconds = 20,
  activePair,
  activeExchangeId,
  onSelectToken,
}: RsiHeatmapPanelProps) {
  const safeTimeframes = useMemo(() => {
    const merged = new Set<KlineInterval>(REQUIRED_RSI_TIMEFRAMES);
    if (availableTimeframes) {
      availableTimeframes.forEach((tf) => {
        if (REQUIRED_RSI_TIMEFRAMES.includes(tf)) merged.add(tf);
      });
    }
    return REQUIRED_RSI_TIMEFRAMES.filter((tf) => merged.has(tf));
  }, [availableTimeframes]);

  const [exchangeFilter, setExchangeFilter] = useState<'all' | ExchangeId>('all');
  const [timeframe, setTimeframe] = useState<KlineInterval>(
    safeTimeframes.includes(defaultTimeframe) ? defaultTimeframe : '1h',
  );
  const [filterMode, setFilterMode] = useState<'all' | 'overbought' | 'oversold'>('all');
  const [sortBy, setSortBy] = useState<'rsiDesc' | 'rsiAsc' | 'volume'>('rsiDesc');
  const [searchQuery, setSearchQuery] = useState('');
  const [data, setData] = useState<RsiHeatmapResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [openMenu, setOpenMenu] = useState<'timeframe' | 'exchange' | 'settings' | null>(null);
  const menusRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!openMenu) return;
    const onMouseDown = (e: MouseEvent) => {
      if (menusRef.current && !menusRef.current.contains(e.target as Node)) {
        setOpenMenu(null);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpenMenu(null);
    };
    document.addEventListener('mousedown', onMouseDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onMouseDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [openMenu]);

  const fetchHeatmap = useCallback(async () => {
    try {
      const qs = new URLSearchParams({
        exchange: exchangeFilter,
        timeframe,
        period: String(period),
        overbought: String(overbought),
        oversold: String(oversold),
        limit: String(coinCount),
      });
      const resp = await fetch(`/api/market/rsi-heatmap?${qs.toString()}`);
      const json = (await resp.json()) as RsiHeatmapResponse;
      if (!resp.ok || json.status === 'unavailable') {
        setError(json.error || 'Futures RSI candle stream temporarily disconnected.');
        if (json.items?.length > 0) setData(json);
      } else {
        setData(json);
        setError(json.error || null);
      }
      setLoading(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to reach live Futures RSI endpoint.');
      setLoading(false);
    }
  }, [exchangeFilter, timeframe, period, overbought, oversold, coinCount]);

  useEffect(() => {
    setLoading(true);
    fetchHeatmap();
    const intervalMs = Math.min(Math.max(refreshSeconds, 10), 120) * 1000;
    const timer = window.setInterval(fetchHeatmap, intervalMs);
    return () => window.clearInterval(timer);
  }, [fetchHeatmap, refreshSeconds]);

  // Overlay latest Futures WebSocket prices onto candle-computed RSI items (strictly Futures-only)
  const liveFuturesMap = useMemo(() => {
    const map = new Map<string, MarketTickerItem>();
    for (const t of futuresTickers) {
      if (t.marketType === 'futures') {
        map.set(`${t.exchangeId}:${t.pair}`, t);
      }
    }
    return map;
  }, [futuresTickers]);

  const enrichedItems = useMemo(() => {
    if (!data?.items) return [];
    const q = searchQuery.trim().toLowerCase();
    let list = data.items
      .filter((item) => item.marketType === 'futures')
      .map((item) => {
        const live = liveFuturesMap.get(`${item.exchangeId}:${item.pair}`);
        return live
          ? {
              ...item,
              lastPrice: live.lastPrice,
              change24h: live.change24h,
              volume24hUsd: live.volume24hUsd,
            }
          : item;
      });

    if (q) {
      list = list.filter((it) =>
        `${it.symbol} ${it.pair} ${it.exchange}`.toLowerCase().includes(q),
      );
    }

    if (filterMode === 'overbought') {
      list = list.filter((it) => it.rsi !== null && it.rsi >= overbought);
    } else if (filterMode === 'oversold') {
      list = list.filter((it) => it.rsi !== null && it.rsi <= oversold);
    }

    if (sortBy === 'rsiDesc') {
      list = [...list].sort((a, b) => (b.rsi ?? -1) - (a.rsi ?? -1));
    } else if (sortBy === 'rsiAsc') {
      list = [...list].sort((a, b) => (a.rsi ?? 999) - (b.rsi ?? 999));
    } else {
      list = [...list].sort((a, b) => b.volume24hUsd - a.volume24hUsd);
    }

    return list;
  }, [data, liveFuturesMap, searchQuery, filterMode, sortBy, overbought, oversold]);

  const overboughtCount = useMemo(
    () => (data?.items || []).filter((i) => i.rsi !== null && i.rsi >= overbought).length,
    [data, overbought],
  );
  const oversoldCount = useMemo(
    () => (data?.items || []).filter((i) => i.rsi !== null && i.rsi <= oversold).length,
    [data, oversold],
  );

  return (
    <section
      id="futures-rsi-heatmap-section"
      aria-label="Real-Time Futures RSI Heatmap"
      className="flex flex-col w-full h-[560px] sm:h-[1300px] lg:h-[1340px] rounded-2xl border border-cyan-500/20 bg-[#0A1328]/95 overflow-visible shadow-xl shadow-blue-950/30"
    >
      {/* Header & Compact Icon Dropdown Controls */}
      <div className="relative z-20 shrink-0 rounded-t-2xl border-b border-slate-800/90 px-3 py-2.5 sm:px-5 sm:py-3.5 space-y-2 sm:space-y-2.5 bg-[#081022]">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="space-y-0.5">
            <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
              <Thermometer className="h-4 w-4 text-cyan-300 shrink-0" />
              <h2 className="font-display text-base sm:text-xl font-bold text-white">
                RSI({period}) Heatmap — Futures Live Candle Data
              </h2>
              <span className="text-[11px] sm:text-xs font-mono-tabular text-cyan-300">
                {error ? 'DEGRADED' : 'LIVE OHLCV'} · USDT-PERP ONLY
              </span>
            </div>
            <p className="text-[11.5px] sm:text-sm text-slate-400">
              Wilder&apos;s RSI({period}) computed from live Futures candlestick closes · Click tile to open Futures chart
            </p>
          </div>

          <div ref={menusRef} className="flex flex-wrap items-center gap-1.5 text-xs">
            {/* Time frame Icon Dropdown */}
            <div className="relative">
              <button
                type="button"
                aria-label="RSI Time frame"
                aria-expanded={openMenu === 'timeframe'}
                onClick={() => setOpenMenu((m) => (m === 'timeframe' ? null : 'timeframe'))}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 font-semibold cursor-pointer transition-colors ${
                  openMenu === 'timeframe'
                    ? 'border-cyan-400/70 bg-[#050B18] text-white'
                    : 'border-slate-700 bg-[#050B18] text-slate-200 hover:border-cyan-400/60'
                }`}
              >
                <Clock className="h-3.5 w-3.5 text-cyan-300" />
                <span>Time frame</span>
                <span className="rounded bg-slate-900 px-1.5 py-0.5 text-[11px] font-mono-tabular uppercase text-cyan-300 border border-slate-700">
                  {timeframe === '1h' ? '1H' : timeframe === '4h' ? '4H' : timeframe === '1d' ? '1D' : timeframe}
                </span>
                <ChevronDown className="h-3.5 w-3.5 text-slate-400" />
              </button>

              {openMenu === 'timeframe' && (
                <div className="absolute left-0 sm:left-auto sm:right-0 top-full z-50 mt-2 w-40 rounded-xl border border-slate-700 bg-[#081022] p-1.5 shadow-2xl">
                  <div className="px-2 py-1 text-[10px] font-bold uppercase tracking-wider text-slate-400 border-b border-slate-800 mb-1">
                    Time frame
                  </div>
                  <div className="flex flex-col gap-0.5">
                    {safeTimeframes.map((tf) => (
                      <button
                        key={tf}
                        type="button"
                        onClick={() => {
                          setTimeframe(tf);
                          setOpenMenu(null);
                        }}
                        className={`flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-xs font-mono-tabular font-semibold uppercase cursor-pointer transition-colors ${
                          timeframe === tf
                            ? 'bg-cyan-500/15 text-cyan-200 border border-cyan-400/40'
                            : 'border border-transparent text-slate-300 hover:bg-slate-800/80 hover:text-white'
                        }`}
                      >
                        <span>{tf === '1h' ? '1H' : tf === '4h' ? '4H' : tf === '1d' ? '1D' : tf}</span>
                        {timeframe === tf && <span className="h-1.5 w-1.5 rounded-full bg-cyan-400" />}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Exchange Icon Dropdown */}
            <div className="relative">
              <button
                type="button"
                aria-label="RSI Exchange"
                aria-expanded={openMenu === 'exchange'}
                onClick={() => setOpenMenu((m) => (m === 'exchange' ? null : 'exchange'))}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 font-semibold cursor-pointer transition-colors ${
                  openMenu === 'exchange'
                    ? 'border-cyan-400/70 bg-[#050B18] text-white'
                    : 'border-slate-700 bg-[#050B18] text-slate-200 hover:border-cyan-400/60'
                }`}
              >
                <Building2 className="h-3.5 w-3.5 text-cyan-300" />
                <span>Exchange</span>
                <span className="rounded bg-slate-900 px-1.5 py-0.5 text-[11px] font-mono-tabular text-cyan-300 border border-slate-700">
                  {exchangeFilter === 'all'
                    ? 'All'
                    : EXCHANGES.find((e) => e.id === exchangeFilter)?.label || exchangeFilter}
                </span>
                <ChevronDown className="h-3.5 w-3.5 text-slate-400" />
              </button>

              {openMenu === 'exchange' && (
                <div className="absolute left-0 sm:left-auto sm:right-0 top-full z-50 mt-2 w-44 rounded-xl border border-slate-700 bg-[#081022] p-1.5 shadow-2xl">
                  <div className="px-2 py-1 text-[10px] font-bold uppercase tracking-wider text-slate-400 border-b border-slate-800 mb-1">
                    Exchange
                  </div>
                  <div className="flex flex-col gap-0.5">
                    {EXCHANGES.map((ex) => (
                      <button
                        key={ex.id}
                        type="button"
                        onClick={() => {
                          setExchangeFilter(ex.id);
                          setOpenMenu(null);
                        }}
                        className={`flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-xs font-semibold cursor-pointer transition-colors ${
                          exchangeFilter === ex.id
                            ? 'bg-cyan-500/15 text-cyan-200 border border-cyan-400/40'
                            : 'border border-transparent text-slate-300 hover:bg-slate-800/80 hover:text-white'
                        }`}
                      >
                        <span>{ex.label}</span>
                        {exchangeFilter === ex.id && <span className="h-1.5 w-1.5 rounded-full bg-cyan-400" />}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Setting / Filter Icon Dropdown */}
            <div className="relative">
              <button
                type="button"
                aria-label="RSI Settings"
                aria-expanded={openMenu === 'settings'}
                onClick={() => setOpenMenu((m) => (m === 'settings' ? null : 'settings'))}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 font-semibold cursor-pointer transition-colors ${
                  openMenu === 'settings'
                    ? 'border-cyan-400/70 bg-[#050B18] text-white'
                    : 'border-slate-700 bg-[#050B18] text-slate-200 hover:border-cyan-400/60'
                }`}
              >
                <SlidersHorizontal className="h-3.5 w-3.5 text-cyan-300" />
                <span>Setting</span>
                <ChevronDown className="h-3.5 w-3.5 text-slate-400" />
              </button>

              {openMenu === 'settings' && (
                <div className="fixed inset-x-3 top-24 sm:inset-auto sm:absolute sm:right-0 sm:top-full z-50 sm:mt-2 sm:w-64 rounded-xl border border-slate-700 bg-[#081022] p-3 shadow-2xl space-y-3">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400 border-b border-slate-800 pb-1.5">
                    RSI Filter &amp; Sort
                  </div>

                  <div className="relative">
                    <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                    <input
                      type="search"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Search Futures RSI..."
                      aria-label="Search Futures RSI tokens"
                      className="w-full rounded-lg border border-slate-700 bg-[#050B18] pl-8 pr-2.5 py-1.5 text-xs text-white placeholder-slate-500 focus:border-cyan-400 focus:outline-none"
                    />
                  </div>

                  <div className="space-y-1">
                    <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                      Condition
                    </div>
                    <div className="grid grid-cols-3 gap-1">
                      {(
                        [
                          ['all', 'All'],
                          ['overbought', `OB >${overbought}`],
                          ['oversold', `OS <${oversold}`],
                        ] as const
                      ).map(([id, label]) => (
                        <button
                          key={id}
                          type="button"
                          onClick={() => setFilterMode(id)}
                          className={`rounded-md px-2 py-1.5 text-[11px] font-semibold cursor-pointer border transition-colors ${
                            filterMode === id
                              ? 'border-cyan-400/50 bg-cyan-500/15 text-cyan-200'
                              : 'border-slate-800 bg-[#050B18] text-slate-300 hover:text-white'
                          }`}
                        >
                          {label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-1">
                    <label
                      htmlFor="rsi-sort-select"
                      className="block text-[10px] font-semibold uppercase tracking-wider text-slate-400"
                    >
                      Sort By
                    </label>
                    <select
                      id="rsi-sort-select"
                      value={sortBy}
                      onChange={(e) => setSortBy(e.target.value as 'rsiDesc' | 'rsiAsc' | 'volume')}
                      aria-label="Sort Futures RSI Heatmap"
                      className="w-full rounded-lg border border-slate-700 bg-[#050B18] px-2.5 py-1.5 text-xs text-slate-200 focus:border-cyan-400 focus:outline-none"
                    >
                      <option value="rsiDesc">Highest RSI</option>
                      <option value="rsiAsc">Lowest RSI</option>
                      <option value="volume">24h Volume</option>
                    </select>
                  </div>
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={fetchHeatmap}
              title="Refresh Futures RSI"
              aria-label="Refresh Futures RSI"
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-700 bg-[#050B18] text-slate-200 hover:border-cyan-400 cursor-pointer"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin text-cyan-300' : ''}`} />
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 text-xs font-mono-tabular">
          <span className="inline-flex items-center gap-1 text-rose-300">
            <Flame className="h-3.5 w-3.5 text-rose-400" />
            Overbought (&gt;{overbought}): {overboughtCount}
          </span>
          <span className="text-slate-600">·</span>
          <span className="text-emerald-300">
            Oversold (&lt;{oversold}): {oversoldCount}
          </span>
        </div>
      </div>

      {/* Heatmap Grid Stage (outer dimensions matched identically to Crypto Bubble window) */}
      <div className="relative flex-1 min-h-0 overflow-y-auto rounded-b-2xl bg-[#030712]/80 p-2.5 sm:p-5">
        {loading && !data ? (
          <div className="flex h-full min-h-[360px] sm:min-h-[520px] items-center justify-center">
            <TradeWithRoseLoader
              size="sm"
              message={`Computing live ${timeframe.toUpperCase()} Wilder RSI(${period}) from Futures candles...`}
            />
          </div>
        ) : error && (!data || enrichedItems.length === 0) ? (
          <div className="flex h-full min-h-[360px] sm:min-h-[520px] flex-col items-center justify-center gap-2 p-6 text-center">
            <AlertTriangle className="h-6 w-6 text-amber-400" />
            <div className="text-base font-semibold text-amber-200">
              Futures RSI Candle Stream Unavailable
            </div>
            <p className="max-w-md text-sm text-slate-400">{error}</p>
          </div>
        ) : enrichedItems.length === 0 ? (
          <div className="flex h-full min-h-[360px] sm:min-h-[520px] flex-col items-center justify-center gap-2 text-center text-sm text-slate-400">
            <span>No Futures contracts match your current filter on {timeframe.toUpperCase()}.</span>
            <button
              type="button"
              onClick={() => {
                setFilterMode('all');
                setSearchQuery('');
              }}
              className="rounded-lg border border-cyan-500/40 px-3.5 py-1.5 text-sm text-cyan-300 hover:bg-cyan-500/10 cursor-pointer"
            >
              Show All Futures Contracts
            </button>
          </div>
        ) : (
          <div
            className={
              timeframe === '1h'
                ? 'grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-2 gap-2 sm:gap-3.5'
                : 'grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-4 xl:grid-cols-3 2xl:grid-cols-4 gap-2 sm:gap-2.5'
            }
          >
            {enrichedItems.map((item) => {
              const style = getRsiStyle(item.condition);
              const isSelected =
                item.pair === activePair && item.exchangeId === activeExchangeId;
              const up = item.change24h >= 0;
              const is1h = timeframe === '1h';

              return (
                <button
                  key={`${item.exchangeId}:${item.pair}`}
                  type="button"
                  onClick={() => onSelectToken(item)}
                  className={`group relative flex flex-col justify-between border text-left transition-all hover:scale-[1.02] cursor-pointer ${style.card} ${
                    is1h
                      ? 'rounded-xl sm:rounded-2xl p-3 sm:p-5 min-h-[128px] sm:min-h-[184px]'
                      : 'rounded-xl p-2.5 sm:p-4 min-h-[116px] sm:min-h-[136px]'
                  } ${isSelected ? 'ring-2 ring-cyan-400' : ''}`}
                >
                  <div className="flex items-start justify-between gap-1.5 sm:gap-2">
                    <div className="min-w-0">
                      <div
                        className={`font-display font-bold text-white group-hover:text-cyan-200 truncate ${
                          is1h ? 'text-base sm:text-xl' : 'text-sm sm:text-base'
                        }`}
                      >
                        {item.symbol}
                      </div>
                      <div
                        className={`font-medium text-amber-300/90 truncate ${
                          is1h ? 'text-[11px] sm:text-sm' : 'text-[11px] sm:text-xs'
                        }`}
                      >
                        {item.exchange} PERP
                      </div>
                      <div
                        className={`font-mono-tabular text-slate-400 mt-0.5 truncate ${
                          is1h ? 'text-xs sm:text-sm' : 'text-[11px] sm:text-xs'
                        }`}
                      >
                        {formatPrice(item.lastPrice)}
                      </div>
                    </div>
                    <span
                      className={`shrink-0 rounded font-mono-tabular font-bold tracking-wide ${
                        is1h ? 'px-1.5 py-0.5 sm:px-2.5 sm:py-1 text-[10px] sm:text-xs' : 'px-1.5 py-0.5 sm:px-2 text-[10px] sm:text-xs'
                      } ${style.badgeClass}`}
                    >
                      {style.badgeText}
                    </span>
                  </div>

                  <div className={`${is1h ? 'mt-3 sm:mt-5' : 'mt-2.5 sm:mt-3'} flex items-end justify-between gap-1.5 sm:gap-2`}>
                    <div>
                      <div
                        className="uppercase tracking-wider text-slate-400 text-[10px] sm:text-xs"
                      >
                        RSI ({period})
                      </div>
                      <div
                        className={`font-mono-tabular font-extrabold leading-tight ${
                          is1h ? 'text-2xl sm:text-[2rem]' : 'text-lg sm:text-xl'
                        } ${style.valueText}`}
                      >
                        {item.rsi !== null ? item.rsi.toFixed(1) : 'Unavailable'}
                      </div>
                    </div>
                    <div
                      className={`font-mono-tabular font-semibold ${
                        is1h ? 'text-xs sm:text-lg' : 'text-[11px] sm:text-sm'
                      } ${up ? 'text-emerald-300' : 'text-rose-300'}`}
                    >
                      {up ? '+' : ''}
                      {item.change24h.toFixed(1)}%
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Legend & Synchronization Footer */}
      <div className="border-t border-slate-800/80 bg-[#060E20] px-4 py-2 text-xs flex flex-wrap items-center justify-between gap-2 text-slate-400">
        <div className="flex flex-wrap items-center gap-3">
          <span className="inline-flex items-center gap-1">
            <span className="h-2 w-2 rounded-sm bg-emerald-400" />
            &lt;{oversold} Oversold (OS)
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="h-2 w-2 rounded-sm bg-slate-500" />
            30–70 Neutral
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="h-2 w-2 rounded-sm bg-rose-400" />
            &gt;{overbought} Overbought (OB)
          </span>
          <span className="text-slate-500">· Live Futures OHLCV Candles Only</span>
        </div>
        <span className="font-mono-tabular text-xs text-slate-500">
          {data?.updatedAt
            ? `Synced ${new Date(data.updatedAt).toLocaleTimeString()}`
            : 'Computing Futures RSI...'}
        </span>
      </div>
    </section>
  );
}
