// Moving air. Answers one question for the glider: what does the wind do to
// you here? Columns lift, currents carry; closed ones are perfectly still.
import * as THREE from 'three';
import { clamp, smoothstep } from '../core/math.js';

const LIFT = 15, HOLD = 5; // metres below the top where lifting eases off

export function createWindField({ updrafts, currents, current, isOpen }) {
  const open = (stream) => !stream.opensWith || isOpen(stream.opensWith);
  const along = new THREE.Vector3(), nearest = new THREE.Vector3(), way = new THREE.Vector3();
  const still = { lift: 0, carry: 0, along, centre: nearest, stream: null };
  const flow = { ...still };

  /** The updraft someone at this spot is standing or flying in. */
  function updraftAt({ x, y, z }) {
    return updrafts.find((draft) => open(draft) && y > draft.base - 3 && y < draft.top + 6 && Math.hypot(x - draft.x, z - draft.z) < draft.radius) ?? null;
  }

  /** Closest point on a current's line; writes `nearest` and `along`. */
  function closestOn(points, position) {
    let best = Infinity;
    for (let i = 0; i + 1 < points.length; i++) {
      way.subVectors(points[i + 1], points[i]);
      const share = clamp(((position.x - points[i].x) * way.x + (position.y - points[i].y) * way.y + (position.z - points[i].z) * way.z) / way.lengthSq(), 0, 1);
      const dx = points[i].x + way.x * share - position.x, dy = points[i].y + way.y * share - position.y, dz = points[i].z + way.z * share - position.z;
      const distance = Math.hypot(dx, dy, dz);
      if (distance >= best) continue;
      best = distance;
      nearest.set(position.x + dx, position.y + dy, position.z + dz);
      along.copy(way).normalize();
      if ((i === 0 && share === 0) || (i + 2 === points.length && share === 1)) best = distance + 4; // the open ends let go
    }
    return best;
  }

  /** What the air does at a position. The result is reused between calls. */
  function flowAt(position) {
    Object.assign(flow, still);
    for (const stream of currents) {
      if (!open(stream)) continue;
      const distance = closestOn(stream.points, position);
      if (distance > current.radius) continue;
      Object.assign(flow, { carry: current.speed * smoothstep(current.radius, current.radius * 0.55, distance), stream });
      return flow;
    }
    const draft = updraftAt(position);
    if (draft) {
      const reach = Math.hypot(position.x - draft.x, position.z - draft.z) / draft.radius;
      Object.assign(flow, { lift: LIFT * smoothstep(1.02, 0.6, reach) * smoothstep(draft.top + 1, draft.top - HOLD, position.y), stream: draft });
    }
    return flow;
  }

  return { flowAt, updrafts, currents, isOpen: open };
}
