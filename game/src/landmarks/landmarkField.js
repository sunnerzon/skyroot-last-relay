// Raises everything built: landmarks and scenery from the theme data. Keeps
// their moving parts turning, their inlay lit, and registers what blocks the way.
import * as THREE from 'three';
import { dampAngle } from '../core/math.js';
import { createMeshBuilder } from '../core/meshBuilder.js';
import { landmarkModels } from './landmarkModels.js';
import { createStillBatch } from './stillBatch.js';
import { createBeamMaterial, createCascadeMaterial, createGlowMaterial, createHaloMaterial, createStoneMaterial } from './stoneMaterials.js';

/** Landmarks that wait for the player start dark, as every wonder does; everything else is lit, or `follows` one of them. */
const ASLEEP = new Set(['heartRing', 'glasswaterRelay', 'copperwindRelay', 'whisperwoodRelay']);
const IDLE_SPIN = 0.12;

function toWorldSolid(solid, landmark, ground) {
  const { scale, yaw } = landmark, cos = Math.cos(yaw), sin = Math.sin(yaw);
  const x = landmark.x + (solid.x * cos + solid.z * sin) * scale;
  const z = landmark.z + (-solid.x * sin + solid.z * cos) * scale;
  const world = { ...solid, x, z, bottom: ground + solid.bottom * scale, top: ground + solid.top * scale };
  if (solid.shape === 'cylinder') return { ...world, radius: solid.radius * scale };
  return { ...world, halfX: solid.halfX * scale, halfZ: solid.halfZ * scale, yaw: solid.yaw + yaw };
}

/** Ribbon through profile points [half width, y, z]; uv.y is metres along it. */
function sheetGeometry(profile) {
  const positions = [], uvs = [], index = [];
  let along = 0;
  profile.forEach(([half, y, z], i) => {
    if (i) along += Math.hypot(y - profile[i - 1][1], z - profile[i - 1][2]);
    positions.push(-half, y, z, half, y, z);
    uvs.push(0, along, 1, along);
    if (i) index.push(i * 2 - 2, i * 2 - 1, i * 2, i * 2 - 1, i * 2 + 1, i * 2);
  });
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setIndex(index);
  return geometry;
}

