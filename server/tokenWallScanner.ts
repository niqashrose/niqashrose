import type {
  ExchangeId,
  ExchangeLabel,
  ExchangeWallBreakdownItem,
  Futures1hAlertItem,
  Futures1hAlertsResponse,
  MarketWallAggregate,
  TokenExchangeListingItem,
  TokenLargeOrdersResponse,
  TokenMultiExchangeWallsResponse,
} from '../src/types/market.ts';
import {
  normalizeScannerBaseSymbol,
  scanTokenExchangeListings,
} from './tokenExchangeScanner.ts';
import { getFuturesBubblesData } from './marketService.ts';
import {
  LARGE_ORDER_MIN_TRACKED_USD,
  LargeLimitOrderTracker,
  type RawExchangeOrderLevel,
} from './largeOrderWallTracker.ts';

const FETCH_TIMEOUT_MS = 5_500;
const WALL_CACHE_TTL_MS = 8_000;
const LARGE_ORDERS_POLL_TTL_MS = 4_000;
const CONTRACT_META_TTL_MS = 30 * 60_000;

export const ALERT_1H_THRESHOLD_PCT = 15;
export const ALERT_1H_RETENTION_MS = 60 * 60 * 1000; // 1 full hour

export interface OrderBookLevelTuple {
  price: number;
  qty: number;
}

/**
 * Pure helper: aggregate bid (buy/long) and ask (sell/short) order book USD walls.
 * Filters extreme far-away spoof orders beyond ±bandPct of mid-price when nearby levels exist.
 */
export function aggregateOrderBookUsd(
  bids: OrderBookLevelTuple[],
  asks: OrderBookLevelTuple[],
  contractMultiplier = 1,
  bandPct = 0.12,
): { bidWallUsd: number; askWallUsd: number; midPrice: number | null } {
  const mult = Number.isFinite(contractMultiplier) && contractMultiplier > 0 ? contractMultiplier : 1;

  const validBids = bids.filter(
    (l) => Number.isFinite(l.price) && l.price > 0 && Number.isFinite(l.qty) && l.qty > 0,
  );
  const validAsks = asks.filter(
    (l) => Number.isFinite(l.price) && l.price > 0 && Number.isFinite(l.qty) && l.qty > 0,
  );

  if (validBids.length === 0 && validAsks.length === 0) {
    return { bidWallUsd: 0, askWallUsd: 0, midPrice: null };
  }

  let bestBid = 0;
  for (const b of validBids) {
    if (b.price > bestBid) bestBid = b.price;
  }
  let bestAsk = Infinity;
  for (const a of validAsks) {
    if (a.price < bestAsk) bestAsk = a.price;
  }

  const midPrice =
    bestBid > 0 && Number.isFinite(bestAsk)
      ? (bestBid + bestAsk) / 2
      : bestBid > 0
        ? bestBid
        : Number.isFinite(bestAsk)
          ? bestAsk
          : null;

  const sumLevels = (levels: OrderBookLevelTuple[], applyBand: boolean): number => {
    let total = 0;
    for (const l of levels) {
      if (applyBand && midPrice && midPrice > 0) {
        const dist = Math.abs(l.price - midPrice) / midPrice;
        if (dist > bandPct) continue;
      }
      total += l.price * l.qty * mult;
    }
    return total;
  };

  let bidWallUsd = sumLevels(validBids, true);
  let askWallUsd = sumLevels(validAsks, true);

  // Fallback if an illiquid market only has levels outside the band
  if (bidWallUsd === 0 && validBids.length > 0) bidWallUsd = sumLevels(validBids, false);
  if (askWallUsd === 0 && validAsks.length > 0) askWallUsd = sumLevels(validAsks, false);

  return {
    bidWallUsd: Number(bidWallUsd.toFixed(2)),
    askWallUsd: Number(askWallUsd.toFixed(2)),
    midPrice,
  };
}

export interface ExecutedTradeUsd {
  side: 'buy' | 'sell';
  usd: number;
  price?: number;
}

/**
 * Pure helper: aggregate live executed Buy vs Sell trading volume in USD.
 */
export function aggregateTradeVolumeUsd(
  trades: ExecutedTradeUsd[],
): { buyVolUsd: number; sellVolUsd: number; lastPrice: number | null } {
  let buyVolUsd = 0;
  let sellVolUsd = 0;
  let lastPrice: number | null = null;

  for (const t of trades) {
    if (!Number.isFinite(t.usd) || t.usd <= 0) continue;
    if (t.side === 'buy') buyVolUsd += t.usd;
    else sellVolUsd += t.usd;
    if (lastPrice === null && t.price && Number.isFinite(t.price) && t.price > 0) {
      lastPrice = t.price;
    }
  }

  return {
    buyVolUsd: Number(buyVolUsd.toFixed(2)),
    sellVolUsd: Number(sellVolUsd.toFixed(2)),
    lastPrice,
  };
}

/**
 * Pure helper: aggregate per-exchange wall entries into a cross-exchange summary.
 */
export function summarizeMarketWalls(items: ExchangeWallBreakdownItem[]): MarketWallAggregate {
  const valid = items
    .filter((i) => i.totalWallUsd > 0)
    .sort((a, b) => b.totalWallUsd - a.totalWallUsd);

  let longBuyUsd = 0;
  let shortSellUsd = 0;
  const ratios: number[] = [];

  for (const item of valid) {
    longBuyUsd += item.bidWallUsd;
    shortSellUsd += item.askWallUsd;
    if (item.longShortRatio !== null && Number.isFinite(item.longShortRatio) && item.longShortRatio > 0) {
      ratios.push(item.longShortRatio);
    }
  }

  const totalUsd = longBuyUsd + shortSellUsd;
  const longBuyPct = totalUsd > 0 ? Number(((longBuyUsd / totalUsd) * 100).toFixed(2)) : 50;
  const shortSellPct = totalUsd > 0 ? Number((100 - longBuyPct).toFixed(2)) : 50;

  const dominantSide: 'buy' | 'sell' | 'neutral' =
    totalUsd <= 0
      ? 'neutral'
      : longBuyPct >= 50.5
        ? 'buy'
        : shortSellPct >= 50.5
          ? 'sell'
          : 'neutral';

  const avgLongShortRatio =
    ratios.length > 0
      ? Number((ratios.reduce((sum, r) => sum + r, 0) / ratios.length).toFixed(3))
      : null;

  return {
    exchangeCount: valid.length,
    longBuyUsd: Number(longBuyUsd.toFixed(2)),
    shortSellUsd: Number(shortSellUsd.toFixed(2)),
    totalUsd: Number(totalUsd.toFixed(2)),
    longBuyPct,
    shortSellPct,
    dominantSide,
    avgLongShortRatio,
    exchanges: valid,
  };
}

export interface Sticky1hSample {
  id: string;
  symbol: string;
  pair: string;
  exchangeId: ExchangeId;
  exchange: ExchangeLabel;
  change1hPct: number | null;
  lastPrice: number;
}

/**
 * Pure, deterministic sticky 1-hour alert tracker for Futures tokens moving >= +15% or <= -15% in 1H.
 * Once triggered, an alert persists and blinks for 60 full minutes even if the 1H change cools down.
 */
export class StickyFutures1hAlertTracker {
  private readonly store = new Map<string, Omit<Futures1hAlertItem, 'remainingMs'>>();
  private readonly thresholdPct: number;
  private readonly retentionMs: number;

  constructor(thresholdPct = ALERT_1H_THRESHOLD_PCT, retentionMs = ALERT_1H_RETENTION_MS) {
    this.thresholdPct = thresholdPct;
    this.retentionMs = retentionMs;
  }

