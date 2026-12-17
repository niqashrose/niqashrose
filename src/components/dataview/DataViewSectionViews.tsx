import { useMemo, useState } from 'react';
import {
  Activity,
  ArrowUpDown,
  Clock,
  Coins,
  Database,
  Download,
  ExternalLink,
  GitCompare,
  History,
  Layers,
  Radio,
  Search,
} from 'lucide-react';
import type {
  DataViewBootstrapPayload,
  DataViewExchange,
  DataViewExchangeMode,
  DataViewSymbolInfo,
  DerivativesAnalyticsPayload,
} from '../../types/dataView';
import type { DataViewSectionId } from './DataViewTopNav';
import { dataPlatformApiUrl } from '../../data-platform/apiClient';

function fmtUsd(v: number | null): string {
  if (v === null || !Number.isFinite(v)) return '—';
  const abs = Math.abs(v);
  const sign = v < 0 ? '-' : '';
  if (abs >= 1_000_000_000) return `${sign}$${(abs / 1_000_000_000).toFixed(2)}B`;
  if (abs >= 1_000_000) return `${sign}$${(abs / 1_000_000).toFixed(2)}M`;
  if (abs >= 1_000) return `${sign}$${(abs / 1_000).toFixed(1)}K`;
  return `${sign}$${abs.toFixed(0)}`;
}

function fmtPrice(p: number | null): string {
  if (p === null || !Number.isFinite(p) || p <= 0) return '—';
  if (p >= 1000) return p.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  if (p >= 1) return p.toFixed(4);
  return p.toFixed(6);
}

/* ============================================================================
 * 1. Coming Soon / Not Yet Connected View (Zero Fake Data)
 * ============================================================================ */
interface ComingSoonSectionViewProps {
  sectionId: DataViewSectionId;
  title: string;
  symbol: string;
  exchangeMode: DataViewExchangeMode;
  onJumpSection: (target: DataViewSectionId) => void;
}

const COMING_SOON_SPECS: Record<
  string,
  {
    badge: string;
    summary: string;
    requiredFeed: string;
    alternativeSection: { id: DataViewSectionId; label: string };
  }
> = {
  liquidation: {
    badge: 'Not Yet Connected · Coming Soon',
    summary:
      'Live forced Futures liquidation feeds are not yet wired into the Trade with Rose market stream. No synthetic or estimated liquidation orders are displayed.',
    requiredFeed: 'Binance Futures @forceOrder WebSocket & Bitget / MEXC liquidation channels',
    alternativeSection: { id: 'whale-trades', label: 'View Live Whale Trades' },
  },
  'liquidation-heatmap': {
    badge: 'Not Yet Connected · Coming Soon',
    summary:
      'Leveraged liquidation price-band heatmaps require continuous open-interest delta + forced liquidation ingestion and are not yet enabled.',
    requiredFeed: 'Multi-exchange liquidation clusters & leverage-tier Open Interest modeling',
    alternativeSection: { id: 'liquidity-heatmap', label: 'Open Live L2 Liquidity Heatmap' },
  },
  'long-short-ratio': {
    badge: 'Not Yet Connected · Coming Soon',
    summary:
      'Exchange-reported Top-Trader and Global Position Long/Short ratios are awaiting direct exchange Futures ratio endpoints. Live aggressive taker Buy/Sell flow is already available under CVD & Delta.',
    requiredFeed: 'Binance /futures/data/globalLongShortAccountRatio & topLongShortPositionRatio',
    alternativeSection: { id: 'cvd-delta', label: 'View Live Taker CVD & Delta' },
  },
  'long-short-accounts': {
    badge: 'Not Yet Connected · Coming Soon',
    summary:
      'Net Long vs Net Short Trader Account counts require dedicated exchange account-ratio polling and are scheduled for a future Data View release.',
    requiredFeed: 'Exchange Futures account-level Long/Short ratio endpoints',
    alternativeSection: { id: 'market-screener', label: 'Open Live Market Screener' },
  },
};

export function ComingSoonSectionView({
  sectionId,
  title,
  symbol,
  exchangeMode,
  onJumpSection,
}: ComingSoonSectionViewProps) {
  const spec = COMING_SOON_SPECS[sectionId] || COMING_SOON_SPECS.liquidation;

  return (
    <div className="rounded-xl border border-slate-800/90 bg-[#061024] p-6 sm:p-10">
      <div className="mx-auto max-w-2xl space-y-5 text-center">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-xl border border-amber-500/35 bg-amber-950/30 text-amber-300">
          <Clock className="h-7 w-7" />
        </div>

        <div className="space-y-2">
          <div className="inline-flex items-center gap-2 rounded-md border border-amber-500/35 bg-amber-950/30 px-3 py-1 font-mono-tabular text-xs font-semibold uppercase tracking-wider text-amber-300">
            {spec.badge}
          </div>
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-white">
            {title} — {symbol}
          </h2>
          <p className="text-sm sm:text-base text-slate-300 leading-relaxed">{spec.summary}</p>
        </div>

        <div className="rounded-xl border border-slate-800 bg-[#040B1A] p-4 text-left space-y-2">
          <div className="text-xs font-semibold uppercase tracking-wider text-cyan-300">
            Data Integrity & Feed Requirement ({exchangeMode.toUpperCase()})
          </div>
          <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
            Required upstream stream: <span className="font-mono-tabular text-slate-100">{spec.requiredFeed}</span>
          </p>
          <p className="text-xs text-slate-400">
            Policy: Trade with Rose strictly prohibits fabricated charts, simulated ticks, or dummy market figures. This panel will activate automatically once verified exchange data is connected.
          </p>
        </div>

        <div className="pt-1">
          <button
            type="button"
            onClick={() => onJumpSection(spec.alternativeSection.id)}
            className="inline-flex items-center gap-2 rounded-lg border border-cyan-500/45 bg-cyan-500/15 px-5 py-2.5 text-sm font-semibold text-cyan-200 hover:bg-cyan-500/25 transition cursor-pointer"
          >
            <ExternalLink className="h-4 w-4" />
            <span>{spec.alternativeSection.label}</span>
          </button>
        </div>
      </div>
    </div>
  );
}

/* ============================================================================
 * 2. Funding Rate Section (Live Real Exchange Data + Honest Annualized Calc)
 * ============================================================================ */
