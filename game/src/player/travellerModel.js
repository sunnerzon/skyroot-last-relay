// The traveller: cream helmet with cyan ear lamps, copper cape and a
// bedroll. Jointed low-poly parts, 1.8 m tall, facing -z.
import * as THREE from 'three';
import { createMeshBuilder } from '../core/meshBuilder.js';
import { giveAir } from '../sky/atmosphere.js';

const SCARF_LINKS = 6;

/** Light along the outline and in the folds, so the traveller stands out anywhere. */
const outline = /* glsl */ `
  float rim = pow(1.0 - abs(dot(normalize(vViewPosition), normal)), 2.5);
  totalEmissiveRadiance += (diffuseColor.rgb * 0.22 + uGlow * rim * (0.25 + 0.75 * max(dot(normal, (viewMatrix * vec4(uSunDirection, 0.0)).xyz), 0.0))) * (0.3 + 0.7 * uDaylight);`;

/** Open cone of cloth centred on the back (+z); `half` is half its angle. */
const sheet = (top, bottom, height, half) => new THREE.CylinderGeometry(top, bottom, height, 14, 1, true, -half, half * 2);

/** Bedroll and satchels, slung low so that the cape hangs free above them. */
function wearBelt(b, colors) {
  b.tube(0.09, 0.09, 0.5, 10, colors.bedroll, { at: [0, -0.11, 0.3], turn: [0, 0, Math.PI / 2] });
  for (const x of [-0.15, 0.15]) b.tube(0.098, 0.098, 0.04, 10, colors.leather, { at: [x, -0.11, 0.3], turn: [0, 0, Math.PI / 2] });
  for (const x of [-0.252, 0.252]) b.tube(0.055, 0.055, 0.01, 8, colors.capeMark, { at: [x, -0.11, 0.3], turn: [0, 0, Math.PI / 2] });
  for (const side of [-1, 1]) b.box(0.05, 0.42, 0.03, colors.leather, { at: [side * 0.14, 0.25, -0.185] });
}

const CAPE = { collar: 0.21, hem: 0.45, up: 0.06, down: -0.45, half: 1.3 };

/** Short cape, open at the front, with a pale band of diamonds above its hem. */
function wearCape(b, colors) {
  const { collar, hem, up, down, half } = CAPE, placed = { at: [0, 0, 0.015], stretch: [1.12, 1, 0.94] };
  b.add(sheet(collar, hem, up - down, half), colors.cape, { ...placed, at: [0, (up + down) / 2, 0.015], foot: colors.capeDark });
  const on = (angle, y) => {
    const r = collar + (hem - collar) * ((up - y) / (up - down)) + 0.008;
    return [Math.sin(angle) * r * 1.12, y, Math.cos(angle) * r * 0.94 + 0.015];
  };
  const marks = [], count = 9, step = (half * 2) / count;
  for (let i = 0; i < count; i++) {
    const a = -half + (i + 0.5) * step, wide = step * 0.36;
    marks.push(on(a, -0.27), on(a - wide, -0.335), on(a + wide, -0.335), on(a - wide, -0.335), on(a, -0.4), on(a + wide, -0.335));
    for (const y of [-0.425, -0.235]) marks.push(on(a - step / 2, y), on(a - step / 2, y - 0.016), on(a + step / 2, y), on(a + step / 2, y), on(a - step / 2, y - 0.016), on(a + step / 2, y - 0.016));
  }
  b.faces(marks, colors.capeMark, {});
  b.ring(0.125, 0.05, 12, colors.cape, { at: [0, 0.075, 0], turn: [Math.PI / 2 - 0.1, 0, 0] });
}

function wearHelmet(b, colors) {
  b.tube(0.1, 0.12, 0.1, 8, colors.leather, { at: [0, 0.02, 0] });
  b.blob(0.2, 3, colors.helmet, { at: [0, 0.19, 0], stretch: [0.93, 1.02, 1.04] });
  b.blob(0.17, 3, colors.visor, { at: [0, 0.175, -0.062], stretch: [0.92, 0.72, 0.95] });
  b.box(0.05, 0.05, 0.36, colors.cape, { at: [0, 0.375, 0.02] });
  for (const side of [-1, 1]) b.tube(0.075, 0.085, 0.045, 10, colors.capeMark, { at: [side * 0.172, 0.19, 0.01], turn: [0, 0, side * -Math.PI / 2] });
  b.tube(0.008, 0.01, 0.17, 4, colors.leather, { at: [0.12, 0.38, 0.05] });
}