  ingest(samples: Sticky1hSample[], nowMs = Date.now()): Futures1hAlertItem[] {
    // 1. Prune expired alerts (>= 1 hour elapsed)
    for (const [key, item] of this.store.entries()) {
      if (nowMs >= item.expiresAt) {
        this.store.delete(key);
      }
    }

    // 2. Process live samples
    for (const sample of samples) {
      const pct = sample.change1hPct;
      if (pct === null || !Number.isFinite(pct)) continue;
      const key = sample.symbol.toUpperCase();
      if (!key) continue;

      const isTriggered = pct >= this.thresholdPct || pct <= -this.thresholdPct;
      const existing = this.store.get(key);

      if (isTriggered) {
        const direction: 'bullish' | 'bearish' = pct >= this.thresholdPct ? 'bullish' : 'bearish';
        if (existing) {
          const flipped = existing.direction !== direction;
          const peakChange1hPct = flipped
            ? pct
            : Math.abs(pct) > Math.abs(existing.peakChange1hPct)
              ? pct
              : existing.peakChange1hPct;

          this.store.set(key, {
            ...existing,
            pair: sample.pair,
            exchangeId: sample.exchangeId,
            exchange: sample.exchange,
            direction,
            currentChange1hPct: Number(pct.toFixed(2)),
            peakChange1hPct: Number(peakChange1hPct.toFixed(2)),
            lastPrice: sample.lastPrice > 0 ? sample.lastPrice : existing.lastPrice,
            triggeredAt: flipped ? nowMs : existing.triggeredAt,
            expiresAt: nowMs + this.retentionMs,
          });
        } else {
          this.store.set(key, {
            id: sample.id || `${sample.exchangeId}:${sample.pair}`,
            symbol: key,
            pair: sample.pair,
            exchangeId: sample.exchangeId,
            exchange: sample.exchange,
            direction,
            currentChange1hPct: Number(pct.toFixed(2)),
            peakChange1hPct: Number(pct.toFixed(2)),
            lastPrice: sample.lastPrice,
            triggeredAt: nowMs,
            expiresAt: nowMs + this.retentionMs,
          });
        }
      } else if (existing) {
        // Still within the 1-hour retention window: keep blinking and refresh live price/change
        this.store.set(key, {
          ...existing,
          currentChange1hPct: Number(pct.toFixed(2)),
          lastPrice: sample.lastPrice > 0 ? sample.lastPrice : existing.lastPrice,
        });
      }
    }

    return this.getActive(nowMs);
  }

  getActive(nowMs = Date.now()): Futures1hAlertItem[] {
    const out: Futures1hAlertItem[] = [];
    for (const [key, item] of this.store.entries()) {
      if (nowMs >= item.expiresAt) {
        this.store.delete(key);
        continue;
      }
      out.push({
        ...item,
        remainingMs: Math.max(0, item.expiresAt - nowMs),
      });
    }
    return out.sort((a, b) => {
      const peakDiff = Math.abs(b.peakChange1hPct) - Math.abs(a.peakChange1hPct);
      if (Math.abs(peakDiff) > 0.5) return peakDiff;
      return b.triggeredAt - a.triggeredAt;
    });
  }
}

// ---------- Live Network Helpers & Contract Multipliers ----------