interface FundingRateSectionViewProps {
  symbol: string;
  exchangeMode: DataViewExchangeMode;
  data: DataViewBootstrapPayload | null;
  symbols: DataViewSymbolInfo[];
  activeSymInfo: DataViewSymbolInfo | null;
  lastPrice: number | null;
  analytics?: DerivativesAnalyticsPayload | null;
  analyticsLoading?: boolean;
  onSelectSymbol: (sym: string) => void;
}

export function FundingRateSectionView({
  symbol,
  exchangeMode,
  data,
  symbols,
  activeSymInfo,
  lastPrice,
  analytics,
  analyticsLoading,
  onSelectSymbol,
}: FundingRateSectionViewProps) {
  const [query, setQuery] = useState('');
  const [filterSign, setFilterSign] = useState<'all' | 'positive' | 'negative'>('all');
  const [sortBy, setSortBy] = useState<'absFunding' | 'fundingDesc' | 'fundingAsc' | 'volume'>('absFunding');

  const fundingRate = data?.fundingRate ?? activeSymInfo?.fundingRate ?? null;
  const markPrice = data?.markPrice ?? activeSymInfo?.markPrice ?? null;
  const annualizedPct = fundingRate !== null ? fundingRate * 3 * 365 * 100 : null;
  const basisSpreadPct =
    markPrice !== null && lastPrice !== null && markPrice > 0
      ? ((lastPrice - markPrice) / markPrice) * 100
      : null;

  const fundingList = useMemo(() => {
    const q = query.trim().toUpperCase();
    let list = symbols.filter((s) => s.fundingRate !== null);
    if (q) {
      list = list.filter((s) => s.symbol.includes(q) || s.baseAsset.includes(q));
    }
    if (filterSign === 'positive') {
      list = list.filter((s) => (s.fundingRate ?? 0) > 0);
    } else if (filterSign === 'negative') {
      list = list.filter((s) => (s.fundingRate ?? 0) < 0);
    }
    const sorted = [...list].sort((a, b) => {
      const fa = a.fundingRate ?? 0;
      const fb = b.fundingRate ?? 0;
      if (sortBy === 'absFunding') return Math.abs(fb) - Math.abs(fa);
      if (sortBy === 'fundingDesc') return fb - fa;
      if (sortBy === 'fundingAsc') return fa - fb;
      return b.volume24hUsd - a.volume24hUsd;
    });
    return sorted.slice(0, 120);
  }, [symbols, query, filterSign, sortBy]);

  return (
    <div className="space-y-4">
      {/* Top Funding Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        <div className="rounded-xl border border-slate-800/90 bg-[#061024] p-4 space-y-1.5">
          <div className="flex items-center justify-between text-xs uppercase tracking-wider text-slate-400">
            <span>{symbol} 8h Funding Rate</span>
            <span className="text-emerald-400 font-semibold">Real Exchange Data</span>
          </div>
          <div
            className={`font-mono-tabular text-2xl font-bold ${
              fundingRate === null
                ? 'text-slate-400'
                : fundingRate >= 0
                  ? 'text-emerald-400'
                  : 'text-rose-400'
            }`}
          >
            {fundingRate !== null ? `${(fundingRate * 100).toFixed(4)}%` : 'Unavailable'}
          </div>
          <p className="text-xs text-slate-400">
            {fundingRate === null
              ? 'Awaiting mark-price funding packet from active venue.'
              : fundingRate >= 0
                ? 'Positive funding: Long positions pay Short positions each 8h interval.'
                : 'Negative funding: Short positions pay Long positions each 8h interval.'}
          </p>
        </div>

        <div className="rounded-xl border border-slate-800/90 bg-[#061024] p-4 space-y-1.5">
          <div className="flex items-center justify-between text-xs uppercase tracking-wider text-slate-400">
            <span>Annualized Carry Rate</span>
            <span className="text-cyan-300 font-semibold">Calculated Estimate</span>
          </div>
          <div
            className={`font-mono-tabular text-2xl font-bold ${
              annualizedPct === null
                ? 'text-slate-400'
                : annualizedPct >= 0
                  ? 'text-cyan-300'
                  : 'text-rose-400'
            }`}
          >
            {annualizedPct !== null ? `${annualizedPct >= 0 ? '+' : ''}${annualizedPct.toFixed(2)}%` : '—'}
          </div>
          <p className="text-xs text-slate-400">
            Calculated via live 8h rate × 3 intervals/day × 365 days ({exchangeMode.toUpperCase()} mode).
          </p>
        </div>

        <div className="rounded-xl border border-slate-800/90 bg-[#061024] p-4 space-y-1.5">
          <div className="flex items-center justify-between text-xs uppercase tracking-wider text-slate-400">
            <span>Mark Price & Last Spread</span>
            <span className="text-emerald-400 font-semibold">Real Exchange Data</span>
          </div>
          <div className="font-mono-tabular text-2xl font-bold text-white">
            ${fmtPrice(markPrice)}
          </div>
          <p className="font-mono-tabular text-xs text-slate-300">
            Last: ${fmtPrice(lastPrice)} · Spread:{' '}
            <span
              className={
                basisSpreadPct === null
                  ? 'text-slate-400'
                  : basisSpreadPct >= 0
                    ? 'text-emerald-400'
                    : 'text-rose-400'
              }
            >
              {basisSpreadPct !== null ? `${basisSpreadPct >= 0 ? '+' : ''}${basisSpreadPct.toFixed(4)}%` : '—'}
            </span>
          </p>
        </div>
      </div>

      {/* Multi-Exchange Live Funding Comparison & Settlement History */}
      {analytics && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
          <div className="xl:col-span-5 rounded-xl border border-slate-800/90 bg-[#061024] p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-sm font-bold uppercase tracking-wide text-white">
                {symbol} 5-Venue Live Funding Comparison
              </h3>
              <span className="text-[11px] font-mono-tabular text-emerald-400">Real Exchange Data</span>
            </div>
            <div className="space-y-2">
              {analytics.venueComparison.map((vc) => (
                <div
                  key={vc.exchange}
                  className="flex items-center justify-between rounded-lg border border-slate-800/80 bg-[#040B1A] px-3 py-2 text-xs font-mono-tabular"
                >
                  <span className="font-bold uppercase text-slate-200">{vc.exchange}</span>
                  <span className="text-slate-400">
                    Mark: {vc.markPrice ? `$${fmtPrice(vc.markPrice)}` : '—'}
                  </span>
                  <span
                    className={`font-bold ${
                      vc.fundingRate === null
                        ? 'text-slate-500'
                        : vc.fundingRate >= 0
                          ? 'text-emerald-400'
                          : 'text-rose-400'
                    }`}
                  >
                    {vc.fundingRate !== null ? `${(vc.fundingRate * 100).toFixed(4)}%` : 'Unavailable'}
                  </span>
                  <span className="text-cyan-300">
                    {vc.annualizedFundingPct !== null ? `${vc.annualizedFundingPct.toFixed(1)}% ann` : '—'}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="xl:col-span-7 rounded-xl border border-slate-800/90 bg-[#061024] p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-sm font-bold uppercase tracking-wide text-white">
                Settled Funding Rate History (Binance · Bybit · OKX)
              </h3>
              {analyticsLoading && (
                <span className="text-xs font-mono-tabular text-cyan-300">Refreshing...</span>
              )}
            </div>
            {analytics.fundingHistory.length === 0 ? (
              <div className="py-10 text-center text-xs text-slate-400">
                No historical funding settlements returned for {symbol}.
              </div>
            ) : (
              <div className="space-y-2">
                <div className="flex h-32 items-end gap-1 rounded-lg border border-slate-800/80 bg-[#040B1A] px-3 py-3 overflow-x-auto">
                  {analytics.fundingHistory.slice(-48).map((pt, idx) => {
                    const maxAbs = Math.max(
                      0.0005,
                      ...analytics.fundingHistory.slice(-48).map((x) => Math.abs(x.fundingRate)),
                    );
                    const pct = Math.max(12, Math.round((Math.abs(pt.fundingRate) / maxAbs) * 100));
                    const pos = pt.fundingRate >= 0;
                    return (
                      <div
                        key={`${pt.exchange}-${pt.timestamp}-${idx}`}
                        title={`${pt.exchange.toUpperCase()} · ${new Date(pt.timestamp).toLocaleString()} · ${(pt.fundingRate * 100).toFixed(4)}%`}
                        className="flex flex-1 min-w-[6px] flex-col items-center justify-end h-full"
                      >
                        <div
                          className={`w-full rounded-t ${pos ? 'bg-emerald-400/80' : 'bg-rose-400/80'}`}
                          style={{ height: `${pct}%` }}
                        />
                      </div>
                    );
                  })}
                </div>
                <p className="text-xs text-slate-400">{analytics.notes.funding}</p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Multi-Contract Funding Matrix */}
      <div className="rounded-xl border border-slate-800/90 bg-[#061024] overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800/90 bg-[#08152E] px-4 py-3">
          <div className="flex items-center gap-2">
            <Coins className="h-4 w-4 text-cyan-400" />
            <h3 className="font-display text-[15px] font-bold uppercase tracking-wide text-white">
              Live Perpetual Funding Matrix ({fundingList.length} Contracts)
            </h3>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Filter symbol..."
                className="rounded-lg border border-slate-700 bg-[#040B1A] pl-8 pr-3 py-1.5 text-xs text-white placeholder:text-slate-500 focus:border-cyan-500 focus:outline-none"
              />
            </div>

            <select
              value={filterSign}
              onChange={(e) => setFilterSign(e.target.value as 'all' | 'positive' | 'negative')}
              className="rounded-lg border border-slate-700 bg-[#040B1A] px-2.5 py-1.5 text-xs text-slate-200 focus:border-cyan-500 focus:outline-none"
            >
              <option value="all">All Funding</option>
              <option value="positive">Positive (Longs Pay)</option>
              <option value="negative">Negative (Shorts Pay)</option>
            </select>

            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
              className="rounded-lg border border-slate-700 bg-[#040B1A] px-2.5 py-1.5 text-xs text-slate-200 focus:border-cyan-500 focus:outline-none"
            >
              <option value="absFunding">Sort: Highest |Funding|</option>
              <option value="fundingDesc">Sort: Funding High → Low</option>
              <option value="fundingAsc">Sort: Funding Low → High</option>
              <option value="volume">Sort: 24h Volume</option>
            </select>
          </div>
        </div>

        <div className="max-h-[480px] overflow-auto">
          <table className="w-full text-left font-mono-tabular text-[13px]">
            <thead className="sticky top-0 bg-[#050D1E] text-xs uppercase tracking-wider text-slate-400">
              <tr>
                <th className="px-4 py-2.5">Contract</th>
                <th className="px-3 py-2.5">Venues</th>
                <th className="px-3 py-2.5 text-right">Last Price</th>
                <th className="px-3 py-2.5 text-right">8h Funding</th>
                <th className="px-3 py-2.5 text-right">Ann. Est.</th>
                <th className="px-4 py-2.5 text-right">24h Vol (USD)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/50">
              {fundingList.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-10 text-center text-sm text-slate-400">
                    No perpetual contracts with funding rate telemetry match your filter yet.
                  </td>
                </tr>
              ) : (
                fundingList.map((s) => {
                  const fr = s.fundingRate ?? 0;
                  const ann = fr * 3 * 365 * 100;
                  const isSelected = s.symbol === symbol;
                  return (
                    <tr
                      key={s.symbol}
                      onClick={() => onSelectSymbol(s.symbol)}
                      className={`cursor-pointer transition hover:bg-slate-800/45 ${
                        isSelected ? 'bg-cyan-950/35' : ''
                      }`}
                    >
                      <td className="px-4 py-2.5 font-bold text-white">
                        {s.symbol}{' '}
                        {isSelected && (
                          <span className="ml-1.5 text-xs font-semibold text-cyan-300">ACTIVE</span>
                        )}
                      </td>
                      <td className="px-3 py-2.5 text-xs uppercase text-slate-400">
                        {s.exchanges.join(' · ')}
                      </td>
                      <td className="px-3 py-2.5 text-right text-slate-100">${fmtPrice(s.lastPrice)}</td>
                      <td
                        className={`px-3 py-2.5 text-right font-bold ${
                          fr >= 0 ? 'text-emerald-400' : 'text-rose-400'
                        }`}
                      >
                        {fr >= 0 ? '+' : ''}
                        {(fr * 100).toFixed(4)}%
                      </td>
                      <td
                        className={`px-3 py-2.5 text-right ${
                          ann >= 0 ? 'text-cyan-300' : 'text-rose-300'
                        }`}
                      >
                        {ann >= 0 ? '+' : ''}
                        {ann.toFixed(1)}%
                      </td>
                      <td className="px-4 py-2.5 text-right text-slate-300">{fmtUsd(s.volume24hUsd)}</td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

/* ============================================================================
 * 3. Open Interest Section (Live Contract Snapshots + Transparent Partial Note)
 * ============================================================================ */
interface OpenInterestSectionViewProps {
  symbol: string;
  data: DataViewBootstrapPayload | null;
  symbols: DataViewSymbolInfo[];
  activeSymInfo: DataViewSymbolInfo | null;
  analytics?: DerivativesAnalyticsPayload | null;
  analyticsLoading?: boolean;
  onSelectSymbol: (sym: string) => void;
}

export function OpenInterestSectionView({
  symbol,
  data,
  symbols,
  activeSymInfo,
  analytics,
  analyticsLoading,
  onSelectSymbol,
}: OpenInterestSectionViewProps) {
  const [query, setQuery] = useState('');
  const venueOiTotal = useMemo(() => {
    if (!analytics) return null;
    const sum = analytics.venueComparison.reduce((acc, v) => acc + (v.openInterestUsd || 0), 0);
    return sum > 0 ? sum : null;
  }, [analytics]);

  const currentOi = venueOiTotal ?? data?.openInterestUsd ?? activeSymInfo?.openInterestUsd ?? null;

  const oiContracts = useMemo(() => {
    const q = query.trim().toUpperCase();
    return symbols
      .filter((s) => s.openInterestUsd !== null && s.openInterestUsd > 0)
      .filter((s) => (!q ? true : s.symbol.includes(q) || s.baseAsset.includes(q)))
      .sort((a, b) => (b.openInterestUsd ?? 0) - (a.openInterestUsd ?? 0))
      .slice(0, 120);
  }, [symbols, query]);

  const totalCatalogOi = useMemo(
    () => oiContracts.reduce((sum, s) => sum + (s.openInterestUsd ?? 0), 0),
    [oiContracts],
  );

  const oiSeries = useMemo(() => {
    if (!analytics) return [];
    const byEx = analytics.oiHistory.filter((p) => p.exchange === 'binance');
    if (byEx.length >= 4) return byEx;
    return analytics.oiHistory.slice(-48);
  }, [analytics]);

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="rounded-xl border border-slate-800/90 bg-[#061024] p-4 space-y-1">
          <div className="flex items-center justify-between text-xs uppercase tracking-wider text-slate-400">
            <span>{symbol} Live Open Interest</span>
            <span className="text-emerald-400 font-semibold">Real Exchange Data</span>
          </div>
          <div className="font-mono-tabular text-2xl font-bold text-cyan-300">
            {fmtUsd(currentOi)}
          </div>
          <div className="text-xs text-slate-400">
            Aggregated reported Futures OI across live connected exchanges
          </div>
        </div>

        <div className="rounded-xl border border-slate-800/90 bg-[#061024] p-4 space-y-1">
          <div className="text-xs uppercase tracking-wider text-slate-400">
            Tracked Catalog OI Sum
          </div>
          <div className="font-mono-tabular text-2xl font-bold text-white">
            {fmtUsd(totalCatalogOi)}
          </div>
          <div className="text-xs text-slate-400">
            Across {oiContracts.length} reporting USDT Perpetual contracts
          </div>
        </div>

        <div className="rounded-xl border border-slate-800/90 bg-[#061024] p-4 space-y-1">
          <div className="text-xs uppercase tracking-wider text-slate-400">
            Historical OI Series
          </div>
          <div className="font-mono-tabular text-2xl font-bold text-emerald-400">
            {oiSeries.length > 0 ? `${oiSeries.length} Bars Live` : analyticsLoading ? 'Loading...' : 'Ready'}
          </div>
          <div className="text-xs text-slate-400">
            Binance USD-M, Bybit v5, OKX Rubik Open Interest History
          </div>
        </div>
      </div>

      {/* Per-Venue OI Breakdown + Historical OI Chart */}
      {analytics && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
          <div className="xl:col-span-5 rounded-xl border border-slate-800/90 bg-[#061024] p-4 space-y-3">
            <h3 className="font-display text-sm font-bold uppercase tracking-wide text-white">
              {symbol} Open Interest by Exchange
            </h3>
            <div className="space-y-2.5">
              {analytics.venueComparison.map((vc) => {
                const pct =
                  currentOi && vc.openInterestUsd ? Math.min(100, (vc.openInterestUsd / currentOi) * 100) : 0;
                return (
                  <div key={vc.exchange} className="space-y-1">
                    <div className="flex items-center justify-between text-xs font-mono-tabular">
                      <span className="font-bold uppercase text-slate-200">{vc.exchange}</span>
                      <span className="text-cyan-300 font-semibold">
                        {fmtUsd(vc.openInterestUsd)} {pct > 0 ? `(${pct.toFixed(1)}%)` : ''}
                      </span>
                    </div>
                    <div className="h-2 w-full rounded-full bg-slate-800/90 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-cyan-500 to-blue-500"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="xl:col-span-7 rounded-xl border border-slate-800/90 bg-[#061024] p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-sm font-bold uppercase tracking-wide text-white">
                {symbol} Open Interest Historical Trajectory
              </h3>
              <span className="text-xs font-mono-tabular text-cyan-300">
                {oiSeries[0]?.exchange?.toUpperCase() || 'FUTURES'} OI (USD)
              </span>
            </div>
            {oiSeries.length === 0 ? (
              <div className="py-10 text-center text-xs text-slate-400">
                No historical OI series available for this pair.
              </div>
            ) : (
              <div className="space-y-2">
                <div className="flex h-36 items-end gap-1 rounded-lg border border-slate-800/80 bg-[#040B1A] px-3 py-3 overflow-x-auto">
                  {(() => {
                    const vals = oiSeries.map((p) => p.openInterestUsd);
                    const min = Math.min(...vals);
                    const max = Math.max(...vals);
                    const span = Math.max(1, max - min);
                    return oiSeries.map((pt, idx) => {
                      const heightPct = Math.max(15, Math.round(((pt.openInterestUsd - min) / span) * 85 + 15));
                      return (
                        <div
                          key={`${pt.exchange}-${pt.timestamp}-${idx}`}
                          title={`${pt.exchange.toUpperCase()} · ${new Date(pt.timestamp).toLocaleString()} · ${fmtUsd(pt.openInterestUsd)}`}
                          className="flex-1 min-w-[6px] h-full flex items-end"
                        >
                          <div
                            className="w-full rounded-t bg-cyan-400/75 hover:bg-cyan-300 transition"
                            style={{ height: `${heightPct}%` }}
                          />
                        </div>
                      );
                    });
                  })()}
                </div>
                <p className="text-xs text-slate-400">{analytics.notes.openInterest}</p>
              </div>
            )}
          </div>
        </div>
      )}

      <div className="rounded-xl border border-slate-800/90 bg-[#061024] overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800/90 bg-[#08152E] px-4 py-3">
          <div className="flex items-center gap-2">
            <Layers className="h-4 w-4 text-cyan-400" />
            <h3 className="font-display text-[15px] font-bold uppercase tracking-wide text-white">
              Perpetual Contracts Ranked by Live Open Interest
            </h3>
          </div>
          <div className="relative">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search contract..."
              className="rounded-lg border border-slate-700 bg-[#040B1A] pl-8 pr-3 py-1.5 text-xs text-white placeholder:text-slate-500 focus:border-cyan-500 focus:outline-none"
            />
          </div>
        </div>

        <div className="max-h-[460px] overflow-auto">
          <table className="w-full text-left font-mono-tabular text-[13px]">
            <thead className="sticky top-0 bg-[#050D1E] text-xs uppercase tracking-wider text-slate-400">
              <tr>
                <th className="px-4 py-2.5">Contract</th>
                <th className="px-3 py-2.5">Exchanges</th>
                <th className="px-3 py-2.5 text-right">Last Price</th>
                <th className="px-3 py-2.5 text-right">24h %</th>
                <th className="px-3 py-2.5 text-right">Open Interest (USD)</th>
                <th className="px-4 py-2.5 text-right">24h Vol (USD)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/50">
              {oiContracts.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-10 text-center text-sm text-slate-400">
                    Waiting for Open Interest telemetry from connected exchanges...
                  </td>
                </tr>
              ) : (
                oiContracts.map((s) => {
                  const isSelected = s.symbol === symbol;
                  return (
                    <tr
                      key={s.symbol}
                      onClick={() => onSelectSymbol(s.symbol)}
                      className={`cursor-pointer transition hover:bg-slate-800/45 ${
                        isSelected ? 'bg-cyan-950/35' : ''
                      }`}
                    >
                      <td className="px-4 py-2.5 font-bold text-white">{s.symbol}</td>
                      <td className="px-3 py-2.5 text-xs uppercase text-slate-400">
                        {s.exchanges.join(' · ')}
                      </td>
                      <td className="px-3 py-2.5 text-right text-slate-100">${fmtPrice(s.lastPrice)}</td>
                      <td
                        className={`px-3 py-2.5 text-right font-semibold ${
                          s.change24h >= 0 ? 'text-emerald-400' : 'text-rose-400'
                        }`}
                      >
                        {s.change24h >= 0 ? '+' : ''}
                        {s.change24h.toFixed(2)}%
                      </td>
                      <td className="px-3 py-2.5 text-right font-bold text-cyan-300">
                        {fmtUsd(s.openInterestUsd)}
                      </td>
                      <td className="px-4 py-2.5 text-right text-slate-300">{fmtUsd(s.volume24hUsd)}</td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

/* ============================================================================
 * 4. Market Screener Section (Live Multi-Exchange USDT Perpetual Catalog)
 * ============================================================================ */
interface MarketScreenerSectionViewProps {
  symbol: string;
  symbols: DataViewSymbolInfo[];
  onSelectSymbol: (sym: string) => void;
}

export function MarketScreenerSectionView({
  symbol,
  symbols,
  onSelectSymbol,
}: MarketScreenerSectionViewProps) {
  const [query, setQuery] = useState('');
  const [venueFilter, setVenueFilter] = useState<'all' | DataViewExchange>('all');
  const [sortKey, setSortKey] = useState<'volume' | 'changeDesc' | 'changeAsc' | 'price'>('volume');

  const rows = useMemo(() => {
    const q = query.trim().toUpperCase();
    let list = symbols;
    if (venueFilter !== 'all') {
      list = list.filter((s) => s.exchanges.includes(venueFilter));
    }
    if (q) {
      list = list.filter((s) => s.symbol.includes(q) || s.baseAsset.includes(q));
    }
    const sorted = [...list].sort((a, b) => {
      if (sortKey === 'volume') return b.volume24hUsd - a.volume24hUsd;
      if (sortKey === 'changeDesc') return b.change24h - a.change24h;
      if (sortKey === 'changeAsc') return a.change24h - b.change24h;
      return b.lastPrice - a.lastPrice;
    });
    return sorted.slice(0, 150);
  }, [symbols, query, venueFilter, sortKey]);

  return (
    <div className="rounded-xl border border-slate-800/90 bg-[#061024] overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800/90 bg-[#08152E] px-4 py-3">
        <div>
          <h3 className="font-display text-[15px] font-bold uppercase tracking-wide text-white flex items-center gap-2">
            <Search className="h-4 w-4 text-cyan-400" />
            USDT Perpetual Futures Market Screener ({rows.length} of {symbols.length})
          </h3>
          <p className="text-xs text-slate-400 mt-0.5">
            Click any Futures contract to switch the live Data View workspace symbol.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search BTC, SOL, ETH..."
            className="rounded-lg border border-slate-700 bg-[#040B1A] px-3 py-1.5 text-xs text-white placeholder:text-slate-500 focus:border-cyan-500 focus:outline-none"
          />
          <select
            value={venueFilter}
            onChange={(e) => setVenueFilter(e.target.value as 'all' | DataViewExchange)}
            className="rounded-lg border border-slate-700 bg-[#040B1A] px-2.5 py-1.5 text-xs text-slate-200 focus:border-cyan-500 focus:outline-none"
          >
            <option value="all">All 5 Venues</option>
            <option value="binance">Binance Futures</option>
            <option value="bybit">Bybit Futures</option>
            <option value="okx">OKX Swap</option>
            <option value="mexc">MEXC Futures</option>
            <option value="bitget">Bitget Futures</option>
          </select>
          <select
            value={sortKey}
            onChange={(e) => setSortKey(e.target.value as typeof sortKey)}
            className="rounded-lg border border-slate-700 bg-[#040B1A] px-2.5 py-1.5 text-xs text-slate-200 focus:border-cyan-500 focus:outline-none"
          >
            <option value="volume">Sort: 24h Volume</option>
            <option value="changeDesc">Sort: Top Gainers</option>
            <option value="changeAsc">Sort: Top Losers</option>
            <option value="price">Sort: Last Price</option>
          </select>
        </div>
      </div>

      <div className="max-h-[540px] overflow-auto">
        <table className="w-full text-left font-mono-tabular text-[13px]">
          <thead className="sticky top-0 bg-[#050D1E] text-xs uppercase tracking-wider text-slate-400">
            <tr>
              <th className="px-4 py-2.5">Symbol</th>
              <th className="px-3 py-2.5">Connected Exchanges</th>
              <th className="px-3 py-2.5 text-right">Last Price</th>
              <th className="px-3 py-2.5 text-right">24h Change</th>
              <th className="px-3 py-2.5 text-right">8h Funding</th>
              <th className="px-3 py-2.5 text-right">Open Interest</th>
              <th className="px-4 py-2.5 text-right">24h Vol (USD)</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800/50">
            {rows.length === 0 ? (
              <tr>
                <td colSpan={7} className="px-4 py-12 text-center text-sm text-slate-400">
                  {symbols.length === 0
                    ? 'Loading live USDT Perpetual catalog from exchanges...'
                    : 'No Futures contracts match your search criteria.'}
                </td>
              </tr>
            ) : (
              rows.map((s) => {
                const isSelected = s.symbol === symbol;
                return (
                  <tr
                    key={s.symbol}
                    onClick={() => onSelectSymbol(s.symbol)}
                    className={`cursor-pointer transition hover:bg-slate-800/45 ${
                      isSelected ? 'bg-cyan-950/35' : ''
                    }`}
                  >
                    <td className="px-4 py-2.5 font-bold text-white">
                      {s.symbol}
                      {isSelected && (
                        <span className="ml-2 text-xs font-semibold text-cyan-300">SELECTED</span>
                      )}
                    </td>
                    <td className="px-3 py-2.5 text-xs uppercase text-slate-400">
                      {s.exchanges.join(' · ')}
                    </td>
                    <td className="px-3 py-2.5 text-right text-slate-100">${fmtPrice(s.lastPrice)}</td>
                    <td
                      className={`px-3 py-2.5 text-right font-semibold ${
                        s.change24h >= 0 ? 'text-emerald-400' : 'text-rose-400'
                      }`}
                    >
                      {s.change24h >= 0 ? '+' : ''}
                      {s.change24h.toFixed(2)}%
                    </td>
                    <td
                      className={`px-3 py-2.5 text-right ${
                        s.fundingRate === null
                          ? 'text-slate-500'
                          : s.fundingRate >= 0
                            ? 'text-emerald-400'
                            : 'text-rose-400'
                      }`}
                    >
                      {s.fundingRate !== null ? `${(s.fundingRate * 100).toFixed(4)}%` : '—'}
                    </td>
                    <td className="px-3 py-2.5 text-right text-cyan-300">{fmtUsd(s.openInterestUsd)}</td>
                    <td className="px-4 py-2.5 text-right text-slate-200">{fmtUsd(s.volume24hUsd)}</td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

/* ============================================================================
 * 5. Exchange Comparison Section (Live WS Telemetry + Real Per-Venue Flow)
 * ============================================================================ */
interface ExchangeComparisonSectionViewProps {
  symbol: string;
  exchangeMode: DataViewExchangeMode;
  data: DataViewBootstrapPayload;
  onChangeExchangeMode: (mode: DataViewExchangeMode) => void;
}

const ALL_VENUES: DataViewExchange[] = ['binance', 'bybit', 'okx', 'mexc', 'bitget'];

export function ExchangeComparisonSectionView({
  symbol,
  exchangeMode,
  data,
  onChangeExchangeMode,
}: ExchangeComparisonSectionViewProps) {
  const perVenueFlow = useMemo(() => {
    const map: Record<
      DataViewExchange,
      {
        tradeCount: number;
        buyUsd: number;
        sellUsd: number;
        whaleTrades: number;
        restingWalls: number;
        maxRestingUsd: number;
        lastTradePrice: number | null;
      }
    > = {
      binance: { tradeCount: 0, buyUsd: 0, sellUsd: 0, whaleTrades: 0, restingWalls: 0, maxRestingUsd: 0, lastTradePrice: null },
      bybit: { tradeCount: 0, buyUsd: 0, sellUsd: 0, whaleTrades: 0, restingWalls: 0, maxRestingUsd: 0, lastTradePrice: null },
      okx: { tradeCount: 0, buyUsd: 0, sellUsd: 0, whaleTrades: 0, restingWalls: 0, maxRestingUsd: 0, lastTradePrice: null },
      mexc: { tradeCount: 0, buyUsd: 0, sellUsd: 0, whaleTrades: 0, restingWalls: 0, maxRestingUsd: 0, lastTradePrice: null },
      bitget: { tradeCount: 0, buyUsd: 0, sellUsd: 0, whaleTrades: 0, restingWalls: 0, maxRestingUsd: 0, lastTradePrice: null },
    };

    for (const t of data.recentTrades) {
      const m = map[t.exchange];
      if (!m) continue;
      m.tradeCount += 1;
      if (t.side === 'buy') m.buyUsd += t.usdValue;
      else m.sellUsd += t.usdValue;
      if (t.isWhale) m.whaleTrades += 1;
      if (m.lastTradePrice === null) m.lastTradePrice = t.price;
    }

    for (const w of data.restingWhales) {
      const m = map[w.exchange];
      if (!m) continue;
      m.restingWalls += 1;
      if (w.usdValue > m.maxRestingUsd) m.maxRestingUsd = w.usdValue;
    }

    return map;
  }, [data.recentTrades, data.restingWhales]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-cyan-500/25 bg-[#051022] px-4 py-3 text-xs sm:text-sm text-slate-300">
        <div className="flex items-center gap-2">
          <GitCompare className="h-4 w-4 text-cyan-400 shrink-0" />
          <span>
            Active Mode:{' '}
            <strong className="text-white uppercase">
              {exchangeMode === 'combined'
                ? 'Global Combined Mode (Binance + Bybit + OKX + MEXC + Bitget)'
                : `Single-Venue Feed (${exchangeMode.toUpperCase()} Perpetual)`}
            </strong>
          </span>
        </div>
        {exchangeMode !== 'combined' && (
          <button
            type="button"
            onClick={() => onChangeExchangeMode('combined')}
            className="rounded-lg border border-cyan-500/45 bg-cyan-500/15 px-3 py-1.5 text-xs font-semibold text-cyan-200 hover:bg-cyan-500/25 cursor-pointer"
          >
            Switch to Combined Mode to Compare All 5
          </button>
        )}
      </div>

      {/* Live WebSocket Venue Health Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
        {ALL_VENUES.map((venue) => {
          const h = data.health.find((item) => item.exchange === venue);
          const flow = perVenueFlow[venue];
          const netUsd = flow.buyUsd - flow.sellUsd;
          const isIncluded = exchangeMode === 'combined' || exchangeMode === venue;
          return (
            <div
              key={venue}
              className={`rounded-xl border p-4 space-y-3 ${
                isIncluded
                  ? 'border-slate-700 bg-[#061024]'
                  : 'border-slate-800/60 bg-[#040A17] opacity-70'
              }`}
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Radio
                    className={`h-4 w-4 ${
                      h?.state === 'connected'
                        ? 'text-emerald-400'
                        : h?.state === 'reconnecting' || h?.state === 'connecting'
                          ? 'text-amber-400'
                          : 'text-slate-500'
                    }`}
                  />
                  <span className="font-display text-base font-bold uppercase text-white">
                    {venue} USDT-M
                  </span>
                </div>
                <span className="font-mono-tabular text-xs uppercase text-slate-300">
                  {h ? h.state : isIncluded ? 'initializing' : 'excluded'}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2 text-xs font-mono-tabular">
                <div className="rounded-lg border border-slate-800 bg-[#040B1A] p-2.5">
                  <div className="text-slate-400">WS Rate</div>
                  <div className="text-sm font-bold text-white mt-0.5">
                    {h ? `${h.msgsPerSec} msg/s` : '—'}
                  </div>
                </div>
                <div className="rounded-lg border border-slate-800 bg-[#040B1A] p-2.5">
                  <div className="text-slate-400">Msg Age</div>
                  <div className="text-sm font-bold text-cyan-300 mt-0.5">
                    {h?.lastMessageAgeMs !== null && h?.lastMessageAgeMs !== undefined
                      ? `${h.lastMessageAgeMs} ms`
                      : '—'}
                  </div>
                </div>
                <div className="rounded-lg border border-slate-800 bg-[#040B1A] p-2.5">
                  <div className="text-slate-400">Reconnects</div>
                  <div className="text-sm font-bold text-slate-200 mt-0.5">
                    {h ? h.reconnectCount : 0}
                  </div>
                </div>
                <div className="rounded-lg border border-slate-800 bg-[#040B1A] p-2.5">
                  <div className="text-slate-400">Seq Gaps</div>
                  <div className="text-sm font-bold text-amber-300 mt-0.5">
                    {h ? h.sequenceGaps : 0}
                  </div>
                </div>
              </div>

              <div className="space-y-1.5 border-t border-slate-800/80 pt-3 font-mono-tabular text-xs">
                <div className="flex justify-between">
                  <span className="text-slate-400">Latest Trade ({symbol})</span>
                  <span className="text-white font-semibold">${fmtPrice(flow.lastTradePrice)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Tape Window Prints</span>
                  <span className="text-slate-200">{flow.tradeCount} prints</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Net Aggressive Flow</span>
                  <span className={netUsd >= 0 ? 'text-emerald-400 font-semibold' : 'text-rose-400 font-semibold'}>
                    {netUsd >= 0 ? '+' : ''}
                    {fmtUsd(netUsd)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Resting Whale Walls</span>
                  <span className="text-cyan-300">
                    {flow.restingWalls} {flow.maxRestingUsd > 0 ? `(max ${fmtUsd(flow.maxRestingUsd)})` : ''}
                  </span>
                </div>
              </div>

              {h?.note && <p className="text-xs text-amber-300/90">{h.note}</p>}
            </div>
          );
        })}
      </div>
    </div>
  );
}

/* ============================================================================
 * 6. Historical Data Section (Auditable Exchange OHLCV + CSV Export)
 * ============================================================================ */
interface HistoricalDataSectionViewProps {
  data: DataViewBootstrapPayload;
  authToken?: string | null;
}

export function HistoricalDataSectionView({ data, authToken }: HistoricalDataSectionViewProps) {
  const [viewMode, setViewMode] = useState<'session' | 'archive'>('session');
  const [archiveType, setArchiveType] = useState<'candles' | 'whales' | 'liquidations' | 'oi' | 'funding' | 'heatmaps'>('candles');
  const [archiveRows, setArchiveRows] = useState<Record<string, unknown>[]>([]);
  const [archiveLoading, setArchiveLoading] = useState(false);
  const rows = useMemo(() => [...data.candles].reverse(), [data.candles]);

  const loadArchive = async (nextType = archiveType) => {
    setArchiveLoading(true);
    try {
      const resp = await fetch(
        dataPlatformApiUrl(
          `/api/data-platform/archive?type=${encodeURIComponent(nextType)}&symbol=${encodeURIComponent(data.symbol)}&limit=100`,
        ),
        { headers: authToken ? { Authorization: `Bearer ${authToken}` } : undefined },
      );
      if (resp.ok) {
        const json = (await resp.json()) as { rows?: Record<string, unknown>[] };
        setArchiveRows(Array.isArray(json.rows) ? json.rows : []);
      }
    } catch {
      // non-fatal
    } finally {
      setArchiveLoading(false);
    }
  };

  const handleExportCsv = () => {
    const header = [
      'timestamp_iso',
      'unix_sec',
      'open',
      'high',
      'low',
      'close',
      'volume_base',
      'quote_volume_usd',
      'buy_volume',
      'sell_volume',
      'delta',
      'cvd',
      'source',
    ].join(',');
    const lines = data.candles.map((c) =>
      [
        new Date(c.time * 1000).toISOString(),
        c.time,
        c.open,
        c.high,
        c.low,
        c.close,
        c.volume,
        c.quoteVolume,
        c.buyVolume ?? '',
        c.sellVolume ?? '',
        c.delta ?? '',
        c.cvd ?? '',
        c.isLiveOrderFlow ? 'live_ws_orderflow' : 'exchange_klines',
      ].join(','),
    );
    const blob = new Blob([[header, ...lines].join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${data.symbol}_${data.exchangeMode}_${data.timeframe}_ohlcv.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-slate-800/90 bg-[#061024] p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <History className="h-4 w-4 text-cyan-400" />
            <h3 className="font-display text-[15px] font-bold uppercase tracking-wide text-white">
              {data.symbol} · {data.timeframe} Verified Historical OHLCV & SQLite Archive
            </h3>
          </div>
          <p className="text-xs text-slate-400">
            {data.notes.historicalOrderFlow} Tiered historical candles, whale fills, liquidations, OI, and heatmap frames persist automatically in the Data Platform warehouse.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex rounded-lg border border-slate-800 bg-[#040B1A] p-0.5 text-xs">
            <button
              type="button"
              onClick={() => setViewMode('session')}
              className={`rounded-md px-3 py-1.5 font-semibold cursor-pointer ${
                viewMode === 'session' ? 'bg-blue-600 text-white' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Active OHLCV ({rows.length})
            </button>
            <button
              type="button"
              onClick={() => {
                setViewMode('archive');
                void loadArchive(archiveType);
              }}
              className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 font-semibold cursor-pointer ${
                viewMode === 'archive' ? 'bg-blue-600 text-white' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Database className="h-3.5 w-3.5" />
              SQLite Archive
            </button>
          </div>

          <button
            type="button"
            onClick={handleExportCsv}
            disabled={rows.length === 0}
            className="inline-flex items-center gap-2 rounded-lg border border-cyan-500/45 bg-cyan-500/15 px-3.5 py-2 text-xs font-semibold text-cyan-200 hover:bg-cyan-500/25 transition cursor-pointer disabled:opacity-50"
          >
            <Download className="h-3.5 w-3.5" />
            <span>Export CSV</span>
          </button>
        </div>
      </div>

      {viewMode === 'archive' && (
        <div className="rounded-xl border border-slate-800/90 bg-[#061024] p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5">
              {(['candles', 'whales', 'liquidations', 'oi', 'funding', 'heatmaps'] as const).map((tp) => (
                <button
                  key={tp}
                  type="button"
                  onClick={() => {
                    setArchiveType(tp);
                    void loadArchive(tp);
                  }}
                  className={`rounded-lg border px-3 py-1.5 text-xs font-semibold uppercase cursor-pointer ${
                    archiveType === tp
                      ? 'border-cyan-400 bg-cyan-950/50 text-cyan-200'
                      : 'border-slate-800 bg-[#040B1A] text-slate-400 hover:text-white'
                  }`}
                >
                  {tp}
                </button>
              ))}
            </div>
            <span className="font-mono-tabular text-xs text-slate-400">
              {archiveLoading ? 'Querying SQLite WAL...' : `${archiveRows.length} archived records`}
            </span>
          </div>
          <div className="max-h-[420px] overflow-auto rounded-lg border border-slate-800 bg-[#040B1A]">
            {archiveRows.length === 0 ? (
              <div className="py-10 text-center text-xs text-slate-400">
                No archived {archiveType} rows stored yet for {data.symbol}. Leave streams active to accumulate history.
              </div>
            ) : (
              <table className="w-full text-left font-mono-tabular text-xs">
                <thead className="sticky top-0 bg-[#050D1E] text-slate-400 uppercase">
                  <tr>
                    {Object.keys(archiveRows[0]).map((col) => (
                      <th key={col} className="px-3 py-2">{col}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60">
                  {archiveRows.slice(0, 100).map((row, i) => (
                    <tr key={i} className="hover:bg-slate-800/40">
                      {Object.values(row).map((val, j) => (
                        <td key={j} className="px-3 py-2 text-slate-200 whitespace-nowrap">
                          {val === null || val === undefined ? '—' : String(val)}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      )}

      {viewMode === 'session' && (

      <div className="rounded-xl border border-slate-800/90 bg-[#061024] overflow-hidden">
        <div className="max-h-[540px] overflow-auto">
          <table className="w-full text-left font-mono-tabular text-[13px]">
            <thead className="sticky top-0 bg-[#050D1E] text-xs uppercase tracking-wider text-slate-400">
              <tr>
                <th className="px-3.5 py-2.5">Time</th>
                <th className="px-2.5 py-2.5 text-right">Open</th>
                <th className="px-2.5 py-2.5 text-right">High</th>
                <th className="px-2.5 py-2.5 text-right">Low</th>
                <th className="px-2.5 py-2.5 text-right">Close</th>
                <th className="px-2.5 py-2.5 text-right">Volume</th>
                <th className="px-2.5 py-2.5 text-right">Buy Vol</th>
                <th className="px-2.5 py-2.5 text-right">Sell Vol</th>
                <th className="px-2.5 py-2.5 text-right">Delta</th>
                <th className="px-3.5 py-2.5 text-right">Provenance</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/50">
              {rows.map((c) => {
                const isUp = c.close >= c.open;
                return (
                  <tr key={c.time} className="hover:bg-slate-800/40">
                    <td className="px-3.5 py-2 text-slate-300 whitespace-nowrap">
                      {new Date(c.time * 1000).toLocaleString([], {
                        month: 'short',
                        day: '2-digit',
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </td>
                    <td className="px-2.5 py-2 text-right text-slate-200">${fmtPrice(c.open)}</td>
                    <td className="px-2.5 py-2 text-right text-emerald-400">${fmtPrice(c.high)}</td>
                    <td className="px-2.5 py-2 text-right text-rose-400">${fmtPrice(c.low)}</td>
                    <td className={`px-2.5 py-2 text-right font-semibold ${isUp ? 'text-emerald-400' : 'text-rose-400'}`}>
                      ${fmtPrice(c.close)}
                    </td>
                    <td className="px-2.5 py-2 text-right text-slate-200">{c.volume.toFixed(2)}</td>
                    <td className="px-2.5 py-2 text-right text-emerald-300">
                      {c.buyVolume !== null ? c.buyVolume.toFixed(2) : '—'}
                    </td>
                    <td className="px-2.5 py-2 text-right text-rose-300">
                      {c.sellVolume !== null ? c.sellVolume.toFixed(2) : '—'}
                    </td>
                    <td
                      className={`px-2.5 py-2 text-right font-semibold ${
                        c.delta === null
                          ? 'text-slate-500'
                          : c.delta >= 0
                            ? 'text-emerald-400'
                            : 'text-rose-400'
                      }`}
                    >
                      {c.delta !== null ? `${c.delta >= 0 ? '+' : ''}${c.delta.toFixed(2)}` : '—'}
                    </td>
                    <td className="px-3.5 py-2 text-right text-xs">
                      {c.isLiveOrderFlow ? (
                        <span className="text-emerald-400 font-semibold">Live Stream</span>
                      ) : c.buyVolume !== null ? (
                        <span className="text-cyan-300">Taker Split</span>
                      ) : (
                        <span className="text-slate-400">OHLCV Only</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
      )}
    </div>
  );
}

export { Activity as CvdSectionIcon, ArrowUpDown as SectionSortIcon };
