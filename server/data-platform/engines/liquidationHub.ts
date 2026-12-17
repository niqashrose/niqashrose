import WebSocket from 'ws';
import type {
  DataViewExchange,
  LiquidationEvent,
  LiquidationStats,
} from '../../../src/types/dataView.ts';
import { getMarketStorage } from '../storage/marketStorage.ts';
import { evaluateLiquidationAlerts } from './alertEngine.ts';

const MAX_RECENT_LIQS = 300;
const recentLiquidations: LiquidationEvent[] = [];
const seenIds = new Set<string>();
const okxContractValCache = new Map<string, number>();

const streamStates: Record<'binance' | 'bybit' | 'okx', string> = {
  binance: 'connecting',
  bybit: 'connecting',
  okx: 'connecting',
};

let started = false;
const cleanups: Array<() => void> = [];

function recordLiquidation(ev: LiquidationEvent): void {
  if (!Number.isFinite(ev.price) || ev.price <= 0 || !Number.isFinite(ev.usdValue) || ev.usdValue <= 0) {
    return;
  }
  if (seenIds.has(ev.id)) return;
  seenIds.add(ev.id);
  if (seenIds.size > 2000) {
    const first = seenIds.values().next().value;
    if (first) seenIds.delete(first);
  }

  recentLiquidations.unshift(ev);
  if (recentLiquidations.length > MAX_RECENT_LIQS) {
    recentLiquidations.length = MAX_RECENT_LIQS;
  }

  try {
    getMarketStorage().saveLiquidationEvent(ev);
    evaluateLiquidationAlerts(ev);
  } catch {
    // non-fatal storage error
  }
}

async function seedOkxLiquidationHistory(): Promise<void> {
  try {
    // Cache SWAP ctVal so OKX liquidation sizes convert accurately to base coins
    const instResp = await fetch('https://www.okx.com/api/v5/public/instruments?instType=SWAP', {
      signal: AbortSignal.timeout(7000),
    });
    if (instResp.ok) {
      const instJson = (await instResp.json()) as {
        data?: Array<{ instId: string; ctVal?: string; settleCcy?: string }>;
      };
      for (const row of instJson.data || []) {
        if (row.settleCcy === 'USDT' && row.ctVal) {
          const val = Number(row.ctVal);
          if (Number.isFinite(val) && val > 0) okxContractValCache.set(row.instId, val);
        }
      }
    }

    const underlyings = ['BTC-USDT', 'ETH-USDT', 'SOL-USDT'];
    await Promise.allSettled(
      underlyings.map(async (uly) => {
        const resp = await fetch(
          `https://www.okx.com/api/v5/public/liquidation-orders?instType=SWAP&uly=${encodeURIComponent(uly)}&state=filled`,
          { signal: AbortSignal.timeout(6000) },
        );
        if (!resp.ok) return;
        const json = (await resp.json()) as {
          data?: Array<{
            instId?: string;
            details?: Array<{
              side?: string;
              posSide?: string;
              bkPx?: string;
              sz?: string;
              ts?: string;
            }>;
          }>;
        };
        for (const blk of json.data || []) {
          const instId = blk.instId || `${uly}-SWAP`;
          const canonical = `${instId.split('-')[0]}USDT`;
          const ctVal = okxContractValCache.get(instId) || (instId.startsWith('BTC') ? 0.01 : 0.1);
          for (const d of (blk.details || []).slice(0, 15)) {
            const price = Number(d.bkPx || 0);
            const rawSz = Number(d.sz || 0);
            const baseQty = rawSz * ctVal;
            const usdValue = baseQty * price;
            const ts = Number(d.ts || Date.now());
            // OKX: posSide 'long' or liquidation sell order means a LONG was liquidated
            const side: 'long' | 'short' =
              d.posSide === 'long' || d.side === 'sell' ? 'long' : 'short';
            recordLiquidation({
              id: `okx-rest-${instId}-${ts}-${price}-${rawSz}`,
              exchange: 'okx',
              symbol: canonical,
              side,
              price,
              baseQty,
              usdValue,
              timestamp: ts,
              source: 'rest_history',
              isWhale: usdValue >= 100_000,
            });
          }
        }
      }),
    );
  } catch {
    // non-fatal
  }
}

