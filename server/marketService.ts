import type {
  BubbleTimeframe,
  ExchangeId,
  ExchangeLabel,
  FvgScannerItem,
  FvgScannerResponse,
  FvgScannerTimeframe,
  FuturesBubbleItem,
  FuturesBubblesResponse,
  GlobalMarketSummary,
  KlineInterval,
  KlinesResponse,
  LiveBubbleMarketCapResponse,
  MarketCategory,
  MarketOverviewResponse,
  MarketTickerItem,
  OhlcvCandle,
  OrderBookLevel,
  OrderBookSnapshot,
  ProviderHealthStatus,
  RsiCondition,
  RsiHeatmapItem,
  RsiHeatmapResponse,
  TrendingCoinItem,
} from '../src/types/market.ts';
import {
  applyLiveOverlay,
  markMexcRestHealthy,
  updateHubDynamicSymbols,
} from './liveStreamHub.ts';

interface CacheEntry<T> {
  data: T;
  fetchedAt: number;
  source: string;
  error?: string;
}

interface FuturesMultiTfRef {
  fetchedAt: number;
  opens: Partial<Record<BubbleTimeframe, number>>;
}

const TICKER_CACHE_TTL_MS = 14_000;
const GLOBAL_CACHE_TTL_MS = 60_000;
const KLINE_CACHE_TTL_MS = 10_000;
const ORDERBOOK_CACHE_TTL_MS = 4_000;
const LS_RATIO_TTL_MS = 120_000;
const RSI_CACHE_TTL_MS = 15_000;
const BUBBLE_CAP_CACHE_TTL_MS = 60_000;
const FUTURES_META_TTL_MS = 120_000;
const FUTURES_MULTI_TF_TTL_MS = 14_000;
const VENUE_COOLDOWN_MS = 120_000;

const tickerCache = new Map<string, CacheEntry<MarketTickerItem[]>>();
const klineCache = new Map<string, CacheEntry<KlinesResponse>>();
const orderBookCache = new Map<string, CacheEntry<OrderBookSnapshot>>();
const rsiHeatmapCache = new Map<string, CacheEntry<RsiHeatmapResponse>>();
const futuresActiveSetCache = new Map<ExchangeId, CacheEntry<Set<string>>>();
const futuresMultiTfRefCache = new Map<string, FuturesMultiTfRef>();
const futuresBubblesRespCache = new Map<string, CacheEntry<FuturesBubblesResponse>>();
const fvgScannerCache = new Map<string, CacheEntry<FvgScannerResponse>>();
const inflightRequests = new Map<string, Promise<unknown>>();
const venueCooldownMap = new Map<string, { until: number; message: string }>();

let bubbleMarketCapCache: CacheEntry<Record<string, number>> | null = null;
let globalCache: CacheEntry<GlobalMarketSummary> | null = null;
let trendingCache: CacheEntry<TrendingCoinItem[]> | null = null;
let binanceLsCache: CacheEntry<Map<string, number>> | null = null;

function dedupeInflight<T>(key: string, fn: () => Promise<T>): Promise<T> {
  const existing = inflightRequests.get(key) as Promise<T> | undefined;
  if (existing) return existing;
  const promise = fn().finally(() => {
    inflightRequests.delete(key);
  });
  inflightRequests.set(key, promise);
  return promise;
}

function pruneTimedCache<T extends { fetchedAt: number }>(
  cache: Map<string, T>,
  maxAgeMs: number,
  maxSize: number,
): void {
  const now = Date.now();
  for (const [k, entry] of cache.entries()) {
    if (now - entry.fetchedAt > maxAgeMs) {
      cache.delete(k);
    }
  }
  if (cache.size > maxSize) {
    const sorted = Array.from(cache.entries()).sort((a, b) => a[1].fetchedAt - b[1].fetchedAt);
    const excess = cache.size - maxSize;
    for (let i = 0; i < excess; i++) {
      cache.delete(sorted[i][0]);
    }
  }
}

const cacheSweepTimer = setInterval(() => {
  pruneTimedCache(klineCache, 120_000, 500);
  pruneTimedCache(orderBookCache, 30_000, 150);
  pruneTimedCache(rsiHeatmapCache, 120_000, 40);
  pruneTimedCache(futuresMultiTfRefCache, 180_000, 450);
  pruneTimedCache(futuresBubblesRespCache, 60_000, 30);
  pruneTimedCache(fvgScannerCache, 180_000, 24);
  const now = Date.now();
  for (const [k, entry] of venueCooldownMap.entries()) {
    if (now > entry.until) venueCooldownMap.delete(k);
  }
}, 60_000);
if (cacheSweepTimer.unref) cacheSweepTimer.unref();

function safeNum(v: unknown): number | null {
  if (v === null || v === undefined || v === '') return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
}

function calcVolatilityPct(high: number | null, low: number | null): number | null {
  if (!high || !low || low <= 0 || high < low) return null;
  return ((high - low) / low) * 100;
}

function aggregateCandles(candles: OhlcvCandle[], bucketSec: number): OhlcvCandle[] {
  if (candles.length === 0) return [];
  const buckets = new Map<number, OhlcvCandle>();
  for (const c of candles) {
    const bTime = Math.floor(c.time / bucketSec) * bucketSec;
    const existing = buckets.get(bTime);
    if (!existing) {
      buckets.set(bTime, {
        time: bTime,
        open: c.open,
        high: c.high,
        low: c.low,
        close: c.close,
        volume: c.volume,
      });
    } else {
      existing.high = Math.max(existing.high, c.high);
      existing.low = Math.min(existing.low, c.low);
      existing.close = c.close;
      existing.volume += c.volume;
    }
  }
  return Array.from(buckets.values()).sort((a, b) => a.time - b.time);
}

function aggregateCandlesByUtcCalendar(
  candles: OhlcvCandle[],
  mode: 'month' | 'year',
): OhlcvCandle[] {
  if (candles.length === 0) return [];
  const sorted = [...candles].sort((a, b) => a.time - b.time);
  const buckets = new Map<number, OhlcvCandle>();
  for (const c of sorted) {
    const d = new Date(c.time * 1000);
    const bTime =
      mode === 'month'
        ? Math.floor(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), 1) / 1000)
        : Math.floor(Date.UTC(d.getUTCFullYear(), 0, 1) / 1000);
    const existing = buckets.get(bTime);
    if (!existing) {
      buckets.set(bTime, {
        time: bTime,
        open: c.open,
        high: c.high,
        low: c.low,
        close: c.close,
        volume: c.volume,
      });
    } else {
      existing.high = Math.max(existing.high, c.high);
      existing.low = Math.min(existing.low, c.low);
      existing.close = c.close;
      existing.volume += c.volume;
    }
  }
  return Array.from(buckets.values()).sort((a, b) => a.time - b.time);
}

// ============================================================================
// BINANCE SPOT & USDT-M FUTURES
// ============================================================================

async function fetchBinanceSpotTickers(): Promise<MarketTickerItem[]> {
  const resp = await fetch('https://api.binance.com/api/v3/ticker/24hr', {
    headers: { 'User-Agent': 'TradeWithRose/1.0' },
    signal: AbortSignal.timeout(8000),
  });
  if (!resp.ok) throw new Error(`Binance Spot API ${resp.status}`);
  const rows = (await resp.json()) as Array<{
    symbol: string;
    lastPrice: string;
    priceChangePercent: string;
    highPrice: string;
    lowPrice: string;
    quoteVolume: string;
    bidPrice: string;
    askPrice: string;
    count: number;
  }>;

  const nowIso = new Date().toISOString();
  return rows
    .filter((r) => r.symbol.endsWith('USDT') && r.count > 0 && Number(r.quoteVolume) > 50_000)
    .sort((a, b) => Number(b.quoteVolume) - Number(a.quoteVolume))
    .slice(0, 220)
    .map((r) => {
      const base = r.symbol.slice(0, -4);
      const last = Number(r.lastPrice);
      const high = safeNum(r.highPrice);
      const low = safeNum(r.lowPrice);
      return {
        id: `binance:spot:${r.symbol}`,
        exchange: 'Binance',
        exchangeId: 'binance',
        marketType: 'spot',
        contractType: 'SPOT',
        pair: r.symbol,
        displayPair: `${base}/USDT`,
        baseSymbol: base,
        quoteSymbol: 'USDT',
        lastPrice: last,
        change24h: Number(r.priceChangePercent) || 0,
        high24h: high,
        low24h: low,
        volume24hUsd: Number(r.quoteVolume) || 0,
        bidPrice: safeNum(r.bidPrice),
        askPrice: safeNum(r.askPrice),
        volatilityPct: calcVolatilityPct(high, low),
        markPrice: null,
        indexPrice: null,
        fundingRate: null,
        nextFundingTime: null,
        openInterestUsd: null,
        longShortRatio: null,
        tradingViewSymbol: `BINANCE:${r.symbol}`,
        updatedAt: nowIso,
      };
    });
}

async function getBinanceTopLongShortMap(): Promise<Map<string, number>> {
  const now = Date.now();
  if (binanceLsCache && now - binanceLsCache.fetchedAt < LS_RATIO_TTL_MS) {
    return binanceLsCache.data;
  }
  const topPairs = ['BTCUSDT', 'ETHUSDT', 'SOLUSDT', 'BNBUSDT', 'XRPUSDT', 'DOGEUSDT', 'ADAUSDT', 'AVAXUSDT'];
  const map = new Map<string, number>();
  await Promise.allSettled(
    topPairs.map(async (pair) => {
      const r = await fetch(
        `https://fapi.binance.com/futures/data/globalLongShortAccountRatio?symbol=${pair}&period=1h&limit=1`,
        { signal: AbortSignal.timeout(4000) },
      );
      if (!r.ok) return;
      const arr = (await r.json()) as Array<{ longShortRatio?: string }>;
      const ratio = safeNum(arr?.[0]?.longShortRatio);
      if (ratio !== null) map.set(pair, ratio);
    }),
  );
  binanceLsCache = { data: map, fetchedAt: now, source: 'Binance Futures L/S Ratio' };
  return map;
}

async function getActiveFuturesSet(exchange: ExchangeId): Promise<Set<string> | null> {
  const now = Date.now();
  const cached = futuresActiveSetCache.get(exchange);
  if (cached && now - cached.fetchedAt < FUTURES_META_TTL_MS) {
    return cached.data;
  }
  try {
    const active = new Set<string>();
    if (exchange === 'binance') {
      const resp = await fetch('https://fapi.binance.com/fapi/v1/exchangeInfo', {
        headers: { 'User-Agent': 'TradeWithRose/1.0' },
        signal: AbortSignal.timeout(7000),
      });
      if (!resp.ok) throw new Error(`Binance exchangeInfo ${resp.status}`);
      const json = (await resp.json()) as {
        symbols?: Array<{ symbol: string; contractType?: string; quoteAsset?: string; status?: string }>;
      };
      for (const s of json.symbols || []) {
        if (s.contractType === 'PERPETUAL' && s.quoteAsset === 'USDT' && s.status === 'TRADING') {
          active.add(s.symbol);
        }
      }
    } else if (exchange === 'bybit') {
      const resp = await fetch('https://api.bybit.com/v5/market/instruments-info?category=linear&limit=1000', {
        headers: { 'User-Agent': 'TradeWithRose/1.0' },
        signal: AbortSignal.timeout(7000),
      });
      if (!resp.ok) throw new Error(`Bybit instruments-info ${resp.status}`);
      const json = (await resp.json()) as {
        result?: {
          list?: Array<{ symbol: string; contractType?: string; quoteCoin?: string; status?: string }>;
        };
      };
      for (const s of json.result?.list || []) {
        if (s.contractType === 'LinearPerpetual' && s.quoteCoin === 'USDT' && s.status === 'Trading') {
          active.add(s.symbol);
        }
      }
    } else if (exchange === 'okx') {
      const resp = await fetch('https://www.okx.com/api/v5/public/instruments?instType=SWAP', {
        headers: { 'User-Agent': 'TradeWithRose/1.0' },
        signal: AbortSignal.timeout(7000),
      });
      if (!resp.ok) throw new Error(`OKX SWAP instruments ${resp.status}`);
      const json = (await resp.json()) as {
        data?: Array<{ instId: string; ctType?: string; settleCcy?: string; state?: string }>;
      };
      for (const s of json.data || []) {
        if (s.ctType === 'linear' && s.settleCcy === 'USDT' && s.state === 'live') {
          active.add(s.instId);
        }
      }
    } else {
      const resp = await fetch('https://contract.mexc.com/api/v1/contract/detail', {
        headers: { 'User-Agent': 'Mozilla/5.0 TradeWithRose/1.0', Accept: 'application/json' },
        signal: AbortSignal.timeout(5000),
      });
      if (!resp.ok) throw new Error(`MEXC contract detail ${resp.status}`);
      const json = (await resp.json()) as {
        data?: Array<{ symbol: string; quoteCoin?: string; futureType?: number; state?: number }>;
      };
      for (const s of json.data || []) {
        if (s.quoteCoin === 'USDT' && s.futureType === 1 && s.state === 0) {
          active.add(s.symbol);
        }
      }
    }
    if (active.size > 0) {
      futuresActiveSetCache.set(exchange, {
        data: active,
        fetchedAt: now,
        source: `${exchange.toUpperCase()} Active Futures Contracts`,
      });
      return active;
    }
  } catch {
    if (cached) return cached.data;
  }
  return null;
}

