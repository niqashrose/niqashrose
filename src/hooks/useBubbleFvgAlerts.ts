import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { normalizeCanonicalTokenKey } from '../lib/bubbleAlerts';
import {
  evaluateBubbleFvgTimeframe,
  type BubbleFvgTimeframe,
  type BubbleFvgTimeframeState,
} from '../lib/bubbleFvgAlertEngine';
import type {
  ExchangeId,
  FastMoveAlertBubble,
  KlineInterval,
  MarketCategory,
  OhlcvCandle,
} from '../types/market';

interface CandleBucket {
  m1: OhlcvCandle[];
  h1: OhlcvCandle[];
  d1: OhlcvCandle[];
  lastM1FetchMs: number;
  lastHtfFetchMs: number;
  inFlight: boolean;
}

const M1_POLL_INTERVAL_MS = 10_000;
const HTF_POLL_INTERVAL_MS = 25_000;
const MAX_MONITORED_ALERT_TOKENS = 6;

function extractBaseFromPair(pair: string): string {
  return pair.toUpperCase().replace(/(-USDT-SWAP|-USDT|USDT)$/i, '');
}

async function fetchCandlesJson(
  exchangeId: ExchangeId,
  pair: string,
  interval: '1m' | '1h' | '1d',
  limit: number,
): Promise<OhlcvCandle[]> {
  const res = await fetch(
    `/api/market/klines?exchange=${encodeURIComponent(exchangeId)}&marketType=futures&symbol=${encodeURIComponent(
      pair,
    )}&interval=${encodeURIComponent(interval)}&limit=${limit}`,
  );
  if (!res.ok) return [];
  const json = (await res.json()) as { candles?: OhlcvCandle[] };
  return Array.isArray(json.candles) ? json.candles : [];
}

export interface UseBubbleFvgAlertsResult {
  matchedAlertBubble: FastMoveAlertBubble | null;
  state1h: BubbleFvgTimeframeState | null;
  state1d: BubbleFvgTimeframeState | null;
  /** Only populated when activeInterval is '1h' or '1d' AND the chart token has an active ±15% bubble */
  activeIntervalState: BubbleFvgTimeframeState | null;
  activeTokenAlertsCount: number;
}

