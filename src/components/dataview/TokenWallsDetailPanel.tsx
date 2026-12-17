import { AlertTriangle, Building2, RefreshCw, Scale, X } from 'lucide-react';
import type {
  ExchangeWallBreakdownItem,
  MarketWallAggregate,
  TokenMultiExchangeWallsResponse,
} from '../../types/market';
import { formatCompactWallUsd } from './speedometerMath';

function fmtPrice(p: number | null | undefined): string {
  if (p === null || p === undefined || !Number.isFinite(p) || p <= 0) return '—';
  if (p >= 1000) return `$${p.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  if (p >= 1) return `$${p.toFixed(4)}`;
  return `$${p.toFixed(6)}`;
}

function MarketWallSummaryCard({
  title,
  leftSideLabel,
  rightSideLabel,
  aggregate,
}: {
  title: string;
  leftSideLabel: string;
  rightSideLabel: string;
  aggregate: MarketWallAggregate;
}) {
  const hasData = aggregate.totalUsd > 0;
  const clampedLeft = Math.max(4, Math.min(96, aggregate.longBuyPct));

  return (
    <div className="rounded-xl border border-[#232A38] bg-[#0E121B] p-3.5 space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="text-xs font-extrabold uppercase tracking-wider text-white">
            {title}
          </span>
          <span className="text-[11px] font-mono-tabular text-slate-400">
            · {aggregate.exchangeCount} {aggregate.exchangeCount === 1 ? 'Exchange' : 'Exchanges'}
          </span>
        </div>
        <div className="text-[11px] font-mono-tabular font-bold text-slate-300">
          Total Wall: <span className="text-white">{formatCompactWallUsd(aggregate.totalUsd)}</span>
        </div>
      </div>

      {/* Long/Buy vs Short/Sell Big USD Numbers */}
      <div className="grid grid-cols-2 gap-3 font-mono-tabular">
        <div>
          <div className="text-[10.5px] font-bold uppercase tracking-wide text-emerald-400">
            {leftSideLabel}
          </div>
          <div className="mt-0.5 text-lg font-extrabold text-[#16C784]">
            {formatCompactWallUsd(aggregate.longBuyUsd)}
          </div>
          <div className="text-[11px] font-semibold text-emerald-300/90">
            {hasData ? `${aggregate.longBuyPct.toFixed(1)}%` : '—'}
          </div>
        </div>

        <div className="text-right">
          <div className="text-[10.5px] font-bold uppercase tracking-wide text-rose-400">
            {rightSideLabel}
          </div>
          <div className="mt-0.5 text-lg font-extrabold text-[#EA3943]">
            {formatCompactWallUsd(aggregate.shortSellUsd)}
          </div>
          <div className="text-[11px] font-semibold text-rose-300/90">
            {hasData ? `${aggregate.shortSellPct.toFixed(1)}%` : '—'}
          </div>
        </div>
      </div>

      {/* Pressure Split Bar */}
      <div className="h-2.5 w-full overflow-hidden rounded-full bg-[#EA3943]/75">
        <div
          className="h-full bg-[#16C784] transition-all duration-300"
          style={{ width: `${hasData ? clampedLeft : 50}%` }}
        />
      </div>

      {/* Footer Ratio / Dominance Line */}
      <div className="flex items-center justify-between text-[11px] text-slate-400 font-mono-tabular">
        <span>
          Side:{' '}
          <strong
            className={
              aggregate.dominantSide === 'buy'
                ? 'text-[#16C784]'
                : aggregate.dominantSide === 'sell'
                  ? 'text-[#EA3943]'
                  : 'text-slate-300'
            }
          >
            {aggregate.dominantSide === 'buy'
              ? `${leftSideLabel} Dominant`
              : aggregate.dominantSide === 'sell'
                ? `${rightSideLabel} Dominant`
                : 'Balanced'}
          </strong>
        </span>
        {aggregate.avgLongShortRatio !== null && (
          <span>
            L/S Ratio:{' '}
            <strong className="text-cyan-300">{aggregate.avgLongShortRatio.toFixed(2)}</strong>
          </span>
        )}
      </div>
    </div>
  );
}

function ExchangeWallList({
  title,
  leftShortLabel,
  rightShortLabel,
  items,
  emptyLabel,
}: {
  title: string;
  leftShortLabel: string;
  rightShortLabel: string;
  items: ExchangeWallBreakdownItem[];
  emptyLabel: string;
}) {
  return (
    <div className="rounded-xl border border-[#1E2532] bg-[#0B0F17] overflow-hidden">
      <div className="flex items-center justify-between border-b border-[#1E2532] bg-[#121722] px-3 py-2">
        <div className="flex items-center gap-1.5 text-xs font-bold text-slate-200">
          <Building2 className="h-3.5 w-3.5 text-cyan-300" />
          <span>{title}</span>
        </div>
        <span className="text-[11px] font-mono-tabular font-bold text-slate-400">
          {items.length} Live
        </span>
      </div>

      <div className="max-h-60 overflow-y-auto divide-y divide-[#1A202D]">
        {items.length === 0 ? (
          <div className="px-3 py-5 text-center text-xs text-slate-400">{emptyLabel}</div>
        ) : (
          items.map((item) => (
            <div
              key={`${item.marketType}:${item.exchangeId}`}
              className="px-3 py-2 text-xs hover:bg-[#141A26] transition-colors space-y-1.5"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <div className="font-bold text-white truncate">{item.exchange}</div>
                  <div className="text-[10.5px] font-mono-tabular text-slate-400">
                    {item.pair} · {fmtPrice(item.midPrice)}
                    {item.longShortRatio !== null ? ` · L/S ${item.longShortRatio.toFixed(2)}` : ''}
                  </div>
                </div>
                <div className="text-right font-mono-tabular shrink-0">
                  <div className="text-[11px] font-bold text-[#16C784]">
                    {leftShortLabel} {formatCompactWallUsd(item.bidWallUsd)} ({item.bidPct.toFixed(0)}%)
                  </div>
                  <div className="text-[11px] font-bold text-[#EA3943]">
                    {rightShortLabel} {formatCompactWallUsd(item.askWallUsd)} ({item.askPct.toFixed(0)}%)
                  </div>
                </div>
              </div>
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#EA3943]/65">
                <div
                  className="h-full bg-[#16C784]"
                  style={{ width: `${Math.max(4, Math.min(96, item.bidPct))}%` }}
                />
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}

export function TokenWallsDetailPanel({
  data,
  loading,
  error,
  activeSymbol,
  onRefresh,
  onClose,
}: {
  data: TokenMultiExchangeWallsResponse | null;
  loading: boolean;
  error: string | null;
  activeSymbol: string;
  onRefresh: () => void;
  onClose: () => void;
}) {
  const sym = data?.symbol || activeSymbol.replace(/USDT$/i, '');

  return (
    <div className="border-t border-[#1E232D] bg-[#080A0F] p-3.5 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <Scale className="h-4 w-4 text-cyan-300" />
          <span className="text-sm font-bold text-white">
            {sym} Total Multi-Exchange Futures &amp; Spot Wall
          </span>
          {data?.change1hPct !== null && data?.change1hPct !== undefined && (
            <span
              className={`text-xs font-mono-tabular font-bold ${
                data.change1hPct >= 0 ? 'text-[#16C784]' : 'text-[#EA3943]'
              }`}
            >
              · 1H {data.change1hPct > 0 ? '+' : ''}
              {data.change1hPct.toFixed(2)}%
            </span>
          )}
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={onRefresh}
            disabled={loading}
            aria-label="Refresh Token Walls"
            className="inline-flex items-center gap-1 rounded-lg border border-[#232834] bg-[#161A22] px-2.5 py-1 text-xs font-semibold text-slate-200 hover:border-cyan-400/60 hover:text-white cursor-pointer disabled:opacity-50"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin text-cyan-300' : ''}`} />
            <span>Refresh</span>
          </button>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Wall Details"
            className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-[#232834] bg-[#161A22] text-slate-300 hover:text-white cursor-pointer"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {error && (
        <div className="flex items-center gap-2 rounded-lg border border-amber-500/35 bg-amber-950/25 px-3 py-2 text-xs text-amber-200">
          <AlertTriangle className="h-4 w-4 shrink-0 text-amber-400" />
          <span>{error}</span>
        </div>
      )}

      {loading && !data ? (
        <div className="py-7 text-center text-xs text-slate-400">
          Aggregating live Futures (Long vs Short) &amp; Spot (Buy vs Sell) order book walls across all exchanges for {sym}...
        </div>
      ) : data ? (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <MarketWallSummaryCard
              title="Future Bid Ask (Limit Wall)"
              leftSideLabel="Long Bid Wall"
              rightSideLabel="Short Ask Wall"
              aggregate={data.futures}
            />
            <MarketWallSummaryCard
              title="Spot Bid Ask (Limit Wall)"
              leftSideLabel="Spot Buy Wall"
              rightSideLabel="Spot Sell Wall"
              aggregate={data.spot}
            />
            <MarketWallSummaryCard
              title="Future Vol (Live Trade Flow)"
              leftSideLabel="Future Buy Vol"
              rightSideLabel="Future Sell Vol"
              aggregate={data.futuresVol}
            />
            <MarketWallSummaryCard
              title="Spot Vol (Live Trade Flow)"
              leftSideLabel="Spot Buy Vol"
              rightSideLabel="Spot Sell Vol"
              aggregate={data.spotVol}
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <ExchangeWallList
              title="Futures Exchanges Bid / Ask Limit Wall"
              leftShortLabel="Long"
              rightShortLabel="Short"
              items={data.futures.exchanges}
              emptyLabel={`No live Futures order book wall returned for ${sym}.`}
            />
            <ExchangeWallList
              title="Spot Exchanges Bid / Ask Limit Wall"
              leftShortLabel="Buy"
              rightShortLabel="Sell"
              items={data.spot.exchanges}
              emptyLabel={`No live Spot order book wall returned for ${sym}.`}
            />
          </div>
        </>
      ) : null}
    </div>
  );
}
