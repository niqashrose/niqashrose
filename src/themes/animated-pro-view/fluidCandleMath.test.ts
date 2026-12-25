import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildCandleBreakoutCluster,
  buildStartupCandleWave,
  buildTrailingCandle,
} from './fluidCandleMath';

test('buildCandleBreakoutCluster generates valid candlestick dimensions and rainbow hues', () => {
  const cluster = buildCandleBreakoutCluster(3, 0.1, 0.75, () => 0.5);
  assert.equal(cluster.length, 3);
  for (const c of cluster) {
    assert.ok(c.halfWidth > 0 && c.halfHeight > 0);
    assert.ok(c.topWick > 0 && c.bottomWick > 0);
    assert.ok(c.wickWidth > 0 && c.wickWidth < c.halfWidth);
    assert.ok(c.hue >= 0 && c.hue < 1);
    assert.ok(Math.abs(c.vy) >= 45);
  }
});

test('buildTrailingCandle scales and clamps velocity for smooth fluid integration', () => {
  const candle = buildTrailingCandle(0.8, -0.9, 1.42, 0.7, () => 0.3);
  assert.ok(candle.hue >= 0 && candle.hue < 1);
  assert.ok(Math.abs(candle.vx) <= 200);
  assert.ok(Math.abs(candle.vy) <= 200);
  assert.equal(candle.isBullish, false);
});

test('buildStartupCandleWave outputs bounded normalized coordinates across hero viewport', () => {
  const wave = buildStartupCandleWave(0.75);
  assert.equal(wave.length, 6);
  for (const item of wave) {
    assert.ok(item.x > 0 && item.x < 1);
    assert.ok(item.y > 0 && item.y < 1);
    assert.ok(item.halfHeight > item.halfWidth);
  }
});
