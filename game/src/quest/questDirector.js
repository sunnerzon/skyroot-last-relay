// Runs the quest while you play: trials, pickups, what E does here, which
// light grows, and what the one line in the corner should ask for next.
import { createQuestState } from './questState.js';
import { createGlideCatch } from './trials/glideCatch.js';
import { createGateRun } from './trials/gateRun.js';
import { createWispChase } from './trials/wispChase.js';
import { approach } from '../core/math.js';

export const LESSONS = { shard: 0, lift: 1, glide: 2, done: 3 };
const TRIAL_NEAR = 260;

export function createQuestDirector({ quest, sites, heightField, tell }) {
  const state = createQuestState(quest, tell);
  const makeTrial = {
    glideCatch: (core) => createGlideCatch(core),
    gateRun: (core) => createGateRun(core, tell),
    wispChase: (core) => createWispChase(core, heightField, tell),
  };
  const trials = sites.cores.map((core) => makeTrial[core.trial](core));
  // How brightly each relay burns right now; follows the state smoothly.
  const glow = Object.fromEntries(quest.relays.map((id) => [id, 0]));
  const director = { state, sites, trials, glow, update, reset, restore, offer, accept, objective, isLit: (id) => state.relays.has(id) };

  const flat = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

  const inReach = (position, socket, reach) => flat(position, socket) < reach && Math.abs(position.y - socket.y) < quest.reach.height;

  /** What E would do here: { type, id } or null. */
  function offer({ position }) {
    if (state.relays.size === quest.relays.length) {
      if (!state.seedLit && inReach(position, sites.sockets.get(quest.seed), quest.reach.seed)) return { type: 'seed', id: quest.seed };
      return null;
    }
    const id = quest.relays.find((one) => !state.relays.has(one) && inReach(position, sites.sockets.get(one), quest.reach.socket));
    if (!id) return null;
    return { type: state.held() > 0 ? 'relay' : 'needCore', id };
  }
  function accept(actor) {
    const chance = offer(actor);
    if (chance?.type === 'relay') return state.lightRelay(chance.id);
    if (chance?.type === 'seed') return state.lightSeed();
    return false;
  }

  /** The nearest thing worth doing: { key, id, target, trial }. */
  function objective(actor) {
    const { position } = actor;
    const nearest = (list) => list.reduce((best, one) => (!best || flat(position, one.target) < flat(position, best.target) ? one : best), null);
    if (state.seedLit) return { key: 'roam', target: null };
    if (state.relays.size === quest.relays.length) return { key: 'seed', id: quest.seed, target: sites.sockets.get(quest.seed) };
    const waiting = quest.relays.filter((id) => !state.relays.has(id));
    if (state.held() > 0) return nearest(waiting.map((id) => ({ key: 'deliver', id, target: sites.sockets.get(id) })));
    if (state.cores.size === 0 && state.lesson < LESSONS.done) {
      if (state.lesson === LESSONS.shard) return { key: 'lessonShard', target: sites.shards[0] };
      return { key: state.lesson === LESSONS.lift ? 'lessonLift' : 'lessonGlide', target: sites.updrafts[0] };
    }
    const open = trials.filter((trial) => !state.cores.has(trial.core.id))
      .map((trial) => ({ key: 'seek', id: trial.core.relay, target: trial.target(actor), trial }));
    const next = nearest(open);
    const close = next.trial.stage === 'running' || flat(position, next.target) < TRIAL_NEAR;
    return close ? { ...next, key: next.trial.core.trial } : next;
  }

  function teach({ position, mode }) {
    if (state.lesson >= LESSONS.done) return;
    if (state.shards.size > 0) state.learn(LESSONS.lift);
    if (flat(position, sites.updrafts[0]) < sites.updrafts[0].radius) state.learn(LESSONS.glide);
    if (mode === 'glide' || state.cores.size > 0 || flat(position, sites.camps.get(quest.camp)) > 230) state.learn(LESSONS.done);
  }

  function update(dt, actor) {
    const { position } = actor;
    if (!state.seedLit) state.elapsed += dt;
    teach(actor);
    for (const trial of trials) if (!state.cores.has(trial.core.id) && trial.update(dt, actor)) state.winCore(trial.core.id);
    for (const shard of sites.shards) {
      if (!state.shards.has(shard.id) && Math.hypot(position.x - shard.x, position.y + 1 - shard.y, position.z - shard.z) < quest.reach.shard + (actor.mode === 'glide' ? 2.4 : 0)) state.takeShard(shard.id);
    }
    for (const camp of sites.camps.values()) if (flat(position, camp.mark) < quest.reach.camp) state.reachCamp(camp.id);
    for (const id of quest.relays) glow[id] = approach(glow[id], state.relays.has(id) ? 1 : 0, dt / quest.relayRise);
  }

  function settleLights() {
    for (const trial of trials) trial.reset();
    for (const id of quest.relays) glow[id] = state.relays.has(id) ? 1 : 0;
  }
  function reset() { state.reset(); settleLights(); }
  function restore(saved) { state.restore(saved); settleLights(); }

  return director;
}
