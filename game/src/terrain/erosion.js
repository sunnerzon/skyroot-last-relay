// Rain that carves gullies and drops silt, turning noise into believable hills.
import { createRandom } from '../core/random.js';

const LIFETIME = 34, INERTIA = 0.08, CAPACITY = 3.2, MIN_SLOPE = 0.02;
const ERODE = 0.28, DEPOSIT = 0.22, EVAPORATE = 0.025, GRAVITY = 4;

/** Runs `drops` raindrops over a square height grid, changing it in place. */
export function erodeHeights(heights, stride, cellSize, drops, seed) {
  const random = createRandom(seed);
  const limit = stride - 3;
  for (let d = 0; d < drops; d++) {
    let x = 2 + random() * (limit - 3), z = 2 + random() * (limit - 3);
    let dirX = 0, dirZ = 0, speed = 1, water = 1, silt = 0;
    for (let life = 0; life < LIFETIME; life++) {
      const ix = Math.floor(x), iz = Math.floor(z);
      const fx = x - ix, fz = z - iz, at = iz * stride + ix;
      const a = heights[at], b = heights[at + 1], c = heights[at + stride], e = heights[at + stride + 1];
      const here = a * (1 - fx) * (1 - fz) + b * fx * (1 - fz) + c * (1 - fx) * fz + e * fx * fz;
      if (here < -2) break;
      const slopeX = ((b - a) * (1 - fz) + (e - c) * fz) / cellSize;
      const slopeZ = ((c - a) * (1 - fx) + (e - b) * fx) / cellSize;
      dirX = dirX * INERTIA - slopeX * (1 - INERTIA);
      dirZ = dirZ * INERTIA - slopeZ * (1 - INERTIA);
      const length = Math.hypot(dirX, dirZ);
      if (length < 1e-5) break;
      dirX /= length;
      dirZ /= length;
      x += dirX;
      z += dirZ;
      if (x < 2 || z < 2 || x > limit || z > limit) break;
      const nx = Math.floor(x), nz = Math.floor(z), gx = x - nx, gz = z - nz, next = nz * stride + nx;
      const there = heights[next] * (1 - gx) * (1 - gz) + heights[next + 1] * gx * (1 - gz)
        + heights[next + stride] * (1 - gx) * gz + heights[next + stride + 1] * gx * gz;
      const drop = here - there;
      const capacity = Math.max(drop / cellSize, MIN_SLOPE) * speed * water * CAPACITY;
      let change;
      if (drop < 0) change = Math.min(silt, -drop);
      else if (silt > capacity) change = (silt - capacity) * DEPOSIT;
      else change = -Math.min((capacity - silt) * ERODE, drop * 0.5);
      silt -= change;
      heights[at] += change * (1 - fx) * (1 - fz);
      heights[at + 1] += change * fx * (1 - fz);
      heights[at + stride] += change * (1 - fx) * fz;
      heights[at + stride + 1] += change * fx * fz;
      speed = Math.sqrt(Math.max(0.05, speed * speed + drop * GRAVITY / cellSize));
      water *= 1 - EVAPORATE;
    }
  }
}
