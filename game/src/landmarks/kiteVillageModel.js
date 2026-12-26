// Kitewick: tall stilt houses under winged roofs, kites on long lines above
// them, and the Great Vane that points where the ring of winds is blowing.
import { TAU } from '../core/math.js';
import { cloth, pennant } from './cloth.js';
import { lampPost, tier } from './masonry.js';

const WOOD = '#8f6448', DARK_WOOD = '#6d4a36', CREAM = '#f5e6c8', CORAL = '#d9542f', TEAL = '#2f9aa0', GOLD = '#ffc867';
const HOUSES = [
  { x: -20, z: -9, turn: 0.7, tall: 6.4, roof: CORAL, wall: '#f0dfbd' }, { x: -9, z: -21, turn: 0.2, tall: 8.6, roof: TEAL, wall: '#ecd3a6' },
  { x: 10, z: -20, turn: -0.3, tall: 7, roof: GOLD, wall: '#f0dfbd' }, { x: 21, z: -7, turn: -0.9, tall: 9.4, roof: CORAL, wall: '#ecd3a6' }, { x: 19, z: 12, turn: -2, tall: 6.2, roof: TEAL, wall: '#f0dfbd' },
];
const KITES = [[-20, 27, -12, CORAL, CREAM], [-6, 35, -24, GOLD, TEAL], [14, 31, -24, TEAL, CREAM], [27, 38, -10, CORAL, GOLD], [24, 26, 15, CREAM, CORAL]];

/** A house on legs; its roof sweeps up at both ends like an open wing. */
function house(stone, glow, solids, { x, z, turn, tall, roof, wall }) {
  const cos = Math.cos(turn), sin = Math.sin(turn), at = (a, y, b) => [x + a * cos + b * sin, y, z - a * sin + b * cos], floor = 2.2, eave = floor + tall * 0.55;
  const box = (w, h, d, color, [a, y, b], options) => stone.box(w, h, d, color, { at: at(a, y, b), turn: [0, turn, 0], ...options });
  for (const a of [-2.2, 2.2]) for (const b of [-1.9, 1.9]) box(0.4, floor + 2, 0.4, DARK_WOOD, [a, floor / 2 - 0.6, b]);
  box(5.6, 0.4, 5, WOOD, [0, floor, 0]);
  box(4.6, eave - floor, 4, wall, [0, (floor + eave) / 2, 0], { foot: '#cfae7e' });
  for (const a of [-2.3, 0, 2.3]) box(0.24, eave - floor, 4.16, WOOD, [a, (floor + eave) / 2, 0]);
  const ridge = floor + tall, shade = { [CORAL]: '#a93c22', [TEAL]: '#1f6f78', [GOLD]: '#d99a3e' }[roof];
  for (const side of [-1, 1]) {
    const line = [[-4.6, ridge + 1.6], [-1.6, ridge], [1.6, ridge], [4.6, ridge + 1.6]], low = [[-4, eave + 0.3], [-1.6, eave - 0.5], [1.6, eave - 0.5], [4, eave + 0.3]];
    for (let i = 0; i < 3; i++) cloth(stone, [at(line[i][0], line[i][1], 0), at(line[i + 1][0], line[i + 1][1], 0), at(low[i + 1][0], low[i + 1][1], side * 3.5), at(low[i][0], low[i][1], side * 3.5)], i === 1 ? CREAM : roof, i === 1 ? '#dcc59c' : shade);
    cloth(stone, [at(side * 2.3, eave, -2), at(side * 2.3, ridge - 0.3, 0), at(side * 2.3, eave, 2)], wall, wall);
  }
  for (const [a, b, wide] of [[-1.2, 2.04, 0.9], [1.2, 2.04, 0.9], [0, -2.04, 1.3]]) glow.box(wide, 1.1, 0.12, '#ffd27a', { at: at(a, floor + 1.5, b), turn: [0, turn, 0] });
  box(1.1, 1.9, 0.14, DARK_WOOD, [0, floor + 1.1, 2.05]);
  box(1.3, 0.16, 3.2, WOOD, [0, floor * 0.45, 3.7], { turn: [0.75, turn, 0, 'YXZ'] });
  solids.push({ shape: 'box', x, z, halfX: 2.7, halfZ: 2.5, yaw: turn, bottom: -2, top: ridge - 1, rise: 0 });
}