async function fetchBinanceFuturesTickers(): Promise<MarketTickerItem[]> {
  const [tickerResp, premiumResp, lsMap, activeSet] = await Promise.all([
    fetch('https://fapi.binance.com/fapi/v1/ticker/24hr', {
      headers: { 'User-Agent': 'TradeWithRose/1.0' },
      signal: AbortSignal.timeout(8000),
    }),
    fetch('https://fapi.binance.com/fapi/v1/premiumIndex', {
      headers: { 'User-Agent': 'TradeWithRose/1.0' },
      signal: AbortSignal.timeout(8000),
    }),
    getBinanceTopLongShortMap().catch(() => new Map<string, number>()),
    getActiveFuturesSet('binance'),
  ]);

  if (!tickerResp.ok) throw new Error(`Binance Futures API ${tickerResp.status}`);
  const tickers = (await tickerResp.json()) as Array<{
    symbol: string;
    lastPrice: string;
    priceChangePercent: string;
    highPrice: string;
    lowPrice: string;
    quoteVolume: string;
    count: number;
  }>;

  const premBySym = new Map<
    string,
    { markPrice: string; indexPrice: string; lastFundingRate: string; nextFundingTime: number }
  >();
  if (premiumResp.ok) {
    const premRows = (await premiumResp.json()) as Array<{
      symbol: string;
      markPrice: string;
      indexPrice: string;
      lastFundingRate: string;
      nextFundingTime: number;
    }>;
    premRows.forEach((p) => premBySym.set(p.symbol, p));
  }

  const nowIso = new Date().toISOString();
  return tickers
    .filter((r) => {
      if (!r.symbol.endsWith('USDT') || r.count <= 0) return false;
      if (activeSet && !activeSet.has(r.symbol)) return false;
      const lp = Number(r.lastPrice);
      return Number.isFinite(lp) && lp > 0 && Number(r.quoteVolume) > 10_000;
    })
    .sort((a, b) => Number(b.quoteVolume) - Number(a.quoteVolume))
    .slice(0, 360)
    .map((r) => {
      const base = r.symbol.slice(0, -4);
      const prem = premBySym.get(r.symbol);
      const high = safeNum(r.highPrice);
      const low = safeNum(r.lowPrice);
      return {
        id: `binance:futures:${r.symbol}`,
        exchange: 'Binance',
        exchangeId: 'binance',
        marketType: 'futures',
        contractType: 'USDT-PERP',
        pair: r.symbol,
        displayPair: `${base}/USDT PERP`,
        baseSymbol: base,
        quoteSymbol: 'USDT',
        lastPrice: Number(r.lastPrice),
        change24h: Number(r.priceChangePercent) || 0,
        high24h: high,
        low24h: low,
        volume24hUsd: Number(r.quoteVolume) || 0,
        bidPrice: null,
        askPrice: null,
        volatilityPct: calcVolatilityPct(high, low),
        markPrice: prem ? safeNum(prem.markPrice) : null,
        indexPrice: prem ? safeNum(prem.indexPrice) : null,
        fundingRate: prem ? safeNum(prem.lastFundingRate) : null,
        nextFundingTime: prem?.nextFundingTime || null,
        openInterestUsd: null,
        longShortRatio: lsMap.get(r.symbol) ?? null,
        tradingViewSymbol: `BINANCE:${r.symbol}.P`,
        updatedAt: nowIso,
      };
    });
}

// ============================================================================
// BYBIT V5 SPOT & LINEAR USDT PERPETUAL
// ============================================================================

async function fetchBybitTickers(category: 'spot' | 'linear'): Promise<MarketTickerItem[]> {
  const isFut = category === 'linear';
  const [resp, activeSet] = await Promise.all([
    fetch(`https://api.bybit.com/v5/market/tickers?category=${category}`, {
      headers: { 'User-Agent': 'TradeWithRose/1.0' },
      signal: AbortSignal.timeout(8000),
    }),
    isFut ? getActiveFuturesSet('bybit') : Promise.resolve(null),
  ]);
  if (!resp.ok) throw new Error(`Bybit ${category} API ${resp.status}`);
  const json = (await resp.json()) as {
    retCode?: number;
    retMsg?: string;
    result?: {
      list?: Array<{
        symbol: string;
        lastPrice: string;
        price24hPcnt: string;
        highPrice24h: string;
        lowPrice24h: string;
        turnover24h: string;
        bid1Price?: string;
        ask1Price?: string;
        markPrice?: string;
        indexPrice?: string;
        fundingRate?: string;
        nextFundingTime?: string;
        openInterestValue?: string;
      }>;
    };
  };
  if (json.retCode !== 0 || !Array.isArray(json.result?.list)) {
    throw new Error(json.retMsg || `Bybit ${category} invalid payload`);
  }

  const nowIso = new Date().toISOString();

  return json.result.list
    .filter((r) => {
      if (!r.symbol.endsWith('USDT')) return false;
      if (isFut && activeSet && !activeSet.has(r.symbol)) return false;
      const lp = Number(r.lastPrice);
      return Number.isFinite(lp) && lp > 0 && Number(r.turnover24h) > (isFut ? 10_000 : 50_000);
    })
    .sort((a, b) => Number(b.turnover24h) - Number(a.turnover24h))
    .slice(0, isFut ? 340 : 180)
    .map((r) => {
      const base = r.symbol.slice(0, -4);
      const high = safeNum(r.highPrice24h);
      const low = safeNum(r.lowPrice24h);
      const pcnt = safeNum(r.price24hPcnt);
      return {
        id: `bybit:${isFut ? 'futures' : 'spot'}:${r.symbol}`,
        exchange: 'Bybit',
        exchangeId: 'bybit',
        marketType: isFut ? 'futures' : 'spot',
        contractType: isFut ? 'USDT-PERP' : 'SPOT',
        pair: r.symbol,
        displayPair: isFut ? `${base}/USDT PERP` : `${base}/USDT`,
        baseSymbol: base,
        quoteSymbol: 'USDT',
        lastPrice: Number(r.lastPrice),
        change24h: pcnt !== null ? pcnt * 100 : 0,
        high24h: high,
        low24h: low,
        volume24hUsd: Number(r.turnover24h) || 0,
        bidPrice: safeNum(r.bid1Price),
        askPrice: safeNum(r.ask1Price),
        volatilityPct: calcVolatilityPct(high, low),
        markPrice: isFut ? safeNum(r.markPrice) : null,
        indexPrice: isFut ? safeNum(r.indexPrice) : null,
        fundingRate: isFut ? safeNum(r.fundingRate) : null,
        nextFundingTime: isFut ? safeNum(r.nextFundingTime) : null,
        openInterestUsd: isFut ? safeNum(r.openInterestValue) : null,
        longShortRatio: null,
        tradingViewSymbol: isFut ? `BYBIT:${r.symbol}.P` : `BYBIT:${r.symbol}`,
        updatedAt: nowIso,
      };
    });
}

// ============================================================================
// OKX V5 SPOT & SWAP PERPETUALS
// ============================================================================

async function fetchOkxTickers(instType: 'SPOT' | 'SWAP'): Promise<MarketTickerItem[]> {
  const isFut = instType === 'SWAP';
  const [tickerResp, oiResp, activeSet] = await Promise.all([
    fetch(`https://www.okx.com/api/v5/market/tickers?instType=${instType}`, {
      headers: { 'User-Agent': 'TradeWithRose/1.0' },
      signal: AbortSignal.timeout(8000),
    }),
    isFut
      ? fetch('https://www.okx.com/api/v5/public/open-interest?instType=SWAP', {
          headers: { 'User-Agent': 'TradeWithRose/1.0' },
          signal: AbortSignal.timeout(8000),
        })
      : Promise.resolve(null),
    isFut ? getActiveFuturesSet('okx') : Promise.resolve(null),
  ]);

  if (!tickerResp.ok) throw new Error(`OKX ${instType} API ${tickerResp.status}`);
  const json = (await tickerResp.json()) as {
    code?: string;
    msg?: string;
    data?: Array<{
      instId: string;
      last: string;
      open24h: string;
      high24h: string;
      low24h: string;
      volCcy24h: string;
      bidPx: string;
      askPx: string;
    }>;
  };
  if (json.code !== '0' || !Array.isArray(json.data)) {
    throw new Error(json.msg || `OKX ${instType} invalid payload`);
  }

  const oiMap = new Map<string, number>();
  if (oiResp && oiResp.ok) {
    const oiJson = (await oiResp.json()) as {
      data?: Array<{ instId: string; oiUsd?: string }>;
    };
    oiJson.data?.forEach((row) => {
      const val = safeNum(row.oiUsd);
      if (val !== null) oiMap.set(row.instId, val);
    });
  }

  const nowIso = new Date().toISOString();

  return json.data
    .filter((r) => {
      if (isFut) {
        if (!r.instId.endsWith('-USDT-SWAP')) return false;
        if (activeSet && !activeSet.has(r.instId)) return false;
        return Number(r.last) > 0;
      }
      return r.instId.endsWith('-USDT') && Number(r.last) > 0;
    })
    .map((r): MarketTickerItem => {
      const base = r.instId.split('-')[0];
      const last = Number(r.last);
      const open = Number(r.open24h);
      const high = safeNum(r.high24h);
      const low = safeNum(r.low24h);
      const volCcy = Number(r.volCcy24h) || 0;
      const volUsd = isFut ? volCcy * last : volCcy;
      const changePct = open > 0 ? ((last - open) / open) * 100 : 0;
      const cleanTvPair = `${base}USDT`;

      return {
        id: `okx:${isFut ? 'futures' : 'spot'}:${r.instId}`,
        exchange: 'OKX',
        exchangeId: 'okx',
        marketType: isFut ? 'futures' : 'spot',
        contractType: isFut ? 'USDT-PERP' : 'SPOT',
        pair: r.instId,
        displayPair: isFut ? `${base}/USDT PERP` : `${base}/USDT`,
        baseSymbol: base,
        quoteSymbol: 'USDT',
        lastPrice: last,
        change24h: changePct,
        high24h: high,
        low24h: low,
        volume24hUsd: volUsd,
        bidPrice: safeNum(r.bidPx),
        askPrice: safeNum(r.askPx),
        volatilityPct: calcVolatilityPct(high, low),
        markPrice: null,
        indexPrice: null,
        fundingRate: null,
        nextFundingTime: null,
        openInterestUsd: isFut ? oiMap.get(r.instId) ?? null : null,
        longShortRatio: null,
        tradingViewSymbol: isFut ? `OKX:${cleanTvPair}.P` : `OKX:${cleanTvPair}`,
        updatedAt: nowIso,
      };
    })
    .filter((item) => item.volume24hUsd > (isFut ? 10_000 : 50_000))
    .sort((a, b) => b.volume24hUsd - a.volume24hUsd)
    .slice(0, isFut ? 320 : 160);
}

