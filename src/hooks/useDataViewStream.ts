import { useCallback, useEffect, useRef, useState } from 'react';
import type { User } from 'firebase/auth';
import { dataPlatformApiUrl, dataPlatformWsUrl } from '../data-platform/apiClient';
import { getStoredSessionId, handleSessionInvalidated } from '../lib/sessionAuth';
import type {
  DataViewAccessStatus,
  DataViewBootstrapPayload,
  DataViewExchangeMode,
  DataViewSymbolInfo,
  DataViewTimeframe,
  DataViewWsMessage,
} from '../types/dataView';

export type DataViewStreamStatus = 'idle' | 'connecting' | 'live' | 'reconnecting' | 'error';

export interface UseDataViewStreamArgs {
  user: User | null;
  authReady: boolean;
  feature?: 'deep-data' | 'data-view';
  symbol: string;
  exchangeMode: DataViewExchangeMode;
  timeframe: DataViewTimeframe;
  whaleThresholdUsd: number;
}

export interface UseDataViewStreamResult {
  access: DataViewAccessStatus | null;
  accessLoading: boolean;
  symbols: DataViewSymbolInfo[];
  data: DataViewBootstrapPayload | null;
  loading: boolean;
  error: string | null;
  streamStatus: DataViewStreamStatus;
  lastUpdateAt: number | null;
  reconnectAttempt: number;
  refreshNow: () => void;
}

