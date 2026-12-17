import type { Request, Response } from 'express';
import type { ExchangeId, MarketTickerItem, WsConnectionState } from '../src/types/market.ts';

type TickerPatch = Partial<MarketTickerItem>;

interface LiveOverlayEntry extends TickerPatch {
  _ts: number;
}

export interface ServerStreamStatusSnapshot {
  binanceSpot: WsConnectionState;
  binanceFutures: WsConnectionState;
  bybit: WsConnectionState;
  okx: WsConnectionState;
  mexcSpot: WsConnectionState;
  lastMessageAt: string | null;
  staleStreams: string[];
}

const MAX_OVERLAY_ENTRIES = 2500;
const OVERLAY_TTL_MS = 5 * 60_000;
const FLUSH_INTERVAL_MS = 250;
const STALE_STREAM_MS = 35_000;

const overlayMap = new Map<string, LiveOverlayEntry>();
const pendingBroadcast = new Map<string, TickerPatch>();
const sseClients = new Set<Response>();

const streamState: Record<'binanceSpot' | 'binanceFutures' | 'bybit' | 'okx' | 'mexcSpot', WsConnectionState> = {
  binanceSpot: 'connecting',
  binanceFutures: 'connecting',
  bybit: 'connecting',
  okx: 'connecting',
  mexcSpot: 'connecting',
};

const streamLastActivity: Record<'binanceSpot' | 'binanceFutures' | 'bybit' | 'okx' | 'mexcSpot', number> = {
  binanceSpot: 0,
  binanceFutures: 0,
  bybit: 0,
  okx: 0,
  mexcSpot: 0,
};

let lastMessageIso: string | null = null;
let started = false;
let shuttingDown = false;
let flushTimer: ReturnType<typeof setInterval> | null = null;
let pruneTimer: ReturnType<typeof setInterval> | null = null;
let dynamicRefreshTimer: ReturnType<typeof setInterval> | null = null;

const cleanups: Array<() => void> = [];

let activeBybitPairs: { spot: string[]; futures: string[] } = {
  spot: ['BTCUSDT', 'ETHUSDT', 'SOLUSDT', 'BNBUSDT', 'XRPUSDT', 'DOGEUSDT', 'ADAUSDT', 'AVAXUSDT', 'LINKUSDT', 'SUIUSDT'],
  futures: ['BTCUSDT', 'ETHUSDT', 'SOLUSDT', 'BNBUSDT', 'XRPUSDT', 'DOGEUSDT', 'ADAUSDT', 'AVAXUSDT', 'LINKUSDT', 'SUIUSDT', 'PEPEUSDT', 'WIFUSDT', 'OPUSDT', 'ARBUSDT', 'NEARUSDT'],
};

let activeOkxInsts: { spot: string[]; futures: string[] } = {
  spot: ['BTC-USDT', 'ETH-USDT', 'SOL-USDT', 'XRP-USDT', 'DOGE-USDT', 'ADA-USDT', 'AVAX-USDT', 'LINK-USDT', 'SUI-USDT'],
  futures: ['BTC-USDT-SWAP', 'ETH-USDT-SWAP', 'SOL-USDT-SWAP', 'XRP-USDT-SWAP', 'DOGE-USDT-SWAP', 'ADA-USDT-SWAP', 'AVAX-USDT-SWAP', 'LINK-USDT-SWAP', 'SUI-USDT-SWAP', 'PEPE-USDT-SWAP'],
};

let dynamicSymbolsProvider: (() => Promise<void>) | null = null;

export function setHubDynamicSymbolsProvider(fn: () => Promise<void>): void {
  dynamicSymbolsProvider = fn;
}

export function updateHubDynamicSymbols(
  exchange: Extract<ExchangeId, 'bybit' | 'okx'>,
  spotPairs: string[],
  futuresPairs: string[],
): void {
  if (exchange === 'bybit') {
    const nextSpot = spotPairs.slice(0, 20);
    const nextFut = futuresPairs.slice(0, 60);
    if (nextSpot.length > 0) activeBybitPairs.spot = nextSpot;
    if (nextFut.length > 0) activeBybitPairs.futures = nextFut;
  } else if (exchange === 'okx') {
    const nextSpot = spotPairs.slice(0, 20);
    const nextFut = futuresPairs.slice(0, 60);
    if (nextSpot.length > 0) activeOkxInsts.spot = nextSpot;
    if (nextFut.length > 0) activeOkxInsts.futures = nextFut;
  }
}

