import type { OhlcvCandle, OrderBookSnapshot } from '../../types/market';
import type {
  LiquidityConfig,
  LiquidityLevel,
  LiquiditySweep,
  SwingPoint,
} from '../../types/indicators';

export interface LiquidityAnalysisResult {
  swings: SwingPoint[];
  levels: LiquidityLevel[];
  sweeps: LiquiditySweep[];
}

export interface OrderBookWall {
  side: 'bid' | 'ask';
  price: number;
  size: number;
  notionalUsd: number;
  weight: number; // 0..1 relative to strongest visible level
}

export function detectConfirmedSwings(
  candles: OhlcvCandle[],
  swingLength: number,
): SwingPoint[] {
  const len = Math.max(2, Math.min(15, Math.round(swingLength)));
  const lastClosedIdx = candles.length - 2;
  if (lastClosedIdx < len * 2) return [];

  const swings: SwingPoint[] = [];

  for (let i = len; i <= lastClosedIdx - len; i++) {
    const center = candles[i];
    let isHigh = true;
    let isLow = true;
    let strictlyHigherOnLeftOrRight = false;
    let strictlyLowerOnLeftOrRight = false;

    for (let j = i - len; j <= i + len; j++) {
      if (j === i) continue;
      const nb = candles[j];
      if (nb.high > center.high) isHigh = false;
      if (nb.high < center.high) strictlyHigherOnLeftOrRight = true;
      if (nb.low < center.low) isLow = false;
      if (nb.low > center.low) strictlyLowerOnLeftOrRight = true;
      if (!isHigh && !isLow) break;
    }

    if (isHigh && strictlyHigherOnLeftOrRight) {
      swings.push({
        index: i,
        time: center.time,
        price: center.high,
        kind: 'high',
      });
    }
    if (isLow && strictlyLowerOnLeftOrRight) {
      swings.push({
        index: i,
        time: center.time,
        price: center.low,
        kind: 'low',
      });
    }
  }

  return swings;
}

