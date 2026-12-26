// Shows the quest in the world: every core where its trial has it, the marks
// that make each trial readable, the shards still out there, and the cores the player carries.
import * as THREE from 'three';
import { TAU, damp } from '../core/math.js';
import { createGroveMarks } from './groveMarks.js';
import { createCoreModel, createShardModel } from './questProps.js';
import { createRaceGate } from './raceGate.js';
import { createTideMarks } from './tideMarks.js';

const CARRY = { room: 1.15, height: 1.9, size: 0.3, pace: 1.5 };
const FAR = 900;

export function createQuestView({ director, colors }) {
  const group = new THREE.Group(), { state, sites, trials } = director;
  const cores = trials.map((trial) => ({ trial, model: createCoreModel(colors.amber) }));
  const shards = sites.shards.map((shard) => ({ shard, model: createShardModel(colors.wind) }));
  const { lakeRun } = director;
  const gates = [...trials, lakeRun].filter(({ core }) => core.gates).flatMap((trial) => trial.core.gates.map((gate, index) => {
    const model = createRaceGate(index + 1, colors.trials.gateRun);
    model.root.position.set(gate.x, gate.y, gate.z);
    model.root.rotation.y = gate.yaw;
    return { trial, index, model };
  }));
  const makeMarks = { glideCatch: createTideMarks, wispChase: createGroveMarks };
  const marks = trials.filter(({ core }) => makeMarks[core.trial]).map((trial) => ({ trial, ...makeMarks[trial.core.trial](trial, colors.trials[trial.core.trial]) }));
  group.add(...marks.map((mark) => mark.group));
  for (const { shard, model } of shards) model.root.position.set(shard.x, shard.y, shard.z);
  group.add(...cores.map(({ model }) => model.root), ...shards.map(({ model }) => model.root), ...gates.map(({ model }) => model.root));
  const spot = new THREE.Vector3();
  let time = 0;

  function showCore({ trial, model }, order, position, dt) {
    const won = state.cores.has(trial.core.id), carried = order >= 0 && order < state.held();
    model.root.visible = !won || carried;
    if (!model.root.visible) return;
    model.spin(time);
    if (carried) {
      const angle = time * CARRY.pace + (order / 3) * TAU;
      spot.set(position.x + Math.cos(angle) * CARRY.room, position.y + CARRY.height + Math.sin(time * 2 + order) * 0.15, position.z + Math.sin(angle) * CARRY.room);
    } else spot.copy(trial.position).setY(trial.position.y + Math.sin(time * 1.7) * 0.18);
    const near = model.root.position.distanceToSquared(spot) < 400;
    if (near) model.root.position.lerp(spot, 1 - Math.exp(-dt * 12));
    else model.root.position.copy(spot);
    model.root.scale.setScalar(damp(model.root.scale.x, carried ? CARRY.size : 1.15, 5, dt));
  }

  /** `position` is the traveller's feet, or the skiff's when riding. */
  function update(dt, position, eye) {
    time += dt;
    let order = 0;
    for (const core of cores) showCore(core, state.cores.has(core.trial.core.id) ? order++ : -1, position, dt);
    for (const { shard, model } of shards) {
      model.root.visible = !state.shards.has(shard.id) && eye.distanceTo(model.root.position) < FAR;
      model.spin(time);
      model.root.position.y = shard.y + Math.sin(time * 2 + shard.x) * 0.2;
    }
    for (const { trial, index, model } of gates) {
      const over = state.cores.has(trial.core.id) || index < trial.progress;
      model.show(over ? 'passed' : index === trial.progress && (trial !== lakeRun || trial.stage === 'running' || index === 0) ? 'next' : 'later', time, dt, eye.distanceTo(model.root.position));
    }
    for (const mark of marks) mark.update(time, state.cores.has(mark.trial.core.id), eye);
  }
  return { group, update };
}