// ============================================================================
// MEXC SPOT & USDT-M FUTURES (TRANSPARENT EDGE AVAILABILITY)
// ============================================================================

async function fetchMexcSpotTickers(): Promise<MarketTickerItem[]> {
  const resp = await fetch('https://api.mexc.com/api/v3/ticker/24hr', {
    headers: { 'User-Agent': 'TradeWithRose/1.0' },
    signal: AbortSignal.timeout(8000),
  });
  if (!resp.ok) throw new Error(`MEXC Spot API ${resp.status}`);
  const rows = (await resp.json()) as Array<{
    symbol: string;
    lastPrice: string;
    priceChangePercent: string;
    highPrice: string;
    lowPrice: string;
    quoteVolume: string;
    bidPrice: string;
    askPrice: string;
  }>;

  const nowIso = new Date().toISOString();
  return rows
    .filter((r) => r.symbol.endsWith('USDT') && Number(r.quoteVolume) > 80_000)
    .sort((a, b) => Number(b.quoteVolume) - Number(a.quoteVolume))
    .slice(0, 180)
    .map((r) => {
      const base = r.symbol.slice(0, -4);
      const last = Number(r.lastPrice);
      const high = safeNum(r.highPrice);
      const low = safeNum(r.lowPrice);
      // MEXC /api/v3/ticker/24hr returns priceChangePercent as decimal ratio (e.g. -0.0797 = -7.97%)
      const pcntRatio = safeNum(r.priceChangePercent);
      return {
        id: `mexc:spot:${r.symbol}`,
        exchange: 'MEXC',
        exchangeId: 'mexc',
        marketType: 'spot',
        contractType: 'SPOT',
        pair: r.symbol,
        displayPair: `${base}/USDT`,
        baseSymbol: base,
        quoteSymbol: 'USDT',
        lastPrice: last,
        change24h: pcntRatio !== null ? pcntRatio * 100 : 0,
        high24h: high,
        low24h: low,
        volume24hUsd: Number(r.quoteVolume) || 0,
        bidPrice: safeNum(r.bidPrice),
        askPrice: safeNum(r.askPrice),
        volatilityPct: calcVolatilityPct(high, low),
        markPrice: null,
        indexPrice: null,
        fundingRate: null,
        nextFundingTime: null,
        openInterestUsd: null,
        longShortRatio: null,
        tradingViewSymbol: `MEXC:${r.symbol}`,
        updatedAt: nowIso,
      };
    });
}

async function fetchMexcFuturesTickers(): Promise<MarketTickerItem[]> {
  const resp = await fetch('https://contract.mexc.com/api/v1/contract/ticker', {
    headers: { 'User-Agent': 'Mozilla/5.0 TradeWithRose/1.0', Accept: 'application/json' },
    signal: AbortSignal.timeout(7000),
  });
  if (!resp.ok) {
    throw new Error(
      `MEXC Futures API returned HTTP ${resp.status} (edge restricted; MEXC Spot remains live)`,
    );
  }
  const json = (await resp.json()) as {
    success?: boolean;
    data?: Array<{
      symbol: string;
      lastPrice: number;
      riseFallRate: number;
      high24Price: number;
      lower24Price: number;
      amount24: number;
      fairPrice?: number;
      indexPrice?: number;
      fundingRate?: number;
      holdVol?: number;
    }>;
  };
  if (!json.success || !Array.isArray(json.data)) {
    throw new Error('MEXC Futures API returned unexpected payload');
  }

  const nowIso = new Date().toISOString();
  return json.data
    .filter((r) => r.symbol.endsWith('_USDT') && Number(r.amount24) > 80_000)
    .sort((a, b) => Number(b.amount24) - Number(a.amount24))
    .slice(0, 140)
    .map((r) => {
      const base = r.symbol.replace(/_USDT$/, '');
      const cleanPair = `${base}USDT`;
      const high = safeNum(r.high24Price);
      const low = safeNum(r.lower24Price);
      return {
        id: `mexc:futures:${cleanPair}`,
        exchange: 'MEXC',
        exchangeId: 'mexc',
        marketType: 'futures',
        contractType: 'USDT-PERP',
        pair: cleanPair,
        displayPair: `${base}/USDT PERP`,
        baseSymbol: base,
        quoteSymbol: 'USDT',
        lastPrice: Number(r.lastPrice),
        change24h: (Number(r.riseFallRate) || 0) * 100,
        high24h: high,
        low24h: low,
        volume24hUsd: Number(r.amount24) || 0,
        bidPrice: null,
        askPrice: null,
        volatilityPct: calcVolatilityPct(high, low),
        markPrice: safeNum(r.fairPrice),
        indexPrice: safeNum(r.indexPrice),
        fundingRate: safeNum(r.fundingRate),
        nextFundingTime: null,
        openInterestUsd: r.holdVol ? Number(r.holdVol) * Number(r.lastPrice) : null,
        longShortRatio: null,
        tradingViewSymbol: `MEXC:${cleanPair}.P`,
        updatedAt: nowIso,
      };
    });
}

// ============================================================================
// CACHED TICKER AGGREGATION (BY EXCHANGE + MARKET TYPE)
// ============================================================================

async function getCachedFeed(
  exchange: ExchangeId,
  marketType: MarketCategory,
): Promise<{ items: MarketTickerItem[]; status: 'live' | 'cached' | 'unavailable'; updatedAt: string | null; error?: string }> {
  const key = `${exchange}:${marketType}`;
  const now = Date.now();
  const cached = tickerCache.get(key);
  if (cached && now - cached.fetchedAt < TICKER_CACHE_TTL_MS) {
    return {
      items: applyLiveOverlay(cached.data),
      status: 'live',
      updatedAt: new Date(cached.fetchedAt).toISOString(),
    };
  }

  const cooldown = venueCooldownMap.get(key);
  if (cooldown && now < cooldown.until) {
    if (cached) {
      return {
        items: applyLiveOverlay(cached.data),
        status: 'cached',
        updatedAt: new Date(cached.fetchedAt).toISOString(),
        error: cooldown.message,
      };
    }
    return {
      items: [],
      status: 'unavailable',
      updatedAt: null,
      error: cooldown.message,
    };
  }

  return dedupeInflight(`feed:${key}`, async () => {
    try {
      let data: MarketTickerItem[] = [];
      if (exchange === 'binance') {
        data = marketType === 'spot' ? await fetchBinanceSpotTickers() : await fetchBinanceFuturesTickers();
      } else if (exchange === 'bybit') {
        data = await fetchBybitTickers(marketType === 'spot' ? 'spot' : 'linear');
      } else if (exchange === 'okx') {
        data = await fetchOkxTickers(marketType === 'spot' ? 'SPOT' : 'SWAP');
      } else {
        data = marketType === 'spot' ? await fetchMexcSpotTickers() : await fetchMexcFuturesTickers();
      }

      const fetchTs = Date.now();
      const overlaid = applyLiveOverlay(data);
      tickerCache.set(key, {
        data: overlaid,
        fetchedAt: fetchTs,
        source: `${exchange.toUpperCase()} ${marketType.toUpperCase()}`,
      });

      if (exchange === 'mexc' && marketType === 'spot') {
        markMexcRestHealthy();
      } else if (exchange === 'bybit' || exchange === 'okx') {
        const spotList =
          (marketType === 'spot' ? overlaid : tickerCache.get(`${exchange}:spot`)?.data || []).map((t) => t.pair);
        const futList = (
          marketType === 'futures' ? overlaid : tickerCache.get(`${exchange}:futures`)?.data || []
        )
          .sort(
            (a, b) =>
              Math.abs(b.change24h) * 3 +
              Math.log10(Math.max(10_000, b.volume24hUsd)) -
              (Math.abs(a.change24h) * 3 + Math.log10(Math.max(10_000, a.volume24hUsd))),
          )
          .map((t) => t.pair);
        updateHubDynamicSymbols(exchange, spotList, futList);
      }

      return {
        items: overlaid,
        status: 'live' as const,
        updatedAt: new Date(fetchTs).toISOString(),
      };
    } catch (err) {
      const errMsg = err instanceof Error ? err.message : 'Feed unavailable';
      if (errMsg.includes('403') || errMsg.includes('429') || errMsg.includes('edge restricted')) {
        venueCooldownMap.set(key, { until: Date.now() + VENUE_COOLDOWN_MS, message: errMsg });
      }
      if (cached) {
        return {
          items: applyLiveOverlay(cached.data),
          status: 'cached' as const,
          updatedAt: new Date(cached.fetchedAt).toISOString(),
          error: errMsg,
        };
      }
      return {
        items: [],
        status: 'unavailable' as const,
        updatedAt: null,
        error: errMsg,
      };
    }
  });
}

export async function getMarketTickers(
  marketType: MarketCategory,
  exchangeFilter: 'all' | ExchangeId,
): Promise<{
  marketType: MarketCategory;
  tickers: MarketTickerItem[];
  providers: ProviderHealthStatus[];
  updatedAt: string;
}> {
  const exchanges: ExchangeId[] =
    exchangeFilter === 'all' ? ['binance', 'bybit', 'okx', 'mexc'] : [exchangeFilter];

  const results = await Promise.all(
    exchanges.map(async (ex) => ({
      exchange: ex,
      res: await getCachedFeed(ex, marketType),
    })),
  );

  const tickers: MarketTickerItem[] = [];
  const providers: ProviderHealthStatus[] = [];

  for (const { exchange, res } of results) {
    tickers.push(...res.items);
    const label = exchange === 'okx' ? 'OKX' : exchange === 'mexc' ? 'MEXC' : exchange.charAt(0).toUpperCase() + exchange.slice(1);
    providers.push({
      id: `${exchange}:${marketType}`,
      name: `${label} ${marketType === 'spot' ? 'Spot' : 'USDT Perpetual'}`,
      marketType,
      status: res.status,
      count: res.items.length,
      lastUpdatedAt: res.updatedAt,
      error: res.error,
    });
  }

  return {
    marketType,
    tickers,
    providers,
    updatedAt: new Date().toISOString(),
  };
}

// ============================================================================
// COINGECKO GLOBAL & TRENDING OVERVIEW
// ============================================================================

async function getCoinGeckoGlobal(): Promise<GlobalMarketSummary> {
  const now = Date.now();
  if (globalCache && now - globalCache.fetchedAt < GLOBAL_CACHE_TTL_MS) {
    return globalCache.data;
  }
  try {
    const resp = await fetch('https://api.coingecko.com/api/v3/global', {
      headers: { Accept: 'application/json', 'User-Agent': 'TradeWithRose/1.0' },
      signal: AbortSignal.timeout(7000),
    });
    if (!resp.ok) throw new Error(`CoinGecko Global ${resp.status}`);
    const json = (await resp.json()) as {
      data?: {
        active_cryptocurrencies?: number;
        markets?: number;
        total_market_cap?: { usd?: number };
        total_volume?: { usd?: number };
        market_cap_percentage?: { btc?: number; eth?: number };
        market_cap_change_percentage_24h_usd?: number;
      };
    };
    const d = json.data;
    if (!d) throw new Error('Empty CoinGecko Global response');

    const summary: GlobalMarketSummary = {
      btcDominance: safeNum(d.market_cap_percentage?.btc),
      ethDominance: safeNum(d.market_cap_percentage?.eth),
      totalMarketCapUsd: safeNum(d.total_market_cap?.usd),
      totalVolume24hUsd: safeNum(d.total_volume?.usd),
      marketCapChange24h: safeNum(d.market_cap_change_percentage_24h_usd),
      activeCryptocurrencies: safeNum(d.active_cryptocurrencies),
      marketsCount: safeNum(d.markets),
      source: 'CoinGecko Global API',
      updatedAt: new Date(now).toISOString(),
      status: 'live',
    };
    globalCache = { data: summary, fetchedAt: now, source: 'CoinGecko Global API' };
    return summary;
  } catch {
    if (globalCache) {
      return { ...globalCache.data, status: 'cached' };
    }
    return {
      btcDominance: null,
      ethDominance: null,
      totalMarketCapUsd: null,
      totalVolume24hUsd: null,
      marketCapChange24h: null,
      activeCryptocurrencies: null,
      marketsCount: null,
      source: 'CoinGecko Global API',
      updatedAt: null,
      status: 'unavailable',
    };
  }
}

