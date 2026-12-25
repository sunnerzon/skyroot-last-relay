// The old machines behind each region's wonders. Every one has its own
// outline and sleeps dark until a traveller wakes it (`powered` parts then turn).
import { cloth, pennant } from './cloth.js';
import { tier } from './masonry.js';
import { TAU } from '../core/math.js';

const TIMBER = '#7d4f38';

/** A bent mast with a slowly turning crown of hanging bells. */
export function buildWindChime({ stone, glow, colors, solids, addMoving }) {
  tier(stone, { bottom: -2, top: 0.7, radius: 3.2, sides: 7, chamfer: 0.3 }, colors.trim);
  for (const [x, y, lean, length, wide] of [[0, 3, 0, 6, 0.55], [0.35, 7.6, -0.14, 5, 0.42], [1.6, 11.6, -0.45, 4.6, 0.3]]) {
    stone.tube(wide * 0.75, wide, length, 6, colors.stone, { at: [x - 2, y, 0], turn: [0, 0, lean], jitter: 0.04 });
  }
  addMoving({
    at: [0.6, 13.3, 0], spin: [0, 0.35, 0], powered: true,
    build(turning, light) {
      turning.ring(2.5, 0.14, 14, colors.trim, { turn: [TAU / 4, 0, 0] });
      turning.box(5, 0.16, 0.2, TIMBER);
      turning.box(0.2, 0.16, 5, TIMBER);
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * TAU, x = Math.cos(a) * 2.5, z = Math.sin(a) * 2.5, length = 1.8 + (i % 3) * 1.1;
        turning.tube(0.03, 0.03, length, 3, TIMBER, { at: [x, -length / 2, z] });
        turning.tube(0.22, 0.62, 1.3, 7, '#c99a4b', { at: [x, -length - 0.5, z], leaf: 0.6 });
        light.blob(0.26, 0, colors.glow, { at: [x, -length - 1.3, z] });
      }
    },
  });
  for (let i = 0; i < 5; i++) {
    const a = i * 1.257 + 0.4;
    glow.box(0.5, 0.12, 0.5, colors.glow, { at: [Math.cos(a) * 2.4, 0.74, Math.sin(a) * 2.4], turn: [0, a, 0] });
  }
  solids.push({ shape: 'cylinder', x: 0, z: 0, radius: 3.2, bottom: -2, top: 0.7 }, { shape: 'cylinder', x: -2, z: 0, radius: 0.6, bottom: 0, top: 10 });
}

/** A mushroom as tall as a house, hung with lantern pods. */
export function buildSporeLantern({ stone, glow, colors, solids }) {
  stone.tube(0.95, 1.9, 10, 9, '#c9d2cf', { at: [0, 4, 0], foot: '#6d7d86', leaf: 0.7, jitter: 0.05 });
  stone.tube(1.2, 6.4, 3.2, 12, colors.stone, { at: [0, 10.4, 0], foot: colors.trim, leaf: 0.8, jitter: 0.1 });
  stone.tube(0.2, 1.25, 0.9, 12, colors.stone, { at: [0, 12.4, 0], leaf: 0.8 });
  glow.tube(5.8, 1, 0.9, 12, colors.glow, { at: [0, 8.4, 0] });
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * TAU, reach = 4.7 + (i % 2) * 0.8, drop = 1.4 + (i % 3) * 0.9;
    const x = Math.cos(a) * reach, z = Math.sin(a) * reach;
    stone.tube(0.04, 0.04, drop, 3, '#6d7d86', { at: [x, 8.8 - drop / 2, z], leaf: 1 });
    glow.blob(0.48, 1, colors.glow, { at: [x, 8.6 - drop, z], stretch: [1, 1.35, 1] });
    glow.blob(0.3, 0, colors.glow, { at: [Math.cos(a) * 3.8, 11.3, Math.sin(a) * 3.8] });
  }
  for (const [x, z, size] of [[3.1, 1.2, 1], [-2.6, 2.4, 0.7], [-1.2, -3.2, 0.85]]) { // its young
    stone.tube(0.16 * size, 0.3 * size, 2.4 * size, 6, '#c9d2cf', { at: [x, 0.8 * size, z], leaf: 0.7 });
    stone.tube(0.15 * size, 1.15 * size, 0.8 * size, 8, colors.stone, { at: [x, 2.2 * size, z], foot: colors.trim, leaf: 0.8 });
    glow.tube(1 * size, 0.3 * size, 0.2 * size, 8, colors.glow, { at: [x, 1.72 * size, z] });
  }
  solids.push({ shape: 'cylinder', x: 0, z: 0, radius: 1.7, bottom: -2, top: 12 });
}

