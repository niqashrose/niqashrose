import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeFramingForAspect,
  createInitialCandles,
  pushNextCandle,
} from './heroBotTelemetry';

test('createInitialCandles creates valid OHLC invariants', () => {
  const candles = createInitialCandles(48, 52, 7);
  assert.equal(candles.length, 48);
  for (const c of candles) {
    assert.ok(c.high >= Math.max(c.open, c.close));
    assert.ok(c.low <= Math.min(c.open, c.close));
    assert.ok(c.vol > 0 && c.vol <= 1);
  }
});

test('pushNextCandle appends and caps candle buffer', () => {
  const candles = createInitialCandles(52, 50, 3);
  const prevLastClose = candles[candles.length - 1].close;
  pushNextCandle(candles, 52);
  assert.equal(candles.length, 52);
  assert.equal(candles[candles.length - 1].open, prevLastClose);
});

test('computeFramingForAspect increases pull-back distance for narrow mobile viewports', () => {
  const desktop = computeFramingForAspect(1.74);
  const mobile = computeFramingForAspect(0.8);
  assert.ok(mobile.distance > desktop.distance);
  assert.equal(desktop.fov, 35);
  assert.ok(desktop.centerX < mobile.centerX);
  const halfWidthDesktop = desktop.distance * Math.tan((desktop.fov * Math.PI) / 360) * 1.74;
  assert.ok(halfWidthDesktop >= 2.8);
});
