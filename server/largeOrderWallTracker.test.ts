import test from 'node:test';
import assert from 'node:assert/strict';
import {
  bucketizePrice,
  computeOrderBucketStep,
  LargeLimitOrderTracker,
} from './largeOrderWallTracker';

test('computeOrderBucketStep and bucketizePrice cluster nearby levels cleanly', () => {
  const btcStep = computeOrderBucketStep(50_000);
  assert.equal(btcStep, 20);
  assert.equal(bucketizePrice(49_996, btcStep), 50_000);
  assert.equal(bucketizePrice(50_008, btcStep), 50_000);
  assert.equal(bucketizePrice(50_019, btcStep), 50_020);
});

test('LargeLimitOrderTracker preserves placedAtMs for resting orders and immediately removes cancelled orders', () => {
  const tracker = new LargeLimitOrderTracker('BTC');
  const t0 = 1_700_000_000_000;

  // Poll 1: Two large Futures orders placed at t0 (one bid at 50000 across 2 exchanges, one ask at 50200)
  tracker.updateSnapshot({
    marketType: 'futures',
    midPrice: 50_100,
    responsiveExchangeCount: 2,
    nowMs: t0,
    levels: [
      { exchangeId: 'binance', exchange: 'Binance Futures', side: 'bid', price: 50_002, qtyBase: 10, usd: 500_020 },
      { exchangeId: 'okx', exchange: 'OKX Futures', side: 'bid', price: 49_998, qtyBase: 6, usd: 299_988 },
      { exchangeId: 'binance', exchange: 'Binance Futures', side: 'ask', price: 50_200, qtyBase: 4, usd: 200_800 },
    ],
  });

  const ordersAtT0 = tracker.getOrders('futures', 100_000);
  assert.equal(ordersAtT0.length, 2);
  const bidOrder = ordersAtT0.find((o) => o.side === 'bid');
  assert.ok(bidOrder);
  assert.equal(bidOrder.exchangeCount, 2);
  assert.equal(bidOrder.currentUsd, 800_008);
  assert.equal(bidOrder.placedAtMs, t0);

  // Poll 2 at t0 + 30s: Bid wall grows to $1.1M (placedAtMs MUST remain t0!), Ask at 50200 is CANCELLED, new Ask placed at 50300
  const t1 = t0 + 30_000;
  tracker.updateSnapshot({
    marketType: 'futures',
    midPrice: 50_100,
    responsiveExchangeCount: 2,
    nowMs: t1,
    levels: [
      { exchangeId: 'binance', exchange: 'Binance Futures', side: 'bid', price: 50_000, qtyBase: 22, usd: 1_100_000 },
      { exchangeId: 'bybit', exchange: 'Bybit Futures', side: 'ask', price: 50_300, qtyBase: 3, usd: 150_900 },
    ],
  });

  const ordersAtT1 = tracker.getOrders('futures', 100_000);
  assert.equal(ordersAtT1.length, 2);

  const updatedBid = ordersAtT1.find((o) => o.side === 'bid');
  assert.ok(updatedBid);
  assert.equal(updatedBid.placedAtMs, t0); // Original placement time preserved!
  assert.equal(updatedBid.currentUsd, 1_100_000);
  assert.equal(updatedBid.peakUsd, 1_100_000);

  const cancelledAsk = ordersAtT1.find((o) => o.bucketPrice === 50_200);
  assert.equal(cancelledAsk, undefined); // Cancelled order immediately vanished!

  const newAsk = ordersAtT1.find((o) => o.side === 'ask');
  assert.ok(newAsk);
  assert.equal(newAsk.placedAtMs, t1); // New order starts at t1!

  // Threshold filtering: 500k filter only returns the $1.1M bid wall
  const filtered500k = tracker.getOrders('futures', 500_000);
  assert.equal(filtered500k.length, 1);
  assert.equal(filtered500k[0].side, 'bid');
});
