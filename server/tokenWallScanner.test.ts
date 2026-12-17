import test from 'node:test';
import assert from 'node:assert/strict';
import {
  aggregateOrderBookUsd,
  aggregateTradeVolumeUsd,
  summarizeMarketWalls,
  StickyFutures1hAlertTracker,
} from './tokenWallScanner';

test('aggregateTradeVolumeUsd sums executed buy and sell volume in USD', () => {
  const res = aggregateTradeVolumeUsd([
    { side: 'buy', usd: 12000, price: 48000 },
    { side: 'sell', usd: 8000, price: 47990 },
    { side: 'buy', usd: 3000, price: 48010 },
    { side: 'sell', usd: -50, price: 48000 }, // invalid ignored
  ]);
  assert.equal(res.buyVolUsd, 15000);
  assert.equal(res.sellVolUsd, 8000);
  assert.equal(res.lastPrice, 48000);
});

test('aggregateOrderBookUsd computes USD walls with contract multiplier and ignores far spoof walls', () => {
  const bids = [
    { price: 100, qty: 10 }, // $1,000 * mult
    { price: 99, qty: 20 },  // $1,980 * mult
    { price: 40, qty: 9999 }, // Far outside ±12% band -> ignored
  ];
  const asks = [
    { price: 100.5, qty: 10 }, // $1,005 * mult
    { price: 102, qty: 5 },    // $510 * mult
    { price: 250, qty: 5000 }, // Far outside ±12% band -> ignored
  ];

  const res = aggregateOrderBookUsd(bids, asks, 2, 0.12);
  assert.equal(res.bidWallUsd, (1000 + 1980) * 2);
  assert.equal(res.askWallUsd, (1005 + 510) * 2);
  assert.equal(res.midPrice, 100.25);
});

test('summarizeMarketWalls aggregates cross-exchange Long/Buy vs Short/Sell walls accurately', () => {
  const summary = summarizeMarketWalls([
    {
      exchangeId: 'binance',
      exchange: 'Binance Futures',
      marketType: 'futures',
      pair: 'BTC/USDT PERP',
      bidWallUsd: 6000,
      askWallUsd: 4000,
      totalWallUsd: 10000,
      bidPct: 60,
      askPct: 40,
      midPrice: 70000,
      longShortRatio: 1.5,
    },
    {
      exchangeId: 'bybit',
      exchange: 'Bybit Futures',
      marketType: 'futures',
      pair: 'BTC/USDT PERP',
      bidWallUsd: 4000,
      askWallUsd: 6000,
      totalWallUsd: 10000,
      bidPct: 40,
      askPct: 60,
      midPrice: 70005,
      longShortRatio: 1.1,
    },
    {
      exchangeId: 'okx',
      exchange: 'OKX Futures',
      marketType: 'futures',
      pair: 'BTC/USDT PERP',
      bidWallUsd: 3000,
      askWallUsd: 2000,
      totalWallUsd: 5000,
      bidPct: 60,
      askPct: 40,
      midPrice: 70002,
      longShortRatio: null,
    },
  ]);

  assert.equal(summary.exchangeCount, 3);
  assert.equal(summary.longBuyUsd, 13000);
  assert.equal(summary.shortSellUsd, 12000);
  assert.equal(summary.totalUsd, 25000);
  assert.equal(summary.longBuyPct, 52);
  assert.equal(summary.shortSellPct, 48);
  assert.equal(summary.dominantSide, 'buy');
  assert.equal(summary.avgLongShortRatio, 1.3);
});

test('StickyFutures1hAlertTracker triggers at >= +15% / <= -15% and persists for 1 full hour after pullback', () => {
  const tracker = new StickyFutures1hAlertTracker(15, 60 * 60 * 1000);
  const t0 = 1_700_000_000_000;

  // Trigger one bullish (+17.5%) and one bearish (-16.2%), ignore +8.4%
  const r1 = tracker.ingest(
    [
      {
        id: 'binance:futures:ALPHAUSDT',
        symbol: 'ALPHA',
        pair: 'ALPHAUSDT',
        exchangeId: 'binance',
        exchange: 'Binance',
        change1hPct: 17.5,
        lastPrice: 0.42,
      },
      {
        id: 'bybit:futures:BETAUSDT',
        symbol: 'BETA',
        pair: 'BETAUSDT',
        exchangeId: 'bybit',
        exchange: 'Bybit',
        change1hPct: -16.2,
        lastPrice: 1.15,
      },
      {
        id: 'binance:futures:BTCUSDT',
        symbol: 'BTC',
        pair: 'BTCUSDT',
        exchangeId: 'binance',
        exchange: 'Binance',
        change1hPct: 8.4,
        lastPrice: 70000,
      },
    ],
    t0,
  );

  assert.equal(r1.length, 2);
  assert.equal(r1[0].symbol, 'ALPHA');
  assert.equal(r1[0].direction, 'bullish');
  assert.equal(r1[1].symbol, 'BETA');
  assert.equal(r1[1].direction, 'bearish');

  // 30 minutes later, ALPHA cools down to +9.1% -> MUST still remain active & blinking!
  const t30m = t0 + 30 * 60 * 1000;
  const r2 = tracker.ingest(
    [
      {
        id: 'binance:futures:ALPHAUSDT',
        symbol: 'ALPHA',
        pair: 'ALPHAUSDT',
        exchangeId: 'binance',
        exchange: 'Binance',
        change1hPct: 9.1,
        lastPrice: 0.39,
      },
    ],
    t30m,
  );
  const alpha30 = r2.find((a) => a.symbol === 'ALPHA');
  assert.ok(alpha30);
  assert.equal(alpha30.direction, 'bullish');
  assert.equal(alpha30.currentChange1hPct, 9.1);
  assert.equal(alpha30.peakChange1hPct, 17.5);
  assert.equal(alpha30.remainingMs, 30 * 60 * 1000);

  // 61 minutes after trigger -> MUST expire automatically
  const t61m = t0 + 61 * 60 * 1000;
  const r3 = tracker.ingest([], t61m);
  assert.equal(r3.length, 0);
});
