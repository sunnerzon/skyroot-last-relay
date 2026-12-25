// The Grove chase as something to follow: a lantern at every stop, lit once
// the wisp has led you there, and a ribbon of light behind the wisp.
import * as THREE from 'three';
import { yawTowards } from '../core/math.js';
import { createMeshBuilder } from '../core/meshBuilder.js';
import { giveAir } from '../sky/atmosphere.js';
import { createHalo } from './questProps.js';

const TRAIL = 72, STEP = 0.42, WIDTH = 0.34, SIGHT = 700, ASIDE = 2.1;

function lanternPost() {
  return createMeshBuilder(3)
    .tube(0.1, 0.16, 2.9, 6, '#6b4a33', { at: [0, 1.25, 0] })
    .box(0.95, 0.12, 0.14, '#7d583b', { at: [0.32, 2.6, 0] })
    .tube(0.02, 0.34, 0.24, 6, '#4b3a2e', { at: [0.7, 2.42, 0] })
    .tube(0.2, 0.14, 0.08, 6, '#4b3a2e', { at: [0.7, 1.84, 0] })
    .build();
}

export function createGroveMarks(trial, color) {
  const group = new THREE.Group(), { stops } = trial.core, lit = new THREE.Color(color), dull = new THREE.Color('#5b5646');
  const posts = new THREE.InstancedMesh(lanternPost(), giveAir(new THREE.MeshLambertMaterial({ vertexColors: true }), { key: 'lantern' }), stops.length);
  const glasses = new THREE.InstancedMesh(new THREE.OctahedronGeometry(0.27, 1), new THREE.MeshBasicMaterial(), stops.length);
  posts.castShadow = true;
  const pose = new THREE.Object3D();
  const halos = stops.map((stop, i) => {
    const next = stops[i + 1] ?? stops[i - 1], yaw = yawTowards(next.x - stop.x, next.z - stop.z);
    pose.position.set(stop.x + Math.cos(yaw) * ASIDE, stop.y, stop.z - Math.sin(yaw) * ASIDE);
    pose.rotation.y = yaw + Math.PI;
    pose.updateMatrix();
    posts.setMatrixAt(i, pose.matrix);
    const glass = new THREE.Vector3(0.7, 2.12, 0).applyMatrix4(pose.matrix);
    glasses.setMatrixAt(i, new THREE.Matrix4().makeTranslation(glass.x, glass.y, glass.z));
    glasses.setColorAt(i, dull);
    const halo = createHalo(color, 3.4);
    halo.position.copy(glass);
    return halo;
  });

  const ribbon = new THREE.BufferGeometry(), spots = new Float32Array(TRAIL * 6), tints = new Float32Array(TRAIL * 6), index = [];
  for (let i = 0; i < TRAIL - 1; i++) index.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
  ribbon.setAttribute('position', new THREE.BufferAttribute(spots, 3));
  ribbon.setAttribute('color', new THREE.BufferAttribute(tints, 3));
  ribbon.setIndex(index);
  const trail = new THREE.Mesh(ribbon, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
  trail.frustumCulled = false;
  group.add(posts, glasses, ...halos, trail);

  let path = [];
  const way = new THREE.Vector3(), toEye = new THREE.Vector3();
  function drawTrail(eye) {
    const { position } = trial;
    if (!path.length || path[0].distanceTo(position) > 12) path = [position.clone()];
    else if (path[0].distanceTo(position) > STEP) path = [position.clone(), ...path.slice(0, TRAIL - 2)];
    const line = [position, ...path];
    for (let i = 0; i < TRAIL; i++) {
      const point = line[Math.min(i, line.length - 1)], after = line[Math.min(i + 1, line.length - 1)];
      way.subVectors(point, after).cross(toEye.subVectors(eye, point)).normalize();
      const left = Math.max(0, 1 - i / line.length), wide = WIDTH * (0.25 + 0.75 * left), glow = left * left * 0.95;
      for (const side of [0, 1]) {
        const at = (i * 2 + side) * 3, sign = side ? wide : -wide;
        spots.set([point.x + way.x * sign, point.y + way.y * sign, point.z + way.z * sign], at);
        tints.set([lit.r * glow, lit.g * glow, lit.b * glow], at);
      }
    }
    ribbon.attributes.position.needsUpdate = ribbon.attributes.color.needsUpdate = true;
  }

  function update(time, won, eye) {
    group.visible = eye.distanceTo(trial.core.home) < SIGHT;
    if (!group.visible) return;
    const reached = won ? stops.length : trial.reached;
    halos.forEach((halo, i) => {
      const on = i < reached, next = i === reached;
      glasses.setColorAt(i, on || (next && Math.sin(time * 5) > 0) ? lit : dull);
      halo.visible = on || next;
      halo.material.opacity = on ? 0.85 : 0.25 + Math.sin(time * 5) * 0.2;
    });
    glasses.instanceColor.needsUpdate = true;
    trail.visible = !won;
    if (!won) drawTrail(eye);
  }
  return { group, update };
}
