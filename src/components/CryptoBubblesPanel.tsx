import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Activity,
  AlertTriangle,
  Building2,
  Clock,
  ExternalLink,
  Maximize2,
  Minimize2,
  Pause,
  Play,
  RefreshCw,
  Search,
  Settings,
  Sparkles,
  TrendingDown,
  TrendingUp,
  X,
} from 'lucide-react';
import { useOptionalSite } from '../context/SiteContext';
import { useFuturesBubblesFeed } from '../hooks/useFuturesBubblesFeed';
import {
  computeBatchTargetRadii,
  drawCoinLogoCircle,
  drawFastMoveAlertBubble,
  FUTURES_EXCHANGE_PRIORITY,
  getFastMoveAlertDirection,
  normalizeCanonicalTokenKey,
} from '../lib/bubbleAlerts';
import type {
  BubbleTimeframe,
  ExchangeId,
  FuturesBubbleItem,
  FuturesBubblesResponse,
  KlineInterval,
  MarketTickerItem,
  ProviderHealthStatus,
} from '../types/market';
import { TradeWithRoseLoader } from './TradeWithRoseLoader';

interface PhysicsBubble {
  id: string;
  item: FuturesBubbleItem;
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  targetR: number;
  displayPct: number | null;
  pct60m: number | null;
  alertDirection: 'bullish' | 'bearish' | null;
  seedPhase: number;
  isPinned?: boolean;
}

interface RepulsionWave {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  alpha: number;
}

export interface SharedBubblesFeedProps {
  response: FuturesBubblesResponse | null;
  items: FuturesBubbleItem[];
  fetching: boolean;
  fetchError: string | null;
  lastSyncIso: string | null;
  refresh: (silent?: boolean) => Promise<void>;
  timeframe: BubbleTimeframe;
  onTimeframeChange: (tf: BubbleTimeframe) => void;
  exchangeFilter: 'all' | ExchangeId;
  onExchangeFilterChange: (ex: 'all' | ExchangeId) => void;
}

interface CryptoBubblesPanelProps {
  futuresTickers: MarketTickerItem[];
  activePair: string;
  activeExchangeId: string;
  activeMarketType: string;
  maxBubbles?: number;
  loading?: boolean;
  disconnectedError?: string | null;
  sharedFeed?: SharedBubblesFeedProps;
  compactMobileView?: boolean;
  onSelectFuturesContract: (ticker: {
    exchangeId: ExchangeId;
    exchange: FuturesBubbleItem['exchange'];
    pair: string;
    displayPair: string;
    tradingViewSymbol: string;
    targetInterval?: KlineInterval;
  }) => void;
}

const TIMEFRAMES: Array<{ id: BubbleTimeframe; label: string }> = [
  { id: '1m', label: '1m' },
  { id: '5m', label: '5m' },
  { id: '15m', label: '15m' },
  { id: '1h', label: '1H' },
  { id: '4h', label: '4H' },
  { id: '24h', label: '24H' },
];

const EXCHANGES: Array<{ id: 'all' | ExchangeId; label: string }> = [
  { id: 'all', label: 'All Exchanges' },
  { id: 'binance', label: 'Binance' },
  { id: 'bybit', label: 'Bybit' },
  { id: 'okx', label: 'OKX' },
  { id: 'mexc', label: 'MEXC' },
];

