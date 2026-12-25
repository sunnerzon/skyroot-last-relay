// Glasswater Falls: the upper lake drops down two limestone steps to the river.
// The model is pinned to sea level; local -z points downstream.
import { tier } from './masonry.js';

const LIP = 41.4, SHELF = 20.5;
const STONES = ['#ead3ad', '#dcbf98', '#e2c3a2', '#cfa988'];

/** A row of leaning rock piers that reads as one weathered cliff. */
function cliff(stone, solids, { from, to, z, height, depth, gap }) {
  const count = Math.round((to - from) / 8);
  for (let i = 0; i < count; i++) {
    const x = from + ((i + 0.5) / count) * (to - from), open = Math.abs(x) < gap;
    const top = open ? height - 1.1 : height + 1.5 + stone.random() * 5, forward = open ? 0 : stone.random() * 3.4;
    tier(stone, { x, z: z - forward, bottom: -8, top, radius: 5.6 + stone.random() * 1.5, sides: 7, turn: stone.random() * 2, chamfer: 1.1, flare: 1.6 }, STONES[i % STONES.length], { jitter: 0.35 });
    tier(stone, { x: x + 1, z: z - forward - 1.3, bottom: -8, top: top * (0.42 + stone.random() * 0.2), radius: 5.2, sides: 6, turn: stone.random() * 2, chamfer: 0.9, flare: 1 }, STONES[(i + 1) % STONES.length], { jitter: 0.3 });
    solids.push({ shape: 'cylinder', x, z: z - forward, radius: 6, bottom: -8, top });
  }
  const width = to - from;
  stone.box(width, height + 6, depth, STONES[1], { at: [(from + to) / 2, height / 2 - 4.2, z + depth / 2] });
  solids.push({ shape: 'box', x: (from + to) / 2, z: z + depth / 2, halfX: width / 2, halfZ: depth / 2, yaw: 0, bottom: -8, top: height - 1.2, rise: 0 });
}

export function buildSteppedFalls({ stone, glow, colors, solids, anchors, addWater }) {
  cliff(stone, solids, { from: -36, to: 36, z: 5, height: LIP, depth: 13, gap: 12 });
  cliff(stone, solids, { from: -28, to: 28, z: -14, height: SHELF, depth: 17, gap: 15 });
  // Each profile point: [half width, height, z].
  addWater([[13, LIP + 0.1, 16], [12, LIP + 0.1, 2], [11.6, LIP - 0.4, -1.6], [11.8, LIP - 3, -3.2], [12.6, SHELF + 6, -4.2], [13.2, SHELF + 0.2, -4.8]]);
  addWater([[14, SHELF + 0.25, -3.5], [14.8, SHELF + 0.2, -19], [14.6, SHELF - 0.6, -21.4], [15.2, SHELF - 4, -22.8], [16.5, 4, -24], [17, -0.2, -24.6]]);
  for (let i = 0; i < 7; i++) {
    const x = -19 + i * 6.3, size = 1.8 + stone.random() * 1.6;
    stone.blob(size, 0, STONES[i % 4], { at: [x, 0.2, -29 - stone.random() * 5], jitter: 0.4 });
  }
  for (const x of [-22, 22]) {
    stone.box(2, 9, 2, colors.stone, { at: [x, SHELF + 5, -17] });
    stone.box(2.6, 0.8, 2.6, colors.trim, { at: [x, SHELF + 9.8, -17] });
    glow.box(1, 1.8, 1, colors.glow, { at: [x, SHELF + 11, -17] });
  }
  anchors.socket = [24, SHELF + 6, -15];
  anchors.lamp = [22, SHELF + 11, -17];
}
