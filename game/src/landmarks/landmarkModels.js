// Placeholder landmark shapes, 40 to 120 m tall so each reads from far away.
// Every model fills a stone builder, a glow builder and a list of solids:
//   { shape: 'cylinder', x, z, radius, bottom, top }
//   { shape: 'box', x, z, halfX, halfZ, yaw, bottom, top, rise }
//     rise: how much the top climbs per metre towards local +z (for ramps)
// Coordinates are local: y 0 is the levelled pad, metres, before scale and yaw.
import { TAU } from '../core/math.js';

const cylinder = (x, z, radius, bottom, top) => ({ shape: 'cylinder', x, z, radius, bottom, top });
const box = (x, z, halfX, halfZ, bottom, top, yaw = 0, rise = 0) => ({ shape: 'box', x, z, halfX, halfZ, yaw, bottom, top, rise });

/** A slim tower with three balconies and a burning crown. */
function spire({ stone, glow, colors, solids }) {
  const { stone: main, trim } = colors;
  stone.tube(20, 24, 8, 8, main, { at: [0, -1, 0], foot: '#a08f7c' });
  stone.tube(13.5, 16, 5, 8, trim, { at: [0, 5.2, 0] });
  let y = 7.5, radius = 9.5;
  for (let i = 0; i < 4; i++) {
    const height = 27 - i * 3.5, next = radius * 0.72;
    stone.tube(next, radius, height, 8, main, { at: [0, y + height / 2, 0], foot: '#bfae97', turn: [0, i * 0.39, 0] });
    y += height;
    stone.tube(next + 2.6, next + 0.8, 1.8, 8, trim, { at: [0, y, 0], turn: [0, i * 0.39, 0] });
    for (let k = 0; k < 4; k++) {
      const a = (k / 4) * TAU + i * 0.39;
      glow.box(0.9, height * 0.34, 0.9, colors.glow, { at: [Math.cos(a) * (radius + next) * 0.485, y - height * 0.5, Math.sin(a) * (radius + next) * 0.485], turn: [0, -a, 0] });
    }
    radius = next;
  }
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * TAU;
    stone.tube(0, 0.9, 15, 4, trim, { at: [Math.cos(a) * 3.2, y + 7, Math.sin(a) * 3.2], turn: [Math.sin(a) * 0.12, 0, -Math.cos(a) * 0.12] });
  }
  glow.blob(2.6, 1, colors.glow, { at: [0, y + 6.5, 0], stretch: [1, 1.5, 1] });
  solids.push(cylinder(0, 0, 21, -6, 3), cylinder(0, 0, 14.4, -6, 7.7), cylinder(0, 0, 8.6, 0, 100));
  // Two ramps, so the plinth can be climbed from the road.
  for (const side of [1, -1]) {
    const yaw = side > 0 ? 0 : Math.PI;
    stone.box(6, 1, 17, trim, { at: [0, 0.7, side * 26], turn: [side * 0.225, yaw && Math.PI, 0] });
    solids.push(box(0, side * 26, 3, 8.4, -4, 1.1, yaw, -0.23));
  }
}

/** A weathered stone arch wide enough to sail a skiff through. */
function arch({ stone, colors, glow, solids }) {
  const { stone: main, trim } = colors;
  const span = 27, height = 47, blocks = 15;
  for (let i = 0; i <= blocks; i++) {
    const a = (i / blocks) * Math.PI, x = Math.cos(a) * span, y = Math.sin(a) * height;
    const thick = 13 - Math.sin(a) * 4.5 + (i % 3) * 0.8;
    const lean = Math.atan2(Math.cos(a) * height, -Math.sin(a) * span);
    stone.box(13, thick, thick * 0.95, i % 4 === 2 ? trim : main, { at: [x, y + 1, (i % 2) * 0.9], turn: [0.04 * (i % 3), 0.05 * (i % 2), lean], jitter: 0.75 });
    if (y > 9) solids.push(box(x, 0, 7, thick * 0.47, y - thick * 0.42, y + thick * 0.55));
  }
  for (const side of [-1, 1]) {
    stone.tube(8.5, 13, 16, 7, main, { at: [side * (span + 1), 4, 0], foot: trim, jitter: 1 });
    solids.push(cylinder(side * (span + 1), 0, 9.6, -6, 12.5), cylinder(side * (span - 0.5), 0, 7, 0, 26));
    stone.blob(5.5, 1, trim, { at: [side * (span + 12), 1, 7 * side], jitter: 0.7, stretch: [1, 0.7, 1] });
    solids.push(cylinder(side * (span + 12), 7 * side, 5, -4, 4));
  }
  glow.blob(1.8, 0, colors.glow, { at: [0, height - 9.5, 0.5], stretch: [1, 1.7, 1] });
}

