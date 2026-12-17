import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  CandlestickChart,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  History,
  Lock,
  LogOut,
  Pause,
  Play,
  Radio,
  RefreshCw,
  Search,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import { useDataPlatformAuth } from '../data-platform/useDataPlatformAuth';
import { dataPlatformApiUrl } from '../data-platform/apiClient';
import { useDataViewStream } from '../hooks/useDataViewStream';
import type {
  DataViewExchangeMode,
  DataViewOrderBook,
  DataViewTimeframe,
  DeepMapPlaybackPayload,
} from '../types/dataView';
import {
  DeepMapCanvas,
  type DeepMapLayerSettings,
  type DeepMapTimeWindowPreset,
} from './DeepMapCanvas';
import { DeepMapSidebar } from './DeepMapSidebar';
import { TradeWithRoseLoader } from '../components/TradeWithRoseLoader';
import { AuthCard } from '../components/AuthModal';
import { ScreenProtectionLayer } from '../components/ScreenProtectionLayer';

const TIMEFRAMES: DataViewTimeframe[] = ['1m', '3m', '5m', '15m', '30m', '1h', '4h', '1d'];
const EXCHANGES: Array<{ id: DataViewExchangeMode; label: string }> = [
  { id: 'combined', label: 'All 5 Venues (Combined)' },
  { id: 'binance', label: 'Binance' },
  { id: 'bybit', label: 'Bybit' },
  { id: 'okx', label: 'OKX' },
  { id: 'mexc', label: 'MEXC' },
  { id: 'bitget', label: 'Bitget' },
];
const WHALE_THRESHOLDS = [25_000, 50_000, 100_000, 250_000, 500_000, 1_000_000];
const TIME_PRESETS: Array<{ id: DeepMapTimeWindowPreset; label: string }> = [
  { id: 'auto', label: 'Auto' },
  { id: '5m', label: '5m' },
  { id: '15m', label: '15m' },
  { id: '30m', label: '30m' },
  { id: '1h', label: '1h' },
  { id: '4h', label: '4h' },
];

function fmtUsdShort(v: number): string {
  if (v >= 1_000_000) return `$${(v / 1_000_000).toFixed(1)}M`;
  if (v >= 1_000) return `$${(v / 1_000).toFixed(0)}K`;
  return `$${v.toFixed(0)}`;
}

function fmtPrice(p: number): string {
  if (!Number.isFinite(p) || p <= 0) return '—';
  if (p >= 1000) return p.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  if (p >= 10) return p.toFixed(3);
  if (p >= 1) return p.toFixed(4);
  return p.toFixed(6);
}

interface PublicDataViewDefaults {
  defaultSymbol: string;
  defaultExchange: DataViewExchangeMode;
  defaultTimeframe: DataViewTimeframe;
  whaleThresholdUsd: number;
}

export interface DeepMapAppProps {
  standalone?: boolean;
  onBackToMainSite?: () => void;
}

