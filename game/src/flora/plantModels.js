// The plant and rock kinds that regions can ask for by name in `flora`.
// Parts marked `leaf` take the region's foliage or rock tint per plant.
import { flatStone, glowcap, tallPine } from './forestPlants.js';
import { createMeshBuilder } from '../core/meshBuilder.js';
import { TAU } from '../core/math.js';
import { createCardGeometry } from './plantCards.js';

const BARK = '#b59c86', BARK_DARK = '#7f6a5c';

/** Trunk joints of the wind-bent pine: it grows up and leans downwind (+x). */
const PINE_TRUNK = [[0, -0.4, 0], [-0.25, 2.1, 0], [0.25, 4.3, 0.1], [1.35, 6.6, 0], [2.5, 8.4, 0]];

/** A jagged skirt of needles, swept to a long point on its downwind side. */
function needleSkirt(b, x, y, radius, height, sweep, points) {
  const rim = [];
  for (let i = 0; i < points * 2; i++) {
    const a = (i / (points * 2)) * TAU, downwind = Math.max(0, Math.cos(a)) ** 2;
    const reach = radius * (i % 2 ? 0.72 : 1) * (1 + downwind * sweep) * (0.9 + b.random() * 0.2);
    rim.push([x + Math.cos(a) * reach, y - height * (i % 2 ? 0.12 : 0.3) + downwind * height * 0.75, Math.sin(a) * reach * 0.86]);
  }
  const top = [x + radius * 0.22, y + height, 0], under = [x, y + height * 0.12, 0], shell = [], belly = [];
  rim.forEach((point, i) => {
    const next = rim[(i + 1) % rim.length];
    shell.push(top, next, point);
    belly.push(under, point, next);
  });
  b.faces(shell, '#46a58c', { leaf: 1, foot: '#2b776a' });
  b.faces(belly, '#286660', { leaf: 1 });
}

function windPine(far) {
  if (far) return createCardGeometry('windPine', 10.6, [-0.5, 0.5], { footShade: 0.85, lift: 1.5 });
  const b = createMeshBuilder(13);
  for (let i = 0; i + 1 < PINE_TRUNK.length; i++) {
    const [x0, y0] = PINE_TRUNK[i], [x1, y1] = PINE_TRUNK[i + 1], thick = 0.46 - i * 0.095;
    const length = Math.hypot(x1 - x0, y1 - y0);
    b.tube(thick - 0.08, thick + (i ? 0.02 : 0.24), length + 0.12, 6, BARK, {
      at: [(x0 + x1) / 2, (y0 + y1) / 2, 0], turn: [0, 0, Math.atan2(x0 - x1, y1 - y0)], foot: i ? BARK : BARK_DARK,
    });
  }
  b.tube(0.06, 0.13, 2.2, 4, BARK, { at: [1.1, 4.3, 0.3], turn: [0.3, 0, -1.05] });
  needleSkirt(b, 0.2, 3.7, 2.7, 1.5, 0.75, 8);
  needleSkirt(b, 0.6, 5.2, 2.35, 1.6, 0.8, 8);
  needleSkirt(b, 1.2, 6.8, 1.8, 1.6, 0.95, 7);
  needleSkirt(b, 1.95, 8.2, 1.25, 1.9, 1.3, 6);
  return b.build();
}

const copperShrub = (far) => createCardGeometry('copperShrub', 1.75, far ? [0.2, 1.8] : [0.1, 1.15, 2.2], { tilt: far ? 0 : 0.22, footShade: 0.6 });

const goldGrass = (far) => createCardGeometry('goldGrass', 1.25, far ? [0.3] : [0, 1.05, 2.1], { tilt: far ? 0 : 0.16, footShade: 0.8, lift: far ? 1.7 : 1.35 });

/** A pointed six-sided crystal leaning away from the middle of its cluster. */
export function crystalShard(b, x, z, height, radius, lean, heading) {
  const options = { at: [x, height * 0.4, z], turn: [Math.cos(heading) * lean, 0, -Math.sin(heading) * lean, 'XYZ'], foot: '#1f8fa0' };
  const body = height * 0.72, along = [Math.sin(lean) * Math.sin(heading), Math.cos(lean), Math.sin(lean) * Math.cos(heading)];
  b.tube(radius, radius * 0.8, body, 6, '#5fe3dc', options);
  const rise = body / 2 + height * 0.14;
  b.tube(0, radius, height * 0.28, 6, '#b8fff4', {
    ...options, foot: '#5fe3dc', at: [x + along[0] * rise, height * 0.4 + along[1] * rise, z + along[2] * rise],
  });
}

function crystal(far) {
  const b = createMeshBuilder(23);
  crystalShard(b, 0, 0, 3.2, 0.5, 0.05, 0);
  crystalShard(b, 0.75, 0.15, 2.1, 0.36, 0.42, 1.4);
  crystalShard(b, -0.7, 0.2, 1.8, 0.34, 0.5, -1.5);
  if (far) return b.build();
  crystalShard(b, 0.15, 0.7, 1.3, 0.27, 0.4, 0.2);
  crystalShard(b, -0.2, -0.65, 1.5, 0.28, 0.4, 3);
  for (let i = 0; i < 5; i++) {
    const a = i * 1.27 + 0.4, size = 0.4 + b.random() * 0.35;
    b.blob(size, 0, '#8d8794', { foot: '#5d5a6e', at: [Math.cos(a) * 1.1, 0.12, Math.sin(a) * 1.05], jitter: 0.1 });
  }
  return b.build();
}

