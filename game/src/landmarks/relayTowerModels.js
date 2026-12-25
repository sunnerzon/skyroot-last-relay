// The three relay towers. One language (tapered shaft, copper bands, crescent
// blades around a lamp) spoken in three regional accents.
import { TAU } from '../core/math.js';
import { arcBlock, arcInlay, lampPost, pillar, socketPedestal, stairs, taperedShaft, tier } from './masonry.js';

const PLINTH = 2.4;

/** Two facing crescents that turn around the lamp once the tower has power. */
function crescentBlades(addMoving, { y, radius, tilt, facing = 0 }, color, trim, glowColor) {
  addMoving({
    at: [0, y, 0], spin: [0, 0.7, 0], turn: [tilt, facing, 0], powered: true,
    build(stone, glow) {
      for (const side of [0, Math.PI]) {
        const arc = { centre: [0, 0, 0], from: side + 0.35, to: side + Math.PI - 0.35 };
        arcBlock(stone, { ...arc, inner: radius * 0.8, outer: radius, depth: 0.7, bevel: 0.25, steps: 8 }, color, { leaf: 0.4 });
        arcBlock(stone, { ...arc, inner: radius * 0.98, outer: radius * 1.05, depth: 0.9, bevel: 0.15, steps: 8 }, trim, { leaf: 0.6 });
        arcInlay(glow, { ...arc, radius: radius * 0.89, width: 0.26, depth: 0.78, steps: 8 }, glowColor);
      }
    },
  });
}

/** The lamp dark, or awake with a halo and a shaft of light seen across the land. */
function lamp({ stone, glow, colors, anchors, addHalo, addBeam }, y) {
  stone.tube(1.5, 0.7, 0.9, 8, colors.trim, { at: [0, y - 1.7, 0] });
  glow.blob(1.35, 1, colors.glow, { at: [0, y, 0], leaf: 0.08 });
  stone.tube(0, 0.9, 1.6, 8, colors.trim, { at: [0, y + 1.9, 0] });
  addHalo({ at: [0, y, 0], radius: 11 }, colors.glow);
  addBeam({ at: [0, y + 2, 0], radius: 1, height: 130 }, colors.glow);
  anchors.lamp = [0, y, 0];
}

/** Base platform, stairs to it from local +z, and the socket in front. */
function plinth(parts, radius) {
  const { stone, glow, colors, solids, anchors } = parts;
  tier(stone, { bottom: -3, top: PLINTH / 2, radius: radius + 2.4, sides: 12, flare: 0.8 }, colors.stone);
  tier(stone, { bottom: 0, top: PLINTH, radius, sides: 12 }, colors.stone);
  solids.push({ shape: 'cylinder', x: 0, z: 0, radius: radius + 2.2, bottom: -3, top: PLINTH / 2 }, { shape: 'cylinder', x: 0, z: 0, radius, bottom: -3, top: PLINTH });
  stairs(stone, solids, { width: 5, start: radius + 5.6, end: radius - 0.3, bottom: 0, top: PLINTH, step: 0.3 }, colors.stone);
  socketPedestal(stone, glow, solids, { y: PLINTH, z: radius - 2.4 }, colors);
  anchors.socket = [1.9, PLINTH, radius - 2.2];
  for (const x of [-3.6, 3.6]) lampPost(stone, glow, { x, z: radius + 5.4 }, colors.trim, colors.glow);
}

function bands(stone, glow, heights, radiusAt, colors) {
  for (const y of heights) {
    stone.tube(radiusAt(y) + 0.45, radiusAt(y) + 0.45, 0.8, 8, colors.trim, { at: [0, y, 0], leaf: 0.5 });
    glow.tube(radiusAt(y) + 0.3, radiusAt(y) + 0.3, 0.22, 8, colors.glow, { at: [0, y + 0.72, 0] });
  }
}

/** Glasswater: a pale slender spire with water-carrying ribs. */
export function buildGlasswaterRelay(parts) {
  const { stone, glow, colors, solids, addMoving } = parts;
  plinth(parts, 8.5);
  taperedShaft(stone, { bottom: PLINTH - 0.5, top: 24, wide: 3.4, narrow: 1.35, courses: 7 }, colors.stone, { foot: '#cdb491' });
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * TAU + TAU / 8;
    stone.box(0.8, 11, 2.6, colors.stone, { at: [Math.sin(a) * 3.6, 6.6, Math.cos(a) * 3.6], turn: [-0.19, a, 0, 'YXZ'] });
    glow.box(0.2, 8.5, 0.12, colors.glow, { at: [Math.sin(a) * 5, 6.6, Math.cos(a) * 5], turn: [-0.19, a, 0, 'YXZ'] });
  }
  bands(stone, glow, [9, 16, 23], (y) => 3.4 - y * 0.085, colors);
  for (const [y, wide] of [[11.2, 5.6], [17.8, 4.2]]) { // stone bowls, one above the other, like a fountain
    stone.tube(wide, 1.8, 2.2, 10, colors.stone, { at: [0, y, 0], foot: '#a98f72' });
    stone.tube(wide + 0.3, wide + 0.3, 0.5, 10, colors.trim, { at: [0, y + 1.2, 0], leaf: 0.5 });
    glow.tube(wide - 0.4, wide - 0.4, 0.1, 10, colors.glow, { at: [0, y + 1.5, 0] });
    solids.push({ shape: 'cylinder', x: 0, z: 0, radius: wide, bottom: y - 0.4, top: y + 1.5 });
  }
  lamp(parts, 27.4);
  crescentBlades(addMoving, { y: 27.4, radius: 5.6, tilt: 0.28 }, '#f1e2c6', colors.trim, colors.glow);
  solids.push({ shape: 'cylinder', x: 0, z: 0, radius: 3.6, bottom: 0, top: 25 });
}

