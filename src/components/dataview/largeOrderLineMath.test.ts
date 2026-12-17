import assert from 'node:assert/strict';
import test from 'node:test';
import {
  computeOrderLineThickness,
  findOrderStartX,
  formatThresholdLabel,
  hitTestOrderLine,
  LARGE_ORDER_THRESHOLD_OPTIONS,
  type DrawnOrderLineHitbox,
} from './largeOrderLineMath';
import type { LargeLimitOrderLine } from '../../types/market';

function makeSampleOrder(overrides: Partial<LargeLimitOrderLine> = {}): LargeLimitOrderLine {
  return {
    id: 'futures:bid:95000',
    symbol: 'BTC',
    marketType: 'futures',
    side: 'bid',
    price: 95000,
    bucketPrice: 95000,
    currentUsd: 450_000,
    initialUsd: 450_000,
    peakUsd: 450_000,
    qtyBase: 4.7368,
    placedAtMs: 1_700_000_120_000,
    lastSeenAtMs: 1_700_000_180_000,
    exchangeCount: 2,
    exchanges: [
      { exchangeId: 'binance', exchange: 'Binance Futures', usd: 300_000, qtyBase: 3.15, price: 95000 },
      { exchangeId: 'bybit', exchange: 'Bybit Futures', usd: 150_000, qtyBase: 1.58, price: 95000 },
    ],
    ...overrides,
  };
}

test('LARGE_ORDER_THRESHOLD_OPTIONS exposes all 11 requested thresholds from 5k to 20m', () => {
  assert.deepEqual(
    LARGE_ORDER_THRESHOLD_OPTIONS.map((o) => o.label),
    ['5k', '10k', '20k', '50k', '100k', '200k', '500k', '1m', '5m', '10m', '20m'],
  );
  assert.equal(formatThresholdLabel(5_000), '5k');
  assert.equal(formatThresholdLabel(20_000_000), '20m');
});

test('computeOrderLineThickness grows smoothly with order size and clamps cleanly', () => {
  const atThreshold = computeOrderLineThickness(100_000, 100_000);
  const medium = computeOrderLineThickness(500_000, 100_000);
  const whale = computeOrderLineThickness(10_000_000, 100_000);
  const megaWhale = computeOrderLineThickness(250_000_000, 100_000);

  assert.ok(atThreshold >= 2.2 && atThreshold <= 2.6);
  assert.ok(medium > atThreshold);
  assert.ok(whale > medium);
  assert.ok(megaWhale <= 7.2);
});

test('findOrderStartX anchors line at exact candle where order was placed (seconds or ms)', () => {
  // 5 candles spaced 60s apart (in unix seconds)
  const timesSec = [1_700_000_000, 1_700_000_060, 1_700_000_120, 1_700_000_180, 1_700_000_240];
  const padLeft = 10;
  const slotW = 20;
  const plotW = 100;

  // Placed during candle index 2 (1_700_000_120s..1_700_000_180s)
  const xMid = findOrderStartX({
    placedAtMs: 1_700_000_135_000,
    visibleCandleTimes: timesSec,
    padLeft,
    slotW,
    plotW,
  });
  assert.equal(xMid, padLeft + 2.5 * slotW);

  // Placed before first visible candle -> clamps to padLeft
  const xBefore = findOrderStartX({
    placedAtMs: 1_699_999_000_000,
    visibleCandleTimes: timesSec,
    padLeft,
    slotW,
    plotW,
  });
  assert.equal(xBefore, padLeft);
});

test('hitTestOrderLine selects closest line and ignores out-of-range clicks', () => {
  const lineA: DrawnOrderLineHitbox = {
    order: makeSampleOrder({ id: 'futures:bid:95000', price: 95000 }),
    y: 120,
    startX: 150,
    endX: 600,
    thickness: 4,
    labelEndX: 660,
  };
  const lineB: DrawnOrderLineHitbox = {
    order: makeSampleOrder({ id: 'spot:ask:95100', marketType: 'spot', side: 'ask', price: 95100 }),
    y: 126,
    startX: 100,
    endX: 600,
    thickness: 5,
    labelEndX: 660,
  };

  // Click near lineA (y=121) -> picks lineA
  assert.equal(hitTestOrderLine(300, 121, [lineA, lineB])?.order.id, 'futures:bid:95000');

  // Click near lineB (y=127) -> picks lineB
  assert.equal(hitTestOrderLine(300, 127, [lineA, lineB])?.order.id, 'spot:ask:95100');

  // Click left of lineA's startX (x=120) -> only lineB matches
  assert.equal(hitTestOrderLine(120, 121, [lineA, lineB])?.order.id, 'spot:ask:95100');

  // Click on right-edge label pill -> still matches
  assert.equal(hitTestOrderLine(640, 120, [lineA, lineB])?.order.id, 'futures:bid:95000');

  // Click far away -> null
  assert.equal(hitTestOrderLine(300, 200, [lineA, lineB]), null);
});
