import { useCallback, useEffect, useId, useRef, useState } from 'react';
import type { TokenMultiExchangeWallsResponse } from '../../types/market';
import {
  balancePctToAngle,
  change1hPctToAngle,
  formatCompactWallUsd,
} from './speedometerMath';

const clientWallCache = new Map<string, { data: TokenMultiExchangeWallsResponse; fetchedAt: number }>();
const CLIENT_WALL_CACHE_TTL_MS = 8_000;

export function useTokenMultiExchangeWalls(
  activeSymbol: string,
  options?: {
    buildUrl?: (path: string) => string;
    autoFetch?: boolean;
    pollMs?: number;
  },
) {
  const buildUrl = options?.buildUrl;
  const autoFetch = options?.autoFetch !== false;
  const pollMs = options?.pollMs ?? 12_000;

  const [data, setData] = useState<TokenMultiExchangeWallsResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  const fetchWalls = useCallback(
    async (sym: string, forceRefresh = false, silent = false) => {
      const cleaned = String(sym || '').trim().toUpperCase();
      if (!cleaned) return;

      if (!forceRefresh) {
        const hit = clientWallCache.get(cleaned);
        if (hit && Date.now() - hit.fetchedAt < CLIENT_WALL_CACHE_TTL_MS) {
          setData(hit.data);
          setError(hit.data.error || null);
          setLoading(false);
          return;
        }
      }

      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;

      if (!silent) setLoading(true);
      setError(null);

      try {
        const qs = new URLSearchParams({ symbol: cleaned });
        if (forceRefresh) qs.set('refresh', '1');
        const path = `/api/market/token-walls?${qs.toString()}`;
        const url = buildUrl ? buildUrl(path) : path;
        const resp = await fetch(url, { signal: controller.signal });
        const json = (await resp.json()) as TokenMultiExchangeWallsResponse;
        if (!resp.ok && json.futures?.exchangeCount === 0 && json.spot?.exchangeCount === 0) {
          setError(json.error || `Unable to load walls for ${cleaned}.`);
        } else {
          clientWallCache.set(cleaned, { data: json, fetchedAt: Date.now() });
          setData(json);
          setError(json.error || null);
        }
      } catch (err) {
        if ((err as Error)?.name === 'AbortError') return;
        setError(err instanceof Error ? err.message : 'Failed to load token wall telemetry.');
      } finally {
        if (abortRef.current === controller) {
          setLoading(false);
        }
      }
    },
    [buildUrl],
  );

  useEffect(() => {
    if (!autoFetch || !activeSymbol) return;
    void fetchWalls(activeSymbol, false, false);
    const timer = window.setInterval(() => {
      void fetchWalls(activeSymbol, false, true);
    }, pollMs);
    return () => {
      window.clearInterval(timer);
      abortRef.current?.abort();
    };
  }, [autoFetch, activeSymbol, pollMs, fetchWalls]);

  return {
    data,
    loading,
    error,
    refresh: () => void fetchWalls(activeSymbol, true, false),
  };
}

interface AnalogSpeedometerProps {
  title: string;
  angleDeg: number; // -90 .. +90
  leftLabel: string;
  centerLabel: string;
  rightLabel: string;
  primaryValue: string;
  secondaryValue: string;
  tone: 'bullish' | 'bearish' | 'neutral';
  loading?: boolean;
  active?: boolean;
  onClick?: () => void;
  ariaLabel: string;
}

