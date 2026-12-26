// Takes a staged scene up on the wind with ordinary input: from the foot of an
// updraft, wing open, round it to a height, then out over given points.
import { headingX, headingZ, yawTowards } from '../core/math.js';

export function createScoutRunner({ traveller, quest }, { draft: name, height, over }) {
  const draft = quest.sites.updrafts.find(({ id }) => id === name), points = over.map(([x, z]) => ({ x, z }));
  const gap = ({ x, z }) => Math.hypot(traveller.position.x - x, traveller.position.z - z);
  let next = 0, beats = 0, high = false;

  function begin() { traveller.placeAt(draft.x, draft.z, yawTowards(points[0].x - draft.x, points[0].z - draft.z)); }
  function target() { return points[Math.min(next, points.length - 1)]; }
  /** Towards the next point, or back to the middle of the updraft while still climbing. */
  function yaw() {
    const { x, z } = high || traveller.mode !== 'glide' ? target() : draft;
    return yawTowards(x - traveller.position.x, z - traveller.position.z);
  }

  function intent() {
    if (traveller.mode !== 'glide') return { jumpPressed: beats++ % 12 === 0, jumpHeld: true };
    high ||= traveller.position.y > draft.base + height;
    if (!high) return { moveY: gap(draft) > 3 ? 1 : 0, jumpHeld: true };
    if (gap(target()) < 14 && next < points.length - 1) next += 1;
    return { moveY: 1, jumpHeld: true };
  }
  const ahead = (distance) => ({ x: traveller.position.x + headingX(traveller.yaw) * distance, z: traveller.position.z + headingZ(traveller.yaw) * distance });

  return { begin, intent, yaw, target: () => ahead(100), isAt: ({ near = 20 }) => next === points.length - 1 && gap(points.at(-1)) < near };
}