async function getCoinGeckoTrending(): Promise<TrendingCoinItem[]> {
  const now = Date.now();
  if (trendingCache && now - trendingCache.fetchedAt < GLOBAL_CACHE_TTL_MS) {
    return trendingCache.data;
  }
  try {
    const resp = await fetch('https://api.coingecko.com/api/v3/search/trending', {
      headers: { Accept: 'application/json', 'User-Agent': 'TradeWithRose/1.0' },
      signal: AbortSignal.timeout(7000),
    });
    if (!resp.ok) throw new Error(`CoinGecko Trending ${resp.status}`);
    const json = (await resp.json()) as {
      coins?: Array<{
        item?: {
          id?: string;
          name?: string;
          symbol?: string;
          market_cap_rank?: number | null;
          thumb?: string;
          data?: { price_change_percentage_24h?: { usd?: number } };
        };
      }>;
    };
    const list: TrendingCoinItem[] = (json.coins || [])
      .map((entry) => entry.item)
      .filter((item): item is NonNullable<typeof item> => Boolean(item?.symbol))
      .slice(0, 10)
      .map((item) => ({
        id: item.id || item.symbol!,
        name: item.name || item.symbol!,
        symbol: item.symbol!.toUpperCase(),
        marketCapRank: item.market_cap_rank ?? null,
        thumb: item.thumb || '',
        priceChange24h: safeNum(item.data?.price_change_percentage_24h?.usd),
      }));

    trendingCache = { data: list, fetchedAt: now, source: 'CoinGecko Trending API' };
    return list;
  } catch {
    return trendingCache?.data || [];
  }
}

export async function getMarketOverview(): Promise<MarketOverviewResponse> {
  const [spotRes, futRes, global, trending] = await Promise.all([
    getMarketTickers('spot', 'all'),
    getMarketTickers('futures', 'all'),
    getCoinGeckoGlobal(),
    getCoinGeckoTrending(),
  ]);

  const uniqueBases = new Set<string>();
  spotRes.tickers.forEach((t) => uniqueBases.add(t.baseSymbol));
  futRes.tickers.forEach((t) => uniqueBases.add(t.baseSymbol));

  const cgHealth: ProviderHealthStatus = {
    id: 'coingecko:global',
    name: 'CoinGecko Global',
    marketType: 'global',
    status: global.status,
    count: trending.length,
    lastUpdatedAt: global.updatedAt,
  };

  return {
    global,
    trending,
    providers: [...spotRes.providers, ...futRes.providers, cgHealth],
    totalUniqueCoins: uniqueBases.size,
    totalPairs: spotRes.tickers.length + futRes.tickers.length,
  };
}

// ============================================================================
// EXCHANGE NATIVE OHLCV KLINES (1m .. 1M, plus 1Y aggregated from Monthly bars)
// ============================================================================

