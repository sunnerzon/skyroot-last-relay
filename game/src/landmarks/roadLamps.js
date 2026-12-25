// Waist-high stone posts with a cyan lamp, set along both sides of the roads.
import * as THREE from 'three';
import { createMeshBuilder } from '../core/meshBuilder.js';
import { createGlowMaterial, createStoneMaterial } from './stoneMaterials.js';

const SPACING = 25, APART = 11, CLUSTER = 1024;
const TRAIL = 3, TRAIL_SPACING = 15; // footpaths carry their lamps closer, on alternate sides
const RACEWAY = 8; // nothing may stand beside a road this wide

function buildPost() {
  const stone = createMeshBuilder(3), glow = createMeshBuilder(4);
  stone.box(1, 0.7, 1, '#cdb08a', { at: [0, 0.1, 0] });
  stone.box(0.62, 1.7, 0.62, '#e0c8a2', { at: [0, 1.2, 0] });
  stone.box(0.9, 0.22, 0.9, '#b96649', { at: [0, 2.1, 0] });
  for (const [x, z] of [[-0.32, -0.32], [0.32, -0.32], [-0.32, 0.32], [0.32, 0.32]]) stone.add(new THREE.CylinderGeometry(0.07, 0.07, 0.8, 3, 1, true), '#8a5a42', { at: [x, 2.6, z] });
  stone.tube(0.08, 0.75, 0.5, 4, '#b96649', { at: [0, 3.2, 0], turn: [0, Math.PI / 4, 0] });
  glow.box(0.46, 0.7, 0.46, '#49e4d6', { at: [0, 2.58, 0] });
  return { stone: stone.build(), glow: glow.build() };
}

/** Walks every road and returns posts in pairs off its edges, clear of pads, bridges and water. */
function findPosts(heightField, avoid) {
  const posts = [];

  function place(x, z, roadHeight, yaw, others) {
    const y = heightField.groundHeight(x, z);
    if (heightField.waterLevel(x, z) > y - 0.6 || Math.abs(y - roadHeight) > 1.4) return;
    if (avoid.some((c) => Math.hypot(c.x - x, c.z - z) < c.radius * 0.75)) return;
    if (others.some((p) => Math.hypot(p.x - x, p.z - z) < APART)) return;
    posts.push({ x, y, z, yaw });
  }

  for (const road of heightField.roads) {
    if (road.width > RACEWAY) continue;
    const trail = road.width <= TRAIL, spacing = trail ? TRAIL_SPACING : SPACING;
    let walked = spacing / 2, near = 1;
    for (let i = 1; i < road.samples.length; i++) {
      const a = road.samples[i - 1], b = road.samples[i], dx = b.x - a.x, dz = b.z - a.z, length = Math.hypot(dx, dz);
      walked += length;
      if (walked < spacing || !length) continue;
      walked = 0;
      const off = road.width / 2 + 0.9, others = posts.slice();
      near = -near;
      for (const side of trail ? [off * near] : [-off, off]) place(b.x - (dz / length) * side, b.z + (dx / length) * side, b.height, Math.atan2(dx, dz), others);
    }
  }
  return posts;
}

export function createRoadLamps({ heightField, solids, avoid, rockArt }) {
  const group = new THREE.Group(), post = buildPost(), clusters = new Map();
  const brightness = { value: 1 };
  const stoneMaterial = createStoneMaterial(rockArt), glowMaterial = createGlowMaterial({ value: 1 }, brightness);
  for (const place of findPosts(heightField, avoid)) {
    const key = `${Math.floor(place.x / CLUSTER)},${Math.floor(place.z / CLUSTER)}`;
    if (!clusters.has(key)) clusters.set(key, []);
    clusters.get(key).push(place);
    solids.add({ shape: 'cylinder', x: place.x, z: place.z, radius: 0.45, bottom: place.y - 1, top: place.y + 3 });
  }
  const matrix = new THREE.Matrix4(), spin = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), unit = new THREE.Vector3(1, 1, 1);
  for (const places of clusters.values()) {
    for (const [geometry, material] of [[post.stone, stoneMaterial], [post.glow, glowMaterial]]) {
      const mesh = new THREE.InstancedMesh(geometry, material, places.length);
      places.forEach(({ x, y, z, yaw }, i) => mesh.setMatrixAt(i, matrix.compose(new THREE.Vector3(x, y, z), spin.setFromAxisAngle(up, yaw), unit)));
      mesh.computeBoundingSphere();
      mesh.castShadow = material === stoneMaterial;
      group.add(mesh);
    }
  }
  return { group, update: (night) => { brightness.value = 1.3 + night * 0.8; } };
}