export function useDataViewStream({
  user,
  authReady,
  feature = 'data-view',
  symbol,
  exchangeMode,
  timeframe,
  whaleThresholdUsd,
}: UseDataViewStreamArgs): UseDataViewStreamResult {
  const [access, setAccess] = useState<DataViewAccessStatus | null>(null);
  const [accessLoading, setAccessLoading] = useState(true);
  const [symbols, setSymbols] = useState<DataViewSymbolInfo[]>([]);
  const [data, setData] = useState<DataViewBootstrapPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [streamStatus, setStreamStatus] = useState<DataViewStreamStatus>('idle');
  const [lastUpdateAt, setLastUpdateAt] = useState<number | null>(null);
  const [reconnectAttempt, setReconnectAttempt] = useState(0);
  const [refreshNonce, setRefreshNonce] = useState(0);

  const wsRef = useRef<WebSocket | null>(null);
  const symbolLoadedRef = useRef(false);

  const getToken = useCallback(async (): Promise<string | null> => {
    if (!user) return null;
    try {
      return await user.getIdToken();
    } catch {
      return null;
    }
  }, [user]);

  const refreshNow = useCallback(() => {
    setRefreshNonce((n) => n + 1);
  }, []);

  const getAuthHeaders = useCallback(async (): Promise<Record<string, string> | undefined> => {
    const token = await getToken();
    if (!token) return undefined;
    const headers: Record<string, string> = { Authorization: `Bearer ${token}` };
    const activeSid = user ? getStoredSessionId(user.uid) : null;
    if (activeSid) {
      headers['X-Session-Id'] = activeSid;
    }
    return headers;
  }, [getToken, user]);

  // 1. Verify feature-specific server-side access whenever auth changes
  useEffect(() => {
    if (!authReady) return;
    let cancelled = false;
    setAccessLoading(true);
    (async () => {
      try {
        const headers = await getAuthHeaders();
        const resp = await fetch(
          dataPlatformApiUrl(`/api/data-view/access?feature=${encodeURIComponent(feature)}`),
          { headers },
        );
        const status = (await resp.json()) as DataViewAccessStatus;
        if (!cancelled) {
          setAccess(status);
        }
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Unable to verify DATA VIEW access.');
        }
      } finally {
        if (!cancelled) setAccessLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [authReady, feature, getAuthHeaders, refreshNonce]);

  // 2. Load USDT Perpetual Futures catalog once allowed
  useEffect(() => {
    if (!access?.allowed || symbolLoadedRef.current) return;
    let cancelled = false;
    (async () => {
      try {
        const headers = await getAuthHeaders();
        const resp = await fetch(dataPlatformApiUrl('/api/data-view/symbols'), {
          headers,
        });
        if (!resp.ok) return;
        const json = (await resp.json()) as { symbols?: DataViewSymbolInfo[] };
        if (!cancelled && Array.isArray(json.symbols)) {
          setSymbols(json.symbols);
          symbolLoadedRef.current = true;
        }
      } catch {
        // non-fatal, fallback symbol selection still works
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [access?.allowed, getAuthHeaders]);

  // 3. Bootstrap session + live WebSocket subscription
  useEffect(() => {
    if (!authReady || accessLoading || !access) return;
    if (!access.allowed) {
      setLoading(false);
      setStreamStatus('idle');
      return;
    }

    let disposed = false;
    let reconnectTimer: number | null = null;
    let pingTimer: number | null = null;
    let retries = 0;

    setLoading(true);
    setError(null);

    const bootstrapAndConnect = async () => {
      const headers = await getAuthHeaders();
      if (disposed) return;

      // Initial REST bootstrap for immediate candles & snapshot
      try {
        const qs = new URLSearchParams({
          symbol,
          exchange: exchangeMode,
          timeframe,
          whaleThresholdUsd: String(whaleThresholdUsd),
        });
        const resp = await fetch(dataPlatformApiUrl(`/api/data-view/bootstrap?${qs.toString()}`), {
          headers,
        });
        if (!resp.ok) {
          const errJson = (await resp.json().catch(() => ({}))) as { error?: string };
          throw new Error(errJson.error || `HTTP ${resp.status} bootstrapping session`);
        }
        const payload = (await resp.json()) as DataViewBootstrapPayload;
        if (!disposed) {
          setData(payload);
          setLastUpdateAt(Date.now());
          setLoading(false);
        }
      } catch (err) {
        if (!disposed) {
          setError(err instanceof Error ? err.message : 'Failed to load live Futures session.');
          setLoading(false);
        }
      }

      const openWs = async () => {
        if (disposed) return;
        const freshToken = await getToken();
        if (disposed) return;
        const activeSid = user ? getStoredSessionId(user.uid) : null;

        setStreamStatus(retries > 0 ? 'reconnecting' : 'connecting');
        const wsParams = new URLSearchParams();
        wsParams.set('feature', feature);
        if (freshToken) wsParams.set('token', freshToken);
        if (activeSid) wsParams.set('sessionId', activeSid);
        const wsQs = wsParams.toString();
        const wsPath = wsQs ? `/ws/data-view?${wsQs}` : '/ws/data-view';
        const wsUrl = dataPlatformWsUrl(wsPath);

        const ws = new WebSocket(wsUrl);
        wsRef.current = ws;

        ws.onopen = () => {
          if (disposed) {
            ws.close();
            return;
          }
          retries = 0;
          setReconnectAttempt(0);
          setStreamStatus('live');
          setError(null);
          ws.send(
            JSON.stringify({
              type: 'subscribe',
              symbol,
              exchange: exchangeMode,
              timeframe,
              whaleThresholdUsd,
            }),
          );
          if (pingTimer) window.clearInterval(pingTimer);
          pingTimer = window.setInterval(() => {
            if (ws.readyState === WebSocket.OPEN) {
              ws.send(JSON.stringify({ type: 'ping' }));
            }
          }, 20_000);
        };

        ws.onmessage = (event) => {
          if (disposed) return;
          try {
            const msg = JSON.parse(String(event.data)) as DataViewWsMessage & { type: string };
            if (msg.type === 'snapshot') {
              setData(msg.payload);
              setLastUpdateAt(Date.now());
              setLoading(false);
            } else if (msg.type === 'tick') {
              const t = msg.payload;
              setLastUpdateAt(Date.now());
              setData((prev) => {
                if (!prev || prev.symbol !== t.symbol || prev.exchangeMode !== t.exchangeMode) {
                  return prev;
                }
                // Merge latest candle
                let nextCandles = prev.candles;
                if (t.latestCandle && t.timeframe === prev.timeframe) {
                  const lastIdx = prev.candles.length - 1;
                  if (lastIdx >= 0 && prev.candles[lastIdx].time === t.latestCandle.time) {
                    nextCandles = [...prev.candles];
                    nextCandles[lastIdx] = t.latestCandle;
                  } else if (lastIdx < 0 || t.latestCandle.time > prev.candles[lastIdx].time) {
                    nextCandles = [...prev.candles.slice(-299), t.latestCandle];
                  }
                }

                // Merge heatmap frame
                const nextFrames = t.newHeatmapFrame
                  ? [...prev.heatmapFrames.slice(-149), t.newHeatmapFrame]
                  : prev.heatmapFrames;

                // Merge liquidity deltas
                const nextDeltas =
                  t.liquidityDeltas.length > 0
                    ? [...t.liquidityDeltas.slice().reverse(), ...prev.liquidityDeltas].slice(0, 80)
                    : prev.liquidityDeltas;

                // Merge recent trades
                const nextTrades =
                  t.newTrades.length > 0
                    ? [...t.newTrades.slice().reverse(), ...prev.recentTrades].slice(0, 80)
                    : prev.recentTrades;

                // Merge latest footprint
                let nextFootprint = prev.footprintCandles;
                if (t.latestFootprint) {
                  const idx = prev.footprintCandles.findIndex(
                    (f) => f.time === t.latestFootprint!.time,
                  );
                  if (idx >= 0) {
                    nextFootprint = [...prev.footprintCandles];
                    nextFootprint[idx] = t.latestFootprint;
                  } else {
                    nextFootprint = [...prev.footprintCandles.slice(-19), t.latestFootprint];
                  }
                }

                return {
                  ...prev,
                  candles: nextCandles,
                  orderBook: t.orderBook,
                  heatmapFrames: nextFrames,
                  liquidityDeltas: nextDeltas,
                  recentTrades: nextTrades,
                  executedWhales: t.executedWhales,
                  restingWhales: t.restingWhales,
                  footprintCandles: nextFootprint,
                  absorptions: t.absorptions,
                  orderFlow: t.orderFlow,
                  health: t.health,
                };
              });
            } else if (msg.type === 'error') {
              const errMsg = msg as { error?: string; code?: string };
              if (errMsg.code === 'SESSION_REPLACED' || errMsg.code === 'SESSION_LOGGED_OUT') {
                disposed = true;
                void handleSessionInvalidated(errMsg.code, errMsg.error);
                return;
              }
              setError(msg.error);
            }
          } catch {
            // ignore malformed packet
          }
        };

        ws.onerror = () => {
          try {
            ws.close();
          } catch {
            // ignore
          }
        };

        ws.onclose = (ev) => {
          if (pingTimer) {
            window.clearInterval(pingTimer);
            pingTimer = null;
          }
          if (disposed) return;
          if (ev.code === 4001) {
            disposed = true;
            void handleSessionInvalidated('SESSION_REPLACED');
            return;
          }
          retries += 1;
          setReconnectAttempt(retries);
          setStreamStatus(retries > 5 ? 'error' : 'reconnecting');
          const delay = Math.min(1500 * 2 ** Math.min(retries, 4), 15_000);
          reconnectTimer = window.setTimeout(openWs, delay);
        };
      };

      void openWs();
    };

    void bootstrapAndConnect();

    return () => {
      disposed = true;
      if (reconnectTimer) window.clearTimeout(reconnectTimer);
      if (pingTimer) window.clearInterval(pingTimer);
      try {
        wsRef.current?.close();
      } catch {
        // ignore
      }
      wsRef.current = null;
    };
  }, [authReady, accessLoading, access, feature, symbol, exchangeMode, timeframe, whaleThresholdUsd, getToken, getAuthHeaders, user, refreshNonce]);

  return {
    access,
    accessLoading,
    symbols,
    data,
    loading,
    error,
    streamStatus,
    lastUpdateAt,
    reconnectAttempt,
    refreshNow,
  };
}
