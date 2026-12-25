// The running trial, large enough to read in a glance: its sign and colour,
// how far it has come and what is running out.
import { element, onChange } from './element.js';
import { icon } from './icons.js';

const SIGNS = { glideCatch: 'tide', gateRun: 'gate', wispChase: 'wisp' };
const HURRY = 3;

export function createTrialPanel(root, { theme, quest }) {
  const { trials: words } = theme.text, hud = root.parentElement;
  const sign = element('div', 'trial-sign', root), body = element('div', 'trial-body', root), clock = element('div', 'trial-clock', root);
  const name = element('div', 'trial-name', body), count = element('div', 'trial-count', body), pips = element('div', 'trial-pips', body);
  const warn = element('div', 'trial-warn', root);

  const choose = onChange((kind) => {
    root.hidden = !kind;
    hud.classList.toggle('on-trial', Boolean(kind));
    if (!kind) return;
    root.style.setProperty('--trial', theme.quest.colors.trials[kind]);
    sign.innerHTML = icon(SIGNS[kind]);
    name.textContent = words[kind].name;
  });
  const say = onChange((text) => { count.textContent = text; });
  const tick = onChange((text) => { clock.textContent = text; });
  const caution = onChange((text) => { warn.textContent = text; });
  const mark = onChange((state) => {
    const [done, total] = state.split('/').map(Number);
    pips.replaceChildren();
    for (let i = 0; i < total; i++) element('i', i < done ? 'done' : i === done ? 'now' : '', pips);
    if (done === 0) return;
    count.classList.remove('beat');
    void count.offsetWidth; // starts the beat again
    count.classList.add('beat');
  });

  const readers = {
    gateRun: ({ progress, total, timeLeft }) => ({ words: words.gateRun.count(progress + 1, total), done: `${progress}/${total}`, clock: Math.max(0, timeLeft).toFixed(1), hurry: timeLeft < HURRY }),
    wispChase: ({ reached, stops, stage, patienceLeft }) => ({
      words: `${reached}/${stops}`, done: `${reached}/${stops}`, clock: '', hurry: patienceLeft !== null,
      warn: stage === 'caught' ? words.wispChase.take : patienceLeft === null ? '' : words.wispChase.stray(Math.ceil(patienceLeft)),
    }),
    glideCatch: ({ distance, span }) => ({ words: words.glideCatch.count(Math.round(distance)), done: `${Math.min(9, Math.max(0, Math.floor((1 - distance / span) * 10)))}/10`, clock: '' }),
  };

  function update() {
    const trial = quest.running();
    choose(trial?.core.trial ?? null);
    if (!trial) return;
    const now = readers[trial.core.trial](trial);
    say(now.words);
    tick(now.clock);
    mark(now.done);
    caution(now.warn ?? '');
    root.classList.toggle('hurry', Boolean(now.hurry));
  }
  return { update };
}
