import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ALL_KLINE_INTERVALS,
  type ExchangeId,
  type KlineInterval,
  type LiveTradeTick,
  type MarketCategory,
  type OhlcvCandle,
  type OrderBookLevel,
  type OrderBookSnapshot,
  type WsConnectionState,
} from '../types/market';
import { decodeMexcAggreDeals } from '../lib/mexcProto';

export interface ChartStreamState {
  candles: OhlcvCandle[];
  orderBook: OrderBookSnapshot | null;
  livePrice: number | null;
  priceDir: 'up' | 'down' | null;
  lastTrade: LiveTradeTick | null;
  sourceLabel: string;
  wsState: WsConnectionState;
  lastUpdateIso: string | null;
  loading: boolean;
  error: string | null;
  staleWarning: string | null;
  reconnectCount: number;
  reconnect: () => void;
}

const BINANCE_IV_MAP: Record<KlineInterval, string> = {
  '1m': '1m',
  '3m': '3m',
  '5m': '5m',
  '15m': '15m',
  '30m': '30m',
  '1h': '1h',
  '4h': '4h',
  '12h': '12h',
  '1d': '1d',
  '1w': '1w',
  '1M': '1M',
  '1Y': '1M',
};

const BYBIT_IV_MAP: Record<KlineInterval, string> = {
  '1m': '1',
  '3m': '3',
  '5m': '5',
  '15m': '15',
  '30m': '30',
  '1h': '60',
  '4h': '240',
  '12h': '720',
  '1d': 'D',
  '1w': 'W',
  '1M': 'M',
  '1Y': 'M',
};

const OKX_IV_MAP: Record<KlineInterval, string> = {
  '1m': '1m',
  '3m': '3m',
  '5m': '5m',
  '15m': '15m',
  '30m': '30m',
  '1h': '1H',
  '4h': '4H',
  '12h': '12H',
  '1d': '1Dutc',
  '1w': '1Wutc',
  '1M': '1Mutc',
  '1Y': '1Mutc',
};

function intervalSeconds(interval: KlineInterval): number {
  return ALL_KLINE_INTERVALS.find((x) => x.value === interval)?.seconds || 3600;
}

function bucketTimeForInterval(timestampMs: number, interval: KlineInterval): number {
  if (interval === '1M') {
    const d = new Date(timestampMs);
    return Math.floor(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), 1) / 1000);
  }
  if (interval === '1Y') {
    const d = new Date(timestampMs);
    return Math.floor(Date.UTC(d.getUTCFullYear(), 0, 1) / 1000);
  }
  const ivSec = intervalSeconds(interval);
  return Math.floor(timestampMs / 1000 / ivSec) * ivSec;
}

function normalizeOkxInst(pair: string, marketType: MarketCategory): string {
  if (pair.includes('-')) return pair.toUpperCase();
  const base = pair.toUpperCase().replace(/USDT$/, '');
  return marketType === 'futures' ? `${base}-USDT-SWAP` : `${base}-USDT`;
}

