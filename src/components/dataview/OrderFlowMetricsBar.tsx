import { useEffect, useId, useRef, useState } from 'react';
import { Activity, AlertTriangle, RefreshCw, Radio } from 'lucide-react';
import type {
  DataViewAbsorptionEvent,
  DataViewOrderFlowSummary,
  DataViewVenueHealth,
} from '../../types/dataView';
import type { DataViewStreamStatus } from '../../hooks/useDataViewStream';

interface OrderFlowMetricsBarProps {
  symbol: string;
  lastPrice: number | null;
  markPrice: number | null;
  fundingRate: number | null;
  openInterestUsd: number | null;
  orderFlow: DataViewOrderFlowSummary;
  health: DataViewVenueHealth[];
  absorptions: DataViewAbsorptionEvent[];
  streamStatus: DataViewStreamStatus;
  lastUpdateAt: number | null;
  reconnectAttempt: number;
  showOrderFlow?: boolean;
  showCvd?: boolean;
  showMarketActivity?: boolean;
}

function fmtCompactUsd(val: number): string {
  const abs = Math.abs(val);
  const sign = val < 0 ? '-' : '';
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

function fmtCompactInt(val: number): string {
  const abs = Math.abs(val);
  const sign = val >= 0 ? '+' : '-';
  if (abs >= 1_000_000_000) return `${sign}${(abs / 1_000_000_000).toFixed(2)}B`;
  if (abs >= 1_000_000) return `${sign}${Math.round(abs).toLocaleString()}`;
  return `${sign}${abs.toFixed(abs >= 100 ? 0 : 2)}`;
}

interface MiniSparklineProps {
  values: number[];
  stroke: string;
  fillTop: string;
  height?: number;
}

function MiniSparkline({ values, stroke, fillTop, height = 24 }: MiniSparklineProps) {
  const uid = useId().replace(/:/g, '');
  const w = 160;
  const h = height;
  const pad = 2.5;

  const pts = values.length >= 2 ? values : [values[0] ?? 0, values[0] ?? 0];
  let min = Infinity;
  let max = -Infinity;
  for (const v of pts) {
    if (v < min) min = v;
    if (v > max) max = v;
  }
  const span = max - min;

  const coords = pts.map((v, i) => {
    const x = pts.length === 1 ? w : (i / (pts.length - 1)) * w;
    const norm = span > 1e-12 ? (v - min) / span : 0.5;
    const y = h - pad - norm * (h - pad * 2);
    return { x, y };
  });

  const linePath = coords
    .map((pt, i) => `${i === 0 ? 'M' : 'L'} ${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`)
    .join(' ');
  const areaPath = `${linePath} L ${w} ${h} L 0 ${h} Z`;

  return (
    <svg
      viewBox={`0 0 ${w} ${h}`}
      preserveAspectRatio="none"
      className="w-full overflow-visible"
      style={{ height: `${h}px` }}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={`spark-${uid}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={fillTop} stopOpacity="0.34" />
          <stop offset="100%" stopColor={fillTop} stopOpacity="0.0" />
        </linearGradient>
      </defs>
      <path d={areaPath} fill={`url(#spark-${uid})`} />
      <path
        d={linePath}
        fill="none"
        stroke={stroke}
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

interface SparkHistory {
  symbol: string;
  price: number[];
  buyUsd: number[];
  sellUsd: number[];
  delta: number[];
  cvd: number[];
  velocity: number[];
}

export function OrderFlowMetricsBar({
  symbol,
  lastPrice,
  markPrice,
  fundingRate,
  openInterestUsd,
  orderFlow,
  health,
  absorptions,
  streamStatus,
  lastUpdateAt,
  reconnectAttempt,
  showOrderFlow = true,
  showCvd = true,
  showMarketActivity = true,
}: OrderFlowMetricsBarProps) {
  const historyRef = useRef<SparkHistory>({
    symbol,
    price: [],
    buyUsd: [],
    sellUsd: [],
    delta: [],
    cvd: [],
    velocity: [],
  });
  const [, setTick] = useState(0);

  useEffect(() => {
    const h = historyRef.current;
    if (h.symbol !== symbol) {
      historyRef.current = {
        symbol,
        price: lastPrice && lastPrice > 0 ? [lastPrice] : [],
        buyUsd: [orderFlow.aggressiveBuyUsd],
        sellUsd: [orderFlow.aggressiveSellUsd],
        delta: [orderFlow.netDeltaUsd],
        cvd: [orderFlow.cvdBase],
        velocity: [orderFlow.tradesPerSec],
      };
      setTick((t) => t + 1);
      return;
    }

    const pushSample = (arr: number[], val: number | null) => {
      if (val === null || !Number.isFinite(val)) return;
      arr.push(val);
      if (arr.length > 28) arr.shift();
    };

    pushSample(h.price, lastPrice && lastPrice > 0 ? lastPrice : null);
    pushSample(h.buyUsd, orderFlow.aggressiveBuyUsd);
    pushSample(h.sellUsd, orderFlow.aggressiveSellUsd);
    pushSample(h.delta, orderFlow.netDeltaUsd);
    pushSample(h.cvd, orderFlow.cvdBase);
    pushSample(h.velocity, orderFlow.tradesPerSec);
    setTick((t) => t + 1);
  }, [
    symbol,
    lastPrice,
    orderFlow.aggressiveBuyUsd,
    orderFlow.aggressiveSellUsd,
    orderFlow.netDeltaUsd,
    orderFlow.cvdBase,
    orderFlow.tradesPerSec,
    lastUpdateAt,
  ]);

  const totalUsd = orderFlow.aggressiveBuyUsd + orderFlow.aggressiveSellUsd;
  const buyPct = totalUsd > 0 ? orderFlow.buyPressurePct : 50;
  const sellPct = totalUsd > 0 ? orderFlow.sellPressurePct : 50;
  const isDeltaPositive = orderFlow.netDeltaUsd >= 0;
  const isCvdPositive = orderFlow.cvdBase >= 0;

  const anyStaleOrOffline = health.some(
    (h) => h.state === 'stale' || h.state === 'offline' || h.state === 'reconnecting',
  );
  const ageSec = lastUpdateAt ? Math.max(0, Math.round((Date.now() - lastUpdateAt) / 1000)) : null;

  const spark = historyRef.current;

  return (
    <div className="space-y-4">
      {/* Top Venue Telemetry & Stream Status Strip */}
      <div className="dv-glass-card flex flex-wrap items-center justify-between gap-3 px-4 py-2.5 text-[13px]">
        <div className="flex flex-wrap items-center gap-3 sm:gap-4">
          <div className="flex items-center gap-2 font-mono-tabular">
            <Radio
              className={`h-3.5 w-3.5 ${
                streamStatus === 'live'
                  ? 'text-[#00E676] animate-pulse'
                  : streamStatus === 'reconnecting'
                    ? 'text-amber-400'
                    : 'text-[#FF3B5C]'
              }`}
            />
            <span className="font-display text-xs font-extrabold uppercase tracking-wider text-white">
              {streamStatus === 'live'
                ? 'Live Perpetual Stream'
                : streamStatus === 'reconnecting'
                  ? `Reconnecting (#${reconnectAttempt})`
                  : streamStatus === 'connecting'
                    ? 'Connecting Feed...'
                    : 'Stream Interrupted'}
            </span>
          </div>

          <span className="hidden sm:inline text-slate-700">|</span>

          <div className="flex flex-wrap items-center gap-2">
            {health.map((h) => {
              const dotCls =
                h.state === 'connected'
                  ? 'bg-[#00E676] shadow-[0_0_8px_#00E676]'
                  : h.state === 'connecting' || h.state === 'reconnecting'
                    ? 'bg-amber-400'
                    : 'bg-[#FF3B5C]';
              return (
                <div
                  key={h.exchange}
                  title={h.note || `${h.exchange.toUpperCase()} state: ${h.state}`}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-sky-400/15 bg-[#05080F]/70 px-2.5 py-0.5 font-mono-tabular text-xs font-bold"
                >
                  <span className={`h-1.5 w-1.5 rounded-full ${dotCls}`} />
                  <span className="uppercase text-slate-200">{h.exchange}</span>
                  <span className="text-slate-400 font-semibold">{h.msgsPerSec}/s</span>
                  {h.sequenceGaps > 0 && (
                    <span className="text-amber-400" title="Orderbook resync events">
                      gap:{h.sequenceGaps}
                    </span>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3.5 font-mono-tabular text-xs font-bold text-slate-300">
          {markPrice !== null && (
            <span>
              Mark <strong className="text-white">${fmtPrice(markPrice)}</strong>
            </span>
          )}
          {fundingRate !== null && (
            <span>
              Funding{' '}
              <strong className={fundingRate >= 0 ? 'text-[#00E676]' : 'text-[#FF3B5C]'}>
                {(fundingRate * 100).toFixed(4)}%
              </strong>
            </span>
          )}
          {openInterestUsd !== null && (
            <span>
              OI <strong className="text-[#00F0FF]">{fmtCompactUsd(openInterestUsd)}</strong>
            </span>
          )}
          {ageSec !== null && (
            <span className="text-slate-400 font-semibold">Sync {ageSec}s ago</span>
          )}
        </div>
      </div>

      {/* Stale / Reconnecting Warning Banner if any venue degraded */}
      {anyStaleOrOffline && (
        <div className="flex items-center gap-2 rounded-2xl border border-amber-500/40 bg-amber-950/30 px-4 py-2.5 text-xs text-amber-200 backdrop-blur-md">
          <AlertTriangle className="h-4 w-4 shrink-0 text-amber-400" />
          <span>
            One or more exchange feeds are currently reconnecting or throttled. Displayed metrics reflect only verified active venues—no synthetic fallback ticks are injected.
          </span>
        </div>
      )}

      {/* Primary 5-Card KPI Summary Strip (16px gaps) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-4">
        {/* Card 1: Last Price */}
        <div className="dv-glass-card dv-kpi-cyan flex flex-col justify-between p-4">
          <div>
            <div className="font-display text-[11px] font-extrabold uppercase tracking-[0.08em] text-slate-400">
              {symbol} Perp Last
            </div>
            <div className="dv-metric-value mt-1.5 text-[28px] xl:text-[32px] text-[#00F0FF] truncate">
              ${fmtPrice(lastPrice)}
            </div>
            <div className="mt-1 font-mono-tabular text-[11.5px] font-semibold text-slate-400">
              USDT Perpetual Futures
            </div>
          </div>
          <div className="mt-2.5">
            <MiniSparkline values={spark.price} stroke="#00F0FF" fillTop="#00F0FF" height={24} />
          </div>
        </div>

        {/* Card 2: Rolling Aggressive Buy vs Sell Volume (2-col wide on desktop) */}
        {showOrderFlow && (
          <div className="sm:col-span-2 dv-glass-card dv-kpi-split flex flex-col justify-between p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-display text-[11px] font-extrabold uppercase tracking-[0.08em] text-slate-300">
                Rolling {orderFlow.windowSec}s Aggressive Flow
              </span>
              <span className="font-mono-tabular text-xs font-extrabold">
                <span className="text-slate-400">BUY </span>
                <span className="text-white">{buyPct.toFixed(1)}%</span>
                <span className="text-slate-500"> / </span>
                <span className="text-slate-400">{sellPct.toFixed(1)}%</span>
              </span>
            </div>

            <div className="mt-2 flex flex-wrap items-baseline justify-between gap-2 font-mono-tabular">
              <span className="dv-metric-value text-[26px] xl:text-[30px] text-[#00E676]">
                +{fmtCompactUsd(orderFlow.aggressiveBuyUsd)}
              </span>
              <span className="text-[11.5px] font-bold text-slate-400">
                {orderFlow.aggressiveBuyVol.toFixed(2)}{' '}
                <span className="text-slate-500 font-semibold">vs</span>{' '}
                {orderFlow.aggressiveSellVol.toFixed(2)}
              </span>
              <span className="dv-metric-value text-[26px] xl:text-[30px] text-[#FF3B5C]">
                -{fmtCompactUsd(orderFlow.aggressiveSellUsd)}
              </span>
            </div>

            <div className="mt-2 space-y-2">
              <div className="grid grid-cols-2 gap-3">
                <MiniSparkline values={spark.buyUsd} stroke="#00E676" fillTop="#00E676" height={18} />
                <MiniSparkline values={spark.sellUsd} stroke="#FF3B5C" fillTop="#FF3B5C" height={18} />
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-[#FF3B5C]/30 p-[1px] border border-white/5">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-[#00E676] to-emerald-400 shadow-[0_0_12px_rgba(0,230,118,0.65)] transition-all duration-300"
                  style={{ width: `${Math.max(2, Math.min(98, buyPct))}%` }}
                />
              </div>
            </div>
          </div>
        )}

        {/* Card 3: Net Delta */}
        {showOrderFlow && (
          <div
            className={`dv-glass-card ${
              isDeltaPositive ? 'dv-kpi-emerald' : 'dv-kpi-crimson'
            } flex flex-col justify-between p-4`}
          >
            <div>
              <div className="font-display text-[11px] font-extrabold uppercase tracking-[0.08em] text-slate-400">
                Net Delta ({orderFlow.windowSec}s)
              </div>
              <div
                className={`dv-metric-value mt-1.5 text-[28px] xl:text-[32px] ${
                  isDeltaPositive ? 'text-[#00E676]' : 'text-[#FF3B5C]'
                }`}
              >
                {isDeltaPositive ? '+' : ''}
                {fmtCompactUsd(orderFlow.netDeltaUsd)}
              </div>
              <div className="mt-1 font-mono-tabular text-[11.5px] font-bold text-slate-400">
                {orderFlow.netDeltaBase >= 0 ? '+' : ''}
                {orderFlow.netDeltaBase.toFixed(2)} base
              </div>
            </div>
            <div className="mt-2.5">
              <MiniSparkline
                values={spark.delta}
                stroke={isDeltaPositive ? '#00E676' : '#FF3B5C'}
                fillTop={isDeltaPositive ? '#00E676' : '#FF3B5C'}
                height={24}
              />
            </div>
          </div>
        )}

        {/* Card 4: Session Live CVD */}
        {showCvd && (
          <div
            className={`dv-glass-card ${
              isCvdPositive ? 'dv-kpi-cyan' : 'dv-kpi-crimson'
            } flex flex-col justify-between p-4`}
          >
            <div>
              <div className="font-display text-[11px] font-extrabold uppercase tracking-[0.08em] text-slate-400">
                Session Live CVD
              </div>
              <div
                className={`dv-metric-value mt-1.5 text-[28px] xl:text-[32px] truncate ${
                  isCvdPositive ? 'text-[#00F0FF]' : 'text-[#FF3B5C]'
                }`}
              >
                {fmtCompactInt(orderFlow.cvdBase)}
              </div>
              <div className="mt-1 font-mono-tabular text-[11.5px] font-semibold text-slate-400">
                Since {new Date(orderFlow.sessionStartedAt).toLocaleTimeString()}
              </div>
            </div>
            <div className="mt-2.5">
              <MiniSparkline
                values={spark.cvd}
                stroke={isCvdPositive ? '#00F0FF' : '#FF3B5C'}
                fillTop={isCvdPositive ? '#00F0FF' : '#FF3B5C'}
                height={24}
              />
            </div>
          </div>
        )}

        {/* Card 5: Tape Velocity & Absorption */}
        {showMarketActivity && (
          <div className="dv-glass-card dv-kpi-neutral flex flex-col justify-between p-4">
            <div>
              <div className="flex items-center justify-between font-display text-[11px] font-extrabold uppercase tracking-[0.08em] text-slate-400">
                <span>Tape Velocity</span>
                <Activity className="h-3.5 w-3.5 text-[#00F0FF]" />
              </div>
              <div className="dv-metric-value mt-1.5 text-[28px] xl:text-[32px] text-white">
                {orderFlow.tradesPerSec.toFixed(1)}{' '}
                <span className="font-sans text-xs font-semibold tracking-normal text-slate-400">
                  trades/s
                </span>
              </div>
              <div className="mt-1 font-mono-tabular text-[11.5px] font-bold text-amber-300">
                {absorptions.length > 0
                  ? `${absorptions.length} absorption ${absorptions.length === 1 ? 'event' : 'events'}`
                  : 'No active absorption'}
              </div>
            </div>
            <div className="mt-2.5">
              <MiniSparkline values={spark.velocity} stroke="#38BDF8" fillTop="#38BDF8" height={24} />
            </div>
          </div>
        )}
      </div>

      {/* Live Absorption Alert Strip if any */}
      {showMarketActivity && absorptions.length > 0 && (
        <div className="dv-glass-card flex flex-wrap items-center gap-2 px-4 py-2.5 text-xs">
          <span className="font-display font-extrabold uppercase tracking-wider text-[#00F0FF] flex items-center gap-1.5">
            <RefreshCw className="h-3.5 w-3.5" />
            Recent Liquidity Absorption:
          </span>
          {absorptions.slice(0, 4).map((ab) => (
            <span
              key={ab.id}
              className={`font-mono-tabular font-bold rounded-lg border px-2.5 py-0.5 ${
                ab.absorbedSide === 'sell'
                  ? 'border-[#00E676]/40 bg-[#00E676]/10 text-[#00E676]'
                  : 'border-[#FF3B5C]/40 bg-[#FF3B5C]/10 text-[#FF3B5C]'
              }`}
            >
              {ab.absorbedSide === 'sell' ? 'Bid Absorbed Sellers' : 'Ask Absorbed Buyers'} @ $
              {fmtPrice(ab.price)} ({fmtCompactUsd(ab.volumeUsd)})
            </span>
          ))}
        </div>
      )}
    </div>
  );
}
