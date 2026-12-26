// The ring of winds as the traveller sees it. By every mouth stands a mast
// whose sock hangs limp until the road opens, then streams the way it blows;
// with it appear the rings to fly through and arrows drifting along the line.
import * as THREE from 'three';
import { createMeshBuilder } from '../core/meshBuilder.js';
import { clamp, smoothstep } from '../core/math.js';
import { giveAir } from '../sky/atmosphere.js';

const MAST = 13, SIGHT = 950, ARROW_GAP = 62, ARROW_PACE = 0.4; // share of the wind's speed the arrows show
const UP = new THREE.Vector3(0, 1, 0), AHEAD = new THREE.Vector3(0, 0, 1);

/** A chevron that points along +z, upright enough to be read from behind and from below. */
function arrowShape() {
  const flat = new THREE.ShapeGeometry(new THREE.Shape([[0, 2], [2.3, -0.5], [2.3, -1.7], [0, 0.7], [-2.3, -1.7], [-2.3, -0.5]].map(([x, y]) => new THREE.Vector2(x, y))));
  return flat.rotateX(Math.PI / 2 - 0.35);
}

/** A tapering sock along +z in bands of its road's colour. */
function sockShape(color) {
  const build = createMeshBuilder(5);
  for (let i = 0; i < 5; i++) build.tube(0.98 - i * 0.15, 1.13 - i * 0.15, 1.7, 8, i % 2 ? '#f5e6c8' : color, { at: [0, 0, 1.2 + i * 1.6], turn: [Math.PI / 2, 0, 0] });
  return build.build();
}

export function createRoadView({ roads, ring, heightField, glow }) {
  const group = new THREE.Group(), kinds = [...new Set(roads.map(({ kind }) => kind))];
  const pose = new THREE.Object3D(), way = new THREE.Vector3(), turn = new THREE.Quaternion(), hang = new THREE.Vector3(), none = new THREE.Matrix4().makeScale(0, 0, 0);
  const wood = giveAir(new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }), { key: 'windMast' });
  const many = (geometry, material, count) => {
    const mesh = new THREE.InstancedMesh(geometry, material, count);
    mesh.frustumCulled = false;
    group.add(mesh);
    return mesh;
  };
  const pole = createMeshBuilder(6).tube(0.12, 0.24, MAST, 6, '#8f6448', { at: [0, MAST / 2 - 0.5, 0] }).tube(0.7, 1, 1, 6, '#b9a78c', { at: [0, 0.2, 0] }).ring(1.15, 0.09, 12, '#6d4a36', { at: [0, MAST - 0.6, 0] }).build();

  // Either end can be the mouth, depending on the Great Vane, so both have a mast.
  const masts = roads.flatMap((road) => [0, 1].map((end) => {
    const { x, z } = road.points[end ? road.points.length - 1 : 0];
    return { road, x, z, y: Math.max(heightField.groundHeight(x, z), heightField.waterLevel(x, z)) };
  }));
  const poles = many(pole, wood, masts.length);
  masts.forEach(({ x, y, z }, i) => poles.setMatrixAt(i, pose.matrix.makeTranslation(x, y, z)));
  poles.castShadow = true;

  const named = (mesh, name) => Object.assign(mesh, { name });
  const looks = kinds.map((kind) => {
    const mine = roads.filter((road) => road.kind === kind), { color } = mine[0];
    const light = (opacity) => new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false, side: THREE.DoubleSide });
    const arrows = mine.map(({ length }) => Math.floor(length / ARROW_GAP));
    return {
      mine, arrows,
      socks: named(many(sockShape(color), wood, masts.filter(({ road }) => road.kind === kind).length), 'windSocks'),
      hoops: named(many(new THREE.TorusGeometry(ring, 0.34, 6, 36), light(0.8), mine.reduce((sum, { gates }) => sum + gates.length, 0)), 'windRings'),
      chevrons: named(many(arrowShape(), light(0.85), arrows.reduce((sum, count) => sum + count, 0)), 'windArrows'),
    };
  });

  /** The point and heading `share` of the way along a road. */
  function along({ points }, share) {
    const at = clamp(share, 0, 1) * (points.length - 1.001), i = Math.floor(at);
    pose.position.lerpVectors(points[i], points[i + 1], at - i);
    pose.quaternion.setFromUnitVectors(AHEAD, way.subVectors(points[i + 1], points[i]).normalize());
  }
  function put(mesh, index, size) {
    pose.scale.setScalar(size);
    pose.updateMatrix();
    mesh.setMatrixAt(index, size > 0.001 ? pose.matrix : none);
  }

  function showSocks({ socks }, kind, time) {
    let index = 0;
    for (const { road, x, y, z } of masts) {
      if (road.kind !== kind) continue;
      const power = glow[road.opensWith], first = road.points[0].distanceTo(pose.position.set(x, road.points[0].y, z)) < 1, last = road.points.length - 1;
      way.subVectors(road.points[first ? 2 : last], road.points[first ? 0 : last - 2]).setY(0).normalize();
      hang.copy(way).multiplyScalar(0.12 + power).addScaledVector(UP, -(1 - power) * 1.2 - 0.12 + Math.sin(time * 3 + x) * 0.05 * power).normalize();
      pose.position.set(x, y + MAST - 0.6, z);
      pose.quaternion.setFromUnitVectors(AHEAD, hang).premultiply(turn.setFromAxisAngle(UP, Math.sin(time * 2.1 + z) * 0.07 * power));
      put(socks, index++, 1);
    }
  }

  /** `flight` is the one under way: rings behind it fade, the next one is wider. Past `laid`, a share of each road, the wind has not come yet. */
  function update(time, eye, flight, laid = 1) {
    looks.forEach((look, k) => {
      const lit = look.mine.some((road) => glow[road.opensWith] > 0);
      showSocks(look, kinds[k], time);
      look.hoops.visible = look.chevrons.visible = lit;
      if (lit) {
        let hoop = 0, chevron = 0;
        look.mine.forEach((road, r) => {
          const power = glow[road.opensWith], flying = flight.road === road;
          road.gates.forEach((gate, i) => {
            pose.position.set(gate.x, gate.y, gate.z);
            pose.quaternion.setFromUnitVectors(AHEAD, gate.way);
            const size = flying && i < flight.progress ? 0 : flying && i === flight.progress ? 1.06 + Math.sin(time * 5) * 0.05 : 0.86;
            put(look.hoops, hoop++, (gate.index <= laid * (road.points.length - 1) ? 1 : 0) * power * size * smoothstep(SIGHT, SIGHT * 0.8, eye.distanceTo(pose.position)));
          });
          for (let i = 0; i < look.arrows[r]; i++) {
            const share = ((i + (time * road.speed * ARROW_PACE) / ARROW_GAP) % look.arrows[r]) / look.arrows[r];
            along(road, share);
            pose.position.y -= 2.5;
            const away = eye.distanceTo(pose.position); // arrows far off are drawn larger, to be read from the ground
            put(look.chevrons, chevron++, (share <= laid ? 1 : 0) * (1 + away / 260) * power * smoothstep(0, 0.03, share) * smoothstep(1, 0.97, share) * smoothstep(SIGHT, SIGHT * 0.7, away) * smoothstep(14, 48, away));
          }
        });
        look.hoops.instanceMatrix.needsUpdate = look.chevrons.instanceMatrix.needsUpdate = true;
      }
      look.socks.instanceMatrix.needsUpdate = true;
    });
  }
  return { group, update };
}