function AnalogSpeedometer({
  title,
  angleDeg,
  leftLabel,
  centerLabel,
  rightLabel,
  primaryValue,
  secondaryValue,
  tone,
  loading = false,
  active = false,
  onClick,
  ariaLabel,
}: AnalogSpeedometerProps) {
  const uid = useId().replace(/:/g, '');

  const valueColorClass =
    tone === 'bullish'
      ? 'text-[#16C784]'
      : tone === 'bearish'
        ? 'text-[#EA3943]'
        : 'text-slate-200';

  const needleTipColor =
    tone === 'bullish' ? '#22C55E' : tone === 'bearish' ? '#F43F5E' : '#38BDF8';

  // Tick angles from -90° to +90° in 22.5° increments (9 ticks)
  const ticks = [-90, -67.5, -45, -22.5, 0, 22.5, 45, 67.5, 90];

  const innerContent = (
    <>
      <div className="flex items-center justify-between gap-1 w-full">
        <span className="text-[10px] font-bold uppercase tracking-wider text-slate-300 truncate">
          {title}
        </span>
        <span className={`text-[11px] font-mono-tabular font-extrabold ${valueColorClass} shrink-0`}>
          {loading ? '…' : primaryValue}
        </span>
      </div>

      {/* Medium-sized Semicircular Analog Dial */}
      <div className="relative flex items-center justify-center my-0.5">
        <svg
          viewBox="0 0 140 80"
          className="w-[126px] h-[72px] overflow-visible"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id={`arc-${uid}`} x1="0%" y1="50%" x2="100%" y2="50%">
              <stop offset="0%" stopColor="#EA3943" />
              <stop offset="38%" stopColor="#F59E0B" />
              <stop offset="50%" stopColor="#64748B" />
              <stop offset="62%" stopColor="#10B981" />
              <stop offset="100%" stopColor="#16C784" />
            </linearGradient>
          </defs>

          {/* Dark Recessed Dial Background */}
          <path
            d="M 16 68 A 54 54 0 0 1 124 68"
            fill="none"
            stroke="#1A202E"
            strokeWidth="10"
            strokeLinecap="round"
          />

          {/* Color-Coded Gauge Arc (Red -> Neutral -> Green) */}
          <path
            d="M 16 68 A 54 54 0 0 1 124 68"
            fill="none"
            stroke={`url(#arc-${uid})`}
            strokeWidth="6.5"
            strokeLinecap="round"
            opacity="0.92"
          />

          {/* Precision Tick Marks */}
          {ticks.map((deg, idx) => {
            const rad = ((deg - 90) * Math.PI) / 180;
            const isMajor = idx % 2 === 0;
            const rOuter = 47;
            const rInner = isMajor ? 39 : 42.5;
            const x1 = 70 + rOuter * Math.cos(rad);
            const y1 = 68 + rOuter * Math.sin(rad);
            const x2 = 70 + rInner * Math.cos(rad);
            const y2 = 68 + rInner * Math.sin(rad);
            return (
              <line
                key={deg}
                x1={x1.toFixed(1)}
                y1={y1.toFixed(1)}
                x2={x2.toFixed(1)}
                y2={y2.toFixed(1)}
                stroke={isMajor ? '#94A3B8' : '#475569'}
                strokeWidth={isMajor ? 1.5 : 1}
                strokeLinecap="round"
              />
            );
          })}

          {/* Scale Labels */}
          <text x="10" y="78" fill="#EA3943" fontSize="8.5" fontWeight="700" textAnchor="start">
            {leftLabel}
          </text>
          <text x="70" y="10" fill="#94A3B8" fontSize="8" fontWeight="700" textAnchor="middle">
            {centerLabel}
          </text>
          <text x="130" y="78" fill="#16C784" fontSize="8.5" fontWeight="700" textAnchor="end">
            {rightLabel}
          </text>

          {/* Animated Tapered Speedometer Needle */}
          <g
            style={{
              transform: `rotate(${angleDeg}deg)`,
              transformOrigin: '70px 68px',
              transition: 'transform 450ms cubic-bezier(0.16, 1, 0.3, 1)',
            }}
          >
            {/* Subtle Needle Shadow */}
            <polygon
              points="67.5,68 72.5,68 70.8,21 69.2,21"
              fill="rgba(0,0,0,0.45)"
              transform="translate(1, 1.5)"
            />
            {/* Main Needle Body */}
            <polygon points="67.6,68 72.4,68 70.7,20 69.3,20" fill="#F8FAFC" />
            {/* Colored Tip */}
            <polygon points="69.1,31 70.9,31 70.4,18 69.6,18" fill={needleTipColor} />
          </g>

          {/* Metallic Center Pivot Cap */}
          <circle cx="70" cy="68" r="6.5" fill="#1E293B" stroke="#94A3B8" strokeWidth="1.5" />
          <circle cx="70" cy="68" r="2.6" fill={needleTipColor} />
        </svg>
      </div>

      {/* Bottom Metric Readout */}
      <div className="w-full text-center text-[10px] font-mono-tabular font-semibold text-slate-400 truncate">
        {secondaryValue}
      </div>
    </>
  );

  const baseCls = `flex flex-col items-center justify-between w-[150px] sm:w-[162px] rounded-xl border px-2.5 py-1.5 transition select-none ${
    active
      ? 'border-cyan-400/65 bg-[#111927] shadow-[0_0_16px_rgba(34,211,238,0.14)]'
      : 'border-[#232A38] bg-[#0D1119] hover:border-[#374151]'
  }`;

  if (onClick) {
    return (
      <button
        type="button"
        onClick={onClick}
        aria-label={ariaLabel}
        aria-pressed={active}
        className={`${baseCls} cursor-pointer text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400`}
      >
        {innerContent}
      </button>
    );
  }

  return (
    <div aria-label={ariaLabel} className={baseCls}>
      {innerContent}
    </div>
  );
}

