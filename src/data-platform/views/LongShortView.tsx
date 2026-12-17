import { Scale, Users } from 'lucide-react';
import type { DerivativesAnalyticsPayload, LongShortRatioPoint } from '../../types/dataView';

interface LongShortViewProps {
  mode: 'positions' | 'accounts';
  symbol: string;
  analytics: DerivativesAnalyticsPayload | null;
  loading: boolean;
}

function RatioBlock({
  title,
  subtitle,
  points,
}: {
  title: string;
  subtitle: string;
  points: LongShortRatioPoint[];
}) {
  const latest = points[points.length - 1] || null;
  const longPct = latest ? latest.longRatio * 100 : 50;
  const shortPct = latest ? latest.shortRatio * 100 : 50;

  return (
    <div className="rounded-xl border border-slate-800/90 bg-[#061024] p-4 space-y-3">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h3 className="font-display text-sm sm:text-base font-bold uppercase tracking-wide text-white">
            {title}
          </h3>
          <p className="text-xs text-slate-400">{subtitle}</p>
        </div>
        <div className="text-right font-mono-tabular">
          <div className="text-lg font-bold text-cyan-300">
            {latest ? latest.longShortRatio.toFixed(3) : 'Unavailable'}
          </div>
          <div className="text-[11px] text-emerald-400">
            {latest ? `${latest.exchange.toUpperCase()} Real Exchange Data` : 'No Ratio Returned'}
          </div>
        </div>
      </div>

      {latest && (
        <div className="space-y-1.5">
          <div className="flex justify-between font-mono-tabular text-xs font-semibold">
            <span className="text-emerald-400">Long: {longPct.toFixed(2)}%</span>
            <span className="text-rose-400">Short: {shortPct.toFixed(2)}%</span>
          </div>
          <div className="flex h-3 w-full overflow-hidden rounded-full bg-slate-900">
            <div className="h-full bg-emerald-500/85" style={{ width: `${longPct}%` }} />
            <div className="h-full bg-rose-500/85" style={{ width: `${shortPct}%` }} />
          </div>
        </div>
      )}

      {points.length > 0 ? (
        <div className="flex h-28 items-end gap-1 rounded-lg border border-slate-800/80 bg-[#040B1A] px-2.5 py-2.5 overflow-x-auto">
          {points.slice(-40).map((p, idx) => {
            const pctLong = Math.max(10, Math.min(90, Math.round(p.longRatio * 100)));
            return (
              <div
                key={`${p.exchange}-${p.timestamp}-${idx}`}
                title={`${p.exchange.toUpperCase()} · ${new Date(p.timestamp).toLocaleString()} · L/S ${p.longShortRatio.toFixed(3)} (${pctLong}% Long)`}
                className="flex flex-1 min-w-[6px] flex-col justify-end h-full rounded-sm overflow-hidden bg-rose-500/55"
              >
                <div className="w-full bg-emerald-400/85" style={{ height: `${pctLong}%` }} />
              </div>
            );
          })}
        </div>
      ) : (
        <div className="py-8 text-center text-xs text-slate-400 border border-slate-800/70 rounded-lg bg-[#040B1A]">
          No exchange ratio points returned for this pair and timeframe.
        </div>
      )}
    </div>
  );
}

export function LongShortView({ mode, symbol, analytics, loading }: LongShortViewProps) {
  const Icon = mode === 'positions' ? Scale : Users;

  const topPositions = analytics?.longShortPositions || [];
  const takerRatio = analytics?.takerBuySellRatio || [];
  const globalAccounts = (analytics?.longShortAccounts || []).filter(
    (p) => p.metricType === 'global_accounts',
  );
  const topAccounts = (analytics?.longShortAccounts || []).filter(
    (p) => p.metricType === 'top_accounts',
  );
  const bybitAccounts = globalAccounts.filter((p) => p.exchange === 'bybit');
  const binanceGlobalAccounts = globalAccounts.filter((p) => p.exchange === 'binance');
  const okxGlobalAccounts = globalAccounts.filter((p) => p.exchange === 'okx');

  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-slate-800/90 bg-[#061024] p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <Icon className="h-5 w-5 text-cyan-400" />
          <div>
            <h2 className="font-display text-base font-bold text-white">
              {symbol} ·{' '}
              {mode === 'positions'
                ? 'Top Trader Position & Taker Long/Short Ratios'
                : 'Global & Top Trader Account Long/Short Ratios'}
            </h2>
            <p className="text-xs text-slate-400">
              {analytics?.notes.longShort ||
                'Sourced live from Binance Futures Analytics, Bybit v5 Account Ratio, and OKX Rubik Stat endpoints.'}
            </p>
          </div>
        </div>
        {loading && (
          <span className="font-mono-tabular text-xs text-cyan-300">Updating exchange ratios...</span>
        )}
      </div>

      {mode === 'positions' ? (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <RatioBlock
            title="Top Traders Long/Short Position Ratio"
            subtitle="Open notional position bias held by top Binance USD-M Futures accounts"
            points={topPositions}
          />
          <RatioBlock
            title="Aggressive Taker Buy / Sell Volume Ratio"
            subtitle="Ratio of aggressive taker buy volume vs taker sell volume per period"
            points={takerRatio}
          />
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <RatioBlock
            title="Binance Global Long/Short Accounts"
            subtitle="Net long vs net short distinct trader accounts on Binance Futures"
            points={binanceGlobalAccounts}
          />
          <RatioBlock
            title="Binance Top Trader Accounts"
            subtitle="Account-count ratio among highest margin balance Futures traders"
            points={topAccounts}
          />
          <RatioBlock
            title="Bybit Linear Long/Short Accounts"
            subtitle="Net buy-side vs sell-side holding accounts on Bybit v5 Linear Perpetuals"
            points={bybitAccounts}
          />
          <RatioBlock
            title="OKX Rubik Long/Short Account Ratio"
            subtitle="Spot-margin & SWAP contract account long/short bias reported by OKX"
            points={okxGlobalAccounts}
          />
        </div>
      )}
    </div>
  );
}