/** Tall stones in a circle with a floating ring of light above them. */
function stoneRing({ stone, glow, colors, solids }) {
  const { stone: main, trim } = colors, count = 11, radius = 34;
  for (let i = 0; i < count; i++) {
    const a = (i / count) * TAU, x = Math.cos(a) * radius, z = Math.sin(a) * radius;
    const height = 24 + stone.random() * 17, yaw = -a;
    stone.box(4.6, height + 6, 8.2, main, { at: [x, height / 2 - 3, z], turn: [0, yaw, (stone.random() - 0.5) * 0.12], foot: trim, jitter: 0.55 });
    stone.box(4.9, 1.4, 8.5, trim, { at: [x, height * 0.62, z], turn: [0, yaw, 0] });
    solids.push(box(x, z, 2.5, 4.3, -6, height, yaw));
  }
  stone.tube(12, 14, 4, 9, main, { at: [0, 0, 0], foot: trim });
  solids.push(cylinder(0, 0, 12.5, -5, 2));
  stone.tube(6, 7.4, 2.4, 9, trim, { at: [0, 2.6, 0] });
  solids.push(cylinder(0, 0, 6.5, 0, 3.8));
  glow.ring(13, 0.8, 26, colors.glow, { at: [0, 37, 0], turn: [Math.PI / 2 + 0.12, 0.1, 0] });
  glow.ring(8, 0.5, 22, colors.glow, { at: [0, 44, 0], turn: [Math.PI / 2 - 0.16, 0, 0] });
  glow.blob(1.8, 1, colors.glow, { at: [0, 8.5, 0], stretch: [1, 1.6, 1] });
}

/** A striped lighthouse; the turning beam is added by landmarkField. */
function beacon({ stone, glow, colors, solids }) {
  const { stone: main, trim } = colors;
  stone.tube(15, 18, 9, 9, '#a39a8b', { at: [0, -1.5, 0], foot: '#7d7568', jitter: 0.5 });
  let y = 3, radius = 7.6;
  for (let i = 0; i < 6; i++) {
    const next = radius - 0.68;
    stone.tube(next, radius, 8.6, 12, i % 2 ? trim : main, { at: [0, y + 4.3, 0] });
    y += 8.6;
    radius = next;
  }
  stone.tube(radius + 2.4, radius + 1.2, 1.5, 12, main, { at: [0, y + 0.6, 0] });
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * TAU;
    stone.box(0.4, 6, 0.4, trim, { at: [Math.cos(a) * 3.2, y + 4.2, Math.sin(a) * 3.2] });
  }
  glow.tube(2.3, 2.3, 5, 10, colors.glow, { at: [0, y + 4, 0] });
  stone.tube(0.3, 4.6, 4.6, 12, trim, { at: [0, y + 9.4, 0] });
  stone.box(9, 6.5, 8, main, { at: [11, 5, 6], turn: [0, 0.5, 0] });
  stone.tube(0, 7.4, 4.4, 4, trim, { at: [11, 10.4, 6], turn: [0, 0.5 + Math.PI / 4, 0] });
  solids.push(cylinder(0, 0, 15.6, -7, 3), cylinder(0, 0, 7.6, 0, 54), box(11, 6, 4.5, 4, 0, 9, 0.5));
}

/** One tree the size of a hill. */
function greatTree({ stone, glow, colors, solids }) {
  const { stone: bark, trim: leaf } = colors, foot = '#3f7a4d';
  stone.tube(5.2, 10.5, 34, 9, bark, { at: [0, 14, 0], foot: '#54402f', jitter: 0.9 });
  stone.tube(2.6, 5.4, 20, 7, bark, { at: [1.5, 38, 0], turn: [0, 0, -0.12], jitter: 0.4 });
  solids.push(cylinder(0, 0, 8.2, -6, 24), cylinder(0, 0, 5.4, 20, 46));
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * TAU + 0.3, x = Math.cos(a), z = Math.sin(a);
    stone.tube(0.8, 3.4, 20, 5, bark, { at: [x * 13, 2.2, z * 13], turn: [0, -a, 1.12], foot: '#54402f', jitter: 0.35 });
    solids.push(cylinder(x * 9.5, z * 9.5, 2.6, -4, 6), cylinder(x * 14, z * 14, 2, -4, 3.2));
    stone.tube(0.8, 2.2, 20, 5, bark, { at: [x * 9, 36 + (i % 3) * 3, z * 9], turn: [0, -a, -0.95] });
  }
  const crowns = [[0, 66, 0, 19], [16, 52, 6, 14.5], [-15, 54, 9, 15], [5, 50, -18, 14], [-9, 48, -15, 12.5], [10, 63, 11, 12], [-13, 64, -7, 12.5], [22, 45, -9, 9], [-24, 46, 0, 10], [2, 46, 22, 11]];
  crowns.forEach(([x, y, z, radius], i) => stone.blob(radius, 2, leaf, { at: [x, y, z], stretch: [1.08, 0.74, 1.08], puff: true, foot, jitter: 0.5 + (i % 2) * 0.35 }));
  for (let i = 0; i < 26; i++) {
    const a = stone.random() * TAU, r = 8 + stone.random() * 19;
    glow.blob(0.42 + stone.random() * 0.4, 0, colors.glow, { at: [Math.cos(a) * r, 30 + stone.random() * 12, Math.sin(a) * r] });
  }
}

