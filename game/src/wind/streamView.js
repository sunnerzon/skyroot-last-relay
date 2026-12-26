// Makes the moving air visible: threads winding up each column and racing
// along each current. A stream opened by a relay fades in as its tower wakes.
import * as THREE from 'three';
import { TAU } from '../core/math.js';
import { createFlowStrands } from '../effects/flowStrands.js';

const SIGHT = 1300;
const COLUMN = { threads: 6, turns: 0.75, steps: 30, room: 0.82 }; // one even spiral, so a column reads as a column
const CURRENT = { threads: 11, spread: 0.62, twist: 1.2 };
// A road is chosen from the ground, hundreds of metres off, so it shows broader and starts at full strength;
// close by it thins out, so whoever rides it sees the rings and the land.
const RIVER = { width: 0.2, steady: 0.06, alpha: 0.8, softEnds: 1 }, ROAD = { width: 0.32, near: [2, 65], farWidth: 0.0034, steady: 0.3, alpha: 1, softEnds: 0.55 };
const DASHED = { dash: 34, steady: 0.12 }; // a quick wind: gaps where the others have a faint line, as on the maps

function columnLines({ x, z, base, top, radius }) {
  return Array.from({ length: COLUMN.threads }, (_, thread) => {
    const start = (thread / COLUMN.threads) * TAU, room = radius * COLUMN.room;
    return Array.from({ length: COLUMN.steps + 1 }, (_, i) => {
      const share = i / COLUMN.steps, angle = start + share * TAU * COLUMN.turns;
      return new THREE.Vector3(x + Math.cos(angle) * room, base - 1 + (top - base + 4) * share, z + Math.sin(angle) * room);
    });
  });
}

function currentLines({ points: laid, kind }, radius) {
  const threads = kind ? CURRENT.threads : 6;
  const points = kind ? new THREE.CatmullRomCurve3(laid).getPoints((laid.length - 1) * 2) : laid; // roads bend harder than rivers
  const way = new THREE.Vector3(), side = new THREE.Vector3();
  return Array.from({ length: threads }, (_, thread) => {
    const start = (thread / threads) * TAU, room = radius * CURRENT.spread * (0.3 + 0.7 * ((thread * 0.618) % 1));
    return points.map((point, i) => {
      way.subVectors(points[Math.min(i + 1, points.length - 1)], points[Math.max(i - 1, 0)]).normalize();
      side.set(-way.z, 0, way.x).normalize();
      const angle = start + (i / points.length) * TAU * CURRENT.twist;
      return point.clone().addScaledVector(side, Math.cos(angle) * room).add(new THREE.Vector3(0, Math.sin(angle) * room * 0.6, 0));
    });
  });
}

/** `glow[relayId]` says how far each relay has woken, 0 to 1. */
export function createStreamView({ wind, current, color, glow }) {
  const group = new THREE.Group();
  const views = [
    ...wind.updrafts.map((stream) => ({ stream, strands: createFlowStrands(columnLines(stream), { color, width: 0.16, dash: 44, speed: 20, steady: 0.1, alpha: 0.62, softEnds: 1, sight: SIGHT }) })),
    ...wind.currents.map((stream) => ({ stream, strands: createFlowStrands(currentLines(stream, stream.radius ?? current.radius), { ...(stream.kind ? ROAD : RIVER), color: stream.color ?? color, bright: stream.kind ? 0.1 : 0.35, dash: 70, speed: (stream.speed ?? current.speed) * 1.6, sight: SIGHT, ...(stream.kind === 'quick' ? DASHED : {}) }) })),
  ];
  for (const { stream, strands } of views) strands.mesh.name = `wind ${stream.id}`;
  group.add(...views.map(({ strands }) => strands.mesh));

  /** `turned` runs the ring of winds the other way; `laid`, 0 to 1, is how far it has run out along its roads since. */
  function update(turned, laid = 1) {
    for (const { stream, strands } of views) {
      if (stream.kind) strands.turn(turned);
      strands.show(1, wind.wokenBy(stream, glow) * (stream.kind ? laid : 1));
    }
  }
  return { group, update };
}
