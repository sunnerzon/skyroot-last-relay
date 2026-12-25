// Builds the broad shape of the land (one height every 8 m) from theme data:
// coast, regions, mountains, rain erosion, lakes, landmark pads and roads.
import { clamp, distanceToPolyline, lerp, smoothstep } from '../core/math.js';
import { erodeHeights } from './erosion.js';
import { buildRoads } from './roadNetwork.js';

export const MACRO_CELL = 8;
const RAINDROPS = 90000;
const PLATEAU_LEDGE = 30;

/** > 0 on land, < 0 at sea, roughly in units of island radii. */
function coastAt(shape, noise, x, z) {
  const wx = x + noise.fbm(x / 430, z / 430, 4) * 150;
  const wz = z + noise.fbm(x / 430 + 70, z / 430 + 70, 4) * 150;
  let land = -1;
  for (const m of shape.landmasses) {
    const scale = Math.min(m.rx, m.rz) / 1300;
    const inside = (1 - Math.hypot((wx - m.x) / m.rx, (wz - m.z) / m.rz)) * scale;
    const gap = clamp(0.5 + (inside - land) / 0.24, 0, 1);
    land = lerp(land, inside, gap) + 0.06 * gap * (1 - gap);
  }
  for (const bay of shape.bays) {
    land -= bay.depth * smoothstep(bay.radius, 0, Math.hypot(wx - bay.x, wz - bay.z));
  }
  return land;
}

function regionHeight(t, noise, x, z) {
  let h = t.base + t.relief * noise.fbm(x / t.hillSize, z / t.hillSize, 5);
  if (t.ridge) h += t.ridge * (noise.ridged(x / t.ridgeSize + 9, z / t.ridgeSize, 5) - 0.35);
  if (t.terrace) {
    const level = h / t.stepHeight, floor = Math.floor(level), rise = level - floor;
    h = lerp(h, (floor + smoothstep(0.5, 0.82, rise) + rise * 0.08) * t.stepHeight, t.terrace);
  }
  return h;
}

function peakHeight(peak, noise, x, z) {
  const wobble = 1 + noise.fbm(x / 190, z / 190, 3) * 0.32;
  const d = Math.hypot(x - peak.x, z - peak.z) / peak.radius * wobble;
  if (d >= 1) return 0;
  const crest = 0.72 + 0.42 * noise.ridged(x / 260, z / 260, 4);
  let h = peak.height * Math.pow(1 - d, 1.55) * crest;
  if (peak.crater) h -= peak.crater * smoothstep(0.17, 0.05, d);
  return h;
}

function shapeLand(shape, regions, regionField, noise, stride) {
  const heights = new Float32Array(stride * stride);
  const roughness = new Float32Array(stride * stride);
  const weights = new Float32Array(regions.length);
  const origin = -shape.size / 2;
  for (let iz = 0; iz < stride; iz++) {
    for (let ix = 0; ix < stride; ix++) {
      const x = origin + ix * MACRO_CELL, z = origin + iz * MACRO_CELL, at = iz * stride + ix;
      const coast = coastAt(shape, noise, x, z);
      if (coast < 0) {
        heights[at] = shape.seaFloor * smoothstep(0, 0.34, -coast) - 1.5 * smoothstep(0, 0.02, -coast);
        roughness[at] = 0.4;
        continue;
      }
      regionField.weightsAt(x, z, weights);
      let height = 0, rough = 0, cliff = 0;
      regions.forEach((region, i) => {
        if (weights[i] < 0.004) return;
        height += weights[i] * regionHeight(region.terrain, noise, x, z);
        rough += weights[i] * region.terrain.roughness;
        cliff += weights[i] * region.terrain.cliff;
      });
      for (const peak of shape.peaks) height += peakHeight(peak, noise, x, z);
      for (const ridge of shape.ridges) {
        const d = distanceToPolyline(x, z, ridge.points) / ridge.width;
        if (d < 1) height += ridge.height * Math.pow(1 - d, 1.4) * (0.35 + noise.ridged(x / 240 + 5, z / 240, 4));
      }
      for (const valley of shape.valleys) {
        const d = distanceToPolyline(x, z, valley.points) / valley.width;
        if (d < 1) height = lerp(height, Math.min(height, valley.floor + height * 0.08), smoothstep(1, 0.25, d));
      }
      const ramp = lerp(0.2, 0.03, cliff);
      heights[at] = 2.6 * smoothstep(0, 0.016, coast) + (height - 2) * smoothstep(0.008, ramp, coast);
      roughness[at] = rough * smoothstep(0, 0.05, coast);
    }
  }
  return { heights, roughness };
}

function carveChannels(shape, heights, noise, stride) {
  const origin = -shape.size / 2;
  for (const channel of shape.channels) {
    for (let iz = 0; iz < stride; iz++) {
      for (let ix = 0; ix < stride; ix++) {
        const x = origin + ix * MACRO_CELL, z = origin + iz * MACRO_CELL, at = iz * stride + ix;
        const wx = x + noise.noise(x / 120, z / 120) * 26, wz = z + noise.noise(x / 120 + 8, z / 120) * 26;
        const d = distanceToPolyline(wx, wz, channel.points) / channel.width;
        if (d > 3.4) continue;
        const bank = lerp(channel.floor, 3, smoothstep(0.25, 0.95, d));
        heights[at] = Math.min(heights[at], lerp(bank, Math.max(heights[at], bank), smoothstep(0.7, 3.4, d)));
      }
    }
  }
}

