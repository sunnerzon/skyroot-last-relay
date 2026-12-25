// What makes the Whisperwood a deep forest: straight dark firs twice the height
// of a wind pine, glowing mushrooms, and the flat stones of paths and shallows.
import { createMeshBuilder } from '../core/meshBuilder.js';
import { TAU } from '../core/math.js';

/** One tier of drooping branches: a star-edged cone with a dark underside. */
export function branchTier(b, y, radius, height, points) {
  const rim = [], shell = [], belly = [];
  for (let i = 0; i < points * 2; i++) {
    const a = (i / (points * 2)) * TAU + y, reach = radius * (i % 2 ? 0.62 : 1) * (0.88 + b.random() * 0.24);
    rim.push([Math.cos(a) * reach, y - (i % 2 ? 0 : height * 0.16), Math.sin(a) * reach]);
  }
  rim.forEach((point, i) => {
    const next = rim[(i + 1) % rim.length];
    shell.push([0, y + height, 0], next, point);
    belly.push([0, y + height * 0.2, 0], point, next);
  });
  b.faces(shell, '#2f8a83', { leaf: 1, foot: '#1a5a5e' });
  b.faces(belly, '#17474c', { leaf: 1 });
}

/** About 16 m at size 1; from afar two plain cones keep the pointed outline. */
export function tallPine(far) {
  const b = createMeshBuilder(47);
  if (far) {
    b.tube(0, 3, 9, 5, '#2c827d', { leaf: 1, foot: '#1b5d60', at: [0, 7.4, 0] });
    b.tube(0, 2, 7, 4, '#328f88', { leaf: 1, foot: '#22696a', at: [0, 12.6, 0] });
    return b.build();
  }
  b.tube(0.16, 0.5, 11, 6, '#5a4a55', { foot: '#3b3340', at: [0, 5.2, 0] });
  for (let i = 0; i < 3; i++) b.tube(0.03, 0.09, 1.7, 3, '#4a3e4b', { at: [Math.cos(i * 2.2) * 0.8, 2.4 + i * 0.6, Math.sin(i * 2.2) * 0.8], turn: [Math.sin(i * 2.2) * 1.2, 0, -Math.cos(i * 2.2) * 1.2] });
  branchTier(b, 4.2, 3.5, 4.4, 7);
  branchTier(b, 7, 2.9, 4.2, 6);
  branchTier(b, 9.8, 2.2, 3.7, 6);
  branchTier(b, 12.3, 1.45, 3.9, 5);
  return b.build();
}

/** Three cyan mushrooms; the caps shine because the plant material lights blue-green faces. */
export function glowcap(far) {
  const b = createMeshBuilder(53), sides = far ? 5 : 8;
  for (const [x, z, height, radius] of far ? [[0, 0, 1, 0.62]] : [[0, 0, 1, 0.55], [0.6, 0.25, 0.62, 0.36], [-0.42, 0.45, 0.42, 0.27]]) {
    b.tube(radius * 0.14, radius * 0.24, height, far ? 3 : 5, '#cfd9d2', { foot: '#7d8f94', at: [x, height / 2, z] });
    b.tube(radius * 0.3, radius, radius * 0.62, sides, '#c4fff6', { foot: '#22c3c6', at: [x, height + radius * 0.22, z] });
  }
  return b.build();
}

/** A few flat slabs: a path underfoot, or stones showing in shallow water. */
export function flatStone() {
  const b = createMeshBuilder(59);
  for (const [x, z, radius, lift] of [[0, 0, 0.95, 0.1], [1.35, 0.7, 0.6, 0.02], [-0.9, 1.1, 0.45, 0]]) {
    b.tube(radius * 0.86, radius, 0.42, 7, '#d8d2c4', { foot: '#8d8a86', at: [x, lift + 0.1, z], turn: [0.05, radius * 9, 0.04], jitter: 0.05 });
  }
  return b.build();
}
