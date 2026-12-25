export interface Vec3 {
  x: number;
  y: number;
  z: number;
}

export interface SphereEdge {
  a: number;
  b: number;
}

export interface ProjectedPoint {
  x: number;
  y: number;
  z: number;
  scale: number;
  alpha: number;
}

/**
 * Generates evenly distributed points on a unit sphere via the Fibonacci lattice.
 */
export function buildFibonacciSpherePoints(count: number): Vec3[] {
  const safeCount = Math.max(8, Math.floor(count));
  const points: Vec3[] = [];
  const goldenAngle = Math.PI * (3 - Math.sqrt(5));

  for (let i = 0; i < safeCount; i++) {
    const y = 1 - (i / (safeCount - 1)) * 2;
    const radius = Math.sqrt(Math.max(0, 1 - y * y));
    const theta = goldenAngle * i;
    points.push({
      x: Math.cos(theta) * radius,
      y,
      z: Math.sin(theta) * radius,
    });
  }
  return points;
}

/**
 * Connects nearby unit-sphere vertices so they form a crisp geodesic network lattice.
 */
export function buildSphereNetworkEdges(points: Vec3[], maxDist = 0.56): SphereEdge[] {
  const edges: SphereEdge[] = [];
  const maxDistSq = maxDist * maxDist;

  for (let i = 0; i < points.length; i++) {
    const p1 = points[i];
    for (let j = i + 1; j < points.length; j++) {
      const p2 = points[j];
      const dx = p1.x - p2.x;
      const dy = p1.y - p2.y;
      const dz = p1.z - p2.z;
      if (dx * dx + dy * dy + dz * dz <= maxDistSq) {
        edges.push({ a: i, b: j });
      }
    }
  }
  return edges;
}

/**
 * Rotates a 3D point around Y then X and projects it to 2D canvas space.
 */
export function rotateAndProjectPoint(
  point: Vec3,
  rotX: number,
  rotY: number,
  radius: number,
  centerX: number,
  centerY: number,
  fov = 4.2,
): ProjectedPoint {
  const cosY = Math.cos(rotY);
  const sinY = Math.sin(rotY);
  const x1 = point.x * cosY - point.z * sinY;
  const z1 = point.x * sinY + point.z * cosY;

  const cosX = Math.cos(rotX);
  const sinX = Math.sin(rotX);
  const y2 = point.y * cosX - z1 * sinX;
  const z2 = point.y * sinX + z1 * cosX;

  const persp = fov / Math.max(1.2, fov - z2);
  const scale = Math.max(0.35, persp);
  const alpha = Math.max(0.14, Math.min(1, (z2 + 1.15) / 2.15));

  return {
    x: centerX + x1 * radius * persp,
    y: centerY + y2 * radius * persp,
    z: z2,
    scale,
    alpha,
  };
}