function connectBinanceForceOrderWs(): () => void {
  let ws: WebSocket | null = null;
  let closed = false;
  let retries = 0;
  let timer: ReturnType<typeof setTimeout> | null = null;

  const open = () => {
    if (closed) return;
    streamStates.binance = retries > 0 ? 'reconnecting' : 'connecting';
    ws = new WebSocket('wss://fstream.binance.com/ws/!forceOrder@arr');
    ws.on('open', () => {
      retries = 0;
      streamStates.binance = 'connected';
    });
    ws.on('message', (raw) => {
      streamStates.binance = 'connected';
      try {
        const msg = JSON.parse(String(raw)) as {
          e?: string;
          E?: number;
          o?: {
            s?: string;
            S?: 'BUY' | 'SELL'; // SELL = long forced liquidation, BUY = short forced liquidation
            q?: string;
            z?: string;
            ap?: string;
            p?: string;
            T?: number;
          };
        };
        const o = msg.o;
        if (!o?.s || !o.s.endsWith('USDT')) return;
        const price = Number(o.ap || o.p || 0);
        const baseQty = Number(o.z || o.q || 0);
        const usdValue = baseQty * price;
        const ts = Number(o.T || msg.E || Date.now());
        const side: 'long' | 'short' = o.S === 'SELL' ? 'long' : 'short';
        recordLiquidation({
          id: `bin-liq-${o.s}-${ts}-${price}-${baseQty}`,
          exchange: 'binance',
          symbol: o.s,
          side,
          price,
          baseQty,
          usdValue,
          timestamp: ts,
          source: 'live_ws',
          isWhale: usdValue >= 100_000,
        });
      } catch {
        // ignore malformed packet
      }
    });
    ws.on('error', () => {
      try {
        ws?.close();
      } catch {
        // ignore
      }
    });
    ws.on('close', () => {
      if (closed) return;
      retries += 1;
      streamStates.binance = retries > 6 ? 'offline' : 'reconnecting';
      timer = setTimeout(open, Math.min(1500 * 2 ** Math.min(retries, 4), 20_000));
    });
  };

  open();
  return () => {
    closed = true;
    if (timer) clearTimeout(timer);
    try {
      ws?.terminate();
    } catch {
      // ignore
    }
  };
}

function connectBybitLiquidationWs(): () => void {
  const topSyms = [
    'BTCUSDT',
    'ETHUSDT',
    'SOLUSDT',
    'XRPUSDT',
    'DOGEUSDT',
    'BNBUSDT',
    'ADAUSDT',
    'AVAXUSDT',
    'SUIUSDT',
    'LINKUSDT',
  ];
  let ws: WebSocket | null = null;
  let closed = false;
  let retries = 0;
  let timer: ReturnType<typeof setTimeout> | null = null;
  let pingTimer: ReturnType<typeof setInterval> | null = null;

  const open = () => {
    if (closed) return;
    streamStates.bybit = retries > 0 ? 'reconnecting' : 'connecting';
    ws = new WebSocket('wss://stream.bybit.com/v5/public/linear');
    ws.on('open', () => {
      retries = 0;
      streamStates.bybit = 'connected';
      ws?.send(
        JSON.stringify({
          op: 'subscribe',
          args: topSyms.map((s) => `allLiquidation.${s}`),
        }),
      );
    });
    ws.on('message', (raw) => {
      streamStates.bybit = 'connected';
      try {
        const msg = JSON.parse(String(raw)) as {
          topic?: string;
          data?:
            | Array<{
                T?: number;
                s?: string;
                S?: 'Buy' | 'Sell';
                v?: string;
                p?: string;
              }>
            | {
                T?: number;
                s?: string;
                S?: 'Buy' | 'Sell';
                v?: string;
                p?: string;
              };
        };
        if (!msg.topic?.startsWith('allLiquidation') || !msg.data) return;
        const rows = Array.isArray(msg.data) ? msg.data : [msg.data];
        for (const r of rows) {
          if (!r.s) continue;
          const price = Number(r.p || 0);
          const baseQty = Number(r.v || 0);
          const usdValue = baseQty * price;
          const ts = Number(r.T || Date.now());
          // Bybit allLiquidation S: 'Buy' = short liquidation buy cover, 'Sell' = long liquidation sell
          const side: 'long' | 'short' = r.S === 'Sell' ? 'long' : 'short';
          recordLiquidation({
            id: `byb-liq-${r.s}-${ts}-${price}-${baseQty}`,
            exchange: 'bybit',
            symbol: r.s,
            side,
            price,
            baseQty,
            usdValue,
            timestamp: ts,
            source: 'live_ws',
            isWhale: usdValue >= 100_000,
          });
        }
      } catch {
        // ignore
      }
    });
    ws.on('error', () => {
      try {
        ws?.close();
      } catch {
        // ignore
      }
    });
    ws.on('close', () => {
      if (closed) return;
      retries += 1;
      streamStates.bybit = retries > 6 ? 'offline' : 'reconnecting';
      timer = setTimeout(open, Math.min(1800 * 2 ** Math.min(retries, 4), 20_000));
    });
  };

  open();
  pingTimer = setInterval(() => {
    if (ws?.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify({ op: 'ping' }));
    }
  }, 20_000);

  return () => {
    closed = true;
    if (timer) clearTimeout(timer);
    if (pingTimer) clearInterval(pingTimer);
    try {
      ws?.terminate();
    } catch {
      // ignore
    }
  };
}

