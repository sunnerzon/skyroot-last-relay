// Bottom right: how you are moving, and how much wind is left to spend.
import { element, onChange } from './element.js';
import { icon } from './icons.js';

const drawingFor = { ground: 'walk', air: 'glide', glide: 'glide', stream: 'stream', swim: 'swim', ride: 'ride', boost: 'ride' };

/** The one word for what the player is doing. */
export function movementMode({ traveller, skiff, riding }) {
  if (riding) return skiff.boosting ? 'boost' : 'ride';
  return traveller.mode === 'glide' && traveller.stream ? 'stream' : traveller.mode;
}

export function createWindGauge(root, text) {
  const head = element('div', 'gauge-head', root), mode = element('span', 'gauge-mode', head), level = element('span', 'gauge-level', head);
  const fill = element('i', '', element('div', 'gauge-bar', root));
  const name = onChange((key) => { mode.innerHTML = `${icon(drawingFor[key])}<span>${text.modes[key]}</span>`; });
  const amount = onChange((words) => { level.textContent = words; });

  function update(session) {
    const { energy } = session, key = movementMode(session);
    name(key);
    amount(`${Math.round(energy.level)} / ${energy.max}`);
    fill.style.transform = `scaleX(${(energy.level / energy.max).toFixed(3)})`;
    root.classList.toggle('flowing', key === 'stream');
    root.classList.toggle('spent', energy.spent);
  }

  return { update };
}
