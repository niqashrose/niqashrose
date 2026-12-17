import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  computeBatchTargetRadii,
  FUTURES_EXCHANGE_PRIORITY,
  getFastMoveAlertDirection,
  normalizeCanonicalTokenKey,
} from '../lib/bubbleAlerts';
import type {
  BubbleTimeframe,
  ExchangeId,
  FastMoveAlertBubble,
  FuturesBubbleItem,
  FuturesBubblesResponse,
  MarketTickerItem,
} from '../types/market';

export function useFuturesBubblesFeed({
  futuresTickers,
  exchangeFilter,
  timeframe,
  limit = 240,
  enabled = true,
}: {
  futuresTickers: MarketTickerItem[];
  exchangeFilter: 'all' | ExchangeId;
  timeframe: BubbleTimeframe;
  limit?: number;
  enabled?: boolean;
}) {
  const [response, setResponse] = useState<FuturesBubblesResponse | null>(null);
  const [fetching, setFetching] = useState(enabled);
  const [fetchError, setFetchError] = useState<string | null>(null);
  const [lastSyncIso, setLastSyncIso] = useState<string | null>(null);

  const hasDataRef = useRef(false);
  hasDataRef.current = Boolean(response?.items && response.items.length > 0);

  const fetchFuturesBubbles = useCallback(
    async (silent = false) => {
      if (!enabled) return;
      if (!silent && !hasDataRef.current) setFetching(true);
      try {
        const qs = new URLSearchParams({
          exchange: exchangeFilter,
          timeframe,
          limit: String(Math.max(limit, 180)),
        });
        const resp = await fetch(`/api/market/futures/bubbles?${qs.toString()}`);
        const json = (await resp.json()) as FuturesBubblesResponse;
        if (!resp.ok || (json.status === 'unavailable' && (!json.items || json.items.length === 0))) {
          setFetchError(json.error || 'Futures exchange endpoints temporarily unreachable.');
        } else {
          setResponse(json);
          setFetchError(json.error || null);
          setLastSyncIso(json.updatedAt || new Date().toISOString());
        }
      } catch (err) {
        setFetchError(err instanceof Error ? err.message : 'Unable to reach Futures bubble feed.');
      } finally {
        setFetching(false);
      }
    },
    [enabled, exchangeFilter, timeframe, limit],
  );

  useEffect(() => {
    if (!enabled) return;
    fetchFuturesBubbles(false);
    // Keep 60-minute rolling baselines & cross-exchange Futures prices synced every 12s
    const timer = window.setInterval(() => fetchFuturesBubbles(true), 12_000);
    return () => window.clearInterval(timer);
  }, [enabled, fetchFuturesBubbles]);

  // Real-time WebSocket Futures ticker lookup (Futures USDT-PERP only)
  const liveFuturesMap = useMemo(() => {
    const map = new Map<string, MarketTickerItem>();
    for (const t of futuresTickers) {
      if (t.marketType === 'futures' && t.contractType === 'USDT-PERP' && t.lastPrice > 0) {
        map.set(t.id, t);
      }
    }
    return map;
  }, [futuresTickers]);

  // Merge live WS prices & deduplicate strictly to 1 exchange per canonical token (Futures USDT-PERP only)
  const items = useMemo(() => {
    const baseItems = response?.items || [];
    const dedupedByCanon = new Map<string, FuturesBubbleItem>();

    for (const item of baseItems) {
      if (item.marketType !== 'futures' || item.contractType !== 'USDT-PERP') continue;
      if (exchangeFilter !== 'all' && item.exchangeId !== exchangeFilter) continue;

      const ws = liveFuturesMap.get(item.id);
      const nextPrice = ws && ws.lastPrice > 0 ? ws.lastPrice : item.lastPrice;
      const calcTfPct = (tf: BubbleTimeframe): number | null => {
        if (tf === '24h') {
          return ws ? Number(ws.change24h.toFixed(2)) : item.changes['24h'];
        }
        const ref = item.refOpens?.[tf];
        if (!ref || ref <= 0) return item.changes[tf];
        return Number((((nextPrice - ref) / ref) * 100).toFixed(2));
      };

      const pct1h = calcTfPct('1h');
      const enriched: FuturesBubbleItem = {
        ...item,
        canonicalSymbol: item.canonicalSymbol || normalizeCanonicalTokenKey(item.baseSymbol),
        lastPrice: nextPrice,
        volume24hUsd: ws?.volume24hUsd || item.volume24hUsd,
        markPrice: ws?.markPrice ?? item.markPrice,
        indexPrice: ws?.indexPrice ?? item.indexPrice,
        fundingRate: ws?.fundingRate ?? item.fundingRate,
        openInterestUsd: ws?.openInterestUsd ?? item.openInterestUsd,
        updatedAt: ws?.updatedAt || item.updatedAt,
        changes: {
          '1m': calcTfPct('1m'),
          '5m': calcTfPct('5m'),
          '15m': calcTfPct('15m'),
          '1h': pct1h,
          '4h': calcTfPct('4h'),
          '24h': calcTfPct('24h'),
        },
        alertStatus: getFastMoveAlertDirection(pct1h),
      };

      const canon = enriched.canonicalSymbol || normalizeCanonicalTokenKey(enriched.baseSymbol);
      const prev = dedupedByCanon.get(canon);
      if (!prev) {
        dedupedByCanon.set(canon, enriched);
      } else {
        const curPrio = FUTURES_EXCHANGE_PRIORITY[enriched.exchangeId] ?? 0;
        const prevPrio = FUTURES_EXCHANGE_PRIORITY[prev.exchangeId] ?? 0;
        if (
          curPrio > prevPrio ||
          (curPrio === prevPrio && enriched.volume24hUsd > prev.volume24hUsd)
        ) {
          dedupedByCanon.set(canon, enriched);
        }
      }
    }

    return Array.from(dedupedByCanon.values());
  }, [response, liveFuturesMap, exchangeFilter]);

  // Synchronized +15% / -15% 60-minute Alert Bubbles shared identically between Crypto Bubbles & Main Trading Chart
  const activeAlertBubbles = useMemo<FastMoveAlertBubble[]>(() => {
    if (items.length === 0) return [];

    // Compute exact same target radii across the active 1H Crypto Bubbles batch so chart alert sizes match 1:1
    const pctsForRadii: number[] = [];
    const radiusItems: FuturesBubbleItem[] = [];
    for (const it of items) {
      const p1h = it.changes['1h'];
      if (p1h !== null && Number.isFinite(p1h)) {
        radiusItems.push(it);
        pctsForRadii.push(p1h);
      }
    }

    const radii = computeBatchTargetRadii(pctsForRadii, '1h', 960, 520, 1.0, 'all');
    const radiusById = new Map<string, number>();
    for (let i = 0; i < radiusItems.length; i++) {
      radiusById.set(radiusItems[i].id, radii[i] ?? 42);
    }

    const alerts: FastMoveAlertBubble[] = [];
    for (const it of items) {
      const pct60m = it.changes['1h'];
      const dir = getFastMoveAlertDirection(pct60m);
      if (!dir || pct60m === null) continue;

      alerts.push({
        id: it.id,
        baseSymbol: it.baseSymbol,
        canonicalSymbol: it.canonicalSymbol || normalizeCanonicalTokenKey(it.baseSymbol),
        exchangeId: it.exchangeId,
        exchange: it.exchange,
        marketType: 'futures',
        contractType: 'USDT-PERP',
        pair: it.pair,
        displayPair: it.displayPair,
        tradingViewSymbol: it.tradingViewSymbol,
        lastPrice: it.lastPrice,
        change60m: pct60m,
        direction: dir,
        bubbleRadius: Math.max(28, Math.min(72, radiusById.get(it.id) ?? 46)),
      });
    }

    return alerts.sort((a, b) => Math.abs(b.change60m) - Math.abs(a.change60m));
  }, [items]);

  return {
    response,
    items,
    activeAlertBubbles,
    fetching,
    fetchError,
    lastSyncIso,
    refreshBubbles: fetchFuturesBubbles,
  };
}