export function calculateLiquidity(
  candles: OhlcvCandle[],
  config: LiquidityConfig,
): LiquidityAnalysisResult {
  if (!config.enabled || candles.length < 12) {
    return { swings: [], levels: [], sweeps: [] };
  }

  const swings = detectConfirmedSwings(candles, config.swingLength);
  const swingHighs = swings.filter((s) => s.kind === 'high');
  const swingLows = swings.filter((s) => s.kind === 'low');

  const tolRatio = Math.max(0.01, config.equalTolerancePct) / 100;
  const lastIdx = candles.length - 1;

  const levels: LiquidityLevel[] = [];
  const usedHighIndices = new Set<number>();
  const usedLowIndices = new Set<number>();

  // 1. Cluster Equal Highs (EQH -> Buy-Side Liquidity) & standalone major swing highs
  if (config.showEqualLevels) {
    for (let a = 0; a < swingHighs.length; a++) {
      if (usedHighIndices.has(a)) continue;
      const anchor = swingHighs[a];
      const cluster = [anchor];
      usedHighIndices.add(a);

      for (let b = a + 1; b < swingHighs.length; b++) {
        if (usedHighIndices.has(b)) continue;
        const cand = swingHighs[b];
        if (Math.abs(cand.price - anchor.price) / anchor.price <= tolRatio) {
          cluster.push(cand);
          usedHighIndices.add(b);
        }
      }

      if (cluster.length >= 2) {
        const avgPrice = cluster.reduce((sum, p) => sum + p.price, 0) / cluster.length;
        levels.push({
          id: `eqh-${cluster[0].time}`,
          type: 'eqh',
          side: 'buy-side',
          price: avgPrice,
          startIndex: cluster[0].index,
          endIndex: lastIdx,
          touches: cluster.length,
          swept: false,
          label: `EQH Buy-Side (${cluster.length}x)`,
          estimationTag: 'Chart Est.',
        });
      }
    }

    // 2. Cluster Equal Lows (EQL -> Sell-Side Liquidity)
    for (let a = 0; a < swingLows.length; a++) {
      if (usedLowIndices.has(a)) continue;
      const anchor = swingLows[a];
      const cluster = [anchor];
      usedLowIndices.add(a);

      for (let b = a + 1; b < swingLows.length; b++) {
        if (usedLowIndices.has(b)) continue;
        const cand = swingLows[b];
        if (Math.abs(cand.price - anchor.price) / anchor.price <= tolRatio) {
          cluster.push(cand);
          usedLowIndices.add(b);
        }
      }

      if (cluster.length >= 2) {
        const avgPrice = cluster.reduce((sum, p) => sum + p.price, 0) / cluster.length;
        levels.push({
          id: `eql-${cluster[0].time}`,
          type: 'eql',
          side: 'sell-side',
          price: avgPrice,
          startIndex: cluster[0].index,
          endIndex: lastIdx,
          touches: cluster.length,
          swept: false,
          label: `EQL Sell-Side (${cluster.length}x)`,
          estimationTag: 'Chart Est.',
        });
      }
    }
  }

  // Add recent unclustered swing highs and lows as resting liquidity pools
  const recentSwingsHigh = swingHighs.slice(-6);
  for (const s of recentSwingsHigh) {
    const alreadyNearEq = levels.some(
      (l) => l.side === 'buy-side' && Math.abs(l.price - s.price) / s.price <= tolRatio,
    );
    if (!alreadyNearEq) {
      levels.push({
        id: `sh-${s.time}`,
        type: 'swing-high',
        side: 'buy-side',
        price: s.price,
        startIndex: s.index,
        endIndex: lastIdx,
        touches: 1,
        swept: false,
        label: 'Buy-Side Liq',
        estimationTag: 'Chart Est.',
      });
    }
  }

  const recentSwingsLow = swingLows.slice(-6);
  for (const s of recentSwingsLow) {
    const alreadyNearEq = levels.some(
      (l) => l.side === 'sell-side' && Math.abs(l.price - s.price) / s.price <= tolRatio,
    );
    if (!alreadyNearEq) {
      levels.push({
        id: `sl-${s.time}`,
        type: 'swing-low',
        side: 'sell-side',
        price: s.price,
        startIndex: s.index,
        endIndex: lastIdx,
        touches: 1,
        swept: false,
        label: 'Sell-Side Liq',
        estimationTag: 'Chart Est.',
      });
    }
  }

  // 3. Detect Sweeps / Stop Hunts & Mitigations across bars after confirmation
  const sweeps: LiquiditySweep[] = [];
  const confirmationDelay = Math.max(2, Math.round(config.swingLength));

  for (const lvl of levels) {
    const checkFrom = Math.min(lastIdx, lvl.startIndex + confirmationDelay + 1);
    for (let j = checkFrom; j < candles.length; j++) {
      const bar = candles[j];
      if (lvl.side === 'buy-side') {
        if (bar.high > lvl.price) {
          if (bar.close <= lvl.price && config.showSweeps) {
            sweeps.push({
              id: `sweep-buy-${lvl.id}-${bar.time}`,
              index: j,
              time: bar.time,
              side: 'buy-side-sweep',
              levelPrice: lvl.price,
              wickExtreme: bar.high,
              closePrice: bar.close,
              provisional: j === lastIdx,
            });
            lvl.swept = true;
            lvl.endIndex = j;
            break;
          }
          if (bar.close > lvl.price) {
            lvl.swept = true;
            lvl.endIndex = j;
            break;
          }
        }
      } else {
        if (bar.low < lvl.price) {
          if (bar.close >= lvl.price && config.showSweeps) {
            sweeps.push({
              id: `sweep-sell-${lvl.id}-${bar.time}`,
              index: j,
              time: bar.time,
              side: 'sell-side-sweep',
              levelPrice: lvl.price,
              wickExtreme: bar.low,
              closePrice: bar.close,
              provisional: j === lastIdx,
            });
            lvl.swept = true;
            lvl.endIndex = j;
            break;
          }
          if (bar.close < lvl.price) {
            lvl.swept = true;
            lvl.endIndex = j;
            break;
          }
        }
      }
    }
  }

  // Sort active levels near the end and trim clutter to max 18 levels
  const trimmedLevels = levels.slice(-18);

  return {
    swings,
    levels: trimmedLevels,
    sweeps,
  };
}

export function aggregateOrderBookWalls(
  orderBook: OrderBookSnapshot | null,
  maxLevelsPerSide = 8,
): OrderBookWall[] {
  if (!orderBook) return [];
  const bids = [...orderBook.bids]
    .sort((a, b) => b.notionalUsd - a.notionalUsd)
    .slice(0, maxLevelsPerSide);
  const asks = [...orderBook.asks]
    .sort((a, b) => b.notionalUsd - a.notionalUsd)
    .slice(0, maxLevelsPerSide);

  const maxNotional = Math.max(
    1,
    ...bids.map((b) => b.notionalUsd),
    ...asks.map((a) => a.notionalUsd),
  );

  const walls: OrderBookWall[] = [
    ...bids.map((b) => ({
      side: 'bid' as const,
      price: b.price,
      size: b.size,
      notionalUsd: b.notionalUsd,
      weight: Math.min(1, b.notionalUsd / maxNotional),
    })),
    ...asks.map((a) => ({
      side: 'ask' as const,
      price: a.price,
      size: a.size,
      notionalUsd: a.notionalUsd,
      weight: Math.min(1, a.notionalUsd / maxNotional),
    })),
  ];

  return walls;
}