/** Copperwind: stacked terraces and a big wheel that never quite stops. */
export function buildCopperwindRelay(parts) {
  const { stone, glow, colors, solids, addMoving } = parts;
  plinth(parts, 9.5);
  [[5.6, 7], [4.4, 13], [3.2, 19]].forEach(([radius, top], i) => {
    tier(stone, { bottom: PLINTH - 0.4 + (i ? [0, 4.4, 10.4][i] : 0), top, radius, sides: 6, turn: i * 0.52, chamfer: 0.6, flare: 0.8 }, ['#b8623f', '#c9774f', '#d98d60'][i]);
    stone.tube(radius + 0.25, radius + 0.25, 0.5, 6, '#e3b070', { at: [0, top - 1.1, 0], turn: [0, i * 0.52, 0], leaf: 0.5 });
  });
  taperedShaft(stone, { bottom: 18.5, top: 26.5, wide: 2, narrow: 1.2, courses: 3, sides: 6 }, '#d98d60');
  bands(stone, glow, [21.5, 25.5], (y) => 4.2 - y * 0.11, colors);
  for (const side of [-1, 1]) { // stepped shoulders: a red mesa from far away
    [[7.4, 3.8, 11.5], [11, 2.8, 6.5]].forEach(([x, half, top], i) => {
      stone.box(half * 2, top + 1, half * 1.7, i ? '#b8623f' : '#c9774f', { at: [side * x, top / 2 - 0.5, -1.5], foot: '#8f4a33' });
      stone.box(half * 2 + 0.6, 0.7, half * 1.7 + 0.6, '#e3b070', { at: [side * x, top, -1.5], leaf: 0.5 });
      solids.push({ shape: 'box', x: side * x, z: -1.5, halfX: half, halfZ: half * 0.85, yaw: 0, bottom: -1, top: top + 0.35, rise: 0 });
    });
  }
  lamp(parts, 30);
  crescentBlades(addMoving, { y: 30, radius: 6.8, tilt: -0.22, facing: 1.2 }, '#e8a878', colors.trim, colors.glow);
  solids.push({ shape: 'cylinder', x: 0, z: 0, radius: 5.8, bottom: 0, top: 7 }, { shape: 'cylinder', x: 0, z: 0, radius: 4.4, bottom: 6, top: 13 }, { shape: 'cylinder', x: 0, z: 0, radius: 3.2, bottom: 12, top: 26 });
}

/** Whisperwood: a bundle of slate columns grown through with crystal. */
export function buildWhisperwoodRelay(parts) {
  const { stone, glow, colors, solids, addMoving } = parts;
  plinth(parts, 8.5);
  taperedShaft(stone, { bottom: PLINTH - 0.5, top: 26, wide: 2.3, narrow: 1.2, courses: 5, sides: 6, twist: 0.2 }, colors.stone);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * TAU, height = 9 + ((i * 7) % 5) * 2.2;
    stone.tube(0.75, 1.1, height, 6, i % 2 ? '#7a83a0' : colors.stone, { at: [Math.sin(a) * 2.7, PLINTH + height / 2 - 0.4, Math.cos(a) * 2.7], turn: [Math.cos(a) * -0.05, 0, Math.sin(a) * 0.05] });
    if (i % 2) continue;
    glow.tube(0, 0.6, 3.4, 6, colors.glow, { at: [Math.sin(a) * 4.4, PLINTH + 1.4, Math.cos(a) * 4.4], turn: [Math.cos(a) * 0.35, 0, -Math.sin(a) * 0.35], leaf: 0.5 });
  }
  bands(stone, glow, [18, 24], (y) => 2.6 - y * 0.05, colors);
  for (let i = 0; i < 5; i++) { // slabs splayed like antlers, each ending in crystal
    const a = (i / 5) * TAU + 0.3, lean = 0.72, along = (d) => [Math.sin(a) * (1.4 + Math.sin(lean) * d), 15.6 + Math.cos(lean) * d, Math.cos(a) * (1.4 + Math.sin(lean) * d)];
    stone.box(1.9, 10, 0.8, i % 2 ? '#7a83a0' : colors.stone, { at: along(5), turn: [lean, a, 0, 'YXZ'], foot: colors.trim });
    glow.tube(0, 0.62, 3.6, 5, colors.glow, { at: along(11.4), turn: [lean, a, 0, 'YXZ'], leaf: 0.5 });
  }
  lamp(parts, 29.4);
  crescentBlades(addMoving, { y: 29.4, radius: 5.8, tilt: 0.4 }, '#aab2cc', colors.trim, colors.glow);
  solids.push({ shape: 'cylinder', x: 0, z: 0, radius: 3.7, bottom: 0, top: 26 });
  for (const [x, z, height, broken] of [[-13, -5, 7, false], [13, -4, 4, true], [-8, -13, 5, true]]) pillar(stone, solids, { x, z, height, radius: 0.9, broken }, colors.stone, colors.trim);
}
