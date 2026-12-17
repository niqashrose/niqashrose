import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Building2,
  CandlestickChart,
  ChevronDown,
  Clock,
  Lock,
  LogOut,
  RefreshCw,
  Search,
  ShieldCheck,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import { useDataPlatformAuth } from './useDataPlatformAuth';
import { dataPlatformApiUrl } from './apiClient';
import { useDataViewStream } from '../hooks/useDataViewStream';
import type {
  DataViewExchangeMode,
  DataViewTimeframe,
  DerivativesAnalyticsPayload,
} from '../types/dataView';
import { OrderFlowMetricsBar } from '../components/dataview/OrderFlowMetricsBar';
import { DataViewCandlestickChart } from '../components/dataview/DataViewCandlestickChart';
import {
  DataViewFvgToolbar,
  DEFAULT_DATAVIEW_FVG_CONFIG,
  type DataViewFvgConfig,
} from '../components/dataview/DataViewFvgToolbar';
import { useTokenLargeOrders } from '../components/dataview/DataViewLargeOrderControls';
import {
  DEFAULT_LARGE_ORDERS_CONFIG,
  type LargeOrdersConfig,
} from '../components/dataview/largeOrderLineMath';
import { Futures1hAlertCircles } from '../components/dataview/Futures1hAlertCircles';
import { LiquidityHeatmapPanel } from '../components/dataview/LiquidityHeatmapPanel';
import { WhaleOrdersPanel } from '../components/dataview/WhaleOrdersPanel';
import { FootprintChartPanel } from '../components/dataview/FootprintChartPanel';
import {
  DATA_VIEW_SECTIONS,
  DATA_VIEW_SECTION_IDS,
  DataViewTopNav,
  type DataViewSectionId,
} from '../components/dataview/DataViewTopNav';
import {
  ExchangeComparisonSectionView,
  FundingRateSectionView,
  HistoricalDataSectionView,
  MarketScreenerSectionView,
  OpenInterestSectionView,
} from '../components/dataview/DataViewSectionViews';
import { LiquidationsView } from './views/LiquidationsView';
import { LiquidationMapView } from './views/LiquidationMapView';
import { LongShortView } from './views/LongShortView';
import { VolumeProfileView } from './views/VolumeProfileView';
import { AlertsSettingsView } from './views/AlertsSettingsView';
import { TradeWithRoseLoader } from '../components/TradeWithRoseLoader';
import { AuthCard } from '../components/AuthModal';
import { ScreenProtectionLayer } from '../components/ScreenProtectionLayer';

const TIMEFRAMES: DataViewTimeframe[] = ['1m', '3m', '5m', '15m', '30m', '1h', '4h', '1d'];
const EXCHANGES: Array<{ id: DataViewExchangeMode; label: string }> = [
  { id: 'combined', label: 'All 5 Venues' },
  { id: 'binance', label: 'Binance' },
  { id: 'bybit', label: 'Bybit' },
  { id: 'okx', label: 'OKX' },
  { id: 'mexc', label: 'MEXC' },
  { id: 'bitget', label: 'Bitget' },
];

function getInitialSectionFromUrl(): DataViewSectionId {
  try {
    const params = new URLSearchParams(window.location.search);
    const raw = params.get('tab');
    if (raw && DATA_VIEW_SECTION_IDS.has(raw)) {
      return raw as DataViewSectionId;
    }
  } catch {
    // ignore URL parse error
  }
  return 'overview';
}

interface UserLayoutPrefs {
  symbol: string;
  exchangeMode: DataViewExchangeMode;
  timeframe: DataViewTimeframe;
  whaleThresholdUsd: number;
  showOrderFlowBar: boolean;
  showHeatmap: boolean;
  showWhales: boolean;
  showFootprint: boolean;
}

interface PublicDataViewDefaults {
  defaultSymbol: string;
  defaultExchange: DataViewExchangeMode;
  defaultTimeframe: DataViewTimeframe;
  whaleThresholdUsd: number;
  modules: {
    candlestickChart: boolean;
    orderFlow: boolean;
    liquidityHeatmap: boolean;
    whaleOrders: boolean;
    footprintChart: boolean;
    cvdPanel: boolean;
    marketActivity: boolean;
  };
}

export interface DataPlatformAppProps {
  standalone?: boolean;
  onBackToMainSite?: () => void;
}

