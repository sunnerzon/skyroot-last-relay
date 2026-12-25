// The skiff's look: a small boat with a stub mast and two glowing lift rings.
// Placeholder design, 4.6 m long, facing -z, origin at the waterline.
import * as THREE from 'three';
import { createMeshBuilder } from '../core/meshBuilder.js';
import { giveAir } from '../sky/atmosphere.js';

export const SEAT = { y: -0.28, z: 0.35 }; // where the rider's feet origin goes

function hull(builder, colors) {
  // Cross sections from nose to stern: [z, half width, deck height, keel depth].
  const ribs = [[-2.7, 0.04, 0.62, 0.42], [-2.0, 0.42, 0.46, -0.05], [-1.0, 0.74, 0.36, -0.26], [0.3, 0.84, 0.34, -0.3], [1.4, 0.76, 0.42, -0.22], [2.1, 0.6, 0.58, 0.02]];
  for (let i = 1; i < ribs.length; i++) {
    const [za, wa, ya, ka] = ribs[i - 1], [zb, wb, yb, kb] = ribs[i];
    for (const s of [-1, 1]) {
      const a = [s * wa, ya, za], b = [s * wb, yb, zb], c = [0, ka, za], d = [0, kb, zb];
      builder.faces(s > 0 ? [a, c, b, b, c, d] : [a, b, c, b, d, c], colors.hull, { foot: colors.trim });
      const innerA = [s * wa * 0.86, ya - 0.02, za], innerB = [s * wb * 0.86, yb - 0.02, zb];
      builder.faces(s > 0 ? [a, b, innerA, b, innerB, innerA] : [a, innerA, b, b, innerA, innerB], colors.trim, {});
      const floorA = [0, ya - 0.24, za], floorB = [0, yb - 0.24, zb];
      builder.faces(s > 0 ? [innerA, innerB, floorA, innerB, floorB, floorA] : [innerA, floorA, innerB, innerB, floorA, floorB], colors.dark, {});
    }
  }
  builder.faces([[-0.6, 0.58, 2.1], [0, 0.02, 2.1], [0.6, 0.58, 2.1]], colors.trim, {});
}

export function createSkiffModel(colors) {
  const material = giveAir(new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }), { key: 'traveller' });
  const glowMaterial = giveAir(new THREE.MeshBasicMaterial({ color: colors.glow }), { key: 'plainGlow' });
  const root = new THREE.Group();

  const body = createMeshBuilder(9);
  hull(body, colors);
  body.box(0.62, 0.16, 0.5, colors.trim, { at: [0, 0.4, 0.42] });
  body.box(0.62, 0.42, 0.1, colors.trim, { at: [0, 0.62, 0.72], turn: [0.2, 0, 0] });
  body.tube(0.035, 0.05, 0.55, 5, colors.dark, { at: [0, 0.62, -0.62], turn: [0.5, 0, 0] });
  body.tube(0.03, 0.03, 0.72, 5, colors.trim, { at: [0, 0.88, -0.5], turn: [0, 0, Math.PI / 2] });
  body.tube(0.05, 0.07, 2.1, 6, colors.dark, { at: [0, 1.45, 1.55], turn: [0.16, 0, 0] });
  body.faces([[0, 2.45, 1.68], [0, 0.85, 1.6], [0, 1.05, 3.0]], colors.sail, {});
  for (const side of [-1, 1]) {
    body.box(0.6, 0.08, 0.5, colors.trim, { at: [side * 1.0, 0.1, 0.55], turn: [0, 0, side * -0.18] });
    body.ring(0.42, 0.09, 14, colors.hull, { at: [side * 1.45, 0.02, 0.55], turn: [Math.PI / 2, 0, 0] });
  }
  body.ring(0.3, 0.07, 12, colors.hull, { at: [0, -0.02, -1.75], turn: [Math.PI / 2, 0, 0] });
  const mesh = new THREE.Mesh(body.build(), material);
  mesh.castShadow = mesh.receiveShadow = true;
  root.add(mesh);

  const rings = [[-1.45, -0.02, 0.55, 0.33], [1.45, -0.02, 0.55, 0.33], [0, -0.1, -1.75, 0.22]].map(([x, y, z, radius]) => {
    const disc = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius * 0.7, 0.07, 14), glowMaterial);
    disc.position.set(x, y, z);
    root.add(disc);
    return disc;
  });

  let time = 0;
  function update(skiff, dt) {
    time += dt;
    root.position.copy(skiff.position);
    root.position.y += Math.sin(time * 1.6) * 0.05;
    root.rotation.set(skiff.pitch + Math.sin(time * 1.3) * 0.012, skiff.yaw, skiff.bank + Math.sin(time * 1.1) * 0.015, 'YXZ');
    const speed = Math.hypot(skiff.velocity.x, skiff.velocity.z);
    for (const ring of rings) ring.scale.set(1, 1 + speed * 0.12, 1);
  }

  return { root, update };
}
