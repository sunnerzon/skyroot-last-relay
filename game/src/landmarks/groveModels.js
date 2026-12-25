// Forest scenery of the Whisperwood: pillar gates over the road, fallen
// trunks and the giant elder pines that show where the forest is from afar.
import { branchTier } from '../flora/forestPlants.js';
import { crystalShard } from '../flora/plantModels.js';
import { TAU } from '../core/math.js';

/** Two leaning pillars under one rough lintel, wide enough for the road. */
export function buildStoneGate({ stone, glow, colors, solids, ground }) {
  const spread = 5.6, height = 8.5, lintel = Math.max(ground(-spread, 0), ground(spread, 0)) + height;
  for (const side of [-1, 1]) {
    const x = side * spread, foot = ground(x, 0);
    stone.tube(0.95, 1.45, lintel - foot + 1.5, 5, colors.stone, { at: [x, (lintel + foot - 1.5) / 2, 0], turn: [0, side, side * 0.05], foot: '#5c6680', jitter: 0.1 });
    glow.box(0.24, height * 0.5, 0.2, colors.glow, { at: [x * 0.99, foot + height * 0.5, 1.12] });
    glow.box(0.24, height * 0.5, 0.2, colors.glow, { at: [x * 0.99, foot + height * 0.5, -1.12] });
    crystalShard(glow, x + side * 1.9, 0.6, 2.4, 0.4, 0.4, side * 1.4);
    solids.push({ shape: 'cylinder', x, z: 0, radius: 1.35, bottom: foot - 2, top: lintel });
  }
  stone.box(spread * 2 + 4.4, 1.5, 2.1, colors.stone, { at: [0, lintel + 0.6, 0], turn: [0, 0.03, 0.04], jitter: 0.12 });
  solids.push({ shape: 'box', x: 0, z: 0, halfX: spread + 2, halfZ: 1, yaw: 0, bottom: lintel - 0.2, top: lintel + 1.4, rise: 0 });
}

/** A mossy trunk lying along x, with its torn roots and mushrooms on top. */
export function buildFallenLog({ stone, glow, colors, solids, ground }) {
  const half = 6.5, left = ground(-half, 0), right = ground(half, 0), tilt = Math.atan2(right - left, half * 2);
  const middle = (left + right) / 2 + 0.75;
  stone.tube(0.75, 1.15, half * 2, 8, '#6a5664', { at: [0, middle, 0], turn: [0, 0, TAU / 4 + tilt], foot: '#43384a', leaf: 0.4, jitter: 0.06 });
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * TAU;
    stone.tube(0.05, 0.34, 2.3, 4, '#53424f', { at: [half + 0.3, right + 0.95 + Math.cos(a) * 1.2, Math.sin(a) * 1.2], turn: [Math.sin(a) * 1.3, 0, 0, 'XYZ'], leaf: 0.6 });
  }
  for (const [x, size] of [[-4.4, 0.7], [-1.2, 1.05], [-0.3, 0.6], [2.7, 0.8]]) {
    const y = middle + Math.sin(tilt) * x + 0.85;
    stone.tube(0.1 * size, 0.15 * size, size, 5, '#cfd9d2', { at: [x, y + size / 2, 0.2], leaf: 1 });
    glow.tube(0.2 * size, 0.62 * size, 0.4 * size, 7, colors.glow, { at: [x, y + size, 0.2] });
  }
  solids.push({ shape: 'box', x: 0, z: 0, halfX: half, halfZ: 0.9, yaw: 0, bottom: Math.min(left, right) - 1, top: middle + 0.7, rise: 0 });
}

/** A thirty-metre pine on spreading roots, with a few lights in its branches. */
export function buildElderPine({ stone, glow, colors, solids }) {
  stone.tube(0.5, 1.9, 24, 8, '#57475a', { at: [0, 11, 0], foot: '#352d3e', leaf: 0.5 });
  for (let i = 0; i < 6; i++) {
    const a = i * 1.05 + 0.3;
    stone.tube(0.1, 0.85, 5, 4, '#463a4b', { at: [Math.cos(a) * 2.4, 0.5, Math.sin(a) * 2.4], turn: [Math.sin(a) * 1.2, 0, -Math.cos(a) * 1.2], leaf: 0.5 });
  }
  for (const [y, radius, height, points] of [[10, 7.4, 6.5, 9], [14.5, 6.3, 6.5, 8], [19, 5, 6.2, 8], [23.2, 3.7, 5.8, 7], [27, 2.3, 6, 6]]) branchTier(stone, y, radius, height, points);
  for (const [x, y, z] of [[4.6, 8.2, 1.5], [-3.6, 8, 3.4], [-1.4, 7.6, -5], [2.8, 12.4, -3.4]]) {
    stone.tube(0.03, 0.03, 1.6, 3, '#463a4b', { at: [x, y + 1.1, z], leaf: 1 });
    glow.blob(0.36, 0, colors.glow, { at: [x, y, z] });
  }
  solids.push({ shape: 'cylinder', x: 0, z: 0, radius: 1.9, bottom: -3, top: 22 });
}
