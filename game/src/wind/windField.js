// Moving air. Answers one question for the glider: what does the wind do to
// you here? Columns lift, currents carry; closed ones are perfectly still.
import * as THREE from 'three';
import { clamp, smoothstep } from '../core/math.js';

const LIFT = 15, HOLD = 5; // metres below the top where lifting eases off

export function createWindField({ updrafts, currents, current, isOpen }) {
  /** An updraft also rises for any open road that begins at it. */
  const feeds = (draft) => currents.some((one) => one.kind && one.from === draft.id && isOpen(one.opensWith));
  const open = (stream) => !stream.opensWith || isOpen(stream.opensWith) || (!stream.points && feeds(stream));
  /** How far a stream has woken, 0 to 1, when `glow[relay]` tells it of the relays. */
  function wokenBy(stream, glow) {
    if (!stream.opensWith) return 1;
    return Math.max(glow[stream.opensWith], ...(stream.points ? [] : currents.filter((one) => one.kind && one.from === stream.id).map((one) => glow[one.opensWith])));
  }
  const along = new THREE.Vector3(), nearest = new THREE.Vector3(), way = new THREE.Vector3();
  const still = { lift: 0, carry: 0, guide: 1, along, centre: nearest, stream: null };
  const flow = { ...still };

  /** The updraft someone at this spot is standing or flying in; where two overlap, the one they `ride`, or else the nearer. */
  function updraftAt({ x, y, z }, ride = null) {
    let best = null, least = Infinity;
    for (const draft of updrafts) {
      const away = Math.hypot(x - draft.x, z - draft.z);
      if (away >= draft.radius || y <= draft.base - 3 || y >= draft.top + 6 || !open(draft)) continue;
      if (draft === ride) return draft;
      if (away < least) [best, least] = [draft, away];
    }
    return best;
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

  /**
   * What the air does at a position. The result is reused between calls. Where
   * rivers of air cross, the one you `ride` keeps you; otherwise the nearest wins,
   * and an updraft holds you until you fly out of it.
   */
  function flowAt(position, ride = null) {
    Object.assign(flow, still);
    let chosen = null, share = 1;
    for (const stream of currents) {
      if (!open(stream)) continue;
      const near = closestOn(stream.points, position) / (stream.radius ?? current.radius);
      if (near >= 1 || (stream !== ride && near >= share)) continue;
      chosen = stream;
      share = near;
      if (stream === ride) break;
    }
    const draft = updraftAt(position, ride);
    if (chosen && (chosen === ride || !draft || draft.handsOn)) {
      closestOn(chosen.points, position);
      return Object.assign(flow, { carry: (chosen.speed ?? current.speed) * smoothstep(1, 0.55, share), guide: chosen.guide ?? 1, stream: chosen });
    }
    if (draft) {
      const reach = Math.hypot(position.x - draft.x, position.z - draft.z) / draft.radius;
      Object.assign(flow, { lift: LIFT * smoothstep(1.02, 0.6, reach) * smoothstep(draft.top + 1, draft.top - HOLD, position.y), stream: draft });
    }
    return flow;
  }

  return { flowAt, updrafts, currents, isOpen: open, wokenBy };
}