function kite(addMoving, stone, [x, y, z, color, mark], i) {
  const foot = [x * 0.82, 9, z * 0.82], length = Math.hypot(x - foot[0], y - foot[1], z - foot[2]);
  stone.tube(0.035, 0.035, length, 3, DARK_WOOD, { at: [(x + foot[0]) / 2, (y + foot[1]) / 2, (z + foot[2]) / 2], turn: [Math.atan2(z - foot[2], y - foot[1]), 0, -Math.asin((x - foot[0]) / length)] });
  addMoving({
    at: [x, y, z], turn: [-0.5, i * 1.1, 0.1], bob: [0.35, 0.9 + i * 0.13, i],
    build(cells) {
      cloth(cells, [[0, 4.4, 0], [-2.9, 1, 0.6], [0, 0.8, 0]], color, mark);
      cloth(cells, [[0, 4.4, 0], [0, 0.8, 0], [2.9, 1, 0.6]], mark, color);
      cloth(cells, [[-2.9, 1, 0.6], [0, -3.6, 0], [0, 0.8, 0]], mark, color);
      cloth(cells, [[2.9, 1, 0.6], [0, 0.8, 0], [0, -3.6, 0]], color, mark);
      for (let k = 0; k < 4; k++) pennant(cells, { x: 0.2 * (k % 2), y: -3.9 - k * 1.7, z: 0, length: 1.4, drop: 1, sway: 0.2 }, k % 2 ? color : mark, mark);
    },
  });
}

/** Someone who lives here, shifting from foot to foot. */
function neighbour(addMoving, solids, { x, z, turn, coat, hat }) {
  addMoving({
    at: [x, 0, z], turn: [0, turn, 0], bob: [0.05, 1.7, x],
    build(body) {
      body.tube(0.2, 0.52, 1.15, 8, coat, { at: [0, 0.62, 0], foot: DARK_WOOD });
      body.tube(0.27, 0.23, 0.2, 8, CREAM, { at: [0, 1.2, 0] });
      body.blob(0.25, 1, '#e8c39a', { at: [0, 1.46, 0] });
      body.tube(0.1, 0.62, 0.34, 9, hat, { at: [0, 1.72, 0] });
      for (const side of [-1, 1]) body.tube(0.07, 0.09, 0.66, 5, coat, { at: [side * 0.36, 0.95, 0.16], turn: [-0.75, 0, side * 0.2] });
    },
  });
  solids.push({ shape: 'cylinder', x, z, radius: 0.45, bottom: -1, top: 1.8 });
}

/** Four leaning legs, a lantern gallery and the arrow on top. */
function greatVane({ stone, glow, colors, solids, addMoving }) {
  tier(stone, { z: -5, bottom: -2, top: 0.6, radius: 5.4, sides: 8, chamfer: 0.3 }, colors.stone);
  for (const x of [-1, 1]) for (const z of [-1, 1]) {
    stone.tube(0.28, 0.5, 19.5, 6, WOOD, { at: [x * 2.1, 9.6, -5 + z * 2.1], turn: [-z * 0.115, 0, x * 0.115] });
    solids.push({ shape: 'cylinder', x: x * 3.1, z: -5 + z * 3.1, radius: 0.6, bottom: -1, top: 9 });
  }
  for (const [y, half] of [[4.5, 2.8], [9, 2.3], [13.5, 1.8]]) {
    for (const z of [-half, half]) stone.box(half * 2, 0.3, 0.24, DARK_WOOD, { at: [0, y, -5 + z] });
    for (const x of [-half, half]) stone.box(0.24, 0.3, half * 2, DARK_WOOD, { at: [x, y, -5] });
  }
  stone.box(5.2, 0.4, 5.2, colors.trim, { at: [0, 18.6, -5], leaf: 0.4 });
  glow.tube(1.1, 1.1, 1.8, 8, colors.glow, { at: [0, 19.8, -5] });
  stone.tube(0.2, 3, 2.4, 8, colors.trim, { at: [0, 21.9, -5], foot: '#8f3d2a', leaf: 0.4 });
  stone.tube(0.14, 0.2, 5, 6, DARK_WOOD, { at: [0, 24.6, -5] });
  addMoving({
    at: [0, 26.6, -5], aimed: true,
    build(arrow, light) {
      arrow.box(9, 0.36, 0.36, DARK_WOOD, { at: [0, 0, 0] });
      cloth(arrow, [[7.6, 0, 0], [4.2, 1.7, 0], [4.9, 0, 0], [4.2, -1.7, 0]], CORAL, CORAL);
      cloth(arrow, [[-2, 0, 0], [-3.4, 2.4, 0], [-6.6, 2.8, 0], [-5.2, 0, 0]], CREAM, CREAM);
      cloth(arrow, [[-2, 0, 0], [-5.2, 0, 0], [-6.6, -2.8, 0], [-3.4, -2.4, 0]], CORAL, CORAL);
      light.blob(0.55, 1, colors.glow, { at: [0, 0.8, 0] });
    },
  });
  // The capstan that turns it.
  stone.tube(0.55, 0.75, 1.1, 8, colors.trim, { at: [0, 0.9, 2.2] });
  for (let i = 0; i < 4; i++) stone.tube(0.07, 0.07, 1.7, 5, WOOD, { at: [Math.sin(i * TAU / 4) * 0.9, 1.25, 2.2 + Math.cos(i * TAU / 4) * 0.9], turn: [Math.PI / 2, i * TAU / 4, 0, 'YXZ'] });
  solids.push({ shape: 'cylinder', x: 0, z: 2.2, radius: 0.9, bottom: -1, top: 1.5 });
}

