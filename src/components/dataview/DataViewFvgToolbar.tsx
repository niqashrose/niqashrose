import { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  Globe,
  Radar,
  RefreshCw,
  TrendingDown,
  TrendingUp,
  X,
} from 'lucide-react';
import type {
  ExchangeId,
  FvgScannerItem,
  FvgScannerResponse,
  FvgScannerTimeframe,
} from '../../types/market';
import type { DataViewExchangeMode, DataViewTimeframe } from '../../types/dataView';
import { dataPlatformApiUrl } from '../../data-platform/apiClient';
import {
  TokenExchangeScannerPanel,
  useTokenExchangeScan,
} from '../TokenExchangeScanner';
import {
  DataViewSpeedometers,
  useTokenMultiExchangeWalls,
} from './DataViewSpeedometers';
import { TokenWallsDetailPanel } from './TokenWallsDetailPanel';
import { DataViewLargeOrderControls } from './DataViewLargeOrderControls';
import type { LargeOrdersConfig } from './largeOrderLineMath';

export interface DataViewFvgConfig {
  enabled: boolean;
  showBuyConfirmed: boolean;
  showSellConfirmed: boolean;
  showUnconfirmed: boolean;
}

export const DEFAULT_DATAVIEW_FVG_CONFIG: DataViewFvgConfig = {
  enabled: true,
  showBuyConfirmed: true,
  showSellConfirmed: true,
  showUnconfirmed: true,
};

const FVG_SCANNER_TIMEFRAMES: Array<{ id: FvgScannerTimeframe; label: string }> = [
  { id: '3m', label: '3m FVG' },
  { id: '5m', label: '5m FVG' },
  { id: '15m', label: '15m FVG' },
  { id: '1h', label: '1hr FVG' },
  { id: '1d', label: '1 Day FVG' },
];