export function useBubbleFvgAlerts({
  alertBubbles,
  activeExchangeId,
  activeMarketType,
  activePair,
  activeInterval,
  activeStreamCandles,
  activeLivePrice,
}: {
  alertBubbles: FastMoveAlertBubble[];
  activeExchangeId: ExchangeId;
  activeMarketType: MarketCategory;
  activePair: string;
  activeInterval: KlineInterval;
  activeStreamCandles: OhlcvCandle[];
  activeLivePrice: number | null;
}): UseBubbleFvgAlertsResult {
  const states1hRef = useRef<Map<string, BubbleFvgTimeframeState>>(new Map());
  const states1dRef = useRef<Map<string, BubbleFvgTimeframeState>>(new Map());
  const candleCacheRef = useRef<Map<string, CandleBucket>>(new Map());

  const [revision, setRevision] = useState(0);

  // Match the currently open chart against active ±15% Futures Crypto Bubbles
  const matchedAlertBubble = useMemo(() => {
    if (activeMarketType !== 'futures' || alertBubbles.length === 0) return null;
    const exact = alertBubbles.find(
      (b) => b.exchangeId === activeExchangeId && b.pair === activePair,
    );
    if (exact) return exact;
    const canonicalChart = normalizeCanonicalTokenKey(extractBaseFromPair(activePair));
    if (!canonicalChart) return null;
    return alertBubbles.find((b) => b.canonicalSymbol === canonicalChart) || null;
  }, [alertBubbles, activeExchangeId, activeMarketType, activePair]);

  const monitoredBubbles = useMemo(() => {
    if (alertBubbles.length === 0) return [];
    const sorted = [...alertBubbles];
    if (matchedAlertBubble) {
      sorted.sort((a, b) => {
        if (a.id === matchedAlertBubble.id) return -1;
        if (b.id === matchedAlertBubble.id) return 1;
        return Math.abs(b.change60m) - Math.abs(a.change60m);
      });
    } else {
      sorted.sort((a, b) => Math.abs(b.change60m) - Math.abs(a.change60m));
    }
    return sorted.slice(0, MAX_MONITORED_ALERT_TOKENS);
  }, [alertBubbles, matchedAlertBubble]);

  const evaluateAllActive = useCallback(() => {
    const nowMs = Date.now();
    const activeTokenKeys = new Set(monitoredBubbles.map((b) => b.id));

    // Prune any tokens whose Crypto Bubble (±15%) is no longer active on screen
    let changed = false;
    for (const k of Array.from(states1hRef.current.keys())) {
      if (!activeTokenKeys.has(k)) {
        states1hRef.current.delete(k);
        candleCacheRef.current.delete(k);
        changed = true;
      }
    }
    for (const k of Array.from(states1dRef.current.keys())) {
      if (!activeTokenKeys.has(k)) {
        states1dRef.current.delete(k);
        changed = true;
      }
    }

    for (const bubble of monitoredBubbles) {
      const isChartToken = matchedAlertBubble?.id === bubble.id;
      const bucket = candleCacheRef.current.get(bubble.id);
      if (isChartToken && bucket && activeStreamCandles.length >= 3) {
        if (activeInterval === '1m') bucket.m1 = activeStreamCandles;
        else if (activeInterval === '1h') bucket.h1 = activeStreamCandles;
        else if (activeInterval === '1d') bucket.d1 = activeStreamCandles;
      }

      // Prefer real-time WebSocket candles from the open chart for its active interval
      const m1Candles =
        isChartToken && activeInterval === '1m' && activeStreamCandles.length >= 3
          ? activeStreamCandles
          : bucket?.m1 || [];
      const h1Candles =
        isChartToken && activeInterval === '1h' && activeStreamCandles.length >= 3
          ? activeStreamCandles
          : bucket?.h1 || [];
      const d1Candles =
        isChartToken && activeInterval === '1d' && activeStreamCandles.length >= 3
          ? activeStreamCandles
          : bucket?.d1 || [];

      const livePrice =
        isChartToken && activeLivePrice !== null && activeLivePrice > 0
          ? activeLivePrice
          : bubble.lastPrice;

      // Evaluate 1H and 1D completely independently
      const prev1h = states1hRef.current.get(bubble.id) || null;
      const next1h = evaluateBubbleFvgTimeframe(prev1h, {
        tokenKey: bubble.id,
        canonicalSymbol: bubble.canonicalSymbol,
        timeframe: '1h',
        alertBubble: bubble,
        htfCandles: h1Candles,
        m1Candles,
        livePrice,
        nowMs,
      });
      if (
        !prev1h ||
        prev1h.coverLineActive !== next1h.coverLineActive ||
        prev1h.counterLineActive !== next1h.counterLineActive ||
        prev1h.coverLinePrice !== next1h.coverLinePrice ||
        prev1h.counterLinePrice !== next1h.counterLinePrice ||
        prev1h.coverAreaActive !== next1h.coverAreaActive ||
        prev1h.status !== next1h.status ||
        prev1h.mode !== next1h.mode
      ) {
        changed = true;
      }
      states1hRef.current.set(bubble.id, next1h);

      const prev1d = states1dRef.current.get(bubble.id) || null;
      const next1d = evaluateBubbleFvgTimeframe(prev1d, {
        tokenKey: bubble.id,
        canonicalSymbol: bubble.canonicalSymbol,
        timeframe: '1d',
        alertBubble: bubble,
        htfCandles: d1Candles,
        m1Candles,
        livePrice,
        nowMs,
      });
      if (
        !prev1d ||
        prev1d.coverLineActive !== next1d.coverLineActive ||
        prev1d.counterLineActive !== next1d.counterLineActive ||
        prev1d.coverLinePrice !== next1d.coverLinePrice ||
        prev1d.counterLinePrice !== next1d.counterLinePrice ||
        prev1d.coverAreaActive !== next1d.coverAreaActive ||
        prev1d.status !== next1d.status ||
        prev1d.mode !== next1d.mode
      ) {
        changed = true;
      }
      states1dRef.current.set(bubble.id, next1d);
    }

    if (changed) {
      setRevision((r) => r + 1);
    }
  }, [monitoredBubbles, matchedAlertBubble, activeInterval, activeStreamCandles, activeLivePrice]);

  // Evaluate immediately on live stream ticks, bubble changes, or candle changes
  useEffect(() => {
    evaluateAllActive();
  }, [evaluateAllActive]);

  // Sync missing/stale 1m, 1h, and 1d klines cleanly for active alert bubbles + run 5s stagnation timer
  useEffect(() => {
    if (monitoredBubbles.length === 0) return;

    let cancelled = false;

    const syncCandles = async () => {
      const nowMs = Date.now();
      await Promise.allSettled(
        monitoredBubbles.map(async (bubble) => {
          const isChartToken = matchedAlertBubble?.id === bubble.id;
          let bucket = candleCacheRef.current.get(bubble.id);
          if (!bucket) {
            bucket = {
              m1: [],
              h1: [],
              d1: [],
              lastM1FetchMs: 0,
              lastHtfFetchMs: 0,
              inFlight: false,
            };
            candleCacheRef.current.set(bubble.id, bucket);
          }
          if (bucket.inFlight) return;

          const needM1 =
            !(isChartToken && activeInterval === '1m' && activeStreamCandles.length >= 3) &&
            (bucket.m1.length === 0 || nowMs - bucket.lastM1FetchMs >= M1_POLL_INTERVAL_MS);
          const needH1 =
            !(isChartToken && activeInterval === '1h' && activeStreamCandles.length >= 3) &&
            (bucket.h1.length === 0 || nowMs - bucket.lastHtfFetchMs >= HTF_POLL_INTERVAL_MS);
          const needD1 =
            !(isChartToken && activeInterval === '1d' && activeStreamCandles.length >= 3) &&
            (bucket.d1.length === 0 || nowMs - bucket.lastHtfFetchMs >= HTF_POLL_INTERVAL_MS);

          if (!needM1 && !needH1 && !needD1) return;

          bucket.inFlight = true;
          try {
            const [m1Res, h1Res, d1Res] = await Promise.all([
              needM1 ? fetchCandlesJson(bubble.exchangeId, bubble.pair, '1m', 180) : null,
              needH1 ? fetchCandlesJson(bubble.exchangeId, bubble.pair, '1h', 160) : null,
              needD1 ? fetchCandlesJson(bubble.exchangeId, bubble.pair, '1d', 160) : null,
            ]);
            if (cancelled) return;
            const fetchDoneMs = Date.now();
            if (m1Res && m1Res.length > 0) {
              bucket.m1 = m1Res;
              bucket.lastM1FetchMs = fetchDoneMs;
            }
            if (h1Res && h1Res.length > 0) {
              bucket.h1 = h1Res;
              bucket.lastHtfFetchMs = fetchDoneMs;
            }
            if (d1Res && d1Res.length > 0) {
              bucket.d1 = d1Res;
              bucket.lastHtfFetchMs = fetchDoneMs;
            }
          } catch {
            // Keep existing cached real candles if exchange request temporarily fails
          } finally {
            bucket.inFlight = false;
          }
        }),
      );

      if (!cancelled) {
        evaluateAllActive();
      }
    };

    syncCandles();
    const timer = window.setInterval(() => {
      syncCandles();
      evaluateAllActive();
    }, 5_000);

    return () => {
      cancelled = true;
      window.clearInterval(timer);
    };
  }, [monitoredBubbles, matchedAlertBubble, activeInterval, activeStreamCandles.length, evaluateAllActive]);

  // eslint-disable-next-line react-hooks/exhaustive-deps
  const result = useMemo<UseBubbleFvgAlertsResult>(() => {
    const state1h = matchedAlertBubble
      ? states1hRef.current.get(matchedAlertBubble.id) || null
      : null;
    const state1d = matchedAlertBubble
      ? states1dRef.current.get(matchedAlertBubble.id) || null
      : null;

    const tfMatch: BubbleFvgTimeframe | null =
      activeInterval === '1h' || activeInterval === '1d' ? activeInterval : null;
    const activeIntervalState =
      tfMatch === '1h' ? state1h : tfMatch === '1d' ? state1d : null;

    let activeTokenAlertsCount = 0;
    for (const bubble of monitoredBubbles) {
      const s1h = states1hRef.current.get(bubble.id);
      const s1d = states1dRef.current.get(bubble.id);
      if (
        s1h?.coverLineActive ||
        s1h?.counterLineActive ||
        s1d?.coverLineActive ||
        s1d?.counterLineActive
      ) {
        activeTokenAlertsCount += 1;
      }
    }

    return {
      matchedAlertBubble,
      state1h,
      state1d,
      activeIntervalState,
      activeTokenAlertsCount,
    };
  }, [matchedAlertBubble, activeInterval, monitoredBubbles, revision]);

  return result;
}
