// Runs the quest while you play: trials, pickups, what E does here, which
// light grows, and what the one line in the corner should ask for next.
import { createQuestState } from './questState.js';
import { createGlideCatch } from './trials/glideCatch.js';
import { createGateRun } from './trials/gateRun.js';
import { createWispChase } from './trials/wispChase.js';
import { createWindFlight } from './trials/windFlight.js';
import { createVillage } from './village.js';
import { createChoices } from './choices.js';
import { createWaysides } from './waysides.js';
import { approach } from '../core/math.js';

// The first minute, step by step. `done` is 3 in every saved journey, so the steps added since stand between.
export const LESSONS = { shard: 0, lift: 1, glide: 2, surge: 2.4, choose: 2.7, done: 3 };
const FELT = 0.7; // seconds of surging that teach what it costs
const WANDERED = 230; // metres from the first camp, on the ground, after which the wind lessons give way
const TRIAL_NEAR = 260;

export function createQuestDirector({ quest, windRoads, wonders, sites, heightField, tell, chosenRelay = () => null }) {
  const waysides = createWaysides({ wonders, rules: quest.waysides, heightField, tell });
  const state = createQuestState(quest, waysides, tell);
  const makeTrial = {
    glideCatch: (core) => createGlideCatch(core),
    gateRun: (core) => createGateRun(core, tell),
    wispChase: (core) => createWispChase(core, heightField, tell),
  };
  const trials = sites.cores.map((core) => makeTrial[core.trial](core));
  // For the joy of it: neither of these moves the quest along.
  const lakeRun = createGateRun(sites.lakeRun, tell);
  const flight = createWindFlight({ ...windRoads, roads: sites.roads.roads, tell: hearFlight });
  const village = createVillage({ spots: sites.village, state, tell: hearVillage });
  // How brightly each relay burns right now; follows the state smoothly.
  const glow = Object.fromEntries(quest.relays.map((id) => [id, 0]));
  const running = () => trials.find((trial) => trial.stage !== 'ready' && !state.cores.has(trial.core.id)) ?? pastime();
  const known = () => sites.roads.roads.filter(({ id }) => state.flights[id]).length;
  /** Has every wind road been flown through all its rings? */
  const knowsWinds = () => known() === sites.roads.roads.length;
  const pastime = () => [flight, lakeRun].find(({ stage }) => stage !== 'ready') ?? null;
  const isOpen = ({ opensWith }) => state.relays.has(opensWith);
  const choices = createChoices({ quest, sites, state, trials, isOpen });
  let turnedFor = Infinity; // seconds since the Great Vane was last turned
  const director = { state, sites, trials, lakeRun, flight, village, glow, update, reset, restore, offer, accept, objective, heading, running, choice, choices, turnedFor: () => turnedFor, knowsWinds, isLit: (id) => state.relays.has(id) };

  const flat = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

  const inReach = (position, socket, reach) => flat(position, socket) < reach && Math.abs(position.y - socket.y) < quest.reach.height;

  function hearFlight(event) {
    if (event.type === 'flightDone' && event.clean) {
      const knew = knowsWinds();
      event.best = state.keepBest(event.seconds, event.road.id);
      event.mastered = !knew && knowsWinds();
      event.known = known();
    }
    tell(event);
  }
  function hearVillage(event) {
    if (event.type === 'windsTurned') {
      flight.reset();
      sites.roads.turn(event.turned);
      turnedFor = 0;
    }
    tell(event);
  }

  /** What E would do here: { type, id } or null. */
  function offer({ position, riding }) {
    if (!riding) {
      const chance = village.offer(position);
      if (chance) return chance;
    }
    if (state.relays.size === quest.relays.length) {
      if (!state.seedLit && inReach(position, sites.sockets.get(quest.seed), quest.reach.seed)) return { type: 'seed', id: quest.seed };
      return wonderHere(position);
    }
    const id = quest.relays.find((one) => !state.relays.has(one) && inReach(position, sites.sockets.get(one), quest.reach.socket));
    if (id && state.held() > 0) return { type: 'relay', id };
    return wonderHere(position) ?? (id ? { type: 'needCore', id } : null);
  }
  function wonderHere(position) {
    const site = waysides.inReach(position);
    return site && { type: 'wonder', id: site.id };
  }
  function accept(actor) {
    const chance = offer(actor);
    if (chance?.type === 'relay') return state.lightRelay(chance.id);
    if (chance?.type === 'seed') return state.lightSeed();
    if (chance?.type === 'wonder') return waysides.wake(chance.id);
    if (chance && chance.type !== 'needCore' && chance.type !== 'vaneStill') return village.use(chance, actor.position);
    return false;
  }

  /** The nearest thing worth doing: { key, id, target, trial }. */
  function objective(actor) {
    const { position } = actor;
    const nearest = (list) => list.reduce((best, one) => (!best || flat(position, one.target) < flat(position, best.target) ? one : best), null);
    if (state.seedLit) return { key: 'roam', target: null, wonder: waysides.nearest(position) };
    if (state.relays.size === quest.relays.length) return { key: 'seed', id: quest.seed, target: sites.sockets.get(quest.seed) };
    const waiting = quest.relays.filter((id) => !state.relays.has(id)), chosen = waiting.find((id) => id === chosenRelay());
    if (state.held() > 0) return nearest((chosen ? [chosen] : waiting).map((id) => ({ key: 'deliver', id, target: sites.sockets.get(id) })));
    if (state.cores.size === 0 && state.lesson < LESSONS.done) {
      if (state.lesson === LESSONS.shard) return { key: 'lessonShard', target: sites.shards[0] };
      if (state.lesson < LESSONS.surge) return { key: state.lesson === LESSONS.lift ? 'lessonLift' : 'lessonGlide', target: sites.updrafts[0] };
      if (state.lesson < LESSONS.choose) return { key: actor.stream || flat(position, sites.updrafts[0]) < sites.updrafts[0].radius ? 'lessonRide' : 'lessonSurge', target: surgeTo };
      return { key: 'lessonChoose', target: null };
    }
    const open = trials.filter((trial) => !state.cores.has(trial.core.id))
      .map((trial) => ({ key: 'seek', id: trial.core.relay, target: trial.target(actor), trial }));
    const next = open.find(({ trial }) => trial.stage !== 'ready') ?? open.find(({ id }) => id === chosen) ?? nearest(open);
    const close = next.trial.stage !== 'ready' || flat(position, next.target) < TRIAL_NEAR;
    return close ? { ...next, key: next.trial.core.trial } : next;
  }

  /** Where the player is heading right now: a race or flight under way comes before the quest. */
  function heading(actor) {
    const trial = pastime();
    return trial && running() === trial && trial.target() ? { key: trial.core.id, target: trial.target(), trial } : objective(actor);
  }

  let surged = 0; // seconds of surging, enough of them to feel the wind go
  const surgeTo = sites.updrafts.find(({ id }) => id === quest.firstSurge);

  /** Each step is learned by doing it; whoever goes their own way is only asked where to. */
  function teach({ position, mode, stream, surging, riding }, dt) {
    if (state.lesson >= LESSONS.done) return;
    if (state.shards.size > 0) state.learn(LESSONS.lift);
    if (flat(position, sites.updrafts[0]) < sites.updrafts[0].radius) state.learn(LESSONS.glide);
    if (mode === 'glide') state.learn(LESSONS.surge);
    if (surging && !stream && state.lesson === LESSONS.surge) surged += dt;
    if (surged > FELT) state.learn(LESSONS.choose);
    if ((mode === 'ground' || riding) && flat(position, sites.camps.get(quest.camp)) > WANDERED && flat(position, surgeTo) > surgeTo.radius * 4) state.learn(LESSONS.choose);
    if (state.lesson !== LESSONS.choose && state.cores.size === 0) return;
    if (chosenRelay() || state.cores.size > 0 || trials.some((trial) => trial.stage !== 'ready' || flat(position, trial.position) < TRIAL_NEAR)) state.learn(LESSONS.done);
  }

  /** What there is to choose here; nothing while a race or a flight is on. */
  function choice(actor) {
    return running() ? null : choices.here(actor, { choosing: state.lesson === LESSONS.choose && state.cores.size === 0, turnedFor });
  }

  function update(dt, actor) {
    const { position } = actor;
    turnedFor += dt;
    if (!state.seedLit) state.elapsed += dt;
    teach(actor, dt);
    for (const trial of trials) if (!state.cores.has(trial.core.id) && trial.update(dt, actor)) state.winCore(trial.core.id);
    flight.update(dt, actor);
    raceLake(dt, actor);
    for (const shard of sites.shards) {
      if (!state.shards.has(shard.id) && Math.hypot(position.x - shard.x, position.y + 1 - shard.y, position.z - shard.z) < quest.reach.shard + (actor.mode === 'glide' ? 2.4 : 0)) state.takeShard(shard.id);
    }
    for (const camp of sites.camps.values()) if (flat(position, camp.mark) < quest.reach.camp) state.reachCamp(camp.id);
    for (const id of quest.relays) glow[id] = approach(glow[id], state.relays.has(id) ? 1 : 0, dt / quest.relayRise);
  }

  /** The Lake Run can be raced again and again; the first finish earns the keel. */
  function raceLake(dt, actor) {
    if (!lakeRun.update(dt, actor)) return;
    const seconds = lakeRun.elapsed, first = !state.lakeRun, best = state.keepBest(seconds);
    lakeRun.reset();
    tell({ type: 'lakeRun', seconds, first, best });
  }

  function settleLights() {
    sites.roads.turn(state.windsTurned);
    turnedFor = Infinity;
    surged = 0;
    for (const trial of [...trials, flight, lakeRun]) trial.reset();
    for (const id of quest.relays) glow[id] = state.relays.has(id) ? 1 : 0;
  }
  function reset() { state.reset(); settleLights(); }
  function restore(saved) { state.restore(saved); settleLights(); }

  return director;
}