function fmtPrice(val: number | null | undefined): string {
  if (val === null || val === undefined || !Number.isFinite(val)) return '—';
  if (val >= 1000) {
    return `$${val.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  }
  if (val >= 1) {
    return `$${val.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 4 })}`;
  }
  return `$${val.toLocaleString(undefined, { minimumFractionDigits: 4, maximumFractionDigits: 6 })}`;
}

function mapExchangeForScanner(mode: DataViewExchangeMode): 'all' | ExchangeId {
  if (mode === 'binance' || mode === 'bybit' || mode === 'okx' || mode === 'mexc') {
    return mode;
  }
  return 'binance';
}

export function DataViewFvgToolbar({
  fvgConfig,
  onChangeFvgConfig,
  exchangeMode,
  activeSymbol,
  onSelectScannedToken,
  largeOrdersConfig,
  onChangeLargeOrdersConfig,
  futuresOrderCount = 0,
  spotOrderCount = 0,
  futuresExchangeCount = 0,
  spotExchangeCount = 0,
  largeOrdersLoading = false,
}: {
  fvgConfig: DataViewFvgConfig;
  onChangeFvgConfig: (next: DataViewFvgConfig) => void;
  exchangeMode: DataViewExchangeMode;
  activeSymbol: string;
  onSelectScannedToken: (pair: string, timeframe: DataViewTimeframe) => void;
  largeOrdersConfig?: LargeOrdersConfig;
  onChangeLargeOrdersConfig?: (next: LargeOrdersConfig) => void;
  futuresOrderCount?: number;
  spotOrderCount?: number;
  futuresExchangeCount?: number;
  spotExchangeCount?: number;
  largeOrdersLoading?: boolean;
}) {
  const [openTf, setOpenTf] = useState<FvgScannerTimeframe | null>(null);
  const [scannerMenuOpen, setScannerMenuOpen] = useState(false);
  const [exchangeScannerOpen, setExchangeScannerOpen] = useState(false);
  const [wallsPanelOpen, setWallsPanelOpen] = useState(false);
  const [scanByTf, setScanByTf] = useState<Partial<Record<FvgScannerTimeframe, FvgScannerResponse>>>({});
  const [loadingTf, setLoadingTf] = useState<FvgScannerTimeframe | null>(null);
  const [errorByTf, setErrorByTf] = useState<Partial<Record<FvgScannerTimeframe, string | null>>>({});

  const tokenExchangeScan = useTokenExchangeScan(activeSymbol, {
    buildUrl: dataPlatformApiUrl,
    autoFetch: true,
  });

  const tokenWalls = useTokenMultiExchangeWalls(activeSymbol, {
    buildUrl: dataPlatformApiUrl,
    autoFetch: true,
    pollMs: 12_000,
  });

  const scannerMenuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!scannerMenuOpen) return;
    const onMouseDown = (e: MouseEvent) => {
      const target = e.target as Node;
      if (scannerMenuRef.current && !scannerMenuRef.current.contains(target)) {
        setScannerMenuOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setScannerMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', onMouseDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onMouseDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [scannerMenuOpen]);

  const scannerExchange = mapExchangeForScanner(exchangeMode);

  const fetchScan = useCallback(
    async (tf: FvgScannerTimeframe, silent = false) => {
      if (!silent) setLoadingTf(tf);
      try {
        const qs = new URLSearchParams({
          exchange: scannerExchange,
          timeframe: tf,
          limit: '85',
        });
        const resp = await fetch(dataPlatformApiUrl(`/api/market/futures/fvg-scanner?${qs.toString()}`));
        const json = (await resp.json()) as FvgScannerResponse;
        if (!resp.ok || (json.status === 'unavailable' && json.scannedCount === 0)) {
          setErrorByTf((prev) => ({
            ...prev,
            [tf]: json.error || `Unable to scan ${tf} FVG right now.`,
          }));
        } else {
          setScanByTf((prev) => ({ ...prev, [tf]: json }));
          setErrorByTf((prev) => ({ ...prev, [tf]: json.error || null }));
        }
      } catch (err) {
        setErrorByTf((prev) => ({
          ...prev,
          [tf]: err instanceof Error ? err.message : `Failed to load ${tf} FVG scanner.`,
        }));
      } finally {
        setLoadingTf((curr) => (curr === tf ? null : curr));
      }
    },
    [scannerExchange],
  );

  // Scan immediately when a timeframe tab opens and keep refreshing periodically
  useEffect(() => {
    if (!openTf) return;
    const hasExisting = Boolean(scanByTf[openTf]);
    void fetchScan(openTf, hasExisting);
    const refreshMs = openTf === '3m' || openTf === '5m' ? 16_000 : openTf === '15m' ? 22_000 : 30_000;
    const timer = window.setInterval(() => {
      void fetchScan(openTf, true);
    }, refreshMs);
    return () => window.clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [openTf, fetchScan]);

  const activeScan = openTf ? scanByTf[openTf] || null : null;
  const activeErr = openTf ? errorByTf[openTf] || null : null;
  const isScanning = openTf !== null && loadingTf === openTf;

  const handlePickItem = (item: FvgScannerItem) => {
    if (!fvgConfig.enabled) {
      onChangeFvgConfig({ ...fvgConfig, enabled: true });
    }
    onSelectScannedToken(item.pair, item.timeframe as DataViewTimeframe);
  };

  return (
    <div className="dm-coinglass-theme dv-glass-card relative z-20 overflow-visible">
      {/* Row 1: 4 Medium Analog Speedometers + Right-side FVG & Token Exchange Scanners */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 rounded-t-2xl px-3.5 py-2.5 bg-[#0B0E14]">
        {/* Left: 4 Medium Analog Speedometers + Future & Spot Large Orders Dropdowns */}
        <div className="flex flex-wrap items-center gap-2.5">
          <DataViewSpeedometers
            walls={tokenWalls.data}
            loading={tokenWalls.loading}
            wallsPanelOpen={wallsPanelOpen}
            onToggleWallsPanel={() => {
              setWallsPanelOpen((v) => {
                const next = !v;
                if (next) {
                  setOpenTf(null);
                  setExchangeScannerOpen(false);
                }
                return next;
              });
              setScannerMenuOpen(false);
            }}
          />

          {largeOrdersConfig && onChangeLargeOrdersConfig && (
            <DataViewLargeOrderControls
              config={largeOrdersConfig}
              onChangeConfig={onChangeLargeOrdersConfig}
              futuresOrderCount={futuresOrderCount}
              spotOrderCount={spotOrderCount}
              futuresExchangeCount={futuresExchangeCount}
              spotExchangeCount={spotExchangeCount}
              loading={largeOrdersLoading}
            />
          )}
        </div>

        {/* Right: FVG Scanner + Token Exchange Scanner */}
        <div className="flex flex-wrap items-center gap-2">
          {/* FVG Scanner Single Icon Dropdown (3m, 5m, 15m, 1hr, 1 Day) */}
          <div ref={scannerMenuRef} className="relative">
            <button
              type="button"
              aria-label="FVG Scanner"
              aria-expanded={scannerMenuOpen}
              onClick={() => {
                setScannerMenuOpen((o) => !o);
              }}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-bold transition cursor-pointer whitespace-nowrap ${
                scannerMenuOpen || openTf
                  ? 'border-cyan-400/60 bg-[#121926] text-cyan-100'
                  : 'border-[#232834] bg-[#161A22] text-[#EAECEF] hover:border-[#343C4E] hover:text-white'
              }`}
            >
              <Radar className="h-3.5 w-3.5 text-cyan-300" />
              <span>FVG Scanner</span>
              {openTf && (
                <span className="rounded bg-cyan-500/20 px-1.5 py-0.5 text-[10px] font-mono-tabular text-cyan-200">
                  {FVG_SCANNER_TIMEFRAMES.find((t) => t.id === openTf)?.label}
                </span>
              )}
              <ChevronDown className="h-3.5 w-3.5 text-[#8B93A3]" />
            </button>

            {scannerMenuOpen && (
              <div className="absolute right-0 top-full z-50 mt-2 w-52 rounded-xl border border-[#2B313F] bg-[#0B0E14] p-1.5 shadow-2xl">
                <div className="px-2.5 py-1.5 text-[10px] font-bold uppercase tracking-wider text-[#8B93A3] border-b border-[#1E232D] mb-1">
                  Confirmed FVG Time frame
                </div>
                <div className="flex flex-col gap-0.5">
                  {FVG_SCANNER_TIMEFRAMES.map((tf) => {
                    const isOpen = openTf === tf.id;
                    const cached = scanByTf[tf.id];
                    const totalCount = cached ? cached.bullish.length + cached.bearish.length : null;
                    return (
                      <button
                        key={tf.id}
                        type="button"
                        onClick={() => {
                          setOpenTf((curr) => (curr === tf.id ? null : tf.id));
                          setExchangeScannerOpen(false);
                          setWallsPanelOpen(false);
                          setScannerMenuOpen(false);
                        }}
                        className={`flex w-full items-center justify-between rounded-lg border px-2.5 py-2 text-xs font-bold transition cursor-pointer ${
                          isOpen
                            ? 'border-cyan-400/50 bg-cyan-500/15 text-cyan-200'
                            : 'border-transparent text-[#CBD5E1] hover:bg-[#161A22] hover:text-white'
                        }`}
                      >
                        <span>{tf.label}</span>
                        {totalCount !== null ? (
                          <span className="rounded bg-cyan-500/20 px-1.5 py-0.5 text-[10px] font-mono-tabular text-cyan-300">
                            {totalCount}
                          </span>
                        ) : (
                          <span className="text-[10px] text-[#8B93A3]">Scan</span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* Token Exchange Scanner (Spot & Future Listing Counts + Expandable Details) */}
          <button
            type="button"
            aria-label="Token Exchange Scanner"
            aria-expanded={exchangeScannerOpen}
            onClick={() => {
              setExchangeScannerOpen((o) => {
                const next = !o;
                if (next) {
                  setOpenTf(null);
                  setWallsPanelOpen(false);
                }
                return next;
              });
              setScannerMenuOpen(false);
            }}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-bold transition cursor-pointer whitespace-nowrap ${
              exchangeScannerOpen
                ? 'border-emerald-400/60 bg-[#101C22] text-white'
                : 'border-[#232834] bg-[#161A22] text-[#EAECEF] hover:border-[#343C4E] hover:text-white'
            }`}
          >
            <Globe className="h-3.5 w-3.5 text-emerald-400" />
            <span>Token Exchange Scanner</span>
            <span className="inline-flex items-center gap-1 rounded bg-[#080A0F] px-1.5 py-0.5 text-[10.5px] font-mono-tabular border border-[#232834]">
              <span className="text-emerald-300">
                Spot {tokenExchangeScan.loading && !tokenExchangeScan.data ? '…' : tokenExchangeScan.data?.spotCount ?? '—'}
              </span>
              <span className="text-slate-600">|</span>
              <span className="text-cyan-300">
                Future {tokenExchangeScan.loading && !tokenExchangeScan.data ? '…' : tokenExchangeScan.data?.futuresCount ?? '—'}
              </span>
            </span>
            <ChevronDown
              className={`h-3.5 w-3.5 text-[#8B93A3] transition-transform ${
                exchangeScannerOpen ? 'rotate-180' : ''
              }`}
            />
          </button>
        </div>
      </div>

      {/* Expandable 2-Column Confirmed FVG Scanner Panel (Bullish FVG | Bearish FVG) */}
      {openTf && (
        <div className="border-t border-[#1E232D] bg-[#080A0F] p-3.5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-emerald-400" />
              <span className="text-sm font-bold text-white">
                {FVG_SCANNER_TIMEFRAMES.find((t) => t.id === openTf)?.label} Confirmed Scanner
              </span>
              <span className="text-xs text-slate-400">
                ({scannerExchange.toUpperCase()} Futures · Closed-Candle Confirmed Only)
              </span>
              {activeScan && (
                <span className="text-[11px] font-mono-tabular text-slate-400">
                  · Scanned {activeScan.scannedCount} pairs
                </span>
              )}
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => void fetchScan(openTf, false)}
                disabled={isScanning}
                className="inline-flex items-center gap-1 rounded-lg border border-[#232834] bg-[#161A22] px-2.5 py-1 text-xs font-semibold text-slate-200 hover:border-cyan-400/60 hover:text-white cursor-pointer disabled:opacity-50"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${isScanning ? 'animate-spin text-cyan-300' : ''}`} />
                <span>Refresh</span>
              </button>
              <button
                type="button"
                onClick={() => setOpenTf(null)}
                aria-label="Close FVG Scanner"
                className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-[#232834] bg-[#161A22] text-slate-300 hover:text-white cursor-pointer"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          {activeErr && (
            <div className="flex items-center gap-2 rounded-lg border border-amber-500/35 bg-amber-950/25 px-3 py-2 text-xs text-amber-200">
              <AlertTriangle className="h-4 w-4 shrink-0 text-amber-400" />
              <span>{activeErr}</span>
            </div>
          )}

          {isScanning && !activeScan ? (
            <div className="py-8 text-center text-xs text-slate-400">
              Scanning live {FVG_SCANNER_TIMEFRAMES.find((t) => t.id === openTf)?.label} Futures candles for confirmed Bullish &amp; Bearish FVGs...
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {/* Left Column: Bullish FVG (Green) */}
              <div className="rounded-xl border border-emerald-500/25 bg-[#0E1117] overflow-hidden">
                <div className="flex items-center justify-between border-b border-emerald-500/20 bg-emerald-500/10 px-3 py-2">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-emerald-300">
                    <TrendingUp className="h-3.5 w-3.5" />
                    <span>Bullish FVG (Confirmed)</span>
                  </div>
                  <span className="rounded bg-emerald-500/20 px-1.5 py-0.5 text-[11px] font-mono-tabular font-bold text-emerald-200">
                    {activeScan?.bullish.length ?? 0}
                  </span>
                </div>
                <div className="max-h-60 overflow-y-auto divide-y divide-[#1E232D]">
                  {!activeScan || activeScan.bullish.length === 0 ? (
                    <div className="px-3 py-5 text-center text-xs text-slate-400">
                      No confirmed Bullish {openTf} FVG right now.
                    </div>
                  ) : (
                    activeScan.bullish.map((item) => {
                      const isCurrent = item.pair === activeSymbol;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => handlePickItem(item)}
                          className={`flex w-full items-center justify-between gap-2 px-3 py-2 text-left text-xs transition hover:bg-emerald-500/10 cursor-pointer ${
                            isCurrent ? 'bg-emerald-500/15' : ''
                          }`}
                        >
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5">
                              <span className="h-2 w-2 shrink-0 rounded-full bg-[#22C55E]" />
                              <span className="font-bold text-white">{item.symbol}</span>
                              <span className="text-[10px] uppercase text-slate-400">{item.exchange}</span>
                            </div>
                            <div className="text-[11px] text-slate-400 font-mono-tabular">
                              Zone: {fmtPrice(item.gapBottom)} – {fmtPrice(item.gapTop)}
                            </div>
                          </div>
                          <div className="text-right font-mono-tabular shrink-0">
                            <div className="font-bold text-white">{fmtPrice(item.lastPrice)}</div>
                            <div className="text-[11px] font-semibold text-emerald-400">
                              Gap +{item.gapPct.toFixed(2)}%
                            </div>
                          </div>
                        </button>
                      );
                    })
                  )}
                </div>
              </div>

              {/* Right Column: Bearish FVG (Red) */}
              <div className="rounded-xl border border-rose-500/25 bg-[#0E1117] overflow-hidden">
                <div className="flex items-center justify-between border-b border-rose-500/20 bg-rose-500/10 px-3 py-2">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-rose-300">
                    <TrendingDown className="h-3.5 w-3.5" />
                    <span>Bearish FVG (Confirmed)</span>
                  </div>
                  <span className="rounded bg-rose-500/20 px-1.5 py-0.5 text-[11px] font-mono-tabular font-bold text-rose-200">
                    {activeScan?.bearish.length ?? 0}
                  </span>
                </div>
                <div className="max-h-60 overflow-y-auto divide-y divide-[#1E232D]">
                  {!activeScan || activeScan.bearish.length === 0 ? (
                    <div className="px-3 py-5 text-center text-xs text-slate-400">
                      No confirmed Bearish {openTf} FVG right now.
                    </div>
                  ) : (
                    activeScan.bearish.map((item) => {
                      const isCurrent = item.pair === activeSymbol;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => handlePickItem(item)}
                          className={`flex w-full items-center justify-between gap-2 px-3 py-2 text-left text-xs transition hover:bg-rose-500/10 cursor-pointer ${
                            isCurrent ? 'bg-rose-500/15' : ''
                          }`}
                        >
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5">
                              <span className="h-2 w-2 shrink-0 rounded-full bg-[#EF4444]" />
                              <span className="font-bold text-white">{item.symbol}</span>
                              <span className="text-[10px] uppercase text-slate-400">{item.exchange}</span>
                            </div>
                            <div className="text-[11px] text-slate-400 font-mono-tabular">
                              Zone: {fmtPrice(item.gapBottom)} – {fmtPrice(item.gapTop)}
                            </div>
                          </div>
                          <div className="text-right font-mono-tabular shrink-0">
                            <div className="font-bold text-white">{fmtPrice(item.lastPrice)}</div>
                            <div className="text-[11px] font-semibold text-rose-400">
                              Gap -{item.gapPct.toFixed(2)}%
                            </div>
                          </div>
                        </button>
                      );
                    })
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Expandable Token Exchange Scanner Panel (Spot | Future counts, wall totals & exchange details) */}
      {exchangeScannerOpen && (
        <TokenExchangeScannerPanel
          displaySymbol={tokenExchangeScan.displaySymbol}
          data={tokenExchangeScan.data}
          loading={tokenExchangeScan.loading}
          error={tokenExchangeScan.error}
          onRefresh={() => {
            tokenExchangeScan.refresh();
            tokenWalls.refresh();
          }}
          onClose={() => setExchangeScannerOpen(false)}
          onScanCustom={tokenExchangeScan.scanCustom}
          walls={
            tokenWalls.data &&
            tokenWalls.data.symbol.toUpperCase() === tokenExchangeScan.displaySymbol.toUpperCase()
              ? tokenWalls.data
              : null
          }
        />
      )}

      {/* Expandable Cross-Exchange Future Wall (Long vs Short) & Spot Wall (Buy vs Sell) Breakdown */}
      {wallsPanelOpen && (
        <TokenWallsDetailPanel
          data={tokenWalls.data}
          loading={tokenWalls.loading}
          error={tokenWalls.error}
          activeSymbol={activeSymbol}
          onRefresh={tokenWalls.refresh}
          onClose={() => setWallsPanelOpen(false)}
        />
      )}
    </div>
  );
}
