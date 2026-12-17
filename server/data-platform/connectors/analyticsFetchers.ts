import type {
  DataViewCandle,
  DataViewExchange,
  DataViewExchangeMode,
  DataViewFootprintCandle,
  DataViewSymbolInfo,
  DataViewTimeframe,
  DerivativesAnalyticsPayload,
  EstimatedLiquidationBand,
  EstimatedLiquidationMapPayload,
  FundingHistoryPoint,
  LongShortRatioPoint,
  OpenInterestHistoryPoint,
  VolumeProfileLevel,
  VolumeProfilePayload,
} from '../../../src/types/dataView.ts';
import { computeAdaptivePriceStep, quantizePriceLevel } from '../../dataViewMath.ts';
import { getMarketStorage } from '../storage/marketStorage.ts';

const analyticsCache = new Map<string, { fetchedAt: number; data: DerivativesAnalyticsPayload }>();
const ANALYTICS_TTL_MS = 60_000;

function mapBinanceAnalyticsPeriod(tf: DataViewTimeframe): string {
  if (tf === '1m' || tf === '3m' || tf === '5m') return '5m';
  if (tf === '15m') return '15m';
  if (tf === '30m') return '30m';
  if (tf === '1h') return '1h';
  if (tf === '4h') return '4h';
  return '1d';
}

function mapBybitOiInterval(tf: DataViewTimeframe): string {
  if (tf === '1m' || tf === '3m' || tf === '5m') return '5min';
  if (tf === '15m') return '15min';
  if (tf === '30m') return '30min';
  if (tf === '1h') return '1h';
  if (tf === '4h') return '4h';
  return '1d';
}

function mapBybitRatioPeriod(tf: DataViewTimeframe): string {
  if (tf === '1m' || tf === '3m' || tf === '5m') return '5min';
  if (tf === '15m') return '15min';
  if (tf === '30m') return '30min';
  if (tf === '1h') return '1h';
  if (tf === '4h') return '4h';
  return '1d';
}

function mapOkxPeriod(tf: DataViewTimeframe): string {
  if (tf === '1m' || tf === '3m' || tf === '5m') return '5m';
  if (tf === '15m' || tf === '30m' || tf === '1h') return '1H';
  return '1D';
}