/** A rack with one of the kitemaker's wings on it, spread for all to see. */
function wingRack(stone, solids, { x, z, half, color, mark }) {
  for (const side of [-1, 1]) stone.tube(0.08, 0.11, 2.6, 5, WOOD, { at: [x + side * half * 0.7, 1.2, z - 0.3] });
  stone.box(half * 1.6, 0.12, 0.12, DARK_WOOD, { at: [x, 2.3, z - 0.3] });
  for (const side of [-1, 1]) {
    const point = (a, up, out) => [x + side * a * half, up, z + out];
    cloth(stone, [point(0, 3.3, -0.2), point(0.55, 3, -0.1), point(0.5, 1.5, 0.1), point(0, 1.2, 0)], color, mark);
    cloth(stone, [point(0.55, 3, -0.1), point(1, 2.1, 0), point(0.5, 1.5, 0.1)], mark, color);
  }
  solids.push({ shape: 'box', x, z: z - 0.3, halfX: half * 0.8, halfZ: 0.25, yaw: 0, bottom: -1, top: 2.6, rise: 0 });
}

function chartTable(stone, glow, solids) {
  stone.box(3, 0.18, 1.8, WOOD, { at: [9.5, 1.05, 8], turn: [0.14, 0, 0] });
  for (const a of [-1.2, 1.2]) for (const b of [-0.6, 0.6]) stone.box(0.16, 1.1, 0.16, DARK_WOOD, { at: [9.5 + a, 0.5, 8 + b] });
  stone.box(2.6, 0.05, 1.4, CREAM, { at: [9.5, 1.18, 8], turn: [0.14, 0, 0] });
  for (const [a, b, color] of [[-0.6, 0.2, TEAL], [0.5, -0.2, '#6d9a5a'], [0.1, 0.35, CORAL]]) stone.box(0.6, 0.04, 0.3, color, { at: [9.5 + a, 1.22, 8 + b], turn: [0.14, a, 0] });
  lampPost(stone, glow, { x: 11.6, z: 7, height: 2.6 }, DARK_WOOD, GOLD);
  solids.push({ shape: 'box', x: 9.5, z: 8, halfX: 1.5, halfZ: 0.9, yaw: 0, bottom: -1, top: 1.1, rise: 0 });
}

/** Little flags on a line that sags between two points. */
function bunting(stone, from, to) {
  const at = (t) => from.map((v, k) => v + (to[k] - v) * t - (k === 1 ? Math.sin(t * Math.PI) * 1.4 : 0)), count = 9;
  for (let i = 0; i < count; i++) {
    const a = at(i / count), b = at((i + 1) / count), low = a.map((v, k) => (v + b[k]) / 2 - (k === 1 ? 0.9 : 0));
    cloth(stone, [a, low, b], [CORAL, CREAM, TEAL, GOLD][i % 4], DARK_WOOD);
  }
}

/** The way in from the road: striped poles, a kite over the lane, and a low flagged rail to each side. */
function laneGate(stone, glow, solids) {
  const x = -18.5, z = 8.2, half = 4;
  for (const side of [-1, 1]) {
    const at = z + side * half;
    for (let i = 0; i < 5; i++) stone.tube(0.24, 0.27, 1.5, 7, i % 2 ? CREAM : CORAL, { at: [x, 0.65 + i * 1.5, at], leaf: 0.3 });
    stone.tube(0.55, 0.8, 0.8, 7, '#d8c096', { at: [x, 0.2, at] });
    glow.blob(0.36, 1, GOLD, { at: [x, 8.3, at] });
    solids.push({ shape: 'cylinder', x, z: at, radius: 0.6, bottom: -1, top: 8 });
    for (let i = 0; i < 3; i++) {
      const from = at + side * (0.8 + i * 2.6), middle = from + side * 1.3, color = [TEAL, GOLD, CORAL][i];
      stone.tube(0.09, 0.12, 2.7, 5, WOOD, { at: [x, 1.1, from + side * 2.6] });
      for (const y of [0.45, 0.85]) stone.box(0.1, 0.14, 2.6, WOOD, { at: [x, y, middle] });
      pennant(stone, { x, y: 2.4, z: from + side * 2.6, length: 1.5, drop: 0.7, sway: 0.2 }, color, DARK_WOOD);
    }
    solids.push({ shape: 'box', x, z: at + side * 4.4, halfX: 0.15, halfZ: 3.8, yaw: 0, bottom: -1, top: 0.9, rise: 0 });
  }
  stone.box(0.26, 0.26, half * 2 + 1.4, DARK_WOOD, { at: [x, 7.4, z] });
  const top = [x, 11, z], low = [x, 5.6, z], left = [x, 9, z - 2.1], right = [x, 9, z + 2.1], heart = [x - 0.35, 8.9, z];
  cloth(stone, [top, left, heart], CORAL, TEAL);
  cloth(stone, [top, heart, right], CREAM, GOLD);
  cloth(stone, [left, low, heart], CREAM, GOLD);
  cloth(stone, [right, heart, low], CORAL, TEAL);
  for (const side of [-1, 1]) bunting(stone, [x, 7.3, z + side * half], side < 0 ? [-2.6, 9, -3] : [-3, 3.6, 15]);
}

