// Draws the scattered plants with two instanced meshes per kind (near and far).
import * as THREE from 'three';
import { smoothstep, wrapAngle, yawTowards } from '../core/math.js';
import { giveAir } from '../sky/atmosphere.js';
import { plantKinds } from './plantModels.js';
import { CELL } from './plantScatter.js';

const KEEP_ALL_WITHIN = 150; // cells this close stay, for their shadows
const VIEW_MARGIN = 0.32; // radians kept outside the view, so turning is safe
const MOVE_STEP = 5, TURN_STEP = 0.16;
const FAR_LIMIT = Math.max(...Object.values(plantKinds).map((kind) => kind.far));

const swayHead = 'attribute float leaf;';
const swayMove = /* glsl */ `
  #ifdef USE_INSTANCING_COLOR
    vColor.rgb = mix(color.rgb, vColor.rgb, leaf);
  #endif
  #ifdef USE_INSTANCING
    vec2 rootAt = instanceMatrix[3].xz;
    float gust = sin(uTime * 1.3 + rootAt.x * 0.07 + rootAt.y * 0.05) + 0.5 * sin(uTime * 3.1 + rootAt.x * 0.31);
    transformed.xz += SWAY_AMOUNT * leaf * gust * position.y * vec2(0.8, 0.45);
  #endif`;

const SWAY = { goldGrass: '0.07', reed: '0.06', copperShrub: '0.03', windPine: '0.012' };
const GLOWING = new Set(['crystal', 'glowcap']); // their blue-green faces give off light

function createPlantMaterial(kind, atlas) {
  const amount = SWAY[kind] || '0.0', glows = GLOWING.has(kind);
  const material = new THREE.MeshLambertMaterial({ vertexColors: true, map: atlas, alphaTest: atlas ? 0.5 : 0 });
  return giveAir(material, {
    key: `plant${amount}${atlas ? 'card' : ''}${glows ? 'glow' : ''}`,
    vertexHead: swayHead,
    vertexMove: swayMove.replace('SWAY_AMOUNT', amount),
    colorCode: glows ? 'totalEmissiveRadiance += vColor.rgb * smoothstep(0.1, 0.3, vColor.b - vColor.r) * 0.5;' : '',
  });
}

export function createPlantLayer(scatter, atlas, richness = 1) {
  const group = new THREE.Group();
  const pools = {};
  for (const [kind, rules] of Object.entries(plantKinds)) {
    const makePool = (far) => {
      const geometry = rules.build(far), material = createPlantMaterial(kind, geometry.attributes.uv ? atlas : null);
      const pool = { geometry, material, mesh: null, capacity: 0, count: 0, casts: !far && !rules.flat, receives: !far };
      reserve(pool, 256);
      return pool;
    };
    pools[kind] = { near: makePool(false), far: rules.far > rules.near ? makePool(true) : null };
  }

  function reserve(pool, capacity) {
    const old = pool.mesh;
    const mesh = new THREE.InstancedMesh(pool.geometry, pool.material, capacity);
    mesh.setColorAt(0, new THREE.Color(1, 1, 1));
    if (old) {
      mesh.instanceMatrix.array.set(old.instanceMatrix.array);
      mesh.instanceColor.array.set(old.instanceColor.array);
      group.remove(old);
      old.dispose();
    }
    mesh.frustumCulled = false;
    mesh.castShadow = pool.casts;
    mesh.receiveShadow = pool.receives;
    pool.mesh = mesh;
    pool.capacity = capacity;
    group.add(mesh);
  }

  function pushInstance(pool, item, fade) {
    if (pool.count === pool.capacity) reserve(pool, pool.capacity * 2);
    const m = pool.mesh.instanceMatrix.array, c = pool.mesh.instanceColor.array, o = pool.count * 16, p = pool.count * 3;
    const s = item.size * fade, cos = Math.cos(item.yaw) * s, sin = Math.sin(item.yaw) * s, lean = item.lean * s;
    m[o] = cos; m[o + 1] = 0; m[o + 2] = -sin; m[o + 3] = 0;
    m[o + 4] = lean; m[o + 5] = s; m[o + 6] = lean * 0.6; m[o + 7] = 0;
    m[o + 8] = sin; m[o + 9] = 0; m[o + 10] = cos; m[o + 11] = 0;
    m[o + 12] = item.x; m[o + 13] = item.y; m[o + 14] = item.z; m[o + 15] = 1;
    c[p] = item.color.r * item.light; c[p + 1] = item.color.g * item.light; c[p + 2] = item.color.b * item.light;
    pool.count++;
  }

  function fillFromCell(cell, eye) {
    const middle = Math.hypot(cell.x - eye.x, cell.z - eye.z);
    for (const kind in plantKinds) {
      const near = plantKinds[kind].near * richness, far = plantKinds[kind].far * richness;
      if (middle - CELL * 0.71 > far) continue;
      const pool = pools[kind];
      for (const item of cell.plants[kind]) {
        const distance = Math.hypot(item.x - eye.x, item.z - eye.z);
        if (distance > far) continue;
        pushInstance(distance < near || !pool.far ? pool.near : pool.far, item, smoothstep(far, far * 0.86, distance));
      }
    }
  }

  const last = { x: Infinity, z: Infinity, yaw: 0, waiting: true };

  /** Refills the pools when the eye moved or turned; `cellLimit` spreads new cells out. */
  function update(eye, yaw, halfView, cellLimit = 10) {
    const moved = Math.hypot(eye.x - last.x, eye.z - last.z) > MOVE_STEP || Math.abs(wrapAngle(yaw - last.yaw)) > TURN_STEP;
    if (!moved && !last.waiting) return true;
    Object.assign(last, { x: eye.x, z: eye.z, yaw, waiting: false });
    for (const kind in pools) {
      pools[kind].near.count = 0;
      if (pools[kind].far) pools[kind].far.count = 0;
    }
    const range = FAR_LIMIT * richness, reach = Math.ceil(range / CELL);
    const cx = Math.floor(eye.x / CELL), cz = Math.floor(eye.z / CELL);
    let budget = cellLimit;
    for (let ring = 0; ring <= reach; ring++) {
      for (let dz = -ring; dz <= ring; dz++) {
        const step = Math.abs(dz) === ring ? 1 : Math.max(1, ring * 2);
        for (let dx = -ring; dx <= ring; dx += step) {
          const x = (cx + dx + 0.5) * CELL - eye.x, z = (cz + dz + 0.5) * CELL - eye.z, distance = Math.hypot(x, z);
          if (distance > range + CELL) continue;
          if (distance > KEEP_ALL_WITHIN) {
            const spread = Math.atan2(CELL * 0.71, distance);
            if (Math.abs(wrapAngle(yawTowards(x, z) - yaw)) > halfView + VIEW_MARGIN + spread) continue;
          }
          if (!scatter.hasCell(cx + dx, cz + dz)) {
            if (budget <= 0) { last.waiting = true; continue; }
            budget--;
          }
          fillFromCell(scatter.cellAt(cx + dx, cz + dz), eye);
        }
      }
    }
    for (const kind in pools) {
      for (const pool of [pools[kind].near, pools[kind].far]) {
        if (!pool) continue;
        pool.mesh.count = pool.count;
        pool.mesh.visible = pool.count > 0;
        pool.mesh.instanceMatrix.needsUpdate = true;
        pool.mesh.instanceColor.needsUpdate = true;
      }
    }
    return !last.waiting;
  }

  return { group, update };
}