/** Table-topped hills with stepped, cliff-edged sides. */
function raisePlateaus(shape, heights, noise, stride) {
  const origin = -shape.size / 2;
  for (const plateau of shape.plateaus) {
    const reach = plateau.radius + plateau.steps * PLATEAU_LEDGE + 20;
    for (let iz = 0; iz < stride; iz++) {
      for (let ix = 0; ix < stride; ix++) {
        const x = origin + ix * MACRO_CELL, z = origin + iz * MACRO_CELL, at = iz * stride + ix;
        const flat = Math.hypot(x - plateau.x, z - plateau.z);
        if (flat > reach) continue;
        const d = flat + noise.noise(x / 34 + 11, z / 34) * 7;
        let amount = 0;
        for (let k = 0; k < plateau.steps; k++) {
          const edge = plateau.radius + k * PLATEAU_LEDGE;
          amount += smoothstep(edge + 10, edge - 4, d) / plateau.steps;
        }
        heights[at] = Math.max(heights[at], lerp(heights[at], plateau.height, amount));
      }
    }
  }
}

function lowestShore(lake, heightAt) {
  let level = Infinity;
  for (let i = 0; i < 48; i++) {
    const a = (i / 48) * Math.PI * 2;
    level = Math.min(level, heightAt(lake.x + Math.cos(a) * lake.radius * 1.15, lake.z + Math.sin(a) * lake.radius * 1.15));
  }
  return Math.max(1, level - 1);
}

/** Digs one basin. Raised lakes get a full rim, apart from a notch where they spill over `outlet`. */
function digLake(lake, shape, heights, noise, stride, heightAt) {
  const origin = -shape.size / 2, reach = lake.radius * 2.1;
  const level = lake.level === null ? lowestShore(lake, heightAt) : lake.level;
  const raised = level > 0;
  for (let iz = 0; iz < stride; iz++) {
    for (let ix = 0; ix < stride; ix++) {
      const x = origin + ix * MACRO_CELL, z = origin + iz * MACRO_CELL, at = iz * stride + ix;
      const flat = Math.hypot(x - lake.x, z - lake.z);
      if (flat > reach) continue;
      if (lake.outlet && flat > lake.radius * 0.6 && distanceToPolyline(x, z, [[lake.x, lake.z], lake.outlet]) < 9) {
        heights[at] = Math.min(heights[at], level - 1.2);
        continue;
      }
      const d = flat * (1 + 0.28 * noise.noise(x / (lake.radius * 0.8) + 3, z / (lake.radius * 0.8)));
      if (d < lake.radius) {
        heights[at] = Math.min(heights[at], level + 1.4 - (lake.depth + 1.4) * (1 - (d / lake.radius) ** 2));
        continue;
      }
      // Beyond the plateau that holds it a raised lake must leave the cliffs alone.
      if (lake.outlet && heights[at] < level - 4) continue;
      const shore = level + 1.4 + (d - lake.radius) * 0.05;
      // A sea-level lake may open into a channel, so never raise its shore.
      const wanted = raised ? Math.max(shore, heights[at]) : heights[at];
      heights[at] = lerp(Math.min(wanted, shore + 3), heights[at], smoothstep(lake.radius, reach, d));
      if (raised) heights[at] = Math.max(heights[at], level + 1.2);
    }
  }
  return { x: lake.x, z: lake.z, radius: lake.radius * 1.45, level };
}

function levelPads(landmarks, heights, roughness, stride, size, heightAt) {
  const origin = -size / 2;
  for (const mark of landmarks) {
    if (!mark.pad) continue;
    const target = Math.max(3.2, heightAt(mark.x, mark.z));
    const reach = mark.pad * 2.1;
    for (let iz = Math.floor((mark.z - reach - origin) / MACRO_CELL); iz <= (mark.z + reach - origin) / MACRO_CELL; iz++) {
      for (let ix = Math.floor((mark.x - reach - origin) / MACRO_CELL); ix <= (mark.x + reach - origin) / MACRO_CELL; ix++) {
        const d = Math.hypot(origin + ix * MACRO_CELL - mark.x, origin + iz * MACRO_CELL - mark.z);
        const at = iz * stride + ix, amount = smoothstep(reach, mark.pad, d);
        heights[at] = lerp(heights[at], target, amount);
        roughness[at] *= 1 - amount * 0.9;
      }
    }
  }
}

/** Returns the macro height grid plus lakes, roads and bridges. */
export function generateTerrain({ shape, regions, landmarks, routes, regionField, noise }) {
  const stride = shape.size / MACRO_CELL + 1;
  const { heights, roughness } = shapeLand(shape, regions, regionField, noise, stride);
  erodeHeights(heights, stride, MACRO_CELL, RAINDROPS, shape.seed + 1);

  const heightAt = (x, z) => {
    const gx = clamp((x + shape.size / 2) / MACRO_CELL, 0, stride - 1.001);
    const gz = clamp((z + shape.size / 2) / MACRO_CELL, 0, stride - 1.001);
    const ix = Math.floor(gx), iz = Math.floor(gz), fx = gx - ix, fz = gz - iz, at = iz * stride + ix;
    return lerp(lerp(heights[at], heights[at + 1], fx), lerp(heights[at + stride], heights[at + stride + 1], fx), fz);
  };

  carveChannels(shape, heights, noise, stride);
  const dig = (lake) => digLake(lake, shape, heights, noise, stride, heightAt);
  // Plateaus stand clear of the broad sea-level basins but carry the raised lakes.
  const seaLakes = shape.lakes.filter((lake) => lake.level === 0).map(dig);
  raisePlateaus(shape, heights, noise, stride);
  const lakes = seaLakes.concat(shape.lakes.filter((lake) => lake.level !== 0).map(dig));
  levelPads(landmarks, heights, roughness, stride, shape.size, heightAt);
  const { roads, bridges } = buildRoads(routes, heights, stride, MACRO_CELL, heightAt);
  return { stride, heights, roughness, lakes, roads, bridges };
}