async function fetchJson<T>(url: string, init?: RequestInit): Promise<T | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);
  try {
    const resp = await fetch(url, {
      ...init,
      headers: {
        Accept: 'application/json',
        'User-Agent': 'TradeWithRose-WallScanner/1.0',
        ...(init?.headers || {}),
      },
      signal: controller.signal,
    });
    if (!resp.ok) return null;
    return (await resp.json()) as T;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

function parseTupleLevels(raw: unknown): OrderBookLevelTuple[] {
  if (!Array.isArray(raw)) return [];
  const out: OrderBookLevelTuple[] = [];
  for (const row of raw) {
    if (Array.isArray(row) && row.length >= 2) {
      const price = Number(row[0]);
      const qty = Number(row[1]);
      if (Number.isFinite(price) && price > 0 && Number.isFinite(qty) && qty > 0) {
        out.push({ price, qty });
      }
    } else if (row && typeof row === 'object') {
      const obj = row as Record<string, unknown>;
      const price = Number(obj.p ?? obj.px ?? obj.price);
      const qty = Number(obj.s ?? obj.sz ?? obj.size ?? obj.qty);
      if (Number.isFinite(price) && price > 0 && Number.isFinite(qty) && qty > 0) {
        out.push({ price, qty });
      }
    }
  }
  return out;
}

// Contract size caches (OKX ctVal, Gate.io quanto_multiplier, MEXC contractSize, HTX contract_size, KuCoin multiplier)
interface ContractMetaCache {
  updatedAt: number;
  okxCtVal: Map<string, number>;
  gateQuanto: Map<string, number>;
  mexcSize: Map<string, number>;
  htxSize: Map<string, number>;
  kucoinMult: Map<string, number>;
}

let contractMetaCache: ContractMetaCache | null = null;
let inflightContractMeta: Promise<ContractMetaCache> | null = null;

async function getContractMultipliers(): Promise<ContractMetaCache> {
  if (contractMetaCache && Date.now() - contractMetaCache.updatedAt < CONTRACT_META_TTL_MS) {
    return contractMetaCache;
  }
  if (!inflightContractMeta) {
    inflightContractMeta = (async () => {
      const okxCtVal = new Map<string, number>();
      const gateQuanto = new Map<string, number>();
      const mexcSize = new Map<string, number>();
      const htxSize = new Map<string, number>();
      const kucoinMult = new Map<string, number>();

      await Promise.allSettled([
        (async () => {
          const json = await fetchJson<{ data?: Array<{ instId?: string; ctVal?: string }> }>(
            'https://www.okx.com/api/v5/public/instruments?instType=SWAP',
          );
          for (const row of json?.data || []) {
            const v = Number(row.ctVal);
            if (row.instId && Number.isFinite(v) && v > 0) okxCtVal.set(row.instId.toUpperCase(), v);
          }
        })(),
        (async () => {
          const list = await fetchJson<Array<{ name?: string; quanto_multiplier?: string }>>(
            'https://api.gateio.ws/api/v4/futures/usdt/contracts',
          );
          for (const row of list || []) {
            const v = Number(row.quanto_multiplier);
            if (row.name && Number.isFinite(v) && v > 0) gateQuanto.set(row.name.toUpperCase(), v);
          }
        })(),
        (async () => {
          const json = await fetchJson<{ data?: Array<{ symbol?: string; contractSize?: number }> }>(
            'https://contract.mexc.com/api/v1/contract/detail',
          );
          for (const row of json?.data || []) {
            const v = Number(row.contractSize);
            if (row.symbol && Number.isFinite(v) && v > 0) mexcSize.set(row.symbol.toUpperCase(), v);
          }
        })(),
        (async () => {
          const json = await fetchJson<{ data?: Array<{ contract_code?: string; contract_size?: number }> }>(
            'https://api.hbdm.com/linear-swap-api/v1/swap_contract_info',
          );
          for (const row of json?.data || []) {
            const v = Number(row.contract_size);
            if (row.contract_code && Number.isFinite(v) && v > 0) {
              htxSize.set(row.contract_code.toUpperCase(), v);
            }
          }
        })(),
        (async () => {
          const json = await fetchJson<{ data?: Array<{ symbol?: string; multiplier?: number }> }>(
            'https://api-futures.kucoin.com/api/v1/contracts/active',
          );
          for (const row of json?.data || []) {
            const v = Number(row.multiplier);
            if (row.symbol && Number.isFinite(v) && v > 0) {
              kucoinMult.set(row.symbol.toUpperCase(), v);
            }
          }
        })(),
      ]);

      const meta: ContractMetaCache = {
        updatedAt: Date.now(),
        okxCtVal,
        gateQuanto,
        mexcSize,
        htxSize,
        kucoinMult,
      };
      contractMetaCache = meta;
      return meta;
    })().finally(() => {
      inflightContractMeta = null;
    });
  }
  return inflightContractMeta;
}

interface WallFetchResult {
  item: ExchangeWallBreakdownItem;
  rawLevels: RawExchangeOrderLevel[];
}

function makeBreakdownItem(
  exchangeId: string,
  exchange: string,
  marketType: 'spot' | 'futures',
  pair: string,
  bids: OrderBookLevelTuple[],
  asks: OrderBookLevelTuple[],
  multiplier = 1,
  longShortRatio: number | null = null,
): WallFetchResult | null {
  const { bidWallUsd, askWallUsd, midPrice } = aggregateOrderBookUsd(bids, asks, multiplier);
  const totalWallUsd = Number((bidWallUsd + askWallUsd).toFixed(2));
  if (totalWallUsd <= 0) return null;
  const bidPct = Number(((bidWallUsd / totalWallUsd) * 100).toFixed(2));
  const askPct = Number((100 - bidPct).toFixed(2));

  const mult = Number.isFinite(multiplier) && multiplier > 0 ? multiplier : 1;
  const rawLevels: RawExchangeOrderLevel[] = [];

  for (const b of bids) {
    if (!Number.isFinite(b.price) || b.price <= 0 || !Number.isFinite(b.qty) || b.qty <= 0) continue;
    const qtyBase = b.qty * mult;
    const usd = b.price * qtyBase;
    if (usd >= 250) {
      rawLevels.push({ exchangeId, exchange, side: 'bid', price: b.price, qtyBase, usd });
    }
  }
  for (const a of asks) {
    if (!Number.isFinite(a.price) || a.price <= 0 || !Number.isFinite(a.qty) || a.qty <= 0) continue;
    const qtyBase = a.qty * mult;
    const usd = a.price * qtyBase;
    if (usd >= 250) {
      rawLevels.push({ exchangeId, exchange, side: 'ask', price: a.price, qtyBase, usd });
    }
  }

  return {
    item: {
      exchangeId,
      exchange,
      marketType,
      pair,
      bidWallUsd,
      askWallUsd,
      totalWallUsd,
      bidPct,
      askPct,
      midPrice,
      longShortRatio,
    },
    rawLevels,
  };
}

// ---------- Per-Exchange Futures Wall Fetcher ----------

async function fetchSingleFuturesWall(
  listing: TokenExchangeListingItem,
  meta: ContractMetaCache,
): Promise<WallFetchResult | null> {
  const base = listing.baseSymbol.toUpperCase();
  const quote = listing.quoteAsset.toUpperCase() || 'USDT';

  switch (listing.exchangeId) {
    case 'binance': {
      const sym = `${base}${quote}`;
      const [book, lsData] = await Promise.all([
        fetchJson<{ bids?: unknown[]; asks?: unknown[] }>(
          `https://fapi.binance.com/fapi/v1/depth?symbol=${encodeURIComponent(sym)}&limit=500`,
        ),
        fetchJson<Array<{ longShortRatio?: string }>>(
          `https://fapi.binance.com/futures/data/globalLongShortAccountRatio?symbol=${encodeURIComponent(sym)}&period=5m&limit=1`,
        ),
      ]);
      const ratio = Number(lsData?.[0]?.longShortRatio);
      return makeBreakdownItem(
        'binance',
        'Binance Futures',
        'futures',
        listing.pair,
        parseTupleLevels(book?.bids),
        parseTupleLevels(book?.asks),
        1,
        Number.isFinite(ratio) && ratio > 0 ? ratio : null,
      );
    }

    case 'bybit': {
      const sym = `${base}${quote}`;
      const [book, lsData] = await Promise.all([
        fetchJson<{ result?: { b?: unknown[]; a?: unknown[] } }>(
          `https://api.bybit.com/v5/market/orderbook?category=linear&symbol=${encodeURIComponent(sym)}&limit=200`,
        ),
        fetchJson<{ result?: { list?: Array<{ buyRatio?: string; sellRatio?: string }> } }>(
          `https://api.bybit.com/v5/market/account-ratio?category=linear&symbol=${encodeURIComponent(sym)}&period=5min&limit=1`,
        ),
      ]);
      const row = lsData?.result?.list?.[0];
      const buyR = Number(row?.buyRatio);
      const sellR = Number(row?.sellRatio);
      const ratio = Number.isFinite(buyR) && Number.isFinite(sellR) && sellR > 0 ? buyR / sellR : null;
      return makeBreakdownItem(
        'bybit',
        'Bybit Futures',
        'futures',
        listing.pair,
        parseTupleLevels(book?.result?.b),
        parseTupleLevels(book?.result?.a),
        1,
        ratio,
      );
    }

    case 'okx': {
      const instId = `${base}-${quote}-SWAP`;
      const [book, lsData] = await Promise.all([
        fetchJson<{ data?: Array<{ bids?: unknown[]; asks?: unknown[] }> }>(
          `https://www.okx.com/api/v5/market/books?instId=${encodeURIComponent(instId)}&sz=100`,
        ),
        fetchJson<{ data?: Array<[string, string]> }>(
          `https://www.okx.com/api/v5/rubik/stat/contracts/long-short-account-ratio?ccy=${encodeURIComponent(base)}&period=5m`,
        ),
      ]);
      const ctVal = meta.okxCtVal.get(instId.toUpperCase()) ?? 1;
      const ratio = Number(lsData?.data?.[0]?.[1]);
      return makeBreakdownItem(
        'okx',
        'OKX Futures',
        'futures',
        listing.pair,
        parseTupleLevels(book?.data?.[0]?.bids),
        parseTupleLevels(book?.data?.[0]?.asks),
        ctVal,
        Number.isFinite(ratio) && ratio > 0 ? ratio : null,
      );
    }

    case 'bitget': {
      const sym = `${base}${quote}`;
      const book = await fetchJson<{ data?: { bids?: unknown[]; asks?: unknown[] } }>(
        `https://api.bitget.com/api/v2/mix/market/merge-depth?productType=USDT-FUTURES&symbol=${encodeURIComponent(sym)}&limit=100`,
      );
      return makeBreakdownItem(
        'bitget',
        'Bitget Futures',
        'futures',
        listing.pair,
        parseTupleLevels(book?.data?.bids),
        parseTupleLevels(book?.data?.asks),
        1,
      );
    }

    case 'gateio': {
      const contract = `${base}_${quote}`;
      const book = await fetchJson<{ bids?: unknown[]; asks?: unknown[] }>(
        `https://api.gateio.ws/api/v4/futures/usdt/order_book?contract=${encodeURIComponent(contract)}&limit=100`,
      );
      const mult = meta.gateQuanto.get(contract.toUpperCase()) ?? 1;
      return makeBreakdownItem(
        'gateio',
        'Gate.io Futures',
        'futures',
        listing.pair,
        parseTupleLevels(book?.bids),
        parseTupleLevels(book?.asks),
        mult,
      );
    }

    case 'mexc': {
      const sym = `${base}_${quote}`;
      const book = await fetchJson<{ data?: { bids?: unknown[]; asks?: unknown[] } }>(
        `https://contract.mexc.com/api/v1/contract/depth/${encodeURIComponent(sym)}?limit=100`,
      );
      const mult = meta.mexcSize.get(sym.toUpperCase()) ?? 1;
      return makeBreakdownItem(
        'mexc',
        'MEXC Futures',
        'futures',
        listing.pair,
        parseTupleLevels(book?.data?.bids),
        parseTupleLevels(book?.data?.asks),
        mult,
      );
    }

    case 'bingx': {
      const sym = `${base}-${quote}`;
      const book = await fetchJson<{ data?: { bids?: unknown[]; asks?: unknown[] } }>(
        `https://open-api.bingx.com/openApi/swap/v2/quote/depth?symbol=${encodeURIComponent(sym)}&limit=100`,
      );
      return makeBreakdownItem(
        'bingx',
        'BingX Futures',
        'futures',
        listing.pair,
        parseTupleLevels(book?.data?.bids),
        parseTupleLevels(book?.data?.asks),
        1,
      );
    }

    case 'htx': {
      const code = `${base}-${quote}`;
      const book = await fetchJson<{ tick?: { bids?: unknown[]; asks?: unknown[] } }>(
        `https://api.hbdm.com/linear-swap-ex/market/depth?contract_code=${encodeURIComponent(code)}&type=step0`,
      );
      const mult = meta.htxSize.get(code.toUpperCase()) ?? 1;
      return makeBreakdownItem(
        'htx',
        'HTX Futures',
        'futures',
        listing.pair,
        parseTupleLevels(book?.tick?.bids),
        parseTupleLevels(book?.tick?.asks),
        mult,
      );
    }

    case 'hyperliquid': {
      const book = await fetchJson<{ levels?: [unknown[], unknown[]] }>(
        'https://api.hyperliquid.xyz/info',
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ type: 'l2Book', coin: listing.baseSymbol }),
        },
      );
      return makeBreakdownItem(
        'hyperliquid',
        'Hyperliquid',
        'futures',
        listing.pair,
        parseTupleLevels(book?.levels?.[0]),
        parseTupleLevels(book?.levels?.[1]),
        1,
      );
    }

    case 'kucoin': {
      const kuBase = base === 'BTC' ? 'XBT' : base;
      const sym = `${kuBase}${quote}M`;
      const book = await fetchJson<{ data?: { bids?: unknown[]; asks?: unknown[] } }>(
        `https://api-futures.kucoin.com/api/v1/level2/depth100?symbol=${encodeURIComponent(sym)}`,
      );
      const mult = meta.kucoinMult.get(sym.toUpperCase()) ?? 1;
      return makeBreakdownItem(
        'kucoin',
        'KuCoin Futures',
        'futures',
        listing.pair,
        parseTupleLevels(book?.data?.bids),
        parseTupleLevels(book?.data?.asks),
        mult,
      );
    }

    default:
      return null;
  }
}

