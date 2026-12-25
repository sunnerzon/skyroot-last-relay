// The quest as both maps show it: relays, the light between them, open wind,
// what is still to be found, and where to go next.
import { drawCore, drawRelay, drawShard, drawTarget } from './questSymbols.js';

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

  /** Cores not yet won, and shards seen but not yet taken. */
  function drawFinds(context, place, radius) {
    for (const shard of quest.sites.shards) {
      if (quest.state.shards.has(shard.id) || !explored.isSeen(shard.x, shard.z)) continue;
      const at = place(shard.x, shard.z);
      drawShard(context, at.x, at.y, radius);
    }
    for (const core of quest.sites.cores) {
      if (quest.state.cores.has(core.id)) continue;
      const at = place(core.home.x, core.home.z);
      drawCore(context, at.x, at.y, radius);
    }
  }

  /** Would a core still out there sit on a name written just below (x, y)? */
  function crowdsBelow(place, x, y, reach) {
    return quest.sites.cores.some((core) => {
      const at = place(core.home.x, core.home.z);
      return !quest.state.cores.has(core.id) && Math.abs(at.x - x) < 60 && at.y > y && at.y < y + reach;
    });
  }

  function drawGoal(context, place, radius) {
    const { target } = quest.objective(session.actor());
    if (!target) return;
    const at = place(target.x, target.z);
    drawTarget(context, at.x, at.y, radius);
  }

  return { drawLinks, drawMark, drawFinds, crowdsBelow, drawGoal };
}

/** One drawing for each line of the map key. */
export const keyDrawings = {
  lit: (context, x, y) => drawRelay(context, x, y, 7, true),
  dark: (context, x, y) => drawRelay(context, x, y, 8, false),
  core: (context, x, y) => drawCore(context, x, y, 8),
  shard: (context, x, y) => drawShard(context, x, y, 8),
};
