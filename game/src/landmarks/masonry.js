// Stone shapes the landmark builders share: bevelled arc blocks, stairs,
// tapering shafts, pillars and lamps. All of them add to a mesh builder.
import { TAU } from '../core/math.js';

const subtract = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const middleOf = (points) => [0, 1, 2].map((axis) => points.reduce((sum, p) => sum + p[axis], 0) / points.length);

/** Skins a list of equally sized outlines into a closed solid, faces outwards. */
export function loft(b, sections, color, options) {
  const triangles = [];
  const push = (inside, p, q, r) => {
    const outward = dot(cross(subtract(q, p), subtract(r, p)), subtract(middleOf([p, q, r]), inside)) > 0;
    triangles.push(p, ...(outward ? [q, r] : [r, q]));
  };
  for (let i = 0; i + 1 < sections.length; i++) {
    const here = sections[i], next = sections[i + 1], inside = middleOf([...here, ...next]);
    here.forEach((point, k) => {
      const after = (k + 1) % here.length;
      push(inside, point, here[after], next[after]);
      push(inside, point, next[after], next[k]);
    });
  }
  const whole = middleOf(sections.flat());
  for (const cap of [sections[0], sections.at(-1)]) {
    for (let k = 1; k + 1 < cap.length; k++) push(whole, cap[0], cap[k], cap[k + 1]);
  }
  b.faces(triangles, color, options);
}

/**
 * One block of a ring standing in the x-y plane; angles run from straight up,
 * towards +x. `centre` is [x, y, z]; the block's edges are cut by `bevel`.
 */
export function arcBlock(b, { centre, inner, outer, depth, from, to, bevel, steps = 3 }, color, options) {
  const half = depth / 2, sections = [];
  const outline = (angle, inset) => [
    [inner + inset, -half + bevel], [inner + bevel + inset, -half + inset], [outer - bevel - inset, -half + inset], [outer - inset, -half + bevel],
    [outer - inset, half - bevel], [outer - bevel - inset, half - inset], [inner + bevel + inset, half - inset], [inner + inset, half - bevel],
  ].map(([r, z]) => [centre[0] + Math.sin(angle) * r, centre[1] + Math.cos(angle) * r, centre[2] + z]);
  const lip = (bevel / outer) * Math.sign(to - from);
  sections.push(outline(from, bevel * 0.7));
  for (let i = 0; i <= steps; i++) sections.push(outline(from + lip + ((to - from - lip * 2) * i) / steps, 0));
  sections.push(outline(to, bevel * 0.7));
  loft(b, sections, color, options);
}

/** A thin glowing or metal band following a ring, drawn on both of its faces. */
export function arcInlay(b, { centre, radius, width, depth, from, to, steps = 4 }, color, options) {
  for (const side of [-1, 1]) {
    const z = (side * depth) / 2;
    for (let i = 0; i < steps; i++) {
      const a = from + ((to - from) * i) / steps, c = from + ((to - from) * (i + 1)) / steps;
      const at = (angle, r) => [centre[0] + Math.sin(angle) * r, centre[1] + Math.cos(angle) * r, centre[2] + z];
      const p = at(a, radius - width / 2), q = at(a, radius + width / 2), r = at(c, radius + width / 2), s = at(c, radius - width / 2);
      b.faces(side > 0 ? [p, r, q, p, s, r] : [p, q, r, p, r, s], color, options);
    }
  }
}

/** Prism with a chamfered top edge: plinths, tiers and capstones. */
export function tier(b, { x = 0, z = 0, bottom, top, radius, sides = 12, turn = 0, chamfer = 0.5, flare = 0 }, color, options = {}) {
  const outline = (r, y) => Array.from({ length: sides }, (_, i) => {
    const a = turn + (i / sides) * TAU;
    return [x + Math.sin(a) * r, y, z + Math.cos(a) * r];
  });
  loft(b, [outline(radius + flare, bottom), outline(radius, top - chamfer), outline(radius - chamfer, top)], color, options);
}

