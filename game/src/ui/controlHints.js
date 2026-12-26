// Bottom left: the few keys that matter for the way you are moving now.
import { element, onChange } from './element.js';
import { LESSONS } from '../quest/questDirector.js';

export function createControlHints(root, text) {
  const show = onChange((mode) => {
    root.textContent = '';
    for (const [key, words] of text.hints[mode]) {
      const hint = element('span', 'hint', root);
      if (key === 'M') hint.classList.add('map-hint-key');
      element('kbd', '', hint, key);
      element('span', '', hint, words);
    }
  });
  /** On foot the first lessons ask for their own keys. */
  const lesson = ({ traveller, quest, actor }) => (quest.choice(actor())?.type === 'relays' ? 'choose' : traveller.mode !== 'ground' ? null : quest.state.lesson < LESSONS.lift ? 'first' : quest.state.lesson === LESSONS.glide ? 'rise' : null);
  return { update: (session) => show(session.riding ? 'ride' : lesson(session) ?? session.traveller.mode) };
}
