// Small old stonework that gives open land something to walk to: field walls,
// a ruined house, standing stones and arches drowned in the shallows.
import { arcBlock, pillar } from './masonry.js';

/** Twelve metres of tumbled field wall along x, following the slope. */
export function buildLowWall({ stone, colors, solids, ground }) {
  for (let i = 0; i < 8; i++) {
    const x = -5.25 + i * 1.5, foot = ground(x, 0), height = i === 5 ? 0.35 : 0.8 + stone.random() * 0.45;
    stone.box(1.56, height + 0.8, 0.8, i % 3 ? colors.stone : colors.trim, { at: [x, foot + height / 2 - 0.4, 0], turn: [0, (stone.random() - 0.5) * 0.16, 0], jitter: 0.07 });
    if (i % 3 === 1) stone.box(1, 0.4, 0.95, colors.trim, { at: [x, foot + height + 0.12, 0], turn: [0, 0.2, 0.06], jitter: 0.05 });
    solids.push({ shape: 'box', x, z: 0, halfX: 0.78, halfZ: 0.4, yaw: 0, bottom: foot - 1, top: foot + height, rise: 0 });
  }
}

/** Two broken walls of a house, its doorway still standing. */
export function buildRuinCorner({ stone, glow, colors, solids }) {
  const wall = (x, z, width, height, depth) => {
    stone.box(width, height + 1.5, depth, colors.stone, { at: [x, height / 2 - 0.75, z], jitter: 0.08 });
    solids.push({ shape: 'box', x, z, halfX: width / 2, halfZ: depth / 2, yaw: 0, bottom: -2, top: height, rise: 0 });
  };
  stone.box(9.4, 0.5, 9.4, colors.trim, { at: [0, -0.05, 0], jitter: 0.05 });
  for (const [z, height] of [[-4, 4.6], [-2.4, 3.8], [-0.8, 2.6], [0.8, 1.5], [2.4, 0.8]]) wall(-4.3, z, 0.8, height, 1.65);
  wall(-3.1, -4.3, 1.6, 4.4, 0.8);
  wall(-1.5, -4.3, 1.6, 4.9, 0.8);
  wall(2.1, -4.3, 1.4, 4.7, 0.8);
  wall(3.6, -4.3, 1.6, 2.2, 0.8);
  arcBlock(stone, { centre: [0.35, 4.1, -4.3], inner: 1.05, outer: 1.9, depth: 0.95, from: -1.57, to: 1.57, bevel: 0.08, steps: 6 }, colors.trim);
  pillar(stone, solids, { x: 3.2, z: 2.8, height: 3.2, radius: 0.5, broken: true }, colors.stone, colors.trim);
  glow.box(0.16, 1.6, 0.12, colors.glow, { at: [-1.5, 2.4, -3.86] });
}

/** A tall slab with a lit groove; pairs of them line the way to the Heart Ring. */
export function buildStandingStone({ stone, glow, colors, solids }) {
  stone.tube(0.62, 1.25, 8, 4, colors.stone, { at: [0, 2.7, 0], turn: [0.03, 0.785, -0.03], stretch: [1.25, 1, 0.8], foot: colors.trim, jitter: 0.1 });
  stone.box(2.8, 0.6, 2.3, colors.trim, { at: [0, 0, 0], jitter: 0.06 });
  for (const side of [-1, 1]) glow.box(0.2, 3.1, 0.12, colors.glow, { at: [0, 3.2, side * 0.72], turn: [-side * 0.055, 0, 0] });
  solids.push({ shape: 'cylinder', x: 0, z: 0, radius: 1.1, bottom: -2, top: 6.6 });
}

/** A colonnade the lake has taken: one whole arch, one snapped, one stump. */
export function buildDrownedArch({ stone, glow, colors, solids, ground }) {
  [[-6.4, 6.4], [-1.6, 6.8], [3.2, 5.4], [7.6, 2.4]].forEach(([x, height], i) => {
    const foot = ground(x, 0) - 1;
    stone.tube(0.62, 0.8, height - foot, 8, colors.stone, { at: [x, (height + foot) / 2, 0], turn: [0, 0, i > 1 ? 0.05 : 0], foot: colors.trim });
    stone.box(2, 0.5, 2, colors.trim, { at: [x, height + 0.2, 0], turn: [0, 0, i > 1 ? 0.1 : 0] });
    glow.box(0.16, 1.6, 0.12, colors.glow, { at: [x, height - 1.7, 0.72] });
    solids.push({ shape: 'cylinder', x, z: 0, radius: 0.95, bottom: foot - 1, top: height + 0.4 });
  });
  arcBlock(stone, { centre: [-4, 6.9, 0], inner: 1.75, outer: 2.9, depth: 1.4, from: -1.57, to: 1.57, bevel: 0.1, steps: 8 }, colors.stone);
  arcBlock(stone, { centre: [0.8, 6.9, 0], inner: 1.75, outer: 2.9, depth: 1.4, from: -1.57, to: -0.35, bevel: 0.1, steps: 4 }, colors.stone);
}
