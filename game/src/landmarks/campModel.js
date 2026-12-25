// Windpost Camp: canvas tents round a fire, the tall wind vane that gives the
// place its name, and the covered stand where the Skiff waits.
import { TAU } from '../core/math.js';
import { lampPost, tier } from './masonry.js';

const CANVAS = '#f0dfbd', WOOD = '#8f6448', DARK_WOOD = '#6d4a36';

/** Round tent with alternating panels and an open doorway. */
function tent(stone, solids, { x, z, radius, height, door }) {
  const panels = 10;
  for (let i = 0; i < panels; i++) {
    const a = door + ((i + 0.5) / panels) * TAU, c = a + TAU / panels;
    const at = (angle, r, y) => [x + Math.sin(angle) * r, y, z + Math.cos(angle) * r];
    const color = i % 2 ? '#c06a4a' : CANVAS, top = at(0, 0, height), eave = height * 0.46;
    stone.faces([at(a, radius * 1.12, eave), at(c, radius * 1.12, eave), top], color, { leaf: 0.85 });
    if (i !== panels - 1) stone.faces([at(a, radius, -0.3), at(c, radius, -0.3), at(c, radius, eave + 0.2), at(a, radius, -0.3), at(c, radius, eave + 0.2), at(a, radius, eave + 0.2)], i % 2 ? '#ead5b0' : CANVAS, { leaf: 0.85 });
  }
  stone.tube(0.09, 0.09, height + 1.4, 5, WOOD, { at: [x, height / 2 + 0.7, z] });
  solids.push({ shape: 'cylinder', x, z, radius: radius * 1.02, bottom: -1, top: height * 0.6 });
}

function crate(stone, solids, x, z, size, turn, y = 0) {
  stone.box(size, size, size, '#b98a5e', { at: [x, y + size / 2 - 0.05, z], turn: [0, turn, 0], leaf: 0.5 });
  for (const h of [0.18, 0.82]) stone.box(size * 1.04, size * 0.14, size * 1.04, DARK_WOOD, { at: [x, y + size * h - 0.05, z], turn: [0, turn, 0] });
  solids.push({ shape: 'box', x, z, halfX: size / 2, halfZ: size / 2, yaw: turn, bottom: y - 1, top: y + size, rise: 0 });
}

function fire(stone, glow) {
  for (let i = 0; i < 9; i++) stone.blob(0.34, 0, '#a99a90', { at: [-9 + Math.sin(i * 0.7) * 1.25, 0.1, -5 + Math.cos(i * 0.7) * 1.25], jitter: 0.06 });
  for (let i = 0; i < 3; i++) stone.tube(0.12, 0.14, 1.7, 5, DARK_WOOD, { at: [-9, 0.32, -5], turn: [1.2, i * 1.05, 0, 'YXZ'] });
  glow.tube(0, 0.5, 1.6, 5, '#ffd27a', { at: [-9, 0.95, -5], foot: '#ff7a35', leaf: 1 });
  glow.tube(0, 0.3, 1, 4, '#fff0b8', { at: [-8.75, 0.7, -4.8], foot: '#ffb050', leaf: 1 });
  for (const [x, z, turn] of [[-12.4, -4, 0.2], [-7, -8.4, 1.4]]) stone.tube(0.3, 0.33, 2.6, 7, WOOD, { at: [x, 0.25, z], turn: [Math.PI / 2, turn, 0, 'YXZ'], leaf: 0.5 });
}

