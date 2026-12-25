// What stands in the Whisperwood: the column gate over the road, the
// Pinewatch platform and the clusters of glowing crystal.
import { crystalShard } from '../flora/plantModels.js';
import { TAU } from '../core/math.js';
import { arcBlock, arcInlay, lampPost, stairs, tier } from './masonry.js';

/** Three stone frames in a row; the road runs through them. */
export function buildColumnGate({ stone, glow, colors, solids, anchors }) {
  const spread = 6.2;
  [[-13, 12], [0, 15.5], [13, 11]].forEach(([z, height], row) => {
    for (const side of [-1, 1]) {
      const x = side * spread;
      tier(stone, { x, z, bottom: -2, top: 1.4, radius: 2.1, sides: 8, chamfer: 0.35 }, colors.trim);
      stone.tube(1.05, 1.4, height, 8, colors.stone, { at: [x, height / 2 + 1, z], foot: '#727b99' });
      stone.tube(1.75, 1.15, 1.3, 8, colors.trim, { at: [x, height + 1.4, z] });
      for (const front of [-1, 1]) glow.box(0.28, height * 0.62, 0.16, colors.glow, { at: [x, height * 0.52 + 1, z + front * 1.24] });
      solids.push({ shape: 'cylinder', x, z, radius: 1.75, bottom: -2, top: height + 2 });
    }
    if (row === 2) {
      stone.box(5.4, 1.7, 2.6, colors.stone, { at: [-spread + 1.6, height + 2.8, z], turn: [0, 0, -0.06] });
      return;
    }
    stone.box(spread * 2 + 4.6, 1.9, 3, colors.stone, { at: [0, height + 2.9, z] });
    stone.box(spread * 2 + 5.6, 0.6, 3.6, colors.trim, { at: [0, height + 4.1, z] });
    solids.push({ shape: 'box', x: 0, z, halfX: spread + 2.6, halfZ: 1.7, yaw: 0, bottom: height + 1.9, top: height + 4.4, rise: 0 });
    if (row !== 1) return;
    const crest = { centre: [0, height + 8, z], from: 0.6, to: TAU - 0.6 };
    arcBlock(stone, { ...crest, inner: 2.7, outer: 4, depth: 1.3, bevel: 0.25, steps: 12 }, colors.stone);
    arcInlay(glow, { ...crest, radius: 3.35, width: 0.3, depth: 1.36, steps: 12 }, colors.glow);
  });
  for (const [x, z, height] of [[-15, 4, 5], [16, -7, 7.5], [-17, -14, 3.4], [15, 14, 4]]) {
    stone.tube(0.95, 1.2, height, 7, colors.stone, { at: [x, height / 2 - 0.3, z], turn: [0.06, 0, x * 0.006], jitter: 0.08 });
    solids.push({ shape: 'cylinder', x, z, radius: 1.3, bottom: -2, top: height });
  }
  anchors.socket = [0, 0, 5];
  anchors.lamp = [0, 23.5, 0];
}

/** A roofed platform on stone legs, reached by one long flight of steps. */
export function buildLookout({ stone, glow, colors, solids, anchors }) {
  const deck = 9.6, half = 5.4;
  for (const [x, z] of [[-4.2, -4.2], [4.2, -4.2], [-4.2, 4.2], [4.2, 4.2]]) {
    tier(stone, { x, z, bottom: -3, top: 1, radius: 1.5, sides: 6, chamfer: 0.3 }, colors.stone);
    stone.tube(0.75, 1.05, deck, 6, colors.stone, { at: [x, deck / 2, z] });
    stone.tube(0.16, 0.2, 4, 6, colors.trim, { at: [x * 1.12, deck + 2, z * 1.12] });
    solids.push({ shape: 'cylinder', x, z, radius: 1.2, bottom: -3, top: deck });
  }
  stone.box(half * 2, 0.7, half * 2, colors.trim, { at: [0, deck - 0.35, 0] });
  stone.box(half * 2 + 0.8, 0.35, half * 2 + 0.8, '#6d4a36', { at: [0, deck - 0.85, 0] });
  solids.push({ shape: 'box', x: 0, z: 0, halfX: half, halfZ: half, yaw: 0, bottom: deck - 1, top: deck, rise: 0 });
  for (const [x, z, w, d] of [[-half, 0, 0.18, half * 2], [half, 0, 0.18, half * 2], [0, -half, half * 2, 0.18]]) {
    stone.box(w, 0.18, d, '#6d4a36', { at: [x, deck + 1.1, z] });
    stone.box(w, 0.12, d, '#6d4a36', { at: [x, deck + 0.6, z] });
    solids.push({ shape: 'box', x, z, halfX: w / 2 + 0.05, halfZ: d / 2 + 0.05, yaw: 0, bottom: deck, top: deck + 1.15, rise: 0 });
  }
  stone.tube(0.5, 8.2, 3.6, 4, '#a85a40', { at: [0, deck + 5.7, 0], turn: [0, TAU / 8, 0], foot: '#7d3f2e' });
  glow.blob(0.75, 1, colors.glow, { at: [0, deck + 8.1, 0] });
  stairs(stone, solids, { width: 3, start: half + 20, end: half - 0.4, bottom: 0, top: deck, step: 0.4 }, '#9c7252');
  for (const x of [-2.3, 2.3]) lampPost(stone, glow, { x, z: half + 20.5 }, colors.trim, colors.glow);
  anchors.socket = [0, deck, -2];
  anchors.lamp = [0, deck + 8.1, 0];
}

/** Man-high crystals bursting out of dark rock. */
export function buildCrystalCluster({ stone, glow, colors, solids }) {
  for (let i = 0; i < 9; i++) {
    const a = i * 2.4, r = i ? 1.2 + i * 0.36 : 0, height = i ? 7.5 - i * 0.55 : 9.5;
    crystalShard(glow, Math.sin(a) * r, Math.cos(a) * r, height, 0.42 + height * 0.1, i ? 0.22 + i * 0.045 : 0.04, a);
  }
  for (let i = 0; i < 9; i++) {
    const a = i * 0.72, r = 3.6 + stone.random() * 1.4, size = 1 + stone.random() * 1.3;
    stone.blob(size, 0, i % 2 ? colors.stone : colors.trim, { at: [Math.sin(a) * r, size * 0.15, Math.cos(a) * r], jitter: 0.2 });
  }
  solids.push({ shape: 'cylinder', x: 0, z: 0, radius: 3, bottom: -2, top: 6 });
}
