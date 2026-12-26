// Lays the ring of winds over the land: a smooth line for every road in
// theme/windRoads.js, high enough to clear what stands below, with the rings a
// flight passes through. `turn` makes all of them blow the other way.
import * as THREE from 'three';

const SPACING = 13, EASE = 40;
const LOWEST = 24, CLIMB = 0.32; // metres kept above the ground beside a mouth, and how steeply a road may leave it

export function createWindRoads({ plan, updrafts, heightField, solids }) {
  const draftOf = (id) => updrafts.find((draft) => draft.id === id);

  /** Beside an updraft, on the side of the road's next bend. */
  function mouthAt(draft, [x, z]) {
    const away = Math.hypot(x - draft.x, z - draft.z);
    return new THREE.Vector3(draft.x + ((x - draft.x) / away) * plan.mouth, draft.top - plan.below, draft.z + ((z - draft.z) / away) * plan.mouth);
  }

  function lay({ via, from, to, kind }) {
    const { clearance } = plan.kinds[kind], first = mouthAt(draftOf(from), via[0]), last = mouthAt(draftOf(to), via.at(-1));
    const flat = new THREE.CatmullRomCurve3([first, ...via.map(([x, z]) => new THREE.Vector3(x, 0, z)), last].map(({ x, z }) => new THREE.Vector3(x, 0, z)), false, 'centripetal');
    const steps = Math.ceil(flat.getLength() / SPACING), points = flat.getSpacedPoints(steps);
    const least = points.map(({ x, z }, i) => {
      const ground = Math.max(solids.floorHeight(x, z, 1e4), heightField.waterLevel(x, z));
      return Math.max(ground + LOWEST, Math.min(ground + clearance, first.y + i * SPACING * CLIMB, last.y + (steps - i) * SPACING * CLIMB));
    });
    points.forEach((point, i) => { point.y = Math.max(least[i], first.y + ((last.y - first.y) * i) / steps); });
    points[0].y = first.y;
    points[steps].y = last.y;
    // The climbs are eased until the road never kinks, but it stays clear of the ground.
    for (let pass = 0; pass < EASE; pass++) {
      for (let i = 1; i < steps; i++) points[i].y = Math.max(Math.min(least[i], points[i].y), (points[i - 1].y + points[i + 1].y) / 2);
    }
    return points;
  }

  function placeRings(road) {
    const last = road.points.length - 1;
    road.gates = Array.from({ length: road.rings }, (_, i) => {
      const index = Math.round(((i + 1) / (road.rings + 0.6)) * last), at = road.points[index];
      return { index, x: at.x, y: at.y, z: at.z, way: new THREE.Vector3().subVectors(road.points[Math.min(last, index + 1)], road.points[index - 1]).normalize() };
    });
  }

  const roads = plan.roads.map((road) => {
    const points = lay(road);
    return { ...road, ...plan.kinds[road.kind], points, length: points.reduce((sum, point, i) => sum + (i ? point.distanceTo(points[i - 1]) : 0), 0) };
  });
  roads.forEach(placeRings);

  let turned = false;
  /** True: the winds run from Kitewick out to the relays. */
  function turn(wanted) {
    if (wanted === turned) return;
    turned = wanted;
    for (const road of roads) {
      road.points.reverse();
      [road.from, road.to] = [road.to, road.from];
      placeRings(road);
    }
  }
  return { roads, turn, isTurned: () => turned };
}
