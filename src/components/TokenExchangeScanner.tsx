import { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  Building2,
  ChevronDown,
  Globe,
  RefreshCw,
  Search,
  X,
} from 'lucide-react';
import type {
  TokenExchangeListingItem,
  TokenExchangeScannerResponse,
  TokenMultiExchangeWallsResponse,
} from '../types/market';
import { formatCompactWallUsd } from './dataview/speedometerMath';

const clientCache = new Map<string, { data: TokenExchangeScannerResponse; fetchedAt: number }>();
const CLIENT_CACHE_TTL_MS = 60_000;

function extractShortBase(symbol: string): string {
  const clean = String(symbol || '').trim().toUpperCase();
  if (!clean) return 'BTC';
  const stripped = clean
    .replace(/\.P$/i, '')
    .replace(/([-_/])(SWAP|PERP|PERPETUAL)$/i, '')
    .split(/[-_/]/)[0]
    .replace(/(USDTM|USDCM|USDT|USDC|FDUSD|BUSD|USD)$/i, '');
  return stripped || clean;
}

function fmtPrice(val: number | null | undefined): string {
  if (val === null || val === undefined || !Number.isFinite(val)) return 'Listed';
  if (val >= 1000) {
    return `$${val.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  }
  if (val >= 1) {
    return `$${val.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 4 })}`;
  }
  return `$${val.toLocaleString(undefined, { minimumFractionDigits: 4, maximumFractionDigits: 6 })}`;
}

function fmtVol(val: number | null | undefined): string {
  if (val === null || val === undefined || !Number.isFinite(val) || val <= 0) return '';
  if (val >= 1e9) return `$${(val / 1e9).toFixed(2)}B`;
  if (val >= 1e6) return `$${(val / 1e6).toFixed(1)}M`;
  if (val >= 1e3) return `$${(val / 1e3).toFixed(0)}K`;
  return `$${val.toFixed(0)}`;
}

export function useTokenExchangeScan(
  activeSymbol: string,
  options?: {
    buildUrl?: (path: string) => string;
    autoFetch?: boolean;
  },
) {
  const buildUrl = options?.buildUrl;
  const autoFetch = options?.autoFetch !== false;

  const [targetSymbol, setTargetSymbol] = useState(activeSymbol);
  const [data, setData] = useState<TokenExchangeScannerResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    setTargetSymbol(activeSymbol);
  }, [activeSymbol]);

  const scanSymbol = useCallback(
    async (sym: string, forceRefresh = false) => {
      const cleaned = sym.trim().toUpperCase();
      if (!cleaned) return;
      const cacheKey = extractShortBase(cleaned);
      if (!forceRefresh) {
        const hit = clientCache.get(cacheKey);
        if (hit && Date.now() - hit.fetchedAt < CLIENT_CACHE_TTL_MS) {
          setData(hit.data);
          setError(hit.data.error || null);
          setLoading(false);
          return;
        }
      }

      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;
      setLoading(true);
      setError(null);

      try {
        const qs = new URLSearchParams({ symbol: cleaned });
        if (forceRefresh) qs.set('refresh', '1');
        const path = `/api/market/token-exchanges?${qs.toString()}`;
        const url = buildUrl ? buildUrl(path) : path;
        const resp = await fetch(url, { signal: controller.signal });
        const json = (await resp.json()) as TokenExchangeScannerResponse;
        if (!resp.ok || (json.status === 'unavailable' && json.totalSpotVenuesScanned === 0 && json.totalFuturesVenuesScanned === 0)) {
          setError(json.error || `Unable to scan exchanges for ${cacheKey}.`);
        } else {
          clientCache.set(cacheKey, { data: json, fetchedAt: Date.now() });
          setData(json);
          setError(json.error || null);
        }
      } catch (err) {
        if ((err as Error)?.name === 'AbortError') return;
        setError(err instanceof Error ? err.message : 'Failed to scan token exchange listings.');
      } finally {
        if (abortRef.current === controller) {
          setLoading(false);
        }
      }
    },
    [buildUrl],
  );

  useEffect(() => {
    if (!autoFetch || !targetSymbol) return;
    void scanSymbol(targetSymbol, false);
    return () => {
      abortRef.current?.abort();
    };
  }, [autoFetch, targetSymbol, scanSymbol]);

  return {
    targetSymbol,
    setTargetSymbol,
    displaySymbol: data?.symbol || extractShortBase(targetSymbol),
    data,
    loading,
    error,
    refresh: () => void scanSymbol(targetSymbol, true),
    scanCustom: (sym: string) => {
      setTargetSymbol(sym);
      void scanSymbol(sym, false);
    },
  };
}

function ExchangeColumn({
  title,
  count,
  tone,
  items,
  emptyLabel,
}: {
  title: string;
  count: number;
  tone: 'spot' | 'futures';
  items: TokenExchangeListingItem[];
  emptyLabel: string;
}) {
  const isSpot = tone === 'spot';
  return (
    <div
      className={`rounded-xl border overflow-hidden bg-[#0E1117] ${
        isSpot ? 'border-emerald-500/25' : 'border-cyan-500/25'
      }`}
    >
      <div
        className={`flex items-center justify-between border-b px-3 py-2 ${
          isSpot
            ? 'border-emerald-500/20 bg-emerald-500/10'
            : 'border-cyan-500/20 bg-cyan-500/10'
        }`}
      >
        <div
          className={`flex items-center gap-1.5 text-xs font-bold ${
            isSpot ? 'text-emerald-300' : 'text-cyan-200'
          }`}
        >
          <Building2 className="h-3.5 w-3.5" />
          <span>{title}</span>
        </div>
        <span
          className={`rounded px-1.5 py-0.5 text-[11px] font-mono-tabular font-bold ${
            isSpot
              ? 'bg-emerald-500/20 text-emerald-200'
              : 'bg-cyan-500/20 text-cyan-200'
          }`}
        >
          {count}
        </span>
      </div>

      <div className="max-h-64 overflow-y-auto divide-y divide-[#1E232D]">
        {items.length === 0 ? (
          <div className="px-3 py-5 text-center text-xs text-slate-400">{emptyLabel}</div>
        ) : (
          items.map((item) => {
            const volStr = fmtVol(item.volume24hUsd);
            return (
              <div
                key={`${item.marketType}:${item.exchangeId}`}
                className="flex items-center justify-between gap-2 px-3 py-2 text-xs hover:bg-[#161A22]/80 transition-colors"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span
                      className={`h-2 w-2 shrink-0 rounded-full ${
                        isSpot ? 'bg-[#16C784]' : 'bg-[#00F0FF]'
                      }`}
                    />
                    <span className="font-bold text-white truncate">{item.exchange}</span>
                  </div>
                  <div className="text-[11px] font-mono-tabular text-slate-400 truncate">
                    {item.pair}
                  </div>
                </div>

                <div className="text-right font-mono-tabular shrink-0">
                  <div className="font-semibold text-white">{fmtPrice(item.lastPrice)}</div>
                  {volStr && (
                    <div className="text-[10.5px] text-slate-400">Vol {volStr}</div>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}

export function TokenExchangeScannerPanel({
  displaySymbol,
  data,
  loading,
  error,
  onRefresh,
  onClose,
  onScanCustom,
  walls = null,
  compact = false,
}: {
  displaySymbol: string;
  data: TokenExchangeScannerResponse | null;
  loading: boolean;
  error: string | null;
  onRefresh: () => void;
  onClose: () => void;
  onScanCustom: (sym: string) => void;
  walls?: TokenMultiExchangeWallsResponse | null;
  compact?: boolean;
}) {
  const [query, setQuery] = useState('');
  const [showDetails, setShowDetails] = useState(true);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = query.trim();
    if (!cleaned) return;
    onScanCustom(cleaned);
    setQuery('');
    setShowDetails(true);
  };

  return (
    <div className={compact ? 'p-3 space-y-3' : 'border-t border-[#1E232D] bg-[#080A0F] p-3.5 space-y-3'}>
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2 min-w-0">
          <Globe className="h-4 w-4 text-cyan-300 shrink-0" />
          <span className="text-sm font-bold text-white">
            Token Exchange Scanner · {displaySymbol}
          </span>
          {data && (
            <span className="text-[11px] font-mono-tabular text-slate-400">
              Scanned {data.totalSpotVenuesScanned} Spot &amp; {data.totalFuturesVenuesScanned} Future exchanges
            </span>
          )}
        </div>

        <div className="flex items-center gap-1.5">
          <form onSubmit={handleSubmit} className="relative">
            <Search className="pointer-events-none absolute left-2 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Scan token (BTC, SUI)..."
              aria-label="Scan token across exchanges"
              className="w-36 sm:w-44 rounded-lg border border-[#232834] bg-[#161A22] pl-7 pr-2 py-1 text-xs text-white placeholder:text-slate-500 focus:border-cyan-400 focus:outline-none"
            />
          </form>
          <button
            type="button"
            onClick={onRefresh}
            disabled={loading}
            aria-label="Refresh Token Exchange Scanner"
            className="inline-flex items-center gap-1 rounded-lg border border-[#232834] bg-[#161A22] px-2.5 py-1 text-xs font-semibold text-slate-200 hover:border-cyan-400/60 hover:text-white cursor-pointer disabled:opacity-50"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin text-cyan-300' : ''}`} />
            {!compact && <span>Refresh</span>}
          </button>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Token Exchange Scanner"
            className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-[#232834] bg-[#161A22] text-slate-300 hover:text-white cursor-pointer"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Clickable Summary Counters: Spot | Future */}
      <button
        type="button"
        onClick={() => setShowDetails((v) => !v)}
        aria-expanded={showDetails}
        className="w-full rounded-xl border border-[#232834] bg-[#0E1117] px-4 py-2.5 hover:border-cyan-400/50 transition cursor-pointer"
      >
        <div className="grid grid-cols-2 divide-x divide-[#1E232D] text-center">
          <div className="px-2">
            <div className="text-[11px] font-bold uppercase tracking-wider text-emerald-300">
              Spot
            </div>
            <div className="mt-0.5 text-xl sm:text-2xl font-mono-tabular font-extrabold text-white">
              {loading && !data ? '…' : data?.spotCount ?? 0}
            </div>
          </div>
          <div className="px-2">
            <div className="text-[11px] font-bold uppercase tracking-wider text-cyan-300">
              Future
            </div>
            <div className="mt-0.5 text-xl sm:text-2xl font-mono-tabular font-extrabold text-white">
              {loading && !data ? '…' : data?.futuresCount ?? 0}
            </div>
          </div>
        </div>
        <div className="mt-1.5 flex items-center justify-center gap-1 text-[11px] text-slate-400">
          <span>{showDetails ? 'Hide Exchange Details' : 'Click to view Spot & Future Exchange Details'}</span>
          <ChevronDown
            className={`h-3.5 w-3.5 transition-transform ${showDetails ? 'rotate-180' : ''}`}
          />
        </div>
      </button>

      {/* Live Cross-Exchange Futures Wall (Long vs Short) & Spot Wall (Buy vs Sell) Summary */}
      {walls && (walls.futures.totalUsd > 0 || walls.spot.totalUsd > 0) && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <div className="rounded-xl border border-cyan-500/25 bg-[#0E1117] px-3.5 py-2.5 space-y-1.5">
            <div className="flex items-center justify-between text-[11px] font-bold">
              <span className="uppercase tracking-wider text-cyan-300">
                Total Futures Wall ({walls.futures.exchangeCount} Exch)
              </span>
              <span className="font-mono-tabular text-slate-300">
                {formatCompactWallUsd(walls.futures.totalUsd)}
              </span>
            </div>
            <div className="flex items-center justify-between font-mono-tabular text-xs font-extrabold">
              <span className="text-[#16C784]">
                Long {formatCompactWallUsd(walls.futures.longBuyUsd)} ({walls.futures.longBuyPct.toFixed(1)}%)
              </span>
              <span className="text-[#EA3943]">
                Short {formatCompactWallUsd(walls.futures.shortSellUsd)} ({walls.futures.shortSellPct.toFixed(1)}%)
              </span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-[#EA3943]/75">
              <div
                className="h-full bg-[#16C784] transition-all duration-300"
                style={{ width: `${Math.max(4, Math.min(96, walls.futures.longBuyPct))}%` }}
              />
            </div>
          </div>

          <div className="rounded-xl border border-emerald-500/25 bg-[#0E1117] px-3.5 py-2.5 space-y-1.5">
            <div className="flex items-center justify-between text-[11px] font-bold">
              <span className="uppercase tracking-wider text-emerald-300">
                Total Spot Wall ({walls.spot.exchangeCount} Exch)
              </span>
              <span className="font-mono-tabular text-slate-300">
                {formatCompactWallUsd(walls.spot.totalUsd)}
              </span>
            </div>
            <div className="flex items-center justify-between font-mono-tabular text-xs font-extrabold">
              <span className="text-[#16C784]">
                Buy {formatCompactWallUsd(walls.spot.longBuyUsd)} ({walls.spot.longBuyPct.toFixed(1)}%)
              </span>
              <span className="text-[#EA3943]">
                Sell {formatCompactWallUsd(walls.spot.shortSellUsd)} ({walls.spot.shortSellPct.toFixed(1)}%)
              </span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-[#EA3943]/75">
              <div
                className="h-full bg-[#16C784] transition-all duration-300"
                style={{ width: `${Math.max(4, Math.min(96, walls.spot.longBuyPct))}%` }}
              />
            </div>
          </div>
        </div>
      )}

      {error && (
        <div className="flex items-center gap-2 rounded-lg border border-amber-500/35 bg-amber-950/25 px-3 py-2 text-xs text-amber-200">
          <AlertTriangle className="h-4 w-4 shrink-0 text-amber-400" />
          <span>{error}</span>
        </div>
      )}

      {/* Expandable 2-Column Exchange Details: Spot | Future */}
      {showDetails && (
        loading && !data ? (
          <div className="py-6 text-center text-xs text-slate-400">
            Scanning live Spot &amp; Futures listings for {displaySymbol} across global exchanges...
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <ExchangeColumn
              title="Spot"
              count={data?.spotCount ?? 0}
              tone="spot"
              items={data?.spotExchanges || []}
              emptyLabel={`No Spot listing found for ${displaySymbol} on scanned exchanges.`}
            />
            <ExchangeColumn
              title="Future"
              count={data?.futuresCount ?? 0}
              tone="futures"
              items={data?.futuresExchanges || []}
              emptyLabel={`No Futures listing found for ${displaySymbol} on scanned exchanges.`}
            />
          </div>
        )
      )}
    </div>
  );
}
