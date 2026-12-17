import { useCallback, useEffect, useState } from 'react';
import type { Futures1hAlertItem, Futures1hAlertsResponse } from '../../types/market';
import { dataPlatformApiUrl } from '../../data-platform/apiClient';
import { formatRemainingMinutes } from './speedometerMath';

const STORAGE_KEY = 'twr_futures_1h_sticky_alerts_v1';
const POLL_INTERVAL_MS = 15_000;

function readStoredAlerts(nowMs: number): Futures1hAlertItem[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as Futures1hAlertItem[];
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((a) => a && typeof a.symbol === 'string' && Number(a.expiresAt) > nowMs)
      .map((a) => ({
        ...a,
        remainingMs: Math.max(0, a.expiresAt - nowMs),
      }));
  } catch {
    return [];
  }
}

function saveStoredAlerts(items: Futures1hAlertItem[]): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  } catch {
    // ignore storage quota errors
  }
}

function mergeStickyAlerts(
  prev: Futures1hAlertItem[],
  incoming: Futures1hAlertItem[],
  nowMs: number,
): Futures1hAlertItem[] {
  const bySym = new Map<string, Futures1hAlertItem>();

  for (const item of prev) {
    if (item.expiresAt > nowMs) {
      bySym.set(item.symbol, {
        ...item,
        remainingMs: Math.max(0, item.expiresAt - nowMs),
      });
    }
  }

  for (const item of incoming) {
    if (item.expiresAt <= nowMs) continue;
    const existing = bySym.get(item.symbol);
    if (!existing) {
      bySym.set(item.symbol, {
        ...item,
        remainingMs: Math.max(0, item.expiresAt - nowMs),
      });
      continue;
    }
    const expiresAt = Math.max(existing.expiresAt, item.expiresAt);
    bySym.set(item.symbol, {
      ...item,
      expiresAt,
      peakChange1hPct:
        Math.abs(item.peakChange1hPct) >= Math.abs(existing.peakChange1hPct)
          ? item.peakChange1hPct
          : existing.peakChange1hPct,
      remainingMs: Math.max(0, expiresAt - nowMs),
    });
  }

  return Array.from(bySym.values()).sort(
    (a, b) => Math.abs(b.peakChange1hPct) - Math.abs(a.peakChange1hPct),
  );
}

export function Futures1hAlertCircles({
  activeSymbol,
  onSelectToken,
}: {
  activeSymbol: string;
  onSelectToken: (pair: string) => void;
}) {
  const [alerts, setAlerts] = useState<Futures1hAlertItem[]>(() =>
    typeof window !== 'undefined' ? readStoredAlerts(Date.now()) : [],
  );

  const pollAlerts = useCallback(async () => {
    try {
      const resp = await fetch(dataPlatformApiUrl('/api/market/futures/alerts-1h'));
      if (!resp.ok) return;
      const json = (await resp.json()) as Futures1hAlertsResponse;
      const nowMs = Date.now();
      setAlerts((prev) => {
        const merged = mergeStickyAlerts(prev, json.alerts || [], nowMs);
        saveStoredAlerts(merged);
        return merged;
      });
    } catch {
      // keep existing sticky alerts until expiry
    }
  }, []);

  useEffect(() => {
    void pollAlerts();
    const pollTimer = window.setInterval(() => {
      void pollAlerts();
    }, POLL_INTERVAL_MS);

    // Prune expired alerts & update remaining minute tooltips every 15s
    const pruneTimer = window.setInterval(() => {
      const nowMs = Date.now();
      setAlerts((prev) => {
        const next = prev
          .filter((a) => a.expiresAt > nowMs)
          .map((a) => ({ ...a, remainingMs: Math.max(0, a.expiresAt - nowMs) }));
        if (next.length !== prev.length) {
          saveStoredAlerts(next);
        }
        return next;
      });
    }, 15_000);

    return () => {
      window.clearInterval(pollTimer);
      window.clearInterval(pruneTimer);
    };
  }, [pollAlerts]);

  if (alerts.length === 0) return null;

  return (
    <div
      className="pointer-events-none fixed left-0 right-0 top-16 z-40 flex flex-wrap items-center justify-center gap-2.5 px-3"
      aria-label="1H 15 Percent Futures Alert Icons"
      data-testid="futures-1h-alert-circles"
    >
      {alerts.map((alert) => {
        const isGreen = alert.direction === 'bullish';
        const isCurrent =
          activeSymbol.toUpperCase() === alert.pair.toUpperCase() ||
          activeSymbol.toUpperCase() === `${alert.symbol}USDT`;
        const shownPct =
          Math.abs(alert.currentChange1hPct) >= 15
            ? alert.currentChange1hPct
            : alert.peakChange1hPct;
        const pctLabel = `${shownPct > 0 ? '+' : ''}${shownPct.toFixed(1)}%`;
        const minsLeft = formatRemainingMinutes(alert.remainingMs);

        return (
          <button
            key={alert.symbol}
            type="button"
            onClick={() => onSelectToken(alert.pair || `${alert.symbol}USDT`)}
            title={`${alert.symbol} (${alert.exchange} Futures) · Peak 1H: ${alert.peakChange1hPct > 0 ? '+' : ''}${alert.peakChange1hPct.toFixed(2)}% · Now 1H: ${alert.currentChange1hPct > 0 ? '+' : ''}${alert.currentChange1hPct.toFixed(2)}% · Active ${minsLeft} left`}
            aria-label={`${alert.symbol} ${pctLabel} 1H Futures alert, ${minsLeft} remaining`}
            className={`pointer-events-auto relative flex h-12 w-12 shrink-0 flex-col items-center justify-center rounded-full border-2 text-center transition-transform hover:scale-105 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white ${
              isGreen
                ? 'dv-alert-blink-green border-[#22C55E] bg-[#0B2A1C] text-emerald-100'
                : 'dv-alert-blink-red border-[#F43F5E] bg-[#2D0E16] text-rose-100'
            } ${isCurrent ? 'ring-2 ring-cyan-300 ring-offset-1 ring-offset-[#090D16]' : ''}`}
          >
            <span className="max-w-[40px] truncate text-[9.5px] font-extrabold leading-tight tracking-tight text-white">
              {alert.symbol}
            </span>
            <span
              className={`text-[9px] font-mono-tabular font-extrabold leading-tight ${
                isGreen ? 'text-[#4ADE80]' : 'text-[#FB7185]'
              }`}
            >
              {pctLabel}
            </span>
          </button>
        );
      })}
    </div>
  );
}
