// The goal card, top left: the one thing to do now, how far and which way it
// is, and how many Relays burn. The other counts wait on the world map.
import { element, onChange } from './element.js';
import { icon } from './icons.js';
import { createWhereabouts } from './distance.js';

const isTouch = () => document.body.classList.contains('touch');

export function createQuestTracker(root, { theme, quest }) {
  const { objectives } = theme.text, { state } = quest;
  const card = element('div', 'quest-card', root), top = element('div', 'card-top', card);
  const kicker = element('span', 'card-kicker', top), relays = element('span', 'card-aside', top);
  const line = element('div', 'quest-line', card), more = element('div', 'quest-more', card);
  more.innerHTML = icon('goal');
  const distance = element('span', '', more), region = element('span', 'quest-region', more);
  more.setAttribute('aria-live', 'off'); // it changes with every step
  const nameOf = (id) => theme.landmarks.find((mark) => mark.id === id).name;

  const head = onChange((words) => { kicker.textContent = words; });
  const say = onChange((words) => { line.textContent = words; });
  const tell = onChange((words) => { distance.textContent = words; more.hidden = !words; });
  const place = onChange((words) => { region.textContent = words; });
  const count = onChange((words) => { relays.textContent = words; });

  function wordsFor({ key, id }) {
    if (key === 'seek') return objectives.seek[id];
    if (key === 'deliver') return objectives.deliver(nameOf(id));
    if (key === 'lessonGlide' && isTouch()) return objectives.lessonGlideTouch;
    return objectives[key];
  }

  const whereTo = createWhereabouts(theme.text);

  /** Also returns the words, for the page beside the map. */
  function update(actor) {
    const objective = quest.heading(actor), { wonder } = objective;
    const words = wonder ? objectives.wonder : wordsFor(objective), away = whereTo(wonder ?? objective.target, actor.position);
    head(wonder ? objectives.aside : objectives.kicker);
    say(words);
    tell(away);
    place(away && objective.key === 'seek' ? objectives.near[objective.id] : '');
    count(objectives.relays(state.relays.size, theme.quest.relays.length));
    return { line: words, away };
  }

  return { update };
}
