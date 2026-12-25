import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { createPortal } from 'react-dom';
import {
  Activity,
  AlertTriangle,
  ArrowUpDown,
  BarChart3,
  Building2,
  ChevronDown,
  ChevronUp,
  Clock,
  ExternalLink,
  Flame,
  Layers,
  Maximize2,
  Minimize2,
  RefreshCw,
  Search,
  SlidersHorizontal,
  TrendingDown,
  TrendingUp,
  X,
} from 'lucide-react';
import { useSite } from '../context/SiteContext';
import { useExchangeWebSockets } from '../hooks/useExchangeWebSockets';
import { useFuturesBubblesFeed } from '../hooks/useFuturesBubblesFeed';
import { TradingViewWidget } from '../components/TradingViewWidget';
import { ProCryptoChart } from '../components/ProCryptoChart';
import { IndicatorSelectorPanel } from '../components/IndicatorSelectorPanel';
import { CryptoBubblesPanel } from '../components/CryptoBubblesPanel';
import { ChartMoversControls } from '../components/ChartMoversControls';
import { RsiHeatmapPanel } from '../components/RsiHeatmapPanel';
import { MarketDetailsView } from '../components/MarketDetailsView';
import { CinematicSectionBackdrop } from '../components/CinematicSectionBackdrop';
import { TradeWithRoseLoader } from '../components/TradeWithRoseLoader';
import {
  FUTURES_EXCHANGE_PRIORITY,
  normalizeCanonicalTokenKey,
} from '../lib/bubbleAlerts';
import {
  buildDefaultIndicatorsFromCms,
  exchangeLabelFromId,
  formatPairForExchange,
  loadUserChartPreferences,
  saveUserChartPreferences,
} from '../lib/chartPreferences';
import type { IndicatorSettingsMap } from '../types/indicators';
import {
  ALL_KLINE_INTERVALS,
  type BubbleTimeframe,
  type ExchangeId,
  type KlineInterval,
  type MarketCategory,
  type MarketOverviewResponse,
  type MarketTickerItem,
  type ProviderHealthStatus,
  type WsConnectionState,
} from '../types/market';

type ScreenerPreset = 'all' | 'gainers' | 'losers' | 'volume' | 'volatility';
type SortField = 'volume' | 'price' | 'change' | 'volatility' | 'funding' | 'oi';

function formatPrice(val: number | null): string {
  if (val === null || !Number.isFinite(val)) return '—';
  if (val >= 1000) return `$${val.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  if (val >= 1) return `$${val.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 4 })}`;
  return `$${val.toLocaleString(undefined, { minimumFractionDigits: 4, maximumFractionDigits: 6 })}`;
}

function formatUsdCompact(val: number | null): string {
  if (val === null || !Number.isFinite(val) || val <= 0) return '—';
  if (val >= 1e12) return `$${(val / 1e12).toFixed(2)}T`;
  if (val >= 1e9) return `$${(val / 1e9).toFixed(2)}B`;
  if (val >= 1e6) return `$${(val / 1e6).toFixed(2)}M`;
  return `$${(val / 1e3).toFixed(1)}K`;
}

function wsLabel(state: WsConnectionState): { text: string; colorClass: string; dotClass: string } {
  if (state === 'connected') {
    return { text: 'Live WS', colorClass: 'text-emerald-300', dotClass: 'bg-emerald-400' };
  }
  if (state === 'stale') {
    return { text: 'Stale', colorClass: 'text-amber-300', dotClass: 'bg-amber-400' };
  }
  if (state === 'reconnecting' || state === 'connecting') {
    return { text: 'Connecting', colorClass: 'text-amber-300', dotClass: 'bg-amber-400 animate-pulse' };
  }
  return { text: 'REST Fallback', colorClass: 'text-rose-300', dotClass: 'bg-rose-400' };
}

function SpotlightSparkline({
  seed,
  changePct,
  high,
  low,
  price,
  tone,
}: {
  seed: string;
  changePct: number;
  high?: number | null;
  low?: number | null;
  price?: number | null;
  tone: 'green' | 'pink' | 'cyan' | 'gold';
}) {
  // Deterministic trajectory anchored to real 24h change direction & (price - low) / (high - low) range
  let hash = 0;
  for (let i = 0; i < seed.length; i++) {
    hash = (hash * 31 + seed.charCodeAt(i)) % 997;
  }

  const rangePos =
    high != null && low != null && price != null && high > low
      ? Math.min(1, Math.max(0, (price - low) / (high - low)))
      : changePct >= 0
        ? 0.78
        : 0.22;

  const up = changePct >= 0;
  const startY = up ? 19 : 6;
  const endY = Math.max(3.5, Math.min(22.5, 22 - rangePos * 18));
  const w = 80;
  const pts: Array<[number, number]> = [];
  const steps = 8;

  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const x = 3 + t * (w - 6);
    const wave = Math.sin((hash + i * 2.1) * 1.35) * 2.6 + Math.cos(hash * 0.4 + i * 1.4) * 1.4;
    const base = startY + (endY - startY) * t;
    const y = i === 0 ? startY : i === steps ? endY : Math.max(3, Math.min(23, base + wave));
    pts.push([Number(x.toFixed(1)), Number(y.toFixed(1))]);
  }

  const linePath = pts.map(([x, y], idx) => `${idx === 0 ? 'M' : 'L'}${x} ${y}`).join(' ');
  const areaPath = `${linePath} L${pts[pts.length - 1][0]} 25 L${pts[0][0]} 25 Z`;
  const gradId = `sp-${tone}-${hash}`;

  const strokeColor =
    tone === 'green'
      ? '#4ADE80'
      : tone === 'pink'
        ? '#FB7185'
        : tone === 'cyan'
          ? '#38BDF8'
          : '#FACC15';

  return (
    <svg viewBox="0 0 80 26" className="h-6 w-[68px] sm:w-[76px] shrink-0 overflow-visible" aria-hidden="true">
      <defs>
        <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={strokeColor} stopOpacity="0.42" />
          <stop offset="100%" stopColor={strokeColor} stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={areaPath} fill={`url(#${gradId})`} />
      <path
        d={linePath}
        fill="none"
        stroke={strokeColor}
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle
        cx={pts[pts.length - 1][0]}
        cy={pts[pts.length - 1][1]}
        r="2.2"
        fill={strokeColor}
      />
    </svg>
  );
}