/** A stepped pyramid with a stair on two sides and a lantern on top. */
function steppedTemple({ stone, glow, colors, solids }) {
  const { stone: main, trim } = colors, tiers = 6, rise = 8.4;
  for (let i = 0; i < tiers; i++) {
    const halfWidth = 48 - i * 7.2, top = (i + 1) * rise, sunk = i ? 0 : 6;
    stone.box(halfWidth * 2, rise + sunk, halfWidth * 2, main, { at: [0, top - (rise + sunk) / 2, 0], foot: '#57506b' });
    stone.box(halfWidth * 2 + 1.2, 1.1, halfWidth * 2 + 1.2, trim, { at: [0, top - 0.5, 0] });
    solids.push(box(0, 0, halfWidth + 0.6, halfWidth + 0.6, -6, top));
  }
  // The stair starts on the ground outside and meets the top tier's edge.
  const top = tiers * rise, topEdge = 48 - (tiers - 1) * 7.2, grade = 0.95, length = top / grade;
  for (const side of [1, -1]) {
    const middle = topEdge + length / 2 - 0.4;
    const slab = Math.hypot(length, top);
    stone.box(9, 3, slab, trim, { at: [0, top / 2 - 1.95, side * middle], turn: [side * Math.atan(grade), 0, 0] });
    for (const edge of [-1, 1]) stone.box(1.3, 4.6, slab, main, { at: [edge * 5.1, top / 2 - 1.8, side * middle], turn: [side * Math.atan(grade), 0, 0] });
    solids.push(box(0, side * middle, 4.6, length / 2 + 0.6, -6, top / 2, side > 0 ? 0 : Math.PI, -grade));
  }
  for (const [x, z] of [[-8, -8], [8, -8], [-8, 8], [8, 8]]) {
    stone.box(2.4, 13, 2.4, main, { at: [x, top + 6.5, z] });
    solids.push(box(x, z, 1.2, 1.2, top, top + 13));
  }
  stone.box(22, 2.2, 22, trim, { at: [0, top + 14, 0] });
  stone.tube(0, 14, 11, 4, main, { at: [0, top + 20.5, 0], turn: [0, Math.PI / 4, 0] });
  glow.blob(2.6, 1, colors.glow, { at: [0, top + 6, 0], stretch: [1, 1.4, 1] });
  glow.box(1.1, 5, 1.1, colors.glow, { at: [0, top + 28, 0] });
}

/** Two leaning monoliths that frame the pass between them. */
function twinStones({ stone, glow, colors, solids }) {
  const { stone: main, trim } = colors;
  for (const side of [-1, 1]) {
    const height = side > 0 ? 92 : 78, x = side * 27;
    let y = -5, width = 17;
    for (let i = 0; i < 4; i++) {
      const block = (height + 5) / 4, next = width * 0.84;
      stone.tube(next * 0.62, width * 0.66, block + 0.6, 5, main, { at: [x - side * (y * 0.05), y + block / 2, 0], turn: [0, 0.35 + i * 0.09, side * 0.05], foot: i ? '#93a0b8' : trim, jitter: 0.5 });
      if (i) glow.box(width * 1.02, 0.7, width * 1.02, colors.glow, { at: [x - side * (y * 0.05), y, 0], turn: [0, 0.4 + i * 0.09, 0] });
      solids.push(cylinder(x - side * (y * 0.05), 0, width * 0.56, y, y + block));
      y += block;
      width = next;
    }
    stone.tube(0, width * 0.62, 11, 5, trim, { at: [x - side * (y * 0.05), y + 5, 0], turn: [0, 0.7, 0] });
    stone.blob(5, 1, trim, { at: [x + side * 13, 1, 9], stretch: [1.2, 0.7, 1], jitter: 0.6 });
    solids.push(cylinder(x + side * 13, 9, 4.8, -4, 3.6));
  }
}

export const landmarkModels = { spire, arch, stoneRing, beacon, greatTree, steppedTemple, twinStones };
