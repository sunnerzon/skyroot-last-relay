// Builds one low-poly mesh out of many coloured primitives.
// Every model in the world (plants, landmarks, traveller, skiff) is made here.
import * as THREE from 'three';
import { createRandom } from './random.js';

const UP = new THREE.Vector3(0, 1, 0);
const withOrder = ([x, y, z, order = 'XYZ'] = [0, 0, 0]) => [x, y, z, order];

/**
 * Part options:
 *   at [x,y,z], turn [rx,ry,rz,order], stretch [x,y,z]
 *   foot   colour at the lowest point, blended up to the main colour
 *   leaf   1 for parts that take the plant's tint and sway in the wind
 *   puff   true for normals that point away from the part's centre (soft crowns)
 *   jitter metres of random vertex displacement
 */
export function createMeshBuilder(seed = 1) {
  const random = createRandom(seed);
  const positions = [], normals = [], colors = [], leaves = [];
  const matrix = new THREE.Matrix4(), rotation = new THREE.Quaternion();
  const euler = new THREE.Euler(), origin = new THREE.Vector3(), stretch = new THREE.Vector3();
  const corners = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
  const edge = new THREE.Vector3(), normal = new THREE.Vector3(), centre = new THREE.Vector3();
  const main = new THREE.Color(), foot = new THREE.Color(), mixed = new THREE.Color();

  function jitterSharedVertices(geometry, amount) {
    const at = geometry.attributes.position, moved = new Map();
    for (let i = 0; i < at.count; i++) {
      const key = `${at.getX(i).toFixed(3)},${at.getY(i).toFixed(3)},${at.getZ(i).toFixed(3)}`;
      if (!moved.has(key)) moved.set(key, [random() - 0.5, random() - 0.5, random() - 0.5]);
      const [x, y, z] = moved.get(key);
      at.setXYZ(i, at.getX(i) + x * amount * 2, at.getY(i) + y * amount * 2, at.getZ(i) + z * amount * 2);
    }
  }

  function add(geometry, color, options = {}) {
    if (options.jitter) jitterSharedVertices(geometry, options.jitter);
    const source = geometry.index ? geometry.toNonIndexed() : geometry;
    matrix.compose(
      origin.fromArray(options.at || [0, 0, 0]),
      rotation.setFromEuler(euler.fromArray(withOrder(options.turn))),
      stretch.fromArray(options.stretch || [1, 1, 1]),
    );
    const at = source.attributes.position;
    const placed = new Float32Array(at.count * 3);
    let low = Infinity, high = -Infinity;
    for (let i = 0; i < at.count; i++) {
      corners[0].fromBufferAttribute(at, i).applyMatrix4(matrix).toArray(placed, i * 3);
      low = Math.min(low, corners[0].y);
      high = Math.max(high, corners[0].y);
    }
    centre.set(0, 0, 0).applyMatrix4(matrix);
    main.set(color);
    foot.set(options.foot || color);
    for (let i = 0; i < at.count; i += 3) {
      for (let k = 0; k < 3; k++) corners[k].fromArray(placed, (i + k) * 3);
      normal.subVectors(corners[1], corners[0]).cross(edge.subVectors(corners[2], corners[0]));
      if (normal.lengthSq() < 1e-12) continue;
      normal.normalize();
      for (const corner of corners) {
        positions.push(corner.x, corner.y, corner.z);
        if (options.puff) edge.subVectors(corner, centre).normalize().lerp(UP, 0.25).normalize();
        else edge.copy(normal);
        normals.push(edge.x, edge.y, edge.z);
        mixed.lerpColors(foot, main, high > low ? (corner.y - low) / (high - low) : 1);
        colors.push(mixed.r, mixed.g, mixed.b);
        leaves.push(options.leaf || 0);
      }
    }
    return builder;
  }

  const builder = {
    random,
    add,
    box: (w, h, d, color, options) => add(new THREE.BoxGeometry(w, h, d), color, options),
    /** Upright prism or cone, centred on its middle. */
    tube: (top, bottom, height, sides, color, options) => add(new THREE.CylinderGeometry(top, bottom, height, sides), color, options),
    blob: (radius, detail, color, options) => add(new THREE.IcosahedronGeometry(radius, detail), color, options),
    ring: (radius, thickness, sides, color, options) => add(new THREE.TorusGeometry(radius, thickness, 5, sides), color, options),
    /** Free triangles: points is a flat list of [x,y,z] triples. */
    faces: (points, color, options) => add(
      new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(points.flat(), 3)), color, options),
    build() {
      const geometry = new THREE.BufferGeometry();
      geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
      geometry.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
      geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
      geometry.setAttribute('leaf', new THREE.Float32BufferAttribute(leaves, 1));
      geometry.computeBoundingSphere();
      return geometry;
    },
  };
  return builder;
}