function connectOkxLiquidationWs(): () => void {
  let ws: WebSocket | null = null;
  let closed = false;
  let retries = 0;
  let timer: ReturnType<typeof setTimeout> | null = null;
  let pingTimer: ReturnType<typeof setInterval> | null = null;

  const open = () => {
    if (closed) return;
    streamStates.okx = retries > 0 ? 'reconnecting' : 'connecting';
    ws = new WebSocket('wss://ws.okx.com:8443/ws/v5/public');
    ws.on('open', () => {
      retries = 0;
      streamStates.okx = 'connected';
      ws?.send(
        JSON.stringify({
          op: 'subscribe',
          args: [{ channel: 'liquidation-orders', instType: 'SWAP' }],
        }),
      );
    });
    ws.on('message', (raw) => {
      streamStates.okx = 'connected';
      const txt = String(raw);
      if (txt === 'pong') return;
      try {
        const msg = JSON.parse(txt) as {
          arg?: { channel?: string };
          data?: Array<{
            instId?: string;
            details?: Array<{
              side?: string;
              posSide?: string;
              bkPx?: string;
              sz?: string;
              ts?: string;
            }>;
          }>;
        };
        if (msg.arg?.channel !== 'liquidation-orders' || !Array.isArray(msg.data)) return;
        for (const blk of msg.data) {
          const instId = blk.instId || '';
          if (!instId.endsWith('-USDT-SWAP')) continue;
          const canonical = `${instId.split('-')[0]}USDT`;
          const ctVal = okxContractValCache.get(instId) || (instId.startsWith('BTC') ? 0.01 : 0.1);
          for (const d of blk.details || []) {
            const price = Number(d.bkPx || 0);
            const rawSz = Number(d.sz || 0);
            const baseQty = rawSz * ctVal;
            const usdValue = baseQty * price;
            const ts = Number(d.ts || Date.now());
            const side: 'long' | 'short' =
              d.posSide === 'long' || d.side === 'sell' ? 'long' : 'short';
            recordLiquidation({
              id: `okx-liq-${instId}-${ts}-${price}-${rawSz}`,
              exchange: 'okx',
              symbol: canonical,
              side,
              price,
              baseQty,
              usdValue,
              timestamp: ts,
              source: 'live_ws',
              isWhale: usdValue >= 100_000,
            });
          }
        }
      } catch {
        // ignore
      }
    });
    ws.on('error', () => {
      try {
        ws?.close();
      } catch {
        // ignore
      }
    });
    ws.on('close', () => {
      if (closed) return;
      retries += 1;
      streamStates.okx = retries > 6 ? 'offline' : 'reconnecting';
      timer = setTimeout(open, Math.min(1800 * 2 ** Math.min(retries, 4), 20_000));
    });
  };

  open();
  pingTimer = setInterval(() => {
    if (ws?.readyState === WebSocket.OPEN) {
      ws.send('ping');
    }
  }, 22_000);

  return () => {
    closed = true;
    if (timer) clearTimeout(timer);
    if (pingTimer) clearInterval(pingTimer);
    try {
      ws?.terminate();
    } catch {
      // ignore
    }
  };
}

