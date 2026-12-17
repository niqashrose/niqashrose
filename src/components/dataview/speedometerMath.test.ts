import test from 'node:test';
import assert from 'node:assert/strict';
import {
  balancePctToAngle,
  change1hPctToAngle,
  formatCompactWallUsd,
  formatRemainingMinutes,
} from './speedometerMath';

test('change1hPctToAngle maps -15%..0%..+15% to -90..0..+90 deg with clamping', () => {
  assert.equal(change1hPctToAngle(0), 0);
  assert.equal(change1hPctToAngle(7.5), 45);
  assert.equal(change1hPctToAngle(15), 90);
  assert.equal(change1hPctToAngle(24), 90);
  assert.equal(change1hPctToAngle(-15), -90);
  assert.equal(change1hPctToAngle(-30), -90);
  assert.equal(change1hPctToAngle(null), 0);
});

test('balancePctToAngle maps 50% to center, >50% right (green), <50% left (red)', () => {
  assert.equal(balancePctToAngle(50), 0);
  assert.equal(balancePctToAngle(67.5), 45);
  assert.equal(balancePctToAngle(85), 90);
  assert.equal(balancePctToAngle(99), 90);
  assert.equal(balancePctToAngle(32.5), -45);
  assert.equal(balancePctToAngle(15), -90);
  assert.equal(balancePctToAngle(0), -90);
  assert.equal(balancePctToAngle(undefined), 0);
});

test('formatCompactWallUsd and formatRemainingMinutes format numbers cleanly', () => {
  assert.equal(formatCompactWallUsd(1_450_000_000), '$1.45B');
  assert.equal(formatCompactWallUsd(34_200_000), '$34.20M');
  assert.equal(formatCompactWallUsd(82_400), '$82.4K');
  assert.equal(formatCompactWallUsd(0), '$0');
  assert.equal(formatRemainingMinutes(45 * 60_000), '45m');
  assert.equal(formatRemainingMinutes(10_000), '1m');
});