const BINANCE_INTERVAL: Record<KlineInterval, string> = {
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

const BYBIT_INTERVAL: Record<KlineInterval, string> = {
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

const OKX_INTERVAL: Record<KlineInterval, string> = {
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

export async function getExchangeKlines(
  exchange: ExchangeId,
  marketType: MarketCategory,
  pair: string,
  interval: KlineInterval,
  limit = 260,
): Promise<KlinesResponse> {
  const cleanPair = pair.toUpperCase().replace(/[^A-Z0-9_-]/g, '');
  const safeLimit = Math.min(Math.max(limit, 40), 500);
  const fetchLimit = interval === '1Y' ? (exchange === 'okx' ? 300 : 500) : safeLimit;
  const key = `${exchange}:${marketType}:${cleanPair}:${interval}:${safeLimit}`;
  const now = Date.now();
  const cached = klineCache.get(key);
  if (cached && now - cached.fetchedAt < KLINE_CACHE_TTL_MS) {
    return cached.data;
  }

  return dedupeInflight(`klines:${key}`, async () => {

  let candles: OhlcvCandle[] = [];
  let source = '';

  if (exchange === 'binance') {
    const basePair = cleanPair.replace(/-SWAP$/i, '').replace(/[-_]/g, '');
    const endpoint =
      marketType === 'spot'
        ? `https://api.binance.com/api/v3/klines?symbol=${encodeURIComponent(basePair)}&interval=${BINANCE_INTERVAL[interval]}&limit=${fetchLimit}`
        : `https://fapi.binance.com/fapi/v1/klines?symbol=${encodeURIComponent(basePair)}&interval=${BINANCE_INTERVAL[interval]}&limit=${fetchLimit}`;
    const resp = await fetch(endpoint, { signal: AbortSignal.timeout(7000) });
    if (!resp.ok) throw new Error(`Binance Klines API ${resp.status}`);
    const rows = (await resp.json()) as Array<Array<string | number>>;
    candles = rows.map((r) => ({
      time: Math.floor(Number(r[0]) / 1000),
      open: Number(r[1]),
      high: Number(r[2]),
      low: Number(r[3]),
      close: Number(r[4]),
      volume: Number(r[5]),
    }));
    if (interval === '1Y') {
      candles = aggregateCandlesByUtcCalendar(candles, 'year');
      source =
        marketType === 'spot'
          ? 'Binance Spot Klines (1Y Yearly)'
          : 'Binance Futures Klines (1Y Yearly)';
    } else {
      source = marketType === 'spot' ? 'Binance Spot Klines API' : 'Binance USDT-M Futures Klines API';
    }
  } else if (exchange === 'bybit') {
    const basePair = cleanPair.replace(/-SWAP$/i, '').replace(/[-_]/g, '');
    const cat = marketType === 'spot' ? 'spot' : 'linear';
    const endpoint = `https://api.bybit.com/v5/market/kline?category=${cat}&symbol=${encodeURIComponent(
      basePair,
    )}&interval=${BYBIT_INTERVAL[interval]}&limit=${fetchLimit}`;
    const resp = await fetch(endpoint, { signal: AbortSignal.timeout(7000) });
    if (!resp.ok) throw new Error(`Bybit Klines API ${resp.status}`);
    const json = (await resp.json()) as {
      retCode?: number;
      result?: { list?: Array<string[]> };
    };
    const rows = json.result?.list || [];
    candles = rows
      .map((r) => ({
        time: Math.floor(Number(r[0]) / 1000),
        open: Number(r[1]),
        high: Number(r[2]),
        low: Number(r[3]),
        close: Number(r[4]),
        volume: Number(r[5]),
      }))
      .reverse();
    if (interval === '1Y') {
      candles = aggregateCandlesByUtcCalendar(candles, 'year');
      source =
        marketType === 'spot'
          ? 'Bybit Spot v5 Kline (1Y Yearly)'
          : 'Bybit Linear v5 Kline (1Y Yearly)';
    } else {
      source = marketType === 'spot' ? 'Bybit Spot v5 Kline API' : 'Bybit Linear v5 Kline API';
    }
  } else if (exchange === 'okx') {
    const okxInst = cleanPair.includes('-')
      ? cleanPair
      : marketType === 'futures'
        ? `${cleanPair.replace(/USDT$/, '')}-USDT-SWAP`
        : `${cleanPair.replace(/USDT$/, '')}-USDT`;
    const endpoint = `https://www.okx.com/api/v5/market/candles?instId=${encodeURIComponent(
      okxInst,
    )}&bar=${OKX_INTERVAL[interval]}&limit=${Math.min(fetchLimit, 300)}`;
    const resp = await fetch(endpoint, { signal: AbortSignal.timeout(7000) });
    if (!resp.ok) throw new Error(`OKX Candles API ${resp.status}`);
    const json = (await resp.json()) as { data?: Array<string[]> };
    const rows = json.data || [];
    candles = rows
      .map((r) => ({
        time: Math.floor(Number(r[0]) / 1000),
        open: Number(r[1]),
        high: Number(r[2]),
        low: Number(r[3]),
        close: Number(r[4]),
        volume: Number(r[5]),
      }))
      .reverse();
    if (interval === '1Y') {
      candles = aggregateCandlesByUtcCalendar(candles, 'year');
      source = marketType === 'spot' ? 'OKX Spot Candles (1Y Yearly)' : 'OKX SWAP Candles (1Y Yearly)';
    } else {
      source = marketType === 'spot' ? 'OKX Spot Candles API' : 'OKX SWAP Candles API';
    }
  } else {
    // MEXC Spot supports native 1m, 5m, 15m, 30m, 60m, 4h, 1d, 1W, 1M;
    // for 3m and 12h we fetch genuine MEXC base candles and align-aggregate cleanly,
    // and for 1Y we aggregate native 1M (or 1W fallback) candles strictly by UTC calendar year.
    if (marketType === 'futures') {
      throw new Error(
        'MEXC USDT Perpetual Futures REST/WS API is blocked (HTTP 403) in this region. Switch to Binance, Bybit, or OKX for live Futures candles.',
      );
    }
    const basePair = cleanPair.replace(/-SWAP$/i, '').replace(/[-_]/g, '');
    const mexcNativeMap: Partial<Record<KlineInterval, string>> = {
      '1m': '1m',
      '5m': '5m',
      '15m': '15m',
      '30m': '30m',
      '1h': '60m',
      '4h': '4h',
      '1d': '1d',
      '1w': '1W',
      '1M': '1M',
    };
    const nativeIv = mexcNativeMap[interval];
    if (nativeIv) {
      const resp = await fetch(
        `https://api.mexc.com/api/v3/klines?symbol=${encodeURIComponent(basePair)}&interval=${nativeIv}&limit=${fetchLimit}`,
        { signal: AbortSignal.timeout(7000) },
      );
      if (resp.ok) {
        const rows = (await resp.json()) as Array<Array<string | number>>;
        candles = rows.map((r) => ({
          time: Math.floor(Number(r[0]) / 1000),
          open: Number(r[1]),
          high: Number(r[2]),
          low: Number(r[3]),
          close: Number(r[4]),
          volume: Number(r[5]),
        }));
        source = 'MEXC Spot Klines API';
      } else if (interval === '1M') {
        const fbResp = await fetch(
          `https://api.mexc.com/api/v3/klines?symbol=${encodeURIComponent(basePair)}&interval=1W&limit=500`,
          { signal: AbortSignal.timeout(7000) },
        );
        if (!fbResp.ok) throw new Error(`MEXC Spot Klines API ${fbResp.status}`);
        const fbRows = (await fbResp.json()) as Array<Array<string | number>>;
        const weekly = fbRows.map((r) => ({
          time: Math.floor(Number(r[0]) / 1000),
          open: Number(r[1]),
          high: Number(r[2]),
          low: Number(r[3]),
          close: Number(r[4]),
          volume: Number(r[5]),
        }));
        candles = aggregateCandlesByUtcCalendar(weekly, 'month').slice(-safeLimit);
        source = 'MEXC Spot Klines (1W Monthly)';
      } else {
        throw new Error(`MEXC Spot Klines API ${resp.status}`);
      }
    } else if (interval === '1Y') {
      const resp = await fetch(
        `https://api.mexc.com/api/v3/klines?symbol=${encodeURIComponent(basePair)}&interval=1M&limit=500`,
        { signal: AbortSignal.timeout(7000) },
      );
      if (resp.ok) {
        const rows = (await resp.json()) as Array<Array<string | number>>;
        const monthly = rows.map((r) => ({
          time: Math.floor(Number(r[0]) / 1000),
          open: Number(r[1]),
          high: Number(r[2]),
          low: Number(r[3]),
          close: Number(r[4]),
          volume: Number(r[5]),
        }));
        candles = aggregateCandlesByUtcCalendar(monthly, 'year');
        source = 'MEXC Spot Klines (1Y Yearly)';
      } else {
        const fbResp = await fetch(
          `https://api.mexc.com/api/v3/klines?symbol=${encodeURIComponent(basePair)}&interval=1W&limit=1000`,
          { signal: AbortSignal.timeout(7000) },
        );
        if (!fbResp.ok) throw new Error(`MEXC Spot Klines API ${fbResp.status}`);
        const fbRows = (await fbResp.json()) as Array<Array<string | number>>;
        const weekly = fbRows.map((r) => ({
          time: Math.floor(Number(r[0]) / 1000),
          open: Number(r[1]),
          high: Number(r[2]),
          low: Number(r[3]),
          close: Number(r[4]),
          volume: Number(r[5]),
        }));
        candles = aggregateCandlesByUtcCalendar(weekly, 'year');
        source = 'MEXC Spot Klines (1Y Yearly)';
      }
    } else {
      const basePlan: Record<'3m' | '12h', { src: string; factor: number; sec: number }> = {
        '3m': { src: '1m', factor: 3, sec: 180 },
        '12h': { src: '4h', factor: 3, sec: 43200 },
      };
      const plan = basePlan[interval as '3m' | '12h'];
      const fetchLim = Math.min(safeLimit * plan.factor, 1000);
      const resp = await fetch(
        `https://api.mexc.com/api/v3/klines?symbol=${encodeURIComponent(basePair)}&interval=${plan.src}&limit=${fetchLim}`,
        { signal: AbortSignal.timeout(7000) },
      );
      if (!resp.ok) throw new Error(`MEXC Spot Klines API ${resp.status}`);
      const rows = (await resp.json()) as Array<Array<string | number>>;
      const rawCandles = rows.map((r) => ({
        time: Math.floor(Number(r[0]) / 1000),
        open: Number(r[1]),
        high: Number(r[2]),
        low: Number(r[3]),
        close: Number(r[4]),
        volume: Number(r[5]),
      }));
      candles = aggregateCandles(rawCandles, plan.sec).slice(-safeLimit);
      source = `MEXC Spot Klines (${plan.src} aligned)`;
    }
  }

  const exchangeLabelMap: Record<ExchangeId, KlinesResponse['exchange']> = {
    binance: 'Binance',
    bybit: 'Bybit',
    okx: 'OKX',
    mexc: 'MEXC',
  };

  const out: KlinesResponse = {
    exchange: exchangeLabelMap[exchange],
    marketType,
    pair: cleanPair,
    interval,
    source,
    updatedAt: new Date().toISOString(),
    candles,
  };
  klineCache.set(key, { data: out, fetchedAt: Date.now(), source });
  return out;
  });
}

// ============================================================================
// VISIBLE EXCHANGE ORDER BOOK DEPTH (FOR ACTUAL ORDER-BOOK LIQUIDITY)
// ============================================================================

export async function getExchangeOrderBook(
  exchange: ExchangeId,
  marketType: MarketCategory,
  pair: string,
  limit = 25,
): Promise<OrderBookSnapshot> {
  const cleanPair = pair.toUpperCase().replace(/[^A-Z0-9_-]/g, '');
  const safeLimit = Math.min(Math.max(limit, 10), 50);
  const key = `${exchange}:${marketType}:${cleanPair}:${safeLimit}`;
  const now = Date.now();
  const cached = orderBookCache.get(key);
  if (cached && now - cached.fetchedAt < ORDERBOOK_CACHE_TTL_MS) {
    return cached.data;
  }

  let bids: OrderBookLevel[] = [];
  let asks: OrderBookLevel[] = [];
  let source = '';

  const mapRows = (rows: Array<[string | number, string | number]>): OrderBookLevel[] =>
    rows
      .map(([p, q]) => {
        const price = Number(p);
        const size = Number(q);
        return { price, size, notionalUsd: price * size };
      })
      .filter((r) => Number.isFinite(r.price) && Number.isFinite(r.size) && r.size > 0);

  if (exchange === 'binance') {
    const basePair = cleanPair.replace(/-SWAP$/i, '').replace(/[-_]/g, '');
    const url =
      marketType === 'spot'
        ? `https://api.binance.com/api/v3/depth?symbol=${encodeURIComponent(basePair)}&limit=${safeLimit}`
        : `https://fapi.binance.com/fapi/v1/depth?symbol=${encodeURIComponent(basePair)}&limit=${safeLimit}`;
    const resp = await fetch(url, { signal: AbortSignal.timeout(5000) });
    if (!resp.ok) throw new Error(`Binance Depth API ${resp.status}`);
    const json = (await resp.json()) as {
      bids?: Array<[string, string]>;
      asks?: Array<[string, string]>;
    };
    bids = mapRows(json.bids || []);
    asks = mapRows(json.asks || []);
    source = marketType === 'spot' ? 'Binance Spot Order Book' : 'Binance Futures Order Book';
  } else if (exchange === 'bybit') {
    const basePair = cleanPair.replace(/-SWAP$/i, '').replace(/[-_]/g, '');
    const cat = marketType === 'spot' ? 'spot' : 'linear';
    const resp = await fetch(
      `https://api.bybit.com/v5/market/orderbook?category=${cat}&symbol=${encodeURIComponent(basePair)}&limit=${safeLimit}`,
      { signal: AbortSignal.timeout(5000) },
    );
    if (!resp.ok) throw new Error(`Bybit Orderbook API ${resp.status}`);
    const json = (await resp.json()) as {
      result?: { b?: Array<[string, string]>; a?: Array<[string, string]> };
    };
    bids = mapRows(json.result?.b || []);
    asks = mapRows(json.result?.a || []);
    source = marketType === 'spot' ? 'Bybit Spot Order Book' : 'Bybit Linear Order Book';
  } else if (exchange === 'okx') {
    const okxInst = cleanPair.includes('-')
      ? cleanPair
      : marketType === 'futures'
        ? `${cleanPair.replace(/USDT$/, '')}-USDT-SWAP`
        : `${cleanPair.replace(/USDT$/, '')}-USDT`;
    const resp = await fetch(
      `https://www.okx.com/api/v5/market/books?instId=${encodeURIComponent(okxInst)}&sz=${safeLimit}`,
      { signal: AbortSignal.timeout(5000) },
    );
    if (!resp.ok) throw new Error(`OKX Orderbook API ${resp.status}`);
    const json = (await resp.json()) as {
      data?: Array<{ bids?: Array<[string, string]>; asks?: Array<[string, string]> }>;
    };
    const book = json.data?.[0];
    bids = mapRows(book?.bids || []);
    asks = mapRows(book?.asks || []);
    source = marketType === 'spot' ? 'OKX Spot Order Book' : 'OKX SWAP Order Book';
  } else {
    if (marketType === 'futures') {
      throw new Error('MEXC Futures order book is unavailable due to edge API restriction (HTTP 403).');
    }
    const basePair = cleanPair.replace(/-SWAP$/i, '').replace(/[-_]/g, '');
    const resp = await fetch(
      `https://api.mexc.com/api/v3/depth?symbol=${encodeURIComponent(basePair)}&limit=${safeLimit}`,
      { signal: AbortSignal.timeout(5000) },
    );
    if (!resp.ok) throw new Error(`MEXC Depth API ${resp.status}`);
    const json = (await resp.json()) as {
      bids?: Array<[string, string]>;
      asks?: Array<[string, string]>;
    };
    bids = mapRows(json.bids || []);
    asks = mapRows(json.asks || []);
    source = 'MEXC Spot Order Book';
  }

  const exchangeLabelMap: Record<ExchangeId, OrderBookSnapshot['exchange']> = {
    binance: 'Binance',
    bybit: 'Bybit',
    okx: 'OKX',
    mexc: 'MEXC',
  };

  const out: OrderBookSnapshot = {
    exchange: exchangeLabelMap[exchange],
    exchangeId: exchange,
    marketType,
    pair: cleanPair,
    source,
    isLiveWs: false,
    updatedAt: new Date().toISOString(),
    bids,
    asks,
  };
  orderBookCache.set(key, { data: out, fetchedAt: now, source });
  return out;
}

export async function getAssetDetails(baseSymbol: string): Promise<{
  baseSymbol: string;
  spotMarkets: MarketTickerItem[];
  futuresMarkets: MarketTickerItem[];
  updatedAt: string;
}> {
  const sym = baseSymbol.toUpperCase().replace(/[^A-Z0-9]/g, '');
  const [spot, fut] = await Promise.all([
    getMarketTickers('spot', 'all'),
    getMarketTickers('futures', 'all'),
  ]);
  return {
    baseSymbol: sym,
    spotMarkets: spot.tickers.filter((t) => t.baseSymbol === sym),
    futuresMarkets: fut.tickers.filter((t) => t.baseSymbol === sym),
    updatedAt: new Date().toISOString(),
  };
}

// ============================================================================
// REAL WILDER'S RSI HEATMAP (COMPUTED FROM LIVE EXCHANGE OHLCV CANDLES ONLY)
// ============================================================================

export function computeWilderRsiSeries(closes: number[], period = 14): { latest: number | null; previous: number | null } {
  const clean = closes.filter((c) => Number.isFinite(c) && c > 0);
  if (clean.length < period + 1) {
    return { latest: null, previous: null };
  }

  let gainSum = 0;
  let lossSum = 0;
  for (let i = 1; i <= period; i++) {
    const diff = clean[i] - clean[i - 1];
    if (diff >= 0) gainSum += diff;
    else lossSum += Math.abs(diff);
  }

  let avgGain = gainSum / period;
  let avgLoss = lossSum / period;

  const rsiFromAvgs = (g: number, l: number): number => {
    if (l === 0 && g === 0) return 50;
    if (l === 0) return 100;
    if (g === 0) return 0;
    const rs = g / l;
    return 100 - 100 / (1 + rs);
  };

  let prevRsi: number | null = rsiFromAvgs(avgGain, avgLoss);
  let currentRsi = prevRsi;

  for (let i = period + 1; i < clean.length; i++) {
    prevRsi = currentRsi;
    const diff = clean[i] - clean[i - 1];
    const gain = diff > 0 ? diff : 0;
    const loss = diff < 0 ? Math.abs(diff) : 0;
    avgGain = (avgGain * (period - 1) + gain) / period;
    avgLoss = (avgLoss * (period - 1) + loss) / period;
    currentRsi = rsiFromAvgs(avgGain, avgLoss);
  }

  return {
    latest: Number(currentRsi.toFixed(2)),
    previous: prevRsi !== null ? Number(prevRsi.toFixed(2)) : null,
  };
}

function classifyRsiCondition(rsi: number, overbought: number, oversold: number): RsiCondition {
  if (rsi >= overbought) return 'overbought';
  if (rsi <= oversold) return 'oversold';
  if (rsi >= 55) return 'bullish';
  if (rsi <= 45) return 'bearish';
  return 'neutral';
}

const EXCHANGE_LABEL_LOOKUP: Record<ExchangeId, ExchangeLabel> = {
  binance: 'Binance',
  bybit: 'Bybit',
  okx: 'OKX',
  mexc: 'MEXC',
};

export async function getLiveRsiHeatmap(options: {
  exchange?: 'all' | ExchangeId;
  marketType?: MarketCategory;
  timeframe?: KlineInterval;
  period?: number;
  overbought?: number;
  oversold?: number;
  limit?: number;
}): Promise<RsiHeatmapResponse> {
  const requestedEx: 'all' | ExchangeId = options.exchange || 'all';
  // Enforce Futures-only perpetual contracts (never Spot data)
  const marketType: 'futures' = 'futures';
  const timeframe: KlineInterval = options.timeframe || '1h';
  const period = Math.min(Math.max(Math.round(options.period ?? 14), 5), 30);
  const overbought = Math.min(Math.max(Math.round(options.overbought ?? 70), 55), 95);
  const oversold = Math.min(Math.max(Math.round(options.oversold ?? 30), 5), 45);
  const limit = Math.min(Math.max(Math.round(options.limit ?? 28), 8), 48);

  const cacheKey = `${requestedEx}:${marketType}:${timeframe}:${period}:${overbought}:${oversold}:${limit}`;
  const now = Date.now();
  const cached = rsiHeatmapCache.get(cacheKey);
  if (cached && now - cached.fetchedAt < RSI_CACHE_TTL_MS) {
    return cached.data;
  }

  return dedupeInflight(`rsi:${cacheKey}`, async () => {

  const futuresTickersRes = await getMarketTickers('futures', requestedEx);
  const activeProviders = futuresTickersRes.providers;
  if (futuresTickersRes.tickers.length === 0) {
    const reason =
      activeProviders.find((p) => p.error)?.error ||
      'Unable to retrieve active Futures contracts from exchange endpoints.';
    return {
      exchangeId: requestedEx,
      exchange: requestedEx === 'all' ? 'All Futures Exchanges' : EXCHANGE_LABEL_LOOKUP[requestedEx],
      marketType,
      timeframe,
      period,
      overbought,
      oversold,
      status: 'unavailable',
      source: 'Exchange Futures OHLCV Klines',
      updatedAt: new Date().toISOString(),
      items: [],
      providers: activeProviders,
      error: reason,
    };
  }

  const excludedBases = new Set(['USDC', 'FDUSD', 'TUSD', 'USDP', 'USDD', 'DAI', 'BUSD', 'PYUSD', 'USDE', 'USD1', 'EUR']);
  const eligible = futuresTickersRes.tickers.filter(
    (t) => t.marketType === 'futures' && !excludedBases.has(t.baseSymbol) && t.lastPrice > 0,
  );

  // When "all" is selected, balance representation fairly across every connected Futures exchange
  let candidates: MarketTickerItem[] = [];
  if (requestedEx === 'all') {
    const byEx = new Map<ExchangeId, MarketTickerItem[]>();
    for (const t of eligible) {
      if (!byEx.has(t.exchangeId)) byEx.set(t.exchangeId, []);
      byEx.get(t.exchangeId)!.push(t);
    }
    for (const list of byEx.values()) {
      list.sort((a, b) => b.volume24hUsd - a.volume24hUsd);
    }
    const perEx = Math.max(4, Math.ceil(limit / Math.max(1, byEx.size)));
    for (const list of byEx.values()) {
      candidates.push(...list.slice(0, perEx));
    }
    candidates = candidates.sort((a, b) => b.volume24hUsd - a.volume24hUsd).slice(0, limit);
  } else {
    candidates = [...eligible].sort((a, b) => b.volume24hUsd - a.volume24hUsd).slice(0, limit);
  }

  const klineLimit = Math.max(period * 6, 110);
  const results: RsiHeatmapItem[] = [];
  const batchSize = 8;
  let failureCount = 0;

  for (let i = 0; i < candidates.length; i += batchSize) {
    const batch = candidates.slice(i, i + batchSize);
    const settled = await Promise.allSettled(
      batch.map(async (ticker): Promise<RsiHeatmapItem> => {
        try {
          const klines = await getExchangeKlines(
            ticker.exchangeId,
            'futures',
            ticker.pair,
            timeframe,
            klineLimit,
          );
          if (!klines.candles || klines.candles.length < period + 2) {
            return {
              symbol: ticker.baseSymbol,
              pair: ticker.pair,
              displayPair: ticker.displayPair,
              exchangeId: ticker.exchangeId,
              exchange: ticker.exchange,
              marketType: 'futures',
              contractType: 'USDT-PERP',
              lastPrice: ticker.lastPrice,
              change24h: ticker.change24h,
              volume24hUsd: ticker.volume24hUsd,
              rsi: null,
              prevRsi: null,
              condition: 'unavailable',
              candleTime: null,
              candleCount: klines.candles?.length || 0,
            };
          }
          const closes = klines.candles.map((c) => c.close);
          const { latest, previous } = computeWilderRsiSeries(closes, period);
          const lastCandle = klines.candles[klines.candles.length - 1];
          return {
            symbol: ticker.baseSymbol,
            pair: ticker.pair,
            displayPair: ticker.displayPair,
            exchangeId: ticker.exchangeId,
            exchange: ticker.exchange,
            marketType: 'futures',
            contractType: 'USDT-PERP',
            lastPrice: lastCandle?.close || ticker.lastPrice,
            change24h: ticker.change24h,
            volume24hUsd: ticker.volume24hUsd,
            rsi: latest,
            prevRsi: previous,
            condition: latest !== null ? classifyRsiCondition(latest, overbought, oversold) : 'unavailable',
            candleTime: lastCandle?.time || Math.floor(Date.now() / 1000),
            candleCount: klines.candles.length,
          };
        } catch {
          failureCount += 1;
          return {
            symbol: ticker.baseSymbol,
            pair: ticker.pair,
            displayPair: ticker.displayPair,
            exchangeId: ticker.exchangeId,
            exchange: ticker.exchange,
            marketType: 'futures',
            contractType: 'USDT-PERP',
            lastPrice: ticker.lastPrice,
            change24h: ticker.change24h,
            volume24hUsd: ticker.volume24hUsd,
            rsi: null,
            prevRsi: null,
            condition: 'unavailable',
            candleTime: null,
            candleCount: 0,
          };
        }
      }),
    );

    for (const outcome of settled) {
      if (outcome.status === 'fulfilled') {
        results.push(outcome.value);
      }
    }
  }

  const validRsiCount = results.filter((r) => r.rsi !== null).length;
  if (validRsiCount === 0 && cached) {
    return {
      ...cached.data,
      status: 'cached',
      providers: activeProviders,
      error: `Live Futures RSI refresh experienced timeouts (${failureCount}).`,
    };
  }

  const exchangeName =
    requestedEx === 'all' ? 'All Futures Exchanges' : `${EXCHANGE_LABEL_LOOKUP[requestedEx]} Futures`;

  const payload: RsiHeatmapResponse = {
    exchangeId: requestedEx,
    exchange: exchangeName,
    marketType,
    timeframe,
    period,
    overbought,
    oversold,
    status: validRsiCount > 0 ? 'live' : 'unavailable',
    source: `${exchangeName} · Wilder RSI(${period}) · ${timeframe}`,
    updatedAt: new Date().toISOString(),
    items: results,
    providers: activeProviders,
    ...(validRsiCount === 0
      ? { error: `No exchange returned sufficient Futures candle history for ${timeframe}.` }
      : {}),
  };

  if (validRsiCount > 0) {
    rsiHeatmapCache.set(cacheKey, {
      data: payload,
      fetchedAt: Date.now(),
      source: payload.source,
    });
  }

  return payload;
  });
}

// ============================================================================
// FUTURES-ONLY CRYPTO BUBBLES (MULTI-TIMEFRAME 1m / 5m / 15m / 1h / 4h / 24h)
// ============================================================================

const FUTURES_EXCHANGE_PRIORITY: Record<ExchangeId, number> = {
  binance: 4,
  bybit: 3,
  okx: 2,
  mexc: 1,
};

function normalizeCanonicalFuturesSymbol(symbol: string): string {
  const trimmed = symbol.trim();
  const noLowerK = /^k(?=[A-Z0-9]{2,})/.test(trimmed) ? trimmed.slice(1) : trimmed;
  const clean = noLowerK.toUpperCase().replace(/[^A-Z0-9]/g, '');
  return clean.replace(/^(1000000|100000|10000|1000|100|1M)(?=[A-Z]{2,})/, '') || clean;
}

function findReferencePriceMinutesAgo(
  candles: Array<{ time: number; open: number; close: number }>,
  minutesAgo: number,
  fallbackIndexFromEnd: number,
): number | undefined {
  if (candles.length === 0) return undefined;
  const latestTime = candles[candles.length - 1].time;
  const targetSec = latestTime - minutesAgo * 60;

  let bestAtOrBefore: number | undefined;
  let bestDelta = Infinity;

  for (let i = candles.length - 1; i >= 0; i--) {
    const c = candles[i];
    if (c.time <= targetSec) {
      const delta = targetSec - c.time;
      // Within 3 minutes of exact timestamp target, use its close (exact boundary before target window)
      if (delta <= 180 && Number.isFinite(c.close) && c.close > 0) {
        bestAtOrBefore = c.close;
      }
      break;
    }
    const afterDelta = c.time - targetSec;
    if (afterDelta < bestDelta) {
      bestDelta = afterDelta;
    }
  }

  if (bestAtOrBefore !== undefined) return bestAtOrBefore;

  if (candles.length >= fallbackIndexFromEnd) {
    const c = candles[candles.length - fallbackIndexFromEnd];
    if (c && Number.isFinite(c.close) && c.close > 0) return c.close;
  }

  const oldest = candles[0];
  if (
    oldest &&
    latestTime - oldest.time >= minutesAgo * 60 * 0.85 &&
    Number.isFinite(oldest.open) &&
    oldest.open > 0
  ) {
    return oldest.open;
  }

  return undefined;
}

async function fetchFuturesMultiTfOpens(
  exchange: ExchangeId,
  pair: string,
): Promise<Partial<Record<BubbleTimeframe, number>>> {
  const cacheKey = `${exchange}:${pair}`;
  const now = Date.now();
  const cached = futuresMultiTfRefCache.get(cacheKey);
  if (cached && now - cached.fetchedAt < FUTURES_MULTI_TF_TTL_MS) {
    return cached.opens;
  }

  return dedupeInflight(`multitf:${cacheKey}`, async () => {
    const klines = await getExchangeKlines(exchange, 'futures', pair, '1m', 245);
    const candles = klines.candles || [];
    const opens: Partial<Record<BubbleTimeframe, number>> = {};

    const p1m = findReferencePriceMinutesAgo(candles, 1, 2);
    if (p1m) opens['1m'] = p1m;

    const p5m = findReferencePriceMinutesAgo(candles, 5, 6);
    if (p5m) opens['5m'] = p5m;

    const p15m = findReferencePriceMinutesAgo(candles, 15, 16);
    if (p15m) opens['15m'] = p15m;

    const p1h = findReferencePriceMinutesAgo(candles, 60, 61);
    if (p1h) opens['1h'] = p1h;

    const p4h = findReferencePriceMinutesAgo(candles, 240, 241);
    if (p4h) opens['4h'] = p4h;

    futuresMultiTfRefCache.set(cacheKey, { fetchedAt: Date.now(), opens });
    return opens;
  });
}

export async function getFuturesContractChanges(
  exchange: ExchangeId,
  pair: string,
): Promise<{
  exchangeId: ExchangeId;
  pair: string;
  lastPrice: number | null;
  changes: Record<BubbleTimeframe, number | null>;
  refOpens: Partial<Record<BubbleTimeframe, number>>;
  updatedAt: string;
}> {
  const feed = await getCachedFeed(exchange, 'futures');
  const ticker = feed.items.find((t) => t.pair === pair);
  const opens = await fetchFuturesMultiTfOpens(exchange, pair).catch(
    () => ({}) as Partial<Record<BubbleTimeframe, number>>,
  );
  const lastPrice = ticker?.lastPrice ?? null;

  const refOpen24h =
    ticker && ticker.lastPrice > 0 && 1 + ticker.change24h / 100 > 0
      ? ticker.lastPrice / (1 + ticker.change24h / 100)
      : undefined;
  if (refOpen24h) opens['24h'] = refOpen24h;

  const pct = (tf: BubbleTimeframe): number | null => {
    if (tf === '24h') return ticker ? Number(ticker.change24h.toFixed(2)) : null;
    const ref = opens[tf];
    if (!lastPrice || !ref || ref <= 0) return null;
    return Number((((lastPrice - ref) / ref) * 100).toFixed(2));
  };

  return {
    exchangeId: exchange,
    pair,
    lastPrice,
    changes: {
      '1m': pct('1m'),
      '5m': pct('5m'),
      '15m': pct('15m'),
      '1h': pct('1h'),
      '4h': pct('4h'),
      '24h': pct('24h'),
    },
    refOpens: opens,
    updatedAt: new Date().toISOString(),
  };
}

export async function getFuturesBubblesData(options: {
  exchange?: 'all' | ExchangeId;
  timeframe?: BubbleTimeframe;
  limit?: number;
}): Promise<FuturesBubblesResponse> {
  const exchangeFilter: 'all' | ExchangeId = options.exchange || 'all';
  const timeframe: BubbleTimeframe = options.timeframe || '1h';
  const limit = Math.min(Math.max(Math.round(options.limit ?? 240), 20), 400);

  const respKey = `${exchangeFilter}:${timeframe}:${limit}`;
  const now = Date.now();
  const cachedResp = futuresBubblesRespCache.get(respKey);
  const ttl = 10_000;
  if (cachedResp && now - cachedResp.fetchedAt < ttl) {
    return cachedResp.data;
  }

  return dedupeInflight(`bubbles:${respKey}`, async () => {
  const futuresRes = await getMarketTickers('futures', exchangeFilter);
  const liveTickers = applyLiveOverlay(futuresRes.tickers);
  // Strictly enforce USDT Perpetual Futures contracts only (never Spot, never COIN-M)
  const allActive = liveTickers.filter(
    (t) =>
      t.marketType === 'futures' &&
      t.contractType === 'USDT-PERP' &&
      t.quoteSymbol === 'USDT' &&
      t.lastPrice > 0,
  );

  if (allActive.length === 0) {
    if (cachedResp) {
      return {
        ...cachedResp.data,
        status: 'cached',
        providers: futuresRes.providers,
        error: futuresRes.providers.find((p) => p.error)?.error || 'Futures exchange feeds temporarily unreachable.',
      };
    }
    return {
      exchangeFilter,
      timeframe,
      marketType: 'futures',
      status: 'unavailable',
      totalActiveContracts: 0,
      items: [],
      providers: futuresRes.providers,
      updatedAt: new Date().toISOString(),
      error: futuresRes.providers.find((p) => p.error)?.error || 'No live Futures contracts available.',
    };
  }

  // Deduplicate so every canonical token appears ONCE on ONE consistently selected USDT-PERP exchange
  const dedupedByToken = new Map<string, MarketTickerItem>();
  for (const t of allActive) {
    const canon = normalizeCanonicalFuturesSymbol(t.baseSymbol);
    if (!canon) continue;
    const prev = dedupedByToken.get(canon);
    if (!prev) {
      dedupedByToken.set(canon, t);
      continue;
    }
    const curPrio = FUTURES_EXCHANGE_PRIORITY[t.exchangeId] ?? 0;
    const prevPrio = FUTURES_EXCHANGE_PRIORITY[prev.exchangeId] ?? 0;
    if (curPrio > prevPrio || (curPrio === prevPrio && t.volume24hUsd > prev.volume24hUsd)) {
      dedupedByToken.set(canon, t);
    }
  }

  const uniqueContracts = Array.from(dedupedByToken.values());

  // Balance highest volatile movers (guaranteed to catch any +/-15% 60m movers) + highest volume leaders
  const byAbsMove = [...uniqueContracts].sort((a, b) => Math.abs(b.change24h) - Math.abs(a.change24h));
  const byVol = [...uniqueContracts].sort((a, b) => b.volume24hUsd - a.volume24hUsd);
  const picked = new Map<string, MarketTickerItem>();

  for (const r of byAbsMove.slice(0, Math.ceil(limit * 0.55))) {
    picked.set(r.id, r);
  }
  for (const r of byVol) {
    if (picked.size >= limit) break;
    picked.set(r.id, r);
  }

  let selected = Array.from(picked.values());

  // Always hydrate rolling 1m reference opens across selected unique tokens so accurate 60m change
  // and +15% / -15% fast-movement alerts work in real time regardless of display timeframe
  const hydrateList = selected.slice(0, Math.min(selected.length, 190));
  const batchSize = 20;
  for (let i = 0; i < hydrateList.length; i += batchSize) {
    const batch = hydrateList.slice(i, i + batchSize);
    await Promise.allSettled(
      batch.map((t) => fetchFuturesMultiTfOpens(t.exchangeId, t.pair)),
    );
  }
  selected = hydrateList;

  const items: FuturesBubbleItem[] = selected.map((t) => {
    const canonicalSymbol = normalizeCanonicalFuturesSymbol(t.baseSymbol);
    const refCached = futuresMultiTfRefCache.get(`${t.exchangeId}:${t.pair}`)?.opens || {};
    const opens: Partial<Record<BubbleTimeframe, number>> = { ...refCached };
    if (1 + t.change24h / 100 > 0) {
      opens['24h'] = t.lastPrice / (1 + t.change24h / 100);
    }

    const calcPct = (tf: BubbleTimeframe): number | null => {
      if (tf === '24h') return Number(t.change24h.toFixed(2));
      const ref = opens[tf];
      if (!ref || ref <= 0) return null;
      return Number((((t.lastPrice - ref) / ref) * 100).toFixed(2));
    };

    const pct1h = calcPct('1h');
    const alertStatus: 'bullish' | 'bearish' | null =
      pct1h !== null && Number.isFinite(pct1h)
        ? pct1h > 15
          ? 'bullish'
          : pct1h < -15
            ? 'bearish'
            : null
        : null;

    return {
      id: t.id,
      exchange: t.exchange,
      exchangeId: t.exchangeId,
      marketType: 'futures',
      contractType: 'USDT-PERP',
      pair: t.pair,
      displayPair: t.displayPair,
      baseSymbol: t.baseSymbol,
      canonicalSymbol,
      lastPrice: t.lastPrice,
      volume24hUsd: t.volume24hUsd,
      high24h: t.high24h,
      low24h: t.low24h,
      markPrice: t.markPrice,
      indexPrice: t.indexPrice,
      fundingRate: t.fundingRate,
      openInterestUsd: t.openInterestUsd,
      tradingViewSymbol: t.tradingViewSymbol,
      changes: {
        '1m': calcPct('1m'),
        '5m': calcPct('5m'),
        '15m': calcPct('15m'),
        '1h': pct1h,
        '4h': calcPct('4h'),
        '24h': calcPct('24h'),
      },
      refOpens: opens,
      alertStatus,
      updatedAt: t.updatedAt,
    };
  });

  const payload: FuturesBubblesResponse = {
    exchangeFilter,
    timeframe,
    marketType: 'futures',
    status: 'live',
    totalActiveContracts: uniqueContracts.length,
    items,
    providers: futuresRes.providers,
    updatedAt: new Date().toISOString(),
  };

  futuresBubblesRespCache.set(respKey, {
    data: payload,
    fetchedAt: Date.now(),
    source: 'Futures Multi-Exchange Live Feed',
  });

  return payload;
  });
}

export async function getLiveBubbleMarketCaps(): Promise<LiveBubbleMarketCapResponse> {
  const now = Date.now();
  if (bubbleMarketCapCache && now - bubbleMarketCapCache.fetchedAt < BUBBLE_CAP_CACHE_TTL_MS) {
    return {
      status: 'live',
      source: bubbleMarketCapCache.source,
      updatedAt: new Date(bubbleMarketCapCache.fetchedAt).toISOString(),
      marketCaps: bubbleMarketCapCache.data,
    };
  }

  try {
    const resp = await fetch(
      'https://api.coingecko.com/api/v3/coins/markets?vs_currency=usd&order=market_cap_desc&per_page=120&page=1&sparkline=false',
      {
        headers: { Accept: 'application/json', 'User-Agent': 'TradeWithRose/1.0' },
        signal: AbortSignal.timeout(7000),
      },
    );
    if (!resp.ok) throw new Error(`CoinGecko Markets ${resp.status}`);
    const rows = (await resp.json()) as Array<{
      symbol?: string;
      market_cap?: number;
    }>;
    const caps: Record<string, number> = {};
    for (const row of rows) {
      const sym = String(row.symbol || '').toUpperCase();
      const cap = safeNum(row.market_cap);
      if (sym && cap && cap > 0 && !(sym in caps)) {
        caps[sym] = cap;
      }
    }
    bubbleMarketCapCache = {
      data: caps,
      fetchedAt: now,
      source: 'CoinGecko Live Market Cap API',
    };
    return {
      status: 'live',
      source: 'CoinGecko Live Market Cap API',
      updatedAt: new Date(now).toISOString(),
      marketCaps: caps,
    };
  } catch {
    if (bubbleMarketCapCache) {
      return {
        status: 'cached',
        source: `${bubbleMarketCapCache.source} (Cached)`,
        updatedAt: new Date(bubbleMarketCapCache.fetchedAt).toISOString(),
        marketCaps: bubbleMarketCapCache.data,
      };
    }
    return {
      status: 'unavailable',
      source: 'CoinGecko Market Cap API',
      updatedAt: null,
      marketCaps: {},
    };
  }
}

// ============================================================================
// REAL-TIME CONFIRMED FVG SCANNER (15M / 1H / 1D CLOSED-CANDLE ENGINE)
// ============================================================================

const KNOWN_TOKEN_NAMES: Record<string, string> = {
  BTC: 'Bitcoin',
  ETH: 'Ethereum',
  SOL: 'Solana',
  BNB: 'BNB',
  XRP: 'XRP',
  DOGE: 'Dogecoin',
  ADA: 'Cardano',
  AVAX: 'Avalanche',
  LINK: 'Chainlink',
  DOT: 'Polkadot',
  TON: 'Toncoin',
  SUI: 'Sui',
  APT: 'Aptos',
  ARB: 'Arbitrum',
  OP: 'Optimism',
  NEAR: 'NEAR Protocol',
  PEPE: 'Pepe',
  SHIB: 'Shiba Inu',
  LTC: 'Litecoin',
  BCH: 'Bitcoin Cash',
  TRX: 'TRON',
  ATOM: 'Cosmos',
  UNI: 'Uniswap',
  AAVE: 'Aave',
  INJ: 'Injective',
  TAO: 'Bittensor',
  FET: 'Fetch.ai',
  WIF: 'dogwifhat',
  BONK: 'Bonk',
  ENA: 'Ethena',
  JUP: 'Jupiter',
  SEI: 'Sei',
  TIA: 'Celestia',
  WLD: 'Worldcoin',
  RUNE: 'THORChain',
  HBAR: 'Hedera',
  FIL: 'Filecoin',
  XLM: 'Stellar',
  ALGO: 'Algorand',
  ICP: 'Internet Computer',
  VET: 'VeChain',
  MKR: 'Maker',
  RENDER: 'Render',
  STX: 'Stacks',
  IMX: 'Immutable',
  GALA: 'Gala',
  SAND: 'The Sandbox',
  MANA: 'Decentraland',
  CRV: 'Curve DAO',
  LDO: 'Lido DAO',
  PENDLE: 'Pendle',
  ONDO: 'Ondo',
  ETC: 'Ethereum Classic',
  KAS: 'Kaspa',
  ORDI: 'ORDI',
  TRUMP: 'Official Trump',
  PNUT: 'Peanut the Squirrel',
  EIGEN: 'EigenLayer',
  PYTH: 'Pyth Network',
  STRK: 'Starknet',
  ZK: 'ZKsync',
  ZRO: 'LayerZero',
  NOT: 'Notcoin',
  FLOKI: 'FLOKI',
  BOME: 'BOOK OF MEME',
  TAO1: 'Bittensor',
  TAOUSDT: 'Bittensor',
};

function normalizeScannerSymbolKey(symbol: string): string {
  const clean = symbol.toUpperCase().replace(/[^A-Z0-9]/g, '');
  return clean.replace(/^(1000000|100000|10000|1000|100|1M)(?=[A-Z]{2,})/, '') || clean;
}

function resolveTokenDisplayName(baseSymbol: string): string {
  const canonical = normalizeScannerSymbolKey(baseSymbol);
  return KNOWN_TOKEN_NAMES[canonical] || `${baseSymbol} Perpetual`;
}

interface DetectedFvgCandidate {
  direction: 'bullish' | 'bearish';
  gapBottom: number;
  gapTop: number;
  gapPct: number;
  remainingPct: number;
  breakLevel: number;
  breakTrigger: 'prev-candle' | 'swing';
  formedAt: number;
  barsAgo: number;
  candleTime: number;
}

function evaluateConfirmedFvgOnCandles(
  candles: OhlcvCandle[],
): { match: DetectedFvgCandidate | null; unconfirmedPending: boolean } {
  // Need at least 4 candles so indices [0..N-2] are closed and [N-1] is live unclosed bar
  if (!candles || candles.length < 6) {
    return { match: null, unconfirmedPending: false };
  }

  const liveIdx = candles.length - 1;
  const closedLastIdx = candles.length - 2;

  // Check if the live unclosed candle [N-1] is currently forming an incomplete 3-candle pattern
  let unconfirmedPending = false;
  if (liveIdx >= 2) {
    const lc0 = candles[liveIdx - 2];
    const lc1 = candles[liveIdx - 1];
    const lc2 = candles[liveIdx];
    if (lc0 && lc1 && lc2 && lc1.close > 0) {
      const formingBull =
        lc1.high > lc0.high && lc1.close > lc0.high && lc2.low > lc0.high;
      const formingBear =
        lc1.low < lc0.low && lc1.close < lc0.low && lc2.high < lc0.low;
      if (formingBull || formingBear) {
        unconfirmedPending = true;
      }
    }
  }

  // Scan ONLY closed & confirmed candle triplets [c0, c1, c2] from newest backwards (last ~12 closed bars)
  const earliestIdx = Math.max(2, closedLastIdx - 11);

  for (let i = closedLastIdx; i >= earliestIdx; i--) {
    const c0 = candles[i - 2];
    const c1 = candles[i - 1];
    const c2 = candles[i];
    if (!c0 || !c1 || !c2 || c1.close <= 0) continue;

    // Prior swing high/low across up to 6 closed candles preceding Candle 1 (c0)
    const swingStart = Math.max(0, i - 8);
    let swingHigh = 0;
    let swingLow = Infinity;
    for (let s = swingStart; s <= i - 3; s++) {
      const sb = candles[s];
      if (!sb) continue;
      if (sb.high > swingHigh) swingHigh = sb.high;
      if (sb.low < swingLow) swingLow = sb.low;
    }

    // 1. Confirmed Bullish FVG:
    // Break & close above previous candle high OR prior swing high + strict Candle 3 Low > Candle 1 High
    const bullPrevBreak = c1.high > c0.high && c1.close > c0.high;
    const bullSwingBreak =
      swingHigh > 0 &&
      ((c1.high > swingHigh && c1.close > swingHigh) ||
        (c2.high > swingHigh && c2.close > swingHigh));

    if ((bullPrevBreak || bullSwingBreak) && c2.low > c0.high) {
      const gapBottom = c0.high;
      const gapTop = c2.low;
      const gapSize = gapTop - gapBottom;
      const gapPct = (gapSize / c1.close) * 100;

      if (gapSize > 0 && gapPct >= 0.03) {
        let minLow = gapTop;
        for (let k = i + 1; k < candles.length; k++) {
          if (candles[k].low < minLow) {
            minLow = candles[k].low;
          }
        }
        if (minLow > gapBottom) {
          const remainingTop = Math.min(gapTop, minLow);
          const remainingPct = Math.max(
            1,
            Math.min(100, Math.round(((remainingTop - gapBottom) / gapSize) * 100)),
          );
          return {
            match: {
              direction: 'bullish',
              gapBottom,
              gapTop,
              gapPct: Number(gapPct.toFixed(2)),
              remainingPct,
              breakLevel: bullPrevBreak ? c0.high : swingHigh,
              breakTrigger: bullPrevBreak ? 'prev-candle' : 'swing',
              formedAt: c2.time,
              barsAgo: closedLastIdx - i,
              candleTime: c2.time,
            },
            unconfirmedPending,
          };
        }
      }
    }

    // 2. Confirmed Bearish FVG:
    // Break & close below previous candle low OR prior swing low + strict Candle 3 High < Candle 1 Low
    const bearPrevBreak = c1.low < c0.low && c1.close < c0.low;
    const bearSwingBreak =
      swingLow < Infinity &&
      ((c1.low < swingLow && c1.close < swingLow) ||
        (c2.low < swingLow && c2.close < swingLow));

    if ((bearPrevBreak || bearSwingBreak) && c2.high < c0.low) {
      const gapBottom = c2.high;
      const gapTop = c0.low;
      const gapSize = gapTop - gapBottom;
      const gapPct = (gapSize / c1.close) * 100;

      if (gapSize > 0 && gapPct >= 0.03) {
        let maxHigh = gapBottom;
        for (let k = i + 1; k < candles.length; k++) {
          if (candles[k].high > maxHigh) {
            maxHigh = candles[k].high;
          }
        }
        if (maxHigh < gapTop) {
          const remainingBottom = Math.max(gapBottom, maxHigh);
          const remainingPct = Math.max(
            1,
            Math.min(100, Math.round(((gapTop - remainingBottom) / gapSize) * 100)),
          );
          return {
            match: {
              direction: 'bearish',
              gapBottom,
              gapTop,
              gapPct: Number(gapPct.toFixed(2)),
              remainingPct,
              breakLevel: bearPrevBreak ? c0.low : swingLow,
              breakTrigger: bearPrevBreak ? 'prev-candle' : 'swing',
              formedAt: c2.time,
              barsAgo: closedLastIdx - i,
              candleTime: c2.time,
            },
            unconfirmedPending,
          };
        }
      }
    }
  }

  return { match: null, unconfirmedPending };
}

export async function getFuturesFvgScannerData(options: {
  exchange?: 'all' | ExchangeId;
  timeframe?: FvgScannerTimeframe;
  limit?: number;
}): Promise<FvgScannerResponse> {
  const exchangeFilter: 'all' | ExchangeId = options.exchange || 'binance';
  const timeframe: FvgScannerTimeframe = options.timeframe || '1h';
  const scanLimit = Math.min(Math.max(Math.round(options.limit ?? 90), 20), 140);

  const cacheKey = `${exchangeFilter}:${timeframe}:${scanLimit}`;
  const now = Date.now();
  const ttlMs =
    timeframe === '3m' || timeframe === '5m'
      ? 15_000
      : timeframe === '15m'
        ? 20_000
        : timeframe === '1h'
          ? 30_000
          : 45_000;
  const cached = fvgScannerCache.get(cacheKey);
  if (cached && now - cached.fetchedAt < ttlMs) {
    return cached.data;
  }

  return dedupeInflight(`fvg:${cacheKey}`, async () => {

  const futuresRes = await getMarketTickers('futures', exchangeFilter);
  const excludedBases = new Set([
    'USDC',
    'FDUSD',
    'TUSD',
    'USDP',
    'USDD',
    'DAI',
    'BUSD',
    'PYUSD',
    'USDE',
    'USD1',
    'EUR',
  ]);
  const allActive = futuresRes.tickers.filter(
    (t) => t.marketType === 'futures' && !excludedBases.has(t.baseSymbol) && t.lastPrice > 0,
  );

  if (allActive.length === 0) {
    if (cached) {
      return {
        ...cached.data,
        status: 'cached',
        providers: futuresRes.providers,
        error:
          futuresRes.providers.find((p) => p.error)?.error ||
          'Futures market feeds temporarily unreachable.',
      };
    }
    return {
      exchangeFilter,
      timeframe,
      marketType: 'futures',
      status: 'unavailable',
      scannedCount: 0,
      unconfirmedSkippedCount: 0,
      bullish: [],
      bearish: [],
      providers: futuresRes.providers,
      updatedAt: new Date().toISOString(),
      error:
        futuresRes.providers.find((p) => p.error)?.error ||
        'No live Futures contracts available to scan.',
    };
  }

  // Deduplicate candidate contracts cleanly (highest 24h volume per canonical token)
  const dedupedCandidates = new Map<string, MarketTickerItem>();
  for (const t of allActive) {
    const key = normalizeScannerSymbolKey(t.baseSymbol);
    const prev = dedupedCandidates.get(key);
    if (!prev || t.volume24hUsd > prev.volume24hUsd) {
      dedupedCandidates.set(key, t);
    }
  }
  const uniqueList = Array.from(dedupedCandidates.values());

  // Balance liquidity leaders and high-volatility movers across the Crypto Bubbles universe
  const byVol = [...uniqueList].sort((a, b) => b.volume24hUsd - a.volume24hUsd);
  const byMove = [...uniqueList].sort((a, b) => Math.abs(b.change24h) - Math.abs(a.change24h));
  const picked = new Map<string, MarketTickerItem>();
  const moveCap = Math.ceil(scanLimit * 0.45);
  for (const r of byMove.slice(0, moveCap)) picked.set(r.id, r);
  for (const r of byVol) {
    if (picked.size >= scanLimit) break;
    picked.set(r.id, r);
  }
  const candidates = Array.from(picked.values());

  const bullishMap = new Map<string, FvgScannerItem>();
  const bearishMap = new Map<string, FvgScannerItem>();
  let unconfirmedSkippedCount = 0;
  let scannedSuccessCount = 0;

  const batchSize = 15;
  for (let i = 0; i < candidates.length; i += batchSize) {
    const batch = candidates.slice(i, i + batchSize);
    const settled = await Promise.allSettled(
      batch.map(async (ticker) => {
        const klines = await getExchangeKlines(
          ticker.exchangeId,
          'futures',
          ticker.pair,
          timeframe,
          40,
        );
        if (!klines.candles || klines.candles.length < 6) return;
        scannedSuccessCount += 1;

        const { match, unconfirmedPending } = evaluateConfirmedFvgOnCandles(klines.candles);
        if (unconfirmedPending && !match) {
          unconfirmedSkippedCount += 1;
        }
        if (!match) return;

        const canonicalKey = normalizeScannerSymbolKey(ticker.baseSymbol);
        const liveCandlePrice = klines.candles[klines.candles.length - 1]?.close || ticker.lastPrice;

        const entry: FvgScannerItem = {
          id: `${ticker.id}:${timeframe}:${match.direction}`,
          symbol: ticker.baseSymbol,
          tokenName: resolveTokenDisplayName(ticker.baseSymbol),
          pair: ticker.pair,
          displayPair: ticker.displayPair,
          exchange: ticker.exchange,
          exchangeId: ticker.exchangeId,
          marketType: 'futures',
          lastPrice: liveCandlePrice > 0 ? liveCandlePrice : ticker.lastPrice,
          change24h: ticker.change24h,
          volume24hUsd: ticker.volume24hUsd,
          tradingViewSymbol: ticker.tradingViewSymbol,
          timeframe,
          direction: match.direction,
          confirmed: true,
          gapBottom: match.gapBottom,
          gapTop: match.gapTop,
          gapPct: match.gapPct,
          remainingPct: match.remainingPct,
          breakLevel: match.breakLevel,
          breakTrigger: match.breakTrigger,
          formedAt: match.formedAt,
          barsAgo: match.barsAgo,
          candleTime: match.candleTime,
        };

        if (match.direction === 'bullish') {
          const prev = bullishMap.get(canonicalKey);
          if (!prev || entry.barsAgo < prev.barsAgo || (entry.barsAgo === prev.barsAgo && entry.gapPct > prev.gapPct)) {
            bullishMap.set(canonicalKey, entry);
          }
        } else {
          const prev = bearishMap.get(canonicalKey);
          if (!prev || entry.barsAgo < prev.barsAgo || (entry.barsAgo === prev.barsAgo && entry.gapPct > prev.gapPct)) {
            bearishMap.set(canonicalKey, entry);
          }
        }
      }),
    );
    void settled;
  }

  if (scannedSuccessCount === 0 && cached) {
    return {
      ...cached.data,
      status: 'cached',
      providers: futuresRes.providers,
      error: `Live ${timeframe.toUpperCase()} FVG scan temporarily delayed.`,
    };
  }

  const sortFvgRows = (rows: FvgScannerItem[]) =>
    rows.sort((a, b) => {
      if (a.barsAgo !== b.barsAgo) return a.barsAgo - b.barsAgo;
      if (Math.abs(b.gapPct - a.gapPct) > 0.01) return b.gapPct - a.gapPct;
      return b.volume24hUsd - a.volume24hUsd;
    });

  const payload: FvgScannerResponse = {
    exchangeFilter,
    timeframe,
    marketType: 'futures',
    status: scannedSuccessCount > 0 ? 'live' : 'unavailable',
    scannedCount: scannedSuccessCount,
    unconfirmedSkippedCount,
    bullish: sortFvgRows(Array.from(bullishMap.values())),
    bearish: sortFvgRows(Array.from(bearishMap.values())),
    providers: futuresRes.providers,
    updatedAt: new Date().toISOString(),
    ...(scannedSuccessCount === 0
      ? { error: `Unable to retrieve ${timeframe.toUpperCase()} candles from exchange endpoints.` }
      : {}),
  };

  if (scannedSuccessCount > 0) {
    fvgScannerCache.set(cacheKey, {
      data: payload,
      fetchedAt: Date.now(),
      source: `${exchangeFilter.toUpperCase()} Futures ${timeframe} FVG Scanner`,
    });
  }

  return payload;
  });
}