/** A land-ship run aground: tilted hull, bare ribs and a torn sail. */
export function buildRustedSail({ stone, glow, colors, solids }) {
  const tilt = 0.2, rib = (x) => 2.3 * Math.sqrt(Math.max(0, 1 - (x / 8.4) ** 2));
  for (let i = 0; i < 7; i++) {
    const x = -6 + i * 2, wide = rib(x);
    for (const side of [-1, 1]) {
      if (side > 0 && (i === 4 || i === 5)) continue; // the open wound in her side
      stone.box(2.05, 2.8, 0.24, i % 2 ? colors.stone : colors.trim, { at: [x, 0.7 + Math.abs(x) * 0.07, side * wide], turn: [side * 0.3, -side * x * 0.045, 0], jitter: 0.06 });
    }
    stone.box(0.26, 0.26, wide * 2 + 0.6, TIMBER, { at: [x, 1.9 + Math.abs(x) * 0.08, 0] });
  }
  stone.box(12, 0.24, 3.4, TIMBER, { at: [0, 0.7, 0], jitter: 0.05 });
  stone.tube(0.14, 0.3, 5.4, 5, TIMBER, { at: [8.8, 3.1, 0], turn: [0, 0, -1.05] });
  stone.tube(0.2, 0.42, 16, 7, TIMBER, { at: [-0.7, 7.4, 0], turn: [0, 0, tilt * 0.6] });
  stone.tube(0.12, 0.16, 11, 5, TIMBER, { at: [-4, 4.3, 0], turn: [0, 0, 1.42] });
  cloth(stone, [[-1.5, 14.6, 0], [-3.4, 10.4, 0.9], [-8.6, 4.4, 0.5], [-4.6, 5, 1], [-0.9, 5.2, 0]], '#d5805a', '#a5502f');
  cloth(stone, [[-1.3, 14.2, 0], [0.1, 6.2, 0.1], [4.4, 5.1, 0.8], [5.6, 6.4, 0.5]], '#f0d9b0', '#d2b184');
  glow.blob(0.5, 1, colors.glow, { at: [-1.65, 15.8, 0] });
  for (const x of [-5, -3, -1, 1]) glow.blob(0.32, 1, colors.glow, { at: [x, 1.7, rib(x) + 0.42] });
  solids.push({ shape: 'box', x: 0, z: 0, halfX: 6.6, halfZ: 2.2, yaw: 0, bottom: -2, top: 0.85, rise: 0 }, { shape: 'cylinder', x: 0, z: 0, radius: 0.5, bottom: 0, top: 10 });
}

/** A twenty-metre signal mast; its streamers swing round once it wakes. */
export function buildPennantMast({ stone, glow, colors, solids, addMoving }) {
  tier(stone, { bottom: -2, top: 1.1, radius: 2.6, sides: 6, chamfer: 0.35 }, colors.stone);
  stone.tube(0.2, 0.5, 20, 7, TIMBER, { at: [0, 10.6, 0] });
  for (const [y, wide] of [[8, 1.7], [14, 1.2]]) {
    stone.tube(wide, wide * 0.5, 0.7, 6, colors.trim, { at: [0, y, 0] });
    glow.tube(wide * 0.8, wide * 0.8, 0.34, 6, colors.glow, { at: [0, y + 0.52, 0] });
  }
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * TAU, x = Math.cos(a) * 4.6, z = Math.sin(a) * 4.6;
    stone.tube(0.05, 0.05, Math.hypot(8, 4.6), 3, TIMBER, { at: [x / 2, 4, z / 2], turn: [-Math.atan2(z, 8), 0, Math.atan2(x, 8), 'ZXY'] });
    stone.box(0.9, 1.6, 0.9, colors.trim, { at: [x, 0.1, z], jitter: 0.08 });
  }
  addMoving({
    at: [0, 20.4, 0], spin: [0, 0.5, 0], powered: true,
    build(turning, light) {
      light.blob(0.62, 1, colors.glow, { at: [0, 0.6, 0] });
      for (let i = 0; i < 3; i++) {
        const y = -0.4 - i * 2.1;
        pennant(turning, { x: 0.2, y, z: 0, length: 7.4 - i * 1.3, drop: 1.8, sway: i % 2 ? 0.9 : -0.8 }, i % 2 ? '#f5e6c8' : colors.stone, i % 2 ? '#e3cda8' : colors.trim);
      }
    },
  });
  solids.push({ shape: 'cylinder', x: 0, z: 0, radius: 2.6, bottom: -2, top: 1.1 }, { shape: 'cylinder', x: 0, z: 0, radius: 0.5, bottom: 1, top: 20 });
}

