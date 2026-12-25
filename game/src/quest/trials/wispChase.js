// Grove Core: a wisp carries it through the trees. It waits for someone on
// foot, slows for anyone who follows and goes home when left behind.
import * as THREE from 'three';
import { smoothstep } from '../../core/math.js';

const WAKE = 10, HOVER = 1.9, REST = 0.7;

export function createWispChase(core, heightField, tell) {
  const { stops, pace, leash, patience } = core;
  const wisp = { core, stage: 'ready', progress: 0, total: stops.length - 1, reached: 0, stops: stops.length, patienceLeft: null, position: new THREE.Vector3(), reset, target: () => wisp.position, update };
  let alone = 0, resting = 0;
  reset();

  function reset() {
    Object.assign(wisp, { stage: 'ready', progress: 0, reached: 0, patienceLeft: null });
    alone = resting = 0;
    wisp.position.set(stops[0].x, stops[0].y + HOVER, stops[0].z);
  }

  function flyOn(dt, gap) {
    const goal = stops[wisp.progress + 1], { position } = wisp;
    const dx = goal.x - position.x, dz = goal.z - position.z, distance = Math.hypot(dx, dz);
    const step = Math.min(distance, pace * (0.3 + 0.7 * smoothstep(leash, leash * 0.45, gap)) * dt);
    if (distance > 0) {
      position.x += (dx / distance) * step;
      position.z += (dz / distance) * step;
    }
    const floor = Math.max(heightField.groundHeight(position.x, position.z), heightField.waterLevel(position.x, position.z));
    position.y += (floor + HOVER - position.y) * Math.min(1, dt * 5);
    if (distance - step > 0.05) return;
    wisp.progress += 1;
    wisp.reached = wisp.progress + 1;
    resting = REST;
    if (wisp.progress === stops.length - 1) wisp.stage = 'caught';
    tell({ type: 'trialStep', core, index: wisp.progress });
  }

  function update(dt, { position, riding }) {
    const gap = Math.hypot(position.x - wisp.position.x, position.z - wisp.position.z);
    if (wisp.stage === 'ready') {
      if (gap < WAKE && !riding) {
        wisp.stage = 'running';
        wisp.reached = 1;
        tell({ type: 'trialStep', core, index: 0 });
      }
      return false;
    }
    if (wisp.stage === 'caught') return !riding && position.distanceTo(wisp.position) < 3.4;
    alone = gap > leash ? alone + dt : 0;
    wisp.patienceLeft = alone > 0 ? patience - alone : null;
    if (alone > patience) {
      reset();
      tell({ type: 'trialLost', core });
      return false;
    }
    resting -= dt;
    if (resting <= 0) flyOn(dt, gap);
    return false;
  }

  return wisp;
}
