// The Heart Ring: a broken stone ring on a stepped platform, with the amber
// Seed floating in the middle. The whole world is steered by this silhouette.
import { TAU } from '../core/math.js';
import { cloth } from './cloth.js';
import { arcBlock, arcInlay, loft, pillar, socketPedestal, stairs, tier } from './masonry.js';

const CENTRE = [0, 72, 0], INNER = 56, OUTER = 76, DEPTH = 17;
const BLOCKS = 15, JOINT = 0.012;
const TIERS = [{ radius: 46, top: 4.5 }, { radius: 38, top: 9 }, { radius: 30, top: 13.5 }];
const PLATFORM = TIERS.at(-1).top;
const AMBER = '#ffc867', SEED_HEIGHT = 62;

/** Angles (from straight up) of the blocks that still stand. */
function standingBlocks() {
  const share = TAU / BLOCKS, blocks = [];
  for (let i = 1; i < BLOCKS - 1; i++) blocks.push({ from: (i - 0.42) * share + JOINT, to: (i + 0.58) * share - JOINT, index: i });
  return blocks;
}

function ringStones(stone, glow, colors) {
  for (const { from, to, index } of standingBlocks()) {
    const swell = [0, 0.7, -0.5, 0.35][index % 4];
    const shade = ['#f0dfbf', '#e6d2ae', '#f6e8cc'][index % 3];
    arcBlock(stone, { centre: CENTRE, inner: INNER - swell * 0.5, outer: OUTER + swell, depth: DEPTH + swell, from, to, bevel: 1.7 }, shade);
    if (index % 3 === 1) {
      const a = from + (to - from) * 0.12, c = from + (to - from) * 0.3;
      arcBlock(stone, { centre: CENTRE, inner: INNER - 1, outer: OUTER + 1.3, depth: DEPTH + 2, from: a, to: c, bevel: 0.8, steps: 1 }, colors.trim);
    }
    const line = { centre: CENTRE, depth: DEPTH + swell + 0.12, from: from + 0.03, to: to - 0.03 };
    arcInlay(glow, { ...line, radius: INNER + 5.2, width: 0.9 }, colors.glow);
    if (index % 2) arcInlay(glow, { ...line, radius: OUTER - 5, width: 0.55, from: from + 0.1, to: to - 0.1, steps: 2 }, colors.glow);
    else {
      const middle = (from + to) / 2;
      arcInlay(glow, { ...line, radius: (INNER + OUTER) / 2 + 1.5, width: 5, from: middle - 0.012, to: middle + 0.012, steps: 1 }, colors.glow);
    }
  }
}

/** The fallen crown: chunks that hang where the top of the ring used to be. */
function floatingStones(addMoving, colors) {
  const chunks = [[4, 143, 10, 0.4, 0.22], [-15, 148, 4.6, -0.5, 0.1], [17, 152, 3.4, 0.9, 0.4], [-5, 158, 2.6, 0.2, 0.7], [-19, 135, 2.2, 1.1, 0.2]];
  chunks.forEach(([x, y, size, roll, yaw], i) => addMoving({
    at: [x, y, (i % 2) * 3 - 1.5], turn: [0.2, yaw, roll], bob: [0.8, 0.35 + i * 0.07, i * 1.7],
    build(stone, glow) {
      stone.box(size, size, size, ['#f0dfbf', '#e2cca6'][i % 2], { jitter: size * 0.04 });
      if (i > 0) return;
      for (const side of [-1, 1]) {
        stone.box(size * 1.06, size * 0.16, size * 1.06, colors.trim, { at: [0, side * size * 0.36, 0] });
        glow.box(size * 0.5, 0.5, 0.2, colors.glow, { at: [0, 0, side * (size / 2 + 0.2)] });
        glow.box(0.5, size * 0.5, 0.2, colors.glow, { at: [0, 0, side * (size / 2 + 0.2)] });
      }
    },
  }));
}