// ---------- Per-Exchange Spot Wall Fetcher ----------

async function fetchSingleSpotWall(
  listing: TokenExchangeListingItem,
): Promise<WallFetchResult | null> {
  const base = listing.baseSymbol.toUpperCase();
  const quote = listing.quoteAsset.toUpperCase() || 'USDT';

  switch (listing.exchangeId) {
    case 'binance': {
      const sym = `${base}${quote}`;
      const book = await fetchJson<{ bids?: unknown[]; asks?: unknown[] }>(
        `https://api.binance.com/api/v3/depth?symbol=${encodeURIComponent(sym)}&limit=500`,
      );
      return makeBreakdownItem(
        'binance',
        'Binance',
        'spot',
        listing.pair,
        parseTupleLevels(book?.bids),
        parseTupleLevels(book?.asks),
      );
    }

    case 'bybit': {
      const sym = `${base}${quote}`;
      const book = await fetchJson<{ result?: { b?: unknown[]; a?: unknown[] } }>(
        `https://api.bybit.com/v5/market/orderbook?category=spot&symbol=${encodeURIComponent(sym)}&limit=200`,
      );
      return makeBreakdownItem(
        'bybit',
        'Bybit',
        'spot',
        listing.pair,
        parseTupleLevels(book?.result?.b),
        parseTupleLevels(book?.result?.a),
      );
    }

    case 'okx': {
      const instId = `${base}-${quote}`;
      const book = await fetchJson<{ data?: Array<{ bids?: unknown[]; asks?: unknown[] }> }>(
        `https://www.okx.com/api/v5/market/books?instId=${encodeURIComponent(instId)}&sz=100`,
      );
      return makeBreakdownItem(
        'okx',
        'OKX',
        'spot',
        listing.pair,
        parseTupleLevels(book?.data?.[0]?.bids),
        parseTupleLevels(book?.data?.[0]?.asks),
      );
    }

    case 'mexc': {
      const sym = `${base}${quote}`;
      const book = await fetchJson<{ bids?: unknown[]; asks?: unknown[] }>(
        `https://api.mexc.com/api/v3/depth?symbol=${encodeURIComponent(sym)}&limit=100`,
      );
      return makeBreakdownItem(
        'mexc',
        'MEXC',
        'spot',
        listing.pair,
        parseTupleLevels(book?.bids),
        parseTupleLevels(book?.asks),
      );
    }

    case 'bitget': {
      const sym = `${base}${quote}`;
      const book = await fetchJson<{ data?: { bids?: unknown[]; asks?: unknown[] } }>(
        `https://api.bitget.com/api/v2/spot/market/merge-depth?symbol=${encodeURIComponent(sym)}&limit=100`,
      );
      return makeBreakdownItem(
        'bitget',
        'Bitget',
        'spot',
        listing.pair,
        parseTupleLevels(book?.data?.bids),
        parseTupleLevels(book?.data?.asks),
      );
    }

    case 'gateio': {
      const pair = `${base}_${quote}`;
      const book = await fetchJson<{ bids?: unknown[]; asks?: unknown[] }>(
        `https://api.gateio.ws/api/v4/spot/order_book?currency_pair=${encodeURIComponent(pair)}&limit=100`,
      );
      return makeBreakdownItem(
        'gateio',
        'Gate.io',
        'spot',
        listing.pair,
        parseTupleLevels(book?.bids),
        parseTupleLevels(book?.asks),
      );
    }

    case 'kucoin': {
      const sym = `${base}-${quote}`;
      const book = await fetchJson<{ data?: { bids?: unknown[]; asks?: unknown[] } }>(
        `https://api.kucoin.com/api/v1/market/orderbook/level2_100?symbol=${encodeURIComponent(sym)}`,
      );
      return makeBreakdownItem(
        'kucoin',
        'KuCoin',
        'spot',
        listing.pair,
        parseTupleLevels(book?.data?.bids),
        parseTupleLevels(book?.data?.asks),
      );
    }

    case 'bingx': {
      const sym = `${base}-${quote}`;
      const book = await fetchJson<{ data?: { bids?: unknown[]; asks?: unknown[] } }>(
        `https://open-api.bingx.com/openApi/spot/v1/market/depth?symbol=${encodeURIComponent(sym)}&limit=100`,
      );
      return makeBreakdownItem(
        'bingx',
        'BingX',
        'spot',
        listing.pair,
        parseTupleLevels(book?.data?.bids),
        parseTupleLevels(book?.data?.asks),
      );
    }

    case 'htx': {
      const sym = `${base}${quote}`.toLowerCase();
      const book = await fetchJson<{ tick?: { bids?: unknown[]; asks?: unknown[] } }>(
        `https://api.huobi.pro/market/depth?symbol=${encodeURIComponent(sym)}&type=step0`,
      );
      return makeBreakdownItem(
        'htx',
        'HTX',
        'spot',
        listing.pair,
        parseTupleLevels(book?.tick?.bids),
        parseTupleLevels(book?.tick?.asks),
      );
    }

    case 'kraken': {
      const kBase = base === 'BTC' ? 'XBT' : base;
      const pair = `${kBase}${quote}`;
      const book = await fetchJson<{ result?: Record<string, { bids?: unknown[]; asks?: unknown[] }> }>(
        `https://api.kraken.com/0/public/Depth?pair=${encodeURIComponent(pair)}&count=100`,
      );
      const firstKey = book?.result ? Object.keys(book.result)[0] : undefined;
      const entry = firstKey ? book?.result?.[firstKey] : undefined;
      return makeBreakdownItem(
        'kraken',
        'Kraken',
        'spot',
        listing.pair,
        parseTupleLevels(entry?.bids),
        parseTupleLevels(entry?.asks),
      );
    }

    case 'coinbase': {
      const productId = `${base}-${quote}`;
      const book = await fetchJson<{ bids?: unknown[]; asks?: unknown[] }>(
        `https://api.exchange.coinbase.com/products/${encodeURIComponent(productId)}/book?level=2`,
      );
      return makeBreakdownItem(
        'coinbase',
        'Coinbase',
        'spot',
        listing.pair,
        parseTupleLevels(book?.bids),
        parseTupleLevels(book?.asks),
      );
    }

    default:
      return null;
  }
}

// ---------- Per-Exchange Live Executed Volume (Buy Vol vs Sell Vol) ----------

function makeVolumeBreakdownItem(
  exchangeId: string,
  exchange: string,
  marketType: 'spot' | 'futures',
  pair: string,
  trades: ExecutedTradeUsd[],
): ExchangeWallBreakdownItem | null {
  const { buyVolUsd, sellVolUsd, lastPrice } = aggregateTradeVolumeUsd(trades);
  const totalWallUsd = Number((buyVolUsd + sellVolUsd).toFixed(2));
  if (totalWallUsd <= 0) return null;
  const bidPct = Number(((buyVolUsd / totalWallUsd) * 100).toFixed(2));
  const askPct = Number((100 - bidPct).toFixed(2));
  return {
    exchangeId,
    exchange,
    marketType,
    pair,
    bidWallUsd: buyVolUsd,
    askWallUsd: sellVolUsd,
    totalWallUsd,
    bidPct,
    askPct,
    midPrice: lastPrice,
    longShortRatio: null,
  };
}

