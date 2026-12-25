import { useEffect, useState } from 'react';

export interface LiveUniverseCoin {
  symbol: string;
  name: string;
  price: number;
  change24h: number;
  marketCap?: number;
  volume24h?: number;
}

export interface LiveUniverseCandle {
  time: number;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}

export interface LiveUniverseOrderLevel {
  price: number;
  qty: number;
}

export interface LiveUniverseMarketSnapshot {
  status: 'loading' | 'live' | 'cached' | 'unavailable';
  source: string;
  updatedAt: string | null;
  coins: LiveUniverseCoin[];
  candles: LiveUniverseCandle[];
  bids: LiveUniverseOrderLevel[];
  asks: LiveUniverseOrderLevel[];
}

const EMPTY_SNAPSHOT: LiveUniverseMarketSnapshot = {
  status: 'loading',
  source: 'Connecting to live exchange feeds',
  updatedAt: null,
  coins: [],
  candles: [],
  bids: [],
  asks: [],
};

function safeNum(v: unknown, fallback = 0): number {
  const n = Number(v);
  return Number.isFinite(n) ? n : fallback;
}

/**
 * Fetches genuine live market prices, BTC/USDT candlesticks, and orderbook depth
 * strictly from the website's existing authorized backend endpoints.
 * Never fabricates prices or simulated market movement.
 */
export function useLiveUniverseMarket(): LiveUniverseMarketSnapshot {
  const [snapshot, setSnapshot] = useState<LiveUniverseMarketSnapshot>(EMPTY_SNAPSHOT);

  useEffect(() => {
    let active = true;

    const loadAll = async () => {
      try {
        const [liveRes, klineRes, bookRes] = await Promise.allSettled([
          fetch('/api/market/live', { cache: 'no-store' }),
          fetch('/api/market/klines?exchange=binance&marketType=spot&symbol=BTCUSDT&interval=15m&limit=28', {
            cache: 'no-store',
          }),
          fetch('/api/market/orderbook?exchange=binance&marketType=spot&symbol=BTCUSDT&limit=14', {
            cache: 'no-store',
          }),
        ]);

        let status: LiveUniverseMarketSnapshot['status'] = 'unavailable';
        let source = 'Feed temporarily unreachable';
        let updatedAt: string | null = null;
        let coins: LiveUniverseCoin[] = [];
        let candles: LiveUniverseCandle[] = [];
        let bids: LiveUniverseOrderLevel[] = [];
        let asks: LiveUniverseOrderLevel[] = [];

        if (liveRes.status === 'fulfilled' && liveRes.value.ok) {
          const data = (await liveRes.value.json()) as {
            status?: string;
            source?: string;
            updatedAt?: string;
            coins?: Array<Record<string, unknown>>;
          };
          if (data.status === 'live') status = 'live';
          else if (data.status === 'cached') status = 'cached';
          source = data.source || 'Live Market Feed';
          updatedAt = data.updatedAt || null;
          if (Array.isArray(data.coins)) {
            coins = data.coins.slice(0, 8).map((c) => ({
              symbol: String(c.symbol || '').toUpperCase(),
              name: String(c.name || c.symbol || ''),
              price: safeNum(c.price ?? c.current_price),
              change24h: safeNum(c.change24h ?? c.price_change_percentage_24h),
              marketCap: safeNum(c.marketCap ?? c.market_cap) || undefined,
              volume24h: safeNum(c.volume24h ?? c.total_volume) || undefined,
            })).filter((c) => c.symbol && c.price > 0);
          }
        }

        if (klineRes.status === 'fulfilled' && klineRes.value.ok) {
          const kData = (await klineRes.value.json()) as {
            candles?: Array<Record<string, unknown>>;
          };
          if (Array.isArray(kData.candles)) {
            candles = kData.candles
              .slice(-28)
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

        if (bookRes.status === 'fulfilled' && bookRes.value.ok) {
          const bData = (await bookRes.value.json()) as {
            bids?: Array<unknown>;
            asks?: Array<unknown>;
          };
          const parseSide = (rows?: Array<unknown>) =>
            Array.isArray(rows)
              ? rows.slice(0, 12).map((row) => {
                  if (Array.isArray(row)) {
                    return { price: safeNum(row[0]), qty: safeNum(row[1]) };
                  }
                  const obj = row as Record<string, unknown>;
                  return { price: safeNum(obj.price), qty: safeNum(obj.qty ?? obj.quantity ?? obj.size) };
                }).filter((r) => r.price > 0 && r.qty >= 0)
              : [];
          bids = parseSide(bData.bids);
          asks = parseSide(bData.asks);
        }

        if (!active) return;

        setSnapshot((prev) => ({
          status: coins.length > 0 || candles.length > 0 ? status : prev.coins.length > 0 ? 'cached' : 'unavailable',
          source: coins.length > 0 ? source : prev.source || source,
          updatedAt: updatedAt || prev.updatedAt,
          coins: coins.length > 0 ? coins : prev.coins,
          candles: candles.length > 0 ? candles : prev.candles,
          bids: bids.length > 0 ? bids : prev.bids,
          asks: asks.length > 0 ? asks : prev.asks,
        }));
      } catch {
        if (!active) return;
        setSnapshot((prev) => ({
          ...prev,
          status: prev.coins.length > 0 ? 'cached' : 'unavailable',
          source: prev.coins.length > 0 ? prev.source : 'Live feed temporarily unreachable',
        }));
      }
    };

    void loadAll();
    const id = window.setInterval(() => {
      if (!document.hidden) void loadAll();
    }, 20000);

    return () => {
      active = false;
      window.clearInterval(id);
    };
  }, []);

  return snapshot;
}