export function DeepMapApp({ standalone = false, onBackToMainSite }: DeepMapAppProps) {
  const {
    user,
    authReady,
    sessionId,
    sessionNotice,
    authError,
    authBusy,
    signInWithGoogle,
    signOutUser,
  } = useDataPlatformAuth();
  const [symbol, setSymbol] = useState<string>('BTCUSDT');
  const [exchangeMode, setExchangeMode] = useState<DataViewExchangeMode>('combined');
  const [timeframe, setTimeframe] = useState<DataViewTimeframe>('1m');
  const [whaleThresholdUsd, setWhaleThresholdUsd] = useState<number>(100_000);
  const [prefsReady, setPrefsReady] = useState(false);

  const [symbolPickerOpen, setSymbolPickerOpen] = useState(false);
  const [symbolQuery, setSymbolQuery] = useState('');
  const [layersDrawerOpen, setLayersDrawerOpen] = useState(false);
  const symbolPickerContainerRef = useRef<HTMLDivElement | null>(null);
  const liveHeatmapCountRef = useRef(0);

  useEffect(() => {
    if (!symbolPickerOpen) return;
    const onMouseDown = (e: MouseEvent) => {
      if (
        symbolPickerContainerRef.current &&
        !symbolPickerContainerRef.current.contains(e.target as Node)
      ) {
        setSymbolPickerOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setSymbolPickerOpen(false);
      }
    };
    document.addEventListener('mousedown', onMouseDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onMouseDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [symbolPickerOpen]);

  const [layers, setLayers] = useState<DeepMapLayerSettings>({
    heatmap: true,
    candles: true,
    bboLine: true,
    volumeBubbles: true,
    domBars: true,
    absorptions: true,
    deltaStrip: true,
  });
  const [heatmapGain, setHeatmapGain] = useState<number>(1.35);
  const [timeWindowPreset, setTimeWindowPreset] = useState<DeepMapTimeWindowPreset>('auto');

  // Historical Playback state
  const [playbackMode, setPlaybackMode] = useState(false);
  const [playbackLoading, setPlaybackLoading] = useState(false);
  const [playbackError, setPlaybackError] = useState<string | null>(null);
  const [playbackPayload, setPlaybackPayload] = useState<DeepMapPlaybackPayload | null>(null);
  const [playbackIdx, setPlaybackIdx] = useState(0);
  const [playbackPlaying, setPlaybackPlaying] = useState(false);
  const [playbackSpeed, setPlaybackSpeed] = useState<0.5 | 1 | 2 | 4>(1);

  const isDedicatedHost =
    standalone ||
    import.meta.env.VITE_STANDALONE_DEEPMAP === 'true' ||
    (typeof window !== 'undefined' && window.location.hostname.startsWith('deepmap.'));

  // Hydrate initial defaults from Owner Panel config & localStorage
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const raw = window.localStorage.getItem('twr_deepmap_prefs_v1');
        if (raw) {
          const parsed = JSON.parse(raw) as Partial<{
            symbol: string;
            exchangeMode: DataViewExchangeMode;
            timeframe: DataViewTimeframe;
            whaleThresholdUsd: number;
            heatmapGain: number;
          }>;
          if (parsed.symbol) setSymbol(parsed.symbol);
          if (parsed.exchangeMode) setExchangeMode(parsed.exchangeMode);
          if (parsed.timeframe) setTimeframe(parsed.timeframe);
          if (typeof parsed.whaleThresholdUsd === 'number') setWhaleThresholdUsd(parsed.whaleThresholdUsd);
          if (typeof parsed.heatmapGain === 'number') setHeatmapGain(parsed.heatmapGain);
          if (!cancelled) {
            setPrefsReady(true);
            return;
          }
        }
      } catch {
        // fallback to public defaults
      }

      try {
        const resp = await fetch(dataPlatformApiUrl('/api/data-view/config-public'));
        if (resp.ok) {
          const json = (await resp.json()) as { dataView?: PublicDataViewDefaults };
          if (!cancelled && json?.dataView) {
            setSymbol(json.dataView.defaultSymbol || 'BTCUSDT');
            setExchangeMode(json.dataView.defaultExchange || 'combined');
            setTimeframe(json.dataView.defaultTimeframe || '1m');
            setWhaleThresholdUsd(json.dataView.whaleThresholdUsd || 100_000);
          }
        }
      } catch {
        // ignore
      } finally {
        if (!cancelled) setPrefsReady(true);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!prefsReady) return;
    try {
      window.localStorage.setItem(
        'twr_deepmap_prefs_v1',
        JSON.stringify({ symbol, exchangeMode, timeframe, whaleThresholdUsd, heatmapGain }),
      );
    } catch {
      // ignore
    }
  }, [prefsReady, symbol, exchangeMode, timeframe, whaleThresholdUsd, heatmapGain]);

  const {
    access,
    accessLoading,
    symbols,
    data,
    loading,
    error,
    streamStatus,
    reconnectAttempt,
    refreshNow,
  } = useDataViewStream({
    user,
    authReady,
    symbol,
    exchangeMode,
    timeframe,
    whaleThresholdUsd,
  });

  liveHeatmapCountRef.current = data?.heatmapFrames.length || 0;

  // Load Historical Playback series when entering playback mode
  const loadPlaybackArchive = useCallback(async () => {
    if (!access?.allowed) return;
    setPlaybackLoading(true);
    setPlaybackError(null);
    setPlaybackPlaying(false);
    try {
      const token = user ? await user.getIdToken().catch(() => null) : null;
      const qs = new URLSearchParams({
        symbol,
        exchange: exchangeMode,
        timeframe,
        limit: '240',
      });
      const resp = await fetch(
        dataPlatformApiUrl(`/api/data-platform/deepmap-playback?${qs.toString()}`),
        { headers: token ? { Authorization: `Bearer ${token}` } : undefined },
      );
      if (!resp.ok) {
        const j = (await resp.json().catch(() => ({}))) as { error?: string };
        throw new Error(j.error || `HTTP ${resp.status} loading playback archive`);
      }
      const json = (await resp.json()) as DeepMapPlaybackPayload;
      setPlaybackPayload(json);
      const count = json.heatmapFrames.length > 0 ? json.heatmapFrames.length : liveHeatmapCountRef.current;
      setPlaybackIdx(Math.max(0, count - 1));
    } catch (err) {
      setPlaybackError(err instanceof Error ? err.message : 'Unable to load historical playback.');
    } finally {
      setPlaybackLoading(false);
    }
  }, [access?.allowed, user, symbol, exchangeMode, timeframe]);

  useEffect(() => {
    if (playbackMode) {
      void loadPlaybackArchive();
    } else {
      setPlaybackPlaying(false);
    }
  }, [playbackMode, loadPlaybackArchive]);

  const playbackSourceFrames = useMemo(() => {
    if (playbackPayload && playbackPayload.heatmapFrames.length > 0) {
      return playbackPayload.heatmapFrames;
    }
    return data?.heatmapFrames || [];
  }, [playbackPayload, data?.heatmapFrames]);

  const usingSessionFallbackInPlayback = Boolean(
    playbackMode &&
      playbackPayload &&
      playbackPayload.heatmapFrames.length === 0 &&
      (data?.heatmapFrames.length || 0) > 0,
  );

  useEffect(() => {
    if (!playbackMode || !playbackPlaying || playbackSourceFrames.length <= 1) return;
    const intervalMs = Math.max(120, Math.round(700 / playbackSpeed));
    const id = window.setInterval(() => {
      setPlaybackIdx((prev) => {
        if (prev >= playbackSourceFrames.length - 1) {
          setPlaybackPlaying(false);
          return prev;
        }
        return prev + 1;
      });
    }, intervalMs);
    return () => window.clearInterval(id);
  }, [playbackMode, playbackPlaying, playbackSpeed, playbackSourceFrames.length]);

  const activePlaybackTs = useMemo(() => {
    if (!playbackMode || playbackSourceFrames.length === 0) return null;
    const safeIdx = Math.min(Math.max(0, playbackIdx), playbackSourceFrames.length - 1);
    return playbackSourceFrames[safeIdx]?.timestamp ?? null;
  }, [playbackMode, playbackSourceFrames, playbackIdx]);

  const activeViewData = useMemo(() => {
    if (!data) return null;

    if (!playbackMode || !activePlaybackTs) {
      const tradeMap = new Map(data.recentTrades.map((t) => [t.id, t]));
      for (const w of data.executedWhales) {
        if (!tradeMap.has(w.id)) {
          tradeMap.set(w.id, {
            id: w.id,
            exchange: w.exchange,
            symbol: w.symbol,
            price: w.price,
            baseQty: w.baseQty,
            usdValue: w.usdValue,
            side: w.side,
            timestamp: w.timestamp,
            isWhale: true,
          });
        }
      }
      return {
        heatmapFrames: data.heatmapFrames,
        candles: data.candles,
        orderBook: data.orderBook,
        trades: Array.from(tradeMap.values()),
        executedWhales: data.executedWhales,
        absorptions: data.absorptions,
      };
    }

    const cutoff = activePlaybackTs;
    const slicedFrames = playbackSourceFrames.filter((f) => f.timestamp <= cutoff);
    const sourceCandles =
      playbackPayload && playbackPayload.candles.length > 0 ? playbackPayload.candles : data.candles;
    const slicedCandles = sourceCandles.filter((c) => c.time * 1000 <= cutoff);

    const sourceTrades =
      playbackPayload && playbackPayload.whaleTrades.length > 0
        ? playbackPayload.whaleTrades
        : data.recentTrades;
    const slicedTrades = sourceTrades.filter((t) => t.timestamp <= cutoff);
    const slicedWhales = slicedTrades
      .filter((t) => t.isWhale || t.usdValue >= whaleThresholdUsd)
      .map((t) => ({
        id: t.id,
        status: 'EXECUTED' as const,
        exchange: t.exchange,
        symbol: t.symbol,
        side: t.side,
        price: t.price,
        baseQty: t.baseQty,
        usdValue: t.usdValue,
        timestamp: t.timestamp,
      }));

    let replayBook: DataViewOrderBook = data.orderBook;
    if (playbackPayload && playbackPayload.orderBookSnapshots.length > 0) {
      let bestSnap = playbackPayload.orderBookSnapshots[0];
      let bestDist = Math.abs(bestSnap.timestamp - cutoff);
      for (const snap of playbackPayload.orderBookSnapshots) {
        const d = Math.abs(snap.timestamp - cutoff);
        if (d < bestDist) {
          bestDist = d;
          bestSnap = snap;
        }
      }
      replayBook = {
        symbol,
        exchangeMode,
        timestamp: bestSnap.timestamp,
        bestBid: bestSnap.bestBid,
        bestAsk: bestSnap.bestAsk,
        spread:
          bestSnap.bestBid && bestSnap.bestAsk ? Math.max(0, bestSnap.bestAsk - bestSnap.bestBid) : null,
        spreadBps: bestSnap.spreadBps,
        totalBidUsd: bestSnap.totalBidUsd,
        totalAskUsd: bestSnap.totalAskUsd,
        bidAskImbalancePct: bestSnap.imbalancePct,
        bids: bestSnap.bids.map(([price, usdValue]) => ({
          price,
          baseQty: price > 0 ? usdValue / price : 0,
          usdValue,
          exchange: exchangeMode,
          isWhaleWall: usdValue >= whaleThresholdUsd,
        })),
        asks: bestSnap.asks.map(([price, usdValue]) => ({
          price,
          baseQty: price > 0 ? usdValue / price : 0,
          usdValue,
          exchange: exchangeMode,
          isWhaleWall: usdValue >= whaleThresholdUsd,
        })),
      };
    }

    return {
      heatmapFrames: slicedFrames,
      candles: slicedCandles,
      orderBook: replayBook,
      trades: slicedTrades,
      executedWhales: slicedWhales,
      absorptions: data.absorptions.filter((a) => a.timestamp <= cutoff),
    };
  }, [
    data,
    playbackMode,
    activePlaybackTs,
    playbackSourceFrames,
    playbackPayload,
    whaleThresholdUsd,
    symbol,
    exchangeMode,
  ]);

  const filteredSymbols = useMemo(() => {
    const q = symbolQuery.trim().toUpperCase();
    if (!q) return symbols.slice(0, 120);
    return symbols
      .filter((s) => s.symbol.includes(q) || s.baseAsset.includes(q))
      .slice(0, 120);
  }, [symbols, symbolQuery]);

  const activeSymInfo = useMemo(
    () => symbols.find((s) => s.symbol === symbol),
    [symbols, symbol],
  );

  const openDataViewWorkspace = () => {
    if (isDedicatedHost) {
      window.location.href = '/data-view';
      return;
    }
    window.history.pushState({}, '', '/data-view');
    window.dispatchEvent(new Event('twr:locationchange'));
  };

  if (!authReady || accessLoading) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-[#020612] text-slate-200">
        <TradeWithRoseLoader size="md" message="Initializing DeepMap Bookmap Workspace..." />
      </div>
    );
  }

  if (!user || !sessionId || (access && !access.allowed)) {
    const needsSignIn =
      !user ||
      !sessionId ||
      access?.reason === 'auth_required' ||
      access?.reason === 'session_replaced';

    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-[#020612] px-4 py-16">
        <ScreenProtectionLayer
          sensitiveView={false}
          userEmail={user?.email}
          sessionId={sessionId}
          authBusy={authBusy}
        />
        {needsSignIn ? (
          <AuthCard
            initialMode="login"
            title="Sign In to Access DeepMap"
            subtitle="Sign in or create an account with your Gmail to unlock Bookmap-style real-time order flow, liquidity heatmaps, and whale walls."
            error={authError}
            sessionNotice={sessionNotice}
            busy={authBusy}
            onGoogleAuth={signInWithGoogle}
            onBack={onBackToMainSite && !isDedicatedHost ? onBackToMainSite : undefined}
            backLabel="Back to Main Site"
          />
        ) : (
          <div className="w-full max-w-lg rounded-2xl border border-cyan-500/30 bg-[#050D1E] p-8 text-center shadow-2xl space-y-5">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-amber-400/40 bg-amber-500/10 text-amber-300">
              <Lock className="h-7 w-7" />
            </div>
            <h1 className="font-display text-2xl font-bold text-white">
              DeepMap Access Restricted
            </h1>
            <p className="text-sm text-slate-300 leading-relaxed">
              {access?.reason === 'disabled'
                ? 'DeepMap access is currently disabled by the site administrator.'
                : access?.reason === 'admin_only'
                  ? 'This workspace is currently set to Admin-Only access in the Owner Panel.'
                  : 'Your signed-in account does not currently have access permissions enabled.'}
            </p>
            <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => void signOutUser()}
                className="rounded-lg border border-slate-700 bg-slate-900 px-4 py-2 text-sm font-medium text-slate-200 hover:text-white cursor-pointer"
              >
                Sign Out ({user.email})
              </button>
              {onBackToMainSite && !isDedicatedHost && (
                <button
                  type="button"
                  onClick={onBackToMainSite}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-cyan-500/35 px-4 py-2 text-sm font-medium text-cyan-200 hover:bg-cyan-500/10 cursor-pointer"
                >
                  <ArrowLeft className="h-4 w-4" />
                  Back to Main Site
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="dm-coinglass-theme flex min-h-screen lg:h-screen flex-col overflow-x-hidden lg:overflow-hidden bg-[#080A0F] text-[#EAECEF]">
      <ScreenProtectionLayer
        sensitiveView={Boolean(user && sessionId)}
        userEmail={user?.email}
        sessionId={sessionId}
        authBusy={authBusy}
      />
      {/* Top Workspace Header */}
      <header className="shrink-0 border-b border-[#1E232D] bg-[#0B0E14] px-3 py-2.5 sm:px-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3">
            {onBackToMainSite && !isDedicatedHost && (
              <button
                type="button"
                onClick={onBackToMainSite}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#232834] bg-[#161A22] px-3 py-1.5 text-xs font-medium text-[#D6DBE3] hover:border-[#343C4D] hover:text-white cursor-pointer"
              >
                <ArrowLeft className="h-3.5 w-3.5 text-[#9BA3B0]" />
                <span>Main Site</span>
              </button>
            )}

            <div className="flex items-center gap-2.5">
              <svg viewBox="0 0 32 32" className="h-8 w-8 shrink-0" aria-hidden="true">
                <defs>
                  <linearGradient id="twrDeepMapGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="#38BDF8" />
                    <stop offset="55%" stopColor="#06B6D4" />
                    <stop offset="100%" stopColor="#F59E0B" />
                  </linearGradient>
                </defs>
                <rect
                  x="2"
                  y="2"
                  width="28"
                  height="28"
                  rx="7"
                  fill="#06122A"
                  stroke="url(#twrDeepMapGrad)"
                  strokeWidth="1.6"
                />
                <path
                  d="M7 12h12M7 16h18M7 20h10"
                  stroke="#38BDF8"
                  strokeWidth="2"
                  strokeLinecap="round"
                />
                <circle cx="22" cy="12" r="2.2" fill="#F59E0B" />
                <circle cx="20" cy="20" r="2.2" fill="#10B981" />
              </svg>
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-display text-base sm:text-lg font-bold tracking-wider text-white">
                    TRADE WITH ROSE <span className="text-amber-300">DEEPMAP</span>
                  </span>
                </div>
                <p className="text-[11px] text-[#8B93A3] hidden sm:block">
                  Bookmap-Style Real-Time Order Flow, Liquidity Heatmap & Volume Bubbles
                </p>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div ref={symbolPickerContainerRef} className="relative">
              <button
                type="button"
                onClick={() => setSymbolPickerOpen((v) => !v)}
                className="inline-flex items-center gap-2 rounded-lg border border-[#232834] bg-[#161A22] px-3 py-1.5 font-mono-tabular text-xs sm:text-[13px] font-semibold text-[#EAECEF] hover:border-[#343C4D] cursor-pointer"
              >
                <span>{symbol}</span>
                {activeSymInfo && (
                  <span
                    className={`text-[11.5px] font-medium ${
                      activeSymInfo.change24h >= 0 ? 'text-[#16C784]' : 'text-[#EA3943]'
                    }`}
                  >
                    {activeSymInfo.change24h >= 0 ? '+' : ''}
                    {activeSymInfo.change24h.toFixed(2)}%
                  </span>
                )}
                <ChevronDown className="h-3.5 w-3.5 text-[#8B93A3]" />
              </button>

              {symbolPickerOpen && (
                <div className="fixed inset-x-3 top-16 z-[260] sm:absolute sm:inset-x-auto sm:left-0 sm:top-full sm:mt-2 sm:w-80 rounded-xl border border-[#232834] bg-[#0E1117] p-3 shadow-2xl">
                  <div className="flex items-center gap-2 rounded-lg border border-[#232834] bg-[#161A22] px-2.5 py-1.5">
                    <Search className="h-4 w-4 text-[#8B93A3]" />
                    <input
                      type="text"
                      value={symbolQuery}
                      onChange={(e) => setSymbolQuery(e.target.value)}
                      placeholder="Search USDT-M Perpetual..."
                      autoFocus
                      className="w-full bg-transparent text-xs text-[#EAECEF] placeholder-[#6F7787] focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => setSymbolPickerOpen(false)}
                      className="text-[#8B93A3] hover:text-white cursor-pointer"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  <div className="mt-2 max-h-72 overflow-y-auto divide-y divide-[#1B2029]">
                    {filteredSymbols.map((item) => (
                      <button
                        key={item.symbol}
                        type="button"
                        onClick={() => {
                          setSymbol(item.symbol);
                          setSymbolPickerOpen(false);
                        }}
                        className={`flex w-full items-center justify-between px-2.5 py-2 text-left font-mono-tabular text-xs hover:bg-[#161A22] cursor-pointer ${
                          item.symbol === symbol ? 'bg-[#161A22] text-white' : 'text-[#D6DBE3]'
                        }`}
                      >
                        <div>
                          <div className="font-semibold text-[#EAECEF]">{item.symbol}</div>
                          <div className="text-[10.5px] text-[#7D8595] uppercase">
                            {item.exchanges.join(' · ')}
                          </div>
                        </div>
                        <div className="text-right">
                          <div className="font-medium text-[#EAECEF]">{fmtPrice(item.lastPrice)}</div>
                          <div
                            className={`text-[11px] font-medium ${
                              item.change24h >= 0 ? 'text-[#16C784]' : 'text-[#EA3943]'
                            }`}
                          >
                            {item.change24h >= 0 ? '+' : ''}
                            {item.change24h.toFixed(2)}%
                          </div>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <select
              value={exchangeMode}
              onChange={(e) => setExchangeMode(e.target.value as DataViewExchangeMode)}
              aria-label="Exchange Venue"
              className="rounded-lg border border-[#232834] bg-[#161A22] px-2.5 py-1.5 text-xs font-medium text-[#EAECEF] focus:border-[#3A4356] focus:outline-none cursor-pointer"
            >
              {EXCHANGES.map((ex) => (
                <option key={ex.id} value={ex.id} className="bg-[#0E1117] text-[#EAECEF]">
                  {ex.label}
                </option>
              ))}
            </select>

            <select
              value={timeframe}
              onChange={(e) => setTimeframe(e.target.value as DataViewTimeframe)}
              aria-label="Timeframe"
              className="rounded-lg border border-[#232834] bg-[#161A22] px-2.5 py-1.5 font-mono-tabular text-xs font-medium text-[#EAECEF] focus:border-[#3A4356] focus:outline-none cursor-pointer"
            >
              {TIMEFRAMES.map((tf) => (
                <option key={tf} value={tf} className="bg-[#0E1117] text-[#EAECEF]">
                  {tf}
                </option>
              ))}
            </select>

            <select
              value={whaleThresholdUsd}
              onChange={(e) => setWhaleThresholdUsd(Number(e.target.value))}
              aria-label="Whale Filter USD"
              className="rounded-lg border border-[#232834] bg-[#161A22] px-2.5 py-1.5 font-mono-tabular text-xs font-medium text-[#EAECEF] focus:border-[#3A4356] focus:outline-none cursor-pointer"
            >
              {WHALE_THRESHOLDS.map((amt) => (
                <option key={amt} value={amt} className="bg-[#0E1117] text-[#EAECEF]">
                  Whale {fmtUsdShort(amt)}+
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-2">
            <div className="inline-flex items-center gap-1.5 rounded-lg border border-[#232834] bg-[#161A22] px-2.5 py-1.5 font-mono-tabular text-[11px]">
              <span
                className={`h-2 w-2 rounded-full ${
                  playbackMode
                    ? 'bg-amber-400'
                    : streamStatus === 'live'
                      ? 'bg-[#16C784]'
                      : streamStatus === 'reconnecting' || streamStatus === 'connecting'
                        ? 'bg-amber-400'
                        : 'bg-[#EA3943]'
                }`}
              />
              <span className="text-[#D6DBE3] font-medium uppercase">
                {playbackMode
                  ? 'Playback'
                  : streamStatus === 'live'
                    ? 'Live WS'
                    : streamStatus === 'reconnecting'
                      ? `Retry ${reconnectAttempt}`
                      : streamStatus}
              </span>
            </div>

            <button
              type="button"
              onClick={refreshNow}
              title="Refresh exchange session"
              className="rounded-lg border border-[#232834] bg-[#161A22] p-1.5 text-[#9BA3B0] hover:border-[#343C4D] hover:text-white cursor-pointer"
            >
              <RefreshCw className="h-3.5 w-3.5" />
            </button>

            <button
              type="button"
              onClick={openDataViewWorkspace}
              className="hidden sm:inline-flex items-center gap-1.5 rounded-lg border border-[#232834] bg-[#161A22] px-2.5 py-1.5 text-xs font-medium text-[#EAECEF] hover:border-[#343C4D] hover:text-white cursor-pointer"
            >
              <CandlestickChart className="h-3.5 w-3.5 text-[#9BA3B0]" />
              <span>Data View</span>
            </button>

            {user ? (
              <button
                type="button"
                onClick={() => void signOutUser()}
                title={`Signed in as ${user.email} (Click to Sign Out)`}
                className="inline-flex items-center gap-1.5 rounded-full border border-[#232834] bg-[#161A22] p-1 pr-2.5 text-[#D6DBE3] hover:border-[#343C4D] hover:text-white cursor-pointer"
              >
                {user.photoURL ? (
                  <img
                    src={user.photoURL}
                    alt={user.email || 'User profile'}
                    referrerPolicy="no-referrer"
                    className="h-7 w-7 rounded-full object-cover ring-1 ring-slate-600"
                  />
                ) : (
                  <span className="flex h-7 w-7 items-center justify-center rounded-full bg-blue-600 font-bold text-white text-xs">
                    {(user.email?.[0] || 'U').toUpperCase()}
                  </span>
                )}
                <LogOut className="h-3.5 w-3.5 text-slate-400 ml-0.5" />
              </button>
            ) : (
              <button
                type="button"
                onClick={() => void signInWithGoogle()}
                className="rounded-lg bg-[#2F6BFF] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#3B76FF] cursor-pointer"
              >
                Sign In
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Secondary Controls Strip */}
      <div className="shrink-0 border-b border-[#1E232D] bg-[#0B0E14] px-3 py-2 sm:px-5">
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex flex-wrap items-center gap-2">
            {/* Coinglass-style Dark Tab Track */}
            <div className="inline-flex rounded-lg border border-[#232834] bg-[#161A22] p-0.5 text-xs font-medium">
              <button
                type="button"
                onClick={() => setPlaybackMode(false)}
                className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1 transition cursor-pointer ${
                  !playbackMode
                    ? 'bg-[#080A0F] text-white font-semibold border border-[#2B313F] shadow-sm'
                    : 'text-[#9BA3B0] hover:text-[#EAECEF] border border-transparent'
                }`}
              >
                <Radio className={`h-3.5 w-3.5 ${!playbackMode ? 'text-[#16C784]' : 'text-[#8B93A3]'}`} />
                <span>LIVE STREAM</span>
              </button>
              <button
                type="button"
                onClick={() => setPlaybackMode(true)}
                className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1 transition cursor-pointer ${
                  playbackMode
                    ? 'bg-[#080A0F] text-white font-semibold border border-[#2B313F] shadow-sm'
                    : 'text-[#9BA3B0] hover:text-[#EAECEF] border border-transparent'
                }`}
              >
                <History className={`h-3.5 w-3.5 ${playbackMode ? 'text-amber-400' : 'text-[#8B93A3]'}`} />
                <span>HISTORICAL PLAYBACK</span>
              </button>
            </div>

            {/* Coinglass-style Time Preset Track (5m 15m 30m 1h 4h) */}
            <div className="flex items-center gap-0.5 rounded-lg border border-[#232834] bg-[#161A22] p-0.5 font-mono-tabular text-[11.5px]">
              {TIME_PRESETS.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setTimeWindowPreset(p.id)}
                  className={`rounded-md px-2.5 py-1 transition cursor-pointer ${
                    timeWindowPreset === p.id
                      ? 'bg-[#080A0F] text-white font-semibold border border-[#2B313F]'
                      : 'text-[#9BA3B0] hover:text-[#EAECEF] border border-transparent'
                  }`}
                >
                  {p.label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setLayersDrawerOpen((v) => !v)}
              className="inline-flex sm:hidden items-center gap-1.5 rounded-lg border border-[#232834] bg-[#161A22] px-2.5 py-1 text-xs font-medium text-[#EAECEF]"
            >
              <SlidersHorizontal className="h-3.5 w-3.5 text-[#9BA3B0]" />
              <span>Layers</span>
            </button>

            <div
              className={`${
                layersDrawerOpen ? 'flex' : 'hidden sm:flex'
              } flex-wrap items-center gap-1.5 text-[11.5px] font-medium`}
            >
              <div className="flex flex-wrap items-center gap-0.5 rounded-lg border border-[#232834] bg-[#161A22] p-0.5">
                {(
                  [
                    ['heatmap', 'Heatmap'],
                    ['candles', 'Candles'],
                    ['bboLine', 'BBO Line'],
                    ['volumeBubbles', 'Bubbles'],
                    ['domBars', 'DOM Bars'],
                    ['absorptions', 'Absorptions'],
                    ['deltaStrip', 'Delta'],
                  ] as Array<[keyof DeepMapLayerSettings, string]>
                ).map(([key, label]) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setLayers((prev) => ({ ...prev, [key]: !prev[key] }))}
                    className={`rounded-md px-2.5 py-1 transition cursor-pointer ${
                      layers[key]
                        ? 'bg-[#080A0F] text-white font-semibold border border-[#2B313F]'
                        : 'text-[#8B93A3] hover:text-[#EAECEF] border border-transparent'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-2 rounded-lg border border-[#232834] bg-[#161A22] px-2.5 py-1">
                <span className="text-[11px] text-[#9BA3B0]">Heat Contrast</span>
                <input
                  type="range"
                  min={0.6}
                  max={2.8}
                  step={0.1}
                  value={heatmapGain}
                  onChange={(e) => setHeatmapGain(Number(e.target.value))}
                  aria-label="Heatmap Intensity Contrast"
                  className="w-20 accent-[#2F6BFF] cursor-pointer"
                />
              </div>
            </div>
          </div>
        </div>

        {playbackMode && (
          <div className="mt-2 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#232834] bg-[#0E1117] px-3 py-2 text-xs">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded border border-[#2B313F] bg-[#161A22] px-2 py-0.5 font-mono-tabular text-[10.5px] font-semibold uppercase text-[#EAECEF]">
                {usingSessionFallbackInPlayback
                  ? 'Session Buffer Playback'
                  : 'Recorded Historical Playback (SQLite Archive)'}
              </span>
              {playbackLoading && <span className="text-[#8B93A3]">Loading recorded snapshots...</span>}
              {playbackError && <span className="text-[#EA3943]">{playbackError}</span>}
            </div>

            {playbackSourceFrames.length > 0 && (
              <div className="flex flex-1 flex-wrap items-center justify-end gap-2.5 min-w-[260px]">
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => {
                      setPlaybackPlaying(false);
                      setPlaybackIdx((i) => Math.max(0, i - 1));
                    }}
                    className="rounded border border-[#232834] bg-[#161A22] p-1 text-[#D6DBE3] hover:border-[#343C4D] cursor-pointer"
                  >
                    <ChevronLeft className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (playbackIdx >= playbackSourceFrames.length - 1) setPlaybackIdx(0);
                      setPlaybackPlaying((p) => !p);
                    }}
                    className="inline-flex items-center gap-1 rounded border border-[#2B313F] bg-[#080A0F] px-2.5 py-1 font-semibold text-white hover:bg-[#161A22] cursor-pointer"
                  >
                    {playbackPlaying ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                    <span>{playbackPlaying ? 'Pause' : 'Play'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setPlaybackPlaying(false);
                      setPlaybackIdx((i) => Math.min(playbackSourceFrames.length - 1, i + 1));
                    }}
                    className="rounded border border-[#232834] bg-[#161A22] p-1 text-[#D6DBE3] hover:border-[#343C4D] cursor-pointer"
                  >
                    <ChevronRight className="h-3.5 w-3.5" />
                  </button>
                </div>

                <div className="flex items-center gap-0.5 rounded-lg border border-[#232834] bg-[#161A22] p-0.5 font-mono-tabular">
                  {([0.5, 1, 2, 4] as const).map((sp) => (
                    <button
                      key={sp}
                      type="button"
                      onClick={() => setPlaybackSpeed(sp)}
                      className={`rounded-md px-2 py-0.5 text-[11px] cursor-pointer ${
                        playbackSpeed === sp
                          ? 'bg-[#080A0F] text-white font-semibold border border-[#2B313F]'
                          : 'text-[#9BA3B0] hover:text-white border border-transparent'
                      }`}
                    >
                      {sp}x
                    </button>
                  ))}
                </div>

                <input
                  type="range"
                  min={0}
                  max={Math.max(0, playbackSourceFrames.length - 1)}
                  value={Math.min(playbackIdx, Math.max(0, playbackSourceFrames.length - 1))}
                  onChange={(e) => {
                    setPlaybackPlaying(false);
                    setPlaybackIdx(Number(e.target.value));
                  }}
                  aria-label="Playback Timeline"
                  className="w-40 sm:w-56 accent-[#2F6BFF] cursor-pointer"
                />

                <span className="font-mono-tabular text-[11.5px] font-medium text-[#EAECEF]">
                  {activePlaybackTs ? new Date(activePlaybackTs).toLocaleTimeString([], { hour12: false }) : '—'}
                </span>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Main Split Workspace: Bookmap Canvas + Sidebar */}
      <main className="flex-1 min-h-0 p-2.5 sm:p-3 bg-[#080A0F]">
        {loading && !data ? (
          <div className="flex h-full min-h-[420px] items-center justify-center rounded-xl border border-[#1E232D] bg-[#0E1117]">
            <TradeWithRoseLoader
              size="md"
              message={`Connecting ${symbol} (${exchangeMode}) Bookmap Order Flow & Heatmap...`}
            />
          </div>
        ) : error && !data ? (
          <div className="flex h-full min-h-[420px] flex-col items-center justify-center gap-3 rounded-xl border border-[#2A2026] bg-[#0E1117] p-6 text-center">
            <p className="text-sm font-medium text-[#EA3943]">{error}</p>
            <button
              type="button"
              onClick={refreshNow}
              className="rounded-lg border border-[#232834] bg-[#161A22] px-4 py-2 text-xs font-medium text-[#EAECEF] hover:border-[#343C4D] cursor-pointer"
            >
              Retry Connection
            </button>
          </div>
        ) : data && activeViewData ? (
          <div className="grid h-full min-h-0 grid-cols-1 gap-3 lg:grid-cols-[1fr_390px] xl:grid-cols-[1fr_430px]">
            <div className="min-h-[480px] lg:min-h-0">
              <DeepMapCanvas
                symbol={data.symbol}
                exchangeMode={data.exchangeMode}
                timeframe={data.timeframe}
                whaleThresholdUsd={whaleThresholdUsd}
                heatmapFrames={activeViewData.heatmapFrames}
                heatmapStep={data.heatmapStep}
                candles={activeViewData.candles}
                orderBook={activeViewData.orderBook}
                trades={activeViewData.trades}
                absorptions={activeViewData.absorptions}
                layers={layers}
                heatmapGain={heatmapGain}
                timeWindowPreset={timeWindowPreset}
                playbackMode={playbackMode}
                playbackTimestamp={activePlaybackTs}
              />
            </div>
            <div className="min-h-[420px] lg:min-h-0">
              <DeepMapSidebar
                orderBook={activeViewData.orderBook}
                liquidityDeltas={data.liquidityDeltas}
                restingWhales={data.restingWhales}
                recentTrades={activeViewData.trades}
                executedWhales={activeViewData.executedWhales}
                absorptions={activeViewData.absorptions}
                orderFlow={data.orderFlow}
                health={data.health}
                whaleThresholdUsd={whaleThresholdUsd}
                playbackMode={playbackMode}
              />
            </div>
          </div>
        ) : null}
      </main>
    </div>
  );
}
