// Copperwind's abandoned raceway and the red rock around it: rows of flags,
// a start gate with a torn banner, a grandstand and natural stone arches.
import { cloth, pennant } from './cloth.js';

/** Five flag poles in a line along x, each standing on its own bit of slope. */
export function buildFlagRow({ stone, colors, solids, ground }) {
  for (let i = 0; i < 5; i++) {
    const x = (i - 2) * 6.5, foot = ground(x, 0), height = 7.4 - (i % 2) * 0.9;
    stone.tube(0.07, 0.13, height + 1, 5, '#7d4f38', { at: [x, foot + height / 2 - 0.5, 0], turn: [0, 0, 0.03 * (i - 2)] });
    stone.tube(0.5, 0.75, 0.9, 5, colors.trim, { at: [x, foot + 0.1, 0], jitter: 0.06 });
    pennant(stone, { x, y: foot + height - 0.2, z: 0, length: 4, drop: 1.7, sway: i % 2 ? 0.6 : -0.5 }, i % 2 ? '#f5e6c8' : '#c8432c', i % 2 ? '#e3cda8' : '#93301f');
    solids.push({ shape: 'cylinder', x, z: 0, radius: 0.4, bottom: foot - 1, top: foot + height });
  }
}

/** A weathered span of red rock, high enough to drive under. */
export function buildRockArch({ stone, colors, solids, ground }) {
  const points = [];
  for (let i = 0; i <= 9; i++) {
    const a = (i / 9) * Math.PI, x = -Math.cos(a) * 11;
    points.push([x, Math.sin(a) ** 0.8 * 12.5 + (i === 0 || i === 9 ? ground(x, 0) - 1.5 : 0), Math.sin(i * 1.7) * 0.7]);
  }
  for (let i = 0; i < 9; i++) {
    const [x0, y0, z0] = points[i], [x1, y1, z1] = points[i + 1], end = Math.abs(i - 4) / 4, thick = 1.7 + end * end * 1.9;
    const x = (x0 + x1) / 2, y = (y0 + y1) / 2, z = (z0 + z1) / 2;
    stone.tube(thick * (i < 4 ? 0.86 : 1), thick * (i < 4 ? 1 : 0.86), Math.hypot(x1 - x0, y1 - y0) + 1.5, 7, i % 2 ? colors.stone : colors.trim, {
      at: [x, y, z], turn: [0, 0, -Math.atan2(x1 - x0, y1 - y0)], jitter: 0.22,
    });
    solids.push({ shape: 'cylinder', x, z, radius: thick * 0.95, bottom: Math.abs(i - 4) === 4 ? -4 : y - thick, top: y + thick });
  }
}

/** Two striped masts and what the wind left of the start banner. */
export function buildRaceGate({ stone, glow, colors, solids, ground }) {
  const spread = 8, top = Math.max(ground(-spread, 0), ground(spread, 0)) + 9.5;
  for (const side of [-1, 1]) {
    const x = side * spread, foot = ground(x, 0) - 1, step = (top - foot) / 5;
    for (let i = 0; i < 5; i++) stone.tube(0.34, 0.4, step, 6, i % 2 ? '#f5e6c8' : '#b8402a', { at: [x, foot + step * (i + 0.5), 0], leaf: 0.6 });
    stone.tube(1, 1.4, 1.8, 6, colors.trim, { at: [x, foot + 1.2, 0], jitter: 0.08 });
    glow.blob(0.42, 1, colors.glow, { at: [x, top + 0.4, 0] });
    solids.push({ shape: 'cylinder', x, z: 0, radius: 1.1, bottom: foot - 1, top });
  }
  stone.box(spread * 2, 0.22, 0.22, '#7d4f38', { at: [0, top - 0.3, 0] });
  for (let i = 0; i < 7; i++) { // squares of the banner; two have torn away
    if (i === 2 || i === 5) continue;
    const x = -7.2 + i * 2.06, drop = 2.3 - (i % 3) * 0.45, sway = 0.25 * Math.sin(i * 2);
    cloth(stone, [[x, top - 0.4, 0], [x, top - 0.4 - drop, 0.3 + sway], [x + 2, top - 0.7 - drop * 0.86, 0.3 - sway], [x + 2, top - 0.4, 0]], i % 2 ? '#f5e6c8' : '#c8432c', i % 2 ? '#e3cda8' : '#93301f');
  }
}

/** Four stone benches under a ragged awning, facing the old track. */
export function buildGrandstand({ stone, colors, solids }) {
  for (let i = 0; i < 4; i++) {
    const height = 0.8 + i * 0.8, z = -i * 1.4;
    stone.box(13 - (i === 3 ? 2 : 0), height + 1.5, 1.42, i % 2 ? colors.trim : colors.stone, { at: [i === 3 ? 1 : 0, height / 2 - 0.75, z], jitter: 0.05 });
    solids.push({ shape: 'box', x: 0, z, halfX: 6.5, halfZ: 0.71, yaw: 0, bottom: -2, top: height, rise: 0 });
  }
  for (const x of [-6, 0, 6]) {
    stone.tube(0.13, 0.17, 7, 5, '#7d4f38', { at: [x, 3.5, -5.2] });
    stone.tube(0.1, 0.12, 5.4, 5, '#7d4f38', { at: [x, 2.7, 0.8] });
  }
  cloth(stone, [[-6, 7, -5.2], [-6, 5.4, 0.8], [0, 5.1, 0.9], [0, 6.8, -5.2]], '#c8432c', '#93301f');
  cloth(stone, [[0, 6.8, -5.2], [0, 5.1, 0.9], [3.4, 5.6, -1.4], [6, 7, -5.2]], '#f5e6c8', '#e3cda8');
}