export function markMexcRestHealthy(): void {
  streamLastActivity.mexcSpot = Date.now();
  streamState.mexcSpot = 'connected';
}

function recordPatch(id: string, patch: TickerPatch): void {
  const now = Date.now();
  const prev = overlayMap.get(id);
  const merged: LiveOverlayEntry = prev ? { ...prev, ...patch, _ts: now } : { ...patch, _ts: now };
  overlayMap.set(id, merged);

  const prevPending = pendingBroadcast.get(id);
  pendingBroadcast.set(id, prevPending ? { ...prevPending, ...patch } : { ...patch });
  lastMessageIso = merged.updatedAt || new Date(now).toISOString();
}

export function applyLiveOverlay(items: MarketTickerItem[]): MarketTickerItem[] {
  if (overlayMap.size === 0 || items.length === 0) return items;
  const now = Date.now();
  let anyChanged = false;
  const next = items.map((item) => {
    const ov = overlayMap.get(item.id);
    if (!ov || now - ov._ts > OVERLAY_TTL_MS) return item;
    anyChanged = true;
    return {
      ...item,
      ...(ov.lastPrice !== undefined && Number.isFinite(ov.lastPrice) && ov.lastPrice > 0
        ? { lastPrice: ov.lastPrice }
        : {}),
      ...(ov.change24h !== undefined && Number.isFinite(ov.change24h) ? { change24h: ov.change24h } : {}),
      ...(ov.high24h !== undefined ? { high24h: ov.high24h } : {}),
      ...(ov.low24h !== undefined ? { low24h: ov.low24h } : {}),
      ...(ov.volume24hUsd !== undefined && Number.isFinite(ov.volume24hUsd)
        ? { volume24hUsd: ov.volume24hUsd }
        : {}),
      ...(ov.bidPrice !== undefined ? { bidPrice: ov.bidPrice } : {}),
      ...(ov.askPrice !== undefined ? { askPrice: ov.askPrice } : {}),
      ...(ov.markPrice !== undefined ? { markPrice: ov.markPrice } : {}),
      ...(ov.indexPrice !== undefined ? { indexPrice: ov.indexPrice } : {}),
      ...(ov.fundingRate !== undefined ? { fundingRate: ov.fundingRate } : {}),
      ...(ov.nextFundingTime !== undefined ? { nextFundingTime: ov.nextFundingTime } : {}),
      ...(ov.openInterestUsd !== undefined ? { openInterestUsd: ov.openInterestUsd } : {}),
      ...(ov.updatedAt ? { updatedAt: ov.updatedAt } : {}),
      isLiveWs: true,
    };
  });
  return anyChanged ? next : items;
}

export function getLiveStreamStatus(): ServerStreamStatusSnapshot {
  const now = Date.now();
  const stale: string[] = [];
  const labelMap: Array<[keyof typeof streamState, string]> = [
    ['binanceSpot', 'Binance Spot'],
    ['binanceFutures', 'Binance Futures'],
    ['bybit', 'Bybit WS'],
    ['okx', 'OKX WS'],
    ['mexcSpot', 'MEXC Spot'],
  ];

  const snapshot: ServerStreamStatusSnapshot = {
    binanceSpot: streamState.binanceSpot,
    binanceFutures: streamState.binanceFutures,
    bybit: streamState.bybit,
    okx: streamState.okx,
    mexcSpot: streamState.mexcSpot,
    lastMessageAt: lastMessageIso,
    staleStreams: stale,
  };

  for (const [k, label] of labelMap) {
    // mexcSpot uses fast server REST polling rather than client proto stream; only flag if connected socket stalls
    if (k === 'mexcSpot') continue;
    const last = streamLastActivity[k];
    if (last > 0 && now - last > STALE_STREAM_MS && snapshot[k] === 'connected') {
      snapshot[k] = 'stale';
      stale.push(label);
    } else if (snapshot[k] === 'stale') {
      stale.push(label);
    }
  }
  return snapshot;
}

function broadcastEvent(event: string, data: unknown): void {
  if (sseClients.size === 0) return;
  const payload = `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`;
  for (const client of sseClients) {
    try {
      client.write(payload);
    } catch {
      sseClients.delete(client);
    }
  }
}