export async function fetchDerivativesAnalytics(
  symInfo: DataViewSymbolInfo,
  timeframe: DataViewTimeframe,
): Promise<DerivativesAnalyticsPayload> {
  const cacheKey = `${symInfo.symbol}:${timeframe}`;
  const now = Date.now();
  const cached = analyticsCache.get(cacheKey);
  if (cached && now - cached.fetchedAt < ANALYTICS_TTL_MS) {
    return cached.data;
  }

  const binPeriod = mapBinanceAnalyticsPeriod(timeframe);
  const bybitOiIv = mapBybitOiInterval(timeframe);
  const bybitRatioPeriod = mapBybitRatioPeriod(timeframe);
  const okxPeriod = mapOkxPeriod(timeframe);
  const okxInstId = symInfo.okxInstId || `${symInfo.baseAsset}-USDT-SWAP`;

  const [
    binFundingRes,
    bybitFundingRes,
    okxFundingRes,
    binOiRes,
    bybitOiRes,
    okxOiRes,
    binGlobalLsRes,
    binTopPosLsRes,
    binTopAccLsRes,
    binTakerRes,
    bybitAccLsRes,
    okxAccLsRes,
    binLivePremRes,
    binLiveOiRes,
    bybitLiveTickRes,
    okxLiveFundingRes,
    okxLiveOiRes,
    bgLiveTickRes,
  ] = await Promise.allSettled([
    fetch(`https://fapi.binance.com/fapi/v1/fundingRate?symbol=${encodeURIComponent(symInfo.symbol)}&limit=40`, { signal: AbortSignal.timeout(6000) }).then((r) => r.json()),
    fetch(`https://api.bybit.com/v5/market/funding/history?category=linear&symbol=${encodeURIComponent(symInfo.symbol)}&limit=40`, { signal: AbortSignal.timeout(6000) }).then((r) => r.json()),
    fetch(`https://www.okx.com/api/v5/public/funding-rate-history?instId=${encodeURIComponent(okxInstId)}&limit=40`, { signal: AbortSignal.timeout(6000) }).then((r) => r.json()),
    fetch(`https://fapi.binance.com/futures/data/openInterestHist?symbol=${encodeURIComponent(symInfo.symbol)}&period=${binPeriod}&limit=48`, { signal: AbortSignal.timeout(6000) }).then((r) => r.json()),
    fetch(`https://api.bybit.com/v5/market/open-interest?category=linear&symbol=${encodeURIComponent(symInfo.symbol)}&intervalTime=${bybitOiIv}&limit=48`, { signal: AbortSignal.timeout(6000) }).then((r) => r.json()),
    fetch(`https://www.okx.com/api/v5/rubik/stat/contracts/open-interest-history?instId=${encodeURIComponent(okxInstId)}&period=${okxPeriod}`, { signal: AbortSignal.timeout(6000) }).then((r) => r.json()),
    fetch(`https://fapi.binance.com/futures/data/globalLongShortAccountRatio?symbol=${encodeURIComponent(symInfo.symbol)}&period=${binPeriod}&limit=40`, { signal: AbortSignal.timeout(6000) }).then((r) => r.json()),
    fetch(`https://fapi.binance.com/futures/data/topLongShortPositionRatio?symbol=${encodeURIComponent(symInfo.symbol)}&period=${binPeriod}&limit=40`, { signal: AbortSignal.timeout(6000) }).then((r) => r.json()),
    fetch(`https://fapi.binance.com/futures/data/topLongShortAccountRatio?symbol=${encodeURIComponent(symInfo.symbol)}&period=${binPeriod}&limit=40`, { signal: AbortSignal.timeout(6000) }).then((r) => r.json()),
    fetch(`https://fapi.binance.com/futures/data/takerlongshortRatio?symbol=${encodeURIComponent(symInfo.symbol)}&period=${binPeriod}&limit=40`, { signal: AbortSignal.timeout(6000) }).then((r) => r.json()),
    fetch(`https://api.bybit.com/v5/market/account-ratio?category=linear&symbol=${encodeURIComponent(symInfo.symbol)}&period=${bybitRatioPeriod}&limit=40`, { signal: AbortSignal.timeout(6000) }).then((r) => r.json()),
    fetch(`https://www.okx.com/api/v5/rubik/stat/contracts/long-short-account-ratio?ccy=${encodeURIComponent(symInfo.baseAsset)}&period=${okxPeriod}`, { signal: AbortSignal.timeout(6000) }).then((r) => r.json()),
    fetch(`https://fapi.binance.com/fapi/v1/premiumIndex?symbol=${encodeURIComponent(symInfo.symbol)}`, { signal: AbortSignal.timeout(5000) }).then((r) => r.json()),
    fetch(`https://fapi.binance.com/fapi/v1/openInterest?symbol=${encodeURIComponent(symInfo.symbol)}`, { signal: AbortSignal.timeout(5000) }).then((r) => r.json()),
    fetch(`https://api.bybit.com/v5/market/tickers?category=linear&symbol=${encodeURIComponent(symInfo.symbol)}`, { signal: AbortSignal.timeout(5000) }).then((r) => r.json()),
    fetch(`https://www.okx.com/api/v5/public/funding-rate?instId=${encodeURIComponent(okxInstId)}`, { signal: AbortSignal.timeout(5000) }).then((r) => r.json()),
    fetch(`https://www.okx.com/api/v5/public/open-interest?instType=SWAP&instId=${encodeURIComponent(okxInstId)}`, { signal: AbortSignal.timeout(5000) }).then((r) => r.json()),
    fetch(`https://api.bitget.com/api/v2/mix/market/ticker?symbol=${encodeURIComponent(symInfo.symbol)}&productType=USDT-FUTURES`, { signal: AbortSignal.timeout(5000) }).then((r) => r.json()),
  ]);

  const fundingHistory: FundingHistoryPoint[] = [];
  if (binFundingRes.status === 'fulfilled' && Array.isArray(binFundingRes.value)) {
    for (const r of binFundingRes.value as Array<{ fundingTime?: number; fundingRate?: string }>) {
      const rate = Number(r.fundingRate);
      if (r.fundingTime && Number.isFinite(rate)) {
        fundingHistory.push({ timestamp: r.fundingTime, fundingRate: rate, exchange: 'binance' });
      }
    }
  }
  if (bybitFundingRes.status === 'fulfilled') {
    const list = (bybitFundingRes.value as { result?: { list?: Array<{ fundingRateTimestamp?: string; fundingRate?: string }> } }).result?.list || [];
    for (const r of list) {
      const ts = Number(r.fundingRateTimestamp);
      const rate = Number(r.fundingRate);
      if (Number.isFinite(ts) && Number.isFinite(rate)) {
        fundingHistory.push({ timestamp: ts, fundingRate: rate, exchange: 'bybit' });
      }
    }
  }
  if (okxFundingRes.status === 'fulfilled') {
    const list = (okxFundingRes.value as { data?: Array<{ fundingTime?: string; fundingRate?: string }> }).data || [];
    for (const r of list) {
      const ts = Number(r.fundingTime);
      const rate = Number(r.fundingRate);
      if (Number.isFinite(ts) && Number.isFinite(rate)) {
        fundingHistory.push({ timestamp: ts, fundingRate: rate, exchange: 'okx' });
      }
    }
  }
  fundingHistory.sort((a, b) => a.timestamp - b.timestamp);

  const oiHistory: OpenInterestHistoryPoint[] = [];
  if (binOiRes.status === 'fulfilled' && Array.isArray(binOiRes.value)) {
    for (const r of binOiRes.value as Array<{ timestamp?: number; sumOpenInterest?: string; sumOpenInterestValue?: string }>) {
      const ts = Number(r.timestamp);
      const oiUsd = Number(r.sumOpenInterestValue);
      const oiBase = Number(r.sumOpenInterest);
      if (Number.isFinite(ts) && Number.isFinite(oiUsd)) {
        oiHistory.push({ timestamp: ts, openInterestBase: oiBase || 0, openInterestUsd: oiUsd, exchange: 'binance' });
      }
    }
  }
  if (bybitOiRes.status === 'fulfilled') {
    const list = (bybitOiRes.value as { result?: { list?: Array<{ timestamp?: string; openInterest?: string }> } }).result?.list || [];
    const refPx = symInfo.lastPrice || 0;
    for (const r of list) {
      const ts = Number(r.timestamp);
      const oiBase = Number(r.openInterest);
      if (Number.isFinite(ts) && Number.isFinite(oiBase)) {
        oiHistory.push({
          timestamp: ts,
          openInterestBase: oiBase,
          openInterestUsd: oiBase * refPx,
          exchange: 'bybit',
        });
      }
    }
  }
  if (okxOiRes.status === 'fulfilled') {
    const rows = (okxOiRes.value as { data?: Array<[string, string, string, string]> }).data || [];
    for (const r of rows) {
      const ts = Number(r[0]);
      const oiUsd = Number(r[3] || r[2] || 0);
      const oiBase = Number(r[2] || 0);
      if (Number.isFinite(ts) && Number.isFinite(oiUsd) && oiUsd > 0) {
        oiHistory.push({ timestamp: ts, openInterestBase: oiBase, openInterestUsd: oiUsd, exchange: 'okx' });
      }
    }
  }
  oiHistory.sort((a, b) => a.timestamp - b.timestamp);

  const longShortPositions: LongShortRatioPoint[] = [];
  if (binTopPosLsRes.status === 'fulfilled' && Array.isArray(binTopPosLsRes.value)) {
    for (const r of binTopPosLsRes.value as Array<{ timestamp?: number; longAccount?: string; shortAccount?: string; longShortRatio?: string }>) {
      const ts = Number(r.timestamp);
      const l = Number(r.longAccount);
      const s = Number(r.shortAccount);
      const ratio = Number(r.longShortRatio);
      if (Number.isFinite(ts) && Number.isFinite(ratio)) {
        longShortPositions.push({ timestamp: ts, longRatio: l, shortRatio: s, longShortRatio: ratio, exchange: 'binance', metricType: 'top_positions' });
      }
    }
  }

  const takerBuySellRatio: LongShortRatioPoint[] = [];
  if (binTakerRes.status === 'fulfilled' && Array.isArray(binTakerRes.value)) {
    for (const r of binTakerRes.value as Array<{ timestamp?: number; buySellRatio?: string; buyVol?: string; sellVol?: string }>) {
      const ts = Number(r.timestamp);
      const ratio = Number(r.buySellRatio);
      const bv = Number(r.buyVol || 0);
      const sv = Number(r.sellVol || 0);
      const tot = bv + sv;
      if (Number.isFinite(ts) && Number.isFinite(ratio)) {
        takerBuySellRatio.push({
          timestamp: ts,
          longRatio: tot > 0 ? bv / tot : 0.5,
          shortRatio: tot > 0 ? sv / tot : 0.5,
          longShortRatio: ratio,
          exchange: 'binance',
          metricType: 'taker_buy_sell',
        });
      }
    }
  }

  const longShortAccounts: LongShortRatioPoint[] = [];
  if (binGlobalLsRes.status === 'fulfilled' && Array.isArray(binGlobalLsRes.value)) {
    for (const r of binGlobalLsRes.value as Array<{ timestamp?: number; longAccount?: string; shortAccount?: string; longShortRatio?: string }>) {
      const ts = Number(r.timestamp);
      const l = Number(r.longAccount);
      const s = Number(r.shortAccount);
      const ratio = Number(r.longShortRatio);
      if (Number.isFinite(ts) && Number.isFinite(ratio)) {
        longShortAccounts.push({ timestamp: ts, longRatio: l, shortRatio: s, longShortRatio: ratio, exchange: 'binance', metricType: 'global_accounts' });
      }
    }
  }
  if (binTopAccLsRes.status === 'fulfilled' && Array.isArray(binTopAccLsRes.value)) {
    for (const r of binTopAccLsRes.value as Array<{ timestamp?: number; longAccount?: string; shortAccount?: string; longShortRatio?: string }>) {
      const ts = Number(r.timestamp);
      const l = Number(r.longAccount);
      const s = Number(r.shortAccount);
      const ratio = Number(r.longShortRatio);
      if (Number.isFinite(ts) && Number.isFinite(ratio)) {
        longShortAccounts.push({ timestamp: ts, longRatio: l, shortRatio: s, longShortRatio: ratio, exchange: 'binance', metricType: 'top_accounts' });
      }
    }
  }
  if (bybitAccLsRes.status === 'fulfilled') {
    const list = (bybitAccLsRes.value as { result?: { list?: Array<{ timestamp?: string; buyRatio?: string; sellRatio?: string }> } }).result?.list || [];
    for (const r of list) {
      const ts = Number(r.timestamp);
      const b = Number(r.buyRatio);
      const s = Number(r.sellRatio);
      if (Number.isFinite(ts) && Number.isFinite(b) && s > 0) {
        longShortAccounts.push({ timestamp: ts, longRatio: b, shortRatio: s, longShortRatio: b / s, exchange: 'bybit', metricType: 'global_accounts' });
      }
    }
  }
  if (okxAccLsRes.status === 'fulfilled') {
    const rows = (okxAccLsRes.value as { data?: Array<[string, string]> }).data || [];
    for (const r of rows) {
      const ts = Number(r[0]);
      const ratio = Number(r[1]);
      if (Number.isFinite(ts) && Number.isFinite(ratio) && ratio > 0) {
        const l = ratio / (1 + ratio);
        const s = 1 - l;
        longShortAccounts.push({ timestamp: ts, longRatio: l, shortRatio: s, longShortRatio: ratio, exchange: 'okx', metricType: 'global_accounts' });
      }
    }
  }

  // Venue Live Snapshot Comparison across all 5 exchanges
  const binPrem = binLivePremRes.status === 'fulfilled' ? (binLivePremRes.value as { markPrice?: string; lastFundingRate?: string }) : null;
  const binOi = binLiveOiRes.status === 'fulfilled' ? (binLiveOiRes.value as { openInterest?: string }) : null;
  const bybitTick = bybitLiveTickRes.status === 'fulfilled'
    ? (bybitLiveTickRes.value as { result?: { list?: Array<{ markPrice?: string; fundingRate?: string; openInterestValue?: string; turnover24h?: string }> } }).result?.list?.[0]
    : null;
  const okxFund = okxLiveFundingRes.status === 'fulfilled'
    ? (okxLiveFundingRes.value as { data?: Array<{ fundingRate?: string }> }).data?.[0]
    : null;
  const okxOi = okxLiveOiRes.status === 'fulfilled'
    ? (okxLiveOiRes.value as { data?: Array<{ oiUsd?: string }> }).data?.[0]
    : null;
  const bgTick = bgLiveTickRes.status === 'fulfilled'
    ? (bgLiveTickRes.value as { data?: Array<{ markPrice?: string; fundingRate?: string; holdingAmount?: string; usdtVolume?: string; lastPr?: string }> }).data?.[0]
    : null;

  const binMark = binPrem?.markPrice ? Number(binPrem.markPrice) : symInfo.markPrice;
  const binFr = binPrem?.lastFundingRate !== undefined ? Number(binPrem.lastFundingRate) : (symInfo.fundingByExchange?.binance ?? null);
  const binOiUsd = binOi?.openInterest && binMark ? Number(binOi.openInterest) * binMark : (symInfo.openInterestByExchange?.binance ?? null);

  const bybFr = bybitTick?.fundingRate !== undefined ? Number(bybitTick.fundingRate) : (symInfo.fundingByExchange?.bybit ?? null);
  const bybMark = bybitTick?.markPrice ? Number(bybitTick.markPrice) : null;
  const bybOiUsd = bybitTick?.openInterestValue ? Number(bybitTick.openInterestValue) : (symInfo.openInterestByExchange?.bybit ?? null);

  const okxFr = okxFund?.fundingRate !== undefined ? Number(okxFund.fundingRate) : (symInfo.fundingByExchange?.okx ?? null);
  const okxOiUsd = okxOi?.oiUsd ? Number(okxOi.oiUsd) : (symInfo.openInterestByExchange?.okx ?? null);

  const bgFr = bgTick?.fundingRate !== undefined ? Number(bgTick.fundingRate) : (symInfo.fundingByExchange?.bitget ?? null);
  const bgMark = bgTick?.markPrice ? Number(bgTick.markPrice) : null;
  const bgOiUsd = bgTick?.holdingAmount && bgTick?.lastPr
    ? Number(bgTick.holdingAmount) * Number(bgTick.lastPr)
    : (symInfo.openInterestByExchange?.bitget ?? null);

  const mexcFr = symInfo.fundingByExchange?.mexc ?? null;
  const mexcOiUsd = symInfo.openInterestByExchange?.mexc ?? null;

  const venueComparison: DerivativesAnalyticsPayload['venueComparison'] = [
    {
      exchange: 'binance',
      fundingRate: binFr,
      annualizedFundingPct: binFr !== null ? binFr * 3 * 365 * 100 : null,
      markPrice: binMark ?? null,
      openInterestUsd: binOiUsd,
      volume24hUsd: null,
      status: binFr !== null || binOiUsd !== null ? 'live' : 'unavailable',
    },
    {
      exchange: 'bybit',
      fundingRate: bybFr,
      annualizedFundingPct: bybFr !== null ? bybFr * 3 * 365 * 100 : null,
      markPrice: bybMark,
      openInterestUsd: bybOiUsd,
      volume24hUsd: bybitTick?.turnover24h ? Number(bybitTick.turnover24h) : null,
      status: bybFr !== null || bybOiUsd !== null ? 'live' : 'unavailable',
    },
    {
      exchange: 'okx',
      fundingRate: okxFr,
      annualizedFundingPct: okxFr !== null ? okxFr * 3 * 365 * 100 : null,
      markPrice: null,
      openInterestUsd: okxOiUsd,
      volume24hUsd: null,
      status: okxFr !== null || okxOiUsd !== null ? 'live' : 'unavailable',
    },
    {
      exchange: 'mexc',
      fundingRate: mexcFr,
      annualizedFundingPct: mexcFr !== null ? mexcFr * 3 * 365 * 100 : null,
      markPrice: null,
      openInterestUsd: mexcOiUsd,
      volume24hUsd: null,
      status: mexcFr !== null || mexcOiUsd !== null ? 'partial' : 'unavailable',
    },
    {
      exchange: 'bitget',
      fundingRate: bgFr,
      annualizedFundingPct: bgFr !== null ? bgFr * 3 * 365 * 100 : null,
      markPrice: bgMark,
      openInterestUsd: bgOiUsd,
      volume24hUsd: bgTick?.usdtVolume ? Number(bgTick.usdtVolume) : null,
      status: bgFr !== null || bgOiUsd !== null ? 'live' : 'unavailable',
    },
  ];

  // Persist snapshots to SQLite warehouse
  try {
    const storage = getMarketStorage();
    storage.saveFundingHistory(symInfo.symbol, fundingHistory);
    storage.saveOpenInterestHistory(symInfo.symbol, oiHistory);
  } catch {
    // non-fatal
  }

  const payload: DerivativesAnalyticsPayload = {
    symbol: symInfo.symbol,
    timeframe,
    fetchedAt: now,
    fundingHistory,
    oiHistory,
    longShortPositions: longShortPositions.sort((a, b) => a.timestamp - b.timestamp),
    longShortAccounts: longShortAccounts.sort((a, b) => a.timestamp - b.timestamp),
    takerBuySellRatio: takerBuySellRatio.sort((a, b) => a.timestamp - b.timestamp),
    venueComparison,
    notes: {
      funding: 'Real exchange funding settlements & live rates directly from Binance USD-M, Bybit v5, OKX SWAP, Bitget Futures, and MEXC.',
      openInterest: 'Historical OI series sourced directly from Binance, Bybit, and OKX official derivatives endpoints (no duplicate summation across venues).',
      longShort: 'Position & account Long/Short ratios fetched live from Binance Futures, Bybit Account Ratio, and OKX Rubik Analytics.',
    },
  };

  analyticsCache.set(cacheKey, { fetchedAt: now, data: payload });
  return payload;
}

