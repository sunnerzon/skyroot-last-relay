// The plant and rock kinds that regions can ask for by name in `flora`.
// Leaves are near-white and take the region's foliage tint per plant.
import { createMeshBuilder } from '../core/meshBuilder.js';
import { TAU } from '../core/math.js';

const BARK = '#6d4f3a', BARK_DARK = '#4c382d', LEAF = '#ffffff', LEAF_FOOT = '#8f9f8a';
const crown = { leaf: 1, puff: true, foot: LEAF_FOOT };

function broadleaf(far) {
  const b = createMeshBuilder(11);
  b.tube(0.22, 0.42, 3.6, far ? 3 : 6, BARK, { at: [0, 1.7, 0], foot: BARK_DARK });
  if (far) return b.blob(2.9, 0, LEAF, { ...crown, at: [0, 5.2, 0], stretch: [1, 0.92, 1] }).build();
  b.tube(0.1, 0.2, 1.8, 4, BARK, { at: [0.6, 3.2, 0], turn: [0, 0, -0.75] });
  b.blob(2.35, 1, LEAF, { ...crown, at: [0, 5.3, 0], stretch: [1, 0.86, 1], jitter: 0.16 });
  b.blob(1.5, 1, LEAF, { ...crown, at: [1.6, 4.4, 0.4], stretch: [1, 0.85, 1], jitter: 0.12 });
  b.blob(1.4, 1, LEAF, { ...crown, at: [-1.3, 4.5, -0.9], stretch: [1, 0.85, 1], jitter: 0.12 });
  return b.build();
}

function birch(far) {
  const b = createMeshBuilder(12);
  b.tube(0.12, 0.2, 5, far ? 3 : 5, '#e6e0d2', { at: [0, 2.4, 0], foot: '#a59c8c' });
  if (far) return b.blob(1.9, 0, LEAF, { ...crown, at: [0, 5.9, 0], stretch: [0.85, 1.5, 0.85] }).build();
  b.blob(1.45, 1, LEAF, { ...crown, at: [0, 6.5, 0], stretch: [0.95, 1.35, 0.95], jitter: 0.12 });
  b.blob(1.2, 1, LEAF, { ...crown, at: [0.5, 4.7, 0.3], stretch: [1, 1, 1], jitter: 0.12 });
  for (const y of [1.1, 2, 3.1]) b.box(0.2, 0.09, 0.3, '#4a4540', { at: [0.07, y, 0.06], turn: [0, y * 2, 0] });
  return b.build();
}

function pine(far) {
  const b = createMeshBuilder(13);
  b.tube(0.12, 0.34, 3, far ? 3 : 5, BARK_DARK, { at: [0, 1.3, 0] });
  if (far) return b.tube(0, 2, 8, 5, LEAF, { leaf: 1, foot: LEAF_FOOT, at: [0, 6, 0] }).build();
  const tiers = [[2.3, 3.2, 3.3], [1.85, 3, 5.2], [1.35, 2.7, 7.1], [0.85, 2.4, 9]];
  tiers.forEach(([radius, height, y], i) => {
    b.tube(0, radius, height, 7, LEAF, { leaf: 1, foot: '#7c917f', at: [0, y, 0], turn: [0.04, i * 0.8, 0.03], jitter: 0.08 });
  });
  return b.build();
}

function willow(far) {
  const b = createMeshBuilder(14);
  b.tube(0.35, 0.62, 3.6, far ? 3 : 6, BARK, { at: [0, 1.7, 0], foot: BARK_DARK });
  if (far) return b.blob(3.2, 0, LEAF, { ...crown, at: [0, 4.4, 0], stretch: [1.1, 0.85, 1.1] }).build();
  b.blob(2.7, 1, LEAF, { ...crown, at: [0, 5, 0], stretch: [1.15, 0.72, 1.15], jitter: 0.18 });
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * TAU, length = 2.4 + b.random() * 1.4;
    b.tube(0.55, 0.06, length, 4, LEAF, { leaf: 1, foot: '#b9c7a4', at: [Math.cos(a) * 2.6, 4.7 - length / 2, Math.sin(a) * 2.6], turn: [0, a, 0] });
  }
  return b.build();
}

function bush(far) {
  const b = createMeshBuilder(15);
  b.blob(0.85, far ? 0 : 1, LEAF, { ...crown, at: [0, 0.5, 0], stretch: [1.1, 0.8, 1], jitter: 0.08 });
  if (!far) b.blob(0.55, 1, LEAF, { ...crown, at: [0.75, 0.32, 0.25], stretch: [1, 0.8, 1], jitter: 0.06 });
  return b.build();
}

