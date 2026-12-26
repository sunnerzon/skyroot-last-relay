// The rules of play: one traveller, one skiff, who is steering which, and the
// quest around them. Steps in fixed slices of time and never touches the screen.
import { createQuestDirector } from '../quest/questDirector.js';
import { createQuestSites } from '../quest/questSites.js';
import { createRecovery } from '../quest/recovery.js';
import { createFinale } from '../quest/finale.js';
import { createTravellerMotion } from '../player/travellerMotion.js';
import { CALL_RANGE, SEAT, createSkiffMotion } from '../vehicle/skiffMotion.js';
import { createWindField } from '../wind/windField.js';
import { createWindEnergy } from '../wind/windEnergy.js';
import { createJourney } from '../journey/journey.js';
import { createExploredArea } from '../map/exploredArea.js';
import { emptyIntent } from '../input/playerInput.js';
import { clamp, headingX, headingZ } from '../core/math.js';

const MOUNT_REACH = 4.6, CALLED_REACH = 8.5, STEP_ASIDE = 2.3, LONGEST_STEP = 1 / 60;
const SIGHT = { near: 210, perMetreUp: 1.1, far: 520 }; // how far the map fills in

/** `onQuest` hears every quest event: core, relay, seed, shard, wonder, trialStep, ring, flightDone, lakeRun, wing, returned, finaleOver and more. */
export function createPlaySession({ theme, world, onDiscover, onRegion, onQuest }) {
  const { heightField, solids, regionField, size, dayCycle, landmarkField } = world;
  const { quest: plan } = theme;
  const { spawn, vehicleStart, startHour } = theme.worldShape;
  const sites = createQuestSites({ quest: plan, windRoads: theme.windRoads, landmarks: theme.landmarks, landmarkField, heightField, solids });
  const quest = createQuestDirector({ quest: plan, windRoads: theme.windRoads, wonders: theme.wonders ?? [], sites, heightField, tell: hearQuest, chosenRelay });
  const energy = createWindEnergy(plan.wind);
  const wind = createWindField({ ...sites, current: plan.current, isOpen: quest.isLit });
  const recovery = createRecovery({ rules: plan.recovery, size, onReturn: returnToCamp });
  const finale = createFinale({ length: plan.finaleLength, onEnd: () => onQuest?.({ type: 'finaleOver' }) });
  const air = { flowAt: wind.flowAt, energy, surgeCost: plan.wind.surge, wing: plan.wings.plain }, boost = { energy, cost: plan.wind.boost };
  const traveller = createTravellerMotion({ heightField, solids, start: spawn, air });
  const skiff = createSkiffMotion({ heightField, solids, start: vehicleStart, boost });
  const explored = createExploredArea(size);
  const journey = createJourney({ landmarks: theme.landmarks, regionField, onDiscover, onRegion });
  const session = {
    traveller, skiff, explored, journey, quest, wind, energy, recovery, finale, riding: false,
    chooseRelay, advance, begin, resumeFrom, snapshot, skiffInReach, nextUse, setRiding, where, actor,
  };

  /** The traveller as the quest sees them. */
  function actor() {
    return { position: traveller.position, mode: traveller.mode, stream: traveller.stream, surging: traveller.surging, riding: session.riding };
  }

  /** The Relay the player's own marker stands on, set from the map or with 1, 2 or 3. */
  function chosenRelay() {
    const { waypoint } = journey;
    return waypoint && (theme.landmarks.find(({ id, x, z }) => plan.relays.includes(id) && x === waypoint.x && z === waypoint.z)?.id ?? null);
  }
  /** Puts that marker on one of the Relays on offer, counted from 1. */
  function chooseRelay(number) {
    const choice = quest.choice(actor()), wanted = choice?.type === 'relays' && choice.relays[number - 1];
    if (!wanted) return;
    const { x, z } = theme.landmarks.find(({ id }) => id === wanted.id);
    journey.waypoint = { x, z };
    onQuest?.({ type: 'chosen', id: wanted.id });
  }

  function hearQuest(event) {
    if (event.type === 'shard') {
      energy.widen(event.count);
      energy.fill();
    }
    if (event.type === 'wonder') {
      energy.fill();
      explored.reveal(event.x, event.z, plan.waysides.reveal);
    }
    if (event.type === 'relay' && chosenRelay() === event.id) journey.waypoint = null; // reached
    if (event.type === 'ring') energy.fill();
    if (event.type === 'charted') journey.waypoint = { x: event.wonder.x, z: event.wonder.z };
    if (['wing', 'lakeRun', 'flightDone'].includes(event.type)) fitOut();
    if (event.type === 'seed') finale.begin();
    onQuest?.(event);
  }

  /** The wing, the keel and the way with the wind that the journey has earned so far. */
  function fitOut() {
    air.wing = plan.wings[quest.state.wing];
    air.surgeCost = plan.wind.surge * (quest.knowsWinds() ? plan.wind.mastered : 1);
    boost.cost = plan.wind.boost * (quest.state.lakeRun ? plan.lakeRun.keel : 1);
  }

  /** Sets the traveller down at the last camp, skiff alongside. */
  function returnToCamp(reason) {
    const camp = sites.camps.get(quest.state.camp);
    if (session.riding) setRiding(false);
    traveller.placeAt(camp.x, camp.z, camp.yaw);
    if (skiff.position.distanceTo(traveller.position) > CALL_RANGE) skiff.placeAt(camp.berth.x, camp.berth.z, camp.yaw);
    energy.fill();
    quest.state.falls += 1;
    onQuest?.({ type: 'returned', reason, camp: camp.id });
  }

  /** The skiff hears a call nearby, or from any distance at a camp. */
  function canCallSkiff() {
    if (session.riding) return false;
    const { position } = traveller;
    if (skiff.position.distanceTo(position) < CALL_RANGE) return true;
    for (const { mark } of sites.camps.values()) if (Math.hypot(mark.x - position.x, mark.z - position.z) < plan.reach.camp + 20) return true;
    return false;
  }
  function callSkiff() {
    if (skiffInReach()) return;
    const heard = canCallSkiff();
    if (heard) skiff.call(traveller.position);
    onQuest?.({ type: heard ? 'skiffComing' : 'skiffTooFar' });
  }

  function skiffInReach() {
    return !session.riding && traveller.position.distanceTo(skiff.position) < (skiff.waiting && !skiff.coming ? CALLED_REACH : MOUNT_REACH); // walls and slopes may hold a called one off
  }

  /** What the one Use button of a touch screen would do here, or null. */
  function nextUse() {
    const type = quest.offer(actor())?.type;
    if (type && type !== 'needCore' && type !== 'vaneStill') return type;
    if (session.riding) return 'leave';
    if (skiffInReach()) return 'ride';
    return canCallSkiff() ? 'call' : null;
  }

  /** Puts the rider on the seat and gives the body the craft's attitude. */
  function holdSeat() {
    const { position, yaw } = skiff;
    traveller.position.set(position.x - headingX(yaw) * SEAT.z, position.y + SEAT.y, position.z - headingZ(yaw) * SEAT.z);
    traveller.velocity.copy(skiff.velocity);
    Object.assign(traveller, { mode: 'ride', yaw, bank: skiff.bank, pitch: skiff.pitch, landing: 0, airTime: 0 });
  }

  /** The first clear side of the skiff, or its own spot when hemmed in. */
  function groundBeside() {
    const { position, yaw } = skiff, rightX = Math.cos(yaw), rightZ = -Math.sin(yaw);
    const here = heightField.groundHeight(position.x, position.z);
    for (const [side, along] of [[-1, 0], [1, 0], [0, -1.6], [0, 1.6]]) {
      const x = position.x + (rightX * side + headingX(yaw) * along) * STEP_ASIDE;
      const z = position.z + (rightZ * side + headingZ(yaw) * along) * STEP_ASIDE;
      const y = heightField.groundHeight(x, z);
      if (Math.abs(y - here) < 2.5 && !solids.isInside(x, y + 1, z, 0.5)) return { x, z };
    }
    return position;
  }

  function setRiding(riding) {
    if (riding === session.riding) return;
    session.riding = riding;
    if (riding) {
      skiff.coming = skiff.waiting = false;
      holdSeat();
    } else {
      const { x, z } = groundBeside();
      traveller.pitch = 0;
      traveller.placeAt(x, z, skiff.yaw);
      traveller.velocity.set(skiff.velocity.x * 0.3, 0, skiff.velocity.z * 0.3);
    }
  }

  function answerPresses(intent) {
    if (intent.ridePressed || intent.touchRidePressed) {
      if (quest.accept(actor())) return;
      if (session.riding) setRiding(false);
      else if (skiffInReach()) setRiding(true);
      else if (intent.touchRidePressed) callSkiff();
    }
    if (intent.choice) chooseRelay(intent.choice);
    if (intent.callPressed && !session.riding) callSkiff();
  }

  function moveBodies(intent, cameraYaw, dt) {
    if (session.riding) {
      skiff.step(intent, null, dt);
      holdSeat();
    } else {
      traveller.step(intent, cameraYaw, dt);
      skiff.step(null, traveller.position, dt);
    }
    if (skiff.boosting || traveller.mode === 'air' || traveller.mode === 'glide') return;
    energy.rest(dt);
  }

  function lookAround() {
    const { x, y, z } = traveller.position;
    explored.reveal(x, z, clamp(SIGHT.near + Math.max(0, y) * SIGHT.perMetreUp, SIGHT.near, SIGHT.far));
  }

  function step(intent, cameraYaw, dt) {
    moveBodies(intent, cameraYaw, dt);
    world.passTime(dt);
    lookAround();
    journey.update(traveller.position, dt);
    quest.update(dt, actor());
    recovery.update(dt, traveller);
    finale.update(dt);
  }

  /** Moves the world on by `dt`, in slices short enough to stay stable. */
  function advance(intent, cameraYaw, dt) {
    let held = intent;
    if (finale.playing) {
      if (intent.jumpPressed || intent.ridePressed || intent.touchRidePressed) finale.skip();
      held = emptyIntent();
    } else if (recovery.isBusy()) held = emptyIntent();
    else answerPresses(intent);
    const slices = Math.max(1, Math.ceil(dt / LONGEST_STEP - 0.01));
    for (let i = 0; i < slices; i++) {
      step(held, cameraYaw, dt / slices);
      if (held.jumpPressed) held = { ...held, jumpPressed: false }; // a press counts once
    }
  }

  /** A fresh journey from the starting point. */
  function begin() {
    session.riding = false;
    journey.reset();
    quest.reset();
    fitOut();
    recovery.clear();
    finale.clear();
    energy.widen(0);
    energy.fill();
    explored.fromText('');
    traveller.pitch = 0;
    traveller.placeAt(spawn.x, spawn.z, spawn.yaw);
    skiff.placeAt(vehicleStart.x, vehicleStart.z, vehicleStart.yaw);
    dayCycle.hour = startHour;
    moveBodies(emptyIntent(), spawn.yaw, LONGEST_STEP);
    world.passTime(LONGEST_STEP);
    lookAround();
  }

  const place = ({ position, yaw }) => ({ x: position.x, z: position.z, yaw });
  /** Where everyone is, in the shape the maps draw. */
  function where() {
    return { player: place(traveller), skiff: place(skiff), riding: session.riding };
  }
  function snapshot() {
    return {
      seed: theme.worldShape.seed, ...where(), hour: dayCycle.hour,
      discovered: [...journey.discovered], waypoint: journey.waypoint, explored: explored.toText(),
      quest: quest.state.snapshot(),
    };
  }
  function resumeFrom(saved) {
    begin();
    journey.discovered.clear();
    for (const { id } of theme.landmarks) if (saved.discovered.includes(id)) journey.discovered.add(id);
    journey.waypoint = saved.waypoint;
    explored.fromText(saved.explored);
    dayCycle.hour = saved.hour;
    quest.restore(saved.quest);
    fitOut();
    energy.widen(quest.state.shards.size);
    energy.fill();
    const { player, skiff: craft } = saved;
    if (craft) skiff.placeAt(craft.x, craft.z, craft.yaw);
    traveller.placeAt(player.x, player.z, player.yaw);
    if (saved.riding && craft) setRiding(true);
  }

  return session;
}