export function DataPlatformApp({
  standalone = false,
  onBackToMainSite,
}: DataPlatformAppProps) {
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
  const [authToken, setAuthToken] = useState<string | null>(null);

  const [publicCfg, setPublicCfg] = useState<PublicDataViewDefaults | null>(null);
  const [publicCfgLoaded, setPublicCfgLoaded] = useState(false);
  const [activeSection, setActiveSection] = useState<DataViewSectionId>(getInitialSectionFromUrl);
  const [symbol, setSymbol] = useState<string>('BTCUSDT');
  const [exchangeMode, setExchangeMode] = useState<DataViewExchangeMode>('combined');
  const [timeframe, setTimeframe] = useState<DataViewTimeframe>('1m');
  const [whaleThresholdUsd, setWhaleThresholdUsd] = useState<number>(100_000);

  const [showOrderFlowBar, setShowOrderFlowBar] = useState(true);
  const [showHeatmap, setShowHeatmap] = useState(true);
  const [showWhales, setShowWhales] = useState(true);
  const [showFootprint, setShowFootprint] = useState(true);

  const [symbolPickerOpen, setSymbolPickerOpen] = useState(false);
  const [symbolQuery, setSymbolQuery] = useState('');
  const [exchangeMenuOpen, setExchangeMenuOpen] = useState(false);
  const [timeframeMenuOpen, setTimeframeMenuOpen] = useState(false);
  const [layoutMenuOpen, setLayoutMenuOpen] = useState(false);
  const [prefsLoaded, setPrefsLoaded] = useState(false);

  const [fvgConfig, setFvgConfig] = useState<DataViewFvgConfig>(DEFAULT_DATAVIEW_FVG_CONFIG);
  const [largeOrdersConfig, setLargeOrdersConfig] = useState<LargeOrdersConfig>(
    DEFAULT_LARGE_ORDERS_CONFIG,
  );
  const largeOrdersState = useTokenLargeOrders(user ? symbol : '', largeOrdersConfig, {
    buildUrl: dataPlatformApiUrl,
    pollMs: 5_000,
  });

  const symbolPickerRef = useRef<HTMLDivElement | null>(null);
  const exchangeMenuRef = useRef<HTMLDivElement | null>(null);
  const timeframeMenuRef = useRef<HTMLDivElement | null>(null);
  const layoutMenuRef = useRef<HTMLDivElement | null>(null);
  const chartSectionRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!symbolPickerOpen && !exchangeMenuOpen && !timeframeMenuOpen && !layoutMenuOpen) return;
    const onMouseDown = (e: MouseEvent) => {
      const target = e.target as Node;
      if (symbolPickerOpen && symbolPickerRef.current && !symbolPickerRef.current.contains(target)) {
        setSymbolPickerOpen(false);
      }
      if (exchangeMenuOpen && exchangeMenuRef.current && !exchangeMenuRef.current.contains(target)) {
        setExchangeMenuOpen(false);
      }
      if (timeframeMenuOpen && timeframeMenuRef.current && !timeframeMenuRef.current.contains(target)) {
        setTimeframeMenuOpen(false);
      }
      if (layoutMenuOpen && layoutMenuRef.current && !layoutMenuRef.current.contains(target)) {
        setLayoutMenuOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setSymbolPickerOpen(false);
        setExchangeMenuOpen(false);
        setTimeframeMenuOpen(false);
        setLayoutMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', onMouseDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onMouseDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [symbolPickerOpen, exchangeMenuOpen, timeframeMenuOpen, layoutMenuOpen]);

  const [derivativesData, setDerivativesData] = useState<DerivativesAnalyticsPayload | null>(null);
  const [derivativesLoading, setDerivativesLoading] = useState(false);

  const isDedicatedHost =
    standalone ||
    import.meta.env.VITE_STANDALONE_DATA_PLATFORM === 'true' ||
    (typeof window !== 'undefined' && window.location.hostname.startsWith('data.'));

  useEffect(() => {
    let cancelled = false;
    if (!user) {
      setAuthToken(null);
      return;
    }
    user
      .getIdToken()
      .then((t) => {
        if (!cancelled) setAuthToken(t);
      })
      .catch(() => {
        if (!cancelled) setAuthToken(null);
      });
    return () => {
      cancelled = true;
    };
  }, [user]);

  // Load Owner Panel public defaults independently without SiteContext
  useEffect(() => {
    let cancelled = false;
    fetch(dataPlatformApiUrl('/api/data-view/config-public'))
      .then((r) => (r.ok ? r.json() : null))
      .then((json: { dataView?: PublicDataViewDefaults } | null) => {
        if (!cancelled && json?.dataView) {
          setPublicCfg(json.dataView);
        }
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setPublicCfgLoaded(true);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const handleSelectSection = (nextSection: DataViewSectionId) => {
    setActiveSection(nextSection);
    try {
      const url = new URL(window.location.href);
      if (nextSection === 'overview') {
        url.searchParams.delete('tab');
      } else {
        url.searchParams.set('tab', nextSection);
      }
      window.history.replaceState({}, '', `${url.pathname}${url.search}${url.hash}`);
    } catch {
      // ignore
    }
  };

  // Hydrate workspace layout preferences from backend warehouse or localStorage
  useEffect(() => {
    if (!authReady || !publicCfgLoaded) return;
    let cancelled = false;

    const applyPrefs = (p: Partial<UserLayoutPrefs>) => {
      if (p.symbol) setSymbol(p.symbol);
      if (p.exchangeMode) setExchangeMode(p.exchangeMode);
      if (p.timeframe) setTimeframe(p.timeframe);
      if (typeof p.whaleThresholdUsd === 'number') setWhaleThresholdUsd(p.whaleThresholdUsd);
      if (typeof p.showOrderFlowBar === 'boolean') setShowOrderFlowBar(p.showOrderFlowBar);
      if (typeof p.showHeatmap === 'boolean') setShowHeatmap(p.showHeatmap);
      if (typeof p.showWhales === 'boolean') setShowWhales(p.showWhales);
      if (typeof p.showFootprint === 'boolean') setShowFootprint(p.showFootprint);
    };

    const loadPrefs = async () => {
      if (user) {
        try {
          const token = await user.getIdToken();
          const resp = await fetch(dataPlatformApiUrl('/api/data-view/preferences'), {
            headers: { Authorization: `Bearer ${token}` },
          });
          if (!cancelled && resp.ok) {
            const json = (await resp.json()) as { preferences?: Partial<UserLayoutPrefs> | null };
            if (json.preferences) {
              applyPrefs(json.preferences);
              setPrefsLoaded(true);
              return;
            }
          }
        } catch {
          // fallback to localStorage
        }
      }

      try {
        const raw =
          window.localStorage.getItem('twr_data_platform_prefs_v1') ||
          window.localStorage.getItem('twr_data_view_prefs_v1');
        if (!cancelled && raw) {
          applyPrefs(JSON.parse(raw) as Partial<UserLayoutPrefs>);
          setPrefsLoaded(true);
          return;
        }
      } catch {
        // ignore
      }

      if (!cancelled && publicCfg) {
        setSymbol(publicCfg.defaultSymbol || 'BTCUSDT');
        setExchangeMode(publicCfg.defaultExchange || 'combined');
        setTimeframe(publicCfg.defaultTimeframe || '1m');
        setWhaleThresholdUsd(publicCfg.whaleThresholdUsd || 100_000);
      }
      if (!cancelled) setPrefsLoaded(true);
    };

    void loadPrefs();
    return () => {
      cancelled = true;
    };
  }, [authReady, user, publicCfg, publicCfgLoaded]);

  // Persist workspace preferences
  useEffect(() => {
    if (!prefsLoaded) return;
    const prefs: UserLayoutPrefs = {
      symbol,
      exchangeMode,
      timeframe,
      whaleThresholdUsd,
      showOrderFlowBar,
      showHeatmap,
      showWhales,
      showFootprint,
    };
    try {
      window.localStorage.setItem('twr_data_platform_prefs_v1', JSON.stringify(prefs));
    } catch {
      // ignore
    }

    if (user) {
      const timer = window.setTimeout(async () => {
        try {
          const token = await user.getIdToken();
          await fetch(dataPlatformApiUrl('/api/data-view/preferences'), {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${token}`,
            },
            body: JSON.stringify(prefs),
          });
        } catch {
          // non-fatal
        }
      }, 700);
      return () => window.clearTimeout(timer);
    }
  }, [
    prefsLoaded,
    user,
    symbol,
    exchangeMode,
    timeframe,
    whaleThresholdUsd,
    showOrderFlowBar,
    showHeatmap,
    showWhales,
    showFootprint,
  ]);

  const {
    access,
    accessLoading,
    symbols,
    data,
    loading,
    error,
    streamStatus,
    lastUpdateAt,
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

  // Load Multi-Exchange Derivatives Analytics for OI / Funding / L/S views
  const loadDerivatives = useCallback(async () => {
    if (!access?.allowed) return;
    setDerivativesLoading(true);
    try {
      const resp = await fetch(
        dataPlatformApiUrl(
          `/api/data-platform/derivatives?symbol=${encodeURIComponent(symbol)}&timeframe=${encodeURIComponent(timeframe)}`,
        ),
        { headers: authToken ? { Authorization: `Bearer ${authToken}` } : undefined },
      );
      if (resp.ok) {
        const json = (await resp.json()) as DerivativesAnalyticsPayload;
        setDerivativesData(json);
      }
    } catch {
      // non-fatal
    } finally {
      setDerivativesLoading(false);
    }
  }, [access?.allowed, symbol, timeframe, authToken]);

  useEffect(() => {
    if (
      activeSection === 'open-interest' ||
      activeSection === 'funding-rate' ||
      activeSection === 'long-short-ratio' ||
      activeSection === 'long-short-accounts'
    ) {
      void loadDerivatives();
    }
  }, [activeSection, loadDerivatives]);

  const filteredSymbols = useMemo(() => {
    const q = symbolQuery.trim().toUpperCase();
    const list = symbols.length > 0 ? symbols : [];
    if (!q) return list.slice(0, 80);
    return list
      .filter((s) => s.symbol.includes(q) || s.baseAsset.includes(q))
      .slice(0, 80);
  }, [symbols, symbolQuery]);

  const activeSymInfo = useMemo(
    () => symbols.find((s) => s.symbol === symbol) || null,
    [symbols, symbol],
  );

  const activeMeta = useMemo(
    () => DATA_VIEW_SECTIONS.find((s) => s.id === activeSection) || DATA_VIEW_SECTIONS[0],
    [activeSection],
  );

  const modCfg = access?.modules || publicCfg?.modules || {
    candlestickChart: true,
    orderFlow: true,
    liquidityHeatmap: true,
    whaleOrders: true,
    footprintChart: true,
    cvdPanel: true,
    marketActivity: true,
  };

  if (accessLoading || !authReady) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#020612] px-4 py-16">
        <TradeWithRoseLoader
          size="md"
          message="Initializing Trade With Rose Data Intelligence Workspace..."
        />
      </div>
    );
  }

  // Server-enforced Single-Device Auth & Access Gate UI
  if (!user || !sessionId || (access && !access.allowed)) {
    const needsSignIn =
      !user ||
      !sessionId ||
      access?.reason === 'auth_required' ||
      access?.reason === 'session_replaced';

    return (
      <div className="min-h-screen bg-[#020612] px-4 py-16 flex items-center justify-center">
        <ScreenProtectionLayer
          sensitiveView={false}
          userEmail={user?.email}
          sessionId={sessionId}
          authBusy={authBusy}
        />
        {needsSignIn ? (
          <AuthCard
            initialMode="login"
            title="Sign In to Access Data Intelligence"
            subtitle="Sign in or create an account with your Gmail to unlock 5-exchange Futures order flow, liquidity heatmaps, and derivatives intelligence."
            error={authError}
            sessionNotice={sessionNotice}
            busy={authBusy}
            onGoogleAuth={signInWithGoogle}
            onBack={!isDedicatedHost && onBackToMainSite ? onBackToMainSite : undefined}
            backLabel="Back to Main Website"
          />
        ) : (
          <div className="w-full max-w-lg rounded-2xl border border-cyan-500/30 bg-[#061024] p-8 text-center space-y-5 shadow-2xl">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-xl border border-cyan-500/40 bg-cyan-500/10 text-cyan-300">
              <Lock className="h-7 w-7" />
            </div>
            <div className="space-y-1.5">
              <p className="text-xs font-mono-tabular uppercase tracking-widest text-cyan-400">
                Trade With Rose · Data Intelligence Platform
              </p>
              <h1 className="font-display text-2xl sm:text-3xl font-bold text-white">
                {access?.reason === 'disabled'
                  ? 'Data Intelligence Temporarily Paused'
                  : access?.reason === 'admin_only'
                    ? 'Administrator Access Only'
                    : 'Member Authorization Required'}
              </h1>
              <p className="text-sm sm:text-base text-slate-300 leading-relaxed pt-1">
                {access?.reason === 'disabled'
                  ? 'The platform administrator has temporarily paused public and member access.'
                  : access?.reason === 'admin_only'
                    ? 'This workspace is currently set to Owner / Administrator access only.'
                    : `Signed in as ${access?.userEmail || user.email}. Your email is not yet on the authorized DATA VIEW allowlist.`}
              </p>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={refreshNow}
                className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-700 bg-[#040B1A] px-5 py-2.5 text-sm font-medium text-slate-200 hover:text-white cursor-pointer"
              >
                <RefreshCw className="h-4 w-4" />
                Re-check Authorization
              </button>
              <button
                type="button"
                onClick={() => void signOutUser()}
                className="inline-flex items-center justify-center gap-2 rounded-lg border border-rose-500/40 bg-rose-500/15 px-4 py-2.5 text-sm font-medium text-rose-200 hover:bg-rose-500/25 cursor-pointer"
              >
                <LogOut className="h-4 w-4" />
                Sign Out
              </button>

              {!isDedicatedHost && onBackToMainSite && (
                <button
                  type="button"
                  onClick={onBackToMainSite}
                  className="inline-flex items-center gap-2 rounded-lg border border-slate-700 px-4 py-2.5 text-sm text-slate-300 hover:text-white cursor-pointer"
                >
                  <ArrowLeft className="h-4 w-4" />
                  Back to Main Website
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    );
  }

  const lastCandle =
    data && data.candles.length > 0 ? data.candles[data.candles.length - 1] : null;
  const lastPrice = lastCandle?.close ?? activeSymInfo?.lastPrice ?? null;

  const isCatalogIndependentTab =
    activeSection === 'liquidation' ||
    activeSection === 'liquidation-heatmap' ||
    activeSection === 'long-short-ratio' ||
    activeSection === 'long-short-accounts' ||
    activeSection === 'volume-profile' ||
    activeSection === 'market-screener' ||
    activeSection === 'funding-rate' ||
    activeSection === 'open-interest' ||
    activeSection === 'alerts-settings';

  const renderDisabledModuleNotice = (moduleName: string) => (
    <div className="rounded-xl border border-slate-800 bg-[#061024] p-8 text-center space-y-2">
      <div className="font-display text-lg font-bold text-white">
        {moduleName} Hidden by Workspace Administrator
      </div>
      <p className="text-sm text-slate-400">
        This module is currently turned off in Owner Panel &rarr; DATA VIEW controls.
      </p>
    </div>
  );

  const renderActiveSection = () => {
    if (activeSection === 'liquidation') {
      return (
        <LiquidationsView
          symbol={symbol}
          authToken={authToken}
          onSelectSymbol={(nextSym) => setSymbol(nextSym)}
        />
      );
    }

    if (activeSection === 'liquidation-heatmap') {
      return (
        <LiquidationMapView
          symbol={symbol}
          exchangeMode={exchangeMode}
          timeframe={timeframe}
          authToken={authToken}
        />
      );
    }

    if (activeSection === 'long-short-ratio') {
      return (
        <LongShortView
          mode="positions"
          symbol={symbol}
          analytics={derivativesData}
          loading={derivativesLoading}
        />
      );
    }

    if (activeSection === 'long-short-accounts') {
      return (
        <LongShortView
          mode="accounts"
          symbol={symbol}
          analytics={derivativesData}
          loading={derivativesLoading}
        />
      );
    }

    if (activeSection === 'volume-profile') {
      return (
        <VolumeProfileView
          symbol={symbol}
          exchangeMode={exchangeMode}
          timeframe={timeframe}
          authToken={authToken}
        />
      );
    }

    if (activeSection === 'alerts-settings') {
      return (
        <AlertsSettingsView
          user={user}
          symbol={symbol}
          exchangeMode={exchangeMode}
          onSignIn={signInWithGoogle}
        />
      );
    }

    if (activeSection === 'funding-rate') {
      return (
        <FundingRateSectionView
          symbol={symbol}
          exchangeMode={exchangeMode}
          data={data}
          symbols={symbols}
          activeSymInfo={activeSymInfo}
          lastPrice={lastPrice}
          analytics={derivativesData}
          analyticsLoading={derivativesLoading}
          onSelectSymbol={(nextSym) => setSymbol(nextSym)}
        />
      );
    }

    if (activeSection === 'open-interest') {
      return (
        <OpenInterestSectionView
          symbol={symbol}
          data={data}
          symbols={symbols}
          activeSymInfo={activeSymInfo}
          analytics={derivativesData}
          analyticsLoading={derivativesLoading}
          onSelectSymbol={(nextSym) => setSymbol(nextSym)}
        />
      );
    }

    if (activeSection === 'market-screener') {
      return (
        <MarketScreenerSectionView
          symbol={symbol}
          symbols={symbols}
          onSelectSymbol={(nextSym) => {
            setSymbol(nextSym);
            handleSelectSection('overview');
          }}
        />
      );
    }

    if (!data) return null;

    const metricsStrip =
      showOrderFlowBar && (modCfg.orderFlow || modCfg.cvdPanel || modCfg.marketActivity) ? (
        <OrderFlowMetricsBar
          symbol={data.symbol}
          lastPrice={lastPrice}
          markPrice={data.markPrice ?? activeSymInfo?.markPrice ?? null}
          fundingRate={data.fundingRate ?? activeSymInfo?.fundingRate ?? null}
          openInterestUsd={data.openInterestUsd ?? activeSymInfo?.openInterestUsd ?? null}
          orderFlow={data.orderFlow}
          health={data.health}
          absorptions={data.absorptions}
          streamStatus={streamStatus}
          lastUpdateAt={lastUpdateAt}
          reconnectAttempt={reconnectAttempt}
          showOrderFlow={modCfg.orderFlow}
          showCvd={modCfg.cvdPanel}
          showMarketActivity={modCfg.marketActivity}
        />
      ) : null;

    if (activeSection === 'whale-orders') {
      if (!modCfg.whaleOrders) return renderDisabledModuleNotice('Whale Orders');
      return (
        <div className="space-y-4">
          {metricsStrip}
          <WhaleOrdersPanel
            executedWhales={data.executedWhales}
            restingWhales={data.restingWhales}
            recentTrades={data.recentTrades}
            whaleThresholdUsd={whaleThresholdUsd}
            onChangeThreshold={(next) => setWhaleThresholdUsd(next)}
            defaultTab="resting"
            allowedTabs={['resting', 'executed']}
            title="Whale Limit Walls & Resting Institutional Orders"
            compactHeight={false}
          />
        </div>
      );
    }

    if (activeSection === 'whale-trades') {
      if (!modCfg.whaleOrders) return renderDisabledModuleNotice('Whale Trades');
      return (
        <div className="space-y-4">
          {metricsStrip}
          <WhaleOrdersPanel
            executedWhales={data.executedWhales}
            restingWhales={data.restingWhales}
            recentTrades={data.recentTrades}
            whaleThresholdUsd={whaleThresholdUsd}
            onChangeThreshold={(next) => setWhaleThresholdUsd(next)}
            defaultTab="executed"
            allowedTabs={['executed', 'tape']}
            title="Executed Whale Trades & Live Perpetual Tape"
            compactHeight={false}
          />
        </div>
      );
    }

    if (activeSection === 'order-book') {
      if (!modCfg.liquidityHeatmap) return renderDisabledModuleNotice('Order Book');
      return (
        <div className="space-y-4">
          {metricsStrip}
          <LiquidityHeatmapPanel
            heatmapFrames={data.heatmapFrames}
            heatmapStep={data.heatmapStep}
            sessionStartedAt={data.sessionStartedAt}
            orderBook={data.orderBook}
            liquidityDeltas={data.liquidityDeltas}
            historicalNote={data.notes.historicalHeatmap}
            focusMode="orderbook"
          />
        </div>
      );
    }

    if (activeSection === 'liquidity-heatmap') {
      if (!modCfg.liquidityHeatmap) return renderDisabledModuleNotice('Liquidity Heatmap');
      return (
        <div className="space-y-4">
          {metricsStrip}
          <LiquidityHeatmapPanel
            heatmapFrames={data.heatmapFrames}
            heatmapStep={data.heatmapStep}
            sessionStartedAt={data.sessionStartedAt}
            orderBook={data.orderBook}
            liquidityDeltas={data.liquidityDeltas}
            historicalNote={data.notes.historicalHeatmap}
            focusMode="heatmap"
          />
        </div>
      );
    }

    if (activeSection === 'cvd-delta') {
      if (!modCfg.cvdPanel && !modCfg.orderFlow) {
        return renderDisabledModuleNotice('CVD & Order Flow Delta');
      }
      return (
        <div className="space-y-4">
          <OrderFlowMetricsBar
            symbol={data.symbol}
            lastPrice={lastPrice}
            markPrice={data.markPrice ?? activeSymInfo?.markPrice ?? null}
            fundingRate={data.fundingRate ?? activeSymInfo?.fundingRate ?? null}
            openInterestUsd={data.openInterestUsd ?? activeSymInfo?.openInterestUsd ?? null}
            orderFlow={data.orderFlow}
            health={data.health}
            absorptions={data.absorptions}
            streamStatus={streamStatus}
            lastUpdateAt={lastUpdateAt}
            reconnectAttempt={reconnectAttempt}
            showOrderFlow={true}
            showCvd={true}
            showMarketActivity={modCfg.marketActivity}
          />
          <div ref={chartSectionRef} className="space-y-3">
            <DataViewFvgToolbar
              fvgConfig={fvgConfig}
              onChangeFvgConfig={setFvgConfig}
              exchangeMode={exchangeMode}
              activeSymbol={symbol}
              onSelectScannedToken={(pair, nextTf) => {
                setSymbol(pair);
                setTimeframe(nextTf);
              }}
              largeOrdersConfig={largeOrdersConfig}
              onChangeLargeOrdersConfig={setLargeOrdersConfig}
              futuresOrderCount={largeOrdersState.data?.futuresOrders.length ?? 0}
              spotOrderCount={largeOrdersState.data?.spotOrders.length ?? 0}
              futuresExchangeCount={largeOrdersState.data?.futuresExchangeCount ?? 0}
              spotExchangeCount={largeOrdersState.data?.spotExchangeCount ?? 0}
              largeOrdersLoading={largeOrdersState.loading}
            />
            <DataViewCandlestickChart
              symbol={data.symbol}
              timeframe={data.timeframe}
              candles={data.candles}
              executedWhales={data.executedWhales}
              absorptions={data.absorptions}
              historicalNote={data.notes.historicalOrderFlow}
              showCvdPanel={true}
              fvgConfig={fvgConfig}
              onChangeFvgConfig={setFvgConfig}
              largeOrders={largeOrdersState.data}
              largeOrdersConfig={largeOrdersConfig}
            />
          </div>
        </div>
      );
    }

    if (activeSection === 'footprint') {
      if (!modCfg.footprintChart) return renderDisabledModuleNotice('Footprint Clusters');
      return (
        <div className="space-y-4">
          {metricsStrip}
          <FootprintChartPanel
            footprintCandles={data.footprintCandles}
            historicalNote={data.notes.historicalFootprint}
          />
        </div>
      );
    }

    if (activeSection === 'exchange-comparison') {
      return (
        <ExchangeComparisonSectionView
          symbol={data.symbol}
          exchangeMode={exchangeMode}
          data={data}
          onChangeExchangeMode={setExchangeMode}
        />
      );
    }

    if (activeSection === 'historical-data') {
      return <HistoricalDataSectionView data={data} authToken={authToken} />;
    }

    // Default: 'overview' institutional workspace
    return (
      <div className="space-y-4">
        {metricsStrip}

        {modCfg.candlestickChart && (
          <div ref={chartSectionRef}>
            <DataViewFvgToolbar
              fvgConfig={fvgConfig}
              onChangeFvgConfig={setFvgConfig}
              exchangeMode={exchangeMode}
              activeSymbol={symbol}
              onSelectScannedToken={(pair, nextTf) => {
                setSymbol(pair);
                setTimeframe(nextTf);
              }}
              largeOrdersConfig={largeOrdersConfig}
              onChangeLargeOrdersConfig={setLargeOrdersConfig}
              futuresOrderCount={largeOrdersState.data?.futuresOrders.length ?? 0}
              spotOrderCount={largeOrdersState.data?.spotOrders.length ?? 0}
              futuresExchangeCount={largeOrdersState.data?.futuresExchangeCount ?? 0}
              spotExchangeCount={largeOrdersState.data?.spotExchangeCount ?? 0}
              largeOrdersLoading={largeOrdersState.loading}
            />
          </div>
        )}

        <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
          {modCfg.candlestickChart && (
            <div className={showWhales && modCfg.whaleOrders ? 'xl:col-span-8' : 'xl:col-span-12'}>
              <DataViewCandlestickChart
                symbol={data.symbol}
                timeframe={data.timeframe}
                candles={data.candles}
                executedWhales={data.executedWhales}
                absorptions={data.absorptions}
                historicalNote={data.notes.historicalOrderFlow}
                showCvdPanel={modCfg.cvdPanel}
                fvgConfig={fvgConfig}
                onChangeFvgConfig={setFvgConfig}
                largeOrders={largeOrdersState.data}
                largeOrdersConfig={largeOrdersConfig}
              />
            </div>
          )}

          {showWhales && modCfg.whaleOrders && (
            <div className={modCfg.candlestickChart ? 'xl:col-span-4' : 'xl:col-span-12'}>
              <WhaleOrdersPanel
                executedWhales={data.executedWhales}
                restingWhales={data.restingWhales}
                recentTrades={data.recentTrades}
                whaleThresholdUsd={whaleThresholdUsd}
                onChangeThreshold={(next) => setWhaleThresholdUsd(next)}
              />
            </div>
          )}
        </div>

        {showHeatmap && modCfg.liquidityHeatmap && (
          <LiquidityHeatmapPanel
            heatmapFrames={data.heatmapFrames}
            heatmapStep={data.heatmapStep}
            sessionStartedAt={data.sessionStartedAt}
            orderBook={data.orderBook}
            liquidityDeltas={data.liquidityDeltas}
            historicalNote={data.notes.historicalHeatmap}
          />
        )}

        {showFootprint && modCfg.footprintChart && (
          <FootprintChartPanel
            footprintCandles={data.footprintCandles}
            historicalNote={data.notes.historicalFootprint}
          />
        )}
      </div>
    );
  };

  return (
    <div className="dm-coinglass-theme min-h-screen dv-obsidian-canvas bg-[#080A0F] text-[#EAECEF] overflow-x-hidden">
      <ScreenProtectionLayer
        sensitiveView={Boolean(user && sessionId)}
        userEmail={user?.email}
        sessionId={sessionId}
        authBusy={authBusy}
      />
      <Futures1hAlertCircles
        activeSymbol={symbol}
        onSelectToken={(pair) => {
          setSymbol(pair);
          handleSelectSection('overview');
        }}
      />
      {/* Independent Platform Top Bar (Zero Main Website Home Chrome) */}
      <header className="sticky top-0 z-30 dv-glass-header">
        <div className="mx-auto flex max-w-[1920px] flex-wrap items-center justify-between gap-3 px-3 sm:px-5 lg:px-6 py-2.5">
          {/* Left Identity */}
          <div className="flex items-center gap-3 min-w-0">
            {!isDedicatedHost && onBackToMainSite && (
              <button
                type="button"
                onClick={onBackToMainSite}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#232834] bg-[#161A22] px-3 py-1.5 text-xs font-semibold text-[#EAECEF] hover:border-[#343C4E] hover:text-white transition-all duration-150 cursor-pointer whitespace-nowrap shrink-0"
                title="Return to Trade With Rose main website"
              >
                <ArrowLeft className="h-3.5 w-3.5 text-[#9BA3B0]" />
                <span className="hidden sm:inline">Main Site</span>
              </button>
            )}

            <div className="flex items-center gap-2.5 min-w-0">
              <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#00F0FF]/45 bg-[#00F0FF]/10 text-[#00F0FF] shadow-[0_0_16px_rgba(0,240,255,0.18)]">
                <CandlestickChart className="h-4.5 w-4.5" />
              </span>
              <div className="min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="font-display text-base sm:text-lg font-extrabold tracking-tight text-white whitespace-nowrap">
                    TRADE WITH ROSE
                  </span>
                  <span className="font-mono-tabular text-[11px] font-extrabold uppercase tracking-wider text-[#00F0FF] whitespace-nowrap">
                    DATA INTELLIGENCE
                  </span>
                </div>
                <p className="hidden md:block text-[11.5px] font-medium text-slate-400 truncate">
                  5-Exchange USDT Perpetual Order Flow · Heatmaps · Liquidations · Derivatives
                </p>
              </div>
            </div>
          </div>

          {/* Right Workspace Controls */}
          <div className="flex flex-wrap items-center gap-2">
            {/* Symbol Picker */}
            <div ref={symbolPickerRef} className="relative">
              <button
                type="button"
                onClick={() => setSymbolPickerOpen((o) => !o)}
                className="inline-flex items-center gap-2 rounded-xl border border-[#00F0FF]/45 bg-[#0D1321]/90 px-3.5 py-1.5 font-mono-tabular text-xs sm:text-sm font-extrabold text-white shadow-[0_0_14px_rgba(0,240,255,0.14)] hover:border-[#00F0FF] hover:shadow-[0_0_20px_rgba(0,240,255,0.28)] transition-all duration-200 cursor-pointer whitespace-nowrap"
              >
                <span>{symbol}</span>
                <span className="text-[11px] font-bold text-[#00F0FF]">PERP</span>
                <ChevronDown className="h-3.5 w-3.5 text-slate-400" />
              </button>

              {symbolPickerOpen && (
                <div className="fixed sm:absolute inset-x-3 sm:inset-x-auto sm:right-0 top-16 sm:top-full z-50 mt-2 w-auto sm:w-80 dv-glass-card p-3 shadow-2xl">
                  <div className="flex items-center gap-2 border-b border-sky-400/15 pb-2">
                    <Search className="h-4 w-4 text-[#00F0FF]" />
                    <input
                      type="text"
                      autoFocus
                      value={symbolQuery}
                      onChange={(e) => setSymbolQuery(e.target.value)}
                      placeholder="Search Futures (BTC, ETH, SOL...)"
                      className="w-full bg-transparent text-xs font-medium text-white placeholder:text-slate-500 focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => setSymbolPickerOpen(false)}
                      className="text-slate-400 hover:text-white cursor-pointer"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                  <div className="mt-2 max-h-72 overflow-y-auto divide-y divide-slate-800/60">
                    {filteredSymbols.length === 0 ? (
                      <div className="py-6 text-center text-xs text-slate-400">
                        {symbols.length === 0 ? 'Loading Futures pairs...' : 'No matching contract.'}
                      </div>
                    ) : (
                      filteredSymbols.map((s) => (
                        <button
                          key={s.symbol}
                          type="button"
                          onClick={() => {
                            setSymbol(s.symbol);
                            setSymbolPickerOpen(false);
                            setSymbolQuery('');
                          }}
                          className={`flex w-full items-center justify-between px-2.5 py-2 text-left text-xs transition hover:bg-sky-500/10 cursor-pointer rounded-lg ${
                            s.symbol === symbol ? 'bg-[#00F0FF]/12 text-cyan-100' : 'text-slate-200'
                          }`}
                        >
                          <div>
                            <div className="font-mono-tabular font-extrabold text-sm">{s.symbol}</div>
                            <div className="text-[11px] text-slate-400 uppercase">
                              {s.exchanges.join(' · ')}
                            </div>
                          </div>
                          <div className="text-right font-mono-tabular font-bold">
                            <div>
                              ${s.lastPrice >= 100 ? s.lastPrice.toFixed(2) : s.lastPrice.toFixed(4)}
                            </div>
                            <div className={s.change24h >= 0 ? 'text-[#00E676]' : 'text-[#FF3B5C]'}>
                              {s.change24h >= 0 ? '+' : ''}
                              {s.change24h.toFixed(2)}%
                            </div>
                          </div>
                        </button>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Exchange Icon Dropdown */}
            <div ref={exchangeMenuRef} className="relative">
              <button
                type="button"
                aria-label="Exchange"
                aria-expanded={exchangeMenuOpen}
                onClick={() => {
                  setExchangeMenuOpen((o) => !o);
                  setTimeframeMenuOpen(false);
                  setLayoutMenuOpen(false);
                }}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-all duration-150 cursor-pointer whitespace-nowrap ${
                  exchangeMenuOpen
                    ? 'border-[#00F0FF]/70 bg-[#080A0F] text-white'
                    : 'border-[#232834] bg-[#161A22] text-[#EAECEF] hover:border-[#343C4E] hover:text-white'
                }`}
              >
                <Building2 className="h-3.5 w-3.5 text-[#00F0FF]" />
                <span>Exchange</span>
                <span className="rounded bg-[#080A0F] px-1.5 py-0.5 text-[11px] font-mono-tabular text-cyan-300 border border-[#232834]">
                  {EXCHANGES.find((e) => e.id === exchangeMode)?.label || 'All'}
                </span>
                <ChevronDown className="h-3.5 w-3.5 text-[#8B93A3]" />
              </button>

              {exchangeMenuOpen && (
                <div className="absolute right-0 top-full z-50 mt-2 w-48 rounded-xl border border-[#2B313F] bg-[#0B0E14] p-1.5 shadow-2xl">
                  <div className="px-2.5 py-1.5 text-[10px] font-bold uppercase tracking-wider text-[#8B93A3] border-b border-[#1E232D] mb-1">
                    Exchange
                  </div>
                  <div className="flex flex-col gap-0.5">
                    {EXCHANGES.map((ex) => {
                      const active = exchangeMode === ex.id;
                      return (
                        <button
                          key={ex.id}
                          type="button"
                          onClick={() => {
                            setExchangeMode(ex.id);
                            setExchangeMenuOpen(false);
                          }}
                          className={`flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-left text-xs font-semibold transition cursor-pointer ${
                            active
                              ? 'bg-[#00F0FF]/15 text-cyan-200 border border-[#00F0FF]/40'
                              : 'border border-transparent text-[#CBD5E1] hover:bg-[#161A22] hover:text-white'
                          }`}
                        >
                          <span>{ex.id === 'combined' ? 'All (5 Venues)' : ex.label}</span>
                          {active && <span className="h-1.5 w-1.5 rounded-full bg-[#00F0FF]" />}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            {/* Time Frame Icon Dropdown */}
            <div ref={timeframeMenuRef} className="relative">
              <button
                type="button"
                aria-label="Time frame"
                aria-expanded={timeframeMenuOpen}
                onClick={() => {
                  setTimeframeMenuOpen((o) => !o);
                  setExchangeMenuOpen(false);
                  setLayoutMenuOpen(false);
                }}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-all duration-150 cursor-pointer whitespace-nowrap ${
                  timeframeMenuOpen
                    ? 'border-[#00F0FF]/70 bg-[#080A0F] text-white'
                    : 'border-[#232834] bg-[#161A22] text-[#EAECEF] hover:border-[#343C4E] hover:text-white'
                }`}
              >
                <Clock className="h-3.5 w-3.5 text-[#00F0FF]" />
                <span>Time frame</span>
                <span className="rounded bg-[#080A0F] px-1.5 py-0.5 text-[11px] font-mono-tabular uppercase text-cyan-300 border border-[#232834]">
                  {timeframe}
                </span>
                <ChevronDown className="h-3.5 w-3.5 text-[#8B93A3]" />
              </button>

              {timeframeMenuOpen && (
                <div className="absolute right-0 top-full z-50 mt-2 w-44 rounded-xl border border-[#2B313F] bg-[#0B0E14] p-1.5 shadow-2xl font-mono-tabular">
                  <div className="px-2.5 py-1.5 text-[10px] font-sans font-bold uppercase tracking-wider text-[#8B93A3] border-b border-[#1E232D] mb-1">
                    Time frame
                  </div>
                  <div className="grid grid-cols-2 gap-1">
                    {TIMEFRAMES.map((tf) => {
                      const active = timeframe === tf;
                      return (
                        <button
                          key={tf}
                          type="button"
                          onClick={() => {
                            setTimeframe(tf);
                            setTimeframeMenuOpen(false);
                          }}
                          className={`rounded-lg px-2.5 py-1.5 text-center text-xs font-semibold transition cursor-pointer ${
                            active
                              ? 'bg-[#00F0FF]/15 text-cyan-200 border border-[#00F0FF]/40'
                              : 'border border-transparent text-[#CBD5E1] hover:bg-[#161A22] hover:text-white'
                          }`}
                        >
                          {tf}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            {/* Panels Toggle */}
            <div ref={layoutMenuRef} className="relative">
              <button
                type="button"
                onClick={() => setLayoutMenuOpen((o) => !o)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#232834] bg-[#161A22] px-3 py-1.5 text-xs font-semibold text-[#EAECEF] hover:border-[#343C4E] hover:text-white transition-all duration-150 cursor-pointer whitespace-nowrap"
              >
                <SlidersHorizontal className="h-3.5 w-3.5 text-[#9BA3B0]" />
                <span className="hidden sm:inline">Panels</span>
              </button>
              {layoutMenuOpen && (
                <div className="absolute right-0 top-full z-50 mt-2 w-64 dv-glass-card p-3.5 text-xs shadow-2xl space-y-2">
                  <div className="font-display font-bold uppercase tracking-wider text-slate-300 pb-1.5 border-b border-sky-400/15">
                    Workspace Modules
                  </div>
                  {[
                    {
                      label: 'Order Flow & CVD Strip',
                      val: showOrderFlowBar,
                      set: setShowOrderFlowBar,
                      enabled: modCfg.orderFlow || modCfg.cvdPanel || modCfg.marketActivity,
                    },
                    {
                      label: 'Liquidity Heatmap & Depth',
                      val: showHeatmap,
                      set: setShowHeatmap,
                      enabled: modCfg.liquidityHeatmap,
                    },
                    {
                      label: 'Whale Orders & Tape',
                      val: showWhales,
                      set: setShowWhales,
                      enabled: modCfg.whaleOrders,
                    },
                    {
                      label: 'Price Footprint Chart',
                      val: showFootprint,
                      set: setShowFootprint,
                      enabled: modCfg.footprintChart,
                    },
                  ]
                    .filter((item) => item.enabled)
                    .map((item) => (
                      <label
                        key={item.label}
                        className="flex items-center justify-between gap-2 cursor-pointer py-1"
                      >
                        <span className="text-slate-200 font-medium">{item.label}</span>
                        <input
                          type="checkbox"
                          checked={item.val}
                          onChange={(e) => item.set(e.target.checked)}
                          className="accent-[#00F0FF]"
                        />
                      </label>
                    ))}
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={refreshNow}
              aria-label="Reconnect live feed"
              className="inline-flex items-center rounded-xl border border-sky-400/20 bg-[#0D1321]/85 p-2 text-slate-300 hover:border-[#00F0FF]/50 hover:text-white transition-all duration-200 cursor-pointer"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin text-[#00F0FF]' : ''}`} />
            </button>

            {user ? (
              <button
                type="button"
                onClick={() => void signOutUser()}
                title={`Signed in as ${user.email} (Click to Sign Out)`}
                className="inline-flex items-center gap-1.5 rounded-full border border-sky-400/20 bg-[#0D1321]/85 p-1 pr-2.5 text-slate-300 hover:border-[#00F0FF]/50 hover:text-white transition-all duration-200 cursor-pointer"
              >
                {user.photoURL ? (
                  <img
                    src={user.photoURL}
                    alt={user.email || 'User profile'}
                    referrerPolicy="no-referrer"
                    className="h-7 w-7 rounded-full object-cover ring-1 ring-sky-400/50"
                  />
                ) : (
                  <span className="flex h-7 w-7 items-center justify-center rounded-full bg-gradient-to-br from-blue-600 to-cyan-500 font-bold text-white text-xs ring-1 ring-sky-400/50">
                    {(user.email?.[0] || 'U').toUpperCase()}
                  </span>
                )}
                <LogOut className="h-3.5 w-3.5 text-slate-400 ml-0.5" />
              </button>
            ) : (
              <button
                type="button"
                onClick={() => void signInWithGoogle()}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#00F0FF]/45 bg-[#00F0FF]/10 px-3 py-1.5 font-display text-xs font-bold text-[#00F0FF] hover:bg-[#00F0FF]/20 hover:shadow-[0_0_16px_rgba(0,240,255,0.22)] transition-all duration-200 cursor-pointer whitespace-nowrap"
              >
                <ShieldCheck className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Sign In</span>
              </button>
            )}
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-[1920px] px-3 sm:px-5 lg:px-6 py-4 space-y-4">
        {/* 18-Module Market Intelligence Navigation */}
        <DataViewTopNav activeSection={activeSection} onSelectSection={handleSelectSection} />

        {/* Section Subtitle & Provenance Classification */}
        <div className="flex flex-wrap items-center justify-between gap-2 px-1 text-xs sm:text-sm text-slate-400">
          <div className="flex flex-wrap items-center gap-2 min-w-0">
            <span className="font-display font-extrabold text-white">{activeMeta.label}</span>
            <span className="text-slate-600">·</span>
            <span className="text-slate-300/90">{activeMeta.description}</span>
          </div>
          <span
            className={`font-mono-tabular text-xs uppercase tracking-wider font-bold whitespace-nowrap ${
              activeMeta.status === 'estimated'
                ? 'text-amber-300'
                : activeMeta.status === 'derived'
                  ? 'text-[#00F0FF]'
                  : 'text-[#00E676]'
            }`}
          >
            {activeMeta.status === 'estimated'
              ? 'Read-Only · Calculated Estimate'
              : activeMeta.status === 'derived'
                ? 'Read-Only · Derived Calculation'
                : 'Read-Only · Real Exchange Data'}
          </span>
        </div>

        {error && !isCatalogIndependentTab && (
          <div className="dv-glass-card border-rose-500/40 bg-rose-950/35 px-4 py-3 text-sm text-rose-200 flex items-center justify-between gap-3">
            <span>{error}</span>
            <button
              type="button"
              onClick={refreshNow}
              className="rounded-lg border border-rose-400/50 px-3 py-1 text-xs font-bold hover:bg-rose-900/50 cursor-pointer"
            >
              Retry Feed
            </button>
          </div>
        )}

        {loading && !data && !isCatalogIndependentTab ? (
          <div className="flex min-h-[420px] items-center justify-center dv-glass-card">
            <TradeWithRoseLoader
              size="md"
              message={`Connecting ${symbol} USDT Perpetual WebSockets (${exchangeMode.toUpperCase()})...`}
            />
          </div>
        ) : (
          renderActiveSection()
        )}
      </main>
    </div>
  );
}