function boulder(far) {
  const b = createMeshBuilder(16);
  b.blob(1, far ? 0 : 1, '#ffffff', { leaf: 1, foot: '#9a9a9a', at: [0, 0.42, 0], stretch: [1.2, 0.85, 1], jitter: 0.17 });
  if (!far) b.blob(0.45, 0, '#f0f0f0', { leaf: 1, foot: '#9a9a9a', at: [1.2, 0.15, 0.4], jitter: 0.08 });
  return b.build();
}

function column(far) {
  const b = createMeshBuilder(17);
  const sides = far ? 5 : 7;
  b.tube(1.25, 1.75, 5.5, sides, '#f2f2f2', { leaf: 1, foot: '#a8a8a8', at: [0, 2.4, 0], jitter: far ? 0 : 0.14 });
  b.tube(1.75, 1.2, 1.7, sides, '#ffffff', { leaf: 1, foot: '#c8c8c8', at: [0.1, 5.9, 0], turn: [0.05, 0.4, 0.04], jitter: far ? 0 : 0.12 });
  return b.build();
}

function reed() {
  const b = createMeshBuilder(19);
  for (let i = 0; i < 9; i++) {
    const a = b.random() * TAU, r = b.random() * 0.7, h = 1.3 + b.random() * 1.1, x = Math.cos(a) * r, z = Math.sin(a) * r;
    b.tube(0.012, 0.045, h, 3, '#a9c79a', { leaf: 1, foot: '#6f8a70', at: [x, h / 2, z], turn: [b.random() * 0.2 - 0.1, a, b.random() * 0.2 - 0.1] });
    if (i % 3 === 0) b.tube(0.07, 0.07, 0.36, 5, '#a4643f', { at: [x, h + 0.05, z] });
  }
  return b.build();
}

/** A loose handful of meadow flowers: cream, coral and a rare cyan. */
function meadowFlower(far) {
  const b = createMeshBuilder(29), heads = ['#fff0d0', '#ff8a5c', '#fff0d0', '#ffc457', '#ff8a5c', '#7fe6dc'];
  for (let i = 0; i < (far ? 5 : 9); i++) {
    const a = b.random() * TAU, r = 0.15 + b.random() * 0.85, h = 0.45 + b.random() * 0.45, x = Math.cos(a) * r, z = Math.sin(a) * r;
    if (!far) b.tube(0.008, 0.02, h, 3, '#8fa35c', { leaf: 1, at: [x, h / 2, z] });
    b.tube(far ? 0.13 : 0.1, 0.03, 0.09, 5, heads[i % heads.length], { leaf: 1, at: [x, h, z], turn: [0.35, a, 0] });
  }
  return b.build();
}

/**
 * tint: which region colour multiplies the leaves; tree: follows the canopy field;
 * patch: metres across the drifts the plant gathers in; bent: leans with the prevailing wind;
 * near/far: metres at which the detailed and the simple model stop; trunk/top: solid size.
 */
export const plantKinds = {
  windPine: { build: windPine, tint: 'foliage', tree: true, bent: true, near: 120, far: 1300, size: [0.7, 1.55], trunk: 0.45, top: 6, maxSlope: 0.85, shore: 1.8 },
  copperShrub: { build: copperShrub, tint: 'foliage', patch: 38, near: 70, far: 480, size: [0.7, 1.7], trunk: 0, maxSlope: 0.95, shore: 1.3 },
  goldGrass: { build: goldGrass, tint: 'foliage', patch: 21, flat: true, near: 45, far: 300, size: [0.65, 1.35], trunk: 0, maxSlope: 0.8, shore: 1.2 },
  meadowFlower: { build: meadowFlower, tint: 'foliage', patch: 24, flat: true, near: 36, far: 150, size: [0.8, 1.5], trunk: 0, maxSlope: 0.7, shore: 1.2 },
  crystal: { build: crystal, tint: 'foliage', patch: 46, near: 130, far: 600, size: [0.6, 1.9], trunk: 0.7, top: 2.6, maxSlope: 0.7, shore: 1 },
  boulder: { build: boulder, tint: 'rock', near: 110, far: 520, size: [0.6, 3], trunk: 1.05, top: 1.15, maxSlope: 1.3, shore: -0.8 },
  column: { build: column, tint: 'rock', near: 220, far: 1100, size: [0.8, 2.3], trunk: 1.7, top: 6.7, maxSlope: 0.5, shore: 2 },
  reed: { build: reed, tint: 'foliage', flat: true, near: 150, far: 150, size: [0.8, 1.4], trunk: 0, maxSlope: 0.5, shore: -0.55, highest: 1.6 },
  tallPine: { build: tallPine, tint: 'foliage', tree: true, near: 62, far: 950, size: [0.75, 1.5], trunk: 0.55, top: 11, maxSlope: 0.8, shore: 2 },
  glowcap: { build: glowcap, tint: 'foliage', patch: 26, flat: true, near: 42, far: 200, size: [0.6, 2.1], trunk: 0, maxSlope: 0.8, shore: 1.2 },
  flatStone: { build: flatStone, tint: 'rock', flat: true, near: 140, far: 140, size: [0.7, 1.9], trunk: 0, maxSlope: 0.45, shore: -0.75, highest: 0.7 },
};
