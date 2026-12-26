// A player for the tests. Looks at the game once per decision and says what it
// wants to do; the simulated hands below or the real keyboard carry it out.

/** Runs inside the page; adds `window.__pilot`. */
export function installPilot() {
  const { session, world, view, play } = window.__game, { traveller, skiff, quest } = session;
  const DISMOUNT = { glideCatch: 20, wispChase: 24, seed: 12 }, FAR = 70;
  const wrap = (angle) => Math.atan2(Math.sin(angle), Math.cos(angle));
  const headingTo = (from, to) => Math.atan2(-(to.x - from.x), -(to.z - from.z));
  const gap = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
  const surface = (x, z) => Math.max(world.heightField.groundHeight(x, z), world.heightField.waterLevel(x, z));
  const overWater = ({ x, z }) => world.heightField.waterLevel(x, z) > world.heightField.groundHeight(x, z);
  let last = null, detour = null, stuck = 0, beats = 0, stairs = null;

  /** The heading nearest to straight ahead that has no steep bank in the way. */
  function openHeading(from, to) {
    const straight = headingTo(from, to), reach = Math.min(gap(from, to), 45);
    let best = straight, least = Infinity;
    for (const turn of [0, 0.3, -0.3, 0.6, -0.6, 0.9, -0.9, 1.3, -1.3, 1.8, -1.8]) {
      const yaw = straight + turn;
      let steepest = 0, before = surface(from.x, from.z);
      for (let d = 5; d <= reach; d += 5) {
        const next = surface(from.x - Math.sin(yaw) * d, from.z - Math.cos(yaw) * d);
        steepest = Math.max(steepest, (next - before) / 5);
        before = next;
      }
      const cost = Math.abs(turn) + Math.max(0, steepest - 0.35) * 6;
      if (cost < least) [best, least] = [yaw, cost];
    }
    return best;
  }

  /** Can feet follow the straight line between two points? */
  function walkable(from, to) {
    const steps = Math.ceil(gap(from, to) / 0.5), body = traveller.position.clone();
    let feet = surface(from.x, from.z);
    for (let i = 0; i <= steps; i++) {
      const x = from.x + (to.x - from.x) * (i / steps), z = from.z + (to.z - from.z) * (i / steps);
      const floor = world.solids.floorHeight(x, z, feet, 0.4);
      if (floor - feet > 0.8 || world.solids.pushOut(body.set(x, floor, z), 0.4, 1.7, 0.7)) return false;
      feet = floor;
    }
    return true;
  }

  /** Looks around a walled place for its stairs; returns where to start climbing. */
  function findStairs(target) {
    for (let i = 0; i < 48; i++) {
      const turn = Math.PI + (i % 2 ? -1 : 1) * Math.ceil(i / 2) * (Math.PI / 24);
      const foot = { x: target.x - Math.sin(turn) * 46, z: target.z - Math.cos(turn) * 46 };
      if (walkable(foot, target)) return foot;
    }
    return target;
  }

  /** The Seed stands on a dais: go to the foot of its stairs, then up. */
  function viaStairs(target) {
    stairs ||= { foot: findStairs(target), climbing: false };
    stairs.climbing ||= gap(traveller.position, stairs.foot) < 4;
    return stairs.climbing ? target : stairs.foot;
  }

  /** Turns aside for a moment when pushing on gets nowhere. */
  function aroundTrouble(yaw, body, seconds) {
    const still = last && gap(last, body) < 0.8 * seconds;
    stuck = still ? stuck + seconds : 0;
    last = { x: body.x, z: body.z };
    if (stuck > 1.5) {
      detour = { left: 2, turn: detour?.turn > 0 ? -1.4 : 1.4 };
      stuck = 0;
    }
    if (!detour || detour.left <= 0) return yaw;
    detour.left -= seconds;
    return yaw + detour.turn;
  }

  /** What to go for: the relay asked for by name, or the game's own advice. */
  function goalFor(relay) {
    if (!relay || quest.state.relays.size === 3) return quest.objective(session.actor());
    if (quest.state.held() > 0) return { key: 'deliver', target: quest.sites.sockets.get(relay) };
    const trial = quest.trials.find((one) => one.core.relay === relay);
    return { key: trial.core.trial, target: trial.target(session.actor()), trial };
  }

  function rideTo(goal, wish, seconds) {
    const { target, trial } = goal, away = gap(skiff.position, target), gates = trial?.core.trial === 'gateRun';
    if (away < (DISMOUNT[trial?.core.trial ?? goal.key] ?? 0)) return { ...wish, use: true };
    const near = gates && away < 60;
    const yaw = aroundTrouble(near ? headingTo(skiff.position, target) : openHeading(skiff.position, target), skiff.position, seconds);
    const off = wrap(yaw - skiff.yaw - skiff.turnRate * 0.25);
    const tight = Math.abs(off) > 0.9 || (!gates && away < 40);
    return { ...wish, yaw: skiff.yaw, steer: Math.abs(off) < 0.06 ? 0 : -off * 2.5, forward: tight ? 0.45 : 1, run: !tight && away > 90 && session.energy.level > 30 };
  }

  /** Up the column with an open wing, then across the water to the core. */
  function leapFor(core, wish) {
    const { position, mode } = traveller, { ledge, home } = core;
    const high = position.y > home.y + gap(position, home) / 8, inColumn = gap(position, ledge) < 6;
    if (mode === 'glide') return { ...wish, yaw: headingTo(position, high || !inColumn && position.y > home.y ? home : ledge), forward: high || !inColumn ? 1 : 0, jumpHeld: true };
    if (gap(position, ledge) > 2.5) return { ...wish, yaw: headingTo(position, ledge), forward: 1 };
    return { ...wish, forward: 0, jump: beats % 2 === 0, jumpHeld: true };
  }

  function walkTo(goal, wish, seconds) {
    const { position, mode } = traveller, { target, trial } = goal, away = gap(position, target), kind = trial?.core.trial;
    if (kind === 'glideCatch' && gap(position, trial.core.ledge) < 25 || kind === 'glideCatch' && mode === 'glide') return leapFor(trial.core, wish);
    if (goal.key === 'lessonGlide' && away < 5) return { ...wish, jump: beats % 2 === 0, jumpHeld: true };
    const wantsRide = kind === 'gateRun' || away > FAR && goal.key !== 'seed' || away > 200;
    if (wantsRide && mode === 'ground' && !(trial?.stage === 'running' && kind === 'wispChase')) {
      if (session.skiffInReach()) return { ...wish, use: true };
      if (skiff.coming) return wish;
      if (session.nextUse() === 'call') return { ...wish, call: true };
    }
    const shore = quest.sites.cores.find((core) => core.ledge).ledge;
    const home = overWater(position) && gap(position, shore) < 300 ? shore : target;
    if (goal.key === 'seed' && stairs.climbing) return { ...wish, yaw: headingTo(position, target), forward: 1 };
    const yaw = aroundTrouble(home === shore ? headingTo(position, shore) : openHeading(position, home), position, seconds);
    return { ...wish, yaw, forward: 1, run: goal.key === 'lessonSurge' || session.energy.level > 25 || kind === 'wispChase', jumpHeld: mode === 'glide', jump: detour?.left > 0 && mode === 'ground' };
  }

  function decide(relay, seconds) {
    beats += 1;
    const wish = { yaw: view.camera.yaw, steer: 0, forward: 0, run: false, jump: false, jumpHeld: false, use: false, call: false, choice: 0 };
    const offer = quest.offer(session.actor())?.type;
    if (session.recovery.isBusy() || session.finale.playing) return wish;
    if (offer === 'relay' || offer === 'seed') return { ...wish, use: true };
    const goal = goalFor(relay);
    if (goal.key === 'lessonChoose') return { ...wish, yaw: traveller.yaw, choice: 1, jumpHeld: traveller.mode === 'glide' };
    if (!goal.target) return wish;
    if (goal.key === 'seed') goal.target = viaStairs(goal.target);
    return session.riding ? rideTo(goal, wish, seconds) : walkTo(goal, wish, seconds);
  }

  /** Plays by simulated input until `done()` or the time is up; returns the seconds used. */
  function playUntil(done, limit, relay) {
    const beat = 0.1;
    let used = 0;
    for (; used < limit && !done(); used += beat) {
      const wish = decide(relay, beat);
      if (!session.riding) view.camera.yaw = wish.yaw;
      const steer = Math.max(-1, Math.min(1, wish.steer));
      play(beat, { moveX: steer, moveY: wish.forward, run: wish.run, jumpHeld: wish.jumpHeld }, { choice: wish.choice, jumpPressed: wish.jump, ridePressed: wish.use, callPressed: wish.call });
    }
    return used;
  }

  /** Walks and rides to any place, then does `use` with E when something is on offer there. */
  function visit({ x, z }, near = 3, limit = 240) {
    const target = { x, z }, beat = 0.1;
    for (let used = 0; used < limit; used += beat) {
      const body = session.riding ? skiff.position : traveller.position, away = gap(body, target);
      if (!session.riding && away < near) return true;
      beats += 1;
      const blank = { yaw: view.camera.yaw, steer: 0, forward: 0, run: false, jump: false, jumpHeld: false, use: false, call: false };
      const wish = session.riding ? (away < 16 ? { ...blank, use: true } : rideTo({ key: 'place', target }, blank, beat)) : walkTo({ key: 'place', target }, blank, beat);
      if (!session.riding) view.camera.yaw = wish.yaw;
      play(beat, { moveX: Math.max(-1, Math.min(1, wish.steer)), moveY: wish.forward, run: wish.run, jumpHeld: wish.jumpHeld }, { jumpPressed: wish.jump, ridePressed: wish.use, callPressed: wish.call });
    }
    return false;
  }
  const press = () => play(0.2, {}, { ridePressed: true });

  window.__pilot = { decide, playUntil, visit, press };
}