async function fetchSingleFuturesVol(
  listing: TokenExchangeListingItem,
  meta: ContractMetaCache,
): Promise<ExchangeWallBreakdownItem | null> {
  const base = listing.baseSymbol.toUpperCase();
  const quote = listing.quoteAsset.toUpperCase() || 'USDT';

  switch (listing.exchangeId) {
    case 'binance': {
      const sym = `${base}${quote}`;
      const rows = await fetchJson<Array<{ p?: string; q?: string; m?: boolean }>>(
        `https://fapi.binance.com/fapi/v1/aggTrades?symbol=${encodeURIComponent(sym)}&limit=400`,
      );
      if (!Array.isArray(rows)) return null;
      const trades: ExecutedTradeUsd[] = rows.map((r) => {
        const p = Number(r.p);
        const q = Number(r.q);
        return { side: r.m ? 'sell' : 'buy', usd: p * q, price: p };
      });
      return makeVolumeBreakdownItem('binance', 'Binance Futures', 'futures', listing.pair, trades);
    }

    case 'bybit': {
      const sym = `${base}${quote}`;
      const json = await fetchJson<{
        result?: { list?: Array<{ price?: string; size?: string; side?: string }> };
      }>(
        `https://api.bybit.com/v5/market/recent-trade?category=linear&symbol=${encodeURIComponent(sym)}&limit=250`,
      );
      const list = json?.result?.list;
      if (!Array.isArray(list)) return null;
      const trades: ExecutedTradeUsd[] = list.map((r) => {
        const p = Number(r.price);
        const q = Number(r.size);
        return {
          side: String(r.side || '').toLowerCase() === 'buy' ? 'buy' : 'sell',
          usd: p * q,
          price: p,
        };
      });
      return makeVolumeBreakdownItem('bybit', 'Bybit Futures', 'futures', listing.pair, trades);
    }

    case 'okx': {
      const instId = `${base}-${quote}-SWAP`;
      const json = await fetchJson<{
        data?: Array<{ px?: string; sz?: string; side?: string }>;
      }>(`https://www.okx.com/api/v5/market/trades?instId=${encodeURIComponent(instId)}&limit=250`);
      const list = json?.data;
      if (!Array.isArray(list)) return null;
      const ctVal = meta.okxCtVal.get(instId.toUpperCase()) ?? 1;
      const trades: ExecutedTradeUsd[] = list.map((r) => {
        const p = Number(r.px);
        const q = Number(r.sz);
        return {
          side: String(r.side || '').toLowerCase() === 'buy' ? 'buy' : 'sell',
          usd: p * q * ctVal,
          price: p,
        };
      });
      return makeVolumeBreakdownItem('okx', 'OKX Futures', 'futures', listing.pair, trades);
    }

    case 'bitget': {
      const sym = `${base}${quote}`;
      const json = await fetchJson<{
        data?: Array<{ price?: string; size?: string; side?: string }>;
      }>(
        `https://api.bitget.com/api/v2/mix/market/fills?productType=USDT-FUTURES&symbol=${encodeURIComponent(sym)}&limit=100`,
      );
      const list = json?.data;
      if (!Array.isArray(list)) return null;
      const trades: ExecutedTradeUsd[] = list.map((r) => {
        const p = Number(r.price);
        const q = Number(r.size);
        return {
          side: String(r.side || '').toLowerCase() === 'buy' ? 'buy' : 'sell',
          usd: p * q,
          price: p,
        };
      });
      return makeVolumeBreakdownItem('bitget', 'Bitget Futures', 'futures', listing.pair, trades);
    }

    case 'gateio': {
      const contract = `${base}_${quote}`;
      const list = await fetchJson<Array<{ price?: string; size?: number }>>(
        `https://api.gateio.ws/api/v4/futures/usdt/trades?contract=${encodeURIComponent(contract)}&limit=200`,
      );
      if (!Array.isArray(list)) return null;
      const mult = meta.gateQuanto.get(contract.toUpperCase()) ?? 1;
      const trades: ExecutedTradeUsd[] = list.map((r) => {
        const p = Number(r.price);
        const sz = Number(r.size);
        return {
          side: sz >= 0 ? 'buy' : 'sell',
          usd: p * Math.abs(sz) * mult,
          price: p,
        };
      });
      return makeVolumeBreakdownItem('gateio', 'Gate.io Futures', 'futures', listing.pair, trades);
    }

    case 'mexc': {
      const sym = `${base}_${quote}`;
      const json = await fetchJson<{ data?: Array<{ p?: number; v?: number; T?: number }> }>(
        `https://contract.mexc.com/api/v1/contract/deals/${encodeURIComponent(sym)}?limit=100`,
      );
      const list = json?.data;
      if (!Array.isArray(list)) return null;
      const mult = meta.mexcSize.get(sym.toUpperCase()) ?? 1;
      const trades: ExecutedTradeUsd[] = list.map((r) => {
        const p = Number(r.p);
        const v = Number(r.v);
        return {
          side: r.T === 1 ? 'buy' : 'sell',
          usd: p * v * mult,
          price: p,
        };
      });
      return makeVolumeBreakdownItem('mexc', 'MEXC Futures', 'futures', listing.pair, trades);
    }

    case 'bingx': {
      const sym = `${base}-${quote}`;
      const json = await fetchJson<{
        data?: Array<{ price?: string; quoteQty?: string; qty?: string; isBuyerMaker?: boolean }>;
      }>(
        `https://open-api.bingx.com/openApi/swap/v2/quote/trades?symbol=${encodeURIComponent(sym)}&limit=200`,
      );
      const list = json?.data;
      if (!Array.isArray(list)) return null;
      const trades: ExecutedTradeUsd[] = list.map((r) => {
        const p = Number(r.price);
        const quoteUsd = Number(r.quoteQty) || p * Number(r.qty);
        return {
          side: r.isBuyerMaker ? 'sell' : 'buy',
          usd: quoteUsd,
          price: p,
        };
      });
      return makeVolumeBreakdownItem('bingx', 'BingX Futures', 'futures', listing.pair, trades);
    }

    default:
      return null;
  }
}

