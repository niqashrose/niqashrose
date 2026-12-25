import { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Activity,
  BookOpen,
  CandlestickChart,
  CircleDot,
  Home,
  MessageSquare,
  Pause,
  Play,
  ShieldCheck,
  TrendingDown,
  TrendingUp,
  User,
  Zap,
} from 'lucide-react';
import type { AppCatalogEntry } from '../../utils/appCatalog';

interface LiveCoinRow {
  symbol: string;
  name: string;
  price: number;
  change24h: number;
}

interface LiveCandle {
  time: number;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}

interface LiveBubbleRow {
  id: string;
  symbol: string;
  lastPrice: number;
  change24h: number;
}

interface LiveFvgSignal {
  id: string;
  symbol: string;
  displayPair: string;
  direction: 'bullish' | 'bearish';
  lastPrice: number;
  gapBottom: number;
  gapTop: number;
  gapPct: number;
  timeframe: string;
  barsAgo: number;
}

interface LiveDemoData {
  status: 'loading' | 'live' | 'unavailable';
  coins: LiveCoinRow[];
  candles: LiveCandle[];
  bubbles: LiveBubbleRow[];
  signals: LiveFvgSignal[];
  updatedAt: string | null;
}

type ScreenKey = 'home' | 'markets' | 'chart' | 'bubbles' | 'signals' | 'hub';

const SCREEN_ORDER: ScreenKey[] = ['home', 'markets', 'chart', 'bubbles', 'signals', 'hub'];
const SCREEN_DURATION_MS = 4200;

function safeNum(v: unknown, fallback = 0): number {
  const n = Number(v);
  return Number.isFinite(n) ? n : fallback;
}

function fmtPrice(val: number): string {
  if (!Number.isFinite(val) || val <= 0) return '—';
  if (val >= 1000) {
    return `$${val.toLocaleString('en-US', { maximumFractionDigits: 2 })}`;
  }
  if (val >= 1) {
    return `$${val.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 4 })}`;
  }
  return `$${val.toLocaleString('en-US', { minimumFractionDigits: 4, maximumFractionDigits: 6 })}`;
}

function fmtPct(val: number): string {
  const sign = val > 0 ? '+' : '';
  return `${sign}${val.toFixed(2)}%`;
}

function calcEma(values: number[], period: number): number[] {
  if (values.length === 0) return [];
  const k = 2 / (period + 1);
  const out: number[] = [values[0]];
  for (let i = 1; i < values.length; i++) {
    out.push(values[i] * k + out[i - 1] * (1 - k));
  }
  return out;
}

const BUBBLE_SLOTS = [
  { x: 50, y: 46, maxR: 25 },
  { x: 24, y: 31, maxR: 20 },
  { x: 77, y: 30, maxR: 19 },
  { x: 23, y: 65, maxR: 18 },
  { x: 76, y: 64, maxR: 19 },
  { x: 48, y: 17, maxR: 16 },
  { x: 50, y: 78, maxR: 16 },
  { x: 16, y: 48, maxR: 14 },
  { x: 84, y: 47, maxR: 14 },
  { x: 34, y: 80, maxR: 13 },
  { x: 67, y: 80, maxR: 13 },
  { x: 33, y: 18, maxR: 13 },
];

export interface RoseSignalsLivePhoneDemoProps {
  app: AppCatalogEntry;
  version?: string;
  reducedMotion?: boolean;
}

/**
 * High-fidelity live screen-recording demonstration rendered strictly inside the
 * EXISTING iPhone 17 OLED screen on `/app/signals`. Connects solely to the website's
 * authorized live backend market endpoints (`/api/market/*`) and existing project
 * assets — zero fabricated prices, fake signals, fake chats, or invented win rates.
 */
