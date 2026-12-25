// Seeded 2D gradient noise and the layered forms the terrain is built from.
import { createRandom } from './random.js';

export function createNoise(seed) {
  const random = createRandom(seed);
  const order = Array.from({ length: 256 }, (_, i) => i);
  for (let i = 255; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  const table = new Uint8Array(512);
  const gradX = new Float32Array(256), gradZ = new Float32Array(256);
  for (let i = 0; i < 512; i++) table[i] = order[i & 255];
  for (let i = 0; i < 256; i++) {
    const a = (i / 256) * Math.PI * 2;
    gradX[i] = Math.cos(a);
    gradZ[i] = Math.sin(a);
  }

  /** Smooth noise, about -1..1. */
  function noise(x, z) {
    const xi = Math.floor(x), zi = Math.floor(z);
    const fx = x - xi, fz = z - zi;
    const X = xi & 255, Z = zi & 255;
    const u = fx * fx * fx * (fx * (fx * 6 - 15) + 10);
    const v = fz * fz * fz * (fz * (fz * 6 - 15) + 10);
    const a = table[table[X] + Z], b = table[table[X + 1] + Z];
    const c = table[table[X] + Z + 1], d = table[table[X + 1] + Z + 1];
    const na = gradX[a] * fx + gradZ[a] * fz;
    const nb = gradX[b] * (fx - 1) + gradZ[b] * fz;
    const nc = gradX[c] * fx + gradZ[c] * (fz - 1);
    const nd = gradX[d] * (fx - 1) + gradZ[d] * (fz - 1);
    const top = na + (nb - na) * u, bottom = nc + (nd - nc) * u;
    return (top + (bottom - top) * v) * 1.5;
  }

  /** Several octaves of noise: rolling hills. About -1..1. */
  function fbm(x, z, octaves) {
    let sum = 0, amplitude = 0.5, total = 0;
    for (let i = 0; i < octaves; i++) {
      sum += noise(x, z) * amplitude;
      total += amplitude;
      amplitude *= 0.5;
      const nx = x * 1.62 - z * 1.18 + 17.3;
      z = x * 1.18 + z * 1.62 - 9.1;
      x = nx;
    }
    return sum / total;
  }

  /** Noise folded into sharp crests: mountain ridges. About 0..1. */
  function ridged(x, z, octaves) {
    let sum = 0, amplitude = 0.5, total = 0, weight = 1;
    for (let i = 0; i < octaves; i++) {
      let n = 1 - Math.abs(noise(x, z));
      n *= n;
      sum += n * amplitude * weight;
      total += amplitude;
      weight = Math.min(1, n * 1.6);
      amplitude *= 0.5;
      const nx = x * 1.62 - z * 1.18 + 31.7;
      z = x * 1.18 + z * 1.62 + 4.9;
      x = nx;
    }
    return sum / total;
  }

  return { noise, fbm, ridged };
}