function connectBinanceSpot(): () => void {
  let ws: WebSocket | null = null;
  let closed = false;
  let retries = 0;
  let timer: ReturnType<typeof setTimeout> | null = null;

  const open = () => {
    if (closed || shuttingDown || typeof WebSocket === 'undefined') return;
    streamState.binanceSpot = retries > 0 ? 'reconnecting' : 'connecting';
    try {
      ws = new WebSocket('wss://stream.binance.com:9443/ws/!ticker@arr');
    } catch {
      streamState.binanceSpot = 'offline';
      return;
    }

    ws.onopen = () => {
      retries = 0;
      streamLastActivity.binanceSpot = Date.now();
      streamState.binanceSpot = 'connected';
    };

    ws.onmessage = (ev) => {
      streamLastActivity.binanceSpot = Date.now();
      streamState.binanceSpot = 'connected';
      try {
        const arr = JSON.parse(String(ev.data)) as Array<{
          s: string;
          c: string;
          P: string;
          h: string;
          l: string;
          q: string;
          b: string;
          a: string;
        }>;
        if (!Array.isArray(arr)) return;
        const nowIso = new Date().toISOString();
        for (let i = 0; i < arr.length; i++) {
          const t = arr[i];
          if (!t.s || !t.s.endsWith('USDT')) continue;
          const lp = Number(t.c);
          if (!Number.isFinite(lp) || lp <= 0) continue;
          recordPatch(`binance:spot:${t.s}`, {
            lastPrice: lp,
            change24h: Number(t.P),
            high24h: Number(t.h),
            low24h: Number(t.l),
            volume24hUsd: Number(t.q),
            bidPrice: Number(t.b),
            askPrice: Number(t.a),
            updatedAt: nowIso,
            isLiveWs: true,
          });
        }
      } catch {
        // ignore malformed packet
      }
    };

    ws.onerror = () => ws?.close();
    ws.onclose = () => {
      if (closed || shuttingDown) return;
      retries += 1;
      streamState.binanceSpot = retries > 6 ? 'offline' : 'reconnecting';
      const delay = Math.min(1500 * 2 ** Math.min(retries, 5), 25_000);
      timer = setTimeout(open, delay);
    };
  };

  open();
  return () => {
    closed = true;
    if (timer) clearTimeout(timer);
    try {
      ws?.close();
    } catch {
      // ignore
    }
  };
}

function connectBinanceFutures(): () => void {
  let wsTicker: WebSocket | null = null;
  let wsMark: WebSocket | null = null;
  let closed = false;
  let retries = 0;
  let timer: ReturnType<typeof setTimeout> | null = null;

  const open = () => {
    if (closed || shuttingDown || typeof WebSocket === 'undefined') return;
    streamState.binanceFutures = retries > 0 ? 'reconnecting' : 'connecting';
    try {
      wsTicker = new WebSocket('wss://fstream.binance.com/ws/!ticker@arr');
      wsMark = new WebSocket('wss://fstream.binance.com/ws/!markPrice@arr@1s');
    } catch {
      streamState.binanceFutures = 'offline';
      return;
    }

    wsTicker.onopen = () => {
      retries = 0;
      streamLastActivity.binanceFutures = Date.now();
      streamState.binanceFutures = 'connected';
    };

    wsTicker.onmessage = (ev) => {
      streamLastActivity.binanceFutures = Date.now();
      streamState.binanceFutures = 'connected';
      try {
        const arr = JSON.parse(String(ev.data)) as Array<{
          s: string;
          c: string;
          P: string;
          h: string;
          l: string;
          q: string;
        }>;
        if (!Array.isArray(arr)) return;
        const nowIso = new Date().toISOString();
        for (let i = 0; i < arr.length; i++) {
          const t = arr[i];
          if (!t.s || !t.s.endsWith('USDT')) continue;
          const lp = Number(t.c);
          if (!Number.isFinite(lp) || lp <= 0) continue;
          recordPatch(`binance:futures:${t.s}`, {
            lastPrice: lp,
            change24h: Number(t.P),
            high24h: Number(t.h),
            low24h: Number(t.l),
            volume24hUsd: Number(t.q),
            updatedAt: nowIso,
            isLiveWs: true,
          });
        }
      } catch {
        // ignore
      }
    };

    wsMark.onmessage = (ev) => {
      streamLastActivity.binanceFutures = Date.now();
      try {
        const arr = JSON.parse(String(ev.data)) as Array<{
          s: string;
          p: string;
          i: string;
          r: string;
          T: number;
        }>;
        if (!Array.isArray(arr)) return;
        const nowIso = new Date().toISOString();
        for (let i = 0; i < arr.length; i++) {
          const m = arr[i];
          if (!m.s || !m.s.endsWith('USDT')) continue;
          recordPatch(`binance:futures:${m.s}`, {
            markPrice: Number(m.p),
            indexPrice: Number(m.i),
            fundingRate: Number(m.r),
            nextFundingTime: m.T,
            updatedAt: nowIso,
            isLiveWs: true,
          });
        }
      } catch {
        // ignore
      }
    };

    wsTicker.onerror = () => wsTicker?.close();
    wsMark.onerror = () => wsMark?.close();
    wsTicker.onclose = () => {
      if (closed || shuttingDown) return;
      try {
        wsMark?.close();
      } catch {
        // ignore
      }
      retries += 1;
      streamState.binanceFutures = retries > 6 ? 'offline' : 'reconnecting';
      const delay = Math.min(1800 * 2 ** Math.min(retries, 5), 25_000);
      timer = setTimeout(open, delay);
    };
  };

  open();
  return () => {
    closed = true;
    if (timer) clearTimeout(timer);
    try {
      wsTicker?.close();
      wsMark?.close();
    } catch {
      // ignore
    }
  };
}

