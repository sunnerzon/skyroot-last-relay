// Turns "roughly there" into a spot that works on the terrain as it is:
// dry and gentle with nothing in the way, or open water.
import * as THREE from 'three';

const RINGS = 14, SPOKES = 12, SHORE_MARGIN = 0.6;

export function createSiteFinder({ heightField, solids }) {
  const { groundHeight, waterLevel, groundNormal } = heightField;
  const normal = new THREE.Vector3();

  const isDry = (x, z) => groundHeight(x, z) > waterLevel(x, z) + SHORE_MARGIN;

  function isClear(x, z, room) {
    const y = groundHeight(x, z);
    return !solids.isInside(x, y + 1.2, z, room) && !solids.isInside(x, y + 3, z, room);
  }

  function isStandable(x, z, { room, level }) {
    if (!isDry(x, z) || !isClear(x, z, room)) return false;
    groundNormal(x, z, normal);
    return normal.y > level;
  }

  /** Nearest good standing ground to a point, searching outwards. */
  function ground(x, z, { room = 1.6, level = 0.86, reach = 60 } = {}) {
    for (const wish of [{ room, level }, { room: room * 0.5, level: level - 0.12 }]) {
      for (const spot of spiral(x, z, reach)) if (isStandable(spot.x, spot.z, wish)) return settle(spot.x, spot.z);
    }
    return settle(x, z);
  }

  /** Open water around a point, with `open` metres of it on every side. */
  function water(x, z, { near, far, open }) {
    for (let distance = near; distance <= far; distance += 14) {
      for (let spoke = 0; spoke < SPOKES * 2; spoke++) {
        const angle = (spoke / (SPOKES * 2)) * Math.PI * 2;
        const spot = { x: x + Math.cos(angle) * distance, z: z + Math.sin(angle) * distance };
        if (isOpenWater(spot, open)) return { ...spot, y: waterLevel(spot.x, spot.z) };
      }
    }
    return null;
  }

  function isOpenWater(spot, open) {
    for (const edge of [0, open]) {
      for (let spoke = 0; spoke < 8; spoke++) {
        const angle = (spoke / 8) * Math.PI * 2;
        const x = spot.x + Math.cos(angle) * edge, z = spot.z + Math.sin(angle) * edge;
        if (waterLevel(x, z) - groundHeight(x, z) < 1.2) return false;
      }
    }
    return true;
  }

  function settle(x, z) {
    return { x, z, y: Math.max(groundHeight(x, z), waterLevel(x, z)) };
  }

  return { ground, water, settle };
}

function* spiral(x, z, reach) {
  yield { x, z };
  for (let ring = 1; ring <= RINGS; ring++) {
    const distance = (ring / RINGS) * reach;
    for (let spoke = 0; spoke < SPOKES; spoke++) {
      const angle = (spoke / SPOKES) * Math.PI * 2 + ring * 0.37;
      yield { x: x + Math.cos(angle) * distance, z: z + Math.sin(angle) * distance };
    }
  }
}
