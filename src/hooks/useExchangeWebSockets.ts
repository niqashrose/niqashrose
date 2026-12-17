import { useEffect, useRef, useState } from 'react';
import { auth } from '../lib/firebase';
import { getStoredSessionId } from '../lib/sessionAuth';
import type { MarketTickerItem, WsConnectionState } from '../types/market';

export interface WsStreamStatus {
  binanceSpot: WsConnectionState;
  binanceFutures: WsConnectionState;
  bybit: WsConnectionState;
  okx: WsConnectionState;
  mexcSpot: WsConnectionState;
  lastMessageAt: string | null;
  staleStreams: string[];
}

type TickerPatch = Partial<MarketTickerItem>;

/**
 * Subscribes to the centralized same-origin SSE market stream (/api/market/stream)
 * fed by single shared upstream exchange WebSocket connections on the backend.
 * Eliminates duplicate per-client exchange WebSocket connections and false stale alarms.
 */
export function useExchangeWebSockets(
  enabled: boolean,
  _activeSpotPairsByEx: { bybit: string[]; okx: string[]; mexc: string[] },
  _activeFuturesPairsByEx: { bybit: string[]; okx: string[] },
  onBatchPatch: (patches: Map<string, TickerPatch>) => void,
  _staleThresholdSeconds = 18,
): WsStreamStatus {
  const [status, setStatus] = useState<WsStreamStatus>({
    binanceSpot: 'connecting',
    binanceFutures: 'connecting',
    bybit: 'connecting',
    okx: 'connecting',
    mexcSpot: 'connecting',
    lastMessageAt: null,
    staleStreams: [],
  });

  const patchBufferRef = useRef<Map<string, TickerPatch>>(new Map());
  const onPatchRef = useRef(onBatchPatch);
  onPatchRef.current = onBatchPatch;

  // Flush buffered SSE ticker deltas at 140ms cadence so live prices feel crisp without layout thrash
  useEffect(() => {
    if (!enabled) return;
    const timer = window.setInterval(() => {
      if (patchBufferRef.current.size === 0) return;
      const batch = new Map(patchBufferRef.current);
      patchBufferRef.current.clear();
      onPatchRef.current(batch);
      setStatus((prev) => ({ ...prev, lastMessageAt: new Date().toISOString() }));
    }, 140);
    return () => window.clearInterval(timer);
  }, [enabled]);

  useEffect(() => {
    if (!enabled || typeof EventSource === 'undefined') return;

    let closed = false;
    let source: EventSource | null = null;
    let reconnectTimer = 0;
    let retries = 0;

    const connect = async () => {
      if (closed) return;
      if (retries > 0) {
        setStatus((prev) => ({
          ...prev,
          binanceSpot: 'reconnecting',
          binanceFutures: 'reconnecting',
          bybit: 'reconnecting',
          okx: 'reconnecting',
        }));
      }

      const currentUser = auth.currentUser;
      const sid = getStoredSessionId(currentUser?.uid);
      let token = '';
      if (currentUser) {
        try {
          token = await currentUser.getIdToken();
        } catch {
          token = '';
        }
      }
      if (closed) return;
      if (!token || !sid) {
        return;
      }

      const qs = new URLSearchParams({ token, sessionId: sid });
      source = new EventSource(`/api/market/stream?${qs.toString()}`);

      source.addEventListener('status', (ev) => {
        retries = 0;
        try {
          const serverStatus = JSON.parse((ev as MessageEvent).data) as Partial<WsStreamStatus>;
          setStatus((prev) => ({
            binanceSpot: serverStatus.binanceSpot ?? prev.binanceSpot,
            binanceFutures: serverStatus.binanceFutures ?? prev.binanceFutures,
            bybit: serverStatus.bybit ?? prev.bybit,
            okx: serverStatus.okx ?? prev.okx,
            mexcSpot: serverStatus.mexcSpot ?? prev.mexcSpot,
            lastMessageAt: serverStatus.lastMessageAt ?? prev.lastMessageAt,
            staleStreams: Array.isArray(serverStatus.staleStreams) ? serverStatus.staleStreams : [],
          }));
        } catch {
          // ignore malformed status payload
        }
      });

      source.addEventListener('patch', (ev) => {
        retries = 0;
        try {
          const entries = JSON.parse((ev as MessageEvent).data) as Array<[string, TickerPatch]>;
          if (!Array.isArray(entries)) return;
          for (let i = 0; i < entries.length; i++) {
            const pair = entries[i];
            if (!pair || typeof pair[0] !== 'string') continue;
            const prev = patchBufferRef.current.get(pair[0]);
            patchBufferRef.current.set(pair[0], prev ? { ...prev, ...pair[1] } : pair[1]);
          }
        } catch {
          // ignore malformed patch batch
        }
      });

      source.onerror = () => {
        if (closed) return;
        source?.close();
        source = null;
        retries += 1;
        setStatus((prev) => ({
          ...prev,
          binanceSpot: retries > 5 ? 'offline' : 'reconnecting',
          binanceFutures: retries > 5 ? 'offline' : 'reconnecting',
          bybit: retries > 5 ? 'offline' : 'reconnecting',
          okx: retries > 5 ? 'offline' : 'reconnecting',
        }));
        const delay = Math.min(1500 * 2 ** Math.min(retries, 4), 20_000);
        reconnectTimer = window.setTimeout(() => {
          void connect();
        }, delay);
      };
    };

    void connect();

    return () => {
      closed = true;
      window.clearTimeout(reconnectTimer);
      source?.close();
      source = null;
    };
  }, [enabled]);

  return status;
}