function connectBybit(): () => void {
  let wsSpot: WebSocket | null = null;
  let wsFut: WebSocket | null = null;
  let closed = false;
  let pingTimer: ReturnType<typeof setInterval> | null = null;
  let timerSpot: ReturnType<typeof setTimeout> | null = null;
  let timerFut: ReturnType<typeof setTimeout> | null = null;
  let retriesSpot = 0;
  let retriesFut = 0;
  const subscribedSpot = new Set<string>();
  const subscribedFut = new Set<string>();

  const sendSubs = (ws: WebSocket | null, syms: string[], tracked: Set<string>) => {
    if (!ws || ws.readyState !== WebSocket.OPEN) return;
    const missing = syms.filter((s) => !tracked.has(s));
    for (let i = 0; i < missing.length; i += 10) {
      const batch = missing.slice(i, i + 10);
      batch.forEach((s) => tracked.add(s));
      ws.send(JSON.stringify({ op: 'subscribe', args: batch.map((s) => `tickers.${s}`) }));
    }
  };

  const openCat = (cat: 'spot' | 'linear') => {
    if (closed || shuttingDown || typeof WebSocket === 'undefined') return;
    const ws = new WebSocket(`wss://stream.bybit.com/v5/public/${cat}`);
    if (cat === 'spot') wsSpot = ws;
    else wsFut = ws;

    ws.onopen = () => {
      if (closed) return;
      if (cat === 'spot') {
        retriesSpot = 0;
        subscribedSpot.clear();
        sendSubs(ws, activeBybitPairs.spot, subscribedSpot);
      } else {
        retriesFut = 0;
        subscribedFut.clear();
        sendSubs(ws, activeBybitPairs.futures, subscribedFut);
      }
      streamLastActivity.bybit = Date.now();
      streamState.bybit = 'connected';
    };

    ws.onmessage = (ev) => {
      streamLastActivity.bybit = Date.now();
      streamState.bybit = 'connected';
      try {
        const msg = JSON.parse(String(ev.data)) as {
          topic?: string;
          data?: {
            symbol?: string;
            lastPrice?: string;
            price24hPcnt?: string;
            highPrice24h?: string;
            lowPrice24h?: string;
            turnover24h?: string;
            markPrice?: string;
            indexPrice?: string;
            fundingRate?: string;
            openInterestValue?: string;
            bid1Price?: string;
            ask1Price?: string;
          };
        };
        if (!msg.topic?.startsWith('tickers.') || !msg.data?.symbol) return;
        const d = msg.data;
        const mType = cat === 'spot' ? 'spot' : 'futures';
        const patch: TickerPatch = { updatedAt: new Date().toISOString(), isLiveWs: true };
        if (d.lastPrice) patch.lastPrice = Number(d.lastPrice);
        if (d.price24hPcnt) patch.change24h = Number(d.price24hPcnt) * 100;
        if (d.highPrice24h) patch.high24h = Number(d.highPrice24h);
        if (d.lowPrice24h) patch.low24h = Number(d.lowPrice24h);
        if (d.turnover24h) patch.volume24hUsd = Number(d.turnover24h);
        if (d.bid1Price) patch.bidPrice = Number(d.bid1Price);
        if (d.ask1Price) patch.askPrice = Number(d.ask1Price);
        if (d.markPrice) patch.markPrice = Number(d.markPrice);
        if (d.indexPrice) patch.indexPrice = Number(d.indexPrice);
        if (d.fundingRate) patch.fundingRate = Number(d.fundingRate);
        if (d.openInterestValue) patch.openInterestUsd = Number(d.openInterestValue);
        recordPatch(`bybit:${mType}:${d.symbol}`, patch);
      } catch {
        // ignore
      }
    };

    ws.onerror = () => ws.close();
    ws.onclose = () => {
      if (closed || shuttingDown) return;
      if (cat === 'spot') {
        retriesSpot += 1;
        streamState.bybit = retriesSpot > 6 ? 'offline' : 'reconnecting';
        timerSpot = setTimeout(() => openCat('spot'), Math.min(2000 * 2 ** Math.min(retriesSpot, 4), 25_000));
      } else {
        retriesFut += 1;
        streamState.bybit = retriesFut > 6 ? 'offline' : 'reconnecting';
        timerFut = setTimeout(() => openCat('linear'), Math.min(2000 * 2 ** Math.min(retriesFut, 4), 25_000));
      }
    };
  };

  openCat('spot');
  openCat('linear');

  pingTimer = setInterval(() => {
    if (wsSpot?.readyState === WebSocket.OPEN) {
      wsSpot.send(JSON.stringify({ op: 'ping' }));
      sendSubs(wsSpot, activeBybitPairs.spot, subscribedSpot);
    }
    if (wsFut?.readyState === WebSocket.OPEN) {
      wsFut.send(JSON.stringify({ op: 'ping' }));
      sendSubs(wsFut, activeBybitPairs.futures, subscribedFut);
    }
  }, 20_000);

  return () => {
    closed = true;
    if (pingTimer) clearInterval(pingTimer);
    if (timerSpot) clearTimeout(timerSpot);
    if (timerFut) clearTimeout(timerFut);
    try {
      wsSpot?.close();
      wsFut?.close();
    } catch {
      // ignore
    }
  };
}