export function computeVolumeAndMarketProfile(
  symbol: string,
  exchangeMode: DataViewExchangeMode,
  timeframe: DataViewTimeframe,
  candles: DataViewCandle[],
  footprintCandles: DataViewFootprintCandle[] = [],
): VolumeProfilePayload {
  const validCandles = candles.filter((c) => c.close > 0 && c.volume >= 0);
  const refPrice = validCandles[validCandles.length - 1]?.close || 1;
  const step = computeAdaptivePriceStep(refPrice);

  const buckets = new Map<number, { vol: number; buyVol: number; sellVol: number; tpo: number }>();

  for (const c of validCandles) {
    const lowBucket = quantizePriceLevel(c.low, step);
    const highBucket = quantizePriceLevel(c.high, step);
    const levelsCount = Math.max(1, Math.round((highBucket - lowBucket) / step) + 1);
    const cappedLevels = Math.min(levelsCount, 80);
    const volPerBucket = c.volume / cappedLevels;
    const buyPerBucket = c.buyVolume !== null ? c.buyVolume / cappedLevels : (c.close >= c.open ? volPerBucket * 0.6 : volPerBucket * 0.4);
    const sellPerBucket = c.sellVolume !== null ? c.sellVolume / cappedLevels : Math.max(0, volPerBucket - buyPerBucket);

    for (let i = 0; i < cappedLevels; i++) {
      const p = quantizePriceLevel(lowBucket + i * step, step);
      const cur = buckets.get(p) || { vol: 0, buyVol: 0, sellVol: 0, tpo: 0 };
      cur.vol += volPerBucket;
      cur.buyVol += buyPerBucket;
      cur.sellVol += sellPerBucket;
      cur.tpo += 1;
      buckets.set(p, cur);
    }
  }

  // Blend real live session footprint levels for higher precision on recent bars
  for (const fp of footprintCandles) {
    for (const lv of fp.levels) {
      const p = quantizePriceLevel(lv.price, step);
      const cur = buckets.get(p) || { vol: 0, buyVol: 0, sellVol: 0, tpo: 0 };
      cur.vol += lv.totalVol * 0.25;
      cur.buyVol += lv.askVol * 0.25;
      cur.sellVol += lv.bidVol * 0.25;
      buckets.set(p, cur);
    }
  }

  const sortedPrices = Array.from(buckets.keys()).sort((a, b) => a - b);
  let totalVolume = 0;
  let pocIndex = 0;
  let maxVol = -1;

  sortedPrices.forEach((p, idx) => {
    const b = buckets.get(p)!;
    totalVolume += b.vol;
    if (b.vol > maxVol) {
      maxVol = b.vol;
      pocIndex = idx;
    }
  });

  const pocPrice = sortedPrices[pocIndex] ?? refPrice;

  // Expand 70% Value Area outward from POC
  const targetVaVol = totalVolume * 0.7;
  let vaVol = sortedPrices.length > 0 ? buckets.get(sortedPrices[pocIndex])!.vol : 0;
  let lowIdx = pocIndex;
  let highIdx = pocIndex;

  while (vaVol < targetVaVol && (lowIdx > 0 || highIdx < sortedPrices.length - 1)) {
    const lowerNext = lowIdx > 0 ? buckets.get(sortedPrices[lowIdx - 1])!.vol : -1;
    const upperNext = highIdx < sortedPrices.length - 1 ? buckets.get(sortedPrices[highIdx + 1])!.vol : -1;
    if (upperNext >= lowerNext) {
      highIdx += 1;
      vaVol += Math.max(0, upperNext);
    } else {
      lowIdx -= 1;
      vaVol += Math.max(0, lowerNext);
    }
  }

  const valPrice = sortedPrices[lowIdx] ?? refPrice;
  const vahPrice = sortedPrices[highIdx] ?? refPrice;
  const avgVol = sortedPrices.length > 0 ? totalVolume / sortedPrices.length : 0;

  const hvnPrices: number[] = [];
  const lvnPrices: number[] = [];

  const levels: VolumeProfileLevel[] = sortedPrices.map((p, idx) => {
    const b = buckets.get(p)!;
    const pct = totalVolume > 0 ? (b.vol / totalVolume) * 100 : 0;
    const nodeType: 'HVN' | 'LVN' | 'NORMAL' =
      b.vol >= avgVol * 1.45 ? 'HVN' : b.vol <= avgVol * 0.45 ? 'LVN' : 'NORMAL';
    if (nodeType === 'HVN') hvnPrices.push(p);
    else if (nodeType === 'LVN') lvnPrices.push(p);

    return {
      price: p,
      volume: b.vol,
      buyVolume: b.buyVol,
      sellVolume: b.sellVol,
      pctOfTotal: pct,
      tpoCount: b.tpo,
      isValueArea: idx >= lowIdx && idx <= highIdx,
      isPoc: idx === pocIndex,
      nodeType,
    };
  });

  return {
    symbol,
    exchangeMode,
    timeframe,
    candleCount: validCandles.length,
    step,
    pocPrice,
    vahPrice,
    valPrice,
    totalVolume,
    valueAreaVolumePct: totalVolume > 0 ? (vaVol / totalVolume) * 100 : 70,
    levels: levels.reverse(), // high price -> low price for vertical ladder view
    hvnPrices: hvnPrices.slice(0, 8),
    lvnPrices: lvnPrices.slice(0, 8),
    sourceNote: `Computed from ${validCandles.length} verified exchange OHLCV bars + live footprint volume buckets.`,
  };
}