export function RoseSignalsLivePhoneDemo({
  app,
  version,
  reducedMotion = false,
}: RoseSignalsLivePhoneDemoProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [autoPlay, setAutoPlay] = useState(!reducedMotion);
  const [iconFailed, setIconFailed] = useState(false);
  const [posterFailed, setPosterFailed] = useState(false);

  const [data, setData] = useState<LiveDemoData>({
    status: 'loading',
    coins: [],
    candles: [],
    bubbles: [],
    signals: [],
    updatedAt: null,
  });

  useEffect(() => {
    setAutoPlay(!reducedMotion);
  }, [reducedMotion]);

  // Smooth auto-cycle simulating a real screen recording across actual app screens
  useEffect(() => {
    if (!autoPlay) return;
    const id = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % SCREEN_ORDER.length);
    }, SCREEN_DURATION_MS);
    return () => window.clearInterval(id);
  }, [autoPlay]);

  // Pull genuine live market data, candlesticks, crypto bubbles & confirmed FVG setups
  useEffect(() => {
    let active = true;

    const load = async () => {
      try {
        const [liveRes, klineRes, bubbleRes, fvgRes] = await Promise.allSettled([
          fetch('/api/market/live', { cache: 'no-store' }),
          fetch('/api/market/klines?exchange=binance&marketType=spot&symbol=BTCUSDT&interval=15m&limit=24', {
            cache: 'no-store',
          }),
          fetch('/api/market/futures/bubbles?exchange=all&timeframe=24h&limit=24', {
            cache: 'no-store',
          }),
          fetch('/api/market/futures/fvg-scanner?exchange=binance&timeframe=1h&limit=40', {
            cache: 'no-store',
          }),
        ]);

        let coins: LiveCoinRow[] = [];
        let candles: LiveCandle[] = [];
        let bubbles: LiveBubbleRow[] = [];
        let signals: LiveFvgSignal[] = [];
        let updatedAt: string | null = null;

        if (liveRes.status === 'fulfilled' && liveRes.value.ok) {
          const json = (await liveRes.value.json()) as {
            coins?: Array<Record<string, unknown>>;
            updatedAt?: string;
          };
          updatedAt = json.updatedAt || null;
          if (Array.isArray(json.coins)) {
            coins = json.coins
              .slice(0, 8)
              .map((c) => ({
                symbol: String(c.symbol || '').toUpperCase(),
                name: String(c.name || c.symbol || ''),
                price: safeNum(c.price ?? c.current_price),
                change24h: safeNum(c.change24h ?? c.price_change_percentage_24h),
              }))
              .filter((c) => c.symbol && c.price > 0);
          }
        }

        if (klineRes.status === 'fulfilled' && klineRes.value.ok) {
          const json = (await klineRes.value.json()) as {
            candles?: Array<Record<string, unknown>>;
          };
          if (Array.isArray(json.candles)) {
            candles = json.candles
              .slice(-24)
              .map((k) => ({
                time: safeNum(k.time ?? k.openTime),
                open: safeNum(k.open),
                high: safeNum(k.high),
                low: safeNum(k.low),
                close: safeNum(k.close),
                volume: safeNum(k.volume),
              }))
              .filter((k) => k.high > 0 && k.low > 0);
          }
        }

        if (bubbleRes.status === 'fulfilled' && bubbleRes.value.ok) {
          const json = (await bubbleRes.value.json()) as {
            items?: Array<{
              id?: string;
              baseSymbol?: string;
              canonicalSymbol?: string;
              lastPrice?: number;
              changes?: Record<string, number | null>;
            }>;
          };
          if (Array.isArray(json.items)) {
            bubbles = json.items
              .map((b) => ({
                id: String(b.id || b.canonicalSymbol || b.baseSymbol || ''),
                symbol: String(b.canonicalSymbol || b.baseSymbol || '').toUpperCase(),
                lastPrice: safeNum(b.lastPrice),
                change24h: safeNum(b.changes?.['24h']),
              }))
              .filter((b) => b.symbol && b.lastPrice > 0)
              .sort((a, b) => Math.abs(b.change24h) - Math.abs(a.change24h))
              .slice(0, BUBBLE_SLOTS.length);
          }
        }

        if (fvgRes.status === 'fulfilled' && fvgRes.value.ok) {
          const json = (await fvgRes.value.json()) as {
            bullish?: Array<Record<string, unknown>>;
            bearish?: Array<Record<string, unknown>>;
          };
          const pick = (rows: Array<Record<string, unknown>> | undefined, dir: 'bullish' | 'bearish') =>
            Array.isArray(rows)
              ? rows.slice(0, 3).map((r) => ({
                  id: String(r.id || `${r.symbol}:${dir}`),
                  symbol: String(r.symbol || '').toUpperCase(),
                  displayPair: String(r.displayPair || `${r.symbol}/USDT`),
                  direction: dir,
                  lastPrice: safeNum(r.lastPrice),
                  gapBottom: safeNum(r.gapBottom),
                  gapTop: safeNum(r.gapTop),
                  gapPct: safeNum(r.gapPct),
                  timeframe: String(r.timeframe || '1h').toUpperCase(),
                  barsAgo: safeNum(r.barsAgo),
                }))
              : [];
          const bulls = pick(json.bullish, 'bullish');
          const bears = pick(json.bearish, 'bearish');
          // Interleave buy (bullish) & sell (bearish) confirmed setups cleanly
          for (let i = 0; i < Math.max(bulls.length, bears.length); i++) {
            if (bulls[i]) signals.push(bulls[i]);
            if (bears[i]) signals.push(bears[i]);
          }
          signals = signals.filter((s) => s.symbol && s.lastPrice > 0).slice(0, 5);
        }

        if (!active) return;

        const hasAny = coins.length > 0 || candles.length > 0 || bubbles.length > 0 || signals.length > 0;
        setData((prev) => ({
          status: hasAny ? 'live' : prev.coins.length > 0 || prev.candles.length > 0 ? 'live' : 'unavailable',
          coins: coins.length > 0 ? coins : prev.coins,
          candles: candles.length > 0 ? candles : prev.candles,
          bubbles: bubbles.length > 0 ? bubbles : prev.bubbles,
          signals: signals.length > 0 ? signals : prev.signals,
          updatedAt: updatedAt || prev.updatedAt,
        }));
      } catch {
        if (!active) return;
        setData((prev) => ({
          ...prev,
          status: prev.coins.length > 0 || prev.candles.length > 0 ? 'live' : 'unavailable',
        }));
      }
    };

    void load();
    const poll = window.setInterval(() => {
      if (!document.hidden) void load();
    }, 20000);
    return () => {
      active = false;
      window.clearInterval(poll);
    };
  }, []);

  const currentScreen = SCREEN_ORDER[activeIndex];
  const btcCoin = data.coins.find((c) => c.symbol === 'BTC') || data.coins[0] || null;
  const lastCandle = data.candles[data.candles.length - 1] || null;

  const chartGeometry = useMemo(() => {
    const cs = data.candles;
    if (cs.length < 4) return null;
    const minL = Math.min(...cs.map((c) => c.low));
    const maxH = Math.max(...cs.map((c) => c.high));
    const span = Math.max(1e-6, maxH - minL);
    const maxVol = Math.max(1e-6, ...cs.map((c) => c.volume));
    const closes = cs.map((c) => c.close);
    const ema9 = calcEma(closes, 9);
    const ema21 = calcEma(closes, 21);
    const W = 228;
    const H = 132;
    const volH = 26;
    const step = W / cs.length;
    const toY = (p: number) => 8 + ((maxH - p) / span) * (H - 16);
    const makePath = (vals: number[]) =>
      vals.map((v, i) => `${i === 0 ? 'M' : 'L'} ${(i * step + step / 2).toFixed(1)} ${toY(v).toFixed(1)}`).join(' ');
    return { cs, W, H, volH, step, minL, maxH, maxVol, toY, ema9Path: makePath(ema9), ema21Path: makePath(ema21) };
  }, [data.candles]);

  const strategiesList = useMemo(() => {
    if (app.features && app.features.length > 0) {
      return app.features.slice(0, 4);
    }
    return [
      'Confirmed Closed-Candle FVG Scanner',
      'Market Structure & Liquidity Levels',
      'Multi-Timeframe Spot & Futures Analysis',
      'Risk-to-Reward Execution Discipline',
    ];
  }, [app.features]);

  const renderScreen = () => {
    switch (currentScreen) {
      case 'home':
        return (
          <div className="flex h-full flex-col gap-2.5 overflow-hidden">
            {/* Profile & Brand Header */}
            <div className="flex items-center justify-between rounded-2xl border border-[#34d399]/25 bg-[#0a1410] p-2.5">
              <div className="flex items-center gap-2 min-w-0">
                <div className="h-9 w-9 shrink-0 overflow-hidden rounded-xl border border-[#f5d77f]/45 bg-[#120e08]">
                  {!iconFailed && app.iconImage ? (
                    <img
                      src={app.iconImage}
                      alt=""
                      referrerPolicy="no-referrer"
                      onError={() => setIconFailed(true)}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center text-xs font-bold text-[#f5d77f]">
                      R
                    </div>
                  )}
                </div>
                <div className="min-w-0">
                  <p className="truncate font-display text-[11px] font-bold text-white leading-tight">
                    Trade With Rose
                  </p>
                  <p className="truncate text-[9px] text-[#34d399]">
                    {version ? `v${version} · ` : ''}Signals &amp; Markets
                  </p>
                </div>
              </div>
              <div className="flex h-7 w-7 items-center justify-center rounded-full border border-[#f5d77f]/35 bg-[#161209] text-[#f5d77f]">
                <User className="h-3.5 w-3.5" />
              </div>
            </div>

            {/* Real Existing App Poster Showcase Banner */}
            <div className="relative overflow-hidden rounded-2xl border border-[#d4af37]/30 bg-[#070b0a]">
              {!posterFailed ? (
                <img
                  src="/assets/rose-signals-app-poster.jpg?v=2"
                  alt="Trade With Rose Signals App"
                  referrerPolicy="no-referrer"
                  onError={() => setPosterFailed(true)}
                  className="aspect-[16/9] w-full object-cover"
                />
              ) : (
                <div className="flex aspect-[16/9] w-full items-center justify-center bg-[#09120e] text-[10px] font-semibold text-[#f5d77f]">
                  Trade With Rose
                </div>
              )}
              <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 via-black/35 to-transparent px-2.5 pb-1.5 pt-4">
                <p className="text-[9.5px] font-bold text-white">Rose AI Signals Command</p>
              </div>
            </div>

            {/* Live BTC Anchor Quote (strictly real backend value) */}
            <div className="flex items-center justify-between rounded-xl border border-white/10 bg-[#09100e] px-2.5 py-2">
              <div>
                <p className="text-[8.5px] uppercase tracking-[0.14em] text-[#9ab4a7]">BTC Live Spot</p>
                <p className="font-mono-tabular text-[12px] font-bold text-white">
                  {btcCoin ? fmtPrice(btcCoin.price) : data.status === 'loading' ? 'Syncing…' : '—'}
                </p>
              </div>
              {btcCoin ? (
                <span
                  className={`rounded-md px-1.5 py-0.5 font-mono-tabular text-[9.5px] font-bold ${
                    btcCoin.change24h >= 0
                      ? 'bg-[#10b981]/20 text-[#34d399]'
                      : 'bg-rose-500/20 text-rose-300'
                  }`}
                >
                  {fmtPct(btcCoin.change24h)}
                </span>
              ) : null}
            </div>

            {/* Real Module Quick Grid */}
            <div className="grid grid-cols-2 gap-1.5 mt-auto">
              {[
                { label: 'Live Markets', icon: Activity, idx: 1 },
                { label: 'Charts + EMA', icon: CandlestickChart, idx: 2 },
                { label: 'Crypto Bubbles', icon: CircleDot, idx: 3 },
                { label: 'AI Signals', icon: Zap, idx: 4 },
              ].map((item) => {
                const Icon = item.icon;
                return (
                  <button
                    key={item.label}
                    type="button"
                    onClick={() => {
                      setAutoPlay(false);
                      setActiveIndex(item.idx);
                    }}
                    className="flex items-center gap-1.5 rounded-xl border border-[#34d399]/20 bg-[#0b1511] px-2 py-2 text-left text-[9.5px] font-semibold text-[#e6f3ec] transition hover:border-[#f5d77f]/55 cursor-pointer"
                  >
                    <Icon className="h-3 w-3 shrink-0 text-[#f5d77f]" />
                    <span className="truncate">{item.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        );

      case 'markets':
        return (
          <div className="flex h-full flex-col gap-2 overflow-hidden">
            <div className="flex items-center justify-between">
              <div>
                <p className="font-display text-[12px] font-bold text-white">Crypto &amp; Forex</p>
                <p className="text-[8.5px] text-[#8ba599]">Live exchange tickers</p>
              </div>
              <span className="rounded-md border border-[#34d399]/35 bg-[#081912] px-1.5 py-0.5 text-[8px] font-semibold uppercase tracking-[0.12em] text-[#34d399]">
                {data.status === 'live' ? 'Live' : data.status === 'loading' ? 'Sync' : 'Offline'}
              </span>
            </div>

            <div className="flex-1 space-y-1.5 overflow-hidden">
              {data.coins.length > 0 ? (
                data.coins.slice(0, 6).map((coin) => {
                  const pos = coin.change24h >= 0;
                  return (
                    <div
                      key={coin.symbol}
                      className="flex items-center justify-between rounded-xl border border-white/8 bg-[#09120f] px-2.5 py-1.5"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-[#d4af37]/30 bg-[#141109] text-[8.5px] font-bold text-[#f5d77f]">
                          {coin.symbol.slice(0, 3)}
                        </div>
                        <div className="min-w-0">
                          <p className="truncate text-[10px] font-bold text-white leading-tight">{coin.symbol}/USDT</p>
                          <p className="truncate text-[8px] text-[#7f968b]">{coin.name}</p>
                        </div>
                      </div>
                      <div className="text-right shrink-0">
                        <p className="font-mono-tabular text-[10px] font-bold text-white leading-tight">
                          {fmtPrice(coin.price)}
                        </p>
                        <p
                          className={`font-mono-tabular text-[8.5px] font-semibold ${
                            pos ? 'text-[#34d399]' : 'text-rose-400'
                          }`}
                        >
                          {fmtPct(coin.change24h)}
                        </p>
                      </div>
                    </div>
                  );
                })
              ) : (
                <div className="flex h-36 items-center justify-center rounded-xl border border-white/10 bg-[#09120f] px-4 text-center text-[9.5px] text-[#9bb3a7]">
                  {data.status === 'loading' ? 'Connecting to live crypto feed…' : 'Live market feed temporarily unavailable.'}
                </div>
              )}
            </div>

            {/* Honest Forex Status Row (never fabricates FX rates) */}
            <div className="rounded-xl border border-[#d4af37]/25 bg-[#100d07] px-2.5 py-1.5">
              <p className="text-[8.5px] font-bold uppercase tracking-[0.12em] text-[#f5d77f]">Forex &amp; Gold Watch</p>
              <p className="text-[8.5px] text-[#bfb59d]">EUR/USD · GBP/USD · XAU/USD — opens in live app feed</p>
            </div>
          </div>
        );

      case 'chart':
        return (
          <div className="flex h-full flex-col gap-2 overflow-hidden">
            <div className="flex items-center justify-between">
              <div>
                <p className="font-display text-[12px] font-bold text-white">BTC/USDT · 15m</p>
                <p className="text-[8.5px] text-[#8ba599]">Candles · EMA 9 / 21 · Volume</p>
              </div>
              <div className="text-right">
                <p className="font-mono-tabular text-[11px] font-bold text-[#34d399]">
                  {lastCandle ? fmtPrice(lastCandle.close) : '—'}
                </p>
                <p className="text-[8px] text-[#f5d77f]">Binance Spot</p>
              </div>
            </div>

            <div className="rounded-2xl border border-[#34d399]/25 bg-[#060d0b] p-2">
              {chartGeometry ? (
                <>
                  <svg
                    viewBox={`0 0 ${chartGeometry.W} ${chartGeometry.H + chartGeometry.volH + 6}`}
                    className="w-full h-auto block"
                    role="img"
                    aria-label="Live BTC USDT candlestick chart with EMA indicators"
                  >
                    {/* Subtle horizontal grid */}
                    {[0.2, 0.5, 0.8].map((r) => (
                      <line
                        key={r}
                        x1={0}
                        x2={chartGeometry.W}
                        y1={chartGeometry.H * r}
                        y2={chartGeometry.H * r}
                        stroke="rgba(52,211,153,0.12)"
                        strokeDasharray="2 3"
                      />
                    ))}

                    {/* EMA 9 & EMA 21 Lines */}
                    <path d={chartGeometry.ema21Path} fill="none" stroke="#f5d77f" strokeWidth="1.2" opacity="0.85" />
                    <path d={chartGeometry.ema9Path} fill="none" stroke="#34d399" strokeWidth="1.35" />

                    {/* Real Candlesticks */}
                    {chartGeometry.cs.map((c, i) => {
                      const cx = i * chartGeometry.step + chartGeometry.step / 2;
                      const bodyW = Math.max(2.6, chartGeometry.step * 0.6);
                      const isUp = c.close >= c.open;
                      const col = isUp ? '#10b981' : '#f43f5e';
                      const yTop = chartGeometry.toY(Math.max(c.open, c.close));
                      const yBot = chartGeometry.toY(Math.min(c.open, c.close));
                      const bodyH = Math.max(1.5, yBot - yTop);
                      const vBarH = Math.max(1.5, (c.volume / chartGeometry.maxVol) * chartGeometry.volH);

                      return (
                        <g key={`${c.time}-${i}`}>
                          <line
                            x1={cx}
                            x2={cx}
                            y1={chartGeometry.toY(c.high)}
                            y2={chartGeometry.toY(c.low)}
                            stroke={col}
                            strokeWidth="1"
                          />
                          <rect x={cx - bodyW / 2} y={yTop} width={bodyW} height={bodyH} fill={col} rx="0.6" />
                          <rect
                            x={cx - bodyW / 2}
                            y={chartGeometry.H + 6 + (chartGeometry.volH - vBarH)}
                            width={bodyW}
                            height={vBarH}
                            fill={col}
                            opacity="0.48"
                            rx="0.5"
                          />
                        </g>
                      );
                    })}
                  </svg>

                  <div className="mt-1.5 flex items-center justify-between text-[8px] font-mono-tabular text-[#8ca398]">
                    <span>H: {fmtPrice(chartGeometry.maxH)}</span>
                    <div className="flex items-center gap-2">
                      <span className="text-[#34d399]">— EMA 9</span>
                      <span className="text-[#f5d77f]">— EMA 21</span>
                    </div>
                    <span>L: {fmtPrice(chartGeometry.minL)}</span>
                  </div>
                </>
              ) : (
                <div className="flex h-40 items-center justify-center text-center text-[9.5px] text-[#9bb3a7]">
                  {data.status === 'loading' ? 'Loading live BTC candles…' : 'Candlestick feed unavailable.'}
                </div>
              )}
            </div>

            <div className="mt-auto grid grid-cols-3 gap-1.5 text-center">
              {[
                { k: 'O', v: lastCandle ? fmtPrice(lastCandle.open) : '—' },
                { k: 'H', v: lastCandle ? fmtPrice(lastCandle.high) : '—' },
                { k: 'L', v: lastCandle ? fmtPrice(lastCandle.low) : '—' },
              ].map((cell) => (
                <div key={cell.k} className="rounded-xl border border-white/10 bg-[#09120f] py-1.5">
                  <p className="text-[7.5px] text-[#7e958b]">{cell.k}</p>
                  <p className="font-mono-tabular text-[8.5px] font-bold text-white">{cell.v}</p>
                </div>
              ))}
            </div>
          </div>
        );

      case 'bubbles':
        return (
          <div className="flex h-full flex-col gap-2 overflow-hidden">
            <div className="flex items-center justify-between">
              <div>
                <p className="font-display text-[12px] font-bold text-white">Crypto Bubbles</p>
                <p className="text-[8.5px] text-[#8ba599]">USDT-PERP · 24h movers</p>
              </div>
              <span className="rounded-md border border-[#34d399]/35 bg-[#081912] px-1.5 py-0.5 text-[8px] font-semibold text-[#34d399]">
                24H
              </span>
            </div>

            <div className="relative flex-1 overflow-hidden rounded-2xl border border-[#34d399]/20 bg-[#050c0a]">
              {data.bubbles.length > 0 ? (
                data.bubbles.map((b, i) => {
                  const slot = BUBBLE_SLOTS[i] || { x: 50, y: 50, maxR: 13 };
                  const pos = b.change24h >= 0;
                  const magScale = Math.min(1, 0.72 + Math.abs(b.change24h) / 36);
                  const diam = Math.round(slot.maxR * 2 * magScale);
                  return (
                    <motion.div
                      key={b.id}
                      animate={
                        reducedMotion
                          ? undefined
                          : {
                              y: [0, i % 2 === 0 ? -5 : 5, 0],
                              x: [0, i % 3 === 0 ? 3 : -3, 0],
                            }
                      }
                      transition={{
                        duration: 3.4 + (i % 4) * 0.65,
                        repeat: Infinity,
                        ease: 'easeInOut',
                      }}
                      style={{
                        left: `${slot.x}%`,
                        top: `${slot.y}%`,
                        width: `${diam}px`,
                        height: `${diam}px`,
                        transform: 'translate(-50%, -50%)',
                        background: pos
                          ? 'radial-gradient(circle at 32% 30%, rgba(52,211,153,0.45), rgba(6,78,59,0.88))'
                          : 'radial-gradient(circle at 32% 30%, rgba(251,113,133,0.42), rgba(136,19,55,0.88))',
                        borderColor: pos ? 'rgba(52,211,153,0.75)' : 'rgba(251,113,133,0.75)',
                      }}
                      className="absolute flex flex-col items-center justify-center rounded-full border text-center shadow-lg"
                    >
                      <span className="text-[7.5px] font-bold leading-none text-white">{b.symbol.slice(0, 5)}</span>
                      <span className="font-mono-tabular text-[6.5px] leading-tight text-white/90">
                        {fmtPct(b.change24h)}
                      </span>
                    </motion.div>
                  );
                })
              ) : (
                <div className="flex h-full items-center justify-center px-4 text-center text-[9.5px] text-[#9bb3a7]">
                  {data.status === 'loading' ? 'Loading live futures bubbles…' : 'Bubble feed temporarily unavailable.'}
                </div>
              )}
            </div>
          </div>
        );

      case 'signals':
        return (
          <div className="flex h-full flex-col gap-2 overflow-hidden">
            <div className="flex items-center justify-between">
              <div>
                <p className="font-display text-[12px] font-bold text-[#f5d77f]">Rose AI Signals</p>
                <p className="text-[8.5px] text-[#8ba599]">Confirmed 1H FVG setups</p>
              </div>
              <Zap className="h-3.5 w-3.5 text-[#34d399]" />
            </div>

            <div className="flex-1 space-y-1.5 overflow-hidden">
              {data.signals.length > 0 ? (
                data.signals.slice(0, 4).map((sig) => {
                  const isBuy = sig.direction === 'bullish';
                  return (
                    <div
                      key={sig.id}
                      className="rounded-xl border border-white/10 bg-[#09120f] p-2"
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-1.5 min-w-0">
                          {isBuy ? (
                            <TrendingUp className="h-3 w-3 shrink-0 text-[#34d399]" />
                          ) : (
                            <TrendingDown className="h-3 w-3 shrink-0 text-rose-400" />
                          )}
                          <span className="truncate text-[10px] font-bold text-white">{sig.displayPair}</span>
                        </div>
                        <span
                          className={`rounded px-1.5 py-0.5 text-[7.5px] font-bold uppercase tracking-[0.1em] ${
                            isBuy
                              ? 'bg-[#10b981]/25 text-[#34d399]'
                              : 'bg-rose-500/25 text-rose-300'
                          }`}
                        >
                          {isBuy ? 'BUY FVG' : 'SELL FVG'}
                        </span>
                      </div>
                      <div className="mt-1 flex items-center justify-between font-mono-tabular text-[8px] text-[#a7bdb3]">
                        <span>Zone {fmtPrice(sig.gapBottom)}–{fmtPrice(sig.gapTop)}</span>
                        <span className="text-[#f5d77f]">{sig.gapPct.toFixed(2)}%</span>
                      </div>
                    </div>
                  );
                })
              ) : (
                <div className="flex h-40 items-center justify-center rounded-xl border border-white/10 bg-[#09120f] px-4 text-center text-[9.5px] text-[#9bb3a7]">
                  {data.status === 'loading' ? 'Scanning confirmed 1H FVG setups…' : 'No confirmed 1H FVG setups right now.'}
                </div>
              )}
            </div>

            <div className="rounded-xl border border-[#34d399]/20 bg-[#081510] px-2.5 py-1.5 text-[8px] text-[#9fd8be]">
              Live closed-candle setups from Binance Futures. Not financial advice.
            </div>
          </div>
        );

      case 'hub':
      default:
        return (
          <div className="flex h-full flex-col gap-2 overflow-hidden">
            <div>
              <p className="font-display text-[12px] font-bold text-white">Strategies &amp; Hub</p>
              <p className="text-[8.5px] text-[#8ba599]">Learning, rules &amp; community</p>
            </div>

            <div className="space-y-1.5">
              {strategiesList.map((feat, idx) => (
                <div
                  key={`${feat}-${idx}`}
                  className="flex items-center gap-2 rounded-xl border border-white/10 bg-[#09120f] px-2.5 py-2"
                >
                  <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-[#34d399]" />
                  <p className="line-clamp-1 text-[9.5px] font-medium text-[#e4f0ea]">{feat}</p>
                </div>
              ))}
            </div>

            <div className="mt-auto grid grid-cols-2 gap-1.5">
              <div className="rounded-xl border border-[#d4af37]/30 bg-[#100d07] p-2">
                <BookOpen className="h-3.5 w-3.5 text-[#f5d77f]" />
                <p className="mt-1 text-[9.5px] font-bold text-white">Academy</p>
                <p className="text-[7.5px] text-[#bfb59d]">Structured modules</p>
              </div>
              <div className="rounded-xl border border-[#34d399]/30 bg-[#081510] p-2">
                <MessageSquare className="h-3.5 w-3.5 text-[#34d399]" />
                <p className="mt-1 text-[9.5px] font-bold text-white">Messenger</p>
                <p className="text-[7.5px] text-[#9ec8b5]">Trade With Rose Hub</p>
              </div>
            </div>
          </div>
        );
    }
  };

  const navItems: Array<{ key: ScreenKey; label: string; icon: typeof Home }> = [
    { key: 'home', label: 'Home', icon: Home },
    { key: 'markets', label: 'Market', icon: Activity },
    { key: 'chart', label: 'Chart', icon: CandlestickChart },
    { key: 'bubbles', label: 'Bubble', icon: CircleDot },
    { key: 'signals', label: 'Signals', icon: Zap },
    { key: 'hub', label: 'Hub', icon: BookOpen },
  ];

  return (
    <div className="relative flex h-full w-full flex-col bg-[#050a08] pt-9 pb-5 px-2.5 text-white select-none">
      {/* Subtle Live Screen-Recording Progress Bar */}
      <div className="mb-2 flex items-center gap-1.5 px-0.5">
        <div className="flex flex-1 gap-1">
          {SCREEN_ORDER.map((k, idx) => (
            <div key={k} className="h-[2px] flex-1 overflow-hidden rounded-full bg-white/12">
              <div
                style={{
                  width: idx < activeIndex ? '100%' : idx === activeIndex ? '100%' : '0%',
                  background: idx <= activeIndex ? '#34d399' : 'transparent',
                }}
                className="h-full transition-all duration-300"
              />
            </div>
          ))}
        </div>
        <button
          type="button"
          onClick={() => setAutoPlay((p) => !p)}
          aria-label={autoPlay ? 'Pause app demonstration' : 'Play app demonstration'}
          className="flex h-5 w-5 items-center justify-center rounded-full border border-[#f5d77f]/35 bg-[#0a1310] text-[#f5d77f] cursor-pointer"
        >
          {autoPlay ? <Pause className="h-2.5 w-2.5" /> : <Play className="h-2.5 w-2.5 translate-x-[0.5px]" />}
        </button>
      </div>

      {/* Animated Active App Screen Content */}
      <div className="relative flex-1 overflow-hidden">
        <AnimatePresence mode="wait">
          <motion.div
            key={currentScreen}
            initial={reducedMotion ? false : { opacity: 0, x: 16 }}
            animate={{ opacity: 1, x: 0 }}
            exit={reducedMotion ? undefined : { opacity: 0, x: -16 }}
            transition={{ duration: 0.34, ease: [0.22, 1, 0.36, 1] }}
            className="h-full w-full"
          >
            {renderScreen()}
          </motion.div>
        </AnimatePresence>
      </div>

      {/* Interactive Bottom App Navigation Bar */}
      <nav
        aria-label="Trade With Rose app screens"
        className="mt-2 grid grid-cols-6 gap-0.5 rounded-2xl border border-white/10 bg-[#07100c] px-1 py-1.5"
      >
        {navItems.map((item, idx) => {
          const Icon = item.icon;
          const active = idx === activeIndex;
          return (
            <button
              key={item.key}
              type="button"
              onClick={() => {
                setAutoPlay(false);
                setActiveIndex(idx);
              }}
              className={`flex flex-col items-center justify-center gap-0.5 rounded-xl py-1 transition cursor-pointer ${
                active ? 'bg-[#10b981]/20 text-[#34d399]' : 'text-[#7e968b] hover:text-white'
              }`}
            >
              <Icon className="h-3 w-3" />
              <span className="text-[7px] font-semibold leading-none">{item.label}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}
