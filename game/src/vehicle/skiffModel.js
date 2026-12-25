// The Skiff's look: a teal spindle hull with a cream triangular sail and
// copper lift rings. 4.6 m long, facing -z, origin at the waterline.
import * as THREE from 'three';
import { createMeshBuilder } from '../core/meshBuilder.js';
import { giveAir } from '../sky/atmosphere.js';

export const SEAT = { y: -0.28, z: 0.35 }; // where the rider's feet origin goes

// Cross sections from nose to stern: [z, half width, deck height, keel depth].
const RIBS = [[-2.9, 0.03, 0.72, 0.55], [-2.3, 0.34, 0.54, 0.05], [-1.5, 0.62, 0.42, -0.2], [-0.5, 0.8, 0.36, -0.32], [0.5, 0.84, 0.36, -0.34], [1.4, 0.72, 0.44, -0.24], [2.1, 0.46, 0.6, 0.04], [2.6, 0.12, 0.82, 0.4]];

/** Two flat chines a side, a cream gunwale, and a sunk wooden deck. */
function layHull(b, colors) {
  const quad = (p, q, r, s, color) => b.faces([p, q, r, p, r, s], color, {});
  for (let i = 1; i < RIBS.length; i++) {
    const [za, wa, ya, ka] = RIBS[i - 1], [zb, wb, yb, kb] = RIBS[i];
    for (const s of [-1, 1]) {
      const rim = [[s * wa, ya, za], [s * wb, yb, zb]];
      const chine = [[s * wa * 0.86, ya * 0.35 + ka * 0.65, za], [s * wb * 0.86, yb * 0.35 + kb * 0.65, zb]];
      const keel = [[0, ka, za], [0, kb, zb]];
      const inner = [[s * wa * 0.84, ya, za], [s * wb * 0.84, yb, zb]], floor = [[s * wa * 0.7, ya - 0.2, za], [s * wb * 0.7, yb - 0.2, zb]];
      quad(rim[0], rim[1], chine[1], chine[0], colors.hull);
      quad(chine[0], chine[1], keel[1], keel[0], colors.dark);
      quad(rim[0], rim[1], inner[1], inner[0], colors.trim);
      quad(inner[0], inner[1], floor[1], floor[0], colors.dark);
      quad(floor[0], floor[1], [0, yb - 0.2, zb], [0, ya - 0.2, za], colors.deck);
    }
  }
}

function fitOut(b, colors) {
  b.box(0.66, 0.14, 0.52, colors.copper, { at: [0, 0.38, 0.42] });
  b.box(0.66, 0.46, 0.1, colors.copper, { at: [0, 0.62, 0.74], turn: [0.2, 0, 0] });
  b.tube(0.035, 0.05, 0.6, 5, colors.dark, { at: [0, 0.62, -0.62], turn: [0.5, 0, 0] });
  b.tube(0.03, 0.03, 0.74, 5, colors.trim, { at: [0, 0.9, -0.48], turn: [0, 0, Math.PI / 2] });
  b.box(0.5, 0.34, 0.42, '#b98a5e', { at: [0, 0.4, 1.62] });
  b.tube(0.1, 0.1, 0.62, 8, colors.trim, { at: [0, 0.66, 1.62], turn: [0, 0, Math.PI / 2] });
  for (const side of [-1, 1]) {
    b.box(0.78, 0.09, 0.42, colors.copper, { at: [side * 1.06, 0.14, 0.75], turn: [0, 0, side * -0.16] });
    b.ring(0.46, 0.09, 16, colors.copper, { at: [side * 1.62, 0.04, 0.75], turn: [Math.PI / 2, 0, 0] });
    b.box(0.07, 0.62, 0.7, colors.hull, { at: [side * 0.42, 0.86, 2.15], turn: [0.35, 0, side * -0.3] });
  }
}

/** A tall lateen sail, bellied to one side, on a raked mast. */
function rigSail(b, colors) {
  b.tube(0.04, 0.07, 3.9, 6, colors.dark, { at: [0, 2.15, 1.12], turn: [0.12, 0, 0] });
  b.tube(0.035, 0.045, 2.9, 5, colors.dark, { at: [0, 1.32, 2.35], turn: [Math.PI / 2 - 0.2, 0, 0] });
  const at = (up, back) => {
    const luff = 1.06 + up * 0.36, foot = 1.02 + back * 0.28;
    return [0.42 * Math.sin(up * Math.PI) * Math.sin(back * Math.PI) + 0.22 * back * (1 - up), foot + up * (3.95 - foot), luff + back * (1 - up) * 2.65];
  };
  const rows = 5, columns = 4;
  for (let r = 0; r < rows; r++) for (let c = 0; c < columns; c++) {
    const p = at(r / rows, c / columns), q = at(r / rows, (c + 1) / columns), s = at((r + 1) / rows, (c + 1) / columns), t = at((r + 1) / rows, c / columns);
    b.faces([p, q, s, p, s, t], r === 1 ? colors.copper : colors.sail, {});
  }
}

export function createSkiffModel(colors) {
  const material = giveAir(new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }), { key: 'traveller' });
  const glowMaterial = giveAir(new THREE.MeshBasicMaterial({ color: colors.glow }), { key: 'plainGlow' });
  const root = new THREE.Group(), body = createMeshBuilder(9), lights = createMeshBuilder(10);
  layHull(body, colors);
  fitOut(body, colors);
  rigSail(body, colors);
  const hull = new THREE.Mesh(body.build(), material);
  hull.castShadow = hull.receiveShadow = true;
  for (const side of [-1, 1]) {
    for (let i = 2; i < 6; i++) {
      const [za, wa, ya] = RIBS[i - 1], [zb, wb, yb] = RIBS[i];
      const turn = Math.atan2(side * (wb - wa), zb - za);
      lights.box(0.02, 0.05, Math.hypot(wb - wa, zb - za) * 0.94, colors.glow, { at: [side * ((wa + wb) / 2 + 0.005), (ya + yb) / 2 - 0.1, (za + zb) / 2], turn: [0, turn, 0] });
    }
  }
  lights.blob(0.09, 1, colors.glow, { at: [0, 0.74, -2.82] });
  root.add(hull, new THREE.Mesh(lights.build(), glowMaterial));

  const rings = [-1.62, 1.62].map((x) => {
    const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.24, 0.07, 14), glowMaterial);
    disc.position.set(x, 0, 0.75);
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
