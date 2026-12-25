// Turns road polylines into smooth graded paths, levels the ground beneath
// them, and finds the stretches that need a bridge.
import { lerp, smoothstep, clamp } from '../core/math.js';

const SAMPLE_SPACING = 6;
const BRIDGE_CLEARANCE = 9;
const REACH = 30;
const JUNCTION = 8;

function sampleCurve(points) {
  const samples = [];
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[Math.max(0, i - 1)], p1 = points[i], p2 = points[i + 1], p3 = points[Math.min(points.length - 1, i + 2)];
    const steps = Math.max(2, Math.round(Math.hypot(p2[0] - p1[0], p2[1] - p1[1]) / SAMPLE_SPACING));
    for (let s = i === 0 ? 0 : 1; s <= steps; s++) {
      const t = s / steps, t2 = t * t, t3 = t2 * t;
      const blend = (k) => 0.5 * (2 * p1[k] + (p2[k] - p0[k]) * t
        + (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * t2 + (3 * p1[k] - p0[k] - 3 * p2[k] + p3[k]) * t3);
      samples.push({ x: blend(0), z: blend(1), height: 0, overWater: false });
    }
  }
  return samples;
}

/** Visits every grid vertex near the road with its distance and road height. */
function visitNearby(samples, stride, cellSize, origin, visit) {
  for (let i = 1; i < samples.length; i++) {
    const a = samples[i - 1], b = samples[i];
    const dx = b.x - a.x, dz = b.z - a.z, length2 = dx * dx + dz * dz || 1;
    const x0 = Math.max(0, Math.floor((Math.min(a.x, b.x) - REACH - origin) / cellSize));
    const x1 = Math.min(stride - 1, Math.ceil((Math.max(a.x, b.x) + REACH - origin) / cellSize));
    const z0 = Math.max(0, Math.floor((Math.min(a.z, b.z) - REACH - origin) / cellSize));
    const z1 = Math.min(stride - 1, Math.ceil((Math.max(a.z, b.z) + REACH - origin) / cellSize));
    for (let iz = z0; iz <= z1; iz++) {
      for (let ix = x0; ix <= x1; ix++) {
        const px = origin + ix * cellSize, pz = origin + iz * cellSize;
        const t = clamp(((px - a.x) * dx + (pz - a.z) * dz) / length2, 0, 1);
        const distance = Math.hypot(px - a.x - dx * t, pz - a.z - dz * t);
        if (distance < REACH) visit(iz * stride + ix, distance, lerp(a.height, b.height, t), a.overWater && b.overWater);
      }
    }
  }
}

/** A road that branches off an earlier one starts at that road's height. */
function joinHeights(start, earlier) {
  for (const { samples } of earlier) {
    for (const s of samples) if (Math.hypot(s.x - start.x, s.z - start.z) < JUNCTION) return s.height;
  }
  return start.height;
}

function findBridges(road) {
  const bridges = [];
  let run = null;
  road.samples.forEach((sample, i) => {
    if (sample.overWater && !run) run = { first: i };
    if (run && (!sample.overWater || i === road.samples.length - 1)) {
      const from = Math.max(0, run.first - 2), to = Math.min(road.samples.length - 1, i + 1);
      bridges.push({ width: road.width + 1, path: road.samples.slice(from, to + 1).map(({ x, z, height }) => ({ x, z, height })) });
      run = null;
    }
  });
  return bridges;
}

/** Levels `heights` along the routes and returns roads, bridges and reach. */
export function buildRoads(routes, heights, stride, cellSize, heightAt) {
  const origin = -((stride - 1) * cellSize) / 2;
  const roads = [];
  for (const route of routes) {
    const samples = sampleCurve(route.points);
    for (const s of samples) {
      const ground = heightAt(s.x, s.z);
      s.overWater = ground < 0.6;
      s.height = Math.max(ground, BRIDGE_CLEARANCE);
    }
    samples[0].height = joinHeights(samples[0], roads);
    for (let pass = 0; pass < 60; pass++) {
      for (let i = 1; i < samples.length - 1; i++) {
        samples[i].height = lerp(samples[i].height, (samples[i - 1].height + samples[i + 1].height) / 2, 0.85);
      }
    }
    roads.push({ id: route.id, width: route.width, samples });
  }

  const nearest = new Float32Array(stride * stride).fill(REACH);
  const target = new Float32Array(stride * stride);
  for (const road of roads) {
    visitNearby(road.samples, stride, cellSize, origin, (at, distance, height, overWater) => {
      if (overWater || distance >= nearest[at]) return;
      nearest[at] = distance;
      target[at] = height;
    });
  }
  for (let i = 0; i < nearest.length; i++) {
    if (nearest[i] < REACH) heights[i] = lerp(heights[i], target[i], smoothstep(REACH, 10, nearest[i]));
  }
  return { roads, bridges: roads.flatMap(findBridges) };
}

/** Distance (m, relative to the road edge) to the nearest road on a grid. */
export function buildRoadDistance(roads, stride, cellSize) {
  const origin = -((stride - 1) * cellSize) / 2;
  const field = new Float32Array(stride * stride).fill(REACH);
  for (const road of roads) {
    visitNearby(road.samples, stride, cellSize, origin, (at, distance, _height, overWater) => {
      if (!overWater) field[at] = Math.min(field[at], distance - road.width / 2);
    });
  }
  return field;
}