function connectOkx(): () => void {
  let ws: WebSocket | null = null;
  let closed = false;
  let retries = 0;
  let timer: ReturnType<typeof setTimeout> | null = null;
  let pingTimer: ReturnType<typeof setInterval> | null = null;
  const subscribed = new Set<string>();

  const sendSubs = () => {
    if (!ws || ws.readyState !== WebSocket.OPEN) return;
    const all = [...activeOkxInsts.spot, ...activeOkxInsts.futures];
    const missing = all.filter((id) => !subscribed.has(id));
    if (missing.length === 0) return;
    missing.forEach((id) => subscribed.add(id));
    ws.send(
      JSON.stringify({
        op: 'subscribe',
        args: missing.map((instId) => ({ channel: 'tickers', instId })),
      }),
    );
  };

  const open = () => {
    if (closed || shuttingDown || typeof WebSocket === 'undefined') return;
    streamState.okx = retries > 0 ? 'reconnecting' : 'connecting';
    try {
      ws = new WebSocket('wss://ws.okx.com/ws/v5/public');
    } catch {
      streamState.okx = 'offline';
      return;
    }

    ws.onopen = () => {
      if (closed) return;
      retries = 0;
      subscribed.clear();
      streamLastActivity.okx = Date.now();
      streamState.okx = 'connected';
      sendSubs();
    };

    ws.onmessage = (ev) => {
      streamLastActivity.okx = Date.now();
      streamState.okx = 'connected';
      if (String(ev.data) === 'pong') return;
      try {
        const msg = JSON.parse(String(ev.data)) as {
          arg?: { channel?: string };
          data?: Array<{
            instId: string;
            instType: 'SPOT' | 'SWAP';
            last: string;
            open24h: string;
            high24h: string;
            low24h: string;
            bidPx: string;
            askPx: string;
          }>;
        };
        if (msg.arg?.channel !== 'tickers' || !Array.isArray(msg.data)) return;
        const nowIso = new Date().toISOString();
        for (const d of msg.data) {
          const isFut = d.instType === 'SWAP';
          const last = Number(d.last);
          const open24 = Number(d.open24h);
          const change = open24 > 0 ? ((last - open24) / open24) * 100 : undefined;
          recordPatch(`okx:${isFut ? 'futures' : 'spot'}:${d.instId}`, {
            lastPrice: last,
            ...(change !== undefined ? { change24h: change } : {}),
            high24h: Number(d.high24h),
            low24h: Number(d.low24h),
            bidPrice: Number(d.bidPx),
            askPrice: Number(d.askPx),
            updatedAt: nowIso,
            isLiveWs: true,
          });
        }
      } catch {
        // ignore
      }
    };

    ws.onerror = () => ws?.close();
    ws.onclose = () => {
      if (closed || shuttingDown) return;
      retries += 1;
      streamState.okx = retries > 6 ? 'offline' : 'reconnecting';
      timer = setTimeout(open, Math.min(2000 * 2 ** Math.min(retries, 4), 25_000));
    };
  };

  open();
  pingTimer = setInterval(() => {
    if (ws?.readyState === WebSocket.OPEN) {
      ws.send('ping');
      sendSubs();
    }
  }, 22_000);

  return () => {
    closed = true;
    if (pingTimer) clearInterval(pingTimer);
    if (timer) clearTimeout(timer);
    try {
      ws?.close();
    } catch {
      // ignore
    }
  };
}