export function startLiquidationHub(): void {
  if (started) return;
  started = true;

  // Hydrate recent persisted liquidations from SQLite first
  try {
    const stored = getMarketStorage().getRecentLiquidations('ALL', 'all', 120);
    for (const ev of stored) {
      if (!seenIds.has(ev.id)) {
        seenIds.add(ev.id);
        recentLiquidations.push(ev);
      }
    }
  } catch {
    // non-fatal
  }

  void seedOkxLiquidationHistory();
  cleanups.push(connectBinanceForceOrderWs());
  cleanups.push(connectBybitLiquidationWs());
  cleanups.push(connectOkxLiquidationWs());
}

export function stopLiquidationHub(): void {
  started = false;
  while (cleanups.length > 0) {
    const fn = cleanups.pop();
    try {
      fn?.();
    } catch {
      // ignore
    }
  }
}

export function getLiquidationsFeed(
  symbol = 'ALL',
  exchange = 'all',
  limit = 100,
): { events: LiquidationEvent[]; stats: LiquidationStats } {
  if (!started) {
    startLiquidationHub();
  }

  const dbEvents = getMarketStorage().getRecentLiquidations(symbol, exchange, limit);
  const mergedMap = new Map<string, LiquidationEvent>();
  for (const ev of recentLiquidations) {
    if (symbol !== 'ALL' && ev.symbol !== symbol) continue;
    if (exchange !== 'all' && ev.exchange !== exchange) continue;
    mergedMap.set(ev.id, ev);
  }
  for (const ev of dbEvents) {
    if (!mergedMap.has(ev.id)) mergedMap.set(ev.id, ev);
  }

  const events = Array.from(mergedMap.values())
    .sort((a, b) => b.timestamp - a.timestamp)
    .slice(0, limit);

  const byExchange: Record<DataViewExchange, { count: number; totalUsd: number; longUsd: number; shortUsd: number }> = {
    binance: { count: 0, totalUsd: 0, longUsd: 0, shortUsd: 0 },
    bybit: { count: 0, totalUsd: 0, longUsd: 0, shortUsd: 0 },
    okx: { count: 0, totalUsd: 0, longUsd: 0, shortUsd: 0 },
    mexc: { count: 0, totalUsd: 0, longUsd: 0, shortUsd: 0 },
    bitget: { count: 0, totalUsd: 0, longUsd: 0, shortUsd: 0 },
  };

  let totalUsd = 0;
  let longLiquidatedUsd = 0;
  let shortLiquidatedUsd = 0;
  let largestEvent: LiquidationEvent | null = null;

  for (const ev of events) {
    totalUsd += ev.usdValue;
    if (ev.side === 'long') longLiquidatedUsd += ev.usdValue;
    else shortLiquidatedUsd += ev.usdValue;
    const b = byExchange[ev.exchange];
    if (b) {
      b.count += 1;
      b.totalUsd += ev.usdValue;
      if (ev.side === 'long') b.longUsd += ev.usdValue;
      else b.shortUsd += ev.usdValue;
    }
    if (!largestEvent || ev.usdValue > largestEvent.usdValue) {
      largestEvent = ev;
    }
  }

  return {
    events,
    stats: {
      windowLabel: `Latest ${events.length} Verified Forced Liquidations`,
      totalUsd,
      longLiquidatedUsd,
      shortLiquidatedUsd,
      eventCount: events.length,
      largestEvent,
      byExchange,
      streamStatus: { ...streamStates },
    },
  };
}