function windVane({ stone, glow, colors, solids, addMoving }) {
  tier(stone, { bottom: -1, top: 0.8, radius: 2, sides: 8, chamfer: 0.3 }, colors.stone);
  stone.tube(0.2, 0.42, 14, 7, WOOD, { at: [0, 7.4, 0], leaf: 0.5 });
  for (const y of [4, 9.5]) stone.tube(0.5, 0.5, 0.4, 7, colors.trim, { at: [0, y, 0] });
  glow.blob(0.6, 1, colors.glow, { at: [0, 15.2, 0] });
  addMoving({
    at: [0, 12.6, 0], spin: [0, 0.4, 0],
    build(vane) {
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * TAU, at = (r, y, off) => [Math.sin(a + off) * r, y, Math.cos(a + off) * r];
        vane.tube(0.06, 0.08, 3.4, 5, DARK_WOOD, { at: at(1.7, 0, 0), turn: [Math.PI / 2, a, 0, 'YXZ'] });
        const sail = [at(3.5, 1.1, 0), at(3.5, -1.1, 0), at(1.5, -0.7, 0.35), at(1.5, 0.7, 0.35)];
        const color = i % 2 ? '#c06a4a' : CANVAS;
        vane.faces([sail[0], sail[1], sail[2], sail[0], sail[2], sail[3], sail[0], sail[2], sail[1], sail[0], sail[3], sail[2]], color, { leaf: 0.9 });
      }
    },
  });
  solids.push({ shape: 'cylinder', x: 0, z: 0, radius: 2, bottom: -1, top: 0.8 }, { shape: 'cylinder', x: 0, z: 0, radius: 0.5, bottom: 0, top: 15 });
}

/** Open canopy over a low deck; the Skiff floats in front of it. */
function skiffStand(stone, glow, solids, colors) {
  const x = 31, z = -3;
  stone.box(10, 0.5, 8, WOOD, { at: [x, 0.05, z], leaf: 0.4 });
  solids.push({ shape: 'box', x, z, halfX: 5, halfZ: 4, yaw: 0, bottom: -1, top: 0.3, rise: 0 });
  for (const dx of [-4.5, 4.5]) for (const dz of [-3.5, 3.5]) {
    const height = dz < 0 ? 5.2 : 3.8;
    stone.tube(0.14, 0.18, height, 6, DARK_WOOD, { at: [x + dx, height / 2, z + dz] });
    solids.push({ shape: 'cylinder', x: x + dx, z: z + dz, radius: 0.3, bottom: -1, top: height });
  }
  for (let i = 0; i < 5; i++) {
    const left = x - 5.4 + i * 2.16, right = left + 2.16, front = z - 4.6, back = z + 4.3;
    const cloth = [[left, 5.25, front], [left, 3.75, back], [right, 3.75, back], [left, 5.25, front], [right, 3.75, back], [right, 5.25, front]];
    stone.faces([...cloth, ...[...cloth].reverse()], i % 2 ? '#c06a4a' : CANVAS, { leaf: 0.9 });
  }
  crate(stone, solids, x + 3, z + 2, 1.3, 0.2, 0.3);
  crate(stone, solids, x + 3.2, z + 0.4, 1, 0.6, 0.3);
  crate(stone, solids, x - 3.2, z + 2.2, 1.1, -0.3, 0.3);
  for (const dx of [-6.4, 6.4]) lampPost(stone, glow, { x: x + dx, z: z - 5 }, colors.trim, colors.glow);
}

export function buildWindpostCamp(parts) {
  const { stone, glow, colors, solids, anchors } = parts;
  windVane(parts);
  tent(stone, solids, { x: -15, z: 7, radius: 4.2, height: 6.4, door: 2.4 });
  tent(stone, solids, { x: -20, z: -7, radius: 3.2, height: 5, door: 1.6 });
  tent(stone, solids, { x: -3, z: 14, radius: 3.4, height: 5.2, door: 3.2 });
  fire(stone, glow);
  skiffStand(stone, glow, solids, colors);
  for (const [x, z, size, turn] of [[-10.5, 1.5, 1.2, 0.3], [-9.2, 2.6, 0.9, 0.9], [4.4, 9, 1.1, 0.5]]) crate(stone, solids, x, z, size, turn);
  for (const [x, z] of [[-4, -10], [-24, 1], [6, 6]]) lampPost(stone, glow, { x, z }, colors.trim, colors.glow);
  anchors.socket = [0, 0, -3.4];
  anchors.lamp = [0, 15.2, 0];
}
