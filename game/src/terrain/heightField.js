// The single source of truth for ground height. Rendering, collision, planting
// and the map all read from here, so what you see is what you stand on.
import { clamp, smoothstep } from '../core/math.js';
import { MACRO_CELL } from './terrainGenerator.js';
import { buildRoadDistance } from './roadNetwork.js';

/** Spacing of the finest terrain mesh, and of the surface grid. */
export const FINE_CELL = 2;
export const SURFACE_CELL = 4;

export function createHeightField({ size, noise, macro }) {
  const half = size / 2;
  const surfaceStride = size / SURFACE_CELL + 1;
  const roadDistance = buildRoadDistance(macro.roads, surfaceStride, SURFACE_CELL);
  const surfaceHeights = new Float32Array(surfaceStride * surfaceStride);

  function roadDistanceAt(x, z) {
    const gx = clamp((x + half) / SURFACE_CELL, 0, surfaceStride - 1.001);
    const gz = clamp((z + half) / SURFACE_CELL, 0, surfaceStride - 1.001);
    const ix = Math.floor(gx), iz = Math.floor(gz), fx = gx - ix, fz = gz - iz, at = iz * surfaceStride + ix;
    return (roadDistance[at] * (1 - fx) + roadDistance[at + 1] * fx) * (1 - fz)
      + (roadDistance[at + surfaceStride] * (1 - fx) + roadDistance[at + surfaceStride + 1] * fx) * fz;
  }

  /** Smooth spline through the macro grid plus small bumps. */
  function evaluate(x, z) {
    const { stride, heights, roughness } = macro;
    const gx = clamp((x + half) / MACRO_CELL, 1, stride - 2.001), gz = clamp((z + half) / MACRO_CELL, 1, stride - 2.001);
    const ix = Math.floor(gx), iz = Math.floor(gz), fx = gx - ix, fz = gz - iz;
    const x2 = fx * fx, x3 = x2 * fx, z2 = fz * fz, z3 = z2 * fz;
    const ax = (1 - 3 * fx + 3 * x2 - x3) / 6, bx = (4 - 6 * x2 + 3 * x3) / 6, cx = (1 + 3 * fx + 3 * x2 - 3 * x3) / 6, dx = x3 / 6;
    const az = (1 - 3 * fz + 3 * z2 - z3) / 6, bz = (4 - 6 * z2 + 3 * z3) / 6, cz = (1 + 3 * fz + 3 * z2 - 3 * z3) / 6, dz = z3 / 6;
    let at = (iz - 1) * stride + ix;
    const row = (i) => heights[i - 1] * ax + heights[i] * bx + heights[i + 1] * cx + heights[i + 2] * dx;
    const smooth = row(at) * az + row(at + stride) * bz + row(at + stride * 2) * cz + row(at + stride * 3) * dz;
    at += stride;
    const rough = (roughness[at] * (1 - fx) + roughness[at + 1] * fx) * (1 - fz)
      + (roughness[at + stride] * (1 - fx) + roughness[at + stride + 1] * fx) * fz;
    const bumps = noise.noise(x / 37, z / 37) * 0.75 + noise.noise(x / 15 + 50, z / 15) * 0.25;
    return smooth + bumps * rough * smoothstep(1, 12, roadDistanceAt(x, z));
  }

  /** Fills one slice of the surface grid; call with 0..surfaceStride-1. */
  function prepareRow(iz) {
    const z = iz * SURFACE_CELL - half;
    for (let ix = 0; ix < surfaceStride; ix++) surfaceHeights[iz * surfaceStride + ix] = evaluate(ix * SURFACE_CELL - half, z);
  }

  /** Height of a vertex of the finest mesh, by integer grid position. */
  function vertexHeight(ix, iz) {
    if (((ix | iz) & 1) === 0 && ix >= 0 && iz >= 0 && ix < surfaceStride * 2 - 1 && iz < surfaceStride * 2 - 1) {
      return surfaceHeights[(iz >> 1) * surfaceStride + (ix >> 1)];
    }
    return evaluate(ix * FINE_CELL - half, iz * FINE_CELL - half);
  }

  /** Exact height of the finest terrain mesh, triangle for triangle. */
  function groundHeight(x, z) {
    const gx = (x + half) / FINE_CELL, gz = (z + half) / FINE_CELL;
    const ix = Math.floor(gx), iz = Math.floor(gz), fx = gx - ix, fz = gz - iz;
    const b = vertexHeight(ix + 1, iz), c = vertexHeight(ix, iz + 1);
    if (fx + fz <= 1) {
      const a = vertexHeight(ix, iz);
      return a + (b - a) * fx + (c - a) * fz;
    }
    const d = vertexHeight(ix + 1, iz + 1);
    return d + (c - d) * (1 - fx) + (b - d) * (1 - fz);
  }

  /** Ground normal, averaged over a step so feet do not chatter. */
  function groundNormal(x, z, out, reach = 1.2) {
    const dx = groundHeight(x - reach, z) - groundHeight(x + reach, z);
    const dz = groundHeight(x, z - reach) - groundHeight(x, z + reach);
    return out.set(dx, reach * 2, dz).normalize();
  }

  /** Cheap height from the 4 m grid, for planting and distant checks. */
  function surfaceHeight(x, z) {
    const gx = clamp((x + half) / SURFACE_CELL, 0, surfaceStride - 1.001);
    const gz = clamp((z + half) / SURFACE_CELL, 0, surfaceStride - 1.001);
    const ix = Math.floor(gx), iz = Math.floor(gz), fx = gx - ix, fz = gz - iz, at = iz * surfaceStride + ix;
    return (surfaceHeights[at] * (1 - fx) + surfaceHeights[at + 1] * fx) * (1 - fz)
      + (surfaceHeights[at + surfaceStride] * (1 - fx) + surfaceHeights[at + surfaceStride + 1] * fx) * fz;
  }

  function waterLevel(x, z) {
    for (const lake of macro.lakes) {
      if (lake.level > 0 && Math.hypot(x - lake.x, z - lake.z) < lake.radius) return lake.level;
    }
    return 0;
  }

  return {
    size, surfaceStride, surfaceHeights, roadDistance,
    lakes: macro.lakes, roads: macro.roads, bridges: macro.bridges,
    prepareRow, vertexHeight, groundHeight, groundNormal, surfaceHeight, roadDistanceAt, waterLevel,
  };
}
