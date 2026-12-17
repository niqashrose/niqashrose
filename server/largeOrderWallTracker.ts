import type {
  LargeLimitOrderExchangeShare,
  LargeLimitOrderLine,
} from '../src/types/market.ts';

export const LARGE_ORDER_MIN_TRACKED_USD = 5_000;
export const LARGE_ORDER_THRESHOLDS_USD = [
  5_000,
  10_000,
  20_000,
  50_000,
  100_000,
  200_000,
  500_000,
  1_000_000,
  5_000_000,
  10_000_000,
  20_000_000,
] as const;

export interface RawExchangeOrderLevel {
  exchangeId: string;
  exchange: string;
  side: 'bid' | 'ask';
  price: number;
  qtyBase: number;
  usd: number;
}

/**
 * Compute an adaptive clean price bucket step (~0.04% of midPrice) so resting orders
 * across multiple exchanges near the same level cluster cleanly into chart lines.
 */
export function computeOrderBucketStep(midPrice: number): number {
  if (!Number.isFinite(midPrice) || midPrice <= 0) return 1;
  const rawStep = midPrice * 0.0004;
  const magnitude = Math.pow(10, Math.floor(Math.log10(rawStep)));
  const norm = rawStep / magnitude;
  const nice = norm <= 1.2 ? 1 : norm <= 2.5 ? 2 : norm <= 6 ? 5 : 10;
  return Number((nice * magnitude).toPrecision(6));
}

export function bucketizePrice(price: number, step: number): number {
  if (!Number.isFinite(price) || price <= 0 || !Number.isFinite(step) || step <= 0) {
    return price;
  }
  const decimals = Math.max(0, Math.min(8, Math.ceil(-Math.log10(step)) + 1));
  const rounded = Math.round(price / step) * step;
  return Number(rounded.toFixed(decimals));
}

/**
 * Stateful real-time resting limit order tracker for one canonical token.
 * - Preserves `placedAtMs` for as long as the resting limit order stays on the order book.
 * - Immediately removes any limit order that disappears (cancelled or filled) from live exchanges.
 */
export class LargeLimitOrderTracker {
  private readonly symbol: string;
  private readonly activeByKey = new Map<string, LargeLimitOrderLine>();

  constructor(symbol: string) {
    this.symbol = symbol.toUpperCase();
  }

