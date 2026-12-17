import { useEffect, useMemo, useState } from 'react';
import {
  evaluateActiveOneMinuteFvg,
  type ActiveOneMinuteFvgLine,
} from '../lib/oneMinuteFvgTracker';
import type {
  ExchangeId,
  KlineInterval,
  MarketCategory,
  OhlcvCandle,
} from '../types/market';

const M1_REFRESH_INTERVAL_MS = 8_000;

export function useOneMinuteFvgTracker({
  exchangeId,
  marketType,
  pair,
  activeInterval,
  activeStreamCandles,
  livePrice,
}: {
  exchangeId: ExchangeId;
  marketType: MarketCategory;
  pair: string;
  activeInterval: KlineInterval;
  activeStreamCandles: OhlcvCandle[];
  livePrice: number | null;
}): ActiveOneMinuteFvgLine | null {
  const [fetchedM1Candles, setFetchedM1Candles] = useState<OhlcvCandle[]>([]);
  const [minuteTick, setMinuteTick] = useState<number>(() => Math.floor(Date.now() / 60_000));

  useEffect(() => {
    const id = window.setInterval(() => {
      const nextMin = Math.floor(Date.now() / 60_000);
      setMinuteTick((prev) => (prev === nextMin ? prev : nextMin));
    }, 5_000);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    if (activeInterval === '1m') {
      return;
    }

    let cancelled = false;
    let controller: AbortController | null = null;
    setFetchedM1Candles([]);

    const loadM1 = async () => {
      if (controller) controller.abort();
      controller = new AbortController();
      try {
        const qs = new URLSearchParams({
          exchange: exchangeId,
          marketType,
          symbol: pair,
          interval: '1m',
          limit: '180',
        });
        const res = await fetch(`/api/market/klines?${qs.toString()}`, {
          signal: controller.signal,
        });
        if (!res.ok) return;
        const json = (await res.json()) as { candles?: OhlcvCandle[] };
        if (!cancelled && Array.isArray(json.candles)) {
          setFetchedM1Candles(json.candles);
        }
      } catch {
        // Retain prior 1m candles if request aborted or momentarily failed
      }
    };

    loadM1();
    const timer = window.setInterval(loadM1, M1_REFRESH_INTERVAL_MS);
    return () => {
      cancelled = true;
      if (controller) controller.abort();
      window.clearInterval(timer);
    };
  }, [exchangeId, marketType, pair, activeInterval]);

  const effectiveM1Candles =
    activeInterval === '1m' ? activeStreamCandles : fetchedM1Candles;

  return useMemo(() => {
    void minuteTick;
    return evaluateActiveOneMinuteFvg(effectiveM1Candles, livePrice, Date.now());
  }, [effectiveM1Candles, livePrice, minuteTick]);
}