export function DataViewSpeedometers({
  walls,
  loading,
  wallsPanelOpen,
  onToggleWallsPanel,
}: {
  walls: TokenMultiExchangeWallsResponse | null;
  loading: boolean;
  wallsPanelOpen: boolean;
  onToggleWallsPanel: () => void;
}) {
  // 1. 1H Change Speedometer
  const pct1h = walls?.change1hPct ?? null;
  const angle1h = change1hPctToAngle(pct1h, 15);
  const tone1h: 'bullish' | 'bearish' | 'neutral' =
    pct1h === null ? 'neutral' : pct1h > 0.05 ? 'bullish' : pct1h < -0.05 ? 'bearish' : 'neutral';
  const primary1h =
    pct1h === null ? '—' : `${pct1h > 0 ? '+' : ''}${pct1h.toFixed(2)}%`;
  const secondary1h =
    pct1h === null
      ? '1H Live Move'
      : pct1h > 0
        ? `1H Up · ${walls?.symbol || ''}`
        : pct1h < 0
          ? `1H Down · ${walls?.symbol || ''}`
          : `1H Flat · ${walls?.symbol || ''}`;

  // 2. Future Vol (Cross-Exchange Live Executed Futures Buy vs Sell Volume)
  const futVol = walls?.futuresVol;
  const hasFutVol = Boolean(futVol && futVol.totalUsd > 0);
  const angleFutVol = balancePctToAngle(hasFutVol ? futVol!.longBuyPct : 50);
  const toneFutVol: 'bullish' | 'bearish' | 'neutral' = !hasFutVol
    ? 'neutral'
    : futVol!.dominantSide === 'buy'
      ? 'bullish'
      : futVol!.dominantSide === 'sell'
        ? 'bearish'
        : 'neutral';
  const primaryFutVol = !hasFutVol
    ? '—'
    : futVol!.longBuyPct >= futVol!.shortSellPct
      ? `B ${futVol!.longBuyPct.toFixed(1)}%`
      : `S ${futVol!.shortSellPct.toFixed(1)}%`;
  const secondaryFutVol = !hasFutVol
    ? 'Futures Volume'
    : `B ${formatCompactWallUsd(futVol!.longBuyUsd)} · S ${formatCompactWallUsd(futVol!.shortSellUsd)}`;

  // 3. Spot Vol (Cross-Exchange Live Executed Spot Buy vs Sell Volume)
  const spotVol = walls?.spotVol;
  const hasSpotVol = Boolean(spotVol && spotVol.totalUsd > 0);
  const angleSpotVol = balancePctToAngle(hasSpotVol ? spotVol!.longBuyPct : 50);
  const toneSpotVol: 'bullish' | 'bearish' | 'neutral' = !hasSpotVol
    ? 'neutral'
    : spotVol!.dominantSide === 'buy'
      ? 'bullish'
      : spotVol!.dominantSide === 'sell'
        ? 'bearish'
        : 'neutral';
  const primarySpotVol = !hasSpotVol
    ? '—'
    : spotVol!.longBuyPct >= spotVol!.shortSellPct
      ? `B ${spotVol!.longBuyPct.toFixed(1)}%`
      : `S ${spotVol!.shortSellPct.toFixed(1)}%`;
  const secondarySpotVol = !hasSpotVol
    ? 'Spot Volume'
    : `B ${formatCompactWallUsd(spotVol!.longBuyUsd)} · S ${formatCompactWallUsd(spotVol!.shortSellUsd)}`;

  // 4. Future Bid Ask (Cross-Exchange Futures Long vs Short Limit Order Book Walls)
  const futWall = walls?.futures;
  const hasFutWall = Boolean(futWall && futWall.totalUsd > 0);
  const angleFutWall = balancePctToAngle(hasFutWall ? futWall!.longBuyPct : 50);
  const toneFutWall: 'bullish' | 'bearish' | 'neutral' = !hasFutWall
    ? 'neutral'
    : futWall!.dominantSide === 'buy'
      ? 'bullish'
      : futWall!.dominantSide === 'sell'
        ? 'bearish'
        : 'neutral';
  const primaryFutWall = !hasFutWall
    ? '—'
    : futWall!.longBuyPct >= futWall!.shortSellPct
      ? `L ${futWall!.longBuyPct.toFixed(1)}%`
      : `S ${futWall!.shortSellPct.toFixed(1)}%`;
  const secondaryFutWall = !hasFutWall
    ? 'Long / Short Wall'
    : `L ${formatCompactWallUsd(futWall!.longBuyUsd)} · S ${formatCompactWallUsd(futWall!.shortSellUsd)}`;

  return (
    <div
      className="flex flex-wrap items-center gap-2"
      data-testid="dataview-speedometers"
    >
      <AnalogSpeedometer
        title="1H Move"
        angleDeg={angle1h}
        leftLabel="-15%"
        centerLabel="0%"
        rightLabel="+15%"
        primaryValue={primary1h}
        secondaryValue={secondary1h}
        tone={tone1h}
        loading={loading && !walls}
        ariaLabel={`1 Hour Change Speedometer ${primary1h}`}
      />

      <AnalogSpeedometer
        title="Future Vol"
        angleDeg={angleFutVol}
        leftLabel="SELL"
        centerLabel="50"
        rightLabel="BUY"
        primaryValue={primaryFutVol}
        secondaryValue={secondaryFutVol}
        tone={toneFutVol}
        loading={loading && !walls}
        active={wallsPanelOpen}
        onClick={onToggleWallsPanel}
        ariaLabel={`Future Volume Speedometer ${primaryFutVol}. Click to view exchange details`}
      />

      <AnalogSpeedometer
        title="Spot Vol"
        angleDeg={angleSpotVol}
        leftLabel="SELL"
        centerLabel="50"
        rightLabel="BUY"
        primaryValue={primarySpotVol}
        secondaryValue={secondarySpotVol}
        tone={toneSpotVol}
        loading={loading && !walls}
        active={wallsPanelOpen}
        onClick={onToggleWallsPanel}
        ariaLabel={`Spot Volume Speedometer ${primarySpotVol}. Click to view exchange details`}
      />

      <AnalogSpeedometer
        title="Future Bid Ask"
        angleDeg={angleFutWall}
        leftLabel="SHORT"
        centerLabel="50"
        rightLabel="LONG"
        primaryValue={primaryFutWall}
        secondaryValue={secondaryFutWall}
        tone={toneFutWall}
        loading={loading && !walls}
        active={wallsPanelOpen}
        onClick={onToggleWallsPanel}
        ariaLabel={`Future Bid Ask Limit Wall Speedometer ${primaryFutWall}. Click to view Long vs Short limit wall details`}
      />
    </div>
  );
}
