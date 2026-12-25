// Builds the whole world from the theme data, in slices that let the loading
// screen breathe. Same theme, same world, every time.
import * as THREE from 'three';
import { createNoise } from '../core/noise.js';
import { createRegionField } from '../terrain/regionField.js';
import { generateTerrain } from '../terrain/terrainGenerator.js';
import { createHeightField } from '../terrain/heightField.js';
import { createCanopyField } from '../terrain/canopyField.js';
import { createSurfaceMap } from '../terrain/surfaceMap.js';
import { createTerrainMaterial } from '../terrain/terrainMaterial.js';
import { createTerrainChunks } from '../terrain/terrainChunks.js';
import { createWaterSurface } from '../water/waterSurface.js';
import { createSolidObstacles } from '../physics/solidObstacles.js';
import { createLandmarkField } from '../landmarks/landmarkField.js';
import { createBridges } from '../landmarks/bridges.js';
import { createRoadLamps } from '../landmarks/roadLamps.js';
import { createPlantScatter } from '../flora/plantScatter.js';
import { createPlantLayer } from '../flora/plantLayer.js';
import { createGrassField } from '../flora/grassField.js';
import { createDayCycle } from '../sky/dayCycle.js';
import { createSkyDome } from '../sky/skyDome.js';
import { createSunLight } from '../sky/sunLight.js';
import { airUniforms, setGroveAir } from '../sky/atmosphere.js';
import { loadArtTextures } from './artTextures.js';

const SLICE_MS = 24;
const breathe = () => new Promise((resolve) => setTimeout(resolve, 0));

/** Runs `work(i)` for every i below `count`, pausing often enough to repaint. */
async function inSlices(count, work, report) {
  let last = performance.now();
  for (let i = 0; i < count; i++) {
    work(i);
    if (performance.now() - last < SLICE_MS) continue;
    report((i + 1) / count);
    await breathe();
    last = performance.now();
  }
}

export async function loadWorld({ theme, scene, quality, report }) {
  const { worldShape: shape, regions, highland, landmarks, scenery, wonders, routes } = theme;
  const { size, seed } = shape, built = [...landmarks, ...scenery, ...wonders];
  const artReady = loadArtTextures();
  const noise = createNoise(seed), regionField = createRegionField(regions, size, noise);
  report(0.03);
  await breathe();
  setGroveAir(regions);
  const macro = generateTerrain({ shape, regions, landmarks: built, routes, regionField, noise });
  report(0.3);
  await breathe();

  const heightField = createHeightField({ size, noise, macro });
  const canopy = createCanopyField(regions, regionField, noise);
  const surfaceMap = createSurfaceMap({ regions, highland, regionField, canopy, noise, heightField });
  const rows = heightField.surfaceStride;
  await inSlices(rows, heightField.prepareRow, (done) => report(0.3 + done * 0.15));
  await inSlices(rows, surfaceMap.paintRow, (done) => report(0.45 + done * 0.4));
  const textures = surfaceMap.createTextures(), art = await artReady;
  report(0.87);
  await breathe();

  const solids = createSolidObstacles(heightField);
  const monuments = createLandmarkField({ landmarks, scenery, wonders, heightField, solids, rockArt: art.rock });
  const bridges = createBridges(heightField.bridges, theme.roadColors, solids, art.rock);
  const clearings = [...built.map(({ x, z, pad }) => ({ x, z, radius: pad })), { x: shape.spawn.x, z: shape.spawn.z, radius: 9 }];
  const lamps = createRoadLamps({ heightField, solids, avoid: clearings, rockArt: art.rock });
  const scatter = createPlantScatter({ seed, regions, regionField, canopy, noise, heightField, clearings, plantings: theme.plantings });
  solids.addSource(scatter.solidsNear);
  report(0.92);
  await breathe();

  const terrain = createTerrainChunks(heightField, createTerrainMaterial(textures, art, size, theme.roadColors));
  const water = createWaterSurface(heightField, textures, theme.waterColors);
  const plants = createPlantLayer(scatter, art.foliage, quality.richness);
  const grass = createGrassField({ seed, regions, regionField, heightField, surfaceMap, clearings });
  const dayCycle = createDayCycle(theme.dayKeys, shape.startHour);
  const sunLight = createSunLight(scene, dayCycle, quality.shadowSize);
  scene.add(createSkyDome(dayCycle.sunDirection), terrain.group, water.group, monuments.group, bridges, lamps.group, plants.group, grass.mesh);

  const lookAngle = new THREE.Vector3();
  /** Streams detail in around the camera; true once nothing is left to build. */
  function follow(camera, focus, hurry = false) {
    const limit = hurry ? 1e9 : undefined;
    camera.getWorldDirection(lookAngle);
    const yaw = Math.atan2(-lookAngle.x, -lookAngle.z);
    const halfView = Math.atan(Math.tan((camera.fov * Math.PI) / 360) * Math.max(1, camera.aspect));
    const settled = terrain.update(camera.position, limit);
    water.update(camera.position);
    const grown = plants.update(camera.position, yaw, halfView, limit);
    grass.update(focus);
    sunLight.update(focus);
    return settled && grown;
  }
  function passTime(dt) {
    airUniforms.uTime.value += dt;
    dayCycle.update(dt);
    monuments.update(dayCycle.night, airUniforms.uTime.value, dt);
    lamps.update(dayCycle.night);
  }

  report(1);
  return { size, heightField, surfaceMap, regionField, solids, dayCycle, landmarkField: monuments, follow, passTime };
}
