// Which region a point belongs to, with soft irregular borders.
import { clamp } from '../core/math.js';

const CELLS = 128;
const BORDER_SHARPNESS = 9;

export function createRegionField(regions, size, noise) {
  const count = regions.length;
  const stride = CELLS + 1;
  const step = size / CELLS;
  const weights = new Float32Array(stride * stride * count);
  const scores = new Float32Array(count);

  for (let iz = 0; iz < stride; iz++) {
    for (let ix = 0; ix < stride; ix++) {
      const x0 = ix * step - size / 2, z0 = iz * step - size / 2;
      const x = x0 + noise.fbm(x0 / 520, z0 / 520, 3) * 190;
      const z = z0 + noise.fbm(x0 / 520 + 40, z0 / 520 - 40, 3) * 190;
      let best = -Infinity;
      regions.forEach((region, i) => {
        const dx = (x - region.centre[0]) / region.radius, dz = (z - region.centre[1]) / region.radius;
        scores[i] = -BORDER_SHARPNESS * (dx * dx + dz * dz);
        best = Math.max(best, scores[i]);
      });
      let sum = 0;
      for (let i = 0; i < count; i++) sum += scores[i] = Math.exp(scores[i] - best);
      const at = (iz * stride + ix) * count;
      for (let i = 0; i < count; i++) weights[at + i] = scores[i] / sum;
    }
  }

  /** Writes one weight per region into `out`; the weights add up to 1. */
  function weightsAt(x, z, out) {
    const gx = clamp((x + size / 2) / step, 0, CELLS - 0.001);
    const gz = clamp((z + size / 2) / step, 0, CELLS - 0.001);
    const ix = Math.floor(gx), iz = Math.floor(gz);
    const fx = gx - ix, fz = gz - iz;
    const a = (iz * stride + ix) * count, c = a + stride * count;
    const wa = (1 - fx) * (1 - fz), wb = fx * (1 - fz), wc = (1 - fx) * fz, wd = fx * fz;
    for (let i = 0; i < count; i++) {
      out[i] = weights[a + i] * wa + weights[a + count + i] * wb + weights[c + i] * wc + weights[c + count + i] * wd;
    }
    return out;
  }

  const scratch = new Float32Array(count);
  /** The region that dominates at a point. */
  function regionAt(x, z) {
    weightsAt(x, z, scratch);
    let best = 0;
    for (let i = 1; i < count; i++) if (scratch[i] > scratch[best]) best = i;
    return regions[best];
  }

  return { count, weightsAt, regionAt };
}
