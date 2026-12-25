// The quest as both maps show it: relays, the light between them, open wind,
// what is still to be found, and where to go next.
import { drawCore, drawRelay, drawTarget, drawShard, drawWonder } from './questSymbols.js';

export function createQuestLayer({ theme, session }) {
  const { quest, explored } = session, { relays, seed, colors } = theme.quest;
  const landmark = (id) => theme.landmarks.find((mark) => mark.id === id);
  const heart = landmark(seed);

  function line(context, points, width, color) {
    context.beginPath();
    points.forEach(({ x, y }, index) => (index ? context.lineTo(x, y) : context.moveTo(x, y)));
    context.lineCap = context.lineJoin = 'round';
    context.lineWidth = width;
    context.strokeStyle = color;
    context.stroke();
  }

  /** Open rivers of wind, and a line of light from every lit relay to the ring. */
  function drawLinks(context, place, width) {
    for (const current of quest.sites.currents) {
      if (current.opensWith && !quest.isLit(current.opensWith)) continue;
      const points = current.points.map(({ x, z }) => place(x, z));
      line(context, points, width * 1.3, 'rgba(23, 42, 50, 0.35)');
      line(context, points, width * 0.6, 'rgba(246, 252, 250, 0.9)');
    }
    for (const id of relays) {
      if (!quest.isLit(id)) continue;
      const from = landmark(id), points = [place(from.x, from.z), place(heart.x, heart.z)];
      line(context, points, width * 2.2, theme.mapColors.ink);
      line(context, points, width * 1.2, colors.light);
    }
  }

  /** Draws `mark` when it is a relay; says whether it did. */
  function drawMark(context, x, y, radius, mark) {
    if (!relays.includes(mark.id)) return false;
    drawRelay(context, x, y, radius, quest.isLit(mark.id));
    return true;
  }

  /** Shards and wonders whose ground has been seen. */
  function drawFinds(context, place, radius) {
    const { state, sites } = quest;
    for (const shard of sites.shards) {
      if (state.shards.has(shard.id) || !explored.isSeen(shard.x, shard.z)) continue;
      const at = place(shard.x, shard.z);
      drawShard(context, at.x, at.y, radius * 0.7);
    }
    for (const wonder of theme.wonders ?? []) {
      const found = Boolean(state.waysides?.found.has(wonder.id));
      if (!found && !explored.isSeen(wonder.x, wonder.z)) continue;
      const at = place(wonder.x, wonder.z);
      drawWonder(context, at.x, at.y, radius * 0.72, found);
    }
  }

  function drawCores(context, place, radius) {
    for (const { x, z, won } of cores()) {
      const at = place(x, z);
      drawCore(context, at.x, at.y, won ? radius * 0.8 : radius, won);
    }
  }

  const cores = () => quest.sites.cores.map(({ id, home }) => ({
    x: home.x, z: home.z, name: theme.quest.cores.find((core) => core.id === id).name, won: quest.state.cores.has(id),
  }));
  const goal = () => quest.objective(session.actor()).target;

  /** `lift` holds the diamond above the goal, with its tip on it. Returns where it was drawn. */
  function drawGoal(context, place, radius, lift = 0) {
    const target = goal();
    if (!target) return null;
    const at = place(target.x, target.z), y = at.y - radius * lift;
    drawTarget(context, at.x, y, radius);
    return { x: at.x, y };
  }

  /** A dashed line from the player at `from` to the goal. */
  function drawWay(context, place, from, width) {
    const target = goal();
    if (!target) return;
    const points = [place(from.x, from.z), place(target.x, target.z)];
    context.save();
    line(context, points, width * 2, theme.mapColors.ink);
    context.setLineDash([width * 2.6, width * 2.2]);
    line(context, points, width, colors.amber);
    context.restore();
  }

  return { drawLinks, drawMark, drawFinds, drawCores, drawGoal, drawWay, cores, hasWonders: Boolean(theme.wonders?.length) };
}

/** One drawing for each quest line of the map key. */
export const keyDrawings = {
  goal: (context, x, y) => drawTarget(context, x, y, 9),
  lit: (context, x, y) => drawRelay(context, x, y, 7, true),
  dark: (context, x, y) => drawRelay(context, x, y, 8, false),
  core: (context, x, y) => drawCore(context, x, y, 9),
  won: (context, x, y) => drawCore(context, x, y, 10, true),
  wonder: (context, x, y) => drawWonder(context, x, y, 9, false),
};