async function fetchSingleSpotVol(
  listing: TokenExchangeListingItem,
): Promise<ExchangeWallBreakdownItem | null> {
  const base = listing.baseSymbol.toUpperCase();
  const quote = listing.quoteAsset.toUpperCase() || 'USDT';

  switch (listing.exchangeId) {
    case 'binance': {
      const sym = `${base}${quote}`;
      const rows = await fetchJson<
        Array<{ price?: string; quoteQty?: string; qty?: string; isBuyerMaker?: boolean }>
      >(`https://api.binance.com/api/v3/trades?symbol=${encodeURIComponent(sym)}&limit=400`);
      if (!Array.isArray(rows)) return null;
      const trades: ExecutedTradeUsd[] = rows.map((r) => {
        const p = Number(r.price);
        const usd = Number(r.quoteQty) || p * Number(r.qty);
        return { side: r.isBuyerMaker ? 'sell' : 'buy', usd, price: p };
      });
      return makeVolumeBreakdownItem('binance', 'Binance', 'spot', listing.pair, trades);
    }

    case 'bybit': {
      const sym = `${base}${quote}`;
      const json = await fetchJson<{
        result?: { list?: Array<{ price?: string; size?: string; side?: string }> };
      }>(
        `https://api.bybit.com/v5/market/recent-trade?category=spot&symbol=${encodeURIComponent(sym)}&limit=60`,
      );
      const list = json?.result?.list;
      if (!Array.isArray(list)) return null;
      const trades: ExecutedTradeUsd[] = list.map((r) => {
        const p = Number(r.price);
        const q = Number(r.size);
        return {
          side: String(r.side || '').toLowerCase() === 'buy' ? 'buy' : 'sell',
          usd: p * q,
          price: p,
        };
      });
      return makeVolumeBreakdownItem('bybit', 'Bybit', 'spot', listing.pair, trades);
    }

    case 'okx': {
      const instId = `${base}-${quote}`;
      const json = await fetchJson<{
        data?: Array<{ px?: string; sz?: string; side?: string }>;
      }>(`https://www.okx.com/api/v5/market/trades?instId=${encodeURIComponent(instId)}&limit=250`);
      const list = json?.data;
      if (!Array.isArray(list)) return null;
      const trades: ExecutedTradeUsd[] = list.map((r) => {
        const p = Number(r.px);
        const q = Number(r.sz);
        return {
          side: String(r.side || '').toLowerCase() === 'buy' ? 'buy' : 'sell',
          usd: p * q,
          price: p,
        };
      });
      return makeVolumeBreakdownItem('okx', 'OKX', 'spot', listing.pair, trades);
    }

    case 'bitget': {
      const sym = `${base}${quote}`;
      const json = await fetchJson<{
        data?: Array<{ price?: string; size?: string; side?: string }>;
      }>(`https://api.bitget.com/api/v2/spot/market/fills?symbol=${encodeURIComponent(sym)}&limit=100`);
      const list = json?.data;
      if (!Array.isArray(list)) return null;
      const trades: ExecutedTradeUsd[] = list.map((r) => {
        const p = Number(r.price);
        const q = Number(r.size);
        return {
          side: String(r.side || '').toLowerCase() === 'buy' ? 'buy' : 'sell',
          usd: p * q,
          price: p,
        };
      });
      return makeVolumeBreakdownItem('bitget', 'Bitget', 'spot', listing.pair, trades);
    }

    case 'gateio': {
      const pair = `${base}_${quote}`;
      const list = await fetchJson<Array<{ price?: string; amount?: string; side?: string }>>(
        `https://api.gateio.ws/api/v4/spot/trades?currency_pair=${encodeURIComponent(pair)}&limit=200`,
      );
      if (!Array.isArray(list)) return null;
      const trades: ExecutedTradeUsd[] = list.map((r) => {
        const p = Number(r.price);
        const q = Number(r.amount);
        return {
          side: String(r.side || '').toLowerCase() === 'buy' ? 'buy' : 'sell',
          usd: p * q,
          price: p,
        };
      });
      return makeVolumeBreakdownItem('gateio', 'Gate.io', 'spot', listing.pair, trades);
    }

    case 'mexc': {
      const sym = `${base}${quote}`;
      const rows = await fetchJson<
        Array<{ price?: string; quoteQty?: string; qty?: string; isBuyerMaker?: boolean }>
      >(`https://api.mexc.com/api/v3/trades?symbol=${encodeURIComponent(sym)}&limit=200`);
      if (!Array.isArray(rows)) return null;
      const trades: ExecutedTradeUsd[] = rows.map((r) => {
        const p = Number(r.price);
        const usd = Number(r.quoteQty) || p * Number(r.qty);
        return { side: r.isBuyerMaker ? 'sell' : 'buy', usd, price: p };
      });
      return makeVolumeBreakdownItem('mexc', 'MEXC', 'spot', listing.pair, trades);
    }

    case 'kucoin': {
      const sym = `${base}-${quote}`;
      const json = await fetchJson<{
        data?: Array<{ price?: string; size?: string; side?: string }>;
      }>(`https://api.kucoin.com/api/v1/market/histories?symbol=${encodeURIComponent(sym)}`);
      const list = json?.data;
      if (!Array.isArray(list)) return null;
      const trades: ExecutedTradeUsd[] = list.map((r) => {
        const p = Number(r.price);
        const q = Number(r.size);
        return {
          side: String(r.side || '').toLowerCase() === 'buy' ? 'buy' : 'sell',
          usd: p * q,
          price: p,
        };
      });
      return makeVolumeBreakdownItem('kucoin', 'KuCoin', 'spot', listing.pair, trades);
    }

    default:
      return null;
  }
}

// ---------- Live 1-Hour Price Change Fetcher for Selected Token ----------

async function fetchSelectedToken1hChange(
  futuresListings: TokenExchangeListingItem[],
  spotListings: TokenExchangeListingItem[],
): Promise<{ change1hPct: number | null; lastPrice: number | null; source: string | null }> {
  const byIdFut = new Map(futuresListings.map((l) => [l.exchangeId, l]));
  const byIdSpot = new Map(spotListings.map((l) => [l.exchangeId, l]));

  // 1. Binance Futures 1m klines (61 candles = exact 60m rolling change)
  const binFut = byIdFut.get('binance');
  if (binFut) {
    const sym = `${binFut.baseSymbol.toUpperCase()}${binFut.quoteAsset.toUpperCase()}`;
    const klines = await fetchJson<Array<[number, string, string, string, string]>>(
      `https://fapi.binance.com/fapi/v1/klines?symbol=${encodeURIComponent(sym)}&interval=1m&limit=61`,
    );
    if (Array.isArray(klines) && klines.length >= 2) {
      const open60m = Number(klines[0]?.[1]);
      const lastClose = Number(klines[klines.length - 1]?.[4]);
      if (Number.isFinite(open60m) && open60m > 0 && Number.isFinite(lastClose) && lastClose > 0) {
        return {
          change1hPct: Number((((lastClose - open60m) / open60m) * 100).toFixed(2)),
          lastPrice: lastClose,
          source: 'Binance Futures 1H',
        };
      }
    }
  }

  // 2. Bybit Futures 1m klines fallback
  const bybFut = byIdFut.get('bybit');
  if (bybFut) {
    const sym = `${bybFut.baseSymbol.toUpperCase()}${bybFut.quoteAsset.toUpperCase()}`;
    const json = await fetchJson<{ result?: { list?: Array<[string, string, string, string, string]> } }>(
      `https://api.bybit.com/v5/market/kline?category=linear&symbol=${encodeURIComponent(sym)}&interval=1&limit=61`,
    );
    const list = json?.result?.list;
    if (Array.isArray(list) && list.length >= 2) {
      // Bybit returns newest first
      const lastClose = Number(list[0]?.[4]);
      const open60m = Number(list[list.length - 1]?.[1]);
      if (Number.isFinite(open60m) && open60m > 0 && Number.isFinite(lastClose) && lastClose > 0) {
        return {
          change1hPct: Number((((lastClose - open60m) / open60m) * 100).toFixed(2)),
          lastPrice: lastClose,
          source: 'Bybit Futures 1H',
        };
      }
    }
  }

  // 3. OKX Futures 1m candles fallback
  const okxFut = byIdFut.get('okx');
  if (okxFut) {
    const instId = `${okxFut.baseSymbol.toUpperCase()}-${okxFut.quoteAsset.toUpperCase()}-SWAP`;
    const json = await fetchJson<{ data?: Array<[string, string, string, string, string]> }>(
      `https://www.okx.com/api/v5/market/candles?instId=${encodeURIComponent(instId)}&bar=1m&limit=61`,
    );
    const list = json?.data;
    if (Array.isArray(list) && list.length >= 2) {
      const lastClose = Number(list[0]?.[4]);
      const open60m = Number(list[list.length - 1]?.[1]);
      if (Number.isFinite(open60m) && open60m > 0 && Number.isFinite(lastClose) && lastClose > 0) {
        return {
          change1hPct: Number((((lastClose - open60m) / open60m) * 100).toFixed(2)),
          lastPrice: lastClose,
          source: 'OKX Futures 1H',
        };
      }
    }
  }

  // 4. Binance Spot fallback
  const binSpot = byIdSpot.get('binance');
  if (binSpot) {
    const sym = `${binSpot.baseSymbol.toUpperCase()}${binSpot.quoteAsset.toUpperCase()}`;
    const klines = await fetchJson<Array<[number, string, string, string, string]>>(
      `https://api.binance.com/api/v3/klines?symbol=${encodeURIComponent(sym)}&interval=1m&limit=61`,
    );
    if (Array.isArray(klines) && klines.length >= 2) {
      const open60m = Number(klines[0]?.[1]);
      const lastClose = Number(klines[klines.length - 1]?.[4]);
      if (Number.isFinite(open60m) && open60m > 0 && Number.isFinite(lastClose) && lastClose > 0) {
        return {
          change1hPct: Number((((lastClose - open60m) / open60m) * 100).toFixed(2)),
          lastPrice: lastClose,
          source: 'Binance Spot 1H',
        };
      }
    }
  }

  return { change1hPct: null, lastPrice: null, source: null };
}

// ---------- Main Multi-Exchange Wall Scanner Endpoint Service ----------

