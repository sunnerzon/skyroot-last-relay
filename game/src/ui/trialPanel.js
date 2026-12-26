// The running trial in a card under the goal: its sign and colour, how
// far it has come and what is running out. The bar lights only what is behind you.
import { element, onChange } from './element.js';
import { icon } from './icons.js';
import { readable } from './distance.js';

const SIGNS = { glideCatch: 'tide', gateRun: 'gate', wispChase: 'wisp', windFlight: 'stream' };
const HURRY = 3;

export function createTrialPanel(root, { theme, quest }) {
  const { trials: words } = theme.text, hud = root.parentElement;
  const sign = element('div', 'trial-sign', root), name = element('div', 'trial-name', root);
  const count = element('div', 'trial-count', root), clock = element('div', 'trial-clock', root), pips = element('div', 'trial-pips', root);

  /** A trial's kind, with that of its wind road after a space. */
  const choose = onChange((name) => {
    const [kind, wind] = name.split(' ');
    root.hidden = !kind;
    hud.classList.toggle('on-trial', Boolean(kind));
    if (!kind) return;
    root.style.setProperty('--trial', theme.quest.colors.trials[kind] ?? theme.windRoads.kinds[wind].color);
    sign.innerHTML = icon(SIGNS[kind]);
  });
  const say = onChange((text) => { count.textContent = text; });
  const tick = onChange((text) => { clock.textContent = text; });
  const head = onChange((text) => { name.textContent = text; });
  const mark = onChange((state) => {
    const [done, total] = state.split('/').map(Number);
    pips.replaceChildren();
    for (let i = 0; i < total; i++) element('i', i < done ? 'done' : '', pips);
    if (done === 0) return;
    count.classList.remove('beat');
    void count.offsetWidth; // starts the beat again
    count.classList.add('beat');
  });

  const readers = {
    gateRun: ({ progress, total, timeLeft }) => ({ words: words.gateRun.count(progress + 1, total), done: `${progress}/${total}`, clock: words.gateRun.clock(Math.max(0, timeLeft).toFixed(1)), hurry: timeLeft < HURRY }),
    windFlight: ({ road, hits, progress, total, elapsed }) => ({
      words: words.windFlight.count(progress, total), done: `${progress}/${total}`, clock: words.windFlight.clock(elapsed.toFixed(1)),
      hurry: hits < progress, warn: hits < progress ? words.windFlight.missed(progress - hits) : words.windFlight[road.kind],
    }),
    wispChase: ({ reached, stops, stage, patienceLeft }) => ({
      words: `${reached}/${stops}`, done: `${reached}/${stops}`, clock: '', hurry: patienceLeft !== null,
      warn: stage === 'caught' ? words.wispChase.take : patienceLeft === null ? '' : words.wispChase.stray(Math.ceil(patienceLeft)),
    }),
    glideCatch: ({ distance, span }) => ({ words: words.glideCatch.count(readable(distance)), done: `${Math.min(9, Math.max(0, Math.floor((1 - distance / span) * 10)))}/10`, clock: '' }),
  };

  function update() {
    const trial = quest.running();
    choose(trial ? `${trial.core.trial} ${trial.road?.kind ?? ''}` : '');
    if (!trial) return;
    const now = readers[trial.core.trial](trial);
    say(now.words);
    tick(now.clock);
    mark(now.done);
    head(now.warn || (words[trial.core.id] ?? words[trial.core.trial]).name);
    root.classList.toggle('hurry', Boolean(now.hurry));
  }
  return { update };
}
