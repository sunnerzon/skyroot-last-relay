// Draws the ground as a quadtree of tiles: 2 m detail underfoot, coarser with
// distance, so the whole world is always in view.
import * as THREE from 'three';
import { FINE_CELL } from './heightField.js';

const SEGMENTS = 32;
const SPLIT_DISTANCE = 1.7; // split a tile nearer than this many tile widths
const CACHE_LIMIT = 420;

function buildSharedIndex() {
  const side = SEGMENTS + 1, index = [];
  for (let z = 0; z < SEGMENTS; z++) {
    for (let x = 0; x < SEGMENTS; x++) {
      const a = z * side + x, b = a + 1, c = a + side, d = c + 1;
      index.push(a, c, b, b, c, d);
    }
  }
  // Skirts: a lip hanging from each edge hides cracks between tile sizes.
  const edges = [
    (i) => i, (i) => SEGMENTS * side + SEGMENTS - i,
    (i) => (SEGMENTS - i) * side, (i) => i * side + SEGMENTS,
  ];
  edges.forEach((edge, e) => {
    const base = side * side + e * side;
    for (let i = 0; i < SEGMENTS; i++) {
      const a = edge(i), b = edge(i + 1), c = base + i, d = base + i + 1;
      index.push(a, b, c, b, d, c);
    }
  });
  return { index: new THREE.BufferAttribute(new Uint16Array(index), 1), edges };
}

export function createTerrainChunks(heightField, material) {
  const group = new THREE.Group();
  const { index, edges } = buildSharedIndex();
  const side = SEGMENTS + 1, vertexCount = side * side + side * 4;
  const levels = Math.log2(heightField.size / (SEGMENTS * FINE_CELL));
  const tiles = new Map();
  const wanted = [];
  let frame = 0, budget = 0;

  function buildTile(level, tx, tz) {
    const step = 1 << level, x0 = tx * SEGMENTS * step, z0 = tz * SEGMENTS * step, cell = FINE_CELL * step;
    const positions = new Float32Array(vertexCount * 3), normals = new Int8Array(vertexCount * 4);
    const rim = side + 2, heights = new Float32Array(rim * rim);
    let low = Infinity, high = -Infinity;
    for (let z = 0; z < rim; z++) for (let x = 0; x < rim; x++) heights[z * rim + x] = heightField.vertexHeight(x0 + (x - 1) * step, z0 + (z - 1) * step);
    for (let z = 0; z < side; z++) {
      for (let x = 0; x < side; x++) {
        const i = z * side + x, h = (z + 1) * rim + x + 1, y = heights[h];
        positions.set([x * cell, y, z * cell], i * 3);
        const nx = heights[h - 1] - heights[h + 1], nz = heights[h - rim] - heights[h + rim], inverse = 127 / Math.hypot(nx, cell * 2, nz);
        normals.set([nx * inverse, cell * 2 * inverse, nz * inverse, 0], i * 4);
        low = Math.min(low, y);
        high = Math.max(high, y);
      }
    }
    const lip = cell * 1.5 + 1;
    edges.forEach((edge, e) => {
      for (let i = 0; i < side; i++) {
        const from = edge(i), to = side * side + e * side + i;
        positions.set([positions[from * 3], positions[from * 3 + 1] - lip, positions[from * 3 + 2]], to * 3);
        normals.set(normals.subarray(from * 4, from * 4 + 4), to * 4);
      }
    });
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geometry.setAttribute('normal', new THREE.BufferAttribute(normals, 4, true));
    geometry.setIndex(index);
    const width = cell * SEGMENTS;
    geometry.boundingBox = new THREE.Box3(new THREE.Vector3(0, low - lip, 0), new THREE.Vector3(width, high, width));
    geometry.boundingSphere = geometry.boundingBox.getBoundingSphere(new THREE.Sphere());
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(x0 * FINE_CELL - heightField.size / 2, 0, z0 * FINE_CELL - heightField.size / 2);
    mesh.receiveShadow = level < 3;
    mesh.castShadow = level < 2;
    mesh.name = 'terrain';
    mesh.matrixAutoUpdate = false;
    mesh.updateMatrix();
    group.add(mesh);
    return { mesh, low, high, usedAt: 0 };
  }

  function tileAt(level, tx, tz, required) {
    const key = level * 1e6 + tz * 1e3 + tx;
    let tile = tiles.get(key);
    if (!tile && (budget > 0 || required)) {
      budget--;
      tile = buildTile(level, tx, tz);
      tiles.set(key, tile);
    }
    if (tile) tile.usedAt = frame;
    return tile;
  }

  function choose(level, tx, tz, eye) {
    const tile = tileAt(level, tx, tz, level === levels);
    if (level > 0) {
      const width = SEGMENTS * FINE_CELL * (1 << level), half = heightField.size / 2;
      const x0 = tx * width - half, z0 = tz * width - half;
      const dx = Math.max(x0 - eye.x, 0, eye.x - x0 - width), dz = Math.max(z0 - eye.z, 0, eye.z - z0 - width);
      const dy = Math.max(tile.low - eye.y, 0, eye.y - tile.high);
      if (Math.hypot(dx, dy, dz) < width * SPLIT_DISTANCE) {
        const children = [];
        for (let i = 0; i < 4; i++) children.push(tileAt(level - 1, tx * 2 + (i & 1), tz * 2 + (i >> 1), false));
        // Keep the parent on screen until all four children are ready.
        if (children.every(Boolean)) {
          for (let i = 0; i < 4; i++) choose(level - 1, tx * 2 + (i & 1), tz * 2 + (i >> 1), eye);
          return;
        }
      }
    }
    wanted.push(tile);
  }

  /** Picks tiles for this eye position, building at most `buildLimit` new ones. */
  function update(eye, buildLimit = 6) {
    frame++;
    budget = buildLimit;
    wanted.length = 0;
    choose(levels, 0, 0, eye);
    for (const tile of tiles.values()) tile.mesh.visible = false;
    for (const tile of wanted) tile.mesh.visible = true;
    if (tiles.size > CACHE_LIMIT) {
      const stale = [...tiles].filter(([, tile]) => tile.usedAt < frame - 60).sort((a, b) => a[1].usedAt - b[1].usedAt);
      for (const [key, tile] of stale.slice(0, tiles.size - CACHE_LIMIT)) {
        group.remove(tile.mesh);
        tile.mesh.geometry.setIndex(null);
        tile.mesh.geometry.dispose();
        tiles.delete(key);
      }
    }
    return budget === buildLimit;
  }

  return { group, update };
}