function platform(stone, glow, solids, colors) {
  TIERS.forEach(({ radius, top }, i) => {
    tier(stone, { bottom: i ? TIERS[i - 1].top - 1 : -4, top, radius, sides: 24, turn: TAU / 48, chamfer: 0.7, flare: i ? 0 : 1.5 }, ['#dcc6a0', '#e8d5b0', '#f2e2c0'][i]);
    solids.push({ shape: 'cylinder', x: 0, z: 0, radius: radius - 0.3, bottom: -4, top });
  });
  glow.ring(22, 0.22, 48, colors.glow, { at: [0, PLATFORM + 0.02, 0], turn: [Math.PI / 2, 0, 0], stretch: [1, 1, 0.4] });
  for (const side of [1, -1]) {
    stairs(stone, solids, { width: 15, start: side * 60, end: side * 29.5, bottom: 0, top: PLATFORM, step: 0.5 }, '#f6e8cc');
    for (const x of [-9.4, 9.4]) {
      [[54, 5], [45, 9], [36, 13.5]].forEach(([z, height]) => {
        stone.box(3.4, height + 3, 8.8, '#e6d0aa', { at: [x, height / 2 - 0.9, side * z] });
        stone.box(3.9, 0.7, 9.2, colors.trim, { at: [x, height + 0.7, side * z] });
        glow.box(0.9, 1.6, 0.9, colors.glow, { at: [x, height + 1.9, side * (z + 2.6)] });
        solids.push({ shape: 'box', x, z: side * z, halfX: 1.9, halfZ: 4.5, yaw: 0, bottom: -2, top: height + 1.05, rise: 0 });
      });
    }
  }
}

/** Kite-shaped arrows round the edge of the platform, clear of the ring itself, each in the colour of the Relay it points to. */
function compass(stone, glow, arms) {
  for (const { color, yaw } of arms) {
    const at = (r, off) => [Math.sin(yaw + off) * r, PLATFORM + 0.06, Math.cos(yaw + off) * r];
    stone.faces([at(16.5, 0), at(28.5, 0), at(20.5, 0.26), at(16.5, 0), at(20.5, -0.26), at(28.5, 0)], color);
    glow.blob(0.7, 0, color, { at: [...at(29, 0)].map((v, k) => v + (k === 1 ? 0.3 : 0)) });
  }
}

/** Long banners on both faces of the ring: teal on the side of the lake, coral on the side of the terraces. */
function banners(stone) {
  for (const [side, color, shade] of [[-1, '#2f9aa0', '#1f6f78'], [1, '#e2502a', '#a93c22']]) for (const face of [-1, 1]) {
    const point = (a, y, out) => [side * (64 + a), y, face * (10 + out)];
    stone.box(10.6, 0.7, 0.7, '#8f6448', { at: point(0, 92.4, 0) });
    let above = [92, 0];
    for (const [y, out, tone] of [[84, 0.7, color], [81, 0.8, '#ffc867'], [66, 0.3, color]]) {
      cloth(stone, [point(-4.6, above[0], above[1]), point(-4.6, y, out), point(4.6, y, out), point(4.6, above[0], above[1])], tone, tone === color ? shade : tone);
      above = [y, out];
    }
    cloth(stone, [point(-4.6, 66, 0.3), point(-4.6, 56, 0.6), point(0, 62, 0.5)], color, shade);
    cloth(stone, [point(4.6, 66, 0.3), point(4.6, 56, 0.6), point(0, 62, 0.5)], color, shade);
    cloth(stone, [point(-4.6, 66, 0.3), point(0, 62, 0.5), point(4.6, 66, 0.3)], color, shade);
  }
}

/** Broken colonnade around the foot of the platform. */
function colonnade(stone, solids, colors) {
  for (let i = 0; i < 14; i++) {
    const a = (i + 0.5) * (TAU / 14), broken = i % 3 === 1;
    if (Math.abs(Math.sin(a)) < 0.3) continue;
    pillar(stone, solids, { x: Math.sin(a) * 55, z: Math.cos(a) * 55, height: broken ? 4 + (i % 4) : 11.5, radius: 1.5, broken }, '#e8d3ae', colors.trim);
  }
  for (const [x, z, size, turn] of [[-62, 24, 5, 0.5], [59, -28, 6, 1.2], [66, 16, 3.4, 0.3], [-52, -40, 4, 0.9]]) {
    stone.box(size * 1.5, size, size, '#e0c8a0', { at: [x, size * 0.28, z], turn: [0.22, turn, 0.16], jitter: 0.2 });
    solids.push({ shape: 'cylinder', x, z, radius: size * 0.75, bottom: -2, top: size * 0.75 });
  }
}