/** Paving round the capstan: a compass of kites that spreads towards the neighbours. */
function square(stone) {
  const z = 6.4;
  tier(stone, { z, bottom: -0.6, top: 0.05, radius: 6.6, sides: 16, chamfer: 0.04 }, '#e9d6ac');
  stone.ring(6.1, 0.12, 32, CORAL, { at: [0, 0.03, z], turn: [Math.PI / 2, 0, 0] });
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * TAU, long = i % 2 ? 4.2 : 5.6, at = (r, off) => [Math.sin(a + off) * r, 0.075, z + Math.cos(a + off) * r], color = i % 2 ? GOLD : [TEAL, CORAL][(i / 2) % 2];
    stone.faces([at(1.2, 0), at(long, 0), at(2.9, 0.26), at(1.2, 0), at(2.9, -0.26), at(long, 0)], color);
  }
}

/** A trough of bright flowers. */
function planter(stone, solids, [x, z, turn]) {
  stone.box(2.4, 0.5, 0.8, WOOD, { at: [x, 0.25, z], turn: [0, turn, 0] });
  for (let i = 0; i < 6; i++) {
    const along = -0.95 + i * 0.38, at = (y) => [x + Math.cos(turn) * along, y, z - Math.sin(turn) * along];
    stone.blob(0.3, 0, '#7d9a4a', { at: at(0.6), leaf: 1 });
    stone.blob(0.19, 0, [CORAL, CREAM, GOLD][i % 3], { at: at(0.92 + (i % 2) * 0.14), leaf: 1 });
  }
  solids.push({ shape: 'box', x, z, halfX: 1.2, halfZ: 0.45, yaw: turn, bottom: -1, top: 0.6, rise: 0 });
}

export function buildKiteVillage(parts) {
  const { stone, glow, colors, solids, anchors, addMoving } = parts;
  greatVane(parts);
  square(stone);
  laneGate(stone, glow, solids);
  for (const one of [[-21.4, 3.4, 0.1], [-21.2, 13.4, 0.1], [6.8, 3.4, -0.6], [13.6, 11.4, 1.3]]) planter(stone, solids, one);
  for (const one of HOUSES) house(stone, glow, solids, one);
  KITES.forEach((one, i) => kite(addMoving, stone, one, i));
  wingRack(stone, solids, { x: -12.5, z: 5, half: 2.6, color: CREAM, mark: TEAL });
  wingRack(stone, solids, { x: -6.5, z: 9.5, half: 1.7, color: CORAL, mark: GOLD });
  chartTable(stone, glow, solids);
  neighbour(addMoving, solids, { x: 2.6, z: 1, turn: 0.6, coat: '#6b4f86', hat: GOLD });
  neighbour(addMoving, solids, { x: -9.4, z: 5.6, turn: 0.2, coat: TEAL, hat: '#8a5a3a' });
  neighbour(addMoving, solids, { x: 9, z: 6.1, turn: 0, coat: '#8f9a4a', hat: CORAL });
  for (const [from, to] of [[[-18, 7.5, -7], [-2.4, 11, -5]], [[2.4, 11, -5], [19, 8.5, -6]], [[-8, 9, -18], [0, 13, -7]]]) bunting(stone, from, to);
  for (const [x, z] of [[-17, 4], [-3, 15], [5, 14], [15, 3]]) lampPost(stone, glow, { x, z }, colors.trim, colors.glow);
  for (const [x, z, y] of [[0, 4.2, 0], [-12.5, 6.8, 0], [-6.5, 11.3, 0], [9.5, 10, 0]]) glow.ring(1.15, 0.07, 18, colors.glow, { at: [x, y + 0.12, z], turn: [Math.PI / 2, 0, 0] });
  Object.assign(anchors, { vane: [0, 0, 4.2], broad: [-12.5, 0, 6.8], swift: [-6.5, 0, 11.3], chart: [9.5, 0, 10], lamp: [0, 20, -5] });
}
