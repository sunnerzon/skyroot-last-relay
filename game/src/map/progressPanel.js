// The page beside the map: what to do now, and how far the journey has come in
// three large counts. The first and last step are told beside the map key. Every number is read from the running game.
import { LESSONS } from '../quest/questDirector.js';
import { element } from '../ui/element.js';
import { drawCore, drawRelay, drawTick, drawWonder } from './questSymbols.js';
import { drawSample } from './sample.js';

export function createProgressPanel(root, steps, { theme, quest, explored, isLand, goalWords }) {
  const words = theme.text.progress, { relays, cores } = theme.quest, { state } = quest;

  /** One count: its signs, its name and the number. */
  function tally(name, done, total, signs, drawSign) {
    const row = element('div', `tally${done === total ? ' done' : ''}`, root), pips = element('span', 'pips', row);
    for (let index = 0; index < signs; index++) drawSample(pips, 46, (pen, x, y) => drawSign(pen, x, y, index));
    element('span', 'tally-name', row, name);
    const count = element('b', 'tally-count', row, String(done));
    element('i', '', count, `/${total}`);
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
    element('span', '', goal, away ? `${words.now}  ${away}` : words.now);
    element('b', '', goal, line);

    tally(words.cores, state.cores.size, cores.length, cores.length, (pen, x, y, index) => {
      pen.globalAlpha = state.cores.has(cores[index].id) ? 1 : 0.3;
      drawCore(pen, x, y, 19);
    });
    tally(words.relays, state.relays.size, relays.length, relays.length, (pen, x, y, index) => {
      const lit = quest.isLit(relays[index]);
      pen.globalAlpha = lit ? 1 : 0.4;
      drawRelay(pen, x, y, 16, lit);
    });
    if (waysides?.total) tally(words.wonders, waysides.count, waysides.total, 1, (pen, x, y) => drawWonder(pen, x, y, 18, true));

    step(words.learn, state.lesson >= LESSONS.done || state.cores.size > 0);
    step(words.seed, state.seedLit);
    const rest = element('p', 'map-rest', root);
    element('span', '', rest, `${words.shards} ${state.shards.size}/${quest.sites.shards.length}`);
    element('span', '', rest, `${words.explored} ${Math.floor(explored.share(isLand) * 100)}%`);
  }

  return { refresh };
}
