// Top left: the one thing to do now, how far it is, the three towers and the
// shards. A tower's shape changes when it is lit, not only its colour.
import { element, onChange } from './element.js';
import { icon } from './icons.js';

const isTouch = () => document.body.classList.contains('touch');

export function createQuestTracker(root, { theme, quest, energy }) {
  const { objectives } = theme.text, { state } = quest;
  const line = element('div', 'quest-line', root), more = element('div', 'quest-more', root);
  const row = element('div', 'towers', root), shards = element('div', 'shards', root);
  const nameOf = (id) => theme.landmarks.find((mark) => mark.id === id).name;

  const towers = theme.quest.relays.map((id) => {
    const node = element('div', 'tower', row), mark = element('span', 'tower-mark', node), core = element('span', 'tower-core', node);
    element('span', 'tower-name', node, nameOf(id).replace(/ Relay$/, ''));
    return {
      id,
      coreId: theme.quest.cores.find((one) => one.relay === id).id,
      light: onChange((lit) => {
        mark.innerHTML = icon(lit ? 'towerLit' : 'towerDark');
        node.classList.toggle('lit', lit);
      }),
      fill: onChange((found) => {
        core.innerHTML = icon(found ? 'core' : 'coreDark');
        core.classList.toggle('found', found);
      }),
    };
  });

  const say = onChange((words) => { line.textContent = words; });
  const detail = onChange((words) => { more.textContent = words; });
  const count = onChange((words) => { shards.innerHTML = `${icon('shard')}<span>${words}</span>`; });

  function wordsFor({ key, id }) {
    if (key === 'seek') return objectives.seek[id];
    if (key === 'deliver') return objectives.deliver(nameOf(id));
    if (key === 'lessonGlide' && isTouch()) return objectives.lessonGlideTouch;
    return objectives[key];
  }

  /** Distance, or how a running trial is going. */
  function progressOf({ target, trial }, position) {
    if (trial?.stage === 'running') {
      const clock = trial.timeLeft === undefined ? '' : `   ${Math.max(0, trial.timeLeft).toFixed(1)} s`;
      return { words: `${trial.progress} / ${trial.total}${clock}`, late: trial.timeLeft < 3 };
    }
    if (!target) return { words: '', late: false };
    const away = Math.hypot(target.x - position.x, target.z - position.z);
    return { words: away < 12 ? '' : `${Math.round(away / 5) * 5} m`, late: false };
  }

  function update(actor) {
    const objective = quest.objective(actor), { words, late } = progressOf(objective, actor.position);
    say(wordsFor(objective));
    detail(words);
    more.classList.toggle('quest-late', late);
    for (const tower of towers) {
      tower.light(state.relays.has(tower.id));
      tower.fill(state.cores.has(tower.coreId));
    }
    const extra = energy.max - theme.quest.wind.base;
    count(`${state.shards.size} / ${quest.sites.shards.length}${extra ? `   +${extra} wind` : ''}`);
  }

  return { update };
}