function formatPrice(val: number | null | undefined): string {
  if (val === null || val === undefined || !Number.isFinite(val)) return 'Unavailable';
  if (val >= 1000) return `$${val.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  if (val >= 1) return `$${val.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 4 })}`;
  return `$${val.toLocaleString(undefined, { minimumFractionDigits: 4, maximumFractionDigits: 6 })}`;
}

function formatCompactUsd(val: number | null | undefined): string {
  if (val === null || val === undefined || !Number.isFinite(val) || val <= 0) return 'Unavailable';
  if (val >= 1e12) return `$${(val / 1e12).toFixed(2)}T`;
  if (val >= 1e9) return `$${(val / 1e9).toFixed(2)}B`;
  if (val >= 1e6) return `$${(val / 1e6).toFixed(2)}M`;
  return `$${(val / 1e3).toFixed(1)}K`;
}

function exchangeShortCode(ex: ExchangeId): string {
  if (ex === 'binance') return 'BIN';
  if (ex === 'bybit') return 'BYB';
  if (ex === 'okx') return 'OKX';
  return 'MEXC';
}

const BUBBLES_PREFS_KEY = 'twr_bubbles_prefs_v3';

interface PersistedBubblesPrefs {
  timeframe: BubbleTimeframe;
  exchangeFilter: 'all' | ExchangeId;
  directionFilter: 'all' | 'gainers' | 'losers';
  displayMode: 'normal';
  sizingMetric: 'fvv-value';
}

function loadBubblesPrefs(): PersistedBubblesPrefs {
  const defaults: PersistedBubblesPrefs = {
    timeframe: '1h',
    exchangeFilter: 'all',
    directionFilter: 'all',
    displayMode: 'normal',
    sizingMetric: 'fvv-value',
  };
  if (typeof window === 'undefined') return defaults;
  try {
    const raw = window.localStorage.getItem(BUBBLES_PREFS_KEY);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw) as Partial<PersistedBubblesPrefs>;
    return {
      timeframe: parsed.timeframe || defaults.timeframe,
      exchangeFilter: parsed.exchangeFilter || defaults.exchangeFilter,
      directionFilter: parsed.directionFilter || defaults.directionFilter,
      displayMode: 'normal',
      sizingMetric: 'fvv-value',
    };
  } catch {
    return defaults;
  }
}

export function CryptoBubblesPanel({
  futuresTickers,
  activePair,
  activeExchangeId,
  activeMarketType,
  maxBubbles = 220,
  loading: parentLoading = false,
  disconnectedError = null,
  sharedFeed,
  compactMobileView = false,
  onSelectFuturesContract,
}: CryptoBubblesPanelProps) {
  const siteCtx = useOptionalSite();
  const setIsChartFullscreen = siteCtx?.setIsChartFullscreen ?? (() => {});

  // Strictly enforce Futures USDT-PERP input tickers
  const strictlyFuturesTickers = useMemo(
    () =>
      futuresTickers.filter(
        (t) => t.marketType === 'futures' && t.contractType === 'USDT-PERP' && t.lastPrice > 0,
      ),
    [futuresTickers],
  );

  const initialBubblePrefs = useMemo(() => loadBubblesPrefs(), []);

  const [localTimeframe, setLocalTimeframe] = useState<BubbleTimeframe>(initialBubblePrefs.timeframe);
  const [localExchangeFilter, setLocalExchangeFilter] = useState<'all' | ExchangeId>(
    initialBubblePrefs.exchangeFilter,
  );

  const timeframe = sharedFeed ? sharedFeed.timeframe : localTimeframe;
  const setTimeframe = sharedFeed ? sharedFeed.onTimeframeChange : setLocalTimeframe;
  const exchangeFilter = sharedFeed ? sharedFeed.exchangeFilter : localExchangeFilter;
  const setExchangeFilter = sharedFeed ? sharedFeed.onExchangeFilterChange : setLocalExchangeFilter;

  const [directionFilter, setDirectionFilter] = useState<'all' | 'gainers' | 'losers'>(
    initialBubblePrefs.directionFilter,
  );
  const [displayMode, setDisplayMode] = useState<'normal'>(initialBubblePrefs.displayMode);
  const [sizingMetric, setSizingMetric] = useState<'fvv-value'>(initialBubblePrefs.sizingMetric);
  const [sortBy, setSortBy] = useState<'absChange' | 'gainersDesc' | 'losersAsc' | 'volume'>('absChange');
  const [searchQuery, setSearchQuery] = useState('');

  // Persist user's Crypto Bubbles preferences cleanly across reloads
  useEffect(() => {
    if (typeof window === 'undefined') return;
    try {
      window.localStorage.setItem(
        BUBBLES_PREFS_KEY,
        JSON.stringify({
          timeframe,
          exchangeFilter,
          directionFilter,
          displayMode,
          sizingMetric,
        }),
      );
    } catch {
      // ignore storage quota errors
    }
  }, [timeframe, exchangeFilter, directionFilter, displayMode, sizingMetric]);

  const [sizeScale, setSizeScale] = useState<number>(1.0);
  const hasUserAdjustedCapRef = useRef(false);
  const [bubbleCap, setBubbleCap] = useState<number>(() =>
    Math.min(Math.max(maxBubbles, 220), 260),
  );
  const [physicsPaused, setPhysicsPaused] = useState(false);
  const [activeBubbleMenu, setActiveBubbleMenu] = useState<'settings' | 'timeframe' | 'exchange' | null>(null);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const bubbleHeaderRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!activeBubbleMenu) return;
    const onDown = (e: MouseEvent) => {
      if (bubbleHeaderRef.current && !bubbleHeaderRef.current.contains(e.target as Node)) {
        setActiveBubbleMenu(null);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setActiveBubbleMenu(null);
    };
    document.addEventListener('mousedown', onDown);
    window.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      window.removeEventListener('keydown', onKey);
    };
  }, [activeBubbleMenu]);

  // Use shared synchronized feed when mounted in LiveMarketPage, or standalone feed otherwise
  const standaloneFeed = useFuturesBubblesFeed({
    futuresTickers: sharedFeed ? [] : strictlyFuturesTickers,
    exchangeFilter,
    timeframe,
    limit: Math.max(bubbleCap, 180),
    enabled: !sharedFeed,
  });

  const response = sharedFeed ? sharedFeed.response : standaloneFeed.response;
  const fetching = sharedFeed ? sharedFeed.fetching : standaloneFeed.fetching;
  const fetchError = sharedFeed ? sharedFeed.fetchError : standaloneFeed.fetchError;
  const lastSyncIso = sharedFeed ? sharedFeed.lastSyncIso : standaloneFeed.lastSyncIso;
  const fetchFuturesBubbles = sharedFeed ? sharedFeed.refresh : standaloneFeed.refreshBubbles;

  // Detailed inspected Futures contract modal/card
  const [selectedBubble, setSelectedBubble] = useState<FuturesBubbleItem | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);

  // Sync full-screen navbar/footer hide & Escape key cleanly
  useEffect(() => {
    setIsChartFullscreen(isFullscreen);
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
      setIsChartFullscreen(false);
    };
  }, [isFullscreen, setIsChartFullscreen]);

  // Track live WebSocket Futures patches in a Ref so Canvas 2D reads millisecond updates
  // WITHOUT re-creating nodes or interrupting physics movement!
  const liveFuturesMapRef = useRef<Map<string, MarketTickerItem>>(new Map());
  useEffect(() => {
    const nextMap = new Map<string, MarketTickerItem>();
    for (const t of strictlyFuturesTickers) {
      nextMap.set(t.id, t);
    }
    liveFuturesMapRef.current = nextMap;
  }, [strictlyFuturesTickers]);

  // Strict single-exchange-per-token deduplication (Futures USDT Perpetual ONLY)
  const candidateItems = useMemo(() => {
    const sourceItems = sharedFeed ? sharedFeed.items : standaloneFeed.items;
    const deduped = new Map<string, FuturesBubbleItem>();
    const q = searchQuery.trim().toLowerCase();

    for (const it of sourceItems) {
      if (it.marketType !== 'futures' || it.contractType !== 'USDT-PERP') continue;
      if (exchangeFilter !== 'all' && it.exchangeId !== exchangeFilter) continue;
      if (q) {
        const hay = `${it.baseSymbol} ${it.pair} ${it.exchange}`.toLowerCase();
        if (!hay.includes(q)) continue;
      }

      const canon = it.canonicalSymbol || normalizeCanonicalTokenKey(it.baseSymbol);
      const prev = deduped.get(canon);
      if (!prev) {
        deduped.set(canon, it);
      } else {
        const curPrio = FUTURES_EXCHANGE_PRIORITY[it.exchangeId] ?? 0;
        const prevPrio = FUTURES_EXCHANGE_PRIORITY[prev.exchangeId] ?? 0;
        if (curPrio > prevPrio || (curPrio === prevPrio && it.volume24hUsd > prev.volume24hUsd)) {
          deduped.set(canon, it);
        }
      }
    }

    return Array.from(deduped.values());
  }, [sharedFeed, standaloneFeed.items, searchQuery, exchangeFilter]);

  // Active 60-minute +/-15% fast-movement alert count inside Crypto Bubbles
  const activeAlertCount = useMemo(
    () => candidateItems.filter((it) => getFastMoveAlertDirection(it.changes['1h']) !== null).length,
    [candidateItems],
  );

  // Keep ALL matching Futures tokens visible (never hide or remove any token due to percentage)
  const visibleItems = useMemo(() => {
    let list = candidateItems.filter((it) => {
      const pct = it.changes[timeframe];
      if (pct === null || !Number.isFinite(pct)) return false;
      if (directionFilter === 'gainers') return pct > 0;
      if (directionFilter === 'losers') return pct < 0;
      return true;
    });

    list = [...list].sort((a, b) => {
      const pa = a.changes[timeframe] ?? 0;
      const pb = b.changes[timeframe] ?? 0;
      if (sortBy === 'gainersDesc') return pb - pa;
      if (sortBy === 'losersAsc') return pa - pb;
      if (sortBy === 'volume') return b.volume24hUsd - a.volume24hUsd;
      return Math.abs(pb) - Math.abs(pa);
    });

    return list.slice(0, bubbleCap);
  }, [candidateItems, timeframe, directionFilter, sortBy, bubbleCap]);

  // Keep latest visibleItems, timeframe, direction, scale, active state, and pause state inside Refs for 60fps loop
  const visibleItemsRef = useRef<FuturesBubbleItem[]>([]);
  visibleItemsRef.current = visibleItems;
  const timeframeRef = useRef<BubbleTimeframe>(timeframe);
  timeframeRef.current = timeframe;
  const directionFilterRef = useRef<'all' | 'gainers' | 'losers'>(directionFilter);
  directionFilterRef.current = directionFilter;
  const sizeScaleRef = useRef<number>(sizeScale);
  sizeScaleRef.current = sizeScale;
  const physicsPausedRef = useRef<boolean>(physicsPaused);
  physicsPausedRef.current = physicsPaused;
  const activeSelectionRef = useRef({ activePair, activeExchangeId, activeMarketType });
  activeSelectionRef.current = { activePair, activeExchangeId, activeMarketType };
  const selectedIdRef = useRef<string | null>(null);
  selectedIdRef.current = selectedBubble?.id ?? null;

  // Stage container & Canvas refs
  const stageRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const boxSizeRef = useRef<{ width: number; height: number }>({ width: 960, height: 1200 });
  const nodesRef = useRef<Map<string, PhysicsBubble>>(new Map());
  const pinnedPositionsRef = useRef<Map<string, { rx: number; ry: number }>>(new Map());
  const [pinnedCount, setPinnedCount] = useState(0);
  const hoveredIdRef = useRef<string | null>(null);
  const repulseWavesRef = useRef<RepulsionWave[]>([]);
  const pointerForceRef = useRef<{
    active: boolean;
    x: number;
    y: number;
    vx: number;
    vy: number;
  }>({ active: false, x: 0, y: 0, vx: 0, vy: 0 });
  const pointerRef = useRef<{
    isDown: boolean;
    dragId: string | null;
    button: number;
    startX: number;
    startY: number;
    lastX: number;
    lastY: number;
    movedPx: number;
  }>({
    isDown: false,
    dragId: null,
    button: 0,
    startX: 0,
    startY: 0,
    lastX: 0,
    lastY: 0,
    movedPx: 0,
  });

  // Measure responsive canvas container via ResizeObserver while preserving all available token names across viewports
  useEffect(() => {
    const el = stageRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const syncSize = () => {
      const rect = el.getBoundingClientRect();
      if (rect.width > 80 && rect.height > 80) {
        const w = Math.round(rect.width);
        const h = Math.round(rect.height);
        boxSizeRef.current = { width: w, height: h };
        if (!hasUserAdjustedCapRef.current) {
          const adaptiveCap = Math.min(Math.max(maxBubbles, 220), 260);
          setBubbleCap((prev) => (prev === adaptiveCap ? prev : adaptiveCap));
        }
      }
    };
    syncSize();
    const obs = new ResizeObserver(syncSize);
    obs.observe(el);
    return () => obs.disconnect();
  }, [isFullscreen, maxBubbles]);

  // Apply radial push-aside force when tapping empty space or triggering repulsion
  const triggerRepulsionAt = useCallback((localX: number, localY: number, impulseMultiplier = 1) => {
    const { width, height } = boxSizeRef.current;
    const maxR = Math.max(175, Math.min(width, height) * 0.44);
    repulseWavesRef.current.push({
      x: localX,
      y: localY,
      radius: 10,
      maxRadius: maxR,
      alpha: 0.72,
    });
    if (repulseWavesRef.current.length > 6) {
      repulseWavesRef.current.shift();
    }

    const influenceR = maxR * 1.18;
    const baseImpulse = 5.4 * impulseMultiplier;
    for (const b of nodesRef.current.values()) {
      if (b.isPinned) continue;
      const dx = b.x - localX;
      const dy = b.y - localY;
      const dist = Math.hypot(dx, dy);
      if (dist >= influenceR + b.r) continue;
      const effDist = Math.max(12, dist);
      const nx = dist < 4 ? Math.cos(b.seedPhase) : dx / effDist;
      const ny = dist < 4 ? Math.sin(b.seedPhase) : dy / effDist;
      const falloff = Math.pow(Math.max(0, 1 - dist / (influenceR + b.r)), 1.2);
      const massDamp = Math.max(0.55, Math.min(1.2, 34 / Math.max(18, b.r)));
      const force = baseImpulse * falloff * massDamp;
      // Add slight tangential deflection so dead-center bubbles part smoothly left/right
      b.vx += (nx - ny * 0.14) * force;
      b.vy += (ny + nx * 0.14) * force;
    }
  }, []);

  // Reconcile physics nodes smoothly keeping EVERY token visible with dynamic sizing
  const syncPhysicsNodes = useCallback(() => {
    const { width, height } = boxSizeRef.current;
    const items = visibleItemsRef.current;
    const tf = timeframeRef.current;
    const scale = sizeScaleRef.current;

    const prepared: Array<{ item: FuturesBubbleItem; pct: number }> = [];
    for (let i = 0; i < items.length; i++) {
      const it = items[i];
      const ws = liveFuturesMapRef.current.get(it.id);
      const effectivePrice = ws?.lastPrice ?? it.lastPrice;
      let pct = it.changes[tf];
      if (ws) {
        if (tf === '24h') pct = Number(ws.change24h.toFixed(2));
        else if (it.refOpens[tf] && it.refOpens[tf]! > 0) {
          pct = Number((((effectivePrice - it.refOpens[tf]!) / it.refOpens[tf]!) * 100).toFixed(2));
        }
      }
      if (pct === null || !Number.isFinite(pct)) continue;

      const pct60m =
        ws && it.refOpens['1h'] && it.refOpens['1h']! > 0
          ? Number((((effectivePrice - it.refOpens['1h']!) / it.refOpens['1h']!) * 100).toFixed(2))
          : it.changes['1h'];
      const alertDir = getFastMoveAlertDirection(pct60m);

      const mergedItem: FuturesBubbleItem = ws
        ? {
            ...it,
            lastPrice: effectivePrice,
            volume24hUsd: ws.volume24hUsd || it.volume24hUsd,
            markPrice: ws.markPrice ?? it.markPrice,
            indexPrice: ws.indexPrice ?? it.indexPrice,
            fundingRate: ws.fundingRate ?? it.fundingRate,
            openInterestUsd: ws.openInterestUsd ?? it.openInterestUsd,
            changes: { ...it.changes, [tf]: pct, '1h': pct60m },
            alertStatus: alertDir,
          }
        : it;
      prepared.push({ item: mergedItem, pct });
    }

    const targetRadii = computeBatchTargetRadii(
      prepared.map((p) => p.pct),
      tf,
      width,
      height,
      scale,
      directionFilterRef.current,
    );

    const nextIds = new Set<string>();
    const map = nodesRef.current;

    for (let i = 0; i < prepared.length; i++) {
      const { item: mergedItem, pct } = prepared[i];
      nextIds.add(mergedItem.id);
      const targetR = targetRadii[i] ?? 15;
      const pct60m = mergedItem.changes['1h'];
      const alertDirection = getFastMoveAlertDirection(pct60m);

      const pin = pinnedPositionsRef.current.get(mergedItem.id);
      const existing = map.get(mergedItem.id);
      if (existing) {
        existing.item = mergedItem;
        existing.targetR = targetR;
        existing.displayPct = pct;
        existing.pct60m = pct60m;
        existing.alertDirection = alertDirection;
        existing.isPinned = Boolean(pin);
        if (pin) {
          existing.x = Math.max(targetR + 4, Math.min(width - targetR - 4, pin.rx * width));
          existing.y = Math.max(targetR + 4, Math.min(height - targetR - 4, pin.ry * height));
          existing.vx = 0;
          existing.vy = 0;
        }
      } else {
        let symHash = 0;
        for (let c = 0; c < mergedItem.id.length; c++) {
          symHash = (symHash * 33 + mergedItem.id.charCodeAt(c)) >>> 0;
        }
        const angle = ((symHash % 3600) / 3600) * Math.PI * 2 + i * 0.37;
        const radialNorm = Math.sqrt((((symHash >>> 8) % 997) + 18) / 1015);
        const rx = radialNorm * Math.max(100, width * 0.48);
        const ry = radialNorm * Math.max(80, height * 0.47);
        const x = pin
          ? Math.max(targetR + 4, Math.min(width - targetR - 4, pin.rx * width))
          : Math.max(targetR + 4, Math.min(width - targetR - 4, width / 2 + Math.cos(angle) * rx));
        const y = pin
          ? Math.max(targetR + 4, Math.min(height - targetR - 4, pin.ry * height))
          : Math.max(targetR + 4, Math.min(height - targetR - 4, height / 2 + Math.sin(angle) * ry));
        map.set(mergedItem.id, {
          id: mergedItem.id,
          item: mergedItem,
          x,
          y,
          vx: pin ? 0 : (Math.cos(angle * 3) || 0.22) * 0.28,
          vy: pin ? 0 : (Math.sin(angle * 5) || -0.22) * 0.28,
          r: Math.max(11, targetR * 0.72),
          targetR,
          displayPct: pct,
          pct60m,
          alertDirection,
          seedPhase: (i * 1.37) % (Math.PI * 2),
          isPinned: Boolean(pin),
        });
      }
    }

    for (const existingKey of map.keys()) {
      if (!nextIds.has(existingKey)) {
        map.delete(existingKey);
      }
    }
  }, []);

  useEffect(() => {
    syncPhysicsNodes();
  }, [syncPhysicsNodes, visibleItems, timeframe, directionFilter, sizeScale, strictlyFuturesTickers]);

  // Clear right-click pinned bubble positions cleanly
  const resetPinnedBubbles = () => {
    pinnedPositionsRef.current.clear();
    setPinnedCount(0);
    for (const node of nodesRef.current.values()) {
      if (node.isPinned) {
        node.isPinned = false;
        node.vx = (Math.random() - 0.5) * 0.9;
        node.vy = (Math.random() - 0.5) * 0.9;
      }
    }
  };

  // Scatter / reset velocities gently on demand
  const scatterBubbles = () => {
    const { width, height } = boxSizeRef.current;
    triggerRepulsionAt(width * 0.5, height * 0.5, 1.15);
    for (const node of nodesRef.current.values()) {
      if (node.isPinned) continue;
      node.vx += (Math.random() - 0.5) * 2.8;
      node.vy += (Math.random() - 0.5) * 2.8;
      node.x = Math.max(node.r + 8, Math.min(width - node.r - 8, node.x));
      node.y = Math.max(node.r + 8, Math.min(height - node.r - 8, node.y));
    }
  };

  // High-performance 60fps Canvas Physics & Spatial Hash Collision Loop
  useEffect(() => {
    let rafId = 0;
    const reducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    let frameTick = 0;

    const stepAndDraw = () => {
      if (typeof document !== 'undefined' && document.hidden) {
        rafId = window.requestAnimationFrame(stepAndDraw);
        return;
      }
      frameTick += 1;
      const canvas = canvasRef.current;
      const { width, height } = boxSizeRef.current;

      // Refresh live WS values every 2 frames (~33ms) so 3-tier radii continuously transition in real time
      if (frameTick % 2 === 0) {
        const tf = timeframeRef.current;
        const scale = sizeScaleRef.current;
        const liveMap = liveFuturesMapRef.current;
        const activeNodes: PhysicsBubble[] = [];
        const livePcts: number[] = [];

        for (const node of nodesRef.current.values()) {
          const ws = liveMap.get(node.id);
          let pct = node.displayPct ?? 0;
          let pct60m = node.pct60m ?? node.item.changes['1h'];
          let nextPrice = node.item.lastPrice;
          if (ws) {
            nextPrice = ws.lastPrice;
            if (tf === '24h') pct = Number(ws.change24h.toFixed(2));
            else if (node.item.refOpens[tf] && node.item.refOpens[tf]! > 0) {
              pct = Number((((nextPrice - node.item.refOpens[tf]!) / node.item.refOpens[tf]!) * 100).toFixed(2));
            }
            if (node.item.refOpens['1h'] && node.item.refOpens['1h']! > 0) {
              pct60m = Number(
                (((nextPrice - node.item.refOpens['1h']!) / node.item.refOpens['1h']!) * 100).toFixed(2),
              );
            }
          }
          const alertDir = getFastMoveAlertDirection(pct60m);
          if (
            pct !== node.displayPct ||
            pct60m !== node.pct60m ||
            alertDir !== node.alertDirection ||
            (ws && nextPrice !== node.item.lastPrice)
          ) {
            node.displayPct = pct;
            node.pct60m = pct60m;
            node.alertDirection = alertDir;
            node.item = {
              ...node.item,
              lastPrice: nextPrice,
              volume24hUsd: ws?.volume24hUsd || node.item.volume24hUsd,
              markPrice: ws?.markPrice ?? node.item.markPrice,
              fundingRate: ws?.fundingRate ?? node.item.fundingRate,
              openInterestUsd: ws?.openInterestUsd ?? node.item.openInterestUsd,
              changes: { ...node.item.changes, [tf]: pct, '1h': pct60m },
              alertStatus: alertDir,
            };
          }
          activeNodes.push(node);
          livePcts.push(pct);
        }

        const nextRadii = computeBatchTargetRadii(
          livePcts,
          tf,
          width,
          height,
          scale,
          directionFilterRef.current,
        );
        for (let i = 0; i < activeNodes.length; i++) {
          activeNodes[i].targetR = nextRadii[i];
        }
      }

      const nodes = Array.from(nodesRef.current.values());
      const nCount = nodes.length;
      const paused = physicsPausedRef.current;
      const nowSec = frameTick * 0.016;

      // Advance & prune visual repulsion waves
      for (let i = repulseWavesRef.current.length - 1; i >= 0; i--) {
        const wv = repulseWavesRef.current[i];
        wv.radius += (wv.maxRadius - wv.radius) * 0.16 + 3.8;
        wv.alpha *= 0.91;
        if (wv.alpha < 0.03 || wv.radius >= wv.maxRadius) {
          repulseWavesRef.current.splice(i, 1);
        }
      }

      // 1. Physics Integration & Broad-Phase Spatial Hash Collisions
      if (nCount > 0) {
        let maxRadius = 28;
        const pForce = pointerForceRef.current;
        const forceRadius = Math.max(140, Math.min(width, height) * 0.29);

        for (let i = 0; i < nCount; i++) {
          const b = nodes[i];
          // Smooth responsive radius growth/shrink across percentage groups
          b.r += (b.targetR - b.r) * 0.14;
          if (b.r > maxRadius) maxRadius = b.r;

          if (b.isPinned) {
            const pin = pinnedPositionsRef.current.get(b.id);
            if (pin && pointerRef.current.dragId !== b.id) {
              b.x = Math.max(b.r + 4, Math.min(width - b.r - 4, pin.rx * width));
              b.y = Math.max(b.r + 4, Math.min(height - b.r - 4, pin.ry * height));
            }
            b.vx = 0;
            b.vy = 0;
            continue;
          }

          if (!paused && pointerRef.current.dragId !== b.id) {
            const ampScale = reducedMotion ? 0.15 : 1;
            const swingT = nowSec * 1.15 + b.seedPhase;
            // Mixed harmonic float + gentle stage circulation across all 3 size groups
            b.vx += (Math.sin(swingT * 1.45) * 0.022 + Math.cos(swingT * 2.2) * 0.011) * ampScale;
            b.vy += (Math.cos(swingT * 1.35) * 0.022 - Math.sin(swingT * 1.9) * 0.011) * ampScale;

            const halfW = Math.max(120, width * 0.5);
            const halfH = Math.max(120, height * 0.5);
            const dcx = b.x - halfW;
            const dcy = b.y - halfH;
            const normDx = dcx / halfW;
            const normDy = dcy / halfH;
            const normDist = Math.hypot(normDx, normDy) || 1;
            const xPull = width < 640 ? 0.0045 : 0.012;
            const yPull = width < 640 ? 0.0028 : 0.012;
            b.vx += (-normDy / normDist) * 0.0055 * ampScale - normDx * xPull;
            b.vy += (normDx / normDist) * 0.0055 * ampScale - normDy * yPull;

            // Continuous push-and-displacement field while user drags across visualization
            if (pForce.active) {
              const dx = b.x - pForce.x;
              const dy = b.y - pForce.y;
              const dist = Math.hypot(dx, dy);
              const reach = forceRadius + b.r;
              if (dist < reach) {
                const effDist = Math.max(10, dist);
                const nx = dist < 3 ? Math.cos(b.seedPhase) : dx / effDist;
                const ny = dist < 3 ? Math.sin(b.seedPhase) : dy / effDist;
                const falloff = Math.pow(1 - dist / reach, 1.35);
                const pushMag = 1.45 * falloff;
                b.vx += nx * pushMag + pForce.vx * 0.04 * falloff;
                b.vy += ny * pushMag + pForce.vy * 0.04 * falloff;
              }
            }

            const maxSpeed = 5.4;
            let spd = Math.hypot(b.vx, b.vy);
            if (!reducedMotion && spd < 0.34 && spd > 0.0005) {
              const boost = 1.04;
              b.vx *= boost;
              b.vy *= boost;
              spd *= boost;
            }
            if (spd > maxSpeed) {
              b.vx = (b.vx / spd) * maxSpeed;
              b.vy = (b.vy / spd) * maxSpeed;
            }
            b.vx *= 0.980;
            b.vy *= 0.980;

            b.x += b.vx;
            b.y += b.vy;
          }
        }

        // Spatial hash grid collision resolution (prevents unnecessary overlap across tiny & large bubbles)
        const cellSize = Math.max(38, Math.ceil(maxRadius * 2 + 10));
        const grid = new Map<number, number[]>();
        const cols = Math.max(1, Math.ceil(width / cellSize));

        for (let i = 0; i < nCount; i++) {
          const b = nodes[i];
          const gx = Math.max(0, Math.min(cols - 1, Math.floor(b.x / cellSize)));
          const gy = Math.max(0, Math.floor(b.y / cellSize));
          const key = gy * cols + gx;
          let bucket = grid.get(key);
          if (!bucket) {
            bucket = [];
            grid.set(key, bucket);
          }
          bucket.push(i);
        }

        const minGap =
          timeframeRef.current === '1h' ||
          directionFilterRef.current === 'gainers' ||
          directionFilterRef.current === 'losers'
            ? 1.5
            : 2.5;
        const resolvePair = (i: number, j: number, applyImpulse: boolean) => {
          const a = nodes[i];
          const b = nodes[j];
          const aFixed = Boolean(a.isPinned || pointerRef.current.dragId === a.id);
          const bFixed = Boolean(b.isPinned || pointerRef.current.dragId === b.id);
          if (aFixed && bFixed) return;

          let dx = b.x - a.x;
          let dy = b.y - a.y;
          const minDist = a.r + b.r + minGap;
          const distSq = dx * dx + dy * dy;
          if (distSq >= minDist * minDist) return;

          let dist = Math.sqrt(distSq);
          if (dist < 0.001) {
            dx = 0.7;
            dy = 0.7;
            dist = 1;
          }
          const nx = dx / dist;
          const ny = dy / dist;
          const overlap = minDist - dist;

          // Bounded effective mass ensures tiny (<5%) and giant (>50%) bubbles interact smoothly together
          const ma = Math.pow(Math.max(12, a.r), 1.35);
          const mb = Math.pow(Math.max(12, b.r), 1.35);
          const totalM = ma + mb || 1;
          const wa = aFixed ? 0 : bFixed ? 1 : mb / totalM;
          const wb = bFixed ? 0 : aFixed ? 1 : ma / totalM;

          if (!aFixed) {
            a.x -= nx * overlap * wa * 0.56;
            a.y -= ny * overlap * wa * 0.56;
          }
          if (!bFixed) {
            b.x += nx * overlap * wb * 0.56;
            b.y += ny * overlap * wb * 0.56;
          }

          if (applyImpulse && !paused) {
            const rvx = b.vx - a.vx;
            const rvy = b.vy - a.vy;
            const velAlongNormal = rvx * nx + rvy * ny;
            if (velAlongNormal < 0) {
              const restitution = 0.62;
              const invMassSum = (aFixed ? 0 : 1 / ma) + (bFixed ? 0 : 1 / mb);
              const impulse = invMassSum > 0 ? (-(1 + restitution) * velAlongNormal) / invMassSum : 0;
              if (!aFixed) {
                a.vx -= (impulse / ma) * nx * 0.45;
                a.vy -= (impulse / ma) * ny * 0.45;
              }
              if (!bFixed) {
                b.vx += (impulse / mb) * nx * 0.45;
                b.vy += (impulse / mb) * ny * 0.45;
              }
            }
          }
        };

        for (let pass = 0; pass < 2; pass++) {
          for (let i = 0; i < nCount; i++) {
            const b = nodes[i];
            const gx = Math.max(0, Math.min(cols - 1, Math.floor(b.x / cellSize)));
            const gy = Math.max(0, Math.floor(b.y / cellSize));
            for (let oy = -1; oy <= 1; oy++) {
              for (let ox = -1; ox <= 1; ox++) {
                const nxCell = gx + ox;
                const nyCell = gy + oy;
                if (nxCell < 0 || nyCell < 0 || nxCell >= cols) continue;
                const bucket = grid.get(nyCell * cols + nxCell);
                if (!bucket) continue;
                for (let k = 0; k < bucket.length; k++) {
                  const j = bucket[k];
                  if (j > i) resolvePair(i, j, pass === 0);
                }
              }
            }
          }
        }

        // Elastic bounce off viewport walls (non-pinned nodes only)
        for (let i = 0; i < nCount; i++) {
          const b = nodes[i];
          if (b.isPinned) continue;
          const pad = b.r + 3;
          if (b.x < pad) {
            b.x = pad;
            if (b.vx < 0) b.vx *= -0.72;
          } else if (b.x > width - pad) {
            b.x = width - pad;
            if (b.vx > 0) b.vx *= -0.72;
          }
          if (b.y < pad) {
            b.y = pad;
            if (b.vy < 0) b.vy *= -0.72;
          } else if (b.y > height - pad) {
            b.y = height - pad;
            if (b.vy > 0) b.vy *= -0.72;
          }
        }
      }

      // 2. Render Clean Reference Crypto Bubbles Aesthetic to High-DPI Canvas
      if (canvas) {
        const lowCores =
          typeof navigator !== 'undefined' &&
          typeof navigator.hardwareConcurrency === 'number' &&
          navigator.hardwareConcurrency <= 4;
        const dprCap = nCount > 140 || lowCores ? 1.5 : 2;
        const dpr = Math.min(window.devicePixelRatio || 1, dprCap);
        const targetW = Math.floor(width * dpr);
        const targetH = Math.floor(height * dpr);
        if (canvas.width !== targetW || canvas.height !== targetH) {
          canvas.width = targetW;
          canvas.height = targetH;
        }
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
          // Deep obsidian-charcoal background matching reference Crypto Bubbles canvas
          ctx.fillStyle = '#111215';
          ctx.fillRect(0, 0, width, height);

          const activeChartCoin = activeSelectionRef.current.activePair.replace(
            /(-USDT-SWAP|-USDT|USDT)$/i,
            '',
          );
          const selId = selectedIdRef.current;
          const hovId = hoveredIdRef.current;
          let hoveredNode: PhysicsBubble | null = null;
          const nowMs = typeof performance !== 'undefined' ? performance.now() : Date.now();
          const alertNodesToOverlay: PhysicsBubble[] = [];

          for (let i = 0; i < nCount; i++) {
            const b = nodes[i];
            const pct = b.displayPct ?? 0;
            const absPct = Math.abs(pct);
            if (b.r <= 1) continue;

            const isHovered = b.id === hovId;
            if (isHovered) hoveredNode = b;

            // Render active +15% / -15% 60m alert bubbles in top pass so their blazing rapid strobe stands out clearly
            if (b.alertDirection) {
              alertNodesToOverlay.push(b);
              continue;
            }

            const isNeutral = absPct <= 0.02;
            const isUp = pct > 0.02;
            const intensity = Math.min(1, Math.max(0, (absPct - 2.0) / 5.5));
            const isSelected = b.id === selId;
            const isChartActive =
              activeSelectionRef.current.activeMarketType === 'futures' &&
              b.item.baseSymbol === activeChartCoin &&
              b.item.exchangeId === activeSelectionRef.current.activeExchangeId;

            const haloR = b.r * (1.08 + intensity * 0.16);
            const haloGrad = ctx.createRadialGradient(b.x, b.y, b.r * 0.88, b.x, b.y, haloR);
            if (isNeutral) {
              haloGrad.addColorStop(0, 'rgba(148, 163, 184, 0.08)');
              haloGrad.addColorStop(1, 'rgba(148, 163, 184, 0)');
            } else if (isUp) {
              const haloAlpha = 0.08 + intensity * 0.44;
              haloGrad.addColorStop(0, `rgba(26, 232, 54, ${haloAlpha.toFixed(3)})`);
              haloGrad.addColorStop(1, 'rgba(16, 185, 42, 0)');
            } else {
              const haloAlpha = 0.06 + intensity * 0.36;
              haloGrad.addColorStop(0, `rgba(235, 52, 52, ${haloAlpha.toFixed(3)})`);
              haloGrad.addColorStop(1, 'rgba(180, 24, 24, 0)');
            }
            ctx.beginPath();
            ctx.arc(b.x, b.y, haloR, 0, Math.PI * 2);
            ctx.fillStyle = haloGrad;
            ctx.fill();

            const sphereGrad = ctx.createRadialGradient(b.x, b.y, b.r * 0.14, b.x, b.y, b.r);
            if (isNeutral) {
              sphereGrad.addColorStop(0, '#131417');
              sphereGrad.addColorStop(0.55, '#17191E');
              sphereGrad.addColorStop(0.86, 'rgba(72, 82, 98, 0.65)');
              sphereGrad.addColorStop(1, 'rgba(155, 165, 180, 0.72)');
            } else if (isUp) {
              sphereGrad.addColorStop(0, intensity > 0.4 ? '#081B0A' : '#0E140F');
              sphereGrad.addColorStop(0.46, intensity > 0.4 ? '#09240C' : '#101A12');
              sphereGrad.addColorStop(0.76, `rgba(14, 138, 34, ${(0.28 + intensity * 0.48).toFixed(3)})`);
              sphereGrad.addColorStop(0.93, `rgba(22, 212, 46, ${(0.48 + intensity * 0.44).toFixed(3)})`);
              sphereGrad.addColorStop(1, `rgba(46, 255, 76, ${(0.64 + intensity * 0.36).toFixed(3)})`);
            } else {
              sphereGrad.addColorStop(0, intensity > 0.4 ? '#1B090A' : '#131011');
              sphereGrad.addColorStop(0.46, intensity > 0.4 ? '#220A0B' : '#181112');
              sphereGrad.addColorStop(0.76, `rgba(142, 34, 36, ${(0.22 + intensity * 0.5).toFixed(3)})`);
              sphereGrad.addColorStop(0.93, `rgba(208, 48, 48, ${(0.38 + intensity * 0.5).toFixed(3)})`);
              sphereGrad.addColorStop(1, `rgba(242, 82, 82, ${(0.46 + intensity * 0.48).toFixed(3)})`);
            }

            ctx.beginPath();
            ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
            ctx.fillStyle = sphereGrad;
            ctx.fill();

            ctx.lineWidth = isSelected || isHovered ? 2.4 : isChartActive ? 2.0 : 1.15 + intensity * 1.1;
            if (isSelected) {
              ctx.strokeStyle = '#38BDF8';
            } else if (isHovered) {
              ctx.strokeStyle = '#FFFFFF';
            } else if (isChartActive) {
              ctx.strokeStyle = '#22D3EE';
            } else if (isNeutral) {
              ctx.strokeStyle = 'rgba(165, 175, 190, 0.48)';
            } else if (isUp) {
              ctx.strokeStyle = `rgba(42, 245, 72, ${(0.56 + intensity * 0.42).toFixed(3)})`;
            } else {
              ctx.strokeStyle = `rgba(232, 92, 92, ${(0.46 + intensity * 0.48).toFixed(3)})`;
            }
            ctx.stroke();

            const labelThreshold = width < 640 ? 16.5 : 24;
            if (b.r >= labelThreshold) {
              const iconR = Math.max(5.2, Math.min(18, b.r * 0.215));
              drawCoinLogoCircle(ctx, b.x, b.y - b.r * 0.42, iconR, b.item.baseSymbol);

              ctx.save();
              ctx.textAlign = 'center';
              ctx.textBaseline = 'middle';

              const symText = b.item.baseSymbol.length > 8 ? `${b.item.baseSymbol.slice(0, 7)}..` : b.item.baseSymbol;
              let symSize = Math.max(8, Math.min(24, Math.round(b.r * 0.30)));
              ctx.font = `700 ${symSize}px "Plus Jakarta Sans", Inter, system-ui, sans-serif`;
              const maxLabelWidth = b.r * 1.56;
              const measuredSym = ctx.measureText(symText).width;
              if (measuredSym > maxLabelWidth && measuredSym > 0) {
                symSize = Math.max(7, Math.floor(symSize * (maxLabelWidth / measuredSym)));
                ctx.font = `700 ${symSize}px "Plus Jakarta Sans", Inter, system-ui, sans-serif`;
              }
              ctx.fillStyle = '#FFFFFF';
              ctx.fillText(symText, b.x, b.y + b.r * 0.04);

              const pctStr = `${pct > 0 ? '+' : ''}${pct.toFixed(1)}%`;
              const pctSize = Math.max(7, Math.min(16, Math.round(b.r * 0.22)));
              ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
              ctx.font = `600 ${pctSize}px "Plus Jakarta Sans", Inter, system-ui, sans-serif`;
              ctx.fillText(pctStr, b.x, b.y + b.r * 0.41);
              ctx.restore();
            } else if (b.r >= 6.5) {
              const iconR = b.r * 0.56;
              drawCoinLogoCircle(ctx, b.x, b.y, iconR, b.item.baseSymbol);
            } else {
              ctx.beginPath();
              ctx.arc(b.x, b.y, Math.max(0.8, b.r * 0.34), 0, Math.PI * 2);
              ctx.fillStyle = isNeutral
                ? 'rgba(203, 213, 225, 0.72)'
                : isUp
                  ? 'rgba(110, 255, 130, 0.85)'
                  : 'rgba(255, 130, 130, 0.85)';
              ctx.fill();
            }
          }

          // Top pass for active >+15% / <-15% (60-minute) rapid-blinking alert bubbles
          for (let i = 0; i < alertNodesToOverlay.length; i++) {
            const b = alertNodesToOverlay[i];
            if (!b.alertDirection) continue;
            const alertPct =
              timeframeRef.current === '1h'
                ? b.pct60m ?? b.displayPct ?? 0
                : b.pct60m ?? b.displayPct ?? 0;
            const isSelected = b.id === selId;
            const isHovered = b.id === hovId;
            const isChartActive =
              activeSelectionRef.current.activeMarketType === 'futures' &&
              b.item.baseSymbol === activeChartCoin &&
              b.item.exchangeId === activeSelectionRef.current.activeExchangeId;

            drawFastMoveAlertBubble(ctx, {
              x: b.x,
              y: b.y,
              r: Math.max(b.r, 18),
              baseSymbol: b.item.baseSymbol,
              pct: alertPct,
              direction: b.alertDirection,
              nowMs,
              isSelected,
              isHovered,
              isChartActive,
              reducedMotion,
              chartBackdropMode: false,
            });
          }

          // Subtle floating tooltip badge when hovering any bubble
          if (hoveredNode) {
            const hPct = hoveredNode.displayPct ?? 0;
            const hSign = hPct > 0 ? '+' : '';
            const h60m = hoveredNode.pct60m;
            const alertTag = hoveredNode.alertDirection
              ? `  ·  60M ALERT ${h60m !== null && h60m !== undefined ? `${h60m > 0 ? '+' : ''}${h60m.toFixed(1)}%` : ''}`
              : '';
            const pinTag = hoveredNode.isPinned ? '  ·  Pinned' : '';
            const label = `${hoveredNode.item.baseSymbol}  ${hSign}${hPct.toFixed(2)}%  ·  ${exchangeShortCode(hoveredNode.item.exchangeId)}${alertTag}${pinTag}  ·  Right-drag Move`;
            ctx.save();
            ctx.font = '600 11px "Plus Jakarta Sans", Inter, system-ui, sans-serif';
            const padX = 10;
            const boxW = Math.ceil(ctx.measureText(label).width + padX * 2);
            const boxH = 26;
            const tx = Math.max(8, Math.min(width - boxW - 8, hoveredNode.x - boxW / 2));
            const ty =
              hoveredNode.y - hoveredNode.r - boxH - 8 > 8
                ? hoveredNode.y - hoveredNode.r - boxH - 8
                : Math.min(height - boxH - 8, hoveredNode.y + hoveredNode.r + 8);
            ctx.fillStyle = 'rgba(15, 17, 21, 0.94)';
            ctx.strokeStyle = hoveredNode.alertDirection
              ? hoveredNode.alertDirection === 'bullish'
                ? 'rgba(250, 204, 21, 0.85)'
                : 'rgba(255, 46, 147, 0.85)'
              : hPct > 0.02
                ? 'rgba(42, 245, 72, 0.65)'
                : hPct < -0.02
                  ? 'rgba(242, 82, 82, 0.65)'
                  : 'rgba(148, 163, 184, 0.5)';
            ctx.lineWidth = 1.2;
            ctx.beginPath();
            ctx.roundRect(tx, ty, boxW, boxH, 7);
            ctx.fill();
            ctx.stroke();
            ctx.fillStyle = '#FFFFFF';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(label, tx + boxW / 2, ty + boxH / 2 + 0.5);
            ctx.restore();
          }
        }
      }

      rafId = window.requestAnimationFrame(stepAndDraw);
    };

    rafId = window.requestAnimationFrame(stepAndDraw);
    return () => window.cancelAnimationFrame(rafId);
  }, []);

  // Pointer hit-testing helpers (minimum 11px target radius makes tiny ~0.00% beads clickable/hoverable)
  const findNodeAt = (clientX: number, clientY: number): PhysicsBubble | null => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    const x = clientX - rect.left;
    const y = clientY - rect.top;
    const arr = Array.from(nodesRef.current.values());
    let best: PhysicsBubble | null = null;
    let bestDist = Infinity;
    for (let i = arr.length - 1; i >= 0; i--) {
      const b = arr[i];
      const d = Math.hypot(x - b.x, y - b.y);
      const hitR = Math.max(11, b.r + 3);
      if (d <= hitR && d < bestDist) {
        best = b;
        bestDist = d;
      }
    }
    return best;
  };

  const openBubbleDetails = async (bubble: PhysicsBubble) => {
    const snapshot = bubble.item;
    setSelectedBubble(snapshot);
    // Hydrate all 6 timeframe changes (1m..24h) on demand if any intraday TF is null
    const needsHydration = (['1m', '5m', '15m', '1h', '4h'] as BubbleTimeframe[]).some(
      (tf) => snapshot.changes[tf] === null,
    );
    if (!needsHydration) return;
    setDetailLoading(true);
    try {
      const qs = new URLSearchParams({
        exchange: snapshot.exchangeId,
        pair: snapshot.pair,
      });
      const resp = await fetch(`/api/market/futures/contract-changes?${qs.toString()}`);
      if (resp.ok) {
        const json = (await resp.json()) as {
          lastPrice?: number | null;
          changes?: Record<BubbleTimeframe, number | null>;
          refOpens?: Partial<Record<BubbleTimeframe, number>>;
        };
        setSelectedBubble((prev) => {
          if (!prev || prev.id !== snapshot.id) return prev;
          return {
            ...prev,
            lastPrice: json.lastPrice ?? prev.lastPrice,
            changes: json.changes ? { ...prev.changes, ...json.changes } : prev.changes,
            refOpens: json.refOpens ? { ...prev.refOpens, ...json.refOpens } : prev.refOpens,
          };
        });
      }
    } catch {
      // keep existing partial fields transparently
    } finally {
      setDetailLoading(false);
    }
  };

  const pendingSingleClickTimerRef = useRef<number | null>(null);
  const lastTapRef = useRef<{ id: string; timeMs: number } | null>(null);
  const lastDoubleOpenAtRef = useRef<number>(0);
  const lastRightDragAtRef = useRef<number>(0);

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    const hit = findNodeAt(e.clientX, e.clientY);
    if (e.button === 2) {
      e.preventDefault();
    }
    pointerRef.current = {
      isDown: true,
      dragId: hit ? hit.id : null,
      button: e.button,
      startX: e.clientX,
      startY: e.clientY,
      lastX: e.clientX,
      lastY: e.clientY,
      movedPx: 0,
    };
    if (hit) {
      e.currentTarget.setPointerCapture?.(e.pointerId);
      pointerForceRef.current.active = false;
      if (e.button === 2) {
        hit.vx = 0;
        hit.vy = 0;
        if (canvas) canvas.style.cursor = 'grabbing';
      }
    } else if (canvas && e.button !== 2) {
      const rect = canvas.getBoundingClientRect();
      const lx = e.clientX - rect.left;
      const ly = e.clientY - rect.top;
      pointerForceRef.current = { active: true, x: lx, y: ly, vx: 0, vy: 0 };
      triggerRepulsionAt(lx, ly, 1.0);
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const dx = e.clientX - pointerRef.current.lastX;
    const dy = e.clientY - pointerRef.current.lastY;
    const lx = e.clientX - rect.left;
    const ly = e.clientY - rect.top;

    if (pointerRef.current.isDown) {
      pointerRef.current.movedPx += Math.hypot(dx, dy);
      pointerRef.current.lastX = e.clientX;
      pointerRef.current.lastY = e.clientY;

      if (pointerRef.current.dragId) {
        const node = nodesRef.current.get(pointerRef.current.dragId);
        if (node) {
          const cx = Math.max(node.r + 4, Math.min(rect.width - node.r - 4, lx));
          const cy = Math.max(node.r + 4, Math.min(rect.height - node.r - 4, ly));
          node.x = cx;
          node.y = cy;
          if (pointerRef.current.button === 2) {
            node.vx = 0;
            node.vy = 0;
            node.isPinned = true;
            if (rect.width > 0 && rect.height > 0) {
              pinnedPositionsRef.current.set(node.id, {
                rx: cx / rect.width,
                ry: cy / rect.height,
              });
              if (pinnedPositionsRef.current.size !== pinnedCount) {
                setPinnedCount(pinnedPositionsRef.current.size);
              }
            }
            canvas.style.cursor = 'grabbing';
          } else {
            node.vx = dx * 0.45;
            node.vy = dy * 0.45;
          }
        }
        return;
      }

      if (pointerRef.current.button !== 2) {
        // Active drag repulsion field while touching/dragging in empty space or past bubbles
        pointerForceRef.current = { active: true, x: lx, y: ly, vx: dx, vy: dy };
      }
      return;
    }

    const hit = findNodeAt(e.clientX, e.clientY);
    hoveredIdRef.current = hit ? hit.id : null;
    canvas.style.cursor = hit ? 'pointer' : 'grab';
  };

  useEffect(() => {
    return () => {
      if (pendingSingleClickTimerRef.current !== null) {
        window.clearTimeout(pendingSingleClickTimerRef.current);
      }
    };
  }, []);

  const openBubbleChart1H = useCallback(
    (contract: FuturesBubbleItem) => {
      const now = Date.now();
      if (now - lastDoubleOpenAtRef.current < 320) return;
      lastDoubleOpenAtRef.current = now;
      if (pendingSingleClickTimerRef.current !== null) {
        window.clearTimeout(pendingSingleClickTimerRef.current);
        pendingSingleClickTimerRef.current = null;
      }
      lastTapRef.current = null;
      setSelectedBubble(null);
      setIsFullscreen(false);
      onSelectFuturesContract({
        exchangeId: contract.exchangeId,
        exchange: contract.exchange,
        pair: contract.pair,
        displayPair: contract.displayPair,
        tradingViewSymbol: contract.tradingViewSymbol,
        targetInterval: '1h',
      });
    },
    [onSelectFuturesContract],
  );

  const handlePointerUp = () => {
    const dragId = pointerRef.current.dragId;
    const moved = pointerRef.current.movedPx;
    const wasButton = pointerRef.current.button;
    pointerRef.current.isDown = false;
    pointerRef.current.dragId = null;
    pointerForceRef.current.active = false;

    if (wasButton === 2) {
      if (dragId) {
        lastRightDragAtRef.current = Date.now();
        setPinnedCount(pinnedPositionsRef.current.size);
      }
      return;
    }

    if (dragId && moved < 8) {
      const node = nodesRef.current.get(dragId);
      if (node) {
        const now = Date.now();
        const prevTap = lastTapRef.current;
        if (prevTap && prevTap.id === dragId && now - prevTap.timeMs < 340) {
          openBubbleChart1H(node.item);
          return;
        }
        lastTapRef.current = { id: dragId, timeMs: now };
        if (pendingSingleClickTimerRef.current !== null) {
          window.clearTimeout(pendingSingleClickTimerRef.current);
        }
        pendingSingleClickTimerRef.current = window.setTimeout(() => {
          pendingSingleClickTimerRef.current = null;
          void openBubbleDetails(node);
        }, 230);
      }
    }
  };

  const handleCanvasDoubleClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (e.button !== 0 || Date.now() - lastRightDragAtRef.current < 400) return;
    const hit = findNodeAt(e.clientX, e.clientY);
    if (hit) {
      openBubbleChart1H(hit.item);
    }
  };

  // Summary counters from visible Futures contracts
  const summaryStats = useMemo(() => {
    let gainers = 0;
    let losers = 0;
    for (const it of visibleItems) {
      const p = it.changes[timeframe] ?? 0;
      if (p > 0.04) gainers += 1;
      else if (p < -0.04) losers += 1;
    }
    return { gainers, losers, neutral: visibleItems.length - gainers - losers };
  }, [visibleItems, timeframe]);

  // Keep selectedBubble synced with live WS price updates while detail card is open
  const liveSelectedBubble = useMemo(() => {
    if (!selectedBubble) return null;
    const ws = strictlyFuturesTickers.find((t) => t.id === selectedBubble.id);
    if (!ws) return selectedBubble;
    const nextChanges = { ...selectedBubble.changes };
    (['1m', '5m', '15m', '1h', '4h', '24h'] as BubbleTimeframe[]).forEach((tf) => {
      if (tf === '24h') {
        nextChanges['24h'] = Number(ws.change24h.toFixed(2));
      } else {
        const ref = selectedBubble.refOpens[tf];
        if (ref && ref > 0) {
          nextChanges[tf] = Number((((ws.lastPrice - ref) / ref) * 100).toFixed(2));
        }
      }
    });
    return {
      ...selectedBubble,
      lastPrice: ws.lastPrice,
      volume24hUsd: ws.volume24hUsd || selectedBubble.volume24hUsd,
      markPrice: ws.markPrice ?? selectedBubble.markPrice,
      indexPrice: ws.indexPrice ?? selectedBubble.indexPrice,
      fundingRate: ws.fundingRate ?? selectedBubble.fundingRate,
      openInterestUsd: ws.openInterestUsd ?? selectedBubble.openInterestUsd,
      changes: nextChanges,
    };
  }, [selectedBubble, strictlyFuturesTickers]);

  const providersSummary: ProviderHealthStatus[] = response?.providers || [];
  const activeProvidersCount = providersSummary.filter((p) => p.status !== 'unavailable' && p.count > 0).length;
  const effectiveError = fetchError || disconnectedError;

  const panelContent = (
    <section
      id={isFullscreen ? 'futures-bubbles-fullscreen-portal' : 'futures-bubbles-section'}
      aria-label="Trade with Rose Bubble Live Futures Visualizer"
      role={isFullscreen ? 'dialog' : undefined}
      aria-modal={isFullscreen ? true : undefined}
      className={
        isFullscreen
          ? 'fixed inset-0 z-50 flex h-screen w-screen flex-col bg-[#0b1220] overflow-hidden'
          : compactMobileView
            ? 'flex flex-col w-full h-[460px] sm:h-[600px] rounded-2xl border border-[#1E232D] bg-[#0E1117] overflow-visible shadow-xl'
            : 'flex flex-col w-full h-[460px] sm:h-[1300px] lg:h-[1340px] rounded-2xl border border-cyan-500/20 bg-[#0A1328]/95 overflow-visible shadow-xl shadow-blue-950/30'
      }
    >
      {/* Ultra-Clean Top Bar: ONLY 4 Icons (Setting, Time frame, Exchange, Full screen) */}
      <div
        ref={bubbleHeaderRef}
        className={`relative z-30 shrink-0 border-b border-[#1E232D] bg-[#0B0E14] px-2.5 sm:px-3 py-2 flex items-center justify-between gap-1.5 sm:gap-2 ${
          isFullscreen ? '' : 'rounded-t-2xl'
        }`}
      >
        <div className="flex items-center gap-1.5 min-w-0">
          <Sparkles className="h-4 w-4 text-cyan-300 shrink-0" />
          <h2 className="twr-bubble-heading font-display text-sm sm:text-base font-extrabold tracking-tight truncate">
            Crypto Bubble
          </h2>
          {activeAlertCount > 0 && (
            <span className="shrink-0 rounded bg-amber-500/20 px-1.5 py-0.5 text-[10px] font-mono-tabular font-bold text-amber-300">
              {activeAlertCount} ±15%
            </span>
          )}
        </div>

        {/* 4 Compact Icon Buttons: Setting · Time frame · Exchange · Full screen */}
        <div className="flex items-center gap-1.5 shrink-0">
          {/* 1. Setting Icon */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setActiveBubbleMenu((m) => (m === 'settings' ? null : 'settings'))}
              title="Settings"
              aria-label="Bubble Settings"
              className={`inline-flex h-8 w-8 items-center justify-center rounded-lg border transition cursor-pointer ${
                activeBubbleMenu === 'settings'
                  ? 'border-cyan-400 bg-cyan-500/15 text-cyan-200'
                  : 'border-[#232834] bg-[#161A22] text-slate-200 hover:border-cyan-400/60 hover:text-white'
              }`}
            >
              <Settings className="h-4 w-4" />
            </button>

            {activeBubbleMenu === 'settings' && (
              <div className="fixed inset-x-3 bottom-3 sm:inset-x-auto sm:bottom-auto sm:absolute sm:right-0 sm:top-10 z-50 sm:w-72 max-h-[70vh] overflow-y-auto rounded-xl border border-[#2B313F] bg-[#0B0E14]/98 p-3.5 shadow-2xl space-y-3 text-xs backdrop-blur-md">
                <div className="flex items-center justify-between border-b border-[#1E232D] pb-2">
                  <span className="font-bold text-white">Setting</span>
                  <button
                    type="button"
                    onClick={() => setActiveBubbleMenu(null)}
                    className="text-slate-400 hover:text-white cursor-pointer"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>

                {/* Search Futures Tokens */}
                <div className="relative">
                  <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                  <input
                    type="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search Futures..."
                    aria-label="Search Futures tokens"
                    className="w-full rounded-lg border border-[#232834] bg-[#161A22] pl-8 pr-2.5 py-1.5 text-xs text-white placeholder-slate-500 focus:border-cyan-400 focus:outline-none"
                  />
                </div>

                {/* Direction filter: All / Gainers / Losers */}
                <div className="grid grid-cols-3 gap-1 rounded-lg border border-[#232834] bg-[#161A22] p-0.5">
                  {(
                    [
                      ['all', 'All'],
                      ['gainers', 'Gainers'],
                      ['losers', 'Losers'],
                    ] as const
                  ).map(([id, label]) => (
                    <button
                      key={id}
                      type="button"
                      onClick={() => {
                        setDirectionFilter(id);
                        if (id === 'gainers') setSortBy('gainersDesc');
                        else if (id === 'losers') setSortBy('losersAsc');
                      }}
                      className={`rounded-md px-2 py-1 font-semibold cursor-pointer transition ${
                        directionFilter === id
                          ? id === 'gainers'
                            ? 'bg-emerald-600/30 text-emerald-200'
                            : id === 'losers'
                              ? 'bg-rose-600/30 text-rose-200'
                              : 'bg-[#080A0F] text-white'
                          : 'text-slate-400 hover:text-white'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>

                {/* Sort selector */}
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
                  aria-label="Sort Futures bubbles"
                  className="w-full rounded-lg border border-[#232834] bg-[#161A22] px-2.5 py-1.5 text-xs text-slate-200 focus:border-cyan-400 focus:outline-none"
                >
                  <option value="absChange">Sort: |% Change|</option>
                  <option value="gainersDesc">Sort: % Gain High→Low</option>
                  <option value="losersAsc">Sort: % Loss Low→High</option>
                  <option value="volume">Sort: 24h Volume</option>
                </select>

                {/* Mode & Sizing */}
                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    onClick={() => setDisplayMode('normal')}
                    className={`rounded-lg border px-2 py-1.5 font-semibold cursor-pointer ${
                      displayMode === 'normal'
                        ? 'border-cyan-400/70 bg-cyan-500/15 text-cyan-200'
                        : 'border-[#232834] bg-[#161A22] text-slate-300'
                    }`}
                  >
                    Normal
                  </button>
                  <button
                    type="button"
                    onClick={() => setSizingMetric('fvv-value')}
                    className={`rounded-lg border px-2 py-1.5 font-semibold cursor-pointer ${
                      sizingMetric === 'fvv-value'
                        ? 'border-emerald-400/70 bg-emerald-500/15 text-emerald-200'
                        : 'border-[#232834] bg-[#161A22] text-slate-300'
                    }`}
                  >
                    FVV / Value
                  </button>
                </div>

                {/* Bubble Size Scale */}
                <div>
                  <div className="flex justify-between text-slate-300 mb-1">
                    <span>Bubble Size</span>
                    <span className="font-mono-tabular text-cyan-300">{sizeScale.toFixed(2)}x</span>
                  </div>
                  <input
                    type="range"
                    min={0.65}
                    max={1.45}
                    step={0.05}
                    value={sizeScale}
                    onChange={(e) => setSizeScale(Number(e.target.value))}
                    className="w-full accent-cyan-400"
                  />
                </div>

                {/* Token Count Cap */}
                <div>
                  <div className="flex justify-between text-slate-300 mb-1">
                    <span>Tokens</span>
                    <span className="font-mono-tabular text-cyan-300">{bubbleCap}</span>
                  </div>
                  <input
                    type="range"
                    min={40}
                    max={280}
                    step={20}
                    value={bubbleCap}
                    onChange={(e) => {
                      hasUserAdjustedCapRef.current = true;
                      setBubbleCap(Number(e.target.value));
                    }}
                    className="w-full accent-cyan-400"
                  />
                </div>

                {/* Actions */}
                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    onClick={() => setPhysicsPaused((p) => !p)}
                    className="inline-flex items-center justify-center gap-1 rounded-lg border border-[#232834] bg-[#161A22] px-2 py-1.5 text-white hover:border-cyan-400 cursor-pointer"
                  >
                    {physicsPaused ? <Play className="h-3.5 w-3.5" /> : <Pause className="h-3.5 w-3.5" />}
                    <span>{physicsPaused ? 'Resume' : 'Pause'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => void fetchFuturesBubbles(false)}
                    className="inline-flex items-center justify-center gap-1 rounded-lg border border-[#232834] bg-[#161A22] px-2 py-1.5 text-cyan-300 hover:border-cyan-400 cursor-pointer"
                  >
                    <RefreshCw className={`h-3.5 w-3.5 ${fetching ? 'animate-spin' : ''}`} />
                    <span>Refresh</span>
                  </button>
                  <button
                    type="button"
                    onClick={scatterBubbles}
                    className="rounded-lg border border-[#232834] bg-[#161A22] px-2 py-1.5 text-slate-200 hover:border-cyan-400 cursor-pointer"
                  >
                    Scatter
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setTimeframe('1h');
                      setExchangeFilter('all');
                      setDirectionFilter('all');
                      setDisplayMode('normal');
                      setSizingMetric('fvv-value');
                      setSizeScale(1.0);
                      hasUserAdjustedCapRef.current = false;
                      setBubbleCap(Math.min(Math.max(maxBubbles, 220), 260));
                      resetPinnedBubbles();
                    }}
                    className="rounded-lg border border-[#232834] bg-[#161A22] px-2 py-1.5 text-amber-300 hover:border-amber-400 cursor-pointer"
                  >
                    Reset All
                  </button>
                </div>

                {pinnedCount > 0 && (
                  <button
                    type="button"
                    onClick={resetPinnedBubbles}
                    className="w-full rounded-lg border border-cyan-500/40 bg-cyan-500/10 px-2.5 py-1.5 font-semibold text-cyan-200 hover:bg-cyan-500/20 cursor-pointer"
                  >
                    Release Pinned Bubbles ({pinnedCount})
                  </button>
                )}
              </div>
            )}
          </div>

          {/* 2. Time frame Icon */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setActiveBubbleMenu((m) => (m === 'timeframe' ? null : 'timeframe'))}
              title={`Time frame: ${timeframe.toUpperCase()}`}
              aria-label="Select Bubble Time frame"
              className={`inline-flex h-8 items-center gap-1 rounded-lg border px-2 text-xs font-mono-tabular font-bold transition cursor-pointer ${
                activeBubbleMenu === 'timeframe'
                  ? 'border-cyan-400 bg-cyan-500/15 text-cyan-200'
                  : 'border-[#232834] bg-[#161A22] text-slate-200 hover:border-cyan-400/60 hover:text-white'
              }`}
            >
              <Clock className="h-3.5 w-3.5 text-cyan-300" />
              <span>{timeframe.toUpperCase()}</span>
            </button>

            {activeBubbleMenu === 'timeframe' && (
              <div className="absolute right-0 top-10 z-50 w-36 rounded-xl border border-[#2B313F] bg-[#0B0E14]/98 p-1.5 shadow-2xl space-y-0.5 text-xs backdrop-blur-md">
                <div className="px-2 py-1 text-[10px] font-bold uppercase tracking-wider text-slate-400 border-b border-[#1E232D] mb-1">
                  Time frame
                </div>
                {TIMEFRAMES.map((tf) => (
                  <button
                    key={tf.id}
                    type="button"
                    onClick={() => {
                      setTimeframe(tf.id);
                      setActiveBubbleMenu(null);
                    }}
                    className={`flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 font-mono-tabular font-semibold transition cursor-pointer ${
                      timeframe === tf.id
                        ? 'bg-[#161A22] text-cyan-300'
                        : 'text-slate-300 hover:bg-[#161A22]/70 hover:text-white'
                    }`}
                  >
                    <span>{tf.label}</span>
                    {timeframe === tf.id && <span className="h-1.5 w-1.5 rounded-full bg-cyan-400" />}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* 3. Exchange Icon */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setActiveBubbleMenu((m) => (m === 'exchange' ? null : 'exchange'))}
              title={`Exchange: ${exchangeFilter === 'all' ? 'All' : exchangeFilter.toUpperCase()}`}
              aria-label="Select Bubble Exchange"
              className={`inline-flex h-8 items-center gap-1 rounded-lg border px-2 text-xs font-bold transition cursor-pointer ${
                activeBubbleMenu === 'exchange'
                  ? 'border-cyan-400 bg-cyan-500/15 text-cyan-200'
                  : 'border-[#232834] bg-[#161A22] text-slate-200 hover:border-cyan-400/60 hover:text-white'
              }`}
            >
              <Building2 className="h-3.5 w-3.5 text-amber-300" />
              <span className="max-w-[56px] truncate">
                {exchangeFilter === 'all' ? 'All' : exchangeFilter.toUpperCase()}
              </span>
            </button>

            {activeBubbleMenu === 'exchange' && (
              <div className="absolute right-0 top-10 z-50 w-40 rounded-xl border border-[#2B313F] bg-[#0B0E14]/98 p-1.5 shadow-2xl space-y-0.5 text-xs backdrop-blur-md">
                <div className="px-2 py-1 text-[10px] font-bold uppercase tracking-wider text-slate-400 border-b border-[#1E232D] mb-1">
                  Exchange
                </div>
                {EXCHANGES.map((ex) => (
                  <button
                    key={ex.id}
                    type="button"
                    onClick={() => {
                      setExchangeFilter(ex.id);
                      setActiveBubbleMenu(null);
                    }}
                    className={`flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 font-semibold transition cursor-pointer ${
                      exchangeFilter === ex.id
                        ? 'bg-[#161A22] text-cyan-300'
                        : 'text-slate-300 hover:bg-[#161A22]/70 hover:text-white'
                    }`}
                  >
                    <span>{ex.label}</span>
                    {exchangeFilter === ex.id && <span className="h-1.5 w-1.5 rounded-full bg-cyan-400" />}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* 4. Full screen Icon */}
          <button
            type="button"
            onClick={() => {
              setActiveBubbleMenu(null);
              setIsFullscreen((f) => !f);
            }}
            title={isFullscreen ? 'Exit Full Screen (Esc)' : 'Full Screen'}
            aria-label={isFullscreen ? 'Exit Full Screen' : 'Full Screen'}
            className={`inline-flex h-8 w-8 items-center justify-center rounded-lg border transition cursor-pointer ${
              isFullscreen
                ? 'border-rose-400/60 bg-rose-500/15 text-rose-200 hover:bg-rose-500/25'
                : 'border-[#232834] bg-[#161A22] text-slate-200 hover:border-cyan-400/60 hover:text-white'
            }`}
          >
            {isFullscreen ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {/* Main Physics Bubble Visualization Arena (outer dimensions matched to RSI Heatmap window) */}
      <div
        ref={stageRef}
        className="relative w-full flex-1 min-h-0 overflow-hidden"
      >
        {(fetching || parentLoading) && visibleItems.length === 0 ? (
          <div className="flex h-full items-center justify-center p-6">
            <TradeWithRoseLoader
              size="sm"
              message={`Loading live ${timeframe.toUpperCase()} USDT Perpetual Futures contracts...`}
            />
          </div>
        ) : effectiveError && visibleItems.length === 0 ? (
          <div className="flex h-full flex-col items-center justify-center gap-2 p-6 text-center">
            <AlertTriangle className="h-6 w-6 text-amber-400" />
            <div className="text-base font-semibold text-amber-200">
              Futures Exchange Stream Unavailable
            </div>
            <p className="max-w-md text-sm text-slate-400">{effectiveError}</p>
          </div>
        ) : visibleItems.length === 0 ? (
          <div className="flex h-full flex-col items-center justify-center gap-2.5 p-6 text-center text-sm text-slate-300">
            <span className="font-semibold text-white">
              No active Futures contracts match your current search or filter on {timeframe.toUpperCase()}.
            </span>
            {(searchQuery || directionFilter !== 'all' || exchangeFilter !== 'all') && (
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setDirectionFilter('all');
                  setExchangeFilter('all');
                }}
                className="rounded-lg border border-cyan-500/40 px-3.5 py-1.5 text-sm text-cyan-300 hover:bg-cyan-500/10 cursor-pointer"
              >
                Reset Futures Filters
              </button>
            )}
          </div>
        ) : (
          <canvas
            ref={canvasRef}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onDoubleClick={handleCanvasDoubleClick}
            onContextMenu={(e) => e.preventDefault()}
            onPointerCancel={() => {
              pointerRef.current.isDown = false;
              pointerRef.current.dragId = null;
              pointerForceRef.current.active = false;
            }}
            onPointerLeave={() => {
              hoveredIdRef.current = null;
              if (!pointerRef.current.isDown) {
                pointerForceRef.current.active = false;
              }
            }}
            className="block h-full w-full touch-none select-none"
          />
        )}

      </div>

      {/* Selected Bubble Details BELOW the Bubble Chart (so Crypto Bubbles remain 100% visible above!) */}
      {liveSelectedBubble && (
        <div
          aria-label="Selected Futures Contract Details"
          className="shrink-0 border-t border-cyan-500/35 bg-[#080C14] px-3 py-2.5 space-y-2 text-xs"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2 min-w-0">
              <span className="font-bold text-sm text-white">{liveSelectedBubble.displayPair}</span>
              <span className="rounded bg-amber-500/15 px-1.5 py-0.5 text-[10px] font-bold uppercase text-amber-300">
                {liveSelectedBubble.exchange} PERP
              </span>
              <span className="font-mono-tabular font-extrabold text-sm text-white">
                {formatPrice(liveSelectedBubble.lastPrice)}
              </span>
              <span
                className={`font-mono-tabular font-bold ${
                  (liveSelectedBubble.changes[timeframe] ?? 0) >= 0
                    ? 'text-emerald-400'
                    : 'text-rose-400'
                }`}
              >
                {liveSelectedBubble.changes[timeframe] !== null
                  ? `${liveSelectedBubble.changes[timeframe]! >= 0 ? '+' : ''}${liveSelectedBubble.changes[timeframe]!.toFixed(2)}% (${timeframe.toUpperCase()})`
                  : ''}
              </span>
              {detailLoading && <span className="text-[11px] text-cyan-300">Syncing...</span>}
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => {
                  if (isFullscreen) setIsFullscreen(false);
                  onSelectFuturesContract({
                    exchangeId: liveSelectedBubble.exchangeId,
                    exchange: liveSelectedBubble.exchange,
                    pair: liveSelectedBubble.pair,
                    displayPair: liveSelectedBubble.displayPair,
                    tradingViewSymbol: liveSelectedBubble.tradingViewSymbol,
                    targetInterval: '1h',
                  });
                }}
                className="inline-flex items-center gap-1 rounded-lg bg-gradient-to-r from-blue-600 to-cyan-500 px-2.5 py-1 text-[11px] font-bold text-white hover:brightness-110 cursor-pointer"
              >
                <ExternalLink className="h-3 w-3" />
                <span>Open 1H Chart</span>
              </button>
              <button
                type="button"
                onClick={() => setSelectedBubble(null)}
                aria-label="Close Futures detail panel"
                className="rounded-lg border border-[#232834] bg-[#161A22] p-1 text-slate-300 hover:text-white cursor-pointer"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 font-mono-tabular text-[11px]">
            {TIMEFRAMES.map((tf) => {
              const val = liveSelectedBubble.changes[tf.id];
              const pos = (val ?? 0) >= 0;
              return (
                <span
                  key={tf.id}
                  className={`rounded border px-1.5 py-0.5 ${
                    timeframe === tf.id
                      ? 'border-cyan-400/50 bg-cyan-500/10'
                      : 'border-[#1E232D] bg-[#0E1117]'
                  }`}
                >
                  <span className="text-slate-400 mr-1">{tf.label}</span>
                  <span className={val === null ? 'text-slate-500' : pos ? 'text-emerald-400 font-bold' : 'text-rose-400 font-bold'}>
                    {val === null ? '—' : `${val >= 0 ? '+' : ''}${val.toFixed(1)}%`}
                  </span>
                </span>
              );
            })}
            <span className="rounded border border-[#1E232D] bg-[#0E1117] px-1.5 py-0.5 text-slate-300">
              Vol <strong className="text-white">{formatCompactUsd(liveSelectedBubble.volume24hUsd)}</strong>
            </span>
            <span className="rounded border border-[#1E232D] bg-[#0E1117] px-1.5 py-0.5 text-slate-300">
              OI <strong className="text-cyan-300">{formatCompactUsd(liveSelectedBubble.openInterestUsd)}</strong>
            </span>
            {liveSelectedBubble.fundingRate !== null && (
              <span className="rounded border border-[#1E232D] bg-[#0E1117] px-1.5 py-0.5 text-slate-300">
                Fund <strong className="text-amber-300">{(liveSelectedBubble.fundingRate * 100).toFixed(4)}%</strong>
              </span>
            )}
          </div>
        </div>
      )}

      {/* Live Details & Direct Exchange Status Footer BELOW the Bubble Chart */}
      <div
        className={`shrink-0 border-t border-[#1E232D] bg-[#0B0E14] px-3 py-1.5 text-[11px] flex flex-wrap items-center justify-between gap-2 text-slate-400 ${
          isFullscreen ? '' : 'rounded-b-2xl'
        }`}
      >
        <div className="flex flex-wrap items-center gap-2 font-mono-tabular">
          <span className="inline-flex items-center gap-1 text-emerald-400 font-semibold">
            <TrendingUp className="h-3 w-3" />
            {summaryStats.gainers} Up
          </span>
          <span className="inline-flex items-center gap-1 text-rose-400 font-semibold">
            <TrendingDown className="h-3 w-3" />
            {summaryStats.losers} Down
          </span>
          <span className="text-slate-600">·</span>
          <span className="inline-flex items-center gap-1 text-slate-300">
            <Activity className="h-3 w-3 text-cyan-400" />
            {visibleItems.length} Live ({activeProvidersCount}/{providersSummary.length || 3})
          </span>
          {!compactMobileView &&
            providersSummary.map((p) => (
              <span
                key={p.id}
                className={`hidden sm:inline ${
                  p.status === 'live'
                    ? 'text-emerald-300'
                    : p.status === 'cached'
                      ? 'text-amber-300'
                      : 'text-rose-300'
                }`}
              >
                {p.name.replace(' USDT Perpetual', '')}: {p.status === 'unavailable' ? 'Off' : p.count}
              </span>
            ))}
        </div>

        <span className="font-mono-tabular text-slate-500">
          {lastSyncIso ? `Live ${new Date(lastSyncIso).toLocaleTimeString()}` : 'Syncing...'}
        </span>
      </div>
    </section>
  );

  if (isFullscreen && typeof document !== 'undefined') {
    return createPortal(panelContent, document.body);
  }
  return panelContent;
}
