import type {
  DataViewCandle,
  DataViewFootprintCandle,
  DataViewFootprintLevel,
} from '../src/types/dataView.ts';

export function timeframeToSeconds(tf: string): number {
  switch (tf) {
    case '1m':
      return 60;
    case '3m':
      return 180;
    case '5m':
      return 300;
    case '15m':
      return 900;
    case '30m':
      return 1800;
    case '1h':
      return 3600;
    case '4h':
      return 14400;
    case '1d':
      return 86400;
    default:
      return 60;
  }
}

export function normalizeTradeVolume(
  rawQty: number,
  price: number,
  contractSize = 1,
): { baseQty: number; usdValue: number } {
  const safeQty = Number.isFinite(rawQty) && rawQty > 0 ? rawQty : 0;
  const safePrice = Number.isFinite(price) && price > 0 ? price : 0;
  const safeMult = Number.isFinite(contractSize) && contractSize > 0 ? contractSize : 1;
  const baseQty = safeQty * safeMult;
  return {
    baseQty,
    usdValue: baseQty * safePrice,
  };
}

export function computeOrderFlowDelta(buyVol: number, sellVol: number): {
  delta: number;
  totalVol: number;
  buyPct: number;
  sellPct: number;
  imbalanceRatio: number;
} {
  const b = Number.isFinite(buyVol) && buyVol > 0 ? buyVol : 0;
  const s = Number.isFinite(sellVol) && sellVol > 0 ? sellVol : 0;
  const totalVol = b + s;
  const delta = b - s;
  const buyPct = totalVol > 0 ? (b / totalVol) * 100 : 50;
  const sellPct = totalVol > 0 ? (s / totalVol) * 100 : 50;
  const imbalanceRatio = totalVol > 0 ? delta / totalVol : 0;
  return { delta, totalVol, buyPct, sellPct, imbalanceRatio };
}

export function computeCvdSeries(candles: DataViewCandle[]): DataViewCandle[] {
  let running = 0;
  let hasAnyDelta = false;
  return candles.map((c) => {
    if (c.delta !== null && Number.isFinite(c.delta)) {
      hasAnyDelta = true;
      running += c.delta;
      return { ...c, cvd: Number(running.toFixed(6)) };
    }
    return { ...c, cvd: hasAnyDelta ? Number(running.toFixed(6)) : null };
  });
}

export function computeAdaptivePriceStep(referencePrice: number): number {
  if (!Number.isFinite(referencePrice) || referencePrice <= 0) return 1;
  // Target ~0.045% bucket width so ~30-55 price rows span active range cleanly
  const raw = referencePrice * 0.00045;
  const pow10 = Math.pow(10, Math.floor(Math.log10(raw)));
  const norm = raw / pow10;
  let nice = 1;
  if (norm >= 7.5) nice = 10;
  else if (norm >= 3.5) nice = 5;
  else if (norm >= 1.75) nice = 2;
  else nice = 1;
  return Number((nice * pow10).toPrecision(6));
}

export function quantizePriceLevel(price: number, step: number): number {
  if (!Number.isFinite(price) || !Number.isFinite(step) || step <= 0) return price;
  const rounded = Math.round(price / step) * step;
  return Number(rounded.toPrecision(10));
}

export function finalizeFootprintCandle(
  time: number,
  open: number,
  high: number,
  low: number,
  close: number,
  step: number,
  buckets: Map<number, { bidVol: number; askVol: number }>,
  imbalanceRatio = 2.6,
): DataViewFootprintCandle {
  const prices = Array.from(buckets.keys()).sort((a, b) => a - b);
  let pocPrice: number | null = null;
  let pocMaxVol = -1;
  let totalBuyVol = 0;
  let totalSellVol = 0;

  const levels: DataViewFootprintLevel[] = prices.map((price) => {
    const entry = buckets.get(price)!;
    const bidVol = entry.bidVol;
    const askVol = entry.askVol;
    const totalVol = bidVol + askVol;
    const delta = askVol - bidVol;
    totalBuyVol += askVol;
    totalSellVol += bidVol;
    if (totalVol > pocMaxVol) {
      pocMaxVol = totalVol;
      pocPrice = price;
    }
    return {
      price,
      bidVol,
      askVol,
      delta,
      totalVol,
      imbalance: null,
    };
  });

  // Diagonal footprint imbalance: compare ask[i] against bid[i-1], and bid[i] against ask[i+1]
  for (let i = 0; i < levels.length; i++) {
    const cur = levels[i];
    const lower = i > 0 ? levels[i - 1] : null;
    const upper = i < levels.length - 1 ? levels[i + 1] : null;
    const buyDiag =
      lower && cur.askVol > 0 && (lower.bidVol === 0 ? cur.askVol > 0.01 : cur.askVol / lower.bidVol >= imbalanceRatio);
    const sellDiag =
      upper && cur.bidVol > 0 && (upper.askVol === 0 ? cur.bidVol > 0.01 : cur.bidVol / upper.askVol >= imbalanceRatio);

    if (buyDiag && !sellDiag) cur.imbalance = 'buy';
    else if (sellDiag && !buyDiag) cur.imbalance = 'sell';
  }

  // Count stacked imbalances (>= 3 consecutive diagonal imbalances in same direction)
  let stackedBuyImbalances = 0;
  let stackedSellImbalances = 0;
  let runBuy = 0;
  let runSell = 0;
  for (const lvl of levels) {
    if (lvl.imbalance === 'buy') {
      runBuy += 1;
      runSell = 0;
      if (runBuy === 3) stackedBuyImbalances += 1;
    } else if (lvl.imbalance === 'sell') {
      runSell += 1;
      runBuy = 0;
      if (runSell === 3) stackedSellImbalances += 1;
    } else {
      runBuy = 0;
      runSell = 0;
    }
  }

  return {
    time,
    open,
    high,
    low,
    close,
    step,
    pocPrice,
    totalBuyVol,
    totalSellVol,
    delta: totalBuyVol - totalSellVol,
    stackedBuyImbalances,
    stackedSellImbalances,
    levels,
  };
}
