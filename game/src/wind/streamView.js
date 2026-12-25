// Makes the moving air visible: threads winding up each column and racing
// along each current. A stream opened by a relay fades in as its tower wakes.
import * as THREE from 'three';
import { TAU } from '../core/math.js';
import { createFlowStrands } from '../effects/flowStrands.js';

const SIGHT = 1300;
const COLUMN = { threads: 7, turns: 1.3, steps: 44 };
const CURRENT = { threads: 11, spread: 0.62, twist: 1.2 };

function columnLines({ x, z, base, top, radius }) {
  return Array.from({ length: COLUMN.threads }, (_, thread) => {
    const start = (thread / COLUMN.threads) * TAU, room = radius * (0.35 + 0.6 * ((thread * 0.618) % 1));
    return Array.from({ length: COLUMN.steps + 1 }, (_, i) => {
      const share = i / COLUMN.steps, angle = start + share * TAU * COLUMN.turns;
      return new THREE.Vector3(x + Math.cos(angle) * room, base - 1 + (top - base + 4) * share, z + Math.sin(angle) * room);
    });
  });
}

function currentLines({ points }, radius) {
  const way = new THREE.Vector3(), side = new THREE.Vector3();
  return Array.from({ length: CURRENT.threads }, (_, thread) => {
    const start = (thread / CURRENT.threads) * TAU, room = radius * CURRENT.spread * (0.3 + 0.7 * ((thread * 0.618) % 1));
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
    ...wind.updrafts.map((stream) => ({ stream, strands: createFlowStrands(columnLines(stream), { color, width: 0.16, dash: 44, speed: 20, steady: 0.1, alpha: 0.85, softEnds: true, sight: SIGHT }) })),
    ...wind.currents.map((stream) => ({ stream, strands: createFlowStrands(currentLines(stream, current.radius), { color, width: 0.2, dash: 70, speed: current.speed * 1.6, steady: 0.06, alpha: 0.8, softEnds: true, sight: SIGHT }) })),
  ];
  group.add(...views.map(({ strands }) => strands.mesh));

  function update() {
    for (const { stream, strands } of views) strands.show(1, stream.opensWith ? glow[stream.opensWith] : 1);
  }
  return { group, update };
}