// Rocks take the region's rock colour instead of the foliage tint.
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

function deadwood() {
  const b = createMeshBuilder(18);
  b.tube(0.1, 0.32, 4.4, 5, '#6b5c62', { at: [0, 2, 0], turn: [0.05, 0, 0.1], foot: '#40363d' });
  b.tube(0.03, 0.13, 2, 4, '#6b5c62', { at: [0.65, 3.2, 0], turn: [0, 0, -0.85] });
  b.tube(0.03, 0.12, 1.7, 4, '#6b5c62', { at: [-0.65, 2.6, 0.2], turn: [0.3, 0, 0.9] });
  return b.tube(0.02, 0.08, 1.2, 3, '#6b5c62', { at: [-0.2, 4.4, -0.3], turn: [-0.5, 0, 0.2] }).build();
}

function reed() {
  const b = createMeshBuilder(19);
  for (let i = 0; i < 9; i++) {
    const a = b.random() * TAU, r = b.random() * 0.7, h = 1.3 + b.random() * 1.1, x = Math.cos(a) * r, z = Math.sin(a) * r;
    b.tube(0.012, 0.045, h, 3, LEAF, { leaf: 1, foot: '#7d8f6c', at: [x, h / 2, z], turn: [b.random() * 0.2 - 0.1, a, b.random() * 0.2 - 0.1] });
    if (i % 3 === 0) b.tube(0.07, 0.07, 0.36, 5, '#7a5134', { at: [x, h + 0.05, z] });
  }
  return b.build();
}

function flower() {
  const b = createMeshBuilder(20);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * TAU + b.random(), r = 0.2 + b.random() * 0.75, h = 0.3 + b.random() * 0.32;
    const x = Math.cos(a) * r, z = Math.sin(a) * r;
    b.tube(0.012, 0.018, h, 3, '#5d8a45', { at: [x, h / 2, z] });
    b.tube(0.13, 0.03, 0.09, 5, '#ffffff', { leaf: 1, at: [x, h, z], turn: [b.random() * 0.5, 0, b.random() * 0.5] });
    b.tube(0.045, 0.045, 0.03, 4, '#ffd96a', { at: [x, h + 0.055, z] });
  }
  return b.build();
}

/**
 * tint: which colour the white parts take: 'foliage', 'rock' or 'bloom'
 * near: distance at which the detailed model gives way to the simple one
 * far: distance at which the plant is gone; size: random scale range
 * trunk: collision radius at size 1 (0 = walk through), top: standing height
 */
export const plantKinds = {
  broadleaf: { build: broadleaf, tint: 'foliage', tree: true, near: 150, far: 1200, size: [0.85, 1.65], trunk: 0.42, top: 6, maxSlope: 0.6, shore: 1.5 },
  birch: { build: birch, tint: 'foliage', tree: true, near: 140, far: 1000, size: [0.85, 1.4], trunk: 0.24, top: 6, maxSlope: 0.6, shore: 1.5 },
  pine: { build: pine, tint: 'foliage', tree: true, near: 150, far: 1200, size: [0.75, 1.7], trunk: 0.34, top: 8, maxSlope: 0.85, shore: 2 },
  willow: { build: willow, tint: 'foliage', tree: true, near: 140, far: 1000, size: [0.8, 1.4], trunk: 0.6, top: 5, maxSlope: 0.35, shore: 0.25 },
  bush: { build: bush, tint: 'foliage', near: 60, far: 260, size: [0.7, 1.7], trunk: 0, maxSlope: 0.8, shore: 1.2 },
  boulder: { build: boulder, tint: 'rock', near: 110, far: 520, size: [0.6, 3], trunk: 1.05, top: 1.15, maxSlope: 1.3, shore: -0.8 },
  column: { build: column, tint: 'rock', near: 220, far: 1100, size: [0.8, 2.3], trunk: 1.7, top: 6.7, maxSlope: 0.5, shore: 2 },
  deadwood: { build: deadwood, tint: 'foliage', near: 320, far: 320, size: [0.8, 1.6], trunk: 0.3, top: 4, maxSlope: 0.7, shore: 1.2 },
  reed: { build: reed, tint: 'foliage', near: 170, far: 170, size: [0.8, 1.4], trunk: 0, maxSlope: 0.5, shore: -0.55, highest: 1.6 },
  flower: { build: flower, tint: 'bloom', near: 120, far: 120, size: [0.8, 1.4], trunk: 0, maxSlope: 0.5, shore: 1.2 },
};

export const bloomTints = ['#fff4e0', '#ff9fb2', '#ffd15c', '#b9a5ff', '#ff7a5c'];
