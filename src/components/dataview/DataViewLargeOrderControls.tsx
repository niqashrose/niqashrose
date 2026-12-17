import { useCallback, useEffect, useRef, useState } from 'react';
import { ChevronDown, Layers, Power } from 'lucide-react';
import type { TokenLargeOrdersResponse } from '../../types/market';
import {
  formatThresholdLabel,
  LARGE_ORDER_THRESHOLD_OPTIONS,
  type LargeOrdersConfig,
} from './largeOrderLineMath';

export interface UseTokenLargeOrdersState {
  data: TokenLargeOrdersResponse | null;
  loading: boolean;
  error: string | null;
  refresh: () => void;
}

export function useTokenLargeOrders(
  activeSymbol: string,
  config: LargeOrdersConfig,
  options?: {
    buildUrl?: (path: string) => string;
    pollMs?: number;
  },
): UseTokenLargeOrdersState {
  const buildUrl = options?.buildUrl ?? ((p: string) => p);
  const pollMs = options?.pollMs ?? 5_000;

  const [data, setData] = useState<TokenLargeOrdersResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const reqIdRef = useRef(0);

  const anyEnabled = config.futuresEnabled || config.spotEnabled;

  const fetchOrders = useCallback(
    async (forceRefresh = false, silent = false) => {
      const sym = String(activeSymbol || '').trim();
      if (!sym || (!config.futuresEnabled && !config.spotEnabled)) {
        return;
      }

      const reqId = ++reqIdRef.current;
      if (!silent) setLoading(true);
      try {
        const qs = new URLSearchParams({
          symbol: sym,
          futuresMin: String(config.futuresMinUsd),
          spotMin: String(config.spotMinUsd),
          futuresEnabled: config.futuresEnabled ? '1' : '0',
          spotEnabled: config.spotEnabled ? '1' : '0',
        });
        if (forceRefresh) qs.set('refresh', '1');

        const resp = await fetch(buildUrl(`/api/market/token-large-orders?${qs.toString()}`));
        const json = (await resp.json()) as TokenLargeOrdersResponse;
        if (reqId !== reqIdRef.current) return;

        if (!resp.ok && json.status === 'unavailable') {
          setError(json.error || 'Unable to load resting large orders.');
        } else {
          setData(json);
          setError(json.error || null);
        }
      } catch (err) {
        if (reqId !== reqIdRef.current) return;
        setError(err instanceof Error ? err.message : 'Failed to load large limit orders.');
      } finally {
        if (reqId === reqIdRef.current) setLoading(false);
      }
    },
    [
      activeSymbol,
      buildUrl,
      config.futuresEnabled,
      config.futuresMinUsd,
      config.spotEnabled,
      config.spotMinUsd,
    ],
  );

  // Clear stale symbol data immediately when switching tokens
  useEffect(() => {
    setData(null);
    setError(null);
  }, [activeSymbol]);

  useEffect(() => {
    if (!anyEnabled || !activeSymbol) return;
    void fetchOrders(false, false);
    const timer = window.setInterval(() => {
      void fetchOrders(false, true);
    }, pollMs);
    return () => window.clearInterval(timer);
  }, [anyEnabled, activeSymbol, fetchOrders, pollMs]);

  const refresh = useCallback(() => {
    void fetchOrders(true, false);
  }, [fetchOrders]);

  return { data, loading, error, refresh };
}

interface OrderDropdownProps {
  title: string;
  accent: 'futures' | 'spot';
  enabled: boolean;
  minUsd: number;
  activeCount: number;
  exchangeCount: number;
  loading: boolean;
  isOpen: boolean;
  onToggleOpen: () => void;
  onToggleEnabled: () => void;
  onSelectThreshold: (valueUsd: number) => void;
}

