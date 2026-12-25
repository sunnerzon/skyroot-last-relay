// The traveller's body: jointed low-poly parts, 1.8 m tall, facing -z.
import * as THREE from 'three';
import { createMeshBuilder } from '../core/meshBuilder.js';
import { giveAir } from '../sky/atmosphere.js';

export const SCARF_LINKS = 6;

export function createTravellerModel(colors) {
  const material = giveAir(new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }), { key: 'traveller' });
  const part = (parent, x, y, z, shape) => {
    const joint = new THREE.Group();
    joint.position.set(x, y, z);
    if (shape) {
      const builder = createMeshBuilder(3);
      shape(builder);
      const mesh = new THREE.Mesh(builder.build(), material);
      mesh.castShadow = mesh.receiveShadow = true;
      joint.add(mesh);
    }
    parent.add(joint);
    return joint;
  };

  const root = new THREE.Group();
  const hips = part(root, 0, 0.92, 0, (b) => b.tube(0.17, 0.2, 0.2, 8, colors.trousers, { stretch: [1.1, 1, 0.8] }));
  const chest = part(hips, 0, 0.08, 0, (b) => {
    b.tube(0.2, 0.23, 0.34, 8, colors.coat, { at: [0, 0.17, 0], stretch: [1.12, 1, 0.78], foot: colors.coatDark });
    b.tube(0.13, 0.225, 0.14, 8, colors.coat, { at: [0, 0.41, 0], stretch: [1.2, 1, 0.8] });
    b.tube(0.242, 0.242, 0.07, 8, colors.boots, { at: [0, 0.03, 0], stretch: [1.12, 1, 0.8] });
    b.box(0.34, 0.4, 0.17, colors.pack, { at: [0, 0.25, 0.25], foot: colors.boots });
    b.tube(0.075, 0.075, 0.46, 7, colors.glider, { at: [0, 0.5, 0.25], turn: [0, 0, Math.PI / 2] });
    b.box(0.05, 0.44, 0.03, colors.pack, { at: [-0.13, 0.25, -0.185] });
    b.box(0.05, 0.44, 0.03, colors.pack, { at: [0.13, 0.25, -0.185] });
  });
  const tail = part(hips, 0, 0.06, 0, (b) => {
    b.add(new THREE.CylinderGeometry(0.235, 0.36, 0.5, 10, 1, true, Math.PI * 0.16 - Math.PI / 2 + 0.35, Math.PI * 1.46), colors.coat, { at: [0, -0.24, 0], stretch: [1.1, 1, 0.85], turn: [0, -0.1, 0], foot: colors.coatDark });
  });
  const head = part(chest, 0, 0.5, 0, (b) => {
    b.tube(0.06, 0.07, 0.1, 6, colors.skin, { at: [0, 0.01, 0] });
    b.blob(0.145, 2, colors.skin, { at: [0, 0.17, -0.01], stretch: [0.92, 1.08, 0.98] });
    b.blob(0.162, 1, colors.hair, { at: [0, 0.215, 0.03], stretch: [0.98, 0.9, 1] });
    b.box(0.022, 0.035, 0.02, colors.hair, { at: [-0.052, 0.17, -0.146] });
    b.box(0.022, 0.035, 0.02, colors.hair, { at: [0.052, 0.17, -0.146] });
    b.box(0.03, 0.04, 0.04, colors.skin, { at: [0, 0.135, -0.155] });
    // A pointed hat keeps the head readable from far behind.
    b.tube(0.15, 0.31, 0.05, 10, colors.coatDark, { at: [0, 0.27, 0.01], turn: [0.1, 0, 0] });
    b.tube(0.035, 0.155, 0.2, 8, colors.coat, { at: [0, 0.385, 0.03], turn: [0.22, 0, 0] });
    b.tube(0.162, 0.168, 0.045, 10, colors.scarf, { at: [0, 0.305, 0.015], turn: [0.1, 0, 0] });
  });
  part(chest, 0, 0.47, 0, (b) => b.ring(0.105, 0.052, 10, colors.scarf, { turn: [Math.PI / 2 - 0.15, 0, 0] }));

  const limb = (parent, side, spec) => {
    const upper = part(parent, side * spec.out, spec.up, 0, (b) => b.tube(spec.r, spec.r * 0.82, spec.length, 7, spec.color, { at: [0, -spec.length / 2, 0] }));
    const lower = part(upper, 0, -spec.length, 0, (b) => {
      b.tube(spec.r * 0.84, spec.r * 0.74, spec.length, 7, spec.lowerColor, { at: [0, -spec.length / 2, 0] });
      spec.end(b);
    });
    return { upper, lower };
  };
  const arm = { out: 0.245, up: 0.4, length: 0.27, r: 0.068, color: colors.coat, lowerColor: colors.coatDark, end: (b) => b.blob(0.058, 1, colors.skin, { at: [0, -0.3, 0] }) };
  const leg = {
    out: 0.1, up: -0.03, length: 0.42, r: 0.095, color: colors.trousers, lowerColor: colors.boots,
    end: (b) => b.box(0.13, 0.09, 0.27, colors.boots, { at: [0, -0.41, -0.055] }),
  };
  const arms = [limb(chest, -1, arm), limb(chest, 1, arm)];
  const legs = [limb(hips, -1, leg), limb(hips, 1, leg)];

  // Scarf tail: a chain whose links lag behind each other.
  const scarf = [];
  let parent = part(chest, 0.06, 0.46, 0.1);
  for (let i = 0; i < SCARF_LINKS; i++) {
    parent = part(parent, 0, 0, i ? 0.15 : 0, (b) => b.box(0.13 - i * 0.008, 0.02, 0.155, colors.scarf, { at: [0, 0, 0.075] }));
    scarf.push(parent);
  }

  const wing = part(root, 0, 2.12, 0.1, (b) => {
    for (const side of [-1, 1]) {
      const rib = (out, back, up) => [side * out, up, back];
      const nose = rib(0, -0.62, 0.16), mid = rib(1.25, -0.24, 0.3), tip = rib(2.5, 0.5, 0.02), keel = rib(0, 0.72, 0.2), notch = rib(1.2, 0.5, 0.2);
      b.faces([nose, mid, notch, nose, notch, keel], colors.glider, {});
      b.faces([mid, tip, notch], colors.gliderTrim, {});
      b.tube(0.022, 0.022, 1.32, 4, colors.pack, { at: [side * 0.62, 0.23, -0.43], turn: [0, -side * 0.3, Math.PI / 2 + side * 0.11] });
      b.tube(0.018, 0.018, 0.62, 4, colors.pack, { at: [side * 0.27, -0.12, -0.05], turn: [0, 0, side * 0.12] });
    }
    b.tube(0.022, 0.022, 0.62, 5, colors.pack, { at: [0, -0.42, -0.05], turn: [0, 0, Math.PI / 2] });
  });
  wing.visible = false;

  return { root, hips, chest, tail, head, arms, legs, scarf, wing };
}
