// The quest as both maps show it: relays, the winds that are open and which way they blow,
// what is still to be found, and where to go next.
import { drawCore, drawGates, drawRace, drawRelay, drawTarget, drawShard, drawWind, drawWonder } from './questSymbols.js';
import { windRoads } from '../theme/windRoads.js';

const TURN_SHOWN = 9; // seconds for which the minimap draws back to show the winds turned round

export function createQuestLayer({ theme, session }) {
  const { quest, explored } = session, { relays, colors } = theme.quest;
  const isOpen = ({ opensWith }) => !opensWith || quest.isLit(opensWith);
  const landmark = (id) => theme.landmarks.find((mark) => mark.id === id);

  function line(context, points, width, color) {
    context.beginPath();
    points.forEach(({ x, y }, index) => (index ? context.lineTo(x, y) : context.moveTo(x, y)));
    context.lineCap = context.lineJoin = 'round';
    context.lineWidth = width;
    context.strokeStyle = color;
    context.stroke();
  }

  /** Every wind that can be ridden now, with arrowheads down it. A closed one is not on the map. */
  function drawLinks(context, place, width) {
    for (const current of quest.sites.currents) {
      if (!isOpen(current)) continue;
      drawWind(context, current.points.map(({ x, z }) => place(x, z)), current.kind ? width : width * 0.62, current.kind ?? 'steady', current.color ?? windRoads.kinds.steady.color);
    }
  }
  const openRoads = () => quest.sites.roads.roads.filter(isOpen);

  /** The Lake Run once its water has been seen, and the gates ahead while it is raced. */
  const race = () => [quest.lakeRun, ...quest.trials].find((one) => one.core.gates && one.stage === 'running');

  function drawRaces(context, place, radius) {
    const { sites, state } = quest, under = race(), { x, z } = sites.lakeRun.gates[0];
    if (!under && explored.isSeen(x, z)) {
      const at = place(x, z);
      drawRace(context, at.x, at.y, radius, state.lakeRun > 0);
    }
    if (under) drawGates(context, under.core.gates.map((gate, i) => ({ ...place(gate.x, gate.z), number: i + 1 })).slice(under.progress), radius * 0.72, colors.trials.gateRun);
  }

  const isRelay = ({ id }) => relays.includes(id);

  /** Draws `mark` when it is a relay; says whether it did. */
  function drawMark(context, x, y, radius, mark) {
    if (!isRelay(mark)) return false;
    drawRelay(context, x, y, radius, quest.isLit(mark.id));
    return true;
  }

  /** Shards and wonders whose ground has been seen; from afar those still to be found are small and faint. */
  function drawFinds(context, place, radius, isClose) {
    const { state, sites } = quest, faint = isClose ? 1 : 0.6;
    context.save();
    for (const shard of sites.shards) {
      if (state.shards.has(shard.id) || !explored.isSeen(shard.x, shard.z)) continue;
      const at = place(shard.x, shard.z);
      context.globalAlpha = faint;
      drawShard(context, at.x, at.y, radius * 0.95 * faint);
    }
    for (const wonder of theme.wonders ?? []) {
      const found = Boolean(state.waysides?.found.has(wonder.id));
      if (!found && !explored.isSeen(wonder.x, wonder.z)) continue;
      const at = place(wonder.x, wonder.z);
      context.globalAlpha = found ? 1 : faint;
      drawWonder(context, at.x, at.y, radius * (found ? 1 : faint), found);
    }
    context.restore();
  }

  function drawCores(context, place, radius) {
    for (const { x, z, won } of cores()) {
      const at = place(x, z);
      drawCore(context, at.x, at.y, won ? radius * 1.25 : radius, won);
    }
  }

  const cores = () => quest.sites.cores.map(({ id, home }) => ({
    x: home.x, z: home.z, name: theme.quest.cores.find((core) => core.id === id).name, won: quest.state.cores.has(id),
  }));

  /** Where the player is heading, a race or flight before the quest, as everywhere in the display: { x, z, name }, or null. */
  function goal() {
    const { key, id, target, wonder } = quest.heading(session.actor()), at = target ?? wonder;
    if (!at) return null;
    const core = key !== 'deliver' && theme.quest.cores.find((one) => one.relay === id);
    return { x: at.x, z: at.z, name: core ? core.name : wonder?.name ?? (id ? landmark(id).name : '') };
  }

  /** `lift` holds the diamond above the goal, with its tip on it. Returns where it was drawn. */
  function drawGoal(context, place, radius, lift = 0) {
    const target = goal();
    if (!target) return null;
    const at = place(target.x, target.z), y = at.y - radius * lift;
    drawTarget(context, at.x, y, radius);
    return { x: at.x, y, name: target.name };
  }

  /** The bearing from the player at `from` to the goal: a row of dots, so nobody takes it for a road. */
  function drawWay(context, place, from, width) {
    const target = goal();
    if (!target) return;
    const points = [place(from.x, from.z), place(target.x, target.z)];
    context.save();
    context.setLineDash([0.1, width * 2.5]);
    line(context, points, width * 1.9, theme.mapColors.plate);
    line(context, points, width * 1.3, '#fff');
    line(context, points, width * 0.8, colors.amber);
    context.restore();
  }

  return { isRelay, isRacing: () => Boolean(race()), isTurning: () => quest.turnedFor() < TURN_SHOWN, drawLinks, drawRaces, openRoads, drawMark, drawFinds, drawCores, drawGoal, drawWay, cores, goal, hasWonders: Boolean(theme.wonders?.length) };
}

/** One drawing for each quest line of the map key. */
export const keyDrawings = {
  goal: (context, x, y) => drawTarget(context, x, y, 9),
  steady: (context, x, y) => drawWind(context, [-11, -4, 3, 11].map((step) => ({ x: x + step, y })), 1.7, 'steady', windRoads.kinds.steady.color),
  quick: (context, x, y) => drawWind(context, [-11, -4, 3, 11].map((step) => ({ x: x + step, y })), 1.7, 'quick', windRoads.kinds.quick.color),
  race: (context, x, y) => drawRace(context, x, y, 8, false),
  lit: (context, x, y) => drawRelay(context, x, y, 7, true),
  dark: (context, x, y) => drawRelay(context, x, y, 8, false),
  core: (context, x, y) => drawCore(context, x, y, 9),
  won: (context, x, y) => drawCore(context, x, y, 10, true),
  wonder: (context, x, y) => drawWonder(context, x, y, 9, false),
  woken: (context, x, y) => drawWonder(context, x, y, 9, true),
  shard: (context, x, y) => drawShard(context, x, y, 9),
};
