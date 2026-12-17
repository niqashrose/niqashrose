import { useEffect, useState } from 'react';
import { normalizeCanonicalTokenKey } from '../lib/bubbleAlerts';
import type { ExchangeId, ExchangeLabel, FastMoveAlertBubble } from '../types/market';

export const BUBBLE_SIGNAL_RETENTION_MS = 2 * 60 * 60 * 1000; // 2 hours
export const MAX_PERSISTENT_SIGNAL_BUTTONS = 10;
const STORAGE_KEY = 'twr_bubble_signal_buttons_v1';

export interface PersistentBubbleSignalButton {
  id: string;
  canonicalSymbol: string;
  baseSymbol: string;
  exchangeId: ExchangeId;
  exchange: ExchangeLabel;
  pair: string;
  displayPair: string;
  tradingViewSymbol: string;
  direction: 'bullish' | 'bearish';
  createdAtMs: number;
  expiresAtMs: number;
}

const VALID_EXCHANGE_IDS = new Set<string>(['binance', 'bybit', 'okx', 'mexc']);
const VALID_EXCHANGE_LABELS = new Set<string>(['Binance', 'Bybit', 'OKX', 'MEXC']);

function isValidStoredSignal(item: unknown): item is PersistentBubbleSignalButton {
  if (!item || typeof item !== 'object') return false;
  const r = item as Record<string, unknown>;
  return (
    typeof r.id === 'string' &&
    typeof r.canonicalSymbol === 'string' &&
    typeof r.baseSymbol === 'string' &&
    typeof r.exchangeId === 'string' &&
    VALID_EXCHANGE_IDS.has(r.exchangeId) &&
    typeof r.exchange === 'string' &&
    VALID_EXCHANGE_LABELS.has(r.exchange) &&
    typeof r.pair === 'string' &&
    typeof r.displayPair === 'string' &&
    typeof r.tradingViewSymbol === 'string' &&
    (r.direction === 'bullish' || r.direction === 'bearish') &&
    typeof r.createdAtMs === 'number' &&
    Number.isFinite(r.createdAtMs) &&
    typeof r.expiresAtMs === 'number' &&
    Number.isFinite(r.expiresAtMs)
  );
}

function pruneAndCapSignals(
  list: PersistentBubbleSignalButton[],
  nowMs: number,
): PersistentBubbleSignalButton[] {
  const valid = list
    .filter((item) => item.expiresAtMs > nowMs && item.createdAtMs <= nowMs + 60_000)
    .sort((a, b) => a.createdAtMs - b.createdAtMs);

  // Deduplicate by canonicalSymbol keeping the earliest unexpired entry (retaining original color & 2h window)
  const deduped: PersistentBubbleSignalButton[] = [];
  const seen = new Set<string>();
  for (const item of valid) {
    if (seen.has(item.canonicalSymbol)) continue;
    seen.add(item.canonicalSymbol);
    deduped.push(item);
  }

  if (deduped.length <= MAX_PERSISTENT_SIGNAL_BUTTONS) return deduped;
  // Remove oldest buttons when exceeding max capacity (10)
  return deduped.slice(deduped.length - MAX_PERSISTENT_SIGNAL_BUTTONS);
}

function loadSignalsFromStorage(): PersistentBubbleSignalButton[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const valid = parsed.filter(isValidStoredSignal);
    return pruneAndCapSignals(valid, Date.now());
  } catch {
    return [];
  }
}

function saveSignalsToStorage(list: PersistentBubbleSignalButton[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
  } catch {
    // Ignore storage quota / privacy mode errors
  }
}

function areSignalListsEqual(
  a: PersistentBubbleSignalButton[],
  b: PersistentBubbleSignalButton[],
): boolean {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++) {
    if (
      a[i].id !== b[i].id ||
      a[i].direction !== b[i].direction ||
      a[i].expiresAtMs !== b[i].expiresAtMs
    ) {
      return false;
    }
  }
  return true;
}

/**
 * Maintains up to 10 blinking circular Crypto Bubble signal buttons with strict 2-hour retention,
 * original bullish/bearish color preservation, oldest-first eviction at capacity, and localStorage persistence.
 */
export function usePersistentBubbleSignals(
  alertBubbles: FastMoveAlertBubble[],
): PersistentBubbleSignalButton[] {
  const [signals, setSignals] = useState<PersistentBubbleSignalButton[]>(() =>
    loadSignalsFromStorage(),
  );

  // Merge newly appearing qualifying Crypto Bubble tokens into the retained 2-hour list
  useEffect(() => {
    const nowMs = Date.now();
    setSignals((prev) => {
      const current = pruneAndCapSignals(prev, nowMs);
      const activeCanonSet = new Set(current.map((s) => s.canonicalSymbol));
      const additions: PersistentBubbleSignalButton[] = [];

      for (let i = 0; i < alertBubbles.length; i++) {
        const bubble = alertBubbles[i];
        const canon =
          bubble.canonicalSymbol || normalizeCanonicalTokenKey(bubble.baseSymbol);
        if (!canon || activeCanonSet.has(canon)) continue;
        activeCanonSet.add(canon);

        // Offset createdAtMs by +i microseconds/ms so deterministic FIFO ordering holds if multiple arrive in same batch
        const created = nowMs + additions.length;
        additions.push({
          id: `${canon}:${created}`,
          canonicalSymbol: canon,
          baseSymbol: bubble.baseSymbol,
          exchangeId: bubble.exchangeId,
          exchange: bubble.exchange,
          pair: bubble.pair,
          displayPair: bubble.displayPair,
          tradingViewSymbol: bubble.tradingViewSymbol,
          direction: bubble.direction,
          createdAtMs: created,
          expiresAtMs: created + BUBBLE_SIGNAL_RETENTION_MS,
        });
      }

      if (additions.length === 0) {
        if (!areSignalListsEqual(prev, current)) {
          saveSignalsToStorage(current);
          return current;
        }
        return prev;
      }

      const next = pruneAndCapSignals([...current, ...additions], nowMs);
      saveSignalsToStorage(next);
      return next;
    });
  }, [alertBubbles]);

  // Periodically remove signals whose 2-hour window has expired
  useEffect(() => {
    const timer = window.setInterval(() => {
      const nowMs = Date.now();
      setSignals((prev) => {
        const next = pruneAndCapSignals(prev, nowMs);
        if (areSignalListsEqual(prev, next)) return prev;
        saveSignalsToStorage(next);
        return next;
      });
    }, 5_000);
    return () => window.clearInterval(timer);
  }, []);

  return signals;
}
