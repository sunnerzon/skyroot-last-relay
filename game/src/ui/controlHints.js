// Bottom left: the few keys that matter for the way you are moving now.
import { element, onChange } from './element.js';

export function createControlHints(root, text) {
  const show = onChange((mode) => {
    root.textContent = '';
    for (const [key, words] of text.hints[mode]) {
      const hint = element('span', 'hint', root);
      element('kbd', '', hint, key);
      element('span', '', hint, words);
    }
  });
  return { update: ({ riding, traveller, quest }) => show(riding ? 'ride' : traveller.mode === 'ground' && quest.state.lesson < 1 ? 'first' : traveller.mode) };
}
