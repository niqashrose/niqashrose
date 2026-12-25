import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Globe,
  Layers,
  RefreshCw,
  TrendingDown,
  TrendingUp,
  X,
} from 'lucide-react';
import type {
  BubbleTimeframe,
  ExchangeId,
  FvgScannerItem,
  FvgScannerResponse,
  FvgScannerTimeframe,
  FuturesBubbleItem,
  FuturesBubblesResponse,
  KlineInterval,
  MarketTickerItem,
} from '../types/market';
import {
  TokenExchangeScannerPanel,
  useTokenExchangeScan,
} from './TokenExchangeScanner';

type ScannerMenuMode = 'today' | '1h' | 'fvg-1d' | 'fvg-1h' | 'fvg-15m' | 'token-exchanges';
type MoverDirectionTab = 'gainers' | 'losers';
type FvgDirectionTab = 'bullish' | 'bearish';

interface RankedMoverRow {
  id: string;
  symbol: string;
  pair: string;
  displayPair: string;
  exchange: FuturesBubbleItem['exchange'] | MarketTickerItem['exchange'];
  exchangeId: ExchangeId;
  lastPrice: number;
  pctChange: number;
  volume24hUsd: number;
  tradingViewSymbol: string;
}

function normalizeTokenKey(symbol: string): string {
  const clean = symbol.toUpperCase().replace(/[^A-Z0-9]/g, '');
  return clean.replace(/^(1000000|100000|10000|1000|100|1M)(?=[A-Z]{2,})/, '') || clean;
}