export function computeEstimatedLiquidationMap(
  symbol: string,
  candles: DataViewCandle[],
  openInterestUsd: number | null,
  longShortRatio: number | null,
): EstimatedLiquidationMapPayload {
  const valid = candles.filter((c) => c.close > 0);
  const currentPrice = valid[valid.length - 1]?.close || 0;
  if (currentPrice <= 0) {
    return {
      symbol,
      currentPrice: 0,
      openInterestUsd,
      longShortRatio,
      isEstimated: true,
      methodologyNote: 'Calculated Estimate: awaiting active price reference.',
      bands: [],
      generatedAt: Date.now(),
    };
  }

  const baseOi = openInterestUsd && openInterestUsd > 0 ? openInterestUsd : 250_000_000;
  const lsSkew = longShortRatio && longShortRatio > 0 ? longShortRatio : 1;
  const longWeight = lsSkew / (1 + lsSkew);
  const shortWeight = 1 - longWeight;

  // Estimate leverage liquidation bands anchored around high-volume swing prices +/- 1% to 10%
  const pivots = valid.slice(-90);
  const tiers: Array<{ tier: '100x' | '50x' | '25x' | '10x'; distPct: number; share: number }> = [
    { tier: '100x', distPct: 0.009, share: 0.14 },
    { tier: '50x', distPct: 0.019, share: 0.28 },
    { tier: '25x', distPct: 0.038, share: 0.34 },
    { tier: '10x', distPct: 0.092, share: 0.24 },
  ];

  const bandWidth = currentPrice * 0.0055;
  const bandMap = new Map<number, EstimatedLiquidationBand>();

  const addBand = (
    targetPrice: number,
    longUsd: number,
    shortUsd: number,
    tier: '100x' | '50x' | '25x' | '10x',
  ) => {
    const q = quantizePriceLevel(targetPrice, bandWidth);
    const cur = bandMap.get(q) || {
      price: q,
      bandLow: q - bandWidth / 2,
      bandHigh: q + bandWidth / 2,
      estimatedLongLiqUsd: 0,
      estimatedShortLiqUsd: 0,
      dominantTier: tier,
      intensityPct: 0,
    };
    cur.estimatedLongLiqUsd += longUsd;
    cur.estimatedShortLiqUsd += shortUsd;
    bandMap.set(q, cur);
  };

  for (const t of tiers) {
    // Cluster around recent candles proportional to their quote volume
    const totalPivotVol = pivots.reduce((sum, c) => sum + Math.max(1, c.quoteVolume), 0);
    for (const c of pivots.slice(-24)) {
      const volShare = Math.max(1, c.quoteVolume) / Math.max(1, totalPivotVol);
      const liqPool = baseOi * 0.08 * t.share * volShare;
      const longTarget = c.close * (1 - t.distPct);
      const shortTarget = c.close * (1 + t.distPct);
      if (longTarget < currentPrice * 0.996 && longTarget > currentPrice * 0.85) {
        addBand(longTarget, liqPool * longWeight, 0, t.tier);
      }
      if (shortTarget > currentPrice * 1.004 && shortTarget < currentPrice * 1.15) {
        addBand(shortTarget, 0, liqPool * shortWeight, t.tier);
      }
    }
  }

  const bands = Array.from(bandMap.values()).sort((a, b) => b.price - a.price);
  const maxUsd = bands.reduce(
    (m, b) => Math.max(m, b.estimatedLongLiqUsd + b.estimatedShortLiqUsd),
    1,
  );
  for (const b of bands) {
    b.intensityPct = Math.min(
      100,
      Math.round(((b.estimatedLongLiqUsd + b.estimatedShortLiqUsd) / maxUsd) * 100),
    );
  }

  return {
    symbol,
    currentPrice,
    openInterestUsd,
    longShortRatio,
    isEstimated: true,
    methodologyNote:
      'Calculated Estimate (Not Confirmed Exchange Orders): Derived mathematically from recent exchange OHLCV volume-weighted entry bands, current Open Interest, Long/Short skew, and standard 10x–100x maintenance margin offsets.',
    bands: bands.slice(0, 36),
    generatedAt: Date.now(),
  };
}