export function createLandmarkField({ landmarks, scenery, wonders = [], heightField, solids, rockArt }) {
  const group = new THREE.Group(), brightness = { value: 1 };
  const cascade = createCascadeMaterial();
  const aims = new Map(); // where a landmark's vane points, by id
  const raised = new Map(), stoneByMoss = new Map(), batches = new Map();
  const waiting = new Set(wonders.map(({ id }) => id));

  function stoneFor(moss) {
    if (!stoneByMoss.has(moss)) stoneByMoss.set(moss, createStoneMaterial(rockArt, moss));
    return stoneByMoss.get(moss);
  }

  function createLight(level) {
    const power = { value: level };
    return { power, glowMaterial: createGlowMaterial(power, brightness) };
  }

  /** Still parts that share one light: a chain behind its leader, or everything small in one region. */
  function batchFor(name, light) {
    if (!batches.has(name)) batches.set(name, { still: createStillBatch(), light: light || createLight(1) });
    return batches.get(name);
  }

  function raise(landmark) {
    const build = landmarkModels[landmark.model];
    if (!build) throw new Error(`Unknown landmark model: ${landmark.model}`);
    const leader = raised.get(landmark.follows), batch = leader ? batchFor(landmark.follows, leader) : landmark.batch && batchFor(landmark.batch);
    const sleeps = ASLEEP.has(landmark.model) || waiting.has(landmark.id);
    const { power, glowMaterial } = batch?.light || createLight(sleeps ? 0 : 1);
    const stoneMaterial = stoneFor(landmark.colors.moss);
    const ground = landmark.floor ?? heightField.groundHeight(landmark.x, landmark.z);
    const place = new THREE.Group(), local = [], anchors = {}, moving = [], lights = [];
    place.position.set(landmark.x, ground, landmark.z);
    place.rotation.y = landmark.yaw;
    place.scale.setScalar(landmark.scale);

    /** Fills a holder with the stone and glowing halves of one rigid part. */
    function buildInto(holder, fill, seed) {
      const stone = createMeshBuilder(seed), glow = createMeshBuilder(seed + 1);
      fill(stone, glow);
      for (const [builder, material] of [[stone, stoneMaterial], [glow, glowMaterial]]) {
        const geometry = builder.build();
        if (!geometry.attributes.position.count) continue;
        const mesh = new THREE.Mesh(geometry, material);
        mesh.castShadow = mesh.receiveShadow = material === stoneMaterial;
        holder.add(mesh);
      }
    }

    const tools = {
      /** Height of the land below a point of the model, so walls and flags can follow a slope. */
      ground(x, z) {
        const spot = toWorldSolid({ x, z, bottom: 0, top: 0, halfX: 0, halfZ: 0, yaw: 0 }, landmark, ground);
        return (heightField.groundHeight(spot.x, spot.z) - ground) / landmark.scale;
      },
      addMoving({ at, turn = [0, 0, 0], spin = [0, 0, 0], bob = [0, 0, 0], powered = false, aimed = false, build: fill }) {
        const holder = new THREE.Group();
        holder.position.fromArray(at);
        holder.rotation.set(...turn);
        buildInto(holder, fill, 11 + moving.length * 2);
        place.add(holder);
        moving.push({ holder, turn, spin, bob, powered, aimed, height: at[1], angle: 0 });
      },
      addWater(profile) {
        const sheet = new THREE.Mesh(sheetGeometry(profile), cascade);
        sheet.renderOrder = 8; // over the lake that feeds it
        place.add(sheet);
      },
      addBeam({ at, radius, height }, color) {
        const shaft = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.7, radius, height, 16, 1, true), createBeamMaterial(color, power));
        shaft.position.set(at[0], at[1] + height / 2, at[2]);
        place.add(shaft);
        lights.push(shaft);
      },
      addHalo({ at, radius, ember = 0 }, color) {
        const ball = new THREE.Mesh(new THREE.SphereGeometry(radius, 24, 16), createHaloMaterial(color, power, ember));
        ball.position.fromArray(at);
        place.add(ball);
        if (!ember) lights.push(ball);
      },
    };
    buildInto(place, (stone, glow) => build({ stone, glow, colors: landmark.colors, solids: local, anchors, arms: landmark.arms, ...tools }), landmark.id.length * 31);
    for (const solid of local) solids.add(toWorldSolid(solid, landmark, ground));
    for (const light of lights) light.visible = power.value > 0;
    group.add(place);
    if (batch) batch.still.take(place);
    else place.updateMatrixWorld(true);
    raised.set(landmark.id, { place, power, glowMaterial, moving, lights, anchors: { socket: [0, 0, 4], lamp: [0, 10, 0], ...anchors } });
  }

  for (const landmark of [...landmarks, ...scenery, ...wonders]) raise(landmark);
  for (const { still } of batches.values()) still.finish(group);

  /** 0 leaves a landmark dark, 1 lights its inlay, lamp or Seed fully. */
  function setPower(id, amount) {
    if (!raised.has(id)) return;
    const { power, lights } = raised.get(id);
    power.value = THREE.MathUtils.clamp(amount, 0, 1);
    for (const light of lights) light.visible = power.value > 0;
  }

  /** Swings a landmark's `aimed` parts round until their +x side points along `yaw`; at once when nothing has pointed them before. */
  function pointVane(id, yaw) {
    const vane = aims.get(id) ?? aims.set(id, { now: yaw }).get(id);
    vane.wanted = yaw;
  }

  /** World position of a landmark's 'socket', 'lamp' or (Heart Ring) 'seed'. */
  function anchor(id, name) {
    const { place, anchors } = raised.get(id);
    return place.localToWorld(new THREE.Vector3().fromArray(anchors[name] || anchors.lamp));
  }

  function update(night, seconds, dt) {
    brightness.value = 1.05 + night * 0.75;
    for (const vane of aims.values()) vane.now = dampAngle(vane.now, vane.wanted, 1.6, dt);
    for (const [id, { moving, power }] of raised) {
      for (const part of moving) {
        if (part.aimed) {
          part.holder.rotation.y = aims.get(id)?.now ?? 0;
          continue;
        }
        part.angle += dt * (part.powered ? Math.max(IDLE_SPIN, power.value) : 1);
        const { holder, turn, spin, bob } = part;
        holder.rotation.set(turn[0] + spin[0] * part.angle, turn[1] + spin[1] * part.angle, turn[2] + spin[2] * part.angle);
        holder.position.y = part.height + bob[0] * Math.sin(seconds * bob[1] + bob[2]);
      }
    }
  }

  return { group, update, setPower, pointVane, anchor };
}
