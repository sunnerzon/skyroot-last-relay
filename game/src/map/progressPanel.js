// The page beside the map: what to do now, and how far the journey has come,
// one row for each thing to find. Every number is read from the running game.
import { LESSONS } from '../quest/questDirector.js';
import { windRoads } from '../theme/windRoads.js';
import { element } from '../ui/element.js';
import { drawCore, drawRelay, drawShard, drawTick, drawWind, drawWonder } from './questSymbols.js';
import { drawSample } from './sample.js';

export function createProgressPanel(root, steps, { theme, quest, explored, isLand, goalWords }) {
  const words = theme.text.progress, { relays, cores } = theme.quest, { state } = quest;
  const drawEye = (pen, x, y) => {
    Object.assign(pen, { lineWidth: 1.8, strokeStyle: '#9fd07c', fillStyle: '#9fd07c' });
    pen.beginPath();
    pen.ellipse(x, y, 9, 5.5, 0, 0, Math.PI * 2);
    pen.stroke();
    pen.beginPath();
    pen.arc(x, y, 2.8, 0, Math.PI * 2);
    pen.fill();
  };

  /** One count: its sign, its name, a bar in as many pieces as there are steps, and the number. */
  function tally(name, value, drawSign, parts) {
    const row = element('div', 'tally', root);
    drawSample(row, 22, drawSign);
    element('span', 'tally-name', row, name);
    const bar = element('span', 'tally-bar', row);
    for (const share of parts) element('i', '', element('span', '', bar)).style.width = `${Math.round(share * 100)}%`;
    element('b', 'tally-count', row, value);
  }
  function found(name, done, total, drawSign) {
    const parts = total > 12 ? [done / total] : Array.from({ length: total }, (_, index) => Number(index < done));
    tally(name, `${done}/${total}`, drawSign, parts);
  }

  function step(name, isDone) {
    const row = element('div', '', steps);
    drawSample(row, 20, (pen, x, y) => (isDone ? drawTick(pen, x, y, 6, '#9fe0a0') : drawTick(pen, x, y, 6, 'rgba(249, 234, 212, 0.25)')));
    row.style.opacity = isDone ? 1 : 0.75;
    element('span', '', row, name);
  }

  function refresh() {
    root.replaceChildren();
    steps.replaceChildren();
    const goal = element('div', 'map-goal', root), { line, away } = goalWords(), { waysides } = state;
    element('span', 'card-kicker', goal, words.now);
    element('b', '', goal, line);
    if (away) element('span', 'map-away', goal, away);

    const seen = explored.share(isLand), { roads } = quest.sites.roads;
    found(words.cores, state.cores.size, cores.length, (pen, x, y) => drawCore(pen, x, y, 9));
    found(words.relays, state.relays.size, relays.length, (pen, x, y) => drawRelay(pen, x, y, 7.5, true));
    tally(words.explored, `${Math.floor(seen * 100)}%`, drawEye, [seen]);
    if (waysides?.total) found(words.wonders, waysides.count, waysides.total, (pen, x, y) => drawWonder(pen, x, y, 9, true));
    found(words.roads, roads.filter(({ id }) => state.flights[id]).length, roads.length, (pen, x, y) => drawWind(pen, [-8, -2, 4, 9].map((step) => ({ x: x + step, y })), 1.5, 'steady', windRoads.kinds.steady.color));
    found(words.shards, state.shards.size, quest.sites.shards.length, (pen, x, y) => drawShard(pen, x, y, 9));

    step(words.learn, state.lesson >= LESSONS.done || state.cores.size > 0);
    step(words.seed, state.seedLit);
  }

  return { refresh };
}