function formatPrice(val: number | null | undefined): string {
  if (val === null || val === undefined || !Number.isFinite(val)) return '—';
  if (val >= 1000) {
    return `$${val.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  }
  if (val >= 1) {
    return `$${val.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 4 })}`;
  }
  return `$${val.toLocaleString(undefined, { minimumFractionDigits: 4, maximumFractionDigits: 6 })}`;
}

function formatPct(pct: number): string {
  const sign = pct > 0 ? '+' : '';
  return `${sign}${pct.toFixed(2)}%`;
}

function fvgTfFromMode(mode: ScannerMenuMode | null): FvgScannerTimeframe | null {
  if (mode === 'fvg-1d') return '1d';
  if (mode === 'fvg-1h') return '1h';
  if (mode === 'fvg-15m') return '15m';
  return null;
}

function formatFvgTfLabel(tf: FvgScannerTimeframe): string {
  if (tf === '1d') return '1D';
  if (tf === '1h') return '1H';
  return '15M';
}

export function ChartMoversControls({
  futuresTickers,
  activeSymbol = 'BTCUSDT',
  universeExchange = 'binance',
  sharedBubbles1h,
  onSelectToken,
}: {
  futuresTickers: MarketTickerItem[];
  activeSymbol?: string;
  universeExchange?: 'all' | ExchangeId;
  sharedBubbles1h?: {
    exchangeFilter: 'all' | ExchangeId;
    timeframe: BubbleTimeframe;
    response: FuturesBubblesResponse | null;
    fetching: boolean;
    fetchError: string | null;
    lastSyncIso: string | null;
    refresh: (silent?: boolean) => Promise<void> | void;
  };
  onSelectToken: (ticker: {
    exchangeId: ExchangeId;
    exchange: MarketTickerItem['exchange'];
    marketType: 'futures';
    pair: string;
    displayPair: string;
    tradingViewSymbol: string;
    targetInterval?: KlineInterval;
  }) => void;
}) {
  const [openMenu, setOpenMenu] = useState<ScannerMenuMode | null>(null);
  const [directionTab, setDirectionTab] = useState<MoverDirectionTab>('gainers');
  const [fvgTab, setFvgTab] = useState<FvgDirectionTab>('bullish');
  const tokenExchangeScan = useTokenExchangeScan(activeSymbol, { autoFetch: true });

  const canReuseShared1h = Boolean(
    sharedBubbles1h &&
      sharedBubbles1h.timeframe === '1h' &&
      sharedBubbles1h.exchangeFilter === universeExchange,
  );

  // Existing Loser / Gainer 1H & 24H fallback state when shared 1H feed has a different exchange/timeframe
  const [bubblesResp, setBubblesResp] = useState<FuturesBubblesResponse | null>(null);
  const [bubblesLoading, setBubblesLoading] = useState(true);
  const [bubblesError, setBubblesError] = useState<string | null>(null);
  const [last1HSyncIso, setLast1HSyncIso] = useState<string | null>(null);

  // Confirmed FVG Scanner state keyed by timeframe ('1d' | '1h' | '15m')
  const [fvgByTf, setFvgByTf] = useState<Partial<Record<FvgScannerTimeframe, FvgScannerResponse>>>({});
  const [fvgLoadingTf, setFvgLoadingTf] = useState<FvgScannerTimeframe | null>(null);
  const [fvgErrorByTf, setFvgErrorByTf] = useState<Partial<Record<FvgScannerTimeframe, string | null>>>({});

  const rootRef = useRef<HTMLDivElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  const [isMobileViewport, setIsMobileViewport] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth < 640 : false,
  );

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(max-width: 639px)');
    const sync = () => setIsMobileViewport(mq.matches);
    sync();
    mq.addEventListener('change', sync);
    return () => mq.removeEventListener('change', sync);
  }, []);

  const fetch1HBubbleUniverse = useCallback(
    async (silent = false) => {
      if (!silent) setBubblesLoading(true);
      try {
        const qs = new URLSearchParams({
          exchange: universeExchange,
          timeframe: '1h',
          limit: '260',
        });
        const resp = await fetch(`/api/market/futures/bubbles?${qs.toString()}`);
        const json = (await resp.json()) as FuturesBubblesResponse;
        if (!resp.ok || (json.status === 'unavailable' && (!json.items || json.items.length === 0))) {
          setBubblesError(json.error || '1H market feed is temporarily unavailable.');
        } else {
          setBubblesResp(json);
          setBubblesError(json.error || null);
          setLast1HSyncIso(json.updatedAt || new Date().toISOString());
        }
      } catch (err) {
        setBubblesError(
          err instanceof Error ? err.message : 'Unable to load 1H Crypto Bubble market data.',
        );
      } finally {
        setBubblesLoading(false);
      }
    },
    [universeExchange],
  );

  // Keep 1H Crypto Bubbles market universe warm only when not already shared from LiveMarketPage
  useEffect(() => {
    if (canReuseShared1h) return;
    fetch1HBubbleUniverse(false);
    const timer = window.setInterval(() => fetch1HBubbleUniverse(true), 20_000);
    return () => window.clearInterval(timer);
  }, [canReuseShared1h, fetch1HBubbleUniverse]);

  const effectiveBubblesResp = canReuseShared1h ? sharedBubbles1h!.response : bubblesResp;
  const effectiveBubblesLoading = canReuseShared1h ? sharedBubbles1h!.fetching : bubblesLoading;
  const effectiveBubblesError = canReuseShared1h ? sharedBubbles1h!.fetchError : bubblesError;
  const effectiveLast1HSyncIso = canReuseShared1h ? sharedBubbles1h!.lastSyncIso : last1HSyncIso;
  const refreshMoverUniverse = useCallback(() => {
    if (canReuseShared1h && sharedBubbles1h) {
      void sharedBubbles1h.refresh(false);
    } else {
      void fetch1HBubbleUniverse(false);
    }
  }, [canReuseShared1h, sharedBubbles1h, fetch1HBubbleUniverse]);

  const fetchFvgScan = useCallback(
    async (tf: FvgScannerTimeframe, silent = false) => {
      if (!silent) setFvgLoadingTf(tf);
      try {
        const qs = new URLSearchParams({
          exchange: universeExchange,
          timeframe: tf,
          limit: '90',
        });
        const resp = await fetch(`/api/market/futures/fvg-scanner?${qs.toString()}`);
        const json = (await resp.json()) as FvgScannerResponse;
        if (!resp.ok || (json.status === 'unavailable' && json.scannedCount === 0)) {
          setFvgErrorByTf((prev) => ({
            ...prev,
            [tf]: json.error || `Live ${formatFvgTfLabel(tf)} candle scan is temporarily unavailable.`,
          }));
        } else {
          setFvgByTf((prev) => ({ ...prev, [tf]: json }));
          setFvgErrorByTf((prev) => ({ ...prev, [tf]: json.error || null }));
        }
      } catch (err) {
        setFvgErrorByTf((prev) => ({
          ...prev,
          [tf]:
            err instanceof Error
              ? err.message
              : `Unable to scan ${formatFvgTfLabel(tf)} Futures candles.`,
        }));
      } finally {
        setFvgLoadingTf((curr) => (curr === tf ? null : curr));
      }
    },
    [universeExchange],
  );

  const activeFvgTf = fvgTfFromMode(openMenu);

  // Auto-scan immediately when an FVG option opens and refresh periodically as new candles form
  useEffect(() => {
    if (!activeFvgTf) return;
    const hasExisting = Boolean(fvgByTf[activeFvgTf]);
    fetchFvgScan(activeFvgTf, hasExisting);
    const intervalMs = activeFvgTf === '15m' ? 22_000 : activeFvgTf === '1h' ? 30_000 : 45_000;
    const timer = window.setInterval(() => fetchFvgScan(activeFvgTf, true), intervalMs);
    return () => window.clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeFvgTf, fetchFvgScan]);

  // Close on outside click or Escape key
  useEffect(() => {
    if (!openMenu) return;
    const onMouseDown = (e: MouseEvent) => {
      const target = e.target as Node;
      if (
        rootRef.current &&
        !rootRef.current.contains(target) &&
        (!dialogRef.current || !dialogRef.current.contains(target))
      ) {
        setOpenMenu(null);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpenMenu(null);
      }
    };
    document.addEventListener('mousedown', onMouseDown);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onMouseDown);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [openMenu]);

  // Fast lookup map of real-time WebSocket Futures prices & 24h changes
  const liveFuturesMap = useMemo(() => {
    const map = new Map<string, MarketTickerItem>();
    for (const t of futuresTickers) {
      if (t.marketType === 'futures' && t.lastPrice > 0) {
        map.set(t.id, t);
      }
    }
    return map;
  }, [futuresTickers]);

  // TODAY (24H) Top Gainers & Top Losers from genuine live Futures universe (deduplicated)
  const todayRankings = useMemo(() => {
    const baseItems = effectiveBubblesResp?.items || [];
    const deduped = new Map<string, RankedMoverRow>();

    const candidates: Array<{
      id: string;
      baseSymbol: string;
      pair: string;
      displayPair: string;
      exchange: MarketTickerItem['exchange'];
      exchangeId: ExchangeId;
      lastPrice: number;
      pct24h: number | null;
      volume24hUsd: number;
      tradingViewSymbol: string;
    }> = [];

    for (const item of baseItems) {
      const ws = liveFuturesMap.get(item.id);
      const price = ws && ws.lastPrice > 0 ? ws.lastPrice : item.lastPrice;
      const pct24h =
        ws && Number.isFinite(ws.change24h)
          ? Number(ws.change24h.toFixed(2))
          : item.changes['24h'];
      candidates.push({
        id: item.id,
        baseSymbol: item.baseSymbol,
        pair: item.pair,
        displayPair: item.displayPair,
        exchange: item.exchange,
        exchangeId: item.exchangeId,
        lastPrice: price,
        pct24h,
        volume24hUsd: ws?.volume24hUsd || item.volume24hUsd,
        tradingViewSymbol: item.tradingViewSymbol,
      });
    }

    for (const t of futuresTickers) {
      if (t.marketType !== 'futures' || t.lastPrice <= 0) continue;
      if (universeExchange !== 'all' && t.exchangeId !== universeExchange) continue;
      candidates.push({
        id: t.id,
        baseSymbol: t.baseSymbol,
        pair: t.pair,
        displayPair: t.displayPair,
        exchange: t.exchange,
        exchangeId: t.exchangeId,
        lastPrice: t.lastPrice,
        pct24h: Number.isFinite(t.change24h) ? Number(t.change24h.toFixed(2)) : null,
        volume24hUsd: t.volume24hUsd,
        tradingViewSymbol: t.tradingViewSymbol,
      });
    }

    for (const row of candidates) {
      if (row.pct24h === null || !Number.isFinite(row.pct24h) || row.lastPrice <= 0) continue;
      const key = normalizeTokenKey(row.baseSymbol);
      const existing = deduped.get(key);
      if (!existing || row.volume24hUsd > existing.volume24hUsd) {
        deduped.set(key, {
          id: row.id,
          symbol: row.baseSymbol,
          pair: row.pair,
          displayPair: row.displayPair,
          exchange: row.exchange,
          exchangeId: row.exchangeId,
          lastPrice: row.lastPrice,
          pctChange: row.pct24h,
          volume24hUsd: row.volume24hUsd,
          tradingViewSymbol: row.tradingViewSymbol,
        });
      }
    }

    const allRows = Array.from(deduped.values());
    const gainers = allRows
      .filter((r) => r.pctChange > 0)
      .sort((a, b) => b.pctChange - a.pctChange);
    const losers = allRows
      .filter((r) => r.pctChange < 0)
      .sort((a, b) => a.pctChange - b.pctChange);

    return { gainers, losers };
  }, [effectiveBubblesResp, futuresTickers, liveFuturesMap, universeExchange]);

  // 1H Top Gainers & Top Losers from the exact same Crypto Bubbles 1H universe + live WS ticks
  const oneHourRankings = useMemo(() => {
    const baseItems = effectiveBubblesResp?.items || [];
    const deduped = new Map<string, RankedMoverRow>();

    for (const item of baseItems) {
      if (item.marketType !== 'futures') continue;
      const ws = liveFuturesMap.get(item.id);
      const livePrice = ws && ws.lastPrice > 0 ? ws.lastPrice : item.lastPrice;
      const ref1h = item.refOpens?.['1h'];
      const pct1h =
        ws && ref1h && ref1h > 0
          ? Number((((livePrice - ref1h) / ref1h) * 100).toFixed(2))
          : item.changes['1h'];

      if (pct1h === null || !Number.isFinite(pct1h) || livePrice <= 0) continue;

      const key = normalizeTokenKey(item.baseSymbol);
      const existing = deduped.get(key);
      const vol = ws?.volume24hUsd || item.volume24hUsd;

      if (!existing || vol > existing.volume24hUsd) {
        deduped.set(key, {
          id: item.id,
          symbol: item.baseSymbol,
          pair: item.pair,
          displayPair: item.displayPair,
          exchange: item.exchange,
          exchangeId: item.exchangeId,
          lastPrice: livePrice,
          pctChange: pct1h,
          volume24hUsd: vol,
          tradingViewSymbol: item.tradingViewSymbol,
        });
      }
    }

    const allRows = Array.from(deduped.values());
    const gainers = allRows
      .filter((r) => r.pctChange > 0)
      .sort((a, b) => b.pctChange - a.pctChange);
    const losers = allRows
      .filter((r) => r.pctChange < 0)
      .sort((a, b) => a.pctChange - b.pctChange);

    return { gainers, losers };
  }, [effectiveBubblesResp, liveFuturesMap]);

  // Merge real-time WebSocket prices into active FVG scanner results without altering confirmed pattern status
  const liveFvgLists = useMemo(() => {
    if (!activeFvgTf) return { bullish: [] as FvgScannerItem[], bearish: [] as FvgScannerItem[] };
    const scan = fvgByTf[activeFvgTf];
    if (!scan) return { bullish: [] as FvgScannerItem[], bearish: [] as FvgScannerItem[] };

    const enrich = (items: FvgScannerItem[]): FvgScannerItem[] => {
      const seen = new Set<string>();
      const out: FvgScannerItem[] = [];
      for (const item of items) {
        if (!item.confirmed) continue;
        const canon = normalizeTokenKey(item.symbol);
        if (seen.has(canon)) continue;
        seen.add(canon);

        const tickerId = `${item.exchangeId}:futures:${item.pair}`;
        const ws = liveFuturesMap.get(tickerId);
        out.push({
          ...item,
          lastPrice: ws && ws.lastPrice > 0 ? ws.lastPrice : item.lastPrice,
          change24h: ws && Number.isFinite(ws.change24h) ? ws.change24h : item.change24h,
        });
      }
      return out;
    };

    return {
      bullish: enrich(scan.bullish),
      bearish: enrich(scan.bearish),
    };
  }, [activeFvgTf, fvgByTf, liveFuturesMap]);

  const toggleMenu = (mode: ScannerMenuMode) => {
    setOpenMenu((prev) => (prev === mode ? null : mode));
  };

  const isMoverOpen = openMenu === 'today' || openMenu === '1h';
  const isFvgOpen = activeFvgTf !== null;
  const activeMoverData = openMenu === '1h' ? oneHourRankings : todayRankings;
  const activeMoverList =
    directionTab === 'gainers' ? activeMoverData.gainers : activeMoverData.losers;
  const is1H = openMenu === '1h';
  const showMoverUnavailable =
    isMoverOpen &&
    !effectiveBubblesLoading &&
    activeMoverData.gainers.length === 0 &&
    activeMoverData.losers.length === 0;

  const currentFvgResp = activeFvgTf ? fvgByTf[activeFvgTf] : undefined;
  const currentFvgLoading = activeFvgTf ? fvgLoadingTf === activeFvgTf : false;
  const currentFvgError = activeFvgTf ? fvgErrorByTf[activeFvgTf] : null;
  const activeFvgList = fvgTab === 'bullish' ? liveFvgLists.bullish : liveFvgLists.bearish;
  const showFvgUnavailable =
    isFvgOpen &&
    !currentFvgLoading &&
    (!currentFvgResp || (currentFvgResp.status === 'unavailable' && currentFvgResp.scannedCount === 0));

  return (
    <div ref={rootRef} className="relative w-full sm:w-auto">
      <div className="flex flex-nowrap sm:flex-wrap items-center gap-1.5 w-full sm:w-auto overflow-x-auto sm:overflow-visible [scrollbar-width:none] [&::-webkit-scrollbar]:hidden pb-0.5 sm:pb-0">
        {/* Existing Loser / Gainer Scanner Buttons */}
        <button
          type="button"
          onClick={() => toggleMenu('today')}
          aria-expanded={openMenu === 'today'}
          className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-[11.5px] sm:text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 ${
            openMenu === 'today'
              ? 'border-cyan-400 bg-cyan-500/20 text-cyan-200'
              : 'border-slate-700/90 bg-[#050B18] text-slate-200 hover:border-cyan-400/70 hover:text-white'
          }`}
        >
          <TrendingUp className="h-3.5 w-3.5 text-emerald-400 shrink-0" />
          <span>Today Loser / Gainer</span>
        </button>

        <button
          type="button"
          onClick={() => toggleMenu('1h')}
          aria-expanded={openMenu === '1h'}
          className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-[11.5px] sm:text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 ${
            openMenu === '1h'
              ? 'border-cyan-400 bg-cyan-500/20 text-cyan-200'
              : 'border-slate-700/90 bg-[#050B18] text-slate-200 hover:border-cyan-400/70 hover:text-white'
          }`}
        >
          <Clock className="h-3.5 w-3.5 text-cyan-300 shrink-0" />
          <span>1H Loser / Gainer</span>
        </button>

        {/* New Confirmed FVG Scanner Timeframe Buttons: FVG 1D, FVG 1H, FVG 15M */}
        {(
          [
            { mode: 'fvg-1d', label: 'FVG 1D' },
            { mode: 'fvg-1h', label: 'FVG 1H' },
            { mode: 'fvg-15m', label: 'FVG 15M' },
          ] as const
        ).map((btn) => {
          const active = openMenu === btn.mode;
          return (
            <button
              key={btn.mode}
              type="button"
              onClick={() => toggleMenu(btn.mode)}
              aria-expanded={active}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-[11.5px] sm:text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 ${
                active
                  ? 'border-cyan-400 bg-cyan-500/20 text-cyan-200'
                  : 'border-slate-700/90 bg-[#050B18] text-slate-200 hover:border-cyan-400/70 hover:text-white'
              }`}
            >
              <Layers className="h-3.5 w-3.5 text-sky-400 shrink-0" />
              <span>{btn.label}</span>
            </button>
          );
        })}

        {/* Token Exchange Scanner Button (Spot & Future Listings for Selected Token) */}
        <button
          type="button"
          onClick={() => toggleMenu('token-exchanges')}
          aria-expanded={openMenu === 'token-exchanges'}
          className={`inline-flex items-center justify-center gap-1 sm:gap-1.5 rounded-lg border px-2.5 py-1.5 text-[11.5px] sm:text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 ${
            openMenu === 'token-exchanges'
              ? 'border-emerald-400 bg-emerald-500/15 text-emerald-100'
              : 'border-slate-700/90 bg-[#050B18] text-slate-200 hover:border-emerald-400/70 hover:text-white'
          }`}
        >
          <Globe className="h-3.5 w-3.5 text-emerald-400 shrink-0" />
          <span>Token Exchange Scanner</span>
          <span className="inline-flex items-center gap-1 rounded bg-[#0B0E14] px-1.5 py-0.5 text-[10px] sm:text-[10.5px] font-mono-tabular border border-slate-800 shrink-0">
            <span className="text-emerald-300">
              Spot {tokenExchangeScan.loading && !tokenExchangeScan.data ? '…' : tokenExchangeScan.data?.spotCount ?? '—'}
            </span>
            <span className="text-slate-600">|</span>
            <span className="text-cyan-300">
              Future {tokenExchangeScan.loading && !tokenExchangeScan.data ? '…' : tokenExchangeScan.data?.futuresCount ?? '—'}
            </span>
          </span>
        </button>
      </div>

      {/* Anchored Dropdown Panel (Loser / Gainer OR Confirmed FVG 1D/1H/15M Scanner OR Token Exchange Scanner) */}
      {openMenu &&
        (() => {
          const popoverEl = (
            <div
              ref={dialogRef}
              role="dialog"
              aria-label={
                openMenu === 'token-exchanges'
                  ? `Token Exchange Scanner for ${tokenExchangeScan.displaySymbol}`
                  : isFvgOpen && activeFvgTf
                    ? `FVG ${formatFvgTfLabel(activeFvgTf)} Scanner`
                    : is1H
                      ? '1H Loser / Gainer Rankings'
                      : 'Today Loser / Gainer Rankings'
              }
              className={`fixed inset-x-2 top-16 sm:inset-auto sm:top-full sm:left-0 lg:left-auto lg:right-0 sm:absolute sm:mt-2 z-[260] max-w-[calc(100vw-1rem)] max-h-[76dvh] overflow-y-auto rounded-xl border border-cyan-500/35 bg-[#060E22]/98 shadow-2xl shadow-black/75 backdrop-blur-md ${
                openMenu === 'token-exchanges' ? 'sm:w-[560px]' : 'sm:w-[460px]'
              }`}
            >
          {openMenu === 'token-exchanges' ? (
            <TokenExchangeScannerPanel
              displaySymbol={tokenExchangeScan.displaySymbol}
              data={tokenExchangeScan.data}
              loading={tokenExchangeScan.loading}
              error={tokenExchangeScan.error}
              onRefresh={tokenExchangeScan.refresh}
              onClose={() => setOpenMenu(null)}
              onScanCustom={tokenExchangeScan.scanCustom}
              compact
            />
          ) : isFvgOpen && activeFvgTf ? (
            <>
              {/* FVG Scanner Header */}
              <div className="flex items-center justify-between gap-2 border-b border-slate-800 px-3.5 py-2.5">
                <div className="min-w-0">
                  <div className="text-sm font-bold text-white truncate">
                    FVG {formatFvgTfLabel(activeFvgTf)} Scanner · Confirmed Setups
                  </div>
                  <div className="text-xs text-slate-400 truncate">
                    {universeExchange === 'all'
                      ? 'All Futures Exchanges'
                      : `${universeExchange.toUpperCase()} Futures`}
                    {currentFvgResp
                      ? ` · Scanned ${currentFvgResp.scannedCount} tokens · ${new Date(currentFvgResp.updatedAt).toLocaleTimeString()}`
                      : ''}
                  </div>
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => fetchFvgScan(activeFvgTf, false)}
                    title={`Refresh FVG ${formatFvgTfLabel(activeFvgTf)} scan`}
                    aria-label="Refresh FVG scanner"
                    className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-slate-800 bg-[#040916] text-slate-300 hover:border-cyan-400 hover:text-white cursor-pointer"
                  >
                    <RefreshCw
                      className={`h-3.5 w-3.5 ${currentFvgLoading ? 'animate-spin text-cyan-300' : ''}`}
                    />
                  </button>
                  <button
                    type="button"
                    onClick={() => setOpenMenu(null)}
                    aria-label="Close scanner"
                    className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-slate-800 bg-[#040916] text-slate-300 hover:border-rose-400/60 hover:text-white cursor-pointer"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              {/* Strict Confirmation Guarantee Banner */}
              <div className="flex items-center justify-between gap-2 border-b border-slate-800/80 bg-[#040a18] px-3.5 py-2 text-xs text-slate-300">
                <span className="inline-flex items-center gap-1.5 text-cyan-200 font-medium">
                  <CheckCircle2 className="h-3.5 w-3.5 text-cyan-300 shrink-0" />
                  <span>Confirmed Closed 3-Candle FVG Only (Unconfirmed Live Bar Excluded)</span>
                </span>
                {currentFvgResp && currentFvgResp.unconfirmedSkippedCount > 0 && (
                  <span className="font-mono-tabular text-slate-400 shrink-0">
                    {currentFvgResp.unconfirmedSkippedCount} forming hidden
                  </span>
                )}
              </div>

              {/* Separate Bullish FVG / Bearish FVG Switcher Tabs */}
              <div className="grid grid-cols-2 gap-1.5 border-b border-slate-800/80 bg-[#040916] p-1.5">
                <button
                  type="button"
                  onClick={() => setFvgTab('bullish')}
                  className={`inline-flex items-center justify-center gap-1.5 rounded-lg px-2.5 py-2 text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                    fvgTab === 'bullish'
                      ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/45'
                      : 'border border-transparent text-slate-400 hover:text-white'
                  }`}
                >
                  <TrendingUp className="h-4 w-4 shrink-0" />
                  <span>Bullish FVG</span>
                  <span className="font-mono-tabular text-xs opacity-80">
                    ({liveFvgLists.bullish.length})
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => setFvgTab('bearish')}
                  className={`inline-flex items-center justify-center gap-1.5 rounded-lg px-2.5 py-2 text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                    fvgTab === 'bearish'
                      ? 'bg-rose-500/20 text-rose-300 border border-rose-500/45'
                      : 'border border-transparent text-slate-400 hover:text-white'
                  }`}
                >
                  <TrendingDown className="h-4 w-4 shrink-0" />
                  <span>Bearish FVG</span>
                  <span className="font-mono-tabular text-xs opacity-80">
                    ({liveFvgLists.bearish.length})
                  </span>
                </button>
              </div>

              {currentFvgError && !showFvgUnavailable && (
                <div className="flex items-center gap-2 border-b border-amber-500/25 bg-amber-950/30 px-3 py-1.5 text-xs text-amber-200">
                  <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-amber-400" />
                  <span className="truncate">{currentFvgError}</span>
                </div>
              )}

              {/* FVG Results Body */}
              <div className="max-h-[52vh] sm:max-h-[360px] overflow-y-auto divide-y divide-slate-800/60">
                {currentFvgLoading && !currentFvgResp ? (
                  <div className="px-4 py-8 text-center text-sm text-slate-400">
                    Scanning real {formatFvgTfLabel(activeFvgTf)} Futures candles for confirmed 3-candle{' '}
                    {fvgTab === 'bullish' ? 'Bullish' : 'Bearish'} FVG patterns...
                  </div>
                ) : showFvgUnavailable ? (
                  <div className="px-4 py-8 text-center space-y-2.5">
                    <AlertTriangle className="h-5 w-5 text-amber-400 mx-auto" />
                    <div className="text-sm font-medium text-slate-200">
                      {currentFvgError ||
                        `Live ${formatFvgTfLabel(activeFvgTf)} FVG scan is temporarily unavailable.`}
                    </div>
                    <button
                      type="button"
                      onClick={() => fetchFvgScan(activeFvgTf, false)}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-cyan-500/40 bg-cyan-500/15 px-3.5 py-2 text-sm font-semibold text-cyan-200 hover:bg-cyan-500/25 cursor-pointer"
                    >
                      <RefreshCw className="h-3.5 w-3.5" />
                      <span>Retry Scan</span>
                    </button>
                  </div>
                ) : activeFvgList.length === 0 ? (
                  <div className="px-4 py-8 text-center text-sm text-slate-400">
                    No confirmed {fvgTab === 'bullish' ? 'Bullish' : 'Bearish'} FVG setups found on{' '}
                    {formatFvgTfLabel(activeFvgTf)} closed candles right now.
                  </div>
                ) : (
                  <>
                    <div className="grid grid-cols-12 items-center bg-[#040916]/90 px-3.5 py-2 text-xs font-semibold uppercase tracking-wider text-slate-400 sticky top-0 z-10 border-b border-slate-800/70">
                      <div className="col-span-5">Token · Symbol</div>
                      <div className="col-span-3 text-right">Price</div>
                      <div className="col-span-4 text-right">TF · Direction</div>
                    </div>
                    {activeFvgList.map((row) => {
                      const isBull = row.direction === 'bullish';
                      const ageLabel =
                        row.barsAgo === 0 ? 'Just Confirmed' : `${row.barsAgo} bars ago`;
                      return (
                        <button
                          key={row.id}
                          type="button"
                          onClick={() => {
                            onSelectToken({
                              exchangeId: row.exchangeId,
                              exchange: row.exchange,
                              marketType: 'futures',
                              pair: row.pair,
                              displayPair: row.displayPair,
                              tradingViewSymbol: row.tradingViewSymbol,
                              targetInterval: row.timeframe,
                            });
                            setOpenMenu(null);
                          }}
                          className="grid w-full grid-cols-12 items-center px-3.5 py-2.5 text-left transition-colors hover:bg-slate-800/55 cursor-pointer"
                        >
                          <div className="col-span-5 min-w-0 pr-1">
                            <div className="flex items-baseline gap-1.5 min-w-0">
                              <span className="font-semibold text-sm text-white truncate">
                                {row.symbol}
                              </span>
                              <span className="text-xs text-slate-400 truncate">
                                {row.tokenName}
                              </span>
                            </div>
                            <div className="text-xs font-mono-tabular text-slate-400 truncate">
                              Confirmed · {ageLabel} · Gap {row.gapPct.toFixed(2)}%
                            </div>
                          </div>

                          <div className="col-span-3 text-right font-mono-tabular text-sm font-medium text-slate-200">
                            {formatPrice(row.lastPrice)}
                          </div>

                          <div className="col-span-4 text-right">
                            <div
                              className={`text-xs sm:text-sm font-semibold ${
                                isBull ? 'text-emerald-400' : 'text-rose-400'
                              }`}
                            >
                              {formatFvgTfLabel(row.timeframe)} ·{' '}
                              {isBull ? 'Bullish FVG' : 'Bearish FVG'}
                            </div>
                            <div className="text-xs font-mono-tabular text-slate-400">
                              {row.remainingPct}% open
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </>
                )}
              </div>
            </>
          ) : (
            <>
              {/* Existing Loser / Gainer Header (unchanged) */}
              <div className="flex items-center justify-between gap-2 border-b border-slate-800 px-3.5 py-2.5">
                <div className="min-w-0">
                  <div className="text-sm font-bold text-white truncate">
                    {is1H ? '1H Loser / Gainer (Last 1 Hour)' : 'Today Loser / Gainer (24H)'}
                  </div>
                  <div className="text-xs text-slate-400 truncate">
                    {universeExchange === 'all'
                      ? 'All Futures Exchanges'
                      : `${universeExchange.toUpperCase()} Futures`}
                    {effectiveLast1HSyncIso ? ` · Synced ${new Date(effectiveLast1HSyncIso).toLocaleTimeString()}` : ''}
                  </div>
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={refreshMoverUniverse}
                    title="Refresh rankings"
                    aria-label="Refresh rankings"
                    className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-slate-800 bg-[#040916] text-slate-300 hover:border-cyan-400 hover:text-white cursor-pointer"
                  >
                    <RefreshCw
                      className={`h-3.5 w-3.5 ${effectiveBubblesLoading ? 'animate-spin text-cyan-300' : ''}`}
                    />
                  </button>
                  <button
                    type="button"
                    onClick={() => setOpenMenu(null)}
                    aria-label="Close panel"
                    className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-slate-800 bg-[#040916] text-slate-300 hover:border-rose-400/60 hover:text-white cursor-pointer"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              {/* Gainers / Losers Switcher Tabs */}
              <div className="grid grid-cols-2 gap-1.5 border-b border-slate-800/80 bg-[#040916] p-1.5">
                <button
                  type="button"
                  onClick={() => setDirectionTab('gainers')}
                  className={`inline-flex items-center justify-center gap-1.5 rounded-lg px-2.5 py-2 text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                    directionTab === 'gainers'
                      ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/45'
                      : 'border border-transparent text-slate-400 hover:text-white'
                  }`}
                >
                  <TrendingUp className="h-4 w-4 shrink-0" />
                  <span>{is1H ? '1H Top Gainers' : 'Top Gainers'}</span>
                  <span className="font-mono-tabular text-xs opacity-80">
                    ({activeMoverData.gainers.length})
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => setDirectionTab('losers')}
                  className={`inline-flex items-center justify-center gap-1.5 rounded-lg px-2.5 py-2 text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                    directionTab === 'losers'
                      ? 'bg-rose-500/20 text-rose-300 border border-rose-500/45'
                      : 'border border-transparent text-slate-400 hover:text-white'
                  }`}
                >
                  <TrendingDown className="h-4 w-4 shrink-0" />
                  <span>{is1H ? '1H Top Losers' : 'Top Losers'}</span>
                  <span className="font-mono-tabular text-xs opacity-80">
                    ({activeMoverData.losers.length})
                  </span>
                </button>
              </div>

              {effectiveBubblesError && !showMoverUnavailable && (
                <div className="flex items-center gap-2 border-b border-amber-500/25 bg-amber-950/30 px-3 py-1.5 text-xs text-amber-200">
                  <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-amber-400" />
                  <span className="truncate">{effectiveBubblesError}</span>
                </div>
              )}

              {/* Ranked List Body */}
              <div className="max-h-[52vh] sm:max-h-[360px] overflow-y-auto divide-y divide-slate-800/60">
                {effectiveBubblesLoading && activeMoverList.length === 0 ? (
                  <div className="px-4 py-8 text-center text-sm text-slate-400">
                    Loading live {is1H ? '1-hour' : '24-hour'} market rankings...
                  </div>
                ) : showMoverUnavailable ? (
                  <div className="px-4 py-8 text-center space-y-2.5">
                    <AlertTriangle className="h-5 w-5 text-amber-400 mx-auto" />
                    <div className="text-sm font-medium text-slate-200">
                      {effectiveBubblesError ||
                        `Live ${is1H ? '1H' : '24H'} market data is temporarily unavailable.`}
                    </div>
                    <button
                      type="button"
                      onClick={refreshMoverUniverse}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-cyan-500/40 bg-cyan-500/15 px-3.5 py-2 text-sm font-semibold text-cyan-200 hover:bg-cyan-500/25 cursor-pointer"
                    >
                      <RefreshCw className="h-3.5 w-3.5" />
                      <span>Retry Live Feed</span>
                    </button>
                  </div>
                ) : activeMoverList.length === 0 ? (
                  <div className="px-4 py-8 text-center text-sm text-slate-400">
                    No {directionTab === 'gainers' ? 'positive gainers' : 'negative losers'} recorded in
                    the {is1H ? 'last 1 hour' : 'last 24 hours'} right now.
                  </div>
                ) : (
                  <>
                    <div className="grid grid-cols-12 items-center bg-[#040916]/90 px-3.5 py-2 text-xs font-semibold uppercase tracking-wider text-slate-400 sticky top-0 z-10 border-b border-slate-800/70">
                      <div className="col-span-5"># · Token</div>
                      <div className="col-span-4 text-right">Price</div>
                      <div className="col-span-3 text-right">{is1H ? '1H %' : '24H %'}</div>
                    </div>
                    {activeMoverList.map((row, idx) => {
                      const isGain = row.pctChange >= 0;
                      return (
                        <button
                          key={row.id}
                          type="button"
                          onClick={() => {
                            onSelectToken({
                              exchangeId: row.exchangeId,
                              exchange: row.exchange,
                              marketType: 'futures',
                              pair: row.pair,
                              displayPair: row.displayPair,
                              tradingViewSymbol: row.tradingViewSymbol,
                            });
                            setOpenMenu(null);
                          }}
                          className="grid w-full grid-cols-12 items-center px-3.5 py-2.5 text-left transition-colors hover:bg-slate-800/55 cursor-pointer"
                        >
                          <div className="col-span-5 flex items-center gap-2 min-w-0">
                            <span
                              className={`font-mono-tabular text-xs w-5 shrink-0 ${
                                idx === 0
                                  ? isGain
                                    ? 'font-bold text-emerald-300'
                                    : 'font-bold text-rose-300'
                                  : 'text-slate-500'
                              }`}
                            >
                              {idx + 1}
                            </span>
                            <div className="min-w-0">
                              <div className="font-semibold text-sm text-white truncate">
                                {row.symbol}
                              </div>
                              <div className="text-xs text-slate-400 truncate">
                                {row.exchange} · PERP
                              </div>
                            </div>
                          </div>

                          <div className="col-span-4 text-right font-mono-tabular text-sm font-medium text-slate-200">
                            {formatPrice(row.lastPrice)}
                          </div>

                          <div
                            className={`col-span-3 text-right font-mono-tabular text-sm font-bold ${
                              isGain ? 'text-emerald-400' : 'text-rose-400'
                            }`}
                          >
                            {formatPct(row.pctChange)}
                          </div>
                        </button>
                      );
                    })}
                  </>
                )}
              </div>
            </>
          )}
            </div>
          );
          if (isMobileViewport && typeof document !== 'undefined') {
            return createPortal(popoverEl, document.body);
          }
          return popoverEl;
        })()}
    </div>
  );
}
