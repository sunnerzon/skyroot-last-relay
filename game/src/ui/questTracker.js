// Top left: the one thing to do now, how far it is, and one row of counts: the
// three towers, the shards and the wonders. A tower's shape changes when it is
// lit, not only its colour; a sun on it means its core is in your pack.
import { element, onChange } from './element.js';
import { icon } from './icons.js';
import { readable } from './distance.js';

const isTouch = () => document.body.classList.contains('touch');

export function createQuestTracker(root, { theme, quest }) {
  const { objectives } = theme.text, { state } = quest;
  const card = element('div', 'quest-card', root), line = element('div', 'quest-line', card), more = element('div', 'quest-more', card);
  const counts = element('div', 'counts', root), row = element('div', 'towers', counts);
  const shards = element('span', 'count', counts), wonders = element('span', 'count', counts);
  more.setAttribute('aria-live', 'off'); // it changes with every step
  const nameOf = (id) => theme.landmarks.find((mark) => mark.id === id).name;

  const towers = theme.quest.relays.map((id) => {
    const node = element('div', 'tower', row), mark = element('span', 'tower-mark', node), core = element('span', 'tower-core', node);
    node.title = nameOf(id);
    core.innerHTML = icon('core');
    return {
      id,
      coreId: theme.quest.cores.find((one) => one.relay === id).id,
      light: onChange((lit) => {
        mark.innerHTML = icon(lit ? 'towerLit' : 'towerDark');
        node.classList.toggle('lit', lit);
      }),
      fill: onChange((found) => node.classList.toggle('held', found)),
    };
  });

  const say = onChange((words) => { line.textContent = words; });
  const detail = onChange((words) => { more.textContent = words; });
  const count = onChange((words) => { shards.innerHTML = `${icon('shard')}<span>${words}</span>`; });

  const wake = onChange((words) => { wonders.innerHTML = `${icon('wonder')}<span>${words}</span>`; });

  function wordsFor({ key, id }) {
    if (key === 'seek') return objectives.seek[id];
    if (key === 'deliver') return objectives.deliver(nameOf(id));
    if (key === 'lessonGlide' && isTouch()) return objectives.lessonGlideTouch;
    return objectives[key];
  }

  /** How far, and which way. */
  function whereTo(target, position) {
    if (!target) return '';
    const away = Math.hypot(target.x - position.x, target.z - position.z);
    const turn = Math.atan2(target.x - position.x, position.z - target.z) / (Math.PI / 4);
    return away < 12 ? '' : theme.text.whereabouts(readable(away), theme.text.headings[(Math.round(turn) + 8) % 8]);
  }

  function update(actor) {
    const objective = quest.objective(actor), { wonder } = objective;
    say(wonder ? objectives.wonder : wordsFor(objective));
    detail(whereTo(wonder ?? objective.target, actor.position));
    for (const tower of towers) {
      tower.light(state.relays.has(tower.id));
      tower.fill(state.cores.has(tower.coreId));
    }
    count(`${state.shards.size}/${quest.sites.shards.length}`);
    wake(`${state.waysides.count}/${state.waysides.total}`);
  }

  return { update };
}