/** Nine stone pipes in a curved bank, tallest in the middle, lit at the mouths. */
export function buildTideOrgan({ stone, glow, colors, solids }) {
  for (let i = 0; i < 9; i++) {
    const a = (i - 4) * 0.2, x = Math.sin(a) * 9, z = 9 - Math.cos(a) * 9 - 1.5, height = 12.5 - Math.abs(i - 4) * 2.1 - (i % 2) * 0.7;
    stone.box(2, 3.4, 2.9, colors.trim, { at: [x, 0, z], turn: [0, -a, 0], jitter: 0.04 });
    stone.tube(0.72, 0.6, height, 9, i % 2 ? colors.stone : '#c9b99a', { at: [x, 1.6 + height / 2, z] });
    stone.tube(0.92, 0.72, 0.5, 9, colors.trim, { at: [x, 1.7 + height, z] });
    glow.tube(0.66, 0.66, 0.3, 9, colors.glow, { at: [x, 1.95 + height, z] });
    glow.box(0.56, 0.9, 0.24, colors.glow, { at: [x - Math.sin(a) * 0.62, 3.2, z + Math.cos(a) * 0.62], turn: [0, -a, 0] });
    solids.push({ shape: 'cylinder', x, z, radius: 1.15, bottom: -2, top: 1.6 + height });
  }
}

/** A great tilted blade over an hour disc: the ridge people's sundial. */
export function buildSunDial({ stone, glow, colors, solids }) {
  tier(stone, { bottom: -2, top: 0.6, radius: 6.2, sides: 16, chamfer: 0.25 }, colors.stone);
  tier(stone, { bottom: 0.5, top: 0.95, radius: 2.4, sides: 8, chamfer: 0.15 }, colors.trim);
  const blade = [[0, 0.8, 3.4], [0, 0.8, -3.6], [0, 13, -5.4], [0, 11.6, -4]], thick = 0.42;
  for (const side of [-1, 1]) {
    const face = blade.map(([, y, z]) => [side * thick, y, z]);
    if (side < 0) face.reverse();
    stone.faces([face[0], face[1], face[2], face[0], face[2], face[3]], colors.stone);
  }
  for (let i = 0; i < 4; i++) {
    const [, y0, z0] = blade[i], [, y1, z1] = blade[(i + 1) % 4];
    const strip = [[-thick, y0, z0], [thick, y0, z0], [thick, y1, z1], [-thick, y1, z1]].reverse();
    stone.faces([strip[0], strip[1], strip[2], strip[0], strip[2], strip[3]], colors.trim);
  }
  const rise = Math.atan2(7.4, 10.8);
  glow.box(0.3, 11.6, 0.2, colors.glow, { at: [0, 6.3, -0.24], turn: [-rise, 0, 0] });
  for (let i = 0; i < 9; i++) {
    const a = (i - 4) * 0.36;
    glow.box(0.34, 0.14, i % 2 ? 1 : 1.8, colors.glow, { at: [Math.sin(a) * 4.8, 0.64, Math.cos(a) * 4.8], turn: [0, a, 0] });
  }
  solids.push({ shape: 'cylinder', x: 0, z: 0, radius: 6.2, bottom: -2, top: 0.6 }, { shape: 'box', x: 0, z: -0.6, halfX: 0.5, halfZ: 3.6, yaw: 0, bottom: 0, top: 5, rise: 0 });
}