function LargeOrderMenuButton({
  title,
  accent,
  enabled,
  minUsd,
  activeCount,
  exchangeCount,
  loading,
  isOpen,
  onToggleOpen,
  onToggleEnabled,
  onSelectThreshold,
}: OrderDropdownProps) {
  const isFutures = accent === 'futures';
  const activeBorder = isFutures
    ? 'border-emerald-400/55 bg-[#0F1B18] text-emerald-100'
    : 'border-cyan-400/55 bg-[#0E1A22] text-cyan-100';
  const activeChip = isFutures
    ? 'border-emerald-400/70 bg-emerald-500/20 text-emerald-200'
    : 'border-cyan-400/70 bg-cyan-500/20 text-cyan-200';
  const iconColor = isFutures ? 'text-emerald-400' : 'text-cyan-400';

  return (
    <div className="relative">
      <button
        type="button"
        aria-label={title}
        aria-expanded={isOpen}
        onClick={onToggleOpen}
        className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-[11.5px] font-bold transition cursor-pointer whitespace-nowrap ${
          enabled
            ? activeBorder
            : 'border-[#232834] bg-[#161A22] text-[#94A3B8] hover:border-[#343C4E] hover:text-white'
        }`}
      >
        <Layers className={`h-3.5 w-3.5 shrink-0 ${enabled ? iconColor : 'text-slate-500'}`} />
        <span>{title}</span>
        <span
          className={`rounded px-1.5 py-0.5 text-[10px] font-mono-tabular border ${
            enabled
              ? isFutures
                ? 'border-emerald-500/35 bg-emerald-500/15 text-emerald-200'
                : 'border-cyan-500/35 bg-cyan-500/15 text-cyan-200'
              : 'border-[#272E3B] bg-[#0B0E14] text-slate-400'
          }`}
        >
          {enabled ? `≥${formatThresholdLabel(minUsd)}` : 'OFF'}
        </span>
        {enabled && (
          <span className="rounded bg-[#080A0F] px-1.5 py-0.5 text-[10px] font-mono-tabular text-slate-200 border border-[#232834]">
            {loading && activeCount === 0 ? '…' : activeCount}
          </span>
        )}
        <ChevronDown
          className={`h-3.5 w-3.5 text-[#8B93A3] transition-transform ${isOpen ? 'rotate-180' : ''}`}
        />
      </button>

      {isOpen && (
        <div className="absolute left-0 top-full z-50 mt-2 w-64 rounded-xl border border-[#2B313F] bg-[#0B0E14] p-2.5 shadow-2xl">
          <div className="flex items-center justify-between gap-2 border-b border-[#1E232D] pb-2 mb-2">
            <div>
              <div className="text-[11px] font-bold text-white">{title}</div>
              <div className="text-[10px] text-slate-400">
                {isFutures ? 'All Futures Long / Short Limits' : 'All Spot Buy / Sell Limits'}
                {exchangeCount > 0 ? ` · ${exchangeCount} exch` : ''}
              </div>
            </div>
            <button
              type="button"
              onClick={onToggleEnabled}
              className={`inline-flex items-center gap-1 rounded-md border px-2 py-1 text-[10.5px] font-bold transition cursor-pointer ${
                enabled
                  ? 'border-emerald-500/50 bg-emerald-500/20 text-emerald-200'
                  : 'border-[#2A3140] bg-[#161A22] text-slate-400 hover:text-white'
              }`}
            >
              <Power className="h-3 w-3" />
              <span>{enabled ? 'ON' : 'OFF'}</span>
            </button>
          </div>

          <div className="mb-1.5 text-[10px] font-semibold uppercase tracking-wider text-[#8B93A3]">
            Min Order Size On Chart
          </div>

          <div className="grid grid-cols-4 gap-1.5">
            {LARGE_ORDER_THRESHOLD_OPTIONS.map((opt) => {
              const selected = enabled && minUsd === opt.valueUsd;
              return (
                <button
                  key={opt.valueUsd}
                  type="button"
                  onClick={() => onSelectThreshold(opt.valueUsd)}
                  className={`rounded-lg border px-2 py-1.5 text-[11px] font-mono-tabular font-bold transition cursor-pointer ${
                    selected
                      ? activeChip
                      : 'border-[#232834] bg-[#131720] text-[#CBD5E1] hover:border-[#3A4356] hover:text-white'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>

          <div className="mt-2.5 flex items-center justify-between border-t border-[#1E232D] pt-2 text-[10px] text-slate-400">
            <span className="inline-flex items-center gap-1.5">
              <span
                className={`inline-block h-1.5 w-3.5 rounded-full ${
                  isFutures ? 'bg-[#22C55E]' : 'bg-[#14B8A6]'
                }`}
              />
              <span>{isFutures ? 'Long' : 'Buy'}</span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span
                className={`inline-block h-1.5 w-3.5 rounded-full ${
                  isFutures ? 'bg-[#EF4444]' : 'bg-[#F97316]'
                }`}
              />
              <span>{isFutures ? 'Short' : 'Sell'}</span>
            </span>
            <span className="text-[9.5px] text-slate-500">Click line for detail</span>
          </div>
        </div>
      )}
    </div>
  );
}

export function DataViewLargeOrderControls({
  config,
  onChangeConfig,
  futuresOrderCount,
  spotOrderCount,
  futuresExchangeCount,
  spotExchangeCount,
  loading,
}: {
  config: LargeOrdersConfig;
  onChangeConfig: (next: LargeOrdersConfig) => void;
  futuresOrderCount: number;
  spotOrderCount: number;
  futuresExchangeCount: number;
  spotExchangeCount: number;
  loading: boolean;
}) {
  const [openMenu, setOpenMenu] = useState<'futures' | 'spot' | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!openMenu) return;
    const onMouseDown = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpenMenu(null);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpenMenu(null);
    };
    document.addEventListener('mousedown', onMouseDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onMouseDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [openMenu]);

  return (
    <div ref={containerRef} className="flex flex-wrap items-center gap-2">
      <LargeOrderMenuButton
        title="Future Large Orders"
        accent="futures"
        enabled={config.futuresEnabled}
        minUsd={config.futuresMinUsd}
        activeCount={futuresOrderCount}
        exchangeCount={futuresExchangeCount}
        loading={loading}
        isOpen={openMenu === 'futures'}
        onToggleOpen={() => setOpenMenu((m) => (m === 'futures' ? null : 'futures'))}
        onToggleEnabled={() =>
          onChangeConfig({ ...config, futuresEnabled: !config.futuresEnabled })
        }
        onSelectThreshold={(valueUsd) => {
          onChangeConfig({ ...config, futuresEnabled: true, futuresMinUsd: valueUsd });
          setOpenMenu(null);
        }}
      />

      <LargeOrderMenuButton
        title="Spot Large Orders"
        accent="spot"
        enabled={config.spotEnabled}
        minUsd={config.spotMinUsd}
        activeCount={spotOrderCount}
        exchangeCount={spotExchangeCount}
        loading={loading}
        isOpen={openMenu === 'spot'}
        onToggleOpen={() => setOpenMenu((m) => (m === 'spot' ? null : 'spot'))}
        onToggleEnabled={() =>
          onChangeConfig({ ...config, spotEnabled: !config.spotEnabled })
        }
        onSelectThreshold={(valueUsd) => {
          onChangeConfig({ ...config, spotEnabled: true, spotMinUsd: valueUsd });
          setOpenMenu(null);
        }}
      />
    </div>
  );
}