export function LiveMarketPage({ initialSymbol }: { initialSymbol?: string }) {
  const { config, navigate, setIsChartFullscreen } = useSite();

  const initialPrefs = useMemo(
    () => loadUserChartPreferences(config.liveMarket),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );

  const [marketType, setMarketType] = useState<MarketCategory>('spot');
  const [exchangeFilter, setExchangeFilter] = useState<'all' | ExchangeId>('all');
  const [screenerPreset, setScreenerPreset] = useState<ScreenerPreset>('all');
  const [sortField, setSortField] = useState<SortField>('volume');
  const [sortAsc, setSortAsc] = useState(false);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const PAGE_SIZE = 40;

  const [overview, setOverview] = useState<MarketOverviewResponse | null>(null);
  const [spotTickers, setSpotTickers] = useState<MarketTickerItem[]>([]);
  const [futuresTickers, setFuturesTickers] = useState<MarketTickerItem[]>([]);
  const [providers, setProviders] = useState<ProviderHealthStatus[]>([]);
  const [loading, setLoading] = useState(true);
  const [restError, setRestError] = useState<string | null>(null);
  const [lastRestSync, setLastRestSync] = useState<string | null>(null);

  // Selected Chart Target (Exchange + MarketType + Pair strictly explicit)
  const initialFmt = formatPairForExchange(
    initialPrefs.pair.replace(/(-USDT-SWAP|-USDT|USDT)$/i, '') || 'BTC',
    initialPrefs.exchangeId,
    initialPrefs.marketType,
  );
  const [chartTarget, setChartTarget] = useState<{
    exchangeId: ExchangeId;
    exchange: string;
    marketType: MarketCategory;
    pair: string;
    displayPair: string;
    tvSymbol: string;
  }>({
    exchangeId: initialPrefs.exchangeId,
    exchange: exchangeLabelFromId(initialPrefs.exchangeId),
    marketType: initialPrefs.marketType,
    pair: initialFmt.pair,
    displayPair: initialFmt.displayPair,
    tvSymbol: initialFmt.tvSymbol,
  });

  const [chartExchangeFilter, setChartExchangeFilter] = useState<'all' | ExchangeId>('all');
  const [chartEngine, setChartEngine] = useState<'pro' | 'tradingview'>(initialPrefs.chartEngine);
  const [chartInterval, setChartInterval] = useState<KlineInterval>(initialPrefs.interval);
  const [indicators, setIndicators] = useState<IndicatorSettingsMap>(initialPrefs.indicators);
  const [showWatermarkLogo, setShowWatermarkLogo] = useState<boolean>(
    initialPrefs.showWatermarkLogo !== false,
  );
  const [chartFullscreen, setChartFullscreen] = useState(false);
  const [showTechnicalPanel, setShowTechnicalPanel] = useState(false);
  const [activeChartMenu, setActiveChartMenu] = useState<'exchange' | 'timeframe' | null>(null);
  const [screenerExchangeMenuOpen, setScreenerExchangeMenuOpen] = useState(false);
  const [chartTokenQuery, setChartTokenQuery] = useState('');
  const [chartSearchOpen, setChartSearchOpen] = useState(false);
  const chartSearchRef = useRef<HTMLDivElement>(null);
  const chartMenusRef = useRef<HTMLDivElement>(null);
  const screenerExchangeMenuRef = useRef<HTMLDivElement>(null);
  const [mobileShowOverview, setMobileShowOverview] = useState(false);
  const [mobileScreenerFiltersOpen, setMobileScreenerFiltersOpen] = useState(false);
  const [mobileShowProviders, setMobileShowProviders] = useState(false);

  useEffect(() => {
    if (!activeChartMenu && !screenerExchangeMenuOpen) return;
    const onMouseDown = (e: MouseEvent) => {
      const target = e.target as Node;
      if (activeChartMenu && chartMenusRef.current && !chartMenusRef.current.contains(target)) {
        setActiveChartMenu(null);
      }
      if (
        screenerExchangeMenuOpen &&
        screenerExchangeMenuRef.current &&
        !screenerExchangeMenuRef.current.contains(target)
      ) {
        setScreenerExchangeMenuOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setActiveChartMenu(null);
        setScreenerExchangeMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', onMouseDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onMouseDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [activeChartMenu, screenerExchangeMenuOpen]);

  const [bubblesTimeframe, setBubblesTimeframe] = useState<BubbleTimeframe>(() => {
    if (typeof window === 'undefined') return '1h';
    try {
      const raw = window.localStorage.getItem('twr_bubbles_prefs_v3');
      if (raw) {
        const parsed = JSON.parse(raw) as { timeframe?: BubbleTimeframe };
        if (parsed.timeframe) return parsed.timeframe;
      }
    } catch {
      // ignore
    }
    return '1h';
  });
  const [bubblesExchangeFilter, setBubblesExchangeFilter] = useState<'all' | ExchangeId>(() => {
    if (typeof window === 'undefined') return 'all';
    try {
      const raw = window.localStorage.getItem('twr_bubbles_prefs_v3');
      if (raw) {
        const parsed = JSON.parse(raw) as { exchangeFilter?: 'all' | ExchangeId };
        if (parsed.exchangeFilter) return parsed.exchangeFilter;
      }
    } catch {
      // ignore
    }
    return 'all';
  });

  const allowChartFullscreen = config.liveMarket.enableChartFullscreen !== false;
  const chartHeightPx = Math.min(Math.max(config.liveMarket.chartHeightPx ?? 1560, 1100), 2200);

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (chartSearchRef.current && !chartSearchRef.current.contains(e.target as Node)) {
        setChartSearchOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  // Respect Admin toggle & sync true fullscreen chrome visibility + Escape key + body scroll lock
  useEffect(() => {
    if (!allowChartFullscreen && chartFullscreen) {
      setChartFullscreen(false);
    }
  }, [allowChartFullscreen, chartFullscreen]);

  useEffect(() => {
    setIsChartFullscreen(chartFullscreen);
    if (!chartFullscreen) {
      setShowTechnicalPanel(false);
      return;
    }
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setChartFullscreen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
      setIsChartFullscreen(false);
    };
  }, [chartFullscreen, setIsChartFullscreen]);

  // Persist user chart + indicator settings locally across page loads
  useEffect(() => {
    saveUserChartPreferences({
      interval: chartInterval,
      exchangeId: chartTarget.exchangeId,
      marketType: chartTarget.marketType,
      pair: chartTarget.pair,
      chartEngine,
      showWatermarkLogo,
      indicators,
    });
  }, [
    chartInterval,
    chartTarget.exchangeId,
    chartTarget.marketType,
    chartTarget.pair,
    chartEngine,
    showWatermarkLogo,
    indicators,
  ]);

  // Dedicated Coin Market Details Mode
  const [detailCoin, setDetailCoin] = useState<string | null>(
    initialSymbol ? initialSymbol.toUpperCase() : null,
  );

  useEffect(() => {
    setDetailCoin(initialSymbol ? initialSymbol.toUpperCase() : null);
  }, [initialSymbol]);

  const fetchMarketData = useCallback(async () => {
    try {
      const [ovResp, spotResp, futResp] = await Promise.all([
        fetch('/api/market/overview'),
        fetch('/api/market/tickers?marketType=spot&exchange=all'),
        fetch('/api/market/tickers?marketType=futures&exchange=all'),
      ]);

      if (ovResp.ok) {
        const ovData = (await ovResp.json()) as MarketOverviewResponse;
        setOverview(ovData);
      }

      const spotJson = spotResp.ok
        ? ((await spotResp.json()) as {
            tickers?: MarketTickerItem[];
            providers?: ProviderHealthStatus[];
          })
        : null;
      const futJson = futResp.ok
        ? ((await futResp.json()) as {
            tickers?: MarketTickerItem[];
            providers?: ProviderHealthStatus[];
          })
        : null;

      if (spotJson?.tickers) setSpotTickers(spotJson.tickers);
      if (futJson?.tickers) setFuturesTickers(futJson.tickers);

      const combinedProviders = [
        ...(spotJson?.providers || []),
        ...(futJson?.providers || []),
      ];
      setProviders(combinedProviders);

      const allUnavailable =
        combinedProviders.length > 0 &&
        combinedProviders.every((p) => p.status === 'unavailable');
      if (allUnavailable) {
        setRestError('Public exchange REST endpoints are temporarily unreachable.');
      } else {
        setRestError(null);
      }
      setLastRestSync(new Date().toISOString());
      setLoading(false);
    } catch (err) {
      setRestError(
        err instanceof Error ? err.message : 'Unable to reach market data backend.',
      );
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchMarketData();
    // Infrequent 90s REST resync to refresh Open Interest, Funding & newly listed pairs;
    // real-time prices stream continuously via SSE (/api/market/stream) without fixed polling.
    const resyncTimer = window.setInterval(fetchMarketData, 90_000);
    return () => window.clearInterval(resyncTimer);
  }, [fetchMarketData]);

  // Apply batched WebSocket ticker updates accurately to matching Spot or Futures exchange rows
  const handleWsBatch = useCallback((patches: Map<string, Partial<MarketTickerItem>>) => {
    const applyToList = (prev: MarketTickerItem[]) => {
      if (prev.length === 0) return prev;
      let changed = false;
      const next = prev.map((item) => {
        const p = patches.get(item.id);
        if (!p) return item;
        changed = true;
        const nextPrice = p.lastPrice ?? item.lastPrice;
        const dir: 'up' | 'down' | null =
          nextPrice > item.lastPrice ? 'up' : nextPrice < item.lastPrice ? 'down' : item.lastTickDir || null;
        return {
          ...item,
          ...p,
          lastTickDir: dir,
        };
      });
      return changed ? next : prev;
    };

    setSpotTickers((prev) => applyToList(prev));
    setFuturesTickers((prev) => applyToList(prev));
  }, []);

  // Provide top Bybit, OKX, and MEXC pairs for WebSocket channel subscriptions (prioritizing high-momentum Futures movers)
  const activeWsSubscriptions = useMemo(() => {
    const rankFuturesPairs = (ex: 'bybit' | 'okx') =>
      futuresTickers
        .filter((t) => t.exchangeId === ex && t.marketType === 'futures')
        .sort((a, b) => {
          const scoreA = Math.abs(a.change24h) * 3 + Math.log10(Math.max(10_000, a.volume24hUsd));
          const scoreB = Math.abs(b.change24h) * 3 + Math.log10(Math.max(10_000, b.volume24hUsd));
          return scoreB - scoreA;
        })
        .slice(0, 50)
        .map((t) => t.pair);

    return {
      spot: {
        bybit: spotTickers.filter((t) => t.exchangeId === 'bybit').slice(0, 15).map((t) => t.pair),
        okx: spotTickers.filter((t) => t.exchangeId === 'okx').slice(0, 15).map((t) => t.pair),
        mexc: spotTickers.filter((t) => t.exchangeId === 'mexc').slice(0, 12).map((t) => t.pair),
      },
      futures: {
        bybit: rankFuturesPairs('bybit'),
        okx: rankFuturesPairs('okx'),
      },
    };
  }, [spotTickers.length, futuresTickers.length]);

  const wsStatus = useExchangeWebSockets(
    true,
    activeWsSubscriptions.spot,
    activeWsSubscriptions.futures,
    handleWsBatch,
    config.liveMarket.staleWarningSeconds ?? 18,
  );

  // Shared Futures Bubbles feed (drives both Crypto Bubbles visualizer and synchronized +15%/-15% chart alerts)
  const bubblesFeed = useFuturesBubblesFeed({
    futuresTickers,
    exchangeFilter: bubblesExchangeFilter,
    timeframe: bubblesTimeframe,
    limit: 240,
  });

  // Active tab tickers (Spot strictly separated from Futures)
  const activeTabTickers = marketType === 'spot' ? spotTickers : futuresTickers;

  // Live token search matches for the Main Chart header search bar (ALL mode deduplicates canonical tokens cleanly)
  const chartTokenMatches = useMemo(() => {
    const q = chartTokenQuery.trim().toLowerCase();
    const pool =
      chartTarget.marketType === 'futures'
        ? [...futuresTickers, ...spotTickers]
        : [...spotTickers, ...futuresTickers];

    let filtered: MarketTickerItem[];
    if (chartExchangeFilter === 'all') {
      const candidateList = q
        ? pool.filter((item) => {
            const sym = item.baseSymbol.toLowerCase();
            const pair = item.pair.toLowerCase();
            const disp = item.displayPair.toLowerCase();
            return sym.includes(q) || pair.includes(q) || disp.includes(q);
          })
        : pool.filter((item) => item.marketType === chartTarget.marketType);

      // Deduplicate by canonical base token + marketType selecting highest-priority / highest-volume originating exchange
      const deduped = new Map<string, MarketTickerItem>();
      for (const item of candidateList) {
        const key = `${normalizeCanonicalTokenKey(item.baseSymbol)}:${item.marketType}`;
        const prev = deduped.get(key);
        if (!prev) {
          deduped.set(key, item);
        } else {
          const curPrio = FUTURES_EXCHANGE_PRIORITY[item.exchangeId] ?? 0;
          const prevPrio = FUTURES_EXCHANGE_PRIORITY[prev.exchangeId] ?? 0;
          if (curPrio > prevPrio || (curPrio === prevPrio && (item.volume24hUsd || 0) > (prev.volume24hUsd || 0))) {
            deduped.set(key, item);
          }
        }
      }
      filtered = Array.from(deduped.values());
    } else {
      filtered = q
        ? pool.filter((item) => {
            if (item.exchangeId !== chartExchangeFilter) return false;
            const sym = item.baseSymbol.toLowerCase();
            const pair = item.pair.toLowerCase();
            const disp = item.displayPair.toLowerCase();
            return sym.includes(q) || pair.includes(q) || disp.includes(q);
          })
        : pool.filter(
            (item) =>
              item.marketType === chartTarget.marketType &&
              item.exchangeId === chartExchangeFilter,
          );
    }

    return [...filtered]
      .sort((a, b) => {
        if (q) {
          const aExact = a.baseSymbol.toLowerCase() === q ? 1 : 0;
          const bExact = b.baseSymbol.toLowerCase() === q ? 1 : 0;
          if (aExact !== bExact) return bExact - aExact;
          const aStarts = a.baseSymbol.toLowerCase().startsWith(q) ? 1 : 0;
          const bStarts = b.baseSymbol.toLowerCase().startsWith(q) ? 1 : 0;
          if (aStarts !== bStarts) return bStarts - aStarts;
        }
        const aSameMkt = a.marketType === chartTarget.marketType ? 1 : 0;
        const bSameMkt = b.marketType === chartTarget.marketType ? 1 : 0;
        if (aSameMkt !== bSameMkt) return bSameMkt - aSameMkt;
        if (chartExchangeFilter !== 'all') {
          const aSameEx = a.exchangeId === chartExchangeFilter ? 1 : 0;
          const bSameEx = b.exchangeId === chartExchangeFilter ? 1 : 0;
          if (aSameEx !== bSameEx) return bSameEx - aSameEx;
        }
        return (b.volume24hUsd || 0) - (a.volume24hUsd || 0);
      })
      .slice(0, 18);
  }, [
    chartTokenQuery,
    spotTickers,
    futuresTickers,
    chartTarget.marketType,
    chartExchangeFilter,
  ]);

  // Spotlights derived from genuine current tab data
  const spotlights = useMemo(() => {
    const valid = activeTabTickers.filter((t) => t.volume24hUsd > 500_000);
    const byGain = [...valid].sort((a, b) => b.change24h - a.change24h);
    const byLoss = [...valid].sort((a, b) => a.change24h - b.change24h);
    const byVol = [...valid].sort((a, b) => b.volume24hUsd - a.volume24hUsd);
    return {
      topGainers: byGain.slice(0, 5),
      topLosers: byLoss.slice(0, 5),
      topVolume: byVol.slice(0, 5),
    };
  }, [activeTabTickers]);

  // Filtered & Sorted Screener Rows
  const screenerRows = useMemo(() => {
    const q = search.trim().toLowerCase();
    let list = activeTabTickers.filter((item) => {
      if (exchangeFilter !== 'all' && item.exchangeId !== exchangeFilter) return false;
      if (q) {
        const hay = `${item.baseSymbol} ${item.pair} ${item.exchange}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    if (screenerPreset === 'gainers') {
      list = list.filter((i) => i.change24h > 0).sort((a, b) => b.change24h - a.change24h);
    } else if (screenerPreset === 'losers') {
      list = list.filter((i) => i.change24h < 0).sort((a, b) => a.change24h - b.change24h);
    } else if (screenerPreset === 'volatility') {
      list = [...list].sort((a, b) => (b.volatilityPct || 0) - (a.volatilityPct || 0));
    } else if (screenerPreset === 'volume') {
      list = [...list].sort((a, b) => b.volume24hUsd - a.volume24hUsd);
    } else {
      list = [...list].sort((a, b) => {
        const mult = sortAsc ? 1 : -1;
        switch (sortField) {
          case 'price':
            return (a.lastPrice - b.lastPrice) * mult;
          case 'change':
            return (a.change24h - b.change24h) * mult;
          case 'volatility':
            return ((a.volatilityPct || 0) - (b.volatilityPct || 0)) * mult;
          case 'funding':
            return ((a.fundingRate || 0) - (b.fundingRate || 0)) * mult;
          case 'oi':
            return ((a.openInterestUsd || 0) - (b.openInterestUsd || 0)) * mult;
          case 'volume':
          default:
            return (a.volume24hUsd - b.volume24hUsd) * mult;
        }
      });
    }

    return list;
  }, [activeTabTickers, exchangeFilter, search, screenerPreset, sortField, sortAsc]);

  const totalPages = Math.max(1, Math.ceil(screenerRows.length / PAGE_SIZE));
  const pagedRows = screenerRows.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  useEffect(() => {
    setPage(1);
  }, [marketType, exchangeFilter, screenerPreset, search]);

  const toggleSort = (field: SortField) => {
    setScreenerPreset('all');
    if (sortField === field) {
      setSortAsc((a) => !a);
    } else {
      setSortField(field);
      setSortAsc(false);
    }
  };

  const selectForChart = (item: MarketTickerItem) => {
    setChartTarget({
      exchangeId: item.exchangeId,
      exchange: item.exchange,
      marketType: item.marketType,
      pair: item.pair,
      displayPair: item.displayPair,
      tvSymbol: item.tradingViewSymbol,
    });
    const el = document.getElementById('live-chart-section');
    if (el) el.scrollIntoView({ behavior: 'smooth' });
  };

  // Automatically pick the best originating exchange when opening a coin in ALL mode
  const openCoinOnBestExchange = (rawSym: string, preferredMarket: MarketCategory = chartTarget.marketType) => {
    const cleanSym = rawSym.trim().replace(/\/.*$/, '').toUpperCase();
    if (!cleanSym) return;
    if (chartExchangeFilter !== 'all') {
      const fmt = formatPairForExchange(cleanSym, chartExchangeFilter, preferredMarket);
      setChartTarget({
        exchangeId: chartExchangeFilter,
        exchange: exchangeLabelFromId(chartExchangeFilter),
        marketType: preferredMarket,
        pair: fmt.pair,
        displayPair: fmt.displayPair,
        tvSymbol: fmt.tvSymbol,
      });
      return;
    }

    const canonTarget = normalizeCanonicalTokenKey(cleanSym);
    const preferredPool = preferredMarket === 'futures' ? futuresTickers : spotTickers;
    const fallbackPool = preferredMarket === 'futures' ? spotTickers : futuresTickers;
    const matching = [...preferredPool, ...fallbackPool].filter(
      (t) => normalizeCanonicalTokenKey(t.baseSymbol) === canonTarget,
    );
    if (matching.length > 0) {
      matching.sort((a, b) => {
        const aPrefMkt = a.marketType === preferredMarket ? 1 : 0;
        const bPrefMkt = b.marketType === preferredMarket ? 1 : 0;
        if (aPrefMkt !== bPrefMkt) return bPrefMkt - aPrefMkt;
        const aPrio = FUTURES_EXCHANGE_PRIORITY[a.exchangeId] ?? 0;
        const bPrio = FUTURES_EXCHANGE_PRIORITY[b.exchangeId] ?? 0;
        if (aPrio !== bPrio) return bPrio - aPrio;
        return (b.volume24hUsd || 0) - (a.volume24hUsd || 0);
      });
      const best = matching[0];
      setChartTarget({
        exchangeId: best.exchangeId,
        exchange: best.exchange,
        marketType: best.marketType,
        pair: best.pair,
        displayPair: best.displayPair,
        tvSymbol: best.tradingViewSymbol,
      });
      return;
    }

    const fmt = formatPairForExchange(cleanSym, chartTarget.exchangeId, preferredMarket);
    setChartTarget({
      exchangeId: chartTarget.exchangeId,
      exchange: chartTarget.exchange,
      marketType: preferredMarket,
      pair: fmt.pair,
      displayPair: fmt.displayPair,
      tvSymbol: fmt.tvSymbol,
    });
  };

  const switchChartExchangeOrMarket = (nextEx: ExchangeId, nextMarket: MarketCategory) => {
    const baseCoin = chartTarget.pair.replace(/(-USDT-SWAP|-USDT|USDT)$/i, '') || 'BTC';
    const formatted = formatPairForExchange(baseCoin, nextEx, nextMarket);
    setChartTarget({
      exchangeId: nextEx,
      exchange: exchangeLabelFromId(nextEx),
      marketType: nextMarket,
      pair: formatted.pair,
      displayPair: formatted.displayPair,
      tvSymbol: formatted.tvSymbol,
    });
  };

  const openCoinDetails = (baseSymbol: string) => {
    setDetailCoin(baseSymbol);
    navigate(`/market/${baseSymbol}`);
  };

  if (detailCoin) {
    return (
      <div className="w-full px-3.5 py-5 sm:px-6 lg:px-8 sm:py-12">
        <MarketDetailsView
          baseSymbol={detailCoin}
          initialMarketType={marketType}
          liveTickers={[...spotTickers, ...futuresTickers]}
          onBack={() => {
            setDetailCoin(null);
            navigate('/market');
          }}
        />
      </div>
    );
  }

  const binanceSpotWs = wsLabel(wsStatus.binanceSpot);
  const binanceFutWs = wsLabel(wsStatus.binanceFutures);
  const bybitWs = wsLabel(wsStatus.bybit);
  const okxWs = wsLabel(wsStatus.okx);
  const mexcWs = wsLabel(wsStatus.mexcSpot);

  const showBubbles =
    (config.liveMarket.cryptoBubblesEnabled ?? true) &&
    (config.liveMarket.cryptoBubblesVisible ?? true);
  const showRsi =
    (config.liveMarket.rsiHeatmapEnabled ?? true) &&
    (config.liveMarket.rsiHeatmapVisible ?? true);
  const panelsLayout = config.liveMarket.panelsLayout || 'side-by-side';

  const chartWorkspaceNode = (
    <div
      id={chartFullscreen ? 'live-chart-fullscreen-portal' : 'live-chart-section'}
      role={chartFullscreen ? 'dialog' : undefined}
      aria-modal={chartFullscreen ? true : undefined}
      aria-label={chartFullscreen ? `${chartTarget.displayPair} Full Screen Chart` : undefined}
      className={
        chartFullscreen
          ? 'dm-coinglass-theme fixed inset-0 z-50 flex h-screen w-screen flex-col gap-1 sm:gap-1.5 bg-[#080A0F] p-1 sm:p-2 overflow-hidden'
          : 'dm-coinglass-theme mx-0 w-full sm:-mx-5 sm:w-[calc(100%+2.5rem)] lg:-mx-7 lg:w-[calc(100%+3.5rem)] space-y-2'
      }
    >
      <div
        className={`flex flex-col gap-1.5 lm-glass-panel p-2 sm:px-3.5 sm:py-3 shrink-0 ${
          chartFullscreen ? 'rounded-lg sm:rounded-xl' : 'rounded-none border-x-0 md:rounded-2xl md:border'
        }`}
      >
        <div className="flex flex-wrap items-center justify-between gap-2 sm:gap-3">
          {/* Pair + Token Search + Quick Major Coins */}
          <div className="flex flex-wrap items-center gap-1.5 sm:gap-3 w-full xl:w-auto">
            <div className="flex flex-wrap sm:flex-col items-baseline sm:items-start justify-between gap-x-2 gap-y-0.5 w-full sm:w-auto min-w-0">
              <div className="twr-strategy-title font-display text-[13px] min-[380px]:text-sm sm:text-3xl lg:text-[2.1rem] font-extrabold tracking-[0.06em] sm:tracking-[0.11em] uppercase leading-tight w-full sm:w-auto">
                TRADE WITH ROSE TRADING STRATEGY
              </div>
              <div className="font-display text-base sm:text-2xl font-bold text-white leading-tight order-2 sm:order-3">
                {chartTarget.displayPair}
              </div>
              <div className="flex flex-wrap items-center gap-1 text-[10.5px] sm:text-xs font-semibold uppercase tracking-wider text-amber-300 order-3 sm:order-2">
                <span>
                  {chartTarget.exchange} ·{' '}
                  {chartTarget.marketType === 'spot' ? 'SPOT' : 'PERP'}
                </span>
                {chartExchangeFilter === 'all' && (
                  <span className="rounded bg-cyan-500/15 border border-cyan-400/40 px-1.5 py-0.5 text-[10px] sm:text-xs font-bold text-cyan-200">
                    AUTO
                  </span>
                )}
              </div>
            </div>

            {/* Direct Live Chart Token Name Search */}
            <div ref={chartSearchRef} className="relative w-full sm:w-60">
              <Search className="pointer-events-none absolute left-3 top-1/2 z-10 h-4 w-4 -translate-y-1/2 text-cyan-300" />
              <input
                type="text"
                value={chartTokenQuery}
                onFocus={() => setChartSearchOpen(true)}
                onChange={(e) => {
                  setChartTokenQuery(e.target.value);
                  setChartSearchOpen(true);
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    if (chartTokenMatches.length > 0) {
                      const top = chartTokenMatches[0];
                      setChartTarget({
                        exchangeId: top.exchangeId,
                        exchange: top.exchange,
                        marketType: top.marketType,
                        pair: top.pair,
                        displayPair: top.displayPair,
                        tvSymbol: top.tradingViewSymbol,
                      });
                      setChartTokenQuery('');
                      setChartSearchOpen(false);
                    } else if (chartTokenQuery.trim()) {
                      openCoinOnBestExchange(chartTokenQuery);
                      setChartTokenQuery('');
                      setChartSearchOpen(false);
                    }
                  } else if (e.key === 'Escape') {
                    setChartSearchOpen(false);
                  }
                }}
                placeholder="Search token name (BTC, PEPE, SUI)..."
                aria-label="Search token name on live chart"
                className="w-full rounded-lg border border-cyan-500/40 bg-[#050B18] pl-9 pr-7 py-2 text-xs sm:text-sm text-white placeholder-slate-400 focus:border-cyan-300 focus:outline-none"
              />
              {chartTokenQuery && (
                <button
                  type="button"
                  onClick={() => setChartTokenQuery('')}
                  aria-label="Clear token search"
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              )}

              {chartSearchOpen && (
                <div className="absolute left-0 right-0 sm:w-84 top-full mt-1.5 z-50 max-h-72 overflow-y-auto rounded-xl border border-cyan-500/40 bg-[#060E22]/98 p-1.5 shadow-2xl backdrop-blur-md">
                  <div className="px-2 py-1 text-xs font-semibold uppercase tracking-wider text-slate-400 flex items-center justify-between">
                    <span>Select Live Token ({chartTokenMatches.length})</span>
                    <span className="text-cyan-300">Enter to load</span>
                  </div>
                  {chartTokenMatches.length === 0 ? (
                    <div className="px-2.5 py-3 text-sm text-slate-400">
                      Press Enter to load{' '}
                      <span className="font-semibold text-white">
                        {chartTokenQuery.trim().toUpperCase()}/USDT
                      </span>{' '}
                      on {chartTarget.exchange}
                    </div>
                  ) : (
                    chartTokenMatches.map((item) => {
                      const up = item.change24h >= 0;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => {
                            setChartTarget({
                              exchangeId: item.exchangeId,
                              exchange: item.exchange,
                              marketType: item.marketType,
                              pair: item.pair,
                              displayPair: item.displayPair,
                              tvSymbol: item.tradingViewSymbol,
                            });
                            setChartTokenQuery('');
                            setChartSearchOpen(false);
                          }}
                          className="flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-left text-sm hover:bg-slate-800/80 cursor-pointer"
                        >
                          <div className="min-w-0">
                            <div className="font-semibold text-white truncate">
                              {item.displayPair}
                            </div>
                            <div className="text-xs text-slate-400">
                              {item.exchange} ·{' '}
                              <span
                                className={
                                  item.marketType === 'futures'
                                    ? 'text-amber-300'
                                    : 'text-emerald-300'
                                }
                              >
                                {item.marketType === 'futures' ? 'PERP' : 'SPOT'}
                              </span>
                            </div>
                          </div>
                          <div className="text-right font-mono-tabular shrink-0">
                            <div className="text-sm font-semibold text-white">
                              {formatPrice(item.lastPrice)}
                            </div>
                            <div
                              className={`text-xs font-semibold ${
                                up ? 'text-emerald-400' : 'text-rose-400'
                              }`}
                            >
                              {up ? '+' : ''}
                              {item.change24h.toFixed(2)}%
                            </div>
                          </div>
                        </button>
                      );
                    })
                  )}
                </div>
              )}
            </div>

            <div className="flex flex-nowrap sm:flex-wrap gap-0.5 rounded-lg border border-[#232834] bg-[#161A22] p-0.5 w-full sm:w-auto overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
              {['BTC', 'ETH', 'SOL', 'BNB', 'XRP', 'DOGE'].map((sym) => (
                <button
                  key={sym}
                  type="button"
                  onClick={() => openCoinOnBestExchange(sym)}
                  className={`shrink-0 rounded-md px-2.5 sm:px-3 py-1 text-xs sm:text-sm font-mono-tabular font-semibold cursor-pointer border transition-colors ${
                    chartTarget.pair.startsWith(sym)
                      ? 'bg-[#080A0F] text-white border-[#2B313F]'
                      : 'border-transparent text-[#8B93A3] hover:text-white'
                  }`}
                >
                  {sym}
                </button>
              ))}
            </div>
          </div>

          {/* Compact Icon Controls: Exchange, Time frame, Technical, Market Type, Engine, Fullscreen */}
          <div ref={chartMenusRef} className="flex flex-wrap items-center gap-1.5 sm:gap-2">
            {/* Exchange Icon Dropdown */}
            <div className="relative">
              <button
                type="button"
                aria-label="Chart Exchange"
                aria-expanded={activeChartMenu === 'exchange'}
                onClick={() =>
                  setActiveChartMenu((m) => (m === 'exchange' ? null : 'exchange'))
                }
                className={`inline-flex items-center gap-1 sm:gap-1.5 rounded-lg border px-2 sm:px-3 py-1.5 text-[11px] sm:text-sm font-semibold cursor-pointer transition-colors whitespace-nowrap ${
                  activeChartMenu === 'exchange'
                    ? 'border-cyan-400/70 bg-[#080A0F] text-white'
                    : 'border-[#232834] bg-[#161A22] text-[#EAECEF] hover:border-[#343C4E] hover:text-white'
                }`}
                title={`Exchange (${chartExchangeFilter === 'all' ? `All · ${chartTarget.exchange}` : exchangeLabelFromId(chartExchangeFilter)})`}
              >
                <Building2 className="h-3.5 w-3.5 text-cyan-300" />
                <span>Exchange</span>
                <span className="rounded bg-[#080A0F] px-1.5 py-0.5 text-[10.5px] sm:text-[11px] font-mono-tabular text-cyan-300 border border-[#232834]">
                  {chartExchangeFilter === 'all' ? 'All' : exchangeLabelFromId(chartExchangeFilter)}
                </span>
                <ChevronDown className="h-3.5 w-3.5 text-[#8B93A3]" />
              </button>

              {activeChartMenu === 'exchange' && (
                <div className="absolute left-0 sm:left-auto sm:right-0 top-full z-50 mt-2 w-48 rounded-xl border border-[#2B313F] bg-[#0B0E14] p-1.5 shadow-2xl">
                  <div className="px-2.5 py-1.5 text-[10px] font-bold uppercase tracking-wider text-[#8B93A3] border-b border-[#1E232D] mb-1">
                    Exchange
                  </div>
                  <div className="flex flex-col gap-0.5">
                    <button
                      type="button"
                      onClick={() => {
                        setChartExchangeFilter('all');
                        setActiveChartMenu(null);
                      }}
                      className={`flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-left text-xs font-semibold transition cursor-pointer ${
                        chartExchangeFilter === 'all'
                          ? 'bg-cyan-500/15 text-cyan-200 border border-cyan-400/40'
                          : 'border border-transparent text-[#CBD5E1] hover:bg-[#161A22] hover:text-white'
                      }`}
                    >
                      <span>All (Auto)</span>
                      {chartExchangeFilter === 'all' && (
                        <span className="h-1.5 w-1.5 rounded-full bg-cyan-400" />
                      )}
                    </button>
                    {(['binance', 'bybit', 'okx', 'mexc'] as ExchangeId[]).map((ex) => {
                      const active = chartExchangeFilter === ex;
                      return (
                        <button
                          key={ex}
                          type="button"
                          onClick={() => {
                            setChartExchangeFilter(ex);
                            switchChartExchangeOrMarket(ex, chartTarget.marketType);
                            setActiveChartMenu(null);
                          }}
                          className={`flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-left text-xs font-semibold transition cursor-pointer ${
                            active
                              ? 'bg-cyan-500/15 text-cyan-200 border border-cyan-400/40'
                              : chartTarget.exchangeId === ex
                                ? 'border border-transparent text-amber-300 hover:bg-[#161A22]'
                                : 'border border-transparent text-[#CBD5E1] hover:bg-[#161A22] hover:text-white'
                          }`}
                        >
                          <span>{exchangeLabelFromId(ex)}</span>
                          {active && <span className="h-1.5 w-1.5 rounded-full bg-cyan-400" />}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            {/* Time Frame Icon Dropdown */}
            <div className="relative">
              <button
                type="button"
                aria-label="Chart Time frame"
                aria-expanded={activeChartMenu === 'timeframe'}
                onClick={() =>
                  setActiveChartMenu((m) => (m === 'timeframe' ? null : 'timeframe'))
                }
                className={`inline-flex items-center gap-1 sm:gap-1.5 rounded-lg border px-2 sm:px-3 py-1.5 text-[11px] sm:text-sm font-semibold cursor-pointer transition-colors whitespace-nowrap ${
                  activeChartMenu === 'timeframe'
                    ? 'border-cyan-400/70 bg-[#080A0F] text-white'
                    : 'border-[#232834] bg-[#161A22] text-[#EAECEF] hover:border-[#343C4E] hover:text-white'
                }`}
              >
                <Clock className="h-3.5 w-3.5 text-cyan-300" />
                <span>Time frame</span>
                <span className="rounded bg-[#080A0F] px-1.5 py-0.5 text-[10.5px] sm:text-[11px] font-mono-tabular text-cyan-300 border border-[#232834]">
                  {ALL_KLINE_INTERVALS.find((iv) => iv.value === chartInterval)?.label || chartInterval}
                </span>
                <ChevronDown className="h-3.5 w-3.5 text-[#8B93A3]" />
              </button>

              {activeChartMenu === 'timeframe' && (
                <div className="absolute left-0 sm:left-auto sm:right-0 top-full z-50 mt-2 w-56 rounded-xl border border-[#2B313F] bg-[#0B0E14] p-2 shadow-2xl font-mono-tabular">
                  <div className="px-2 py-1 text-[10px] font-sans font-bold uppercase tracking-wider text-[#8B93A3] border-b border-[#1E232D] mb-1.5">
                    Time frame
                  </div>
                  <div className="grid grid-cols-3 gap-1">
                    {ALL_KLINE_INTERVALS.map((iv) => {
                      const active = chartInterval === iv.value;
                      return (
                        <button
                          key={iv.value}
                          type="button"
                          onClick={() => {
                            setChartInterval(iv.value);
                            setActiveChartMenu(null);
                          }}
                          className={`rounded-lg px-2 py-1.5 text-center text-xs font-semibold cursor-pointer border transition-colors ${
                            active
                              ? 'bg-cyan-500/15 text-cyan-200 border-cyan-400/45'
                              : 'border-transparent text-[#CBD5E1] hover:bg-[#161A22] hover:text-white'
                          }`}
                        >
                          {iv.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            {/* Technical Indicators Icon Toggle */}
            {chartEngine === 'pro' && (
              <button
                type="button"
                aria-label="Technical Indicators"
                aria-expanded={showTechnicalPanel}
                onClick={() => {
                  setShowTechnicalPanel((v) => !v);
                  setActiveChartMenu(null);
                }}
                className={`inline-flex items-center gap-1 sm:gap-1.5 rounded-lg border px-2 sm:px-3 py-1.5 text-[11px] sm:text-sm font-semibold cursor-pointer whitespace-nowrap transition-colors ${
                  showTechnicalPanel
                    ? 'border-cyan-400/70 bg-[#080A0F] text-white'
                    : 'border-[#232834] bg-[#161A22] text-[#EAECEF] hover:border-[#343C4E] hover:text-white'
                }`}
              >
                <Layers className="h-3.5 w-3.5 text-cyan-300" />
                <span>Technical</span>
                <span className="rounded bg-[#080A0F] px-1.5 py-0.5 text-[10.5px] sm:text-[11px] font-mono-tabular text-cyan-300 border border-[#232834]">
                  {Object.values(indicators).filter((x) => x.enabled).length}
                </span>
                <ChevronDown
                  className={`h-3.5 w-3.5 text-[#8B93A3] transition-transform ${
                    showTechnicalPanel ? 'rotate-180' : ''
                  }`}
                />
              </button>
            )}

            <div className="flex items-center gap-0.5 rounded-lg border border-[#232834] bg-[#161A22] p-0.5 text-[11px] sm:text-sm">
              <button
                type="button"
                onClick={() => switchChartExchangeOrMarket(chartTarget.exchangeId, 'spot')}
                className={`rounded-md px-2 sm:px-2.5 py-1 font-semibold cursor-pointer border transition-colors ${
                  chartTarget.marketType === 'spot'
                    ? 'bg-[#080A0F] text-[#16C784] border-[#2B313F]'
                    : 'border-transparent text-[#8B93A3] hover:text-white'
                }`}
              >
                SPOT
              </button>
              <button
                type="button"
                onClick={() => switchChartExchangeOrMarket(chartTarget.exchangeId, 'futures')}
                className={`rounded-md px-2 sm:px-2.5 py-1 font-semibold cursor-pointer border transition-colors ${
                  chartTarget.marketType === 'futures'
                    ? 'bg-[#080A0F] text-amber-300 border-[#2B313F]'
                    : 'border-transparent text-[#8B93A3] hover:text-white'
                }`}
              >
                PERP
              </button>
            </div>

            <button
              type="button"
              onClick={() => setChartEngine((e) => (e === 'pro' ? 'tradingview' : 'pro'))}
              className="rounded-lg border border-[#232834] bg-[#161A22] px-2 sm:px-3 py-1.5 text-[11px] sm:text-sm font-semibold text-[#EAECEF] hover:border-[#343C4E] hover:text-white cursor-pointer whitespace-nowrap"
            >
              {chartEngine === 'pro' ? 'TradingView Embed' : 'Pro Real-Time Chart'}
            </button>

            {allowChartFullscreen && (
              <button
                type="button"
                onClick={() => setChartFullscreen((f) => !f)}
                className={`inline-flex items-center gap-1 sm:gap-1.5 rounded-lg border px-2 sm:px-3 py-1.5 text-[11px] sm:text-sm font-semibold cursor-pointer whitespace-nowrap ${
                  chartFullscreen
                    ? 'border-rose-400/60 bg-rose-500/15 text-rose-200 hover:bg-rose-500/25'
                    : 'border-[#232834] bg-[#161A22] text-white hover:border-[#343C4E]'
                }`}
              >
                {chartFullscreen ? (
                  <>
                    <Minimize2 className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                    <span>Exit Full Screen (Esc)</span>
                  </>
                ) : (
                  <>
                    <Maximize2 className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                    <span>Full Screen</span>
                  </>
                )}
              </button>
            )}
          </div>
        </div>

        {/* Today / 1H Loser & Gainer Options */}
        <div className="flex flex-wrap items-center justify-end gap-2 border-t border-[#1E232D] pt-2">
          <div className="flex items-center justify-between sm:justify-end gap-2 w-full lg:w-auto">
            <ChartMoversControls
              futuresTickers={futuresTickers}
              activeSymbol={chartTarget.pair}
              universeExchange={chartExchangeFilter}
              sharedBubbles1h={{
                exchangeFilter: bubblesExchangeFilter,
                timeframe: bubblesTimeframe,
                response: bubblesFeed.response,
                fetching: bubblesFeed.fetching,
                fetchError: bubblesFeed.fetchError,
                lastSyncIso: bubblesFeed.lastSyncIso,
                refresh: bubblesFeed.refreshBubbles,
              }}
              onSelectToken={(item) => {
                setChartTarget({
                  exchangeId: item.exchangeId,
                  exchange: item.exchange,
                  marketType: item.marketType,
                  pair: item.pair,
                  displayPair: item.displayPair,
                  tvSymbol: item.tradingViewSymbol,
                });
                if (item.targetInterval) {
                  setChartInterval(item.targetInterval);
                }
              }}
            />
          </div>
        </div>
      </div>

      {/* Technical Indicators Panel (opened via Technical icon button in both Standard & Fullscreen) */}
      {chartEngine === 'pro' && showTechnicalPanel && (
        <div className={chartFullscreen ? 'shrink-0 max-h-[260px] overflow-y-auto' : ''}>
          <IndicatorSelectorPanel
            settings={indicators}
            onChange={setIndicators}
            onReset={() => setIndicators(buildDefaultIndicatorsFromCms(config.liveMarket.defaultIndicators))}
            onRemoveAll={() => setIndicators(buildDefaultIndicatorsFromCms([]))}
          />
        </div>
      )}

      <div className={chartFullscreen ? 'flex-1 min-h-0 w-full' : 'w-full'}>
        {chartEngine === 'tradingview' ? (
          <TradingViewWidget
            symbol={chartTarget.tvSymbol}
            interval={chartInterval}
            showIndicators={Object.values(indicators).some((x) => x.enabled)}
            heightClass={
              chartFullscreen
                ? 'h-full'
                : 'w-full h-[400px] min-h-[370px] max-h-[520px] sm:h-[calc(100dvh-124px)] sm:min-h-[560px] md:h-[var(--twr-chart-h)] md:max-h-none'
            }
            heightStyle={
              chartFullscreen
                ? undefined
                : ({
                    '--twr-chart-h': `clamp(660px, calc(100vh - 118px), ${Math.min(chartHeightPx, 1180)}px)`,
                  } as CSSProperties)
            }
          />
        ) : (
          <ProCryptoChart
            exchangeId={chartTarget.exchangeId}
            marketType={chartTarget.marketType}
            pair={chartTarget.pair}
            interval={chartInterval}
            indicators={indicators}
            showLogo={showWatermarkLogo}
            onToggleShowLogo={() => setShowWatermarkLogo((v) => !v)}
            alertBubbles={bubblesFeed.activeAlertBubbles}
            onSelectAlertBubble={(alert) => {
              setChartTarget({
                exchangeId: alert.exchangeId,
                exchange: alert.exchange,
                marketType: 'futures',
                pair: alert.pair,
                displayPair: alert.displayPair,
                tvSymbol: alert.tradingViewSymbol,
              });
              setChartInterval('1h');
            }}
            onSelectInterval={setChartInterval}
            enableOrderBook={false}
            staleThresholdSeconds={config.liveMarket.staleWarningSeconds ?? 18}
            isFullscreen={chartFullscreen}
            onToggleFullscreen={
              allowChartFullscreen ? () => setChartFullscreen((f) => !f) : undefined
            }
            heightClass={
              chartFullscreen
                ? 'h-full'
                : 'w-full h-[400px] min-h-[370px] max-h-[520px] sm:h-[calc(100dvh-124px)] sm:min-h-[560px] md:h-[var(--twr-chart-h)] md:max-h-none'
            }
            heightStyle={
              chartFullscreen
                ? undefined
                : ({
                    '--twr-chart-h': `clamp(660px, calc(100vh - 118px), ${Math.min(chartHeightPx, 1180)}px)`,
                  } as CSSProperties)
            }
          />
        )}
      </div>

    </div>
  );

  const bgMode = config.designTheme.backgroundMode || 'real';
  const rootBgClass =
    bgMode === 'dark'
      ? 'bg-[#000000]'
      : bgMode === 'multicolor' || bgMode === 'video'
        ? 'bg-transparent'
        : 'bg-[#080A0F]';

  return (
    <div className={`dm-coinglass-theme relative overflow-hidden w-full ${rootBgClass}`}>
      {(bgMode === 'multicolor' || bgMode === 'video') && (
        <CinematicSectionBackdrop variant="live-market" />
      )}
      <div className="relative z-10 w-full px-2.5 pt-2.5 pb-20 space-y-3 sm:px-6 lg:px-8 sm:py-8 sm:space-y-6">
        {/* Page Title & Live WebSocket Connection Telemetry */}
        <div className="flex flex-col gap-2.5 sm:gap-5 lg:flex-row lg:items-start lg:justify-between pb-1 sm:pb-2">
          <div className="space-y-1 sm:space-y-2 max-w-3xl">
            <p className="text-[10.5px] sm:text-sm font-extrabold tracking-[0.12em] sm:tracking-[0.16em] text-amber-300 uppercase drop-shadow-[0_0_12px_rgba(250,204,21,0.45)]">
              Multi-Exchange Real-Time WebSocket Engine
            </p>
            <div className="flex items-center justify-between gap-2">
              <h1 className="lm-3d-hero-title text-xl leading-tight sm:text-5xl lg:text-[3.3rem]">
                {config.liveMarket.heading}
              </h1>
              <button
                type="button"
                onClick={() => setMobileShowOverview((v) => !v)}
                className="md:hidden inline-flex items-center gap-1 rounded-full border border-cyan-400/50 bg-[#081635]/90 px-2.5 py-1.5 text-[11px] font-bold text-cyan-100 cursor-pointer shrink-0 shadow-[0_0_14px_-4px_rgba(34,211,238,0.45)]"
              >
                <span>{mobileShowOverview ? 'Hide Stats' : 'Market Stats'}</span>
                {mobileShowOverview ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
              </button>
            </div>
            <p className="hidden sm:block max-w-2xl text-sm sm:text-base font-medium leading-relaxed text-slate-200/90">
              {config.liveMarket.subheading}
            </p>
          </div>

          {/* Mobile Clean Tab Strip & Multi-Exchange Telemetry Row */}
          <div className="flex md:hidden flex-col gap-2 w-full">
            <div className="flex items-center justify-between gap-2 rounded-xl border border-cyan-500/25 bg-[#081533]/85 px-2.5 py-1.5 backdrop-blur-md">
              <div className="flex items-center gap-2.5 text-[11px] font-semibold overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                {[
                  { label: 'BIN', st: binanceFutWs },
                  { label: 'BYB', st: bybitWs },
                  { label: 'OKX', st: okxWs },
                  { label: 'MEXC', st: mexcWs },
                ].map((s) => (
                  <span key={s.label} className="inline-flex items-center gap-1 shrink-0 text-slate-200">
                    <span className={`h-2 w-2 rounded-full ${s.st.dotClass}`} />
                    <span>{s.label}</span>
                  </span>
                ))}
              </div>
              <button
                type="button"
                onClick={fetchMarketData}
                aria-label="Sync market data"
                className="inline-flex shrink-0 items-center gap-1 rounded-full border border-cyan-400/50 bg-[#0A1E46] px-2.5 py-1 text-[11px] font-bold text-cyan-100 cursor-pointer"
              >
                <RefreshCw className="h-3 w-3 text-cyan-300" />
                <span>Sync</span>
              </button>
            </div>
            <div className="grid grid-cols-4 gap-1.5 w-full">
              <button
                type="button"
                onClick={() => document.getElementById('live-chart-section')?.scrollIntoView({ behavior: 'smooth' })}
                className="min-h-[38px] rounded-xl border border-amber-400/50 bg-amber-500/15 px-1.5 py-1.5 text-[11px] font-bold text-amber-200 cursor-pointer text-center whitespace-nowrap"
              >
                Pro Chart
              </button>
              {showBubbles && (
                <button
                  type="button"
                  onClick={() => document.getElementById('futures-bubbles-section')?.scrollIntoView({ behavior: 'smooth' })}
                  className="min-h-[38px] rounded-xl border border-cyan-400/50 bg-cyan-500/18 px-1.5 py-1.5 text-[11px] font-bold text-cyan-100 cursor-pointer text-center whitespace-nowrap"
                >
                  Bubbles
                </button>
              )}
              {showRsi && (
                <button
                  type="button"
                  onClick={() => document.getElementById('live-rsi-section')?.scrollIntoView({ behavior: 'smooth' })}
                  className="min-h-[38px] rounded-xl border border-emerald-400/40 bg-emerald-500/15 px-1.5 py-1.5 text-[11px] font-bold text-emerald-200 cursor-pointer text-center whitespace-nowrap"
                >
                  RSI Heat
                </button>
              )}
              <button
                type="button"
                onClick={() => document.getElementById('market-screener-section')?.scrollIntoView({ behavior: 'smooth' })}
                className="min-h-[38px] rounded-xl border border-slate-600/70 bg-[#0A1736]/90 px-1.5 py-1.5 text-[11px] font-bold text-slate-200 cursor-pointer text-center whitespace-nowrap"
              >
                Screener
              </button>
            </div>
          </div>

          {/* Genuine WebSocket & REST Sync Status (Desktop) */}
          <div className="hidden md:flex flex-col items-start lg:items-start gap-2.5 text-xs sm:text-sm max-w-full lg:max-w-[660px]">
            <div className="flex flex-wrap items-center gap-x-3.5 gap-y-1.5 rounded-2xl border border-cyan-400/35 bg-gradient-to-r from-[#0C1D44]/88 via-[#081533]/92 to-[#10204A]/88 px-4 py-2.5 backdrop-blur-xl shadow-[0_0_26px_-8px_rgba(34,211,238,0.45),inset_0_1px_0_rgba(186,230,253,0.28)]">
              {[
                { name: 'Binance Spot', st: binanceSpotWs },
                { name: 'Binance Perp', st: binanceFutWs },
                { name: 'Bybit WS', st: bybitWs },
                { name: 'OKX WS', st: okxWs },
                { name: 'MEXC Spot', st: mexcWs },
              ].map((s) => (
                <div key={s.name} className="inline-flex items-center gap-1.5">
                  <span className={`h-2 w-2 rounded-full ${s.st.dotClass} shadow-[0_0_8px_currentColor]`} />
                  <span className="font-medium text-slate-200">{s.name}:</span>
                  <span className={`font-bold ${s.st.colorClass}`}>{s.st.text}</span>
                </div>
              ))}
              {(wsStatus.lastMessageAt || lastRestSync) && (
                <span className="border-l border-cyan-400/25 pl-3 font-mono-tabular text-xs text-slate-300">
                  Last update:{' '}
                  <span className="font-bold text-white">
                    {new Date(wsStatus.lastMessageAt || lastRestSync!).toLocaleTimeString()}
                  </span>
                </span>
              )}
            </div>

            <button
              type="button"
              onClick={fetchMarketData}
              className="inline-flex items-center gap-2 rounded-full border-2 border-cyan-300/65 bg-gradient-to-b from-[#122C5C]/90 via-[#0B1E44]/92 to-[#071330]/95 px-5 py-1.5 text-sm font-extrabold tracking-wide text-cyan-100 shadow-[0_0_20px_-4px_rgba(34,211,238,0.6),inset_0_1px_0_rgba(255,255,255,0.38)] transition-all duration-200 hover:-translate-y-0.5 hover:border-cyan-200 hover:text-white cursor-pointer"
            >
              <RefreshCw className="h-3.5 w-3.5 text-cyan-300" />
              <span>Sync REST</span>
            </button>
          </div>
        </div>

        {/* Warning Banners if any REST feed degraded or WS streams stale */}
        {(restError || wsStatus.staleStreams.length > 0) && (
          <div className="rounded-xl border border-amber-400/70 bg-gradient-to-r from-amber-500/18 via-amber-900/28 to-amber-500/18 backdrop-blur-md px-4 py-2.5 flex items-center justify-between gap-3 text-xs sm:text-sm text-amber-100 shadow-[0_0_24px_-6px_rgba(245,158,11,0.55),inset_0_1px_0_rgba(253,224,71,0.35)]">
            <AlertTriangle className="h-4 w-4 text-amber-300 shrink-0 drop-shadow-[0_0_6px_rgba(250,204,21,0.8)]" />
            <div className="flex-1 space-y-0.5">
              {restError && (
                <div>
                  <span className="font-bold text-amber-200">Provider Warning:</span> {restError}{' '}
                  {lastRestSync && `Last REST sync attempt: ${new Date(lastRestSync).toLocaleTimeString()}.`}
                </div>
              )}
              {wsStatus.staleStreams.length > 0 && (
                <div>
                  <span className="font-bold text-amber-200">Stale WebSocket Warning:</span>{' '}
                  {wsStatus.staleStreams.join(', ')} has not received live ticks recently. Displayed prices wait for verified updates and are never simulated.
                </div>
              )}
            </div>
            <AlertTriangle className="h-4 w-4 text-amber-300 shrink-0 hidden sm:block drop-shadow-[0_0_6px_rgba(250,204,21,0.8)]" />
          </div>
        )}

        {/* LIVE MARKET OVERVIEW CARDS (collapsible on mobile so Chart & Bubbles are immediately reachable) */}
        <div className={`${mobileShowOverview ? 'block' : 'hidden'} md:block space-y-2.5 sm:space-y-5`}>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-2 sm:gap-4">
            <div className="lm-stat-card-1 rounded-xl sm:rounded-2xl p-2.5 sm:p-5 space-y-0.5 sm:space-y-1 transition-transform duration-200 hover:-translate-y-0.5">
              <div className="text-[11px] sm:text-sm font-semibold text-slate-100/90 truncate">
                Tracked Cryptocurrencies
              </div>
              <div className="lm-3d-stat-value text-xl sm:text-[2.6rem] py-0.5">
                {overview ? overview.totalUniqueCoins.toLocaleString() : '—'}
              </div>
              <div className="text-[10px] sm:text-xs font-medium text-teal-200/90 truncate">
                Across Binance · Bybit · OKX · MEXC
              </div>
            </div>

            <div className="lm-stat-card-2 rounded-xl sm:rounded-2xl p-2.5 sm:p-5 space-y-0.5 sm:space-y-1 transition-transform duration-200 hover:-translate-y-0.5">
              <div className="text-[11px] sm:text-sm font-semibold text-slate-100/90 truncate">
                Live Trading Pairs
              </div>
              <div className="lm-3d-stat-value text-xl sm:text-[2.6rem] py-0.5">
                {overview
                  ? overview.totalPairs.toLocaleString()
                  : (spotTickers.length + futuresTickers.length).toLocaleString()}
              </div>
              <div className="text-[10px] sm:text-xs font-semibold truncate">
                <span className="text-emerald-300">{spotTickers.length} Spot</span>{' '}
                <span className="text-slate-300">·</span>{' '}
                <span className="text-amber-200">{futuresTickers.length} USDT Perpetuals</span>
              </div>
            </div>

            <div className="lm-stat-card-3 rounded-xl sm:rounded-2xl p-2.5 sm:p-5 space-y-0.5 sm:space-y-1 transition-transform duration-200 hover:-translate-y-0.5">
              <div className="text-[11px] sm:text-sm font-semibold text-slate-100/90 truncate">
                Bitcoin Dominance (CoinGecko)
              </div>
              <div className="lm-3d-gold-value text-xl sm:text-[2.3rem] py-0.5 truncate">
                {overview?.global.btcDominance !== null && overview?.global.btcDominance !== undefined
                  ? `${overview.global.btcDominance.toFixed(2)}%`
                  : 'Unavailable'}
              </div>
              <div className="text-[10px] sm:text-xs font-medium text-amber-100/85 truncate">
                ETH Dom:{' '}
                {overview?.global.ethDominance !== null && overview?.global.ethDominance !== undefined
                  ? `${overview.global.ethDominance.toFixed(2)}%`
                  : '—'}
              </div>
            </div>

            <div className="lm-stat-card-4 rounded-xl sm:rounded-2xl p-2.5 sm:p-5 space-y-0.5 sm:space-y-1 transition-transform duration-200 hover:-translate-y-0.5">
              <div className="text-[11px] sm:text-sm font-semibold text-slate-100/90 truncate">
                Global Market Cap &amp; 24h Vol
              </div>
              <div className="lm-3d-stat-value text-xl sm:text-[2.3rem] py-0.5 truncate">
                {formatUsdCompact(overview?.global.totalMarketCapUsd ?? null)}
              </div>
              <div className="text-[10px] sm:text-sm font-mono-tabular font-semibold text-violet-200/90 truncate">
                24h Vol: {formatUsdCompact(overview?.global.totalVolume24hUsd ?? null)}
              </div>
            </div>
          </div>

          {/* SPOTLIGHTS: TOP GAINERS, TOP LOSERS, HIGHEST VOLUME, TRENDING */}
          <div className="grid gap-2.5 sm:gap-4 md:grid-cols-2 xl:grid-cols-4">
            {/* Top Gainers */}
            <div className="rounded-xl border border-[#1E232D] bg-[#0E1117] p-2.5 sm:p-4 space-y-2 sm:space-y-2.5">
              <div className="flex items-center justify-between px-1">
                <span className="inline-flex items-center gap-1.5 sm:gap-2 text-xs sm:text-[15px] font-semibold text-[#EAECEF]">
                  <TrendingUp className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-[#16C784]" />
                  Top Gainers ({marketType === 'spot' ? 'Spot' : 'Futures'})
                </span>
              </div>
              <div className="space-y-1 sm:space-y-1.5">
                {spotlights.topGainers.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => openCoinDetails(c.baseSymbol)}
                    className="flex w-full min-h-[36px] sm:min-h-[44px] items-center justify-between gap-2 rounded-lg border border-[#1E232D] bg-[#12161E] px-2 py-1.5 sm:px-3 sm:py-2 text-xs sm:text-[13px] hover:border-[#2B313F] hover:bg-[#161A22] cursor-pointer transition-colors"
                  >
                    <span className="font-semibold text-white truncate text-left min-w-0">
                      {c.baseSymbol}{' '}
                      <span className="text-[11px] font-medium text-[#8B93A3]">{c.exchange}</span>
                    </span>
                    <SpotlightSparkline
                      seed={c.id}
                      changePct={c.change24h}
                      high={c.high24h}
                      low={c.low24h}
                      price={c.lastPrice}
                      tone="green"
                    />
                    <span className="font-mono-tabular text-xs sm:text-[13.5px] font-semibold text-[#16C784] shrink-0">
                      +{c.change24h.toFixed(2)}%
                    </span>
                  </button>
                ))}
              </div>
            </div>

            {/* Top Losers */}
            <div className="rounded-xl border border-[#1E232D] bg-[#0E1117] p-2.5 sm:p-4 space-y-2 sm:space-y-2.5">
              <div className="flex items-center justify-between px-1">
                <span className="inline-flex items-center gap-1.5 sm:gap-2 text-xs sm:text-[15px] font-semibold text-[#EAECEF]">
                  <TrendingDown className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-[#EA3943]" />
                  Top Losers ({marketType === 'spot' ? 'Spot' : 'Futures'})
                </span>
              </div>
              <div className="space-y-1 sm:space-y-1.5">
                {spotlights.topLosers.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => openCoinDetails(c.baseSymbol)}
                    className="flex w-full min-h-[36px] sm:min-h-[44px] items-center justify-between gap-2 rounded-lg border border-[#1E232D] bg-[#12161E] px-2 py-1.5 sm:px-3 sm:py-2 text-xs sm:text-[13px] hover:border-[#2B313F] hover:bg-[#161A22] cursor-pointer transition-colors"
                  >
                    <span className="font-semibold text-white truncate text-left min-w-0">
                      {c.baseSymbol}{' '}
                      <span className="text-[11px] font-medium text-[#8B93A3]">{c.exchange}</span>
                    </span>
                    <SpotlightSparkline
                      seed={c.id}
                      changePct={c.change24h}
                      high={c.high24h}
                      low={c.low24h}
                      price={c.lastPrice}
                      tone="pink"
                    />
                    <span className="font-mono-tabular text-xs sm:text-[13.5px] font-semibold text-[#EA3943] shrink-0">
                      {c.change24h.toFixed(2)}%
                    </span>
                  </button>
                ))}
              </div>
            </div>

            {/* Highest Volume */}
            <div className="rounded-xl border border-[#1E232D] bg-[#0E1117] p-2.5 sm:p-4 space-y-2 sm:space-y-2.5">
              <div className="flex items-center justify-between px-1">
                <span className="inline-flex items-center gap-1.5 sm:gap-2 text-xs sm:text-[15px] font-semibold text-[#EAECEF]">
                  <BarChart3 className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-[#38BDF8]" />
                  Highest 24h Volume
                </span>
              </div>
              <div className="space-y-1 sm:space-y-1.5">
                {spotlights.topVolume.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => openCoinDetails(c.baseSymbol)}
                    className="flex w-full min-h-[36px] sm:min-h-[44px] items-center justify-between gap-2 rounded-lg border border-[#1E232D] bg-[#12161E] px-2 py-1.5 sm:px-3 sm:py-2 text-xs sm:text-[13px] hover:border-[#2B313F] hover:bg-[#161A22] cursor-pointer transition-colors"
                  >
                    <span className="font-semibold text-white truncate text-left min-w-0">
                      {c.baseSymbol}{' '}
                      <span className="text-[11px] font-medium text-[#8B93A3]">{c.exchange}</span>
                    </span>
                    <SpotlightSparkline
                      seed={c.id}
                      changePct={c.change24h}
                      high={c.high24h}
                      low={c.low24h}
                      price={c.lastPrice}
                      tone="cyan"
                    />
                    <span className="font-mono-tabular text-xs sm:text-[13.5px] font-semibold text-white shrink-0">
                      {formatUsdCompact(c.volume24hUsd)}
                    </span>
                  </button>
                ))}
              </div>
            </div>

            {/* CoinGecko Trending */}
            <div className="rounded-xl border border-[#1E232D] bg-[#0E1117] p-2.5 sm:p-4 space-y-2 sm:space-y-2.5">
              <div className="flex items-center justify-between px-1">
                <span className="inline-flex items-center gap-1.5 sm:gap-2 text-xs sm:text-[15px] font-semibold text-[#EAECEF]">
                  <Flame className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-amber-400" />
                  Trending (CoinGecko)
                </span>
              </div>
              <div className="space-y-1 sm:space-y-1.5">
                {(overview?.trending || []).slice(0, 5).map((t) => {
                  const pct = t.priceChange24h ?? 0;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => openCoinDetails(t.symbol)}
                      className="flex w-full min-h-[36px] sm:min-h-[44px] items-center justify-between gap-2 rounded-lg border border-[#1E232D] bg-[#12161E] px-2 py-1.5 sm:px-3 sm:py-2 text-xs sm:text-[13px] hover:border-[#2B313F] hover:bg-[#161A22] cursor-pointer transition-colors"
                    >
                      <span className="font-semibold text-white truncate text-left min-w-0">
                        {t.symbol}{' '}
                        <span className="text-[11px] font-medium text-[#8B93A3]">{t.name}</span>
                      </span>
                      <SpotlightSparkline
                        seed={t.id}
                        changePct={pct}
                        tone={pct >= 0 ? 'green' : 'gold'}
                      />
                      <span
                        className={`font-mono-tabular text-xs sm:text-[13.5px] font-semibold shrink-0 ${
                          pct >= 0 ? 'text-[#16C784]' : 'text-[#EA3943]'
                        }`}
                      >
                        {t.priceChange24h !== null
                          ? `${t.priceChange24h >= 0 ? '+' : ''}${t.priceChange24h.toFixed(1)}%`
                          : t.marketCapRank
                            ? `#${t.marketCapRank}`
                            : '—'}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>

        {/* INTERACTIVE REAL-TIME PRO TERMINAL & FULL-SCREEN PORTAL */}
        {chartFullscreen && typeof document !== 'undefined'
          ? createPortal(chartWorkspaceNode, document.body)
          : chartWorkspaceNode}

        {/* FUTURES CRYPTO BUBBLES & LIVE FUTURES RSI HEATMAP BELOW MAIN CHART */}
        {(showBubbles || showRsi) && (
          <div
            className={
              showBubbles && showRsi && panelsLayout !== 'stacked'
                ? 'grid grid-cols-1 xl:grid-cols-2 gap-3 sm:gap-5 items-stretch'
                : 'grid grid-cols-1 gap-3 sm:gap-5'
            }
          >
            {showBubbles && (
              <div
                className={`w-full flex flex-col ${
                  showRsi && panelsLayout !== 'stacked'
                    ? panelsLayout === 'swapped-side-by-side'
                      ? 'xl:order-2'
                      : 'xl:order-1'
                    : ''
                }`}
              >
                <CryptoBubblesPanel
                  futuresTickers={futuresTickers}
                  activePair={chartTarget.pair}
                  activeExchangeId={chartTarget.exchangeId}
                  activeMarketType={chartTarget.marketType}
                  maxBubbles={config.liveMarket.cryptoBubblesCount ?? 220}
                  loading={loading}
                  disconnectedError={restError}
                  sharedFeed={{
                    response: bubblesFeed.response,
                    items: bubblesFeed.items,
                    fetching: bubblesFeed.fetching,
                    fetchError: bubblesFeed.fetchError,
                    lastSyncIso: bubblesFeed.lastSyncIso,
                    refresh: bubblesFeed.refreshBubbles,
                    timeframe: bubblesTimeframe,
                    onTimeframeChange: setBubblesTimeframe,
                    exchangeFilter: bubblesExchangeFilter,
                    onExchangeFilterChange: setBubblesExchangeFilter,
                  }}
                  onSelectFuturesContract={(contract) => {
                    setChartTarget({
                      exchangeId: contract.exchangeId,
                      exchange: contract.exchange,
                      marketType: 'futures',
                      pair: contract.pair,
                      displayPair: contract.displayPair,
                      tvSymbol: contract.tradingViewSymbol,
                    });
                    if (contract.targetInterval) {
                      setChartInterval(contract.targetInterval);
                    }
                    const el = document.getElementById('live-chart-section');
                    if (el) el.scrollIntoView({ behavior: 'smooth' });
                  }}
                />
              </div>
            )}

            {showRsi && (
              <div
                id="live-rsi-section"
                className={`w-full flex flex-col ${
                  showBubbles && panelsLayout !== 'stacked'
                    ? panelsLayout === 'swapped-side-by-side'
                      ? 'xl:order-1'
                      : 'xl:order-2'
                    : ''
                }`}
              >
                <RsiHeatmapPanel
                  futuresTickers={futuresTickers}
                  period={config.liveMarket.rsiPeriod ?? 14}
                  overbought={config.liveMarket.rsiOverbought ?? 70}
                  oversold={config.liveMarket.rsiOversold ?? 30}
                  defaultTimeframe={config.liveMarket.rsiDefaultTimeframe || '1h'}
                  availableTimeframes={config.liveMarket.rsiAvailableTimeframes}
                  coinCount={config.liveMarket.rsiCoinCount ?? 28}
                  refreshSeconds={config.liveMarket.panelsRefreshSeconds ?? 20}
                  activePair={chartTarget.pair}
                  activeExchangeId={chartTarget.exchangeId}
                  onSelectToken={(item) => {
                    const fmt = formatPairForExchange(item.symbol, item.exchangeId, 'futures');
                    setChartTarget({
                      exchangeId: item.exchangeId,
                      exchange: item.exchange,
                      marketType: 'futures',
                      pair: item.pair || fmt.pair,
                      displayPair: item.displayPair || fmt.displayPair,
                      tvSymbol: fmt.tvSymbol,
                    });
                    const el = document.getElementById('live-chart-section');
                    if (el) el.scrollIntoView({ behavior: 'smooth' });
                  }}
                />
              </div>
            )}
          </div>
        )}

        {/* SEPARATED SPOT / FUTURES MARKET TABS & ADVANCED SCREENER */}
        <div
          id="market-screener-section"
          className="rounded-2xl lm-glass-panel overflow-visible"
        >
          <div className="border-b border-[#1E232D] p-2.5 sm:p-5 space-y-2 sm:space-y-4">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-2 sm:gap-4">
              {/* Strictly Separated Market Tabs + Mobile Filter Toggle */}
              <div className="flex items-center justify-between gap-2 w-full lg:w-auto">
                <div className="flex items-center gap-0.5 rounded-lg border border-[#232834] bg-[#161A22] p-0.5">
                  <button
                    type="button"
                    onClick={() => setMarketType('spot')}
                    className={`rounded-md px-2.5 sm:px-4 py-1.5 text-[11px] sm:text-sm font-semibold cursor-pointer border transition-colors whitespace-nowrap ${
                      marketType === 'spot'
                        ? 'bg-[#080A0F] text-[#16C784] border-[#2B313F]'
                        : 'border-transparent text-[#8B93A3] hover:text-white'
                    }`}
                  >
                    SPOT ({spotTickers.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setMarketType('futures')}
                    className={`rounded-md px-2.5 sm:px-4 py-1.5 text-[11px] sm:text-sm font-semibold cursor-pointer border transition-colors whitespace-nowrap ${
                      marketType === 'futures'
                        ? 'bg-[#080A0F] text-white border-[#2B313F]'
                        : 'border-transparent text-[#8B93A3] hover:text-white'
                    }`}
                  >
                    FUTURES ({futuresTickers.length})
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => setMobileScreenerFiltersOpen((v) => !v)}
                  className="md:hidden inline-flex items-center gap-1 rounded-lg border border-[#232834] bg-[#161A22] px-2.5 py-1.5 text-[11px] font-semibold text-[#EAECEF] cursor-pointer shrink-0"
                >
                  <SlidersHorizontal className="h-3.5 w-3.5" />
                  <span>{mobileScreenerFiltersOpen ? 'Hide' : 'Filters'}</span>
                </button>
              </div>

              {/* Search + Exchange Filter */}
              <div className="flex flex-wrap items-center gap-2 sm:gap-3">
                <div className="relative w-full sm:w-64">
                  <Search className="pointer-events-none absolute left-3 top-1/2 z-10 h-4 w-4 -translate-y-1/2 text-cyan-300/80" />
                  <input
                    type="text"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Search coin or pair (BTC, SOL)..."
                    className="w-full rounded-lg border border-[#232834] bg-[#161A22] pl-9 pr-3 py-2 text-sm text-white placeholder:text-[#6B7280] focus:border-[#343C4E] focus:outline-none"
                  />
                </div>

                <div
                  ref={screenerExchangeMenuRef}
                  className={`${
                    mobileScreenerFiltersOpen ? 'block' : 'hidden'
                  } md:block relative`}
                >
                  <button
                    type="button"
                    aria-label="Screener Exchange"
                    aria-expanded={screenerExchangeMenuOpen}
                    onClick={() => setScreenerExchangeMenuOpen((o) => !o)}
                    className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs sm:text-sm font-semibold cursor-pointer transition-colors whitespace-nowrap ${
                      screenerExchangeMenuOpen
                        ? 'border-cyan-400/70 bg-[#080A0F] text-white'
                        : 'border-[#232834] bg-[#161A22] text-[#EAECEF] hover:border-[#343C4E] hover:text-white'
                    }`}
                  >
                    <Building2 className="h-3.5 w-3.5 text-cyan-300" />
                    <span>Exchange</span>
                    <span className="rounded bg-[#080A0F] px-1.5 py-0.5 text-[11px] font-mono-tabular capitalize text-cyan-300 border border-[#232834]">
                      {exchangeFilter === 'all'
                        ? 'All'
                        : exchangeFilter === 'okx'
                          ? 'OKX'
                          : exchangeFilter === 'mexc'
                            ? 'MEXC'
                            : exchangeFilter}
                    </span>
                    <ChevronDown className="h-3.5 w-3.5 text-[#8B93A3]" />
                  </button>

                  {screenerExchangeMenuOpen && (
                    <div className="absolute left-0 sm:left-auto sm:right-0 top-full z-50 mt-2 w-48 rounded-xl border border-[#2B313F] bg-[#0B0E14] p-1.5 shadow-2xl">
                      <div className="px-2.5 py-1.5 text-[10px] font-bold uppercase tracking-wider text-[#8B93A3] border-b border-[#1E232D] mb-1">
                        Exchange
                      </div>
                      <div className="flex flex-col gap-0.5">
                        {(['all', 'binance', 'bybit', 'okx', 'mexc'] as const).map((ex) => {
                          const active = exchangeFilter === ex;
                          return (
                            <button
                              key={ex}
                              type="button"
                              onClick={() => {
                                setExchangeFilter(ex);
                                setScreenerExchangeMenuOpen(false);
                              }}
                              className={`flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-left text-xs font-semibold capitalize cursor-pointer transition-colors ${
                                active
                                  ? 'bg-cyan-500/15 text-cyan-200 border border-cyan-400/40'
                                  : 'border border-transparent text-[#CBD5E1] hover:bg-[#161A22] hover:text-white'
                              }`}
                            >
                              <span>
                                {ex === 'all'
                                  ? 'All Exchanges'
                                  : ex === 'okx'
                                    ? 'OKX'
                                    : ex === 'mexc'
                                      ? 'MEXC'
                                      : ex}
                              </span>
                              {active && <span className="h-1.5 w-1.5 rounded-full bg-cyan-400" />}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Screener Presets */}
            <div
              className={`${
                mobileScreenerFiltersOpen ? 'flex' : 'hidden'
              } md:flex flex-wrap items-center justify-between gap-2 sm:gap-3 pt-1`}
            >
              <div className="flex flex-wrap items-center gap-0.5 rounded-lg border border-[#232834] bg-[#161A22] p-0.5">
                {[
                  { id: 'all', label: 'All Screened Pairs' },
                  { id: 'gainers', label: 'Top Gainers' },
                  { id: 'losers', label: 'Top Losers' },
                  { id: 'volume', label: 'Highest Volume' },
                  { id: 'volatility', label: 'High Volatility (24h Range)' },
                ].map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => setScreenerPreset(preset.id as ScreenerPreset)}
                    className={`rounded-md px-3 py-1.5 text-xs sm:text-sm font-semibold cursor-pointer border transition-colors ${
                      screenerPreset === preset.id
                        ? 'bg-[#080A0F] text-white border-[#2B313F]'
                        : 'border-transparent text-[#8B93A3] hover:text-white'
                    }`}
                  >
                    {preset.label}
                  </button>
                ))}
              </div>

              <div className="text-xs sm:text-sm font-mono-tabular text-[#8B93A3]">
                Showing {pagedRows.length} of {screenerRows.length} verified{' '}
                {marketType === 'spot' ? 'Spot' : 'USDT Perpetual'} pairs
              </div>
            </div>
          </div>

          {/* Mobile Quick Sort Bar (< md only) */}
          <div className="flex md:hidden items-center justify-between gap-2 border-b border-[#1E232D] bg-[#0B0E14]/90 px-2.5 py-2 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            <span className="text-[10.5px] font-bold uppercase tracking-wider text-slate-400 shrink-0">
              Sort:
            </span>
            <div className="flex items-center gap-1.5 shrink-0">
              {(
                [
                  { id: 'volume', label: '24h Vol' },
                  { id: 'change', label: '24h %' },
                  { id: 'price', label: 'Price' },
                  ...(marketType === 'futures'
                    ? ([{ id: 'funding', label: 'Funding' }] as Array<{ id: SortField; label: string }>)
                    : []),
                ] as Array<{ id: SortField; label: string }>
              ).map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => toggleSort(s.id)}
                  className={`inline-flex items-center gap-1 rounded-md border px-2 py-1 text-[11px] font-semibold cursor-pointer whitespace-nowrap ${
                    sortField === s.id
                      ? 'border-cyan-400/60 bg-cyan-500/15 text-cyan-200'
                      : 'border-[#232834] bg-[#161A22] text-slate-300'
                  }`}
                >
                  <span>{s.label}</span>
                  <ArrowUpDown className="h-3 w-3 opacity-80" />
                </button>
              ))}
            </div>
          </div>

          {/* Mobile Native Screener Cards (< md only) */}
          <div className="md:hidden max-h-[500px] overflow-y-auto divide-y divide-slate-800/80">
            {loading && (
              <div className="px-4 py-8">
                <TradeWithRoseLoader
                  size="sm"
                  message="Streaming multi-exchange Spot & USDT Perpetual tickers..."
                />
              </div>
            )}

            {!loading && pagedRows.length === 0 && (
              <div className="px-4 py-10 text-center text-sm text-slate-400">
                No matching cryptocurrency pairs found for your filter criteria.
              </div>
            )}

            {!loading &&
              pagedRows.map((item) => {
                const up = item.change24h >= 0;
                const priceFlash =
                  item.lastTickDir === 'up'
                    ? 'text-emerald-300'
                    : item.lastTickDir === 'down'
                      ? 'text-rose-300'
                      : 'text-white';
                return (
                  <div
                    key={item.id}
                    className="p-3 bg-[#090D16]/75 hover:bg-slate-900/60 space-y-2"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => openCoinDetails(item.baseSymbol)}
                        className="text-left min-w-0 cursor-pointer"
                      >
                        <div className="flex items-center gap-1.5">
                          <span className="font-display text-sm font-bold text-white truncate">
                            {item.displayPair}
                          </span>
                          <span
                            className={`rounded px-1.5 py-0.5 text-[9.5px] font-bold uppercase ${
                              item.marketType === 'futures'
                                ? 'bg-amber-500/15 text-amber-300 border border-amber-400/30'
                                : 'bg-emerald-500/15 text-emerald-300 border border-emerald-400/30'
                            }`}
                          >
                            {item.marketType === 'futures' ? 'PERP' : 'SPOT'}
                          </span>
                        </div>
                        <div className="text-[11px] text-slate-400 mt-0.5">
                          {item.exchange} ·{' '}
                          <span className={item.isLiveWs ? 'text-emerald-400 font-semibold' : 'text-slate-500'}>
                            {item.isLiveWs ? 'WS Live' : 'REST'}
                          </span>
                        </div>
                      </button>

                      <div className="text-right shrink-0">
                        <div className={`font-mono-tabular text-sm font-bold ${priceFlash}`}>
                          {formatPrice(item.lastPrice)}
                        </div>
                        <div
                          className={`inline-flex items-center justify-end gap-0.5 font-mono-tabular text-xs font-bold ${
                            up ? 'text-emerald-400' : 'text-rose-400'
                          }`}
                        >
                          {up ? (
                            <TrendingUp className="h-3 w-3" />
                          ) : (
                            <TrendingDown className="h-3 w-3" />
                          )}
                          <span>
                            {up ? '+' : ''}
                            {item.change24h.toFixed(2)}%
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-1 text-[11px] font-mono-tabular text-slate-400">
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 min-w-0">
                        <span>
                          Vol <strong className="text-slate-200">{formatUsdCompact(item.volume24hUsd)}</strong>
                        </span>
                        {item.marketType === 'futures' && item.fundingRate !== null && (
                          <span>
                            Fund{' '}
                            <strong className="text-amber-300">
                              {(item.fundingRate * 100).toFixed(4)}%
                            </strong>
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => selectForChart(item)}
                          className="min-h-[34px] rounded-lg border border-cyan-400/50 bg-cyan-500/15 px-3 py-1 text-[11px] font-bold text-cyan-200 hover:bg-cyan-500/25 cursor-pointer"
                        >
                          Chart
                        </button>
                        <button
                          type="button"
                          onClick={() => openCoinDetails(item.baseSymbol)}
                          aria-label={`Details for ${item.displayPair}`}
                          className="inline-flex min-h-[34px] items-center gap-1 rounded-lg border border-slate-700 bg-[#050B18] px-2.5 py-1 text-[11px] font-semibold text-slate-200 cursor-pointer"
                        >
                          <span>Details</span>
                          <ExternalLink className="h-3 w-3" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
          </div>

          {/* Desktop Live Data Table (md+ unchanged) */}
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-[#1E232D] bg-[#0B0E14] text-xs text-[#8B93A3]">
                <tr>
                  <th className="px-2 py-2.5 sm:px-4 sm:py-3.5 font-medium">Pair &amp; Exchange</th>
                  <th className="px-2 py-2.5 sm:px-4 sm:py-3.5 font-medium text-right">
                    <button type="button" onClick={() => toggleSort('price')} className="inline-flex items-center gap-1 hover:text-white cursor-pointer">
                      <span>Price</span>
                      <ArrowUpDown className="h-3.5 w-3.5" />
                    </button>
                  </th>
                  <th className="px-2 py-2.5 sm:px-4 sm:py-3.5 font-medium text-right">
                    <button type="button" onClick={() => toggleSort('change')} className="inline-flex items-center gap-1 hover:text-white cursor-pointer">
                      <span>24h %</span>
                      <ArrowUpDown className="h-3.5 w-3.5" />
                    </button>
                  </th>
                  {marketType === 'spot' ? (
                    <th className="px-2 py-2.5 sm:px-4 sm:py-3.5 font-medium text-right hidden md:table-cell">
                      Bid / Ask
                    </th>
                  ) : (
                    <>
                      <th className="px-2 py-2.5 sm:px-4 sm:py-3.5 font-medium text-right hidden md:table-cell">
                        Mark / Index
                      </th>
                      <th className="px-2 py-2.5 sm:px-4 sm:py-3.5 font-medium text-right">
                        <button type="button" onClick={() => toggleSort('funding')} className="inline-flex items-center gap-1 hover:text-white cursor-pointer">
                          <span>Funding</span>
                          <ArrowUpDown className="h-3.5 w-3.5" />
                        </button>
                      </th>
                      <th className="px-2 py-2.5 sm:px-4 sm:py-3.5 font-medium text-right hidden lg:table-cell">
                        <button type="button" onClick={() => toggleSort('oi')} className="inline-flex items-center gap-1 hover:text-white cursor-pointer">
                          <span>Open Interest</span>
                          <ArrowUpDown className="h-3.5 w-3.5" />
                        </button>
                      </th>
                    </>
                  )}
                  <th className="px-2 py-2.5 sm:px-4 sm:py-3.5 font-medium text-right hidden sm:table-cell">
                    <button type="button" onClick={() => toggleSort('volatility')} className="inline-flex items-center gap-1 hover:text-white cursor-pointer">
                      <span>24h High / Low</span>
                      <ArrowUpDown className="h-3.5 w-3.5" />
                    </button>
                  </th>
                  <th className="px-2 py-2.5 sm:px-4 sm:py-3.5 font-medium text-right">
                    <button type="button" onClick={() => toggleSort('volume')} className="inline-flex items-center gap-1 hover:text-white cursor-pointer">
                      <span>24h Vol</span>
                      <ArrowUpDown className="h-3.5 w-3.5" />
                    </button>
                  </th>
                  <th className="px-2 py-2.5 sm:px-4 sm:py-3.5 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70">
                {loading && (
                  <tr>
                    <td colSpan={8} className="px-4 py-8">
                      <TradeWithRoseLoader
                        size="sm"
                        message="Streaming multi-exchange Spot & USDT Perpetual tickers..."
                      />
                    </td>
                  </tr>
                )}

                {!loading && pagedRows.length === 0 && (
                  <tr>
                    <td colSpan={8} className="px-4 py-12 text-center text-base text-slate-400">
                      No matching cryptocurrency pairs found for your filter criteria.
                    </td>
                  </tr>
                )}

                {pagedRows.map((item) => {
                  const up = item.change24h >= 0;
                  const priceFlash =
                    item.lastTickDir === 'up'
                      ? 'text-emerald-300'
                      : item.lastTickDir === 'down'
                        ? 'text-rose-300'
                        : 'text-white';
                  return (
                    <tr
                      key={item.id}
                      className="hover:bg-slate-800/40 transition-colors"
                    >
                      <td className="px-2 py-2 sm:px-4 sm:py-3.5">
                        <button
                          type="button"
                          onClick={() => openCoinDetails(item.baseSymbol)}
                          className="text-left group cursor-pointer"
                        >
                          <div className="flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-white group-hover:text-cyan-300">
                            <span>{item.displayPair}</span>
                          </div>
                          <div className="text-[11px] sm:text-xs text-slate-400">
                            {item.exchange} · {item.contractType} ·{' '}
                            <span className={item.isLiveWs ? 'text-emerald-400' : 'text-slate-500'}>
                              {item.isLiveWs ? 'WS Live' : 'REST'}
                            </span>
                          </div>
                        </button>
                      </td>

                      <td className={`px-2 py-2 sm:px-4 sm:py-3.5 text-right text-xs sm:text-sm font-mono-tabular font-semibold transition-colors ${priceFlash}`}>
                        {formatPrice(item.lastPrice)}
                      </td>

                      <td className="px-2 py-2 sm:px-4 sm:py-3.5 text-right text-xs sm:text-sm font-mono-tabular">
                        <span
                          className={`inline-flex items-center justify-end gap-1 font-semibold ${
                            up ? 'text-emerald-400' : 'text-rose-400'
                          }`}
                        >
                          {up ? <TrendingUp className="h-3 w-3 sm:h-3.5 sm:w-3.5" /> : <TrendingDown className="h-3 w-3 sm:h-3.5 sm:w-3.5" />}
                          {up ? '+' : ''}
                          {item.change24h.toFixed(2)}%
                        </span>
                      </td>

                      {marketType === 'spot' ? (
                        <td className="px-2 py-2 sm:px-4 sm:py-3.5 text-right font-mono-tabular text-sm text-slate-300 hidden md:table-cell">
                          {item.bidPrice !== null && item.askPrice !== null
                            ? `${formatPrice(item.bidPrice)} / ${formatPrice(item.askPrice)}`
                            : '—'}
                        </td>
                      ) : (
                        <>
                          <td className="px-2 py-2 sm:px-4 sm:py-3.5 text-right font-mono-tabular text-sm text-slate-300 hidden md:table-cell">
                            <div>{formatPrice(item.markPrice)}</div>
                            <div className="text-xs text-slate-500">
                              Idx: {formatPrice(item.indexPrice)}
                            </div>
                          </td>
                          <td className="px-2 py-2 sm:px-4 sm:py-3.5 text-right font-mono-tabular text-xs sm:text-sm text-amber-300">
                            {item.fundingRate !== null ? `${(item.fundingRate * 100).toFixed(4)}%` : '—'}
                          </td>
                          <td className="px-2 py-2 sm:px-4 sm:py-3.5 text-right font-mono-tabular text-sm text-slate-300 hidden lg:table-cell">
                            {formatUsdCompact(item.openInterestUsd)}
                            {item.longShortRatio !== null && (
                              <div className="text-xs text-slate-400">
                                L/S: {item.longShortRatio.toFixed(2)}
                              </div>
                            )}
                          </td>
                        </>
                      )}

                      <td className="px-2 py-2 sm:px-4 sm:py-3.5 text-right font-mono-tabular text-xs sm:text-sm text-slate-300 hidden sm:table-cell">
                        <div>H: {formatPrice(item.high24h)}</div>
                        <div className="text-slate-500">L: {formatPrice(item.low24h)}</div>
                      </td>

                      <td className="px-2 py-2 sm:px-4 sm:py-3.5 text-right text-xs sm:text-sm font-mono-tabular text-slate-200">
                        {formatUsdCompact(item.volume24hUsd)}
                      </td>

                      <td className="px-2 py-2 sm:px-4 sm:py-3.5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1 sm:gap-1.5">
                          <button
                            type="button"
                            onClick={() => selectForChart(item)}
                            title="Load Live Terminal Chart"
                            className="rounded-md border border-slate-700 bg-[#050B18] px-2 py-1 sm:px-3 sm:py-1.5 text-[11px] sm:text-xs font-medium text-cyan-300 hover:border-cyan-400 cursor-pointer"
                          >
                            Chart
                          </button>
                          <button
                            type="button"
                            onClick={() => openCoinDetails(item.baseSymbol)}
                            title="Market Details"
                            className="rounded-md border border-slate-700 bg-[#050B18] p-1.5 sm:p-2 text-slate-300 hover:text-white cursor-pointer"
                          >
                            <ExternalLink className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Pagination Controls */}
          {totalPages > 1 && (
            <div className="flex items-center justify-between border-t border-slate-800 px-3 py-2.5 sm:px-5 sm:py-3.5 text-xs sm:text-sm">
              <span className="font-mono-tabular text-slate-400">
                Page {page} of {totalPages}
              </span>
              <div className="flex gap-2">
                <button
                  type="button"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="min-h-[36px] rounded-lg border border-slate-700 px-3 sm:px-3.5 py-1.5 text-slate-200 disabled:opacity-40 cursor-pointer"
                >
                  Previous
                </button>
                <button
                  type="button"
                  disabled={page >= totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  className="min-h-[36px] rounded-lg border border-slate-700 px-3 sm:px-3.5 py-1.5 text-slate-200 disabled:opacity-40 cursor-pointer"
                >
                  Next
                </button>
              </div>
            </div>
          )}
        </div>

        {/* SOURCE TRANSPARENCY & PROVIDER HEALTH MATRIX */}
        <div className="rounded-2xl lm-glass-panel p-4 sm:p-5 space-y-3 sm:space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div className="font-3d-chunky flex items-center gap-2 text-xs sm:text-sm font-bold uppercase tracking-wider text-cyan-300 drop-shadow-[0_0_8px_rgba(34,211,238,0.45)]">
              <Activity className="h-4 w-4 shrink-0" />
              <span>Data Source Transparency &amp; Provider Health</span>
            </div>
            <button
              type="button"
              onClick={() => setMobileShowProviders((v) => !v)}
              className="md:hidden inline-flex items-center gap-1 rounded-full border border-cyan-500/40 bg-[#050B18] px-3 py-1.5 text-xs font-bold text-slate-200 cursor-pointer shrink-0"
            >
              <span>{mobileShowProviders ? 'Hide' : `${providers.length} Feeds`}</span>
              {mobileShowProviders ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
            </button>
          </div>
          <div className={`${mobileShowProviders ? 'block' : 'hidden'} md:block space-y-3 sm:space-y-4`}>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {providers.map((p) => (
              <div key={p.id} className="rounded-xl border border-cyan-500/20 bg-[#061128]/85 p-3.5 text-sm space-y-1 shadow-[inset_0_1px_0_rgba(255,255,255,0.1)]">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-white">{p.name}</span>
                  <span
                    className={`font-mono-tabular text-xs font-semibold uppercase ${
                      p.status === 'live'
                        ? 'text-emerald-400'
                        : p.status === 'cached'
                          ? 'text-amber-300'
                          : 'text-rose-400'
                    }`}
                  >
                    {p.status}
                  </span>
                </div>
                <div className="text-xs sm:text-sm font-mono-tabular text-slate-400">
                  Pairs: {p.count} ·{' '}
                  {p.lastUpdatedAt ? new Date(p.lastUpdatedAt).toLocaleTimeString() : 'Not synced'}
                </div>
                {p.error && (
                  <div className="text-xs text-amber-300/90 leading-snug">{p.error}</div>
                )}
              </div>
            ))}
          </div>
          <p className="text-sm leading-relaxed text-slate-400">
            All prices, trades, order-book walls, and historical candles come directly from public Binance, Bybit, OKX, MEXC, and CoinGecko feeds.
            Spot and USDT Perpetual Futures remain strictly separated. No prices, volumes, or exchange signals are fabricated.
          </p>
          </div>
        </div>
      </div>
    </div>
  );
}
