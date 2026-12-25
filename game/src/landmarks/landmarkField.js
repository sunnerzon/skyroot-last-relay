// Raises the landmarks from the theme data and registers what blocks the way.
import * as THREE from 'three';
import { createMeshBuilder } from '../core/meshBuilder.js';
import { giveAir } from '../sky/atmosphere.js';
import { landmarkModels } from './landmarkModels.js';

function toWorldSolid(solid, landmark, ground) {
  const { scale, yaw } = landmark, cos = Math.cos(yaw), sin = Math.sin(yaw);
  const x = landmark.x + (solid.x * cos + solid.z * sin) * scale;
  const z = landmark.z + (-solid.x * sin + solid.z * cos) * scale;
  const world = { ...solid, x, z, bottom: ground + solid.bottom * scale, top: ground + solid.top * scale };
  if (solid.shape === 'cylinder') return { ...world, radius: solid.radius * scale };
  return { ...world, halfX: solid.halfX * scale, halfZ: solid.halfZ * scale, yaw: solid.yaw + yaw };
}

// PLACEHOLDER anchors, in each model's own metres; the world branch owns this
// file and its version of setPower and anchor wins.
const lampHeights = { stoneRing: 44, beacon: 58.6, arch: 38, greatTree: 60, steppedTemple: 56 };
const socketReach = { stoneRing: 16, beacon: 24, arch: 0, greatTree: 24, steppedTemple: 64 };
const DARK = new THREE.Color('#2b3a42'), LIT = new THREE.Color('#49e4d6'), SEED = new THREE.Color('#ffc867');

export function createLandmarkField({ landmarks, heightField, solids }) {
  const group = new THREE.Group();
  const stoneMaterial = giveAir(new THREE.MeshLambertMaterial({ vertexColors: true }), { key: 'stone' });
  const lights = new Map();

  for (const landmark of landmarks) {
    const build = landmarkModels[landmark.model];
    if (!build) throw new Error(`Unknown landmark model: ${landmark.model}`);
    const stone = createMeshBuilder(landmark.id.length * 31), glow = createMeshBuilder(7), local = [];
    build({ stone, glow, colors: landmark.colors, solids: local });
    const ground = heightField.groundHeight(landmark.x, landmark.z);
    const place = new THREE.Group();
    place.position.set(landmark.x, ground, landmark.z);
    place.rotation.y = landmark.yaw;
    place.scale.setScalar(landmark.scale);
    const body = new THREE.Mesh(stone.build(), stoneMaterial);
    body.castShadow = body.receiveShadow = true;
    const lamp = giveAir(new THREE.MeshBasicMaterial({ color: landmark.colors.glow }), { key: 'glow' });
    place.add(body, new THREE.Mesh(glow.build(), lamp));
    lights.set(landmark.id, { landmark, ground, lamp });
    if (landmark.id === 'heartRing' || landmark.id.startsWith('relay')) setPower(landmark.id, 0);
    group.add(place);
    for (const solid of local) solids.add(toWorldSolid(solid, landmark, ground));
  }

  /** 0 leaves the landmark dark, 1 lights it fully. */
  function setPower(id, amount) {
    lights.get(id).lamp.color.lerpColors(DARK, id === 'heartRing' ? SEED : LIT, amount);
  }
  /** A named point of a landmark, in world metres. */
  function anchor(id, name) {
    const { landmark, ground } = lights.get(id), { x, z, model, scale } = landmark;
    if (name !== 'socket') return new THREE.Vector3(x, ground + (name === 'seed' ? 30 : lampHeights[model]) * scale, z);
    const south = z + socketReach[model] * scale;
    return new THREE.Vector3(x, solids.floorHeight(x, south, ground + 2, 2), south);
  }

  return { group, setPower, anchor };
}