const SUPPORTED_FUTURES_WALL_IDS = new Set([
  'binance',
  'bybit',
  'okx',
  'bitget',
  'gateio',
  'mexc',
  'bingx',
  'htx',
  'hyperliquid',
  'kucoin',
]);

const SUPPORTED_SPOT_WALL_IDS = new Set([
  'binance',
  'bybit',
  'okx',
  'mexc',
  'bitget',
  'gateio',
  'kucoin',
  'bingx',
  'htx',
  'kraken',
  'coinbase',
]);

const largeOrderTrackers = new Map<string, LargeLimitOrderTracker>();
const largeOrdersMetaCache = new Map<
  string,
  {
    fetchedAt: number;
    midPrice: number | null;
    futuresExchangeCount: number;
    spotExchangeCount: number;
  }
>();
const inflightLargeOrdersScan = new Map<string, Promise<void>>();

function getLargeOrderTracker(canonical: string): LargeLimitOrderTracker {
  let tracker = largeOrderTrackers.get(canonical);
  if (!tracker) {
    if (largeOrderTrackers.size >= 80) {
      const oldestKey = largeOrderTrackers.keys().next().value;
      if (oldestKey) largeOrderTrackers.delete(oldestKey);
    }
    tracker = new LargeLimitOrderTracker(canonical);
    largeOrderTrackers.set(canonical, tracker);
  }
  return tracker;
}

const wallCache = new Map<string, { data: TokenMultiExchangeWallsResponse; fetchedAt: number }>();
const inflightWallScans = new Map<string, Promise<TokenMultiExchangeWallsResponse>>();

export async function scanTokenMultiExchangeWalls(
  rawSymbol: string,
  forceRefresh = false,
): Promise<TokenMultiExchangeWallsResponse> {
  const canonical = normalizeScannerBaseSymbol(rawSymbol);
  if (!canonical) {
    return {
      symbol: '',
      querySymbol: rawSymbol,
      lastPrice: null,
      change1hPct: null,
      change1hSource: null,
      futures: summarizeMarketWalls([]),
      spot: summarizeMarketWalls([]),
      futuresVol: summarizeMarketWalls([]),
      spotVol: summarizeMarketWalls([]),
      status: 'unavailable',
      updatedAt: new Date().toISOString(),
      error: 'Please select a valid token symbol.',
    };
  }

  const cached = wallCache.get(canonical);
  if (!forceRefresh && cached && Date.now() - cached.fetchedAt < WALL_CACHE_TTL_MS) {
    return { ...cached.data, status: 'cached' };
  }

  const existingInflight = inflightWallScans.get(canonical);
  if (existingInflight) return existingInflight;

  const job = (async (): Promise<TokenMultiExchangeWallsResponse> => {
    const [listings, meta] = await Promise.all([
      scanTokenExchangeListings(rawSymbol, false),
      getContractMultipliers(),
    ]);

    const supportedFutVolIds = new Set(['binance', 'bybit', 'okx', 'bitget', 'gateio', 'mexc', 'bingx']);
    const supportedSpotVolIds = new Set(['binance', 'bybit', 'okx', 'bitget', 'gateio', 'mexc', 'kucoin']);

    const futTargets = listings.futuresExchanges.filter((e) => SUPPORTED_FUTURES_WALL_IDS.has(e.exchangeId));
    const spotTargets = listings.spotExchanges.filter((e) => SUPPORTED_SPOT_WALL_IDS.has(e.exchangeId));
    const futVolTargets = listings.futuresExchanges.filter((e) => supportedFutVolIds.has(e.exchangeId));
    const spotVolTargets = listings.spotExchanges.filter((e) => supportedSpotVolIds.has(e.exchangeId));

    const [futSettled, spotSettled, futVolSettled, spotVolSettled, change1h] = await Promise.all([
      Promise.allSettled(futTargets.map((l) => fetchSingleFuturesWall(l, meta))),
      Promise.allSettled(spotTargets.map((l) => fetchSingleSpotWall(l))),
      Promise.allSettled(futVolTargets.map((l) => fetchSingleFuturesVol(l, meta))),
      Promise.allSettled(spotVolTargets.map((l) => fetchSingleSpotVol(l))),
      fetchSelectedToken1hChange(listings.futuresExchanges, listings.spotExchanges),
    ]);

    const futItems: ExchangeWallBreakdownItem[] = [];
    const futRawLevels: RawExchangeOrderLevel[] = [];
    for (const r of futSettled) {
      if (r.status === 'fulfilled' && r.value) {
        futItems.push(r.value.item);
        futRawLevels.push(...r.value.rawLevels);
      }
    }

    const spotItems: ExchangeWallBreakdownItem[] = [];
    const spotRawLevels: RawExchangeOrderLevel[] = [];
    for (const r of spotSettled) {
      if (r.status === 'fulfilled' && r.value) {
        spotItems.push(r.value.item);
        spotRawLevels.push(...r.value.rawLevels);
      }
    }

    const futVolItems: ExchangeWallBreakdownItem[] = [];
    for (const r of futVolSettled) {
      if (r.status === 'fulfilled' && r.value) futVolItems.push(r.value);
    }

    const spotVolItems: ExchangeWallBreakdownItem[] = [];
    for (const r of spotVolSettled) {
      if (r.status === 'fulfilled' && r.value) spotVolItems.push(r.value);
    }

    const futures = summarizeMarketWalls(futItems);
    const spot = summarizeMarketWalls(spotItems);
    const futuresVol = summarizeMarketWalls(futVolItems);
    const spotVol = summarizeMarketWalls(spotVolItems);

    const lastPrice =
      change1h.lastPrice ??
      futures.exchanges[0]?.midPrice ??
      spot.exchanges[0]?.midPrice ??
      listings.futuresExchanges[0]?.lastPrice ??
      listings.spotExchanges[0]?.lastPrice ??
      null;

    // Feed live resting limit orders into the symbol's stateful LargeLimitOrderTracker
    const nowMs = Date.now();
    const tracker = getLargeOrderTracker(canonical);
    if (futItems.length > 0) {
      tracker.updateSnapshot({
        marketType: 'futures',
        midPrice: lastPrice ?? futItems[0]?.midPrice ?? null,
        levels: futRawLevels,
        responsiveExchangeCount: futItems.length,
        nowMs,
      });
    }
    if (spotItems.length > 0) {
      tracker.updateSnapshot({
        marketType: 'spot',
        midPrice: lastPrice ?? spotItems[0]?.midPrice ?? null,
        levels: spotRawLevels,
        responsiveExchangeCount: spotItems.length,
        nowMs,
      });
    }
    if (futItems.length > 0 || spotItems.length > 0) {
      largeOrdersMetaCache.set(canonical, {
        fetchedAt: nowMs,
        midPrice: lastPrice,
        futuresExchangeCount: futItems.length,
        spotExchangeCount: spotItems.length,
      });
    }

    const hasAnyLive =
      futures.exchangeCount > 0 ||
      spot.exchangeCount > 0 ||
      futuresVol.exchangeCount > 0 ||
      spotVol.exchangeCount > 0;

    const payload: TokenMultiExchangeWallsResponse = {
      symbol: canonical,
      querySymbol: rawSymbol,
      lastPrice,
      change1hPct: change1h.change1hPct,
      change1hSource: change1h.source,
      futures,
      spot,
      futuresVol,
      spotVol,
      status: hasAnyLive ? 'live' : 'unavailable',
      updatedAt: new Date(nowMs).toISOString(),
      ...(!hasAnyLive
        ? { error: `Live order book walls temporarily unavailable for ${canonical}.` }
        : {}),
    };

    if (payload.status === 'live') {
      wallCache.set(canonical, { data: payload, fetchedAt: nowMs });
    }
    return payload;
  })().finally(() => {
    inflightWallScans.delete(canonical);
  });

  inflightWallScans.set(canonical, job);
  return job;
}