/**
 * A straight flight climbing along local z from
 * `start` at `bottom` to `end` at `top`, plus the ramp people really walk on.
 */
export function stairs(b, solids, { x = 0, width, start, end, bottom, top, step = 0.42 }, color, options) {
  const count = Math.max(2, Math.round((top - bottom) / step)), run = (end - start) / count, rise = (top - bottom) / count;
  for (let i = 0; i < count; i++) {
    const height = rise * (i + 1) + 0.6;
    b.box(width, height, Math.abs(run) + 0.02, color, { ...options, at: [x, bottom - 0.6 + height / 2, start + run * (i + 0.5)] });
  }
  solids.push({
    shape: 'box', x, z: (start + end) / 2, halfX: width / 2, halfZ: Math.abs(end - start) / 2, yaw: 0,
    bottom: bottom - 1, top: (bottom + top) / 2, rise: (top - bottom) / (end - start),
  });
}

/** Shaft that narrows upwards in courses, each twisted a little. */
export function taperedShaft(b, { x = 0, z = 0, bottom, top, wide, narrow, sides = 8, courses = 5, twist = 0, joint = 0.18 }, color, options = {}) {
  const tall = (top - bottom) / courses;
  for (let i = 0; i < courses; i++) {
    const at = (k) => wide + (narrow - wide) * (k / courses) ** 0.8;
    b.tube(at(i + 1) + joint, at(i) - joint * 0.2, tall - 0.12, sides, color, { ...options, at: [x, bottom + tall * (i + 0.5), z], turn: [0, i * twist, 0] });
  }
}

/** Slab-topped pillar, whole or broken off. */
export function pillar(b, solids, { x, z, height, radius, broken = false }, color, trim) {
  b.box(radius * 2.7, 0.7, radius * 2.7, trim, { at: [x, 0.2, z] });
  b.tube(radius * 0.84, radius, height, 8, color, { at: [x, height / 2 + 0.4, z], jitter: broken ? 0.12 : 0 });
  if (!broken) b.box(radius * 2.6, 0.6, radius * 2.6, trim, { at: [x, height + 0.6, z] });
  solids.push({ shape: 'cylinder', x, z, radius: radius * 1.15, bottom: -2, top: height + (broken ? 0.4 : 0.9) });
}

/** Knee-high pedestal with a round socket: where the traveller works. */
export function socketPedestal(stone, glow, solids, { x = 0, y = 0, z }, colors) {
  tier(stone, { x, z, bottom: y - 0.4, top: y + 0.35, radius: 1.5, sides: 8 }, colors.stone);
  stone.tube(0.62, 0.8, 1.1, 8, colors.trim, { at: [x, y + 0.7, z] });
  stone.ring(0.62, 0.13, 12, colors.stone, { at: [x, y + 1.3, z], turn: [Math.PI / 2, 0, 0] });
  glow.tube(0.48, 0.48, 0.12, 10, colors.glow, { at: [x, y + 1.27, z], leaf: 1 });
  glow.ring(1.22, 0.05, 16, colors.glow, { at: [x, y + 0.37, z], turn: [Math.PI / 2, 0, 0] });
  solids.push({ shape: 'cylinder', x, z, radius: 0.85, bottom: y - 1, top: y + 1.3 });
}

/** Post with a small cyan lamp hanging in a frame. */
export function lampPost(stone, glow, { x, z, y = 0, height = 3 }, stoneColor, glowColor) {
  stone.box(0.5, 0.5, 0.5, stoneColor, { at: [x, y + 0.15, z] });
  stone.tube(0.11, 0.16, height, 6, stoneColor, { at: [x, y + height / 2, z] });
  stone.tube(0.05, 0.34, 0.3, 4, stoneColor, { at: [x, y + height + 0.72, z], turn: [0, Math.PI / 4, 0] });
  glow.box(0.32, 0.46, 0.32, glowColor, { at: [x, y + height + 0.3, z] });
}
