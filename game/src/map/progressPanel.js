// The page beside the map: what to do now, and how far the journey has come in
// three large counts. The first and last step are told beside the map key. Every number is read from the running game.
import { LESSONS } from '../quest/questDirector.js';
import { element } from '../ui/element.js';
import { drawShard, drawTick, drawWind, drawWonder } from './questSymbols.js';
import { drawSample } from './sample.js';

export function createProgressPanel(root, steps, { theme, quest, explored, isLand, goalWords }) {
  const words = theme.text.progress, { relays, cores } = theme.quest, { state } = quest;

  /** One count: its name, a bar in as many pieces as there are steps, and the number. */
  function tally(kind, value, parts) {
    const row = element('div', `tally tally-${kind}`, root), bar = element('span', 'tally-bar', row);
    element('span', 'tally-name', row, words[kind]);
    for (const share of parts) element('i', '', element('span', '', bar)).style.width = `${Math.round(share * 100)}%`;
    element('b', 'tally-count', row, value);
  }

  function find(rest, name, done, total, drawSign) {
    const box = element('span', '', rest);
    drawSample(box, 22, drawSign);
    element('span', '', box, `${name} ${done}/${total}`);
  }

  function step(name, isDone) {
    const row = element('div', '', steps);
    drawSample(row, 20, (pen, x, y) => (isDone ? drawTick(pen, x, y, 6, '#9fe0a0') : drawTick(pen, x, y, 6, 'rgba(246, 232, 206, 0.25)')));
    row.style.opacity = isDone ? 1 : 0.75;
    element('span', '', row, name);
  }

  function refresh() {
    root.replaceChildren();
    steps.replaceChildren();
    const goal = element('p', 'map-goal', root), { line, away } = goalWords(), { waysides } = state;
    element('span', '', goal, away ? `${words.now} \u00b7 ${away}` : words.now);
    element('b', '', goal, line);

    const seen = explored.share(isLand);
    tally('cores', `${state.cores.size}/${cores.length}`, cores.map((_, index) => Number(index < state.cores.size)));
    tally('relays', `${state.relays.size}/${relays.length}`, relays.map((_, index) => Number(index < state.relays.size)));
    tally('explored', `${Math.floor(seen * 100)}%`, [seen]);

    step(words.learn, state.lesson >= LESSONS.done || state.cores.size > 0);
    step(words.seed, state.seedLit);
    const rest = element('p', 'map-rest', root);
    if (waysides?.total) find(rest, words.wonders, waysides.count, waysides.total, (pen, x, y) => drawWonder(pen, x, y, 9, true));
    const { roads } = quest.sites.roads, flown = roads.filter(({ id }) => state.flights[id]).length;
    if (state.relays.size) find(rest, words.roads, flown, roads.length, (pen, x, y) => drawWind(pen, [-8, -2, 4, 9].map((step) => ({ x: x + step, y })), 1.5, 'steady', '#8fe2ff'));
    find(rest, words.shards, state.shards.size, quest.sites.shards.length, (pen, x, y) => drawShard(pen, x, y, 10));
  }

  return { refresh };
}
