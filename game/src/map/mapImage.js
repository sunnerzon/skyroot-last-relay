// Draws the map picture from the same heights and ground colours the terrain
// shader uses, so the map can never disagree with the land. Each region gets
// its own tint.
import { clamp, lerp, smoothstep } from '../core/math.js';
import { worldToMap } from './mapProjection.js';
import { regionLooks } from './regionLooks.js';

export const MAP_PIXELS = 1024, ROAD_PIXELS = 5;
const CONTOUR = 40; // metres between height lines
const TRAIL = 3.4; // roads narrower than this are footpaths

const bytes = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));

function paintLand(context, { heightField, surfaceMap, regionField, regions, colors }) {
  const image = context.createImageData(MAP_PIXELS, MAP_PIXELS), data = image.data;
  const { surfaceStride: stride, surfaceHeights: heights } = heightField;
  const { ground, rock, slope } = surfaceMap;
  const shallow = bytes(colors.shallow), deep = bytes(colors.deep), ink = bytes(colors.ink);
  const tints = regions.map(({ id }) => bytes(regionLooks[id].tint)), weights = new Float32Array(regions.length);
  const along = (index) => (index / (stride - 1) - 0.5) * heightField.size;
  for (let v = 0; v < MAP_PIXELS; v++) {
    for (let u = 0; u < MAP_PIXELS; u++) {
      const ix = Math.min(stride - 2, u), iz = Math.min(stride - 2, v), i = iz * stride + ix, o = i * 4, p = (v * MAP_PIXELS + u) * 4;
      const h = heights[i], level = heightField.waterLevel(along(ix), along(iz)), depth = level - h;
      let rgb;
      if (depth > 0) {
        const t = smoothstep(0, 34, depth), wave = depth < 9 && depth % 4.5 < 0.7 ? 14 : 0;
        rgb = shallow.map((c, k) => lerp(c, deep[k], t) + wave);
      } else {
        const steep = smoothstep(0.3, 0.7, rock[o + 3] / 255), snow = slope[o + 2] / 255, forest = slope[o + 3] / 255;
        const east = (slope[o] / 255) * 2 - 1, south = (slope[o + 1] / 255) * 2 - 1;
        const shade = clamp(1 + (-east - south) * 0.95, 0.42, 1.5) * lerp(0.93, 1.1, smoothstep(20, 240, h)); // lit from the north-west
        const isLine = Math.floor(h / CONTOUR) !== Math.floor(heights[i + 1] / CONTOUR) || Math.floor(h / CONTOUR) !== Math.floor(heights[i + stride] / CONTOUR);
        const shore = heights[i + 1] < level || heights[i + stride] < level || (ix && heights[i - 1] < level) || (iz && heights[i - stride] < level);
        regionField.weightsAt(along(ix), along(iz), weights);
        rgb = [0, 1, 2].map((k) => {
          const tint = tints.reduce((sum, color, r) => sum + color[k] * weights[r], 0);
          let c = lerp(lerp(ground[o + k], rock[o + k], steep), tint, 0.86 - steep * 0.16);
          c = lerp(c * (1 - forest * 0.16), 250, snow * 0.8) * shade;
          if (isLine) c = lerp(c, ink[k], 0.14);
          return shore ? lerp(c, ink[k], 0.7) : c;
        });
        rgb[2] = Math.min(rgb[2], Math.max(rgb[0] + 8, rgb[1] - 10)); // violet peaks must not read as lakes
      }
      for (let k = 0; k < 3; k++) data[p + k] = clamp(rgb[k], 0, 255);
      data[p + 3] = 255;
    }
  }
  context.putImageData(image, 0, 0);
}

/**
 * Every road and bridge with a dark edge, a main road `width` wide. Footpaths
 * go under them as thin pale lines without an edge, so they stay a whisper.
 */
export function drawRoads(context, { roads, bridges }, colors, place, width) {
  const paths = [...roads.map((road) => [road.samples, road.width]), ...bridges.map((bridge) => [bridge.path, bridge.width - 1])];
  const isTrail = ([, metres]) => metres < TRAIL, main = paths.filter((one) => !isTrail(one));
  context.lineCap = context.lineJoin = 'round';
  for (const [list, wide, color, alpha] of [[paths.filter(isTrail), 0.3, colors.road, 0.6], [main, 1, colors.roadEdge, 1], [main, 0.62, colors.road, 1]]) {
    context.globalAlpha = alpha;
    context.strokeStyle = color;
    for (const [path, metres] of list) {
      context.lineWidth = width * wide * (alpha < 1 ? 1 : clamp(metres / 5, 0.7, 1.1));
      context.beginPath();
      for (const point of path) {
        const { x, y } = place(point.x, point.z);
        context.lineTo(x, y);
      }
      context.stroke();
    }
  }
  context.globalAlpha = 1;
}

/** Returns a canvas showing the whole world, MAP_PIXELS wide. */
export function drawMapImage(world) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = MAP_PIXELS;
  const context = canvas.getContext('2d');
  paintLand(context, world);
  const place = (x, z) => { const { u, v } = worldToMap(x, z, world.heightField.size, MAP_PIXELS); return { x: u, y: v }; };
  drawRoads(context, world.heightField, world.colors, place, ROAD_PIXELS);
  return canvas;
}
