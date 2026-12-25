import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildFibonacciSpherePoints,
  buildSphereNetworkEdges,
  rotateAndProjectPoint,
} from './web3MotionMath';

test('buildFibonacciSpherePoints returns unit-length 3D vectors', () => {
  const pts = buildFibonacciSpherePoints(64);
  assert.equal(pts.length, 64);
  for (const p of pts) {
    const len = Math.hypot(p.x, p.y, p.z);
    assert.ok(Math.abs(len - 1) < 1e-6);
  }
});

test('buildSphereNetworkEdges creates deterministic geodesic connections', () => {
  const pts = buildFibonacciSpherePoints(64);
  const edges = buildSphereNetworkEdges(pts, 0.56);
  assert.ok(edges.length > 80);
  for (const e of edges) {
    assert.ok(e.a >= 0 && e.a < pts.length);
    assert.ok(e.b > e.a && e.b < pts.length);
  }
});

test('rotateAndProjectPoint projects front vertices larger and brighter than back vertices', () => {
  const front = rotateAndProjectPoint({ x: 0, y: 0, z: 1 }, 0, 0, 200, 500, 300);
  const back = rotateAndProjectPoint({ x: 0, y: 0, z: -1 }, 0, 0, 200, 500, 300);
  assert.ok(front.scale > back.scale);
  assert.ok(front.alpha > back.alpha);
  assert.equal(Math.round(front.x), 500);
  assert.equal(Math.round(front.y), 300);
});