  updateSnapshot(params: {
    marketType: 'futures' | 'spot';
    midPrice: number | null;
    levels: RawExchangeOrderLevel[];
    responsiveExchangeCount: number;
    nowMs?: number;
    minStoreUsd?: number;
    bandPct?: number;
  }): void {
    const {
      marketType,
      midPrice,
      levels,
      responsiveExchangeCount,
      nowMs = Date.now(),
      minStoreUsd = LARGE_ORDER_MIN_TRACKED_USD,
      bandPct = 0.15,
    } = params;

    // Never wipe active orders if all exchanges failed transiently on this poll
    if (responsiveExchangeCount <= 0) return;

    const refPrice =
      midPrice && Number.isFinite(midPrice) && midPrice > 0
        ? midPrice
        : levels[0]?.price || 0;
    if (!Number.isFinite(refPrice) || refPrice <= 0) return;

    const step = computeOrderBucketStep(refPrice);

    // Aggregate raw levels across all exchanges into (side, bucketPrice) clusters
    const clusters = new Map<
      string,
      {
        side: 'bid' | 'ask';
        bucketPrice: number;
        totalUsd: number;
        totalQtyBase: number;
        weightedPriceNum: number;
        byExchange: Map<string, LargeLimitOrderExchangeShare>;
      }
    >();

    for (const lvl of levels) {
      if (!Number.isFinite(lvl.price) || lvl.price <= 0) continue;
      if (!Number.isFinite(lvl.usd) || lvl.usd <= 0) continue;
      if (!Number.isFinite(lvl.qtyBase) || lvl.qtyBase <= 0) continue;

      const dist = Math.abs(lvl.price - refPrice) / refPrice;
      if (dist > bandPct) continue;

      const bPrice = bucketizePrice(lvl.price, step);
      const key = `${marketType}:${lvl.side}:${bPrice}`;
      let cluster = clusters.get(key);
      if (!cluster) {
        cluster = {
          side: lvl.side,
          bucketPrice: bPrice,
          totalUsd: 0,
          totalQtyBase: 0,
          weightedPriceNum: 0,
          byExchange: new Map(),
        };
        clusters.set(key, cluster);
      }

      cluster.totalUsd += lvl.usd;
      cluster.totalQtyBase += lvl.qtyBase;
      cluster.weightedPriceNum += lvl.price * lvl.usd;

      const exPrev = cluster.byExchange.get(lvl.exchangeId);
      if (exPrev) {
        const nextUsd = exPrev.usd + lvl.usd;
        const nextQty = exPrev.qtyBase + lvl.qtyBase;
        cluster.byExchange.set(lvl.exchangeId, {
          exchangeId: lvl.exchangeId,
          exchange: lvl.exchange,
          usd: Number(nextUsd.toFixed(2)),
          qtyBase: Number(nextQty.toFixed(6)),
          price: Number(((exPrev.price * exPrev.usd + lvl.price * lvl.usd) / nextUsd).toPrecision(7)),
        });
      } else {
        cluster.byExchange.set(lvl.exchangeId, {
          exchangeId: lvl.exchangeId,
          exchange: lvl.exchange,
          usd: Number(lvl.usd.toFixed(2)),
          qtyBase: Number(lvl.qtyBase.toFixed(6)),
          price: lvl.price,
        });
      }
    }

    const seenKeys = new Set<string>();

    for (const [key, cluster] of clusters.entries()) {
      if (cluster.totalUsd < minStoreUsd) continue;
      seenKeys.add(key);

      const avgPrice = Number((cluster.weightedPriceNum / cluster.totalUsd).toPrecision(7));
      const exchanges = Array.from(cluster.byExchange.values()).sort((a, b) => b.usd - a.usd);
      const existing = this.activeByKey.get(key);

      if (existing) {
        this.activeByKey.set(key, {
          ...existing,
          price: avgPrice,
          currentUsd: Number(cluster.totalUsd.toFixed(2)),
          peakUsd: Number(Math.max(existing.peakUsd, cluster.totalUsd).toFixed(2)),
          qtyBase: Number(cluster.totalQtyBase.toFixed(6)),
          lastSeenAtMs: nowMs,
          exchangeCount: exchanges.length,
          exchanges,
        });
      } else {
        this.activeByKey.set(key, {
          id: key,
          symbol: this.symbol,
          marketType,
          side: cluster.side,
          price: avgPrice,
          bucketPrice: cluster.bucketPrice,
          currentUsd: Number(cluster.totalUsd.toFixed(2)),
          initialUsd: Number(cluster.totalUsd.toFixed(2)),
          peakUsd: Number(cluster.totalUsd.toFixed(2)),
          qtyBase: Number(cluster.totalQtyBase.toFixed(6)),
          placedAtMs: nowMs,
          lastSeenAtMs: nowMs,
          exchangeCount: exchanges.length,
          exchanges,
        });
      }
    }

    // Immediate cancellation/fill removal: delete any previously resting order for this marketType no longer on book
    const prefix = `${marketType}:`;
    for (const key of Array.from(this.activeByKey.keys())) {
      if (key.startsWith(prefix) && !seenKeys.has(key)) {
        this.activeByKey.delete(key);
      }
    }
  }

  getOrders(marketType: 'futures' | 'spot', minUsd: number, maxCount = 80): LargeLimitOrderLine[] {
    const threshold = Number.isFinite(minUsd) && minUsd > 0 ? minUsd : LARGE_ORDER_MIN_TRACKED_USD;
    const out: LargeLimitOrderLine[] = [];
    for (const order of this.activeByKey.values()) {
      if (order.marketType === marketType && order.currentUsd >= threshold) {
        out.push(order);
      }
    }
    return out
      .sort((a, b) => b.currentUsd - a.currentUsd)
      .slice(0, maxCount);
  }
}
