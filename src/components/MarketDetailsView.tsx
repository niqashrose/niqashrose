import { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  ArrowLeft,
  Maximize2,
  Minimize2,
  SlidersHorizontal,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import {
  ALL_KLINE_INTERVALS,
  type KlineInterval,
  type MarketCategory,
  type MarketTickerItem,
} from '../types/market';
import { useSite } from '../context/SiteContext';
import { TradingViewWidget } from './TradingViewWidget';
import { ProCryptoChart } from './ProCryptoChart';
import { IndicatorSelectorPanel } from './IndicatorSelectorPanel';
import { TradeWithRoseLoader } from './TradeWithRoseLoader';
import {
  buildDefaultIndicatorsFromCms,
  loadUserChartPreferences,
  saveUserChartPreferences,
} from '../lib/chartPreferences';
import type { IndicatorSettingsMap } from '../types/indicators';

function formatPrice(val: number | null): string {
  if (val === null || !Number.isFinite(val)) return '—';
  if (val >= 1000) return `$${val.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  if (val >= 1) return `$${val.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 4 })}`;
  return `$${val.toLocaleString(undefined, { minimumFractionDigits: 4, maximumFractionDigits: 6 })}`;
}

function formatUsdCompact(val: number | null): string {
  if (val === null || !Number.isFinite(val) || val <= 0) return '—';
  if (val >= 1e9) return `$${(val / 1e9).toFixed(2)}B`;
  if (val >= 1e6) return `$${(val / 1e6).toFixed(2)}M`;
  return `$${(val / 1e3).toFixed(1)}K`;
}

export function MarketDetailsView({
  baseSymbol,
  initialMarketType,
  liveTickers,
  onBack,
}: {
  baseSymbol: string;
  initialMarketType: MarketCategory;
  liveTickers: MarketTickerItem[];
  onBack: () => void;
}) {
  const { config, setIsChartFullscreen } = useSite();
  const initialPrefs = useMemo(
    () => loadUserChartPreferences(config.liveMarket),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );

  const [fetchedSpot, setFetchedSpot] = useState<MarketTickerItem[]>([]);
  const [fetchedFutures, setFetchedFutures] = useState<MarketTickerItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [chartEngine, setChartEngine] = useState<'pro' | 'tradingview'>(initialPrefs.chartEngine);
  const [interval, setInterval] = useState<KlineInterval>(initialPrefs.interval);
  const [indicators, setIndicators] = useState<IndicatorSettingsMap>(initialPrefs.indicators);
  const [showWatermarkLogo, setShowWatermarkLogo] = useState<boolean>(
    initialPrefs.showWatermarkLogo !== false,
  );
  const [fullscreen, setFullscreen] = useState(false);
  const [showFsIndicators, setShowFsIndicators] = useState(false);

  const allowFullscreen = config.liveMarket.enableChartFullscreen !== false;
  const chartHeightPx = Math.min(Math.max(Math.min(config.liveMarket.chartHeightPx ?? 880, 960), 680), 960);

  useEffect(() => {
    if (!allowFullscreen && fullscreen) {
      setFullscreen(false);
    }
  }, [allowFullscreen, fullscreen]);

  useEffect(() => {
    setIsChartFullscreen(fullscreen);
    if (!fullscreen) {
      setShowFsIndicators(false);
      return;
    }
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setFullscreen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
      setIsChartFullscreen(false);
    };
  }, [fullscreen, setIsChartFullscreen]);

  // Merge live WebSocket tickers over fetched details so details stay genuinely real-time
  const liveMap = new Map(liveTickers.map((t) => [t.id, t]));
  const spotList = fetchedSpot.map((t) => liveMap.get(t.id) || t);
  const futuresList = fetchedFutures.map((t) => liveMap.get(t.id) || t);

  const [selectedTickerId, setSelectedTickerId] = useState<string>('');

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    fetch(`/api/market/details/${encodeURIComponent(baseSymbol)}`)
      .then((r) => r.json())
      .then((data: { spotMarkets?: MarketTickerItem[]; futuresMarkets?: MarketTickerItem[] }) => {
        if (cancelled) return;
        const s = Array.isArray(data.spotMarkets) ? data.spotMarkets : [];
        const f = Array.isArray(data.futuresMarkets) ? data.futuresMarkets : [];
        setFetchedSpot(s);
        setFetchedFutures(f);

        const defaultList = initialMarketType === 'futures' && f.length > 0 ? f : s.length > 0 ? s : f;
        if (defaultList.length > 0) {
          setSelectedTickerId(defaultList[0].id);
        }
        setLoading(false);
      })
      .catch(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [baseSymbol, initialMarketType]);

  const allMarkets = [...spotList, ...futuresList];
  const selectedMarket =
    allMarkets.find((m) => m.id === selectedTickerId) || allMarkets[0] || null;

  useEffect(() => {
    if (!selectedMarket) return;
    saveUserChartPreferences({
      interval,
      exchangeId: selectedMarket.exchangeId,
      marketType: selectedMarket.marketType,
      pair: selectedMarket.pair,
      chartEngine,
      showWatermarkLogo,
      indicators,
    });
  }, [interval, selectedMarket, chartEngine, showWatermarkLogo, indicators]);

  return (
    <div className="dm-coinglass-theme space-y-5 sm:space-y-8 rounded-2xl p-2 sm:p-4">
      {/* Header Navigation */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4 border-b border-slate-800 pb-4 sm:pb-6">
        <div className="space-y-1.5 sm:space-y-2.5">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-2 text-xs sm:text-sm font-semibold text-cyan-300 hover:text-cyan-200 cursor-pointer"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Back to All Live Markets</span>
          </button>
          <div className="flex flex-wrap items-baseline gap-2 sm:gap-3">
            <h1 className="font-display text-2xl sm:text-5xl font-bold text-white">
              {baseSymbol} Market Details
            </h1>
            {selectedMarket && (
              <span className="text-xs sm:text-sm font-mono-tabular text-amber-300">
                Viewing {selectedMarket.exchange} · {selectedMarket.contractType} · {selectedMarket.pair}
              </span>
            )}
          </div>
        </div>

        {selectedMarket && (
          <div className="flex flex-wrap items-center justify-between sm:justify-start gap-4 sm:gap-6 rounded-xl border border-slate-800 bg-[#0A1328] px-3.5 py-2.5 sm:px-5 sm:py-3.5">
            <div>
              <div className="text-[11px] sm:text-sm text-slate-400">
                {selectedMarket.exchange} {selectedMarket.contractType} Price
              </div>
              <div className="font-mono-tabular text-xl sm:text-3xl font-bold text-white">
                {formatPrice(selectedMarket.lastPrice)}
              </div>
            </div>
            <div>
              <div className="text-xs sm:text-sm text-slate-400">24h Change</div>
              <div
                className={`inline-flex items-center gap-1 font-mono-tabular text-base font-semibold ${
                  selectedMarket.change24h >= 0 ? 'text-emerald-400' : 'text-rose-400'
                }`}
              >
                {selectedMarket.change24h >= 0 ? (
                  <TrendingUp className="h-4 w-4" />
                ) : (
                  <TrendingDown className="h-4 w-4" />
                )}
                <span>
                  {selectedMarket.change24h >= 0 ? '+' : ''}
                  {selectedMarket.change24h.toFixed(2)}%
                </span>
              </div>
            </div>
            <div className="hidden sm:block">
              <div className="text-xs sm:text-sm text-slate-400">Data Source</div>
              <div className="text-sm font-medium text-cyan-300">
                {selectedMarket.isLiveWs ? `${selectedMarket.exchange} WebSocket` : `${selectedMarket.exchange} REST`}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* 24h Selected Contract Stats Grid */}
      {selectedMarket && (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2 sm:gap-3">
          <div className="rounded-xl border border-slate-800 bg-[#0A1328] p-3 sm:p-4">
            <div className="text-[11px] sm:text-sm text-slate-400">24h High</div>
            <div className="mt-1 font-mono-tabular text-sm sm:text-lg font-semibold text-emerald-300">
              {formatPrice(selectedMarket.high24h)}
            </div>
          </div>
          <div className="rounded-xl border border-slate-800 bg-[#0A1328] p-3 sm:p-4">
            <div className="text-[11px] sm:text-sm text-slate-400">24h Low</div>
            <div className="mt-1 font-mono-tabular text-sm sm:text-lg font-semibold text-rose-300">
              {formatPrice(selectedMarket.low24h)}
            </div>
          </div>
          <div className="rounded-xl border border-slate-800 bg-[#0A1328] p-4">
            <div className="text-xs sm:text-sm text-slate-400">24h Volume</div>
            <div className="mt-1 font-mono-tabular text-base sm:text-lg font-semibold text-white">
              {formatUsdCompact(selectedMarket.volume24hUsd)}
            </div>
          </div>
          <div className="rounded-xl border border-slate-800 bg-[#0A1328] p-4">
            <div className="text-xs sm:text-sm text-slate-400">
              {selectedMarket.marketType === 'futures' ? 'Mark Price' : 'Best Bid'}
            </div>
            <div className="mt-1 font-mono-tabular text-base sm:text-lg font-semibold text-white">
              {selectedMarket.marketType === 'futures'
                ? formatPrice(selectedMarket.markPrice)
                : formatPrice(selectedMarket.bidPrice)}
            </div>
          </div>
          <div className="rounded-xl border border-slate-800 bg-[#0A1328] p-4">
            <div className="text-xs sm:text-sm text-slate-400">
              {selectedMarket.marketType === 'futures' ? 'Funding Rate' : 'Best Ask'}
            </div>
            <div className="mt-1 font-mono-tabular text-base sm:text-lg font-semibold text-amber-300">
              {selectedMarket.marketType === 'futures'
                ? selectedMarket.fundingRate !== null
                  ? `${(selectedMarket.fundingRate * 100).toFixed(4)}%`
                  : '—'
                : formatPrice(selectedMarket.askPrice)}
            </div>
          </div>
          <div className="rounded-xl border border-slate-800 bg-[#0A1328] p-4">
            <div className="text-xs sm:text-sm text-slate-400">Last Updated</div>
            <div className="mt-1 font-mono-tabular text-sm font-medium text-slate-200">
              {new Date(selectedMarket.updatedAt).toLocaleTimeString()}
            </div>
          </div>
        </div>
      )}

      {/* Interactive Chart Workspace + Full-Screen Portal */}
      {selectedMarket && (() => {
        const workspace = (
          <div
            role={fullscreen ? 'dialog' : undefined}
            aria-modal={fullscreen ? true : undefined}
            aria-label={fullscreen ? `${selectedMarket.displayPair} Full Screen Chart` : undefined}
            className={
              fullscreen
                ? 'fixed inset-0 z-50 flex h-screen w-screen flex-col gap-1.5 bg-[#0b1220] p-1 sm:p-2 overflow-hidden'
                : 'space-y-3'
            }
          >
            <div className="flex flex-col gap-2.5 rounded-xl border border-slate-800 bg-[#0A1328] p-3 sm:p-3.5 shrink-0">
              <div className="flex flex-wrap items-center justify-between gap-3">
                {/* Animated Strategy Header + Exchange / Spot-Futures selector */}
                <div className="space-y-2">
                  <div>
                    <div className="twr-strategy-title font-display text-lg sm:text-2xl lg:text-[2rem] font-extrabold tracking-[0.12em] uppercase leading-tight">
                      TRADE WITH ROSE TRADING STRATEGY
                    </div>
                    <div className="font-display text-lg sm:text-xl font-bold text-white">
                      {selectedMarket.displayPair}{' '}
                      <span className="text-xs sm:text-sm font-mono-tabular font-medium text-amber-300">
                        ({selectedMarket.exchange} · {selectedMarket.contractType})
                      </span>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    {allMarkets.map((m) => (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => setSelectedTickerId(m.id)}
                        className={`rounded-lg px-3 py-1.5 text-xs sm:text-sm font-medium cursor-pointer transition-colors ${
                          selectedMarket.id === m.id
                            ? 'bg-blue-600 text-white'
                            : 'border border-slate-800 bg-[#050B18] text-slate-300 hover:text-white'
                        }`}
                      >
                        {m.exchange} · {m.contractType}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setChartEngine((e) => (e === 'pro' ? 'tradingview' : 'pro'))}
                    className="rounded-lg border border-slate-700 bg-[#050B18] px-3 py-1.5 text-xs sm:text-sm font-medium text-cyan-300 hover:border-cyan-400 cursor-pointer whitespace-nowrap"
                  >
                    {chartEngine === 'pro' ? 'Switch to TradingView' : 'Switch to Pro Terminal'}
                  </button>

                  {fullscreen && chartEngine === 'pro' && (
                    <button
                      type="button"
                      onClick={() => setShowFsIndicators((v) => !v)}
                      className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs sm:text-sm font-medium cursor-pointer whitespace-nowrap ${
                        showFsIndicators
                          ? 'border-cyan-400 bg-cyan-500/20 text-cyan-200'
                          : 'border-slate-700 bg-[#050B18] text-slate-200 hover:border-cyan-400'
                      }`}
                    >
                      <SlidersHorizontal className="h-4 w-4" />
                      <span>Indicators</span>
                    </button>
                  )}

                  {allowFullscreen && (
                    <button
                      type="button"
                      onClick={() => setFullscreen((f) => !f)}
                      className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs sm:text-sm font-semibold cursor-pointer whitespace-nowrap ${
                        fullscreen
                          ? 'border-rose-400/60 bg-rose-500/15 text-rose-200 hover:bg-rose-500/25'
                          : 'border-slate-700 bg-[#050B18] text-white hover:border-cyan-400'
                      }`}
                    >
                      {fullscreen ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
                      <span>{fullscreen ? 'Exit Full Screen (Esc)' : 'Full Screen'}</span>
                    </button>
                  )}
                </div>
              </div>

              {/* All 12 Timeframes */}
              <div className="flex flex-nowrap sm:flex-wrap items-center gap-1 rounded-lg border border-slate-800 bg-[#050B18] p-1 w-full sm:w-auto sm:self-start overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                {ALL_KLINE_INTERVALS.map((iv) => (
                  <button
                    key={iv.value}
                    type="button"
                    onClick={() => setInterval(iv.value)}
                    className={`shrink-0 rounded px-2.5 sm:px-3 py-1 text-xs font-mono-tabular cursor-pointer ${
                      interval === iv.value ? 'bg-blue-600 text-white font-semibold' : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    {iv.label}
                  </button>
                ))}
              </div>
            </div>

            {fullscreen && chartEngine === 'pro' && showFsIndicators && (
              <div className="shrink-0 max-h-[240px] overflow-y-auto">
                <IndicatorSelectorPanel
                  settings={indicators}
                  onChange={setIndicators}
                  onReset={() => setIndicators(buildDefaultIndicatorsFromCms(config.liveMarket.defaultIndicators))}
                  onRemoveAll={() => setIndicators(buildDefaultIndicatorsFromCms([]))}
                />
              </div>
            )}

            <div className={fullscreen ? 'flex-1 min-h-0 w-full' : 'w-full'}>
              {chartEngine === 'tradingview' ? (
                <TradingViewWidget
                  symbol={selectedMarket.tradingViewSymbol}
                  interval={interval}
                  showIndicators={Object.values(indicators).some((x) => x.enabled)}
                  heightClass={
                    fullscreen
                      ? 'h-full'
                      : 'w-full h-[390px] sm:h-[680px] lg:h-[var(--twr-detail-chart-h)]'
                  }
                  heightStyle={
                    fullscreen
                      ? undefined
                      : ({
                          '--twr-detail-chart-h': `clamp(680px, 84vh, ${chartHeightPx}px)`,
                        } as React.CSSProperties)
                  }
                />
              ) : (
                <ProCryptoChart
                  exchangeId={selectedMarket.exchangeId}
                  marketType={selectedMarket.marketType}
                  pair={selectedMarket.pair}
                  interval={interval}
                  indicators={indicators}
                  showLogo={showWatermarkLogo}
                  onToggleShowLogo={() => setShowWatermarkLogo((v) => !v)}
                  enableOrderBook={config.liveMarket.enableOrderBookLiquidity ?? true}
                  staleThresholdSeconds={config.liveMarket.staleWarningSeconds ?? 18}
                  isFullscreen={fullscreen}
                  onToggleFullscreen={
                    allowFullscreen ? () => setFullscreen((f) => !f) : undefined
                  }
                  heightClass={
                    fullscreen
                      ? 'h-full'
                      : 'w-full h-[390px] sm:h-[580px] lg:h-[var(--twr-detail-chart-h)]'
                  }
                  heightStyle={
                    fullscreen
                      ? undefined
                      : ({
                          '--twr-detail-chart-h': `clamp(580px, calc(100vh - 130px), ${chartHeightPx}px)`,
                        } as React.CSSProperties)
                  }
                />
              )}
            </div>

            {!fullscreen && chartEngine === 'pro' && (
              <IndicatorSelectorPanel
                settings={indicators}
                onChange={setIndicators}
                onReset={() => setIndicators(buildDefaultIndicatorsFromCms(config.liveMarket.defaultIndicators))}
                onRemoveAll={() => setIndicators(buildDefaultIndicatorsFromCms([]))}
              />
            )}
          </div>
        );

        return fullscreen && typeof document !== 'undefined'
          ? createPortal(workspace, document.body)
          : workspace;
      })()}

      {/* Strictly Separated Exchange Tables: Spot vs USDT Perpetual Futures */}
      {loading ? (
        <div className="rounded-2xl border border-slate-800 bg-[#0A1328] p-8 flex items-center justify-center">
          <TradeWithRoseLoader
            size="md"
            message={`Loading verified Spot & Futures exchange contracts for ${baseSymbol}...`}
          />
        </div>
      ) : (
        <div className="grid gap-6 lg:grid-cols-2">
          {/* Spot Exchanges */}
          <div className="rounded-2xl border border-slate-800 bg-[#0A1328] overflow-hidden">
            <div className="border-b border-slate-800 px-5 py-4 flex items-center justify-between">
              <div>
                <h2 className="font-display text-lg sm:text-xl font-bold text-white">
                  Spot Market Pairs ({spotList.length})
                </h2>
                <p className="text-sm text-slate-400">
                  Direct Spot pricing reported individually per exchange
                </p>
              </div>
              <span className="text-xs sm:text-sm font-mono-tabular uppercase text-emerald-300">SPOT</span>
            </div>
            {spotList.length === 0 ? (
              <div className="p-6 text-sm text-slate-400">No USDT Spot pairs returned for {baseSymbol}.</div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-slate-800 bg-[#050B18] text-xs sm:text-sm text-slate-400">
                    <tr>
                      <th className="px-4 py-3.5">Exchange / Pair</th>
                      <th className="px-4 py-3.5 text-right">Last Price</th>
                      <th className="px-4 py-3.5 text-right">Bid / Ask</th>
                      <th className="px-4 py-3.5 text-right">24h Vol</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/70">
                    {spotList.map((row) => (
                      <tr
                        key={row.id}
                        onClick={() => setSelectedTickerId(row.id)}
                        className="hover:bg-slate-800/40 cursor-pointer"
                      >
                        <td className="px-4 py-3.5">
                          <div className="font-semibold text-white">{row.exchange}</div>
                          <div className="font-mono-tabular text-xs text-slate-400">{row.pair}</div>
                        </td>
                        <td className="px-4 py-3.5 text-right font-mono-tabular font-semibold text-white">
                          {formatPrice(row.lastPrice)}
                        </td>
                        <td className="px-4 py-3.5 text-right font-mono-tabular text-slate-300">
                          {row.bidPrice !== null && row.askPrice !== null
                            ? `${formatPrice(row.bidPrice)} / ${formatPrice(row.askPrice)}`
                            : '—'}
                        </td>
                        <td className="px-4 py-3.5 text-right font-mono-tabular text-slate-300">
                          {formatUsdCompact(row.volume24hUsd)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* USDT Perpetual Futures */}
          <div className="rounded-2xl border border-slate-800 bg-[#0A1328] overflow-hidden">
            <div className="border-b border-slate-800 px-5 py-4 flex items-center justify-between">
              <div>
                <h2 className="font-display text-lg sm:text-xl font-bold text-white">
                  USDT Perpetual Futures ({futuresList.length})
                </h2>
                <p className="text-sm text-slate-400">
                  Derivative contract telemetry (Mark, Funding, Open Interest)
                </p>
              </div>
              <span className="text-xs sm:text-sm font-mono-tabular uppercase text-amber-300">USDT-PERP</span>
            </div>
            {futuresList.length === 0 ? (
              <div className="p-6 text-sm text-slate-400">
                No USDT Perpetual Futures contracts returned for {baseSymbol}.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-slate-800 bg-[#050B18] text-xs sm:text-sm text-slate-400">
                    <tr>
                      <th className="px-4 py-3.5">Exchange / Contract</th>
                      <th className="px-4 py-3.5 text-right">Last / Mark</th>
                      <th className="px-4 py-3.5 text-right">Funding</th>
                      <th className="px-4 py-3.5 text-right">Open Interest</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/70">
                    {futuresList.map((row) => (
                      <tr
                        key={row.id}
                        onClick={() => setSelectedTickerId(row.id)}
                        className="hover:bg-slate-800/40 cursor-pointer"
                      >
                        <td className="px-4 py-3.5">
                          <div className="font-semibold text-white">{row.exchange}</div>
                          <div className="font-mono-tabular text-xs text-slate-400">{row.pair}</div>
                        </td>
                        <td className="px-4 py-3.5 text-right font-mono-tabular">
                          <div className="font-semibold text-white">{formatPrice(row.lastPrice)}</div>
                          <div className="text-xs text-slate-400">
                            Mark: {formatPrice(row.markPrice)}
                          </div>
                        </td>
                        <td className="px-4 py-3.5 text-right font-mono-tabular text-amber-300">
                          {row.fundingRate !== null ? `${(row.fundingRate * 100).toFixed(4)}%` : '—'}
                        </td>
                        <td className="px-4 py-3.5 text-right font-mono-tabular text-slate-300">
                          {formatUsdCompact(row.openInterestUsd)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
