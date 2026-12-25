// Stone bridges where a road crosses water: arches from bank to bank, a paved
// deck that follows the road's own curve, parapets and lamps.
import * as THREE from 'three';
import { clamp, lerp, yawTowards } from '../core/math.js';
import { createMeshBuilder } from '../core/meshBuilder.js';
import { createGlowMaterial, createStoneMaterial } from './stoneMaterials.js';

const SPAN = 26, PIER = 3.2, SLICE = 1.1, FOOTING = -9;
const DECK = 0.8, PARAPET = 1.05, WALL = 0.5;

/** Lets the builders ask for any point along the road by walked distance. */
function measure(path) {
  const marks = [0];
  for (let i = 1; i < path.length; i++) marks.push(marks[i - 1] + Math.hypot(path[i].x - path[i - 1].x, path[i].z - path[i - 1].z));
  function at(distance) {
    let i = 1;
    while (i < path.length - 1 && marks[i] < distance) i++;
    const a = path[i - 1], b = path[i], t = clamp((distance - marks[i - 1]) / (marks[i] - marks[i - 1]), 0, 1);
    return { x: lerp(a.x, b.x, t), z: lerp(a.z, b.z, t), y: lerp(a.height, b.height, t), yaw: yawTowards(b.x - a.x, b.z - a.z) };
  }
  return { length: marks.at(-1), at };
}

/** Fills the wall between the arches' undersides and the deck. */
function raiseArches(stone, road, half, colors) {
  const count = Math.max(1, Math.round(road.length / SPAN)), span = road.length / count, reach = span / 2 - PIER / 2;
  const crown = road.at(road.length / 2).y - DECK - 1.1;
  const soffit = (distance) => {
    const across = (distance % span) - span / 2;
    if (Math.abs(across) >= reach) return FOOTING;
    return -1.5 + (crown + 1.5) * Math.sqrt(1 - (across / reach) ** 2);
  };
  const slices = Math.round(road.length / SLICE), step = road.length / slices;
  for (let i = 0; i < slices; i++) {
    const { x, z, y, yaw } = road.at((i + 0.5) * step), low = soffit((i + 0.5) * step), high = y - 0.1;
    stone.box(half * 2 - 0.3, high - low, step * 1.06, colors.bridge, { at: [x, (high + low) / 2, z], turn: [0, yaw, 0] });
  }
  for (let arch = 0; arch < count; arch++) {
    for (let k = 0; k < 13; k++) {
      const bend = ((k + 0.5) / 13 - 0.5) * Math.PI, centre = (arch + 0.5) * span;
      const { x, z, yaw } = road.at(centre + Math.sin(bend) * (reach + 0.35));
      const y = -1.5 + (crown + 1.9) * Math.cos(bend);
      const slope = Math.atan2(-(crown + 1.9) * Math.sin(bend), reach * Math.cos(bend));
      stone.box(half * 2 + 0.25, 0.95, 2.6, k % 2 ? colors.edge : colors.bridgeRail, { at: [x, y, z], turn: [slope, yaw, 0, 'YXZ'] });
    }
  }
  for (let pier = 0; pier <= count; pier++) {
    const { x, z, y, yaw } = road.at(pier * span);
    stone.box(half * 2 + 1.7, y - FOOTING - 1.2, PIER * 0.85, colors.bridge, { at: [x, (y - 1.2 + FOOTING) / 2, z], turn: [0, yaw, 0] });
    stone.box(half * 2 + 2.1, 0.6, PIER, colors.bridgeRail, { at: [x, y - 1.2, z], turn: [0, yaw, 0] });
  }
  return { count, span };
}

function layDeck(stone, solids, path, half, colors) {
  for (let i = 1; i < path.length; i++) {
    const a = path[i - 1], b = path[i];
    const dx = b.x - a.x, dz = b.z - a.z, length = Math.hypot(dx, dz), climb = b.height - a.height;
    // Local +z runs from b back to a, because yaw points local -z along the road.
    const yaw = yawTowards(dx, dz), pitch = Math.atan2(climb, length);
    const x = (a.x + b.x) / 2, z = (a.z + b.z) / 2, y = (a.height + b.height) / 2, slab = Math.hypot(length, climb) + 0.25;
    const place = (side, up) => ({ at: [x + Math.cos(yaw) * side, y + up, z - Math.sin(yaw) * side], turn: [pitch, yaw, 0, 'YXZ'], leaf: 0.6 });
    const solid = { shape: 'box', halfZ: length / 2 + 0.1, yaw, bottom: y - 0.9, rise: -climb / length };
    stone.box(half * 2, DECK, slab, colors.surface, place(0, -DECK / 2));
    solids.add({ ...solid, x, z, halfX: half, top: y });
    for (const side of [-half, half]) {
      stone.box(WALL, PARAPET, slab, colors.bridge, place(side, PARAPET / 2 - 0.1));
      stone.box(WALL + 0.25, 0.2, slab, colors.bridgeRail, place(side, PARAPET));
      solids.add({ ...solid, x: x + Math.cos(yaw) * side, z: z - Math.sin(yaw) * side, halfX: WALL / 2, top: y + PARAPET });
    }
  }
}

export function createBridges(bridges, roadColors, solids, rockArt) {
  const stone = createMeshBuilder(5), glow = createMeshBuilder(6), group = new THREE.Group();
  for (const { width, path } of bridges) {
    const road = measure(path), half = width / 2 + 0.6;
    layDeck(stone, solids, path, half, roadColors);
    const { count, span } = raiseArches(stone, road, half, roadColors);
    for (let pier = 0; pier <= count; pier++) for (const side of [-half, half]) {
      const { x, z, y, yaw } = road.at(pier * span), at = (up) => [x + Math.cos(yaw) * side, y + up, z - Math.sin(yaw) * side], turn = [0, yaw, 0];
      stone.box(1.1, 2.2, 1.1, roadColors.bridge, { at: at(0.7), turn });
      stone.box(1.4, 0.25, 1.4, roadColors.bridgeRail, { at: at(1.85), turn });
      glow.box(0.6, 0.9, 0.6, '#49e4d6', { at: at(2.4), turn });
      stone.tube(0.1, 0.8, 0.5, 4, roadColors.bridgeRail, { at: at(3.05), turn: [0, yaw + Math.PI / 4, 0] });
    }
  }
  if (!bridges.length) return group;
  const walls = new THREE.Mesh(stone.build(), createStoneMaterial(rockArt));
  walls.castShadow = walls.receiveShadow = true;
  group.add(walls, new THREE.Mesh(glow.build(), createGlowMaterial({ value: 1 }, { value: 1.2 })));
  return group;
}
