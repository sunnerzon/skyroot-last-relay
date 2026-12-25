// Small numeric helpers shared by every system.
export const TAU = Math.PI * 2;

export const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);
export const lerp = (a, b, t) => a + (b - a) * t;

export function smoothstep(edge0, edge1, v) {
  const t = clamp((v - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

/** Frame-rate independent approach: `rate` is roughly 1 / seconds to settle. */
export const damp = (current, target, rate, dt) => target + (current - target) * Math.exp(-rate * dt);

export function wrapAngle(a) {
  a = (a + Math.PI) % TAU;
  return a < 0 ? a + Math.PI : a - Math.PI;
}

export const dampAngle = (current, target, rate, dt) =>
  current + wrapAngle(target - current) * (1 - Math.exp(-rate * dt));

export function approach(current, target, step) {
  return current < target ? Math.min(target, current + step) : Math.max(target, current - step);
}

/** Heading convention: yaw 0 faces north (-z), positive yaw turns west. */
export const headingX = (yaw) => -Math.sin(yaw);
export const headingZ = (yaw) => -Math.cos(yaw);
export const yawTowards = (dx, dz) => Math.atan2(-dx, -dz);

/** Shortest distance from a point to a polyline of [x, z] points. */
export function distanceToPolyline(x, z, points) {
  let best = Infinity;
  for (let i = 1; i < points.length; i++) {
    const [ax, az] = points[i - 1];
    const dx = points[i][0] - ax, dz = points[i][1] - az;
    const t = clamp(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1), 0, 1);
    best = Math.min(best, Math.hypot(x - ax - dx * t, z - az - dz * t));
  }
  return best;
}
