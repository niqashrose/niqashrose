import test from 'node:test';
import assert from 'node:assert/strict';
import {
  PRISM_SPECTRUM_STOPS,
  advanceSpectrumHue,
  buildLaserBlastRays,
  buildPrismSparks,
  computeLaserBeamEndpoints,
  computePerpNormal,
  normalizeHue,
} from './servicesRainbowMath';

test('normalizeHue keeps arbitrary angles inside [0, 360)', () => {
  assert.equal(normalizeHue(370), 10);
  assert.equal(normalizeHue(-45), 315);
  assert.equal(normalizeHue(0), 0);
});

test('advanceSpectrumHue advances bounded rainbow step across pointer travel', () => {
  const nextSlow = advanceSpectrumHue(100, 1);
  const nextFast = advanceSpectrumHue(100, 1000);
  assert.ok(nextSlow > 100 && nextSlow <= 101);
  assert.equal(nextFast, 128);
});

test('computePerpNormal returns orthogonal unit vector and safe zero fallback', () => {
  const fallback = computePerpNormal(0, 0);
  assert.deepEqual(fallback, { nx: 0, ny: -1 });

  const n = computePerpNormal(3, 4);
  assert.ok(Math.abs(Math.hypot(n.nx, n.ny) - 1) < 1e-6);
  assert.ok(Math.abs(n.nx * 3 + n.ny * 4) < 1e-6);
});

test('buildPrismSparks produces distinct rainbow-spread bounded streaking sparks', () => {
  const sparks = buildPrismSparks(200, 150, 40, -20, 45, 1000, 10);
  assert.equal(sparks.length, 10);
  assert.equal(PRISM_SPECTRUM_STOPS.length, 5);
  for (const sp of sparks) {
    assert.ok(sp.hue >= 0 && sp.hue < 360);
    assert.ok(sp.life >= 440 && sp.life <= 700);
    assert.ok(sp.radius >= 1.2);
    assert.equal(sp.prevX, sp.x);
    assert.equal(sp.prevY, sp.y);
  }
});

test('buildLaserBlastRays generates compact full-spectrum 360-degree mini laser bursts', () => {
  const rays = buildLaserBlastRays(720, 420, 30, 1000, 20, 1700);
  assert.equal(rays.length, 20);
  const hues = rays.map((r) => r.hue);
  const minHue = Math.min(...hues);
  const maxHue = Math.max(...hues);
  assert.ok(maxHue - minHue > 220);
  for (const ray of rays) {
    assert.ok(ray.maxLength >= 90 && ray.maxLength <= 265);
    assert.ok(ray.thickness >= 1.15 && ray.thickness <= 2.2);
    assert.ok(ray.durationMs >= 680 && ray.durationMs <= 1000);
  }
});

test('computeLaserBeamEndpoints expands head ahead of trailing tail along ray angle', () => {
  const ray = { originX: 100, originY: 100, angle: 0, maxLength: 500 };
  const start = computeLaserBeamEndpoints(ray, 0);
  const mid = computeLaserBeamEndpoints(ray, 0.5);
  const end = computeLaserBeamEndpoints(ray, 1);

  assert.equal(start.x0, 100);
  assert.equal(start.x1, 100);
  assert.ok(mid.x1 > mid.x0 && mid.x0 > 100);
  assert.ok(end.x1 > mid.x1);
  assert.ok(Math.abs(end.x1 - 600) < 1e-6);
});
