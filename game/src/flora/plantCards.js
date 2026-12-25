// Plants cut out of the painted foliage atlas, as crossed upright cards.
import * as THREE from 'three';

const SHEET = 1024;

/** Atlas cells in pixels; `root` is where the stem meets the ground. */
const cells = {
  windPine: { left: 90, right: 465, top: 49, bottom: 474, root: 187 },
  copperShrub: { left: 545, right: 970, top: 138, bottom: 453, root: 745 },
  goldGrass: { left: 62, right: 460, top: 570, bottom: 946, root: 245 },
};

/**
 * One plant of the given height. `turns` lists the yaw of each card.
 * `lift` brightens the painting to match the detailed model it stands in for.
 * Both faces carry an upward-leaning normal, so cards light like soft crowns.
 */
export function createCardGeometry(name, height, turns, { tilt = 0, footShade = 0.62, lift = 1 } = {}) {
  const cell = cells[name], scale = height / (cell.bottom - cell.top);
  const x0 = (cell.left - cell.root) * scale, x1 = (cell.right - cell.root) * scale;
  const u0 = cell.left / SHEET, u1 = cell.right / SHEET, v0 = 1 - cell.bottom / SHEET, v1 = 1 - cell.top / SHEET;
  const positions = [], normals = [], colors = [], leaves = [], uvs = [], indices = [];
  turns.forEach((turn, card) => {
    const cos = Math.cos(turn), sin = Math.sin(turn), lean = card % 2 ? tilt : -tilt;
    for (const face of [1, -1]) {
      const first = positions.length / 3;
      for (const [x, y, u, v] of [[x0, 0, u0, v0], [x1, 0, u1, v0], [x1, height, u1, v1], [x0, height, u0, v1]]) {
        const out = (y / height) * lean;
        positions.push(x * cos + out * sin, y, -x * sin + out * cos);
        const nx = (sin * 0.5 * face) + (x / height) * cos * 0.5, nz = (cos * 0.5 * face) - (x / height) * sin * 0.5;
        const inverse = 1 / Math.hypot(nx, 0.85, nz);
        normals.push(nx * inverse, 0.85 * inverse, nz * inverse);
        const shade = lift * (y > 0 ? 1 : footShade);
        colors.push(shade, shade, shade);
        leaves.push(1);
        uvs.push(u, v);
      }
      if (face > 0) indices.push(first, first + 1, first + 2, first, first + 2, first + 3);
      else indices.push(first, first + 2, first + 1, first, first + 3, first + 2);
    }
  });
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geometry.setAttribute('leaf', new THREE.Float32BufferAttribute(leaves, 1));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setIndex(indices);
  return geometry;
}
