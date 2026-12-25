// What people built around the Glasswater lake: the Tide Light on its island,
// a long jetty with boats moored to it, channel buoys and layered skerries.
import { TAU } from '../core/math.js';
import { cloth, pennant } from './cloth.js';
import { lampPost, stairs, taperedShaft, tier } from './masonry.js';

const TIMBER = '#8f6448', DARK_TIMBER = '#6d4a36', CREAM = '#f6ead0', CORAL = '#d4583a', AMBER = '#ffc45e';

/** A stout banded lighthouse with a keeper's house, seen from every shore. */
export function buildTideLight({ stone, glow, colors, solids, anchors }) {
  const step = 2, top = 30;
  tier(stone, { bottom: -5, top: step, radius: 9.5, sides: 10, chamfer: 0.6, flare: 2.4 }, colors.stone);
  stairs(stone, solids, { width: 4.4, start: 13, end: 8.6, bottom: 0, top: step, step: 0.34 }, CREAM);
  taperedShaft(stone, { bottom: step - 0.4, top: 9, wide: 5, narrow: 4.2, courses: 2 }, colors.stone, { foot: '#a98f72' });
  for (let i = 0; i < 6; i++) { // broad painted bands, so it never passes for a relay
    const wide = 4 - i * 0.24;
    stone.tube(wide - 0.24, wide, 3.5, 10, i % 2 ? CREAM : CORAL, { at: [0, 10.7 + i * 3.4, 0], leaf: 0.65 });
  }
  tier(stone, { bottom: top - 0.8, top: top + 0.6, radius: 4.7, sides: 10, chamfer: 0.3 }, colors.trim);
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * TAU;
    stone.box(0.18, 1.3, 0.18, DARK_TIMBER, { at: [Math.sin(a) * 4.3, top + 1.2, Math.cos(a) * 4.3] });
    if (i % 2) stone.box(0.34, 4.4, 0.34, colors.trim, { at: [Math.sin(a) * 2.5, top + 2.6, Math.cos(a) * 2.5] });
  }
  stone.ring(4.3, 0.12, 10, DARK_TIMBER, { at: [0, top + 1.9, 0], turn: [TAU / 4, 0, 0] });
  glow.tube(2.1, 2.1, 3.8, 10, AMBER, { at: [0, top + 2.6, 0] });
  stone.tube(0.3, 3.9, 3.4, 10, colors.trim, { at: [0, top + 6.4, 0], leaf: 0.5 });
  stone.tube(0.08, 0.14, 3, 5, DARK_TIMBER, { at: [0, top + 9.2, 0] });
  glow.box(1.5, 2.6, 0.3, AMBER, { at: [0, step + 1.5, 4.75] });
  for (const y of [13, 20, 26]) glow.box(0.7, 1.3, 0.4, AMBER, { at: [0, y, 4 - (y - 9) * 0.075] });
  // The keeper's house leans against the tower.
  stone.box(6.4, 4.2, 5.4, CREAM, { at: [-6.6, step + 1.8, -1], leaf: 0.4 });
  for (const side of [-1, 1]) stone.box(7.2, 0.4, 4, CORAL, { at: [-6.6, step + 4.8, -1 + side * 1.6], turn: [side * 0.6, 0, 0], leaf: 0.5 });
  for (const x of [-8, -5.6]) glow.box(0.9, 1.1, 0.2, AMBER, { at: [x, step + 2.2, 1.76] });
  for (const x of [-3.4, 3.4]) lampPost(stone, glow, { x, z: 13.2 }, colors.trim, colors.glow);
  solids.push(
    { shape: 'cylinder', x: 0, z: 0, radius: 9.4, bottom: -5, top: step }, { shape: 'cylinder', x: 0, z: 0, radius: 4.7, bottom: 0, top: top + 0.6 },
    { shape: 'cylinder', x: 0, z: 0, radius: 2.3, bottom: top, top: top + 7 }, { shape: 'box', x: -6.6, z: -1, halfX: 3.2, halfZ: 2.7, yaw: 0, bottom: 0, top: step + 5.4, rise: 0 },
  );
  anchors.lamp = [0, top + 2.6, 0];
}

/** An open boat with one lateen sail, afloat at local height 0. */
function boat(stone, solids, x, z, sail) {
  for (const side of [-1, 1]) stone.box(0.22, 1.1, 5.4, '#2f7f86', { at: [x + side * 0.95, 0.45, z], turn: [0, 0, -side * 0.28], leaf: 0.5 });
  for (const end of [-1, 1]) stone.tube(0.1, 1.1, 1.8, 4, '#2f7f86', { at: [x, 0.5, z + end * 3.2], turn: [end * TAU / 4, 0, 0], stretch: [1, 1, 0.5], leaf: 0.5 });
  stone.box(1.8, 0.2, 5.2, TIMBER, { at: [x, 0.3, z] });
  stone.tube(0.07, 0.12, 7.4, 5, DARK_TIMBER, { at: [x, 4, z + 0.6] });
  cloth(stone, [[x, 7.4, z + 0.6], [x + 0.6, 1.5, z - 3.2], [x, 1.3, z + 0.7]], sail, '#d9b58a');
  cloth(stone, [[x, 6.6, z + 0.7], [x, 1.3, z + 0.8], [x + 0.4, 1.4, z + 3.2]], CREAM, '#d9c39c');
  solids.push({ shape: 'box', x, z, halfX: 1.2, halfZ: 3.4, yaw: 0, bottom: -2, top: 0.9, rise: 0 });
}