export function startLiveStreamHub(): void {
  if (started) return;
  started = true;
  shuttingDown = false;

  cleanups.push(connectBinanceSpot(), connectBinanceFutures(), connectBybit(), connectOkx());

  let tickCount = 0;
  flushTimer = setInterval(() => {
    tickCount += 1;
    if (pendingBroadcast.size > 0 && sseClients.size > 0) {
      const batch = Array.from(pendingBroadcast.entries());
      pendingBroadcast.clear();
      broadcastEvent('patch', batch);
    }
    if (tickCount % 20 === 0 && sseClients.size > 0) {
      broadcastEvent('status', getLiveStreamStatus());
    }
  }, FLUSH_INTERVAL_MS);
  if (flushTimer.unref) flushTimer.unref();

  pruneTimer = setInterval(() => {
    const now = Date.now();
    for (const [k, entry] of overlayMap.entries()) {
      if (now - entry._ts > OVERLAY_TTL_MS) {
        overlayMap.delete(k);
      }
    }
    if (overlayMap.size > MAX_OVERLAY_ENTRIES) {
      const oldestFirst = Array.from(overlayMap.entries()).sort((a, b) => a[1]._ts - b[1]._ts);
      const excess = overlayMap.size - MAX_OVERLAY_ENTRIES;
      for (let i = 0; i < excess; i++) {
        overlayMap.delete(oldestFirst[i][0]);
      }
    }
  }, 60_000);
  if (pruneTimer.unref) pruneTimer.unref();

  dynamicRefreshTimer = setInterval(() => {
    if (dynamicSymbolsProvider) {
      dynamicSymbolsProvider().catch(() => {});
    }
  }, 180_000);
  if (dynamicRefreshTimer.unref) dynamicRefreshTimer.unref();
}

export function stopLiveStreamHub(): void {
  shuttingDown = true;
  started = false;
  if (flushTimer) clearInterval(flushTimer);
  if (pruneTimer) clearInterval(pruneTimer);
  if (dynamicRefreshTimer) clearInterval(dynamicRefreshTimer);
  flushTimer = null;
  pruneTimer = null;
  dynamicRefreshTimer = null;

  for (const stop of cleanups) {
    try {
      stop();
    } catch {
      // ignore
    }
  }
  cleanups.length = 0;

  for (const res of sseClients) {
    try {
      res.end();
    } catch {
      // ignore
    }
  }
  sseClients.clear();
  overlayMap.clear();
  pendingBroadcast.clear();
}

export function registerSseClient(_req: Request, res: Response): void {
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache, no-transform');
  res.setHeader('Connection', 'keep-alive');
  res.setHeader('X-Accel-Buffering', 'no');
  res.flushHeaders?.();

  sseClients.add(res);

  // Send immediate status & warm snapshot overlay so the client has instant live values
  try {
    res.write(`event: status\ndata: ${JSON.stringify(getLiveStreamStatus())}\n\n`);
    if (overlayMap.size > 0) {
      const warmBatch: Array<[string, TickerPatch]> = [];
      const now = Date.now();
      for (const [id, entry] of overlayMap.entries()) {
        if (now - entry._ts <= OVERLAY_TTL_MS) {
          const { _ts: _discard, ...cleanPatch } = entry;
          warmBatch.push([id, cleanPatch]);
        }
      }
      if (warmBatch.length > 0) {
        res.write(`event: patch\ndata: ${JSON.stringify(warmBatch)}\n\n`);
      }
    }
  } catch {
    sseClients.delete(res);
    return;
  }

  res.on('close', () => {
    sseClients.delete(res);
  });
}
