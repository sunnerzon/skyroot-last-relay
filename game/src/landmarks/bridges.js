// Timber bridges where a road crosses water, built along the road's own curve.
import * as THREE from 'three';
import { createMeshBuilder } from '../core/meshBuilder.js';
import { yawTowards } from '../core/math.js';
import { giveAir } from '../sky/atmosphere.js';

const DECK = 0.5, RAIL_HEIGHT = 1.1, POST_EVERY = 2, PILE_DEPTH = 22;

export function createBridges(bridges, roadColors, solids) {
  const builder = createMeshBuilder(5);
  for (const bridge of bridges) {
    const half = bridge.width / 2 + 0.4;
    for (let i = 1; i < bridge.path.length; i++) {
      const a = bridge.path[i - 1], b = bridge.path[i];
      const dx = b.x - a.x, dz = b.z - a.z, length = Math.hypot(dx, dz), climb = b.height - a.height;
      // Local +z runs from b back to a, because yaw points local -z along the road.
      const yaw = yawTowards(dx, dz), pitch = Math.atan2(climb, length);
      const x = (a.x + b.x) / 2, z = (a.z + b.z) / 2, y = (a.height + b.height) / 2;
      const slab = Math.hypot(length, climb) + 0.25;
      const place = (side, up) => ({ at: [x + Math.cos(yaw) * side, y + up, z - Math.sin(yaw) * side], turn: [pitch, yaw, 0, 'YXZ'] });
      builder.add(new THREE.BoxGeometry(half * 2, DECK, slab), roadColors.bridge, { ...place(0, -DECK / 2), foot: roadColors.bridgeRail });
      solids.add({ shape: 'box', x, z, halfX: half, halfZ: length / 2 + 0.1, yaw, bottom: y - 0.9, top: y, rise: -climb / length });
      for (const side of [-half, half]) {
        builder.add(new THREE.BoxGeometry(0.16, 0.16, slab), roadColors.bridgeRail, place(side, RAIL_HEIGHT));
        solids.add({ shape: 'box', x: x + Math.cos(yaw) * side, z: z - Math.sin(yaw) * side, halfX: 0.12, halfZ: length / 2 + 0.1, yaw, bottom: y - 0.9, top: y + RAIL_HEIGHT, rise: -climb / length });
        if (i % POST_EVERY === 0) {
          builder.box(0.3, RAIL_HEIGHT + 0.3, 0.3, roadColors.bridgeRail, { ...place(side, RAIL_HEIGHT / 2), turn: [0, yaw, 0] });
          builder.box(0.6, PILE_DEPTH, 0.6, roadColors.bridgeRail, { ...place(side * 0.8, -DECK - PILE_DEPTH / 2), turn: [0, yaw, 0] });
        }
      }
    }
  }
  const mesh = new THREE.Mesh(builder.build(), giveAir(new THREE.MeshLambertMaterial({ vertexColors: true }), { key: 'stone' }));
  mesh.castShadow = mesh.receiveShadow = true;
  return mesh;
}
