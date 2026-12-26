// A moving carpet of grass tufts around the player, coloured by the ground.
import * as THREE from 'three';
import { smoothstep } from '../core/math.js';
import { cellSeed, createRandom } from '../core/random.js';
import { createMeshBuilder } from '../core/meshBuilder.js';
import { giveAir } from '../sky/atmosphere.js';

const PATCH = 8, REACH = 58, SPACING = 0.95;
const PER_SIDE = Math.round(PATCH / SPACING);

function createTuft() {
  const b = createMeshBuilder(31);
  for (let i = 0; i < 5; i++) {
    const a = b.random() * 6.28, r = b.random() * 0.34, x = Math.cos(a) * r, z = Math.sin(a) * r;
    const h = 0.34 + b.random() * 0.34, w = 0.055, tipX = x + Math.cos(a) * 0.17, tipZ = z + Math.sin(a) * 0.17;
    const sx = -Math.sin(a) * w, sz = Math.cos(a) * w;
    b.faces([[x - sx, 0, z - sz], [x + sx, 0, z + sz], [tipX, h, tipZ]], '#ffffff', { leaf: 1 });
  }
  const geometry = b.build();
  const normal = geometry.attributes.normal; // light it like the ground it stands on
  for (let i = 0; i < normal.count; i++) normal.setXYZ(i, 0, 1, 0);
  return geometry;
}

export function createGrassField({ seed, regions, regionField, heightField, surfaceMap, clearings }) {
  const focus = { value: new THREE.Vector3() };
  const material = giveAir(new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }), {
    key: 'grass',
    uniforms: { uGrassFocus: focus },
    vertexHead: 'uniform vec3 uGrassFocus; varying float vBlade;',
    vertexMove: /* glsl */ `
      vec3 rootAt = instanceMatrix[3].xyz;
      vec2 away = rootAt.xz - uGrassFocus.xz;
      float gap = length(away);
      vBlade = position.y;
      transformed.y *= 1.0 - smoothstep(${(REACH * 0.6).toFixed(1)}, ${REACH.toFixed(1)}, gap);
      float gust = sin(uTime * 1.7 + rootAt.x * 0.21 + rootAt.z * 0.13) + 0.6 * sin(uTime * 3.9 + rootAt.x * 0.9);
      transformed.xz += vec2(0.13, 0.07) * gust * position.y;
      float pushed = 1.0 - smoothstep(0.3, 1.5, length(rootAt - uGrassFocus));
      transformed.y *= 1.0 - pushed * 0.75;
      // Tufts between the lens and the traveller lie low, so they never cover them.
      vec2 sight = uGrassFocus.xz - cameraPosition.xz, off = rootAt.xz - cameraPosition.xz;
      float onSight = clamp(dot(off, sight) / max(dot(sight, sight), 0.01), 0.0, 1.0);
      transformed.y *= 1.0 - 0.78 * step(dot(sight, sight), 400.0) * (1.0 - smoothstep(0.9, 2.6, length(off - sight * onSight)));`,
    fragmentHead: 'varying float vBlade;',
    colorCode: 'diffuseColor.rgb *= 0.92 + vBlade * 1.15;',
    normalCode: 'normal = normalize((viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz);',
  });

  const span = Math.ceil(REACH / PATCH) * 2 + 1;
  const mesh = new THREE.InstancedMesh(createTuft(), material, span * span * PER_SIDE * PER_SIDE);
  mesh.setColorAt(0, new THREE.Color());
  mesh.count = 0;
  mesh.frustumCulled = false;
  mesh.receiveShadow = true;

  const patches = new Map(), weights = new Float32Array(regions.length), color = new THREE.Color();
  const flowerless = (x, z) => clearings.some((c) => Math.hypot(x - c.x, z - c.z) < c.radius * 0.8);

  function growPatch(ix, iz) {
    const random = createRandom(cellSeed(ix, iz, seed + 77));
    const matrices = [], colors = [];
    for (let j = 0; j < PER_SIDE; j++) {
      for (let i = 0; i < PER_SIDE; i++) {
        const x = (ix + (i + random()) / PER_SIDE) * PATCH, z = (iz + (j + random()) / PER_SIDE) * PATCH;
        const chance = random(), yaw = random() * 6.28, tall = random();
        regionField.weightsAt(x, z, weights);
        let density = 0;
        for (let k = 0; k < weights.length; k++) density += weights[k] * (regions[k].flora.grass || 0);
        const y = heightField.groundHeight(x, z);
        density *= smoothstep(1.2, 3, y - heightField.waterLevel(x, z)) * smoothstep(-0.2, 1.2, heightField.roadDistanceAt(x, z));
        if (chance > density || flowerless(x, z)) continue;
        const slopeX = (heightField.surfaceHeight(x + 1, z) - heightField.surfaceHeight(x - 1, z)) / 2;
        const slopeZ = (heightField.surfaceHeight(x, z + 1) - heightField.surfaceHeight(x, z - 1)) / 2;
        if (Math.hypot(slopeX, slopeZ) > 0.75) continue;
        const s = 0.75 + tall * 0.8, c = Math.cos(yaw) * s, n = Math.sin(yaw) * s;
        matrices.push(c, c * slopeX - n * slopeZ, -n, 0, 0, s, 0, 0, n, n * slopeX + c * slopeZ, c, 0, x, y - 0.03, z, 1);
        surfaceMap.groundColorAt(x, z, color);
        colors.push(color.r, color.g, color.b);
      }
    }
    return { matrices: new Float32Array(matrices), colors: new Float32Array(colors) };
  }

  let centre = '';
  function update(position) {
    focus.value.copy(position);
    const cx = Math.floor(position.x / PATCH), cz = Math.floor(position.z / PATCH);
    if (centre === `${cx},${cz}`) return;
    centre = `${cx},${cz}`;
    let count = 0;
    const reach = (span - 1) / 2;
    for (let dz = -reach; dz <= reach; dz++) {
      for (let dx = -reach; dx <= reach; dx++) {
        if (Math.hypot(dx, dz) > reach + 0.8) continue;
        const key = `${cx + dx},${cz + dz}`;
        let patch = patches.get(key);
        if (!patch) patches.set(key, patch = growPatch(cx + dx, cz + dz));
        mesh.instanceMatrix.array.set(patch.matrices, count * 16);
        mesh.instanceColor.array.set(patch.colors, count * 3);
        count += patch.colors.length / 3;
      }
    }
    mesh.count = count;
    mesh.instanceMatrix.needsUpdate = true;
    mesh.instanceColor.needsUpdate = true;
    if (patches.size > 900) {
      for (const key of patches.keys()) {
        if (patches.size <= 600) break;
        patches.delete(key);
      }
    }
  }

  return { mesh, update };
}