export function createTravellerModel(colors) {
  const material = giveAir(new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }), { key: 'hero', normalCode: outline });
  const part = (parent, x, y, z, shape, look = material) => {
    const joint = new THREE.Group();
    joint.position.set(x, y, z);
    if (shape) {
      const builder = createMeshBuilder(3);
      shape(builder);
      const mesh = new THREE.Mesh(builder.build(), look);
      mesh.castShadow = mesh.receiveShadow = look === material;
      joint.add(mesh);
    }
    parent.add(joint);
    return joint;
  };

  const root = new THREE.Group();
  const hips = part(root, 0, 0.92, 0, (b) => {
    b.tube(0.17, 0.2, 0.2, 8, colors.trousers, { stretch: [1.1, 1, 0.8] });
    for (const side of [-1, 1]) b.box(0.08, 0.15, 0.15, colors.leather, { at: [side * 0.225, 0, 0.02], turn: [0, 0, side * 0.12] });
  });
  const chest = part(hips, 0, 0.08, 0, (b) => {
    b.tube(0.2, 0.23, 0.34, 8, colors.coat, { at: [0, 0.17, 0], stretch: [1.12, 1, 0.78] });
    b.tube(0.13, 0.225, 0.14, 8, colors.coat, { at: [0, 0.41, 0], stretch: [1.2, 1, 0.8] });
    b.tube(0.246, 0.246, 0.07, 8, colors.leather, { at: [0, 0.03, 0], stretch: [1.12, 1, 0.8] });
    b.box(0.05, 0.46, 0.03, colors.leather, { at: [0, 0.23, -0.185], turn: [0, 0, 0.62] });
    wearBelt(b, colors);
  });
  const signal = giveAir(new THREE.MeshBasicMaterial({ color: colors.signal }), { key: 'plainGlow' });
  part(chest, 0, 0, 0, (b) => {
    b.box(0.085, 0.085, 0.02, colors.signal, { at: [0, 0.3, 0.262], turn: [-0.42, 0, Math.PI / 4] });
    b.box(0.04, 0.05, 0.02, colors.signal, { at: [-0.1, 0.35, -0.2] });
  }, signal);
  const tail = part(hips, 0, 0.06, 0, (b) => {
    b.add(sheet(0.24, 0.33, 0.36, 1.3), colors.coat, { at: [0, -0.18, 0], stretch: [1.1, 1, 0.85], foot: colors.leather });
  });
  const head = part(chest, 0, 0.5, 0, (b) => wearHelmet(b, colors));
  part(head, 0, 0.19, 0, (b) => {
    for (const side of [-1, 1]) b.ring(0.062, 0.016, 12, colors.signal, { at: [side * 0.186, 0, 0.01], turn: [0, Math.PI / 2, 0] });
    b.blob(0.022, 0, colors.signal, { at: [0.12, 0.27, 0.05] });
  }, signal);
  part(chest, 0, 0.41, 0, (b) => wearCape(b, colors));

  const limb = (parent, side, spec) => {
    const upper = part(parent, side * spec.out, spec.up, 0, (b) => b.tube(spec.r, spec.r * 0.82, spec.length, 7, spec.color, { at: [0, -spec.length / 2, 0] }));
    const lower = part(upper, 0, -spec.length, 0, (b) => {
      b.tube(spec.r * 0.84, spec.r * 0.74, spec.length, 7, spec.lowerColor, { at: [0, -spec.length / 2, 0] });
      spec.end(b);
    });
    return { upper, lower };
  };
  const arm = { out: 0.245, up: 0.4, length: 0.27, r: 0.068, color: colors.coat, lowerColor: colors.coat, end: (b) => { b.blob(0.062, 1, colors.leather, { at: [0, -0.3, 0] }); b.tube(0.066, 0.07, 0.1, 7, colors.leather, { at: [0, -0.22, 0] }); } };
  const leg = {
    out: 0.105, up: -0.03, length: 0.42, r: 0.112, color: colors.trousers, lowerColor: colors.boots,
    end: (b) => b.box(0.155, 0.1, 0.3, colors.boots, { at: [0, -0.41, -0.055] }),
  };
  const arms = [limb(chest, -1, arm), limb(chest, 1, arm)];
  const legs = [limb(hips, -1, leg), limb(hips, 1, leg)];

  // Scarf tail: a chain whose links lag behind each other.
  const scarf = [];
  let parent = part(chest, 0.06, 0.46, 0.1);
  for (let i = 0; i < SCARF_LINKS; i++) {
    parent = part(parent, 0, 0, i ? 0.15 : 0, (b) => b.box(0.13 - i * 0.008, 0.02, 0.155, i % 2 ? colors.capeMark : colors.cape, { at: [0, 0, 0.075] }));
    scarf.push(parent);
  }

  const wing = part(root, 0, 2.12, 0.1, (b) => {
    for (const side of [-1, 1]) {
      const rib = (out, back, up) => [side * out, up, back];
      const nose = rib(0, -0.62, 0.16), mid = rib(1.25, -0.24, 0.34), tip = rib(2.5, 0.5, 0.04), keel = rib(0, 0.74, 0.02), notch = rib(1.2, 0.56, 0.06);
      b.faces([nose, mid, notch, nose, notch, keel], colors.glider, {});
      b.faces([mid, tip, notch], colors.gliderTrim, {});
      // A dark hem all round and a red stripe, so the cloth reads against sky, stone and water alike.
      const between = (a, z, t) => a.map((v, k) => v + (z[k] - v) * t), lift = ([x, y, z]) => [x, y + 0.012, z];
      const band = (a, z, inA, inZ, color) => b.faces([a, z, inZ, a, inZ, inA].map(lift), color, {});
      band(nose, mid, between(nose, keel, 0.09), between(mid, notch, 0.15), colors.gliderEdge);
      band(mid, tip, between(mid, notch, 0.15), between(tip, notch, 0.09), colors.gliderEdge);
      band(keel, notch, between(keel, nose, 0.09), between(notch, mid, 0.15), colors.gliderEdge);
      band(notch, tip, between(notch, mid, 0.15), between(tip, mid, 0.09), colors.gliderEdge);
      band(between(nose, mid, 0.42), between(keel, notch, 0.42), between(nose, mid, 0.6), between(keel, notch, 0.6), colors.gliderTrim);
      b.tube(0.022, 0.022, 1.32, 4, colors.leather, { at: [side * 0.62, 0.23, -0.43], turn: [0, -side * 0.3, Math.PI / 2 + side * 0.11] });
      b.tube(0.018, 0.018, 0.62, 4, colors.leather, { at: [side * 0.27, -0.12, -0.05], turn: [0, 0, side * 0.12] });
    }
    b.tube(0.022, 0.022, 0.62, 5, colors.leather, { at: [0, -0.42, -0.05], turn: [0, 0, Math.PI / 2] });
  });
  wing.visible = false;

  return { root, hips, chest, tail, head, arms, legs, scarf, wing };
}