export async function scanTokenLargeLimitOrders(
  rawSymbol: string,
  options?: {
    futuresMinUsd?: number;
    spotMinUsd?: number;
    futuresEnabled?: boolean;
    spotEnabled?: boolean;
    forceRefresh?: boolean;
  },
): Promise<TokenLargeOrdersResponse> {
  const canonical = normalizeScannerBaseSymbol(rawSymbol);
  const futuresMinUsd =
    Number.isFinite(options?.futuresMinUsd) && (options?.futuresMinUsd ?? 0) >= LARGE_ORDER_MIN_TRACKED_USD
      ? Number(options!.futuresMinUsd)
      : 100_000;
  const spotMinUsd =
    Number.isFinite(options?.spotMinUsd) && (options?.spotMinUsd ?? 0) >= LARGE_ORDER_MIN_TRACKED_USD
      ? Number(options!.spotMinUsd)
      : 100_000;
  const futuresEnabled = options?.futuresEnabled ?? true;
  const spotEnabled = options?.spotEnabled ?? true;
  const forceRefresh = options?.forceRefresh ?? false;

  if (!canonical) {
    return {
      symbol: '',
      querySymbol: rawSymbol,
      midPrice: null,
      futuresMinUsd,
      spotMinUsd,
      futuresOrders: [],
      spotOrders: [],
      futuresExchangeCount: 0,
      spotExchangeCount: 0,
      status: 'unavailable',
      updatedAt: new Date().toISOString(),
      error: 'Please select a valid token symbol.',
    };
  }

  const tracker = getLargeOrderTracker(canonical);
  const existingMeta = largeOrdersMetaCache.get(canonical);
  const isFresh =
    !forceRefresh &&
    existingMeta !== undefined &&
    Date.now() - existingMeta.fetchedAt < LARGE_ORDERS_POLL_TTL_MS;

  if (!isFresh && (futuresEnabled || spotEnabled)) {
    let inflight = inflightLargeOrdersScan.get(canonical);
    if (!inflight) {
      inflight = (async () => {
        const [listings, meta] = await Promise.all([
          scanTokenExchangeListings(rawSymbol, false),
          getContractMultipliers(),
        ]);

        const futTargets = listings.futuresExchanges.filter((e) =>
          SUPPORTED_FUTURES_WALL_IDS.has(e.exchangeId),
        );
        const spotTargets = listings.spotExchanges.filter((e) =>
          SUPPORTED_SPOT_WALL_IDS.has(e.exchangeId),
        );

        const [futSettled, spotSettled] = await Promise.all([
          Promise.allSettled(futTargets.map((l) => fetchSingleFuturesWall(l, meta))),
          Promise.allSettled(spotTargets.map((l) => fetchSingleSpotWall(l))),
        ]);

        const futItems: ExchangeWallBreakdownItem[] = [];
        const futRawLevels: RawExchangeOrderLevel[] = [];
        for (const r of futSettled) {
          if (r.status === 'fulfilled' && r.value) {
            futItems.push(r.value.item);
            futRawLevels.push(...r.value.rawLevels);
          }
        }

        const spotItems: ExchangeWallBreakdownItem[] = [];
        const spotRawLevels: RawExchangeOrderLevel[] = [];
        for (const r of spotSettled) {
          if (r.status === 'fulfilled' && r.value) {
            spotItems.push(r.value.item);
            spotRawLevels.push(...r.value.rawLevels);
          }
        }

        const midPrice =
          futItems[0]?.midPrice ??
          spotItems[0]?.midPrice ??
          listings.futuresExchanges[0]?.lastPrice ??
          listings.spotExchanges[0]?.lastPrice ??
          null;

        const nowMs = Date.now();
        if (futItems.length > 0) {
          tracker.updateSnapshot({
            marketType: 'futures',
            midPrice,
            levels: futRawLevels,
            responsiveExchangeCount: futItems.length,
            nowMs,
          });
        }
        if (spotItems.length > 0) {
          tracker.updateSnapshot({
            marketType: 'spot',
            midPrice,
            levels: spotRawLevels,
            responsiveExchangeCount: spotItems.length,
            nowMs,
          });
        }

        largeOrdersMetaCache.set(canonical, {
          fetchedAt: nowMs,
          midPrice,
          futuresExchangeCount: futItems.length,
          spotExchangeCount: spotItems.length,
        });
      })().finally(() => {
        inflightLargeOrdersScan.delete(canonical);
      });
      inflightLargeOrdersScan.set(canonical, inflight);
    }
    await inflight;
  }

  const latestMeta = largeOrdersMetaCache.get(canonical);
  const futuresOrders = futuresEnabled ? tracker.getOrders('futures', futuresMinUsd, 80) : [];
  const spotOrders = spotEnabled ? tracker.getOrders('spot', spotMinUsd, 80) : [];
  const hasAnyExchanges =
    (latestMeta?.futuresExchangeCount ?? 0) > 0 || (latestMeta?.spotExchangeCount ?? 0) > 0;

  return {
    symbol: canonical,
    querySymbol: rawSymbol,
    midPrice: latestMeta?.midPrice ?? null,
    futuresMinUsd,
    spotMinUsd,
    futuresOrders,
    spotOrders,
    futuresExchangeCount: latestMeta?.futuresExchangeCount ?? 0,
    spotExchangeCount: latestMeta?.spotExchangeCount ?? 0,
    status: hasAnyExchanges ? (isFresh ? 'cached' : 'live') : 'unavailable',
    updatedAt: new Date(latestMeta?.fetchedAt ?? Date.now()).toISOString(),
    ...(!hasAnyExchanges
      ? { error: `Live order books temporarily unavailable for ${canonical}.` }
      : {}),
  };
}

// ---------- Singleton Live 1H >=15% Sticky Futures Alert Feed ----------

const global1hAlertTracker = new StickyFutures1hAlertTracker(
  ALERT_1H_THRESHOLD_PCT,
  ALERT_1H_RETENTION_MS,
);
let last1hScanAt = 0;
let lastScannedCount = 0;
let inflight1hScan: Promise<Futures1hAlertsResponse> | null = null;
const ALERT_1H_POLL_TTL_MS = 12_000;

export async function getLiveFutures1hAlerts(forceRefresh = false): Promise<Futures1hAlertsResponse> {
  const now = Date.now();
  if (!forceRefresh && last1hScanAt > 0 && now - last1hScanAt < ALERT_1H_POLL_TTL_MS) {
    return {
      thresholdPct: ALERT_1H_THRESHOLD_PCT,
      retentionMinutes: Math.round(ALERT_1H_RETENTION_MS / 60_000),
      status: 'cached',
      alerts: global1hAlertTracker.getActive(now),
      scannedCount: lastScannedCount,
      updatedAt: new Date(last1hScanAt).toISOString(),
    };
  }

  if (!inflight1hScan) {
    inflight1hScan = (async (): Promise<Futures1hAlertsResponse> => {
      try {
        const feed = await getFuturesBubblesData({
          exchange: 'all',
          timeframe: '1h',
          limit: 220,
        });

        const samples: Sticky1hSample[] = feed.items.map((item) => ({
          id: item.id,
          symbol: item.canonicalSymbol || normalizeScannerBaseSymbol(item.baseSymbol),
          pair: item.pair,
          exchangeId: item.exchangeId,
          exchange: item.exchange,
          change1hPct: item.changes['1h'],
          lastPrice: item.lastPrice,
        }));

        const ts = Date.now();
        const alerts = global1hAlertTracker.ingest(samples, ts);
        last1hScanAt = ts;
        lastScannedCount = feed.items.length;

        return {
          thresholdPct: ALERT_1H_THRESHOLD_PCT,
          retentionMinutes: Math.round(ALERT_1H_RETENTION_MS / 60_000),
          status: feed.items.length > 0 ? 'live' : 'unavailable',
          alerts,
          scannedCount: feed.items.length,
          updatedAt: new Date(ts).toISOString(),
          ...(feed.error ? { error: feed.error } : {}),
        };
      } catch (err) {
        const ts = Date.now();
        return {
          thresholdPct: ALERT_1H_THRESHOLD_PCT,
          retentionMinutes: Math.round(ALERT_1H_RETENTION_MS / 60_000),
          status: 'unavailable',
          alerts: global1hAlertTracker.getActive(ts),
          scannedCount: lastScannedCount,
          updatedAt: new Date(ts).toISOString(),
          error: err instanceof Error ? err.message : 'Unable to scan 1H Futures movers.',
        };
      }
    })().finally(() => {
      inflight1hScan = null;
    });
  }

  return inflight1hScan;
}
