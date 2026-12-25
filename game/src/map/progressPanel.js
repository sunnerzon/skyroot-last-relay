// The page beside the map: what to do now, how far the journey has come and
// what is still out there. Every number is read from the running game.
import { LESSONS } from '../quest/questDirector.js';
import { element } from '../ui/element.js';
import { drawCore, drawRelay, drawShard, drawTick, drawWonder } from './questSymbols.js';
import { drawSample } from './sample.js';

export function createProgressPanel(root, { theme, quest, explored, isLand, goalWords }) {
  const words = theme.text.progress, { relays, cores } = theme.quest, { state } = quest;

  function step(name, done, total, drawPip) {
    const row = element('div', `step${done === total ? ' done' : ''}`, root);
    drawSample(element('span', 'step-mark', row), 20, (pen, x, y) => {
      if (done === total) drawTick(pen, x, y, 6, '#172a32');
    });
    element('span', 'step-name', row, name);
    if (!drawPip) return;
    element('b', 'step-count', row, `${done}/${total}`);
    const pips = element('span', 'pips', row);
    for (let index = 0; index < total; index++) drawSample(pips, 34, (pen, x, y) => drawPip(pen, x, y, index));
  }

  function stat(name, value, draw) {
    const box = element('div', 'stat', root.lastChild);
    if (draw) drawSample(box, 26, draw);
    element('b', '', box, value);
    element('span', '', box, name);
  }

  function refresh() {
    root.replaceChildren();
    const goal = element('p', 'map-goal', root);
    element('span', '', goal, words.now);
    element('b', '', goal, goalWords());

    step(words.learn, Number(state.lesson >= LESSONS.done || state.cores.size > 0), 1);
    step(words.cores, state.cores.size, cores.length, (pen, x, y, index) => {
      pen.globalAlpha = state.cores.has(cores[index].id) ? 1 : 0.32;
      drawCore(pen, x, y, 14);
    });
    step(words.relays, state.relays.size, relays.length, (pen, x, y, index) => {
      const lit = quest.isLit(relays[index]);
      pen.globalAlpha = lit ? 1 : 0.45;
      drawRelay(pen, x, y, 12, lit);
    });
    step(words.seed, Number(state.seedLit), 1);

    element('div', 'stats', root);
    const { waysides } = state;
    if (waysides?.total) stat(words.wonders, `${waysides.count}/${waysides.total}`, (pen, x, y) => drawWonder(pen, x, y, 10, true));
    stat(words.shards, `${state.shards.size}/${quest.sites.shards.length}`, (pen, x, y) => drawShard(pen, x, y, 11));
    stat(words.explored, `${Math.floor(explored.share(isLand) * 100)}%`);
  }

  return { refresh };
}