export function useChartStream({
  exchangeId,
  marketType,
  pair,
  interval,
  enableOrderBook = true,
  staleThresholdSeconds = 18,
}: {
  exchangeId: ExchangeId;
  marketType: MarketCategory;
  pair: string;
  interval: KlineInterval;
  enableOrderBook?: boolean;
  staleThresholdSeconds?: number;
}): ChartStreamState {
  const [candles, setCandles] = useState<OhlcvCandle[]>([]);
  const [orderBook, setOrderBook] = useState<OrderBookSnapshot | null>(null);
  const [livePrice, setLivePrice] = useState<number | null>(null);
  const [priceDir, setPriceDir] = useState<'up' | 'down' | null>(null);
  const [lastTrade, setLastTrade] = useState<LiveTradeTick | null>(null);
  const [sourceLabel, setSourceLabel] = useState<string>('');
  const [wsState, setWsState] = useState<WsConnectionState>('connecting');
  const [lastUpdateIso, setLastUpdateIso] = useState<string | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [staleWarning, setStaleWarning] = useState<string | null>(null);
  const [reconnectToken, setReconnectToken] = useState(0);
  const [reconnectCount, setReconnectCount] = useState(0);

  const candlesRef = useRef<OhlcvCandle[]>([]);
  const lastPriceRef = useRef<number | null>(null);
  const lastWsMessageMsRef = useRef<number>(Date.now());
  const rafScheduledRef = useRef<number | null>(null);
  const pendingBookRef = useRef<OrderBookSnapshot | null>(null);
  const pendingTradeRef = useRef<LiveTradeTick | null>(null);

  const reconnect = useCallback(() => {
    setReconnectCount((c) => c + 1);
    setReconnectToken((t) => t + 1);
  }, []);

  const flushToReact = useCallback(() => {
    rafScheduledRef.current = null;
    setCandles([...candlesRef.current]);
    if (pendingTradeRef.current) {
      const tr = pendingTradeRef.current;
      pendingTradeRef.current = null;
      const prevP = lastPriceRef.current;
      if (prevP !== null && tr.price !== prevP) {
        setPriceDir(tr.price > prevP ? 'up' : 'down');
      }
      lastPriceRef.current = tr.price;
      setLivePrice(tr.price);
      setLastTrade(tr);
    } else if (candlesRef.current.length > 0) {
      const c = candlesRef.current[candlesRef.current.length - 1];
      setLivePrice(c.close);
    }
    if (pendingBookRef.current) {
      setOrderBook(pendingBookRef.current);
      pendingBookRef.current = null;
    }
    setLastUpdateIso(new Date().toISOString());
    setStaleWarning(null);
  }, []);

  const scheduleFlush = useCallback(() => {
    if (rafScheduledRef.current === null) {
      rafScheduledRef.current = window.requestAnimationFrame(flushToReact);
    }
  }, [flushToReact]);

  // Apply real trade tick directly into active candle (and roll into new candle at interval boundary)
  const applyTradeTick = useCallback(
    (price: number, qty: number, side: 'buy' | 'sell', timestampMs: number) => {
      if (!Number.isFinite(price) || price <= 0) return;
      lastWsMessageMsRef.current = Date.now();
      const bucketTime = bucketTimeForInterval(timestampMs, interval);
      const list = candlesRef.current;

      if (list.length > 0) {
        const last = list[list.length - 1];
        if (bucketTime === last.time) {
          list[list.length - 1] = {
            ...last,
            high: Math.max(last.high, price),
            low: Math.min(last.low, price),
            close: price,
            volume: last.volume + Math.max(qty, 0),
          };
        } else if (bucketTime > last.time) {
          list.push({
            time: bucketTime,
            open: price,
            high: price,
            low: price,
            close: price,
            volume: Math.max(qty, 0),
          });
          if (list.length > 360) list.shift();
        }
      }

      pendingTradeRef.current = { price, qty, side, timestampMs };
      scheduleFlush();
    },
    [interval, scheduleFlush],
  );

  // Apply authoritative exchange OHLCV bar update (synchronizes exact exchange O/H/L/C/V)
  const applyKlineBar = useCallback(
    (bar: OhlcvCandle) => {
      if (!Number.isFinite(bar.close) || bar.close <= 0) return;
      lastWsMessageMsRef.current = Date.now();
      const list = candlesRef.current;

      if (interval === '1Y') {
        const d = new Date(bar.time * 1000);
        const yearStart = Math.floor(Date.UTC(d.getUTCFullYear(), 0, 1) / 1000);
        if (list.length === 0) {
          candlesRef.current = [{ ...bar, time: yearStart }];
        } else {
          const lastIdx = list.length - 1;
          const last = list[lastIdx];
          if (yearStart === last.time) {
            list[lastIdx] = {
              ...last,
              high: Math.max(last.high, bar.high),
              low: Math.min(last.low, bar.low),
              close: bar.close,
            };
          } else if (yearStart > last.time) {
            list.push({ ...bar, time: yearStart });
            if (list.length > 360) list.shift();
          }
        }
      } else if (list.length === 0) {
        candlesRef.current = [bar];
      } else {
        const lastIdx = list.length - 1;
        if (bar.time === list[lastIdx].time) {
          list[lastIdx] = bar;
        } else if (bar.time > list[lastIdx].time) {
          list.push(bar);
          if (list.length > 360) list.shift();
        }
      }
      const prevP = lastPriceRef.current;
      if (prevP !== null && bar.close !== prevP) {
        setPriceDir(bar.close > prevP ? 'up' : 'down');
      }
      lastPriceRef.current = bar.close;
      scheduleFlush();
    },
    [interval, scheduleFlush],
  );

  // 1. Initial REST Historical Candles + Initial Order Book Depth Load
  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);
    setStaleWarning(null);
    candlesRef.current = [];
    setCandles([]);
    setOrderBook(null);

    const cleanPair = pair.toUpperCase();

    Promise.allSettled([
      fetch(
        `/api/market/klines?exchange=${encodeURIComponent(exchangeId)}&marketType=${encodeURIComponent(
          marketType,
        )}&symbol=${encodeURIComponent(cleanPair)}&interval=${encodeURIComponent(interval)}&limit=280`,
      ).then(async (r) => {
        const j = await r.json();
        if (!r.ok) throw new Error(j.error || `HTTP ${r.status}`);
        return j as { candles: OhlcvCandle[]; source: string; updatedAt: string };
      }),
      enableOrderBook
        ? fetch(
            `/api/market/orderbook?exchange=${encodeURIComponent(exchangeId)}&marketType=${encodeURIComponent(
              marketType,
            )}&symbol=${encodeURIComponent(cleanPair)}&limit=25`,
          ).then(async (r) => (r.ok ? ((await r.json()) as OrderBookSnapshot) : null))
        : Promise.resolve(null),
    ]).then(([klineRes, bookRes]) => {
      if (cancelled) return;
      if (klineRes.status === 'fulfilled' && Array.isArray(klineRes.value.candles)) {
        const loaded = klineRes.value.candles;
        candlesRef.current = loaded;
        setCandles(loaded);
        setSourceLabel(klineRes.value.source);
        setLastUpdateIso(klineRes.value.updatedAt || new Date().toISOString());
        if (loaded.length > 0) {
          const lp = loaded[loaded.length - 1].close;
          lastPriceRef.current = lp;
          setLivePrice(lp);
        }
        setLoading(false);
      } else {
        const msg =
          klineRes.status === 'rejected'
            ? klineRes.reason instanceof Error
              ? klineRes.reason.message
              : 'Unable to fetch historical exchange candlesticks.'
            : 'Exchange returned empty candlesticks.';
        setError(msg);
        setLoading(false);
      }

      if (bookRes.status === 'fulfilled' && bookRes.value) {
        setOrderBook(bookRes.value);
      }
    });

    return () => {
      cancelled = true;
    };
  }, [exchangeId, marketType, pair, interval, enableOrderBook, reconnectToken]);

  // 2. Direct Exchange WebSocket Trade + Kline + Order Book Stream
  useEffect(() => {
    let closed = false;
    let sockets: WebSocket[] = [];
    let pingTimer = 0;
    let reconnectTimer = 0;
    let retries = 0;

    // MEXC Futures REST/WS is edge-blocked on some networks; reflect honestly
    if (exchangeId === 'mexc' && marketType === 'futures') {
      setWsState('offline');
      setStaleWarning(
        'MEXC USDT Perpetual Futures streams are currently unavailable (HTTP 403 restriction). Select Binance, Bybit, or OKX for live Futures or use MEXC Spot.',
      );
      return;
    }

    const cleanPair = pair.toUpperCase().replace(/-SWAP$/i, '').replace(/[-_]/g, '');
    const lowerPair = cleanPair.toLowerCase();
    const okxInst = normalizeOkxInst(pair, marketType);
    const limitMs = Math.max(staleThresholdSeconds, 45) * 1000;

    const cleanupSockets = () => {
      window.clearInterval(pingTimer);
      window.clearTimeout(reconnectTimer);
      sockets.forEach((s) => {
        try {
          s.close();
        } catch {
          // ignore
        }
      });
      sockets = [];
    };

    const scheduleReconnect = (reason: string) => {
      if (closed) return;
      cleanupSockets();
      retries += 1;
      setWsState(retries > 5 ? 'offline' : 'reconnecting');
      setStaleWarning(`WebSocket disconnected (${reason}). Reconnecting attempt #${retries}...`);
      const delay = Math.min(1000 * 2 ** Math.min(retries, 4), 20_000);
      reconnectTimer = window.setTimeout(connect, delay);
    };

    const connect = () => {
      if (closed) return;
      setWsState(retries > 0 ? 'reconnecting' : 'connecting');
      lastWsMessageMsRef.current = Date.now();

      try {
        if (exchangeId === 'binance') {
          const baseWs =
            marketType === 'spot'
              ? 'wss://stream.binance.com:9443/stream'
              : 'wss://fstream.binance.com/stream';
          const tradeStream = marketType === 'spot' ? `${lowerPair}@trade` : `${lowerPair}@aggTrade`;
          const streams = [
            tradeStream,
            `${lowerPair}@kline_${BINANCE_IV_MAP[interval]}`,
            ...(enableOrderBook ? [`${lowerPair}@depth20@100ms`] : []),
          ].join('/');

          const ws = new WebSocket(`${baseWs}?streams=${streams}`);
          sockets.push(ws);

          ws.onopen = () => {
            retries = 0;
            lastWsMessageMsRef.current = Date.now();
            setWsState('connected');
            setStaleWarning(null);
          };

          ws.onmessage = (ev) => {
            try {
              const pkt = JSON.parse(ev.data) as { stream?: string; data?: any };
              const d = pkt.data;
              if (!d) return;

              if (d.e === 'trade' || d.e === 'aggTrade') {
                applyTradeTick(Number(d.p), Number(d.q), d.m ? 'sell' : 'buy', Number(d.T || d.E));
              } else if (d.e === 'kline' && d.k) {
                const k = d.k;
                applyKlineBar({
                  time: Math.floor(Number(k.t) / 1000),
                  open: Number(k.o),
                  high: Number(k.h),
                  low: Number(k.l),
                  close: Number(k.c),
                  volume: Number(k.v),
                });
              } else if (Array.isArray(d.bids) || Array.isArray(d.b)) {
                const rawBids = (d.bids || d.b || []) as Array<[string, string]>;
                const rawAsks = (d.asks || d.a || []) as Array<[string, string]>;
                const mapLvl = (rows: Array<[string, string]>): OrderBookLevel[] =>
                  rows
                    .map(([p, q]) => {
                      const pr = Number(p);
                      const sz = Number(q);
                      return { price: pr, size: sz, notionalUsd: pr * sz };
                    })
                    .filter((l) => l.size > 0);
                pendingBookRef.current = {
                  exchange: 'Binance',
                  exchangeId: 'binance',
                  marketType,
                  pair: cleanPair,
                  source:
                    marketType === 'spot' ? 'Binance Spot WS Depth' : 'Binance Futures WS Depth',
                  isLiveWs: true,
                  updatedAt: new Date().toISOString(),
                  bids: mapLvl(rawBids),
                  asks: mapLvl(rawAsks),
                };
                scheduleFlush();
              }
            } catch {
              // ignore
            }
          };

          ws.onerror = () => ws.close();
          ws.onclose = () => scheduleReconnect('Binance WS closed');
        } else if (exchangeId === 'bybit') {
          const cat = marketType === 'spot' ? 'spot' : 'linear';
          const ws = new WebSocket(`wss://stream.bybit.com/v5/public/${cat}`);
          sockets.push(ws);

          ws.onopen = () => {
            retries = 0;
            lastWsMessageMsRef.current = Date.now();
            setWsState('connected');
            setStaleWarning(null);
            const topics = [`publicTrade.${cleanPair}`, `kline.${BYBIT_IV_MAP[interval]}.${cleanPair}`];
            if (enableOrderBook) topics.push(`orderbook.50.${cleanPair}`);
            ws.send(JSON.stringify({ op: 'subscribe', args: topics }));
          };

          ws.onmessage = (ev) => {
            try {
              const msg = JSON.parse(ev.data) as { topic?: string; op?: string; ret_msg?: string; data?: any };
              if (msg.op === 'pong' || msg.ret_msg === 'pong') {
                lastWsMessageMsRef.current = Date.now();
                return;
              }
              if (!msg.topic || !msg.data) return;

              if (msg.topic.startsWith('publicTrade.') && Array.isArray(msg.data)) {
                for (const tr of msg.data) {
                  applyTradeTick(
                    Number(tr.p),
                    Number(tr.v),
                    tr.S === 'Sell' ? 'sell' : 'buy',
                    Number(tr.T || Date.now()),
                  );
                }
              } else if (msg.topic.startsWith('kline.') && Array.isArray(msg.data)) {
                const k = msg.data[msg.data.length - 1];
                if (k) {
                  applyKlineBar({
                    time: Math.floor(Number(k.start) / 1000),
                    open: Number(k.open),
                    high: Number(k.high),
                    low: Number(k.low),
                    close: Number(k.close),
                    volume: Number(k.volume),
                  });
                }
              } else if (msg.topic.startsWith('orderbook.') && msg.data.b && msg.data.a) {
                lastWsMessageMsRef.current = Date.now();
                const mapLvl = (rows: Array<[string, string]>): OrderBookLevel[] =>
                  rows
                    .slice(0, 25)
                    .map(([p, q]) => {
                      const pr = Number(p);
                      const sz = Number(q);
                      return { price: pr, size: sz, notionalUsd: pr * sz };
                    })
                    .filter((l) => l.size > 0);
                if (msg.data.b.length > 0 && msg.data.a.length > 0) {
                  pendingBookRef.current = {
                    exchange: 'Bybit',
                    exchangeId: 'bybit',
                    marketType,
                    pair: cleanPair,
                    source: `Bybit ${cat === 'spot' ? 'Spot' : 'Linear'} WS Orderbook`,
                    isLiveWs: true,
                    updatedAt: new Date().toISOString(),
                    bids: mapLvl(msg.data.b),
                    asks: mapLvl(msg.data.a),
                  };
                  scheduleFlush();
                }
              }
            } catch {
              // ignore
            }
          };

          pingTimer = window.setInterval(() => {
            if (ws.readyState === WebSocket.OPEN) ws.send(JSON.stringify({ op: 'ping' }));
          }, 18000);
          ws.onerror = () => ws.close();
          ws.onclose = () => scheduleReconnect('Bybit WS closed');
        } else if (exchangeId === 'okx') {
          const wsPub = new WebSocket('wss://ws.okx.com/ws/v5/public');
          const wsBiz = new WebSocket('wss://ws.okx.com/ws/v5/business');
          sockets.push(wsPub, wsBiz);

          wsPub.onopen = () => {
            retries = 0;
            lastWsMessageMsRef.current = Date.now();
            setWsState('connected');
            setStaleWarning(null);
            const args: Array<{ channel: string; instId: string }> = [
              { channel: 'trades', instId: okxInst },
            ];
            if (enableOrderBook) args.push({ channel: 'books5', instId: okxInst });
            wsPub.send(JSON.stringify({ op: 'subscribe', args }));
          };

          wsBiz.onopen = () => {
            wsBiz.send(
              JSON.stringify({
                op: 'subscribe',
                args: [{ channel: `candle${OKX_IV_MAP[interval]}`, instId: okxInst }],
              }),
            );
          };

          wsPub.onmessage = (ev) => {
            lastWsMessageMsRef.current = Date.now();
            if (ev.data === 'pong') return;
            try {
              const msg = JSON.parse(ev.data) as { arg?: { channel?: string }; data?: any[] };
              if (msg.arg?.channel === 'trades' && Array.isArray(msg.data)) {
                for (const tr of msg.data) {
                  applyTradeTick(
                    Number(tr.px),
                    Number(tr.sz),
                    tr.side === 'sell' ? 'sell' : 'buy',
                    Number(tr.ts || Date.now()),
                  );
                }
              } else if (msg.arg?.channel === 'books5' && Array.isArray(msg.data) && msg.data[0]) {
                const bk = msg.data[0];
                const mapLvl = (rows: Array<[string, string]>): OrderBookLevel[] =>
                  rows
                    .map(([p, q]) => {
                      const pr = Number(p);
                      const sz = Number(q);
                      return { price: pr, size: sz, notionalUsd: pr * sz };
                    })
                    .filter((l) => l.size > 0);
                pendingBookRef.current = {
                  exchange: 'OKX',
                  exchangeId: 'okx',
                  marketType,
                  pair: okxInst,
                  source: `OKX ${marketType === 'spot' ? 'Spot' : 'SWAP'} WS Orderbook`,
                  isLiveWs: true,
                  updatedAt: new Date().toISOString(),
                  bids: mapLvl(bk.bids || []),
                  asks: mapLvl(bk.asks || []),
                };
                scheduleFlush();
              }
            } catch {
              // ignore
            }
          };

          wsBiz.onmessage = (ev) => {
            lastWsMessageMsRef.current = Date.now();
            if (ev.data === 'pong') return;
            try {
              const msg = JSON.parse(ev.data) as { arg?: { channel?: string }; data?: string[][] };
              if (msg.arg?.channel?.startsWith('candle') && Array.isArray(msg.data) && msg.data[0]) {
                const r = msg.data[0];
                applyKlineBar({
                  time: Math.floor(Number(r[0]) / 1000),
                  open: Number(r[1]),
                  high: Number(r[2]),
                  low: Number(r[3]),
                  close: Number(r[4]),
                  volume: Number(r[5]),
                });
              }
            } catch {
              // ignore
            }
          };

          pingTimer = window.setInterval(() => {
            if (wsPub.readyState === WebSocket.OPEN) wsPub.send('ping');
            if (wsBiz.readyState === WebSocket.OPEN) wsBiz.send('ping');
          }, 22000);

          wsPub.onerror = () => wsPub.close();
          wsPub.onclose = () => scheduleReconnect('OKX WS closed');
        } else {
          // MEXC Spot 100ms Protobuf trade stream
          const ws = new WebSocket('wss://wbs-api.mexc.com/ws');
          sockets.push(ws);

          ws.onopen = () => {
            retries = 0;
            lastWsMessageMsRef.current = Date.now();
            setWsState('connected');
            setStaleWarning(null);
            ws.send(
              JSON.stringify({
                method: 'SUBSCRIPTION',
                params: [`spot@public.aggre.deals.v3.api.pb@100ms@${cleanPair}`],
              }),
            );
          };

          ws.onmessage = async (ev) => {
            lastWsMessageMsRef.current = Date.now();
            if (typeof ev.data === 'string') return;
            try {
              const buf =
                ev.data instanceof Blob
                  ? new Uint8Array(await ev.data.arrayBuffer())
                  : ev.data instanceof ArrayBuffer
                    ? new Uint8Array(ev.data)
                    : null;
              if (!buf) return;
              const decoded = decodeMexcAggreDeals(buf);
              for (const deal of decoded.deals) {
                applyTradeTick(deal.price, deal.qty, deal.side, deal.time);
              }
            } catch {
              // ignore
            }
          };

          pingTimer = window.setInterval(() => {
            if (ws.readyState === WebSocket.OPEN) ws.send(JSON.stringify({ method: 'PING' }));
          }, 18000);
          ws.onerror = () => ws.close();
          ws.onclose = () => scheduleReconnect('MEXC WS closed');
        }
      } catch (err) {
        scheduleReconnect(err instanceof Error ? err.message : 'WS error');
      }
    };

    connect();

    // Watchdog timer for stale stream detection (no trades or kline ticks within staleThresholdSeconds)
    const staleChecker = window.setInterval(() => {
      if (closed) return;
      const elapsed = Date.now() - lastWsMessageMsRef.current;
      if (elapsed > limitMs) {
        setWsState((curr) => (curr === 'connected' ? 'stale' : curr));
        setStaleWarning(
          `No live trade ticks received from ${exchangeId.toUpperCase()} for ${Math.round(
            elapsed / 1000,
          )}s. Market stream may be quiet or throttled.`,
        );
      }
    }, 3000);

    return () => {
      closed = true;
      window.clearInterval(staleChecker);
      if (rafScheduledRef.current !== null) {
        window.cancelAnimationFrame(rafScheduledRef.current);
        rafScheduledRef.current = null;
      }
      cleanupSockets();
    };
  }, [
    exchangeId,
    marketType,
    pair,
    interval,
    enableOrderBook,
    staleThresholdSeconds,
    reconnectToken,
    applyTradeTick,
    applyKlineBar,
    scheduleFlush,
  ]);

  return {
    candles,
    orderBook,
    livePrice,
    priceDir,
    lastTrade,
    sourceLabel,
    wsState,
    lastUpdateIso,
    loading,
    error,
    staleWarning,
    reconnectCount,
    reconnect,
  };
}
