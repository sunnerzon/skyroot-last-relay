// Decides where every plant and rock stands, one 64 m cell at a time.
// The same cell always gives the same plants, so drawing and collision agree.
import * as THREE from 'three';
import { TAU, lerp } from '../core/math.js';
import { cellSeed, createRandom } from '../core/random.js';
import { plantKinds } from './plantModels.js';

export const CELL = 64;
const HECTARES = (CELL * CELL) / 10000;
const DOWNWIND_YAW = -0.35; // bent trees lean this way, give or take
const kindNames = Object.keys(plantKinds);

export function createPlantScatter({ seed, regions, regionField, canopy, noise, heightField, clearings, plantings }) {
  const weights = new Float32Array(regions.length);
  const cells = new Map();
  const half = heightField.size / 2;
  const peak = {};
  for (const kind of kindNames) peak[kind] = Math.max(...regions.map((region) => region.flora[kind] || 0));
  const foliage = regions.map((region) => region.foliage.map((hex) => new THREE.Color(hex)));
  const rocks = regions.map((region) => new THREE.Color(region.ground.rock));

  const planted = new Map();
  for (const [kind, x, z, size] of plantings) {
    const key = `${kind},${Math.floor(x / CELL)},${Math.floor(z / CELL)}`;
    if (!planted.has(key)) planted.set(key, []);
    planted.get(key).push({ x, z, size });
  }

  const isCleared = (x, z) => clearings.some((c) => Math.hypot(x - c.x, z - c.z) < c.radius);

  function steepnessAt(x, z) {
    const dx = heightField.surfaceHeight(x + 3, z) - heightField.surfaceHeight(x - 3, z);
    const dz = heightField.surfaceHeight(x, z + 3) - heightField.surfaceHeight(x, z - 3);
    return Math.hypot(dx, dz) / 6;
  }

  /** Picks the tint from the region that owns most of this spot. */
  function chooseTint(tint, x, z, random) {
    let pick = random(), owner = 0;
    while (owner < weights.length - 1 && (pick -= weights[owner]) > 0) owner++;
    return tint === 'rock' ? rocks[owner] : foliage[owner][Math.floor(random() * foliage[owner].length)];
  }

  function plant(kind, x, z, random) {
    const rules = plantKinds[kind];
    regionField.weightsAt(x, z, weights);
    let density = 0;
    for (let i = 0; i < weights.length; i++) density += weights[i] * (regions[i].flora[kind] || 0);
    if (rules.tree) density *= canopy.clumpAt(x, z);
    if (rules.patch) density *= noise.noise(x / rules.patch + rules.patch, z / rules.patch) > 0.08 ? 2.2 : 0.07;
    if (random() * peak[kind] * 2 > density) return null;
    const ground = heightField.surfaceHeight(x, z), above = ground - heightField.waterLevel(x, z);
    if (above < rules.shore || above > (rules.highest ?? Infinity)) return null;
    const verge = heightField.roadDistanceAt(x, z);
    if (verge < (rules.trunk ? 2.5 : 1) || steepnessAt(x, z) > rules.maxSlope) return null;
    if (isCleared(x, z)) return null;

    const size = lerp(rules.size[0], rules.size[1], random() ** (rules.tint === 'rock' ? 2.4 : 1.2));
    return verge < rules.trunk * size + 0.8 ? null : stand(rules, x, z, size, random);
  }

  /** Gives a plant of this size its footing, its turn and its colour. */
  function stand(rules, x, z, size, random) {
    const y = heightField.groundHeight(x, z) - 0.12 * size;
    regionField.weightsAt(x, z, weights);
    const color = chooseTint(rules.tint, x, z, random);
    const yaw = rules.bent ? DOWNWIND_YAW + (random() - 0.5) * 0.9 : random() * TAU;
    return { x, y, z, size, yaw, lean: rules.tint === 'rock' ? (random() - 0.5) * 0.5 : (random() - 0.5) * 0.09, light: 0.86 + random() * 0.24, color };
  }

  function growCell(ix, iz) {
    const cell = { ix, iz, x: (ix + 0.5) * CELL, z: (iz + 0.5) * CELL, low: Infinity, high: -Infinity, plants: {}, solids: [] };
    kindNames.forEach((kind, salt) => {
      const random = createRandom(cellSeed(ix, iz, seed + salt));
      const list = [];
      const rules = plantKinds[kind];
      const add = (item) => {
        list.push(item);
        if (rules.trunk) cell.solids.push({ x: item.x, z: item.z, radius: rules.trunk * item.size, bottom: item.y - 2, top: item.y + rules.top * item.size });
      };
      const tries = Math.floor(peak[kind] * 2 * HECTARES + random());
      for (let i = 0; i < tries; i++) {
        const x = (ix + random()) * CELL, z = (iz + random()) * CELL;
        if (Math.abs(x) > half - 4 || Math.abs(z) > half - 4) continue;
        const item = plant(kind, x, z, random);
        if (item) add(item);
      }
      for (const { x, z, size } of planted.get(`${kind},${ix},${iz}`) || []) add(stand(rules, x, z, size, random));
      cell.plants[kind] = list;
    });
    return cell;
  }

  function cellAt(ix, iz) {
    const key = ix * 4096 + iz;
    let cell = cells.get(key);
    if (!cell) cells.set(key, cell = growCell(ix, iz));
    return cell;
  }

  const hasCell = (ix, iz) => cells.has(ix * 4096 + iz);

  /** Trunks and rocks that could touch a circle. */
  function solidsNear(x, z, reach, visit) {
    for (let iz = Math.floor((z - reach - 5) / CELL); iz <= Math.floor((z + reach + 5) / CELL); iz++) {
      for (let ix = Math.floor((x - reach - 5) / CELL); ix <= Math.floor((x + reach + 5) / CELL); ix++) {
        for (const solid of cellAt(ix, iz).solids) {
          if (Math.hypot(solid.x - x, solid.z - z) < solid.radius + reach) visit(solid);
        }
      }
    }
  }

  return { cellAt, hasCell, solidsNear };
}