/** A timber jetty running out along +z to a wide landing; pinned to the water. */
export function buildJetty({ stone, glow, colors, solids }) {
  const deck = 2, long = 54, half = 1.7;
  for (let z = -8; z < long; z += 3) {
    stone.box(half * 2, 0.24, 2.84, (z / 3) % 2 ? TIMBER : '#9c7252', { at: [0, deck - 0.12, z + 1.5], jitter: 0.03 });
    if (z < -2 || z % 2) continue;
    for (const x of [-half, half]) stone.tube(0.2, 0.24, 9, 5, DARK_TIMBER, { at: [x, deck - 3.6, z] });
  }
  stone.box(11, 0.3, 9, TIMBER, { at: [0, deck - 0.1, long + 4], jitter: 0.04 });
  for (const x of [-5, 5]) for (const z of [long, long + 8]) stone.tube(0.26, 0.3, 11, 6, DARK_TIMBER, { at: [x, deck - 3.6, z] });
  for (const [x, z] of [[half, 8], [-half, 23], [half, 38], [-5, long], [5, long + 8]]) lampPost(stone, glow, { x, y: deck, z }, DARK_TIMBER, colors.glow);
  stone.tube(0.12, 0.16, 8, 5, DARK_TIMBER, { at: [-5, deck + 4, long + 8] });
  pennant(stone, { x: -5, y: deck + 7.8, z: long + 8, length: 4.4, drop: 1.8 }, CORAL, '#93301f');
  for (const [x, z, size] of [[3.6, long + 1.6, 1.3], [3.2, long + 3.2, 0.9]]) {
    stone.box(size, size, size, '#b98a5e', { at: [x, deck + size / 2, z], turn: [0, size, 0] });
    solids.push({ shape: 'box', x, z, halfX: size / 2, halfZ: size / 2, yaw: size, bottom: deck, top: deck + size, rise: 0 });
  }
  boat(stone, solids, 3.6, 30, CORAL);
  boat(stone, solids, -7.4, long + 4, '#efb04e');
  solids.push(
    { shape: 'box', x: 0, z: (long - 8) / 2, halfX: half, halfZ: (long + 8) / 2, yaw: 0, bottom: deck - 0.3, top: deck, rise: 0 },
    { shape: 'box', x: 0, z: long + 4, halfX: 5.5, halfZ: 4.5, yaw: 0, bottom: deck - 0.3, top: deck + 0.05, rise: 0 },
  );
}

/** A painted channel buoy; pairs of them mark the deep water. */
export function buildBuoy({ stone, glow, colors, solids }) {
  stone.tube(1.5, 1.1, 1.1, 8, colors.trim, { at: [0, 0.2, 0], leaf: 0.5 });
  for (let i = 0; i < 3; i++) stone.tube(0.95 - i * 0.28, 1.25 - i * 0.28, 1.1, 6, i % 2 ? CREAM : CORAL, { at: [0, 1.2 + i * 1.1, 0], leaf: 0.6 });
  glow.blob(0.55, 0, AMBER, { at: [0, 4.6, 0] });
  solids.push({ shape: 'cylinder', x: 0, z: 0, radius: 1.5, bottom: -4, top: 4 });
}

/** Stacked slabs of pale rock: broad dry tops over a dark waterline. */
export function buildSkerry({ stone, colors, solids }) {
  for (const [x, z, radius, height] of [[0, 0, 4.4, 5.4], [5.2, 1.8, 3.2, 3], [-4.2, 3.4, 2.7, 2], [1.4, -4.6, 2.4, 3.8]]) {
    const turn = stone.random() * 2;
    tier(stone, { x, z, bottom: -6, top: height * 0.45, radius: radius * 1.12, sides: 7, turn, chamfer: 0.35, flare: 0.8 }, '#a98a6e', { foot: '#5f5a58', jitter: 0.16 });
    tier(stone, { x: x + 0.3, z, bottom: height * 0.4, top: height, radius: radius * 0.86, sides: 7, turn: turn + 0.4, chamfer: 0.4 }, colors.stone, { jitter: 0.16 });
    solids.push({ shape: 'cylinder', x, z, radius: radius * 0.95, bottom: -6, top: height });
  }
}