/** Upright slices that follow the ring closely enough to lean on and glide through. */
function ringSolids(solids) {
  const slice = 4, crownGap = OUTER * Math.sin(0.58 * (TAU / BLOCKS));
  for (let x = -OUTER + slice / 2; x < OUTER; x += slice) {
    const near = Math.max(0, Math.abs(x) - slice / 2), rise = Math.sqrt(OUTER ** 2 - near ** 2);
    const hollow = Math.abs(x) + slice / 2 < INNER ? Math.sqrt(INNER ** 2 - (Math.abs(x) + slice / 2) ** 2) : 0;
    const box = { shape: 'box', x, z: 0, halfX: slice / 2, halfZ: DEPTH / 2, yaw: 0, rise: 0 };
    if (!hollow) solids.push({ ...box, bottom: CENTRE[1] - rise, top: CENTRE[1] + rise });
    else {
      solids.push({ ...box, bottom: CENTRE[1] - rise, top: CENTRE[1] - hollow });
      if (Math.abs(x) > crownGap) solids.push({ ...box, bottom: CENTRE[1] + hollow, top: CENTRE[1] + rise });
    }
  }
}

function bipyramid(b, radius, up, down, color, options) {
  const rim = Array.from({ length: 4 }, (_, i) => [Math.sin((i * TAU) / 4) * radius, 0, Math.cos((i * TAU) / 4) * radius]);
  const tip = (y) => rim.map(() => [0, y, 0]);
  loft(b, [tip(-down), rim, tip(up)], color, options);
}

function seed(addMoving, addBeam, addHalo, colors) {
  addHalo({ at: [0, SEED_HEIGHT, 0], radius: 36, ember: 0.3 }, AMBER);
  addMoving({
    at: [0, SEED_HEIGHT, 0], spin: [0, 0.22, 0], bob: [1.3, 0.5, 0],
    build(_, glow) {
      bipyramid(glow, 9.5, 20, 20, AMBER, { leaf: 1, foot: '#ff9a3c' });
    },
  });
  addMoving({
    at: [0, SEED_HEIGHT, 0], spin: [0, -0.35, 0], bob: [0.9, 0.42, 1],
    build(_, glow) {
      for (let i = 0; i < 9; i++) {
        const a = i * 0.7 * TAU, r = 15 + (i % 3) * 2.5, size = 0.7 + (i % 4) * 0.35;
        glow.tube(0, size, size * 2, 4, i % 3 ? AMBER : colors.glow, { at: [Math.sin(a) * r, ((i * 5) % 17) - 8, Math.cos(a) * r], leaf: 1 });
        glow.tube(size, 0, size * 2, 4, i % 3 ? AMBER : colors.glow, { at: [Math.sin(a) * r, ((i * 5) % 17) - 8 - size * 2, Math.cos(a) * r], leaf: 1 });
      }
    },
  });
  addBeam({ at: [0, PLATFORM, 0], radius: 2.6, height: 230 }, colors.glow);
}

export function buildHeartRing({ stone, glow, colors, solids, anchors, arms, addMoving, addBeam, addHalo }) {
  ringStones(stone, glow, colors);
  banners(stone);
  compass(stone, glow, arms);
  platform(stone, glow, solids, colors);
  colonnade(stone, solids, colors);
  ringSolids(solids);
  floatingStones(addMoving, colors);
  seed(addMoving, addBeam, addHalo, colors);
  socketPedestal(stone, glow, solids, { y: PLATFORM, z: 17 }, colors);
  anchors.socket = [0, PLATFORM, 20];
  anchors.lamp = [0, 138, 0];
  anchors.seed = [0, SEED_HEIGHT, 0];
}
