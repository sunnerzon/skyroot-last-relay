// The short reckoning after the finale, and the way back into the world.
import { element } from './element.js';

const clock = (seconds) => `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, '0')}`;

export function createResultsPanel(root, text, onExplore) {
  const words = text.results, panel = element('div', 'results-panel', root);
  element('div', 'results-kicker', panel, words.kicker);
  element('h2', '', panel, words.title);
  element('p', '', panel, words.words);
  const list = element('dl', '', panel);
  const figures = Object.fromEntries(['time', 'shards', 'landmarks', 'falls'].map((name) => {
    const cell = element('div', '', list);
    element('dt', '', cell, words[name]);
    return [name, element('dd', '', cell)];
  }));
  const explore = element('button', 'explore', panel, words.explore);
  explore.type = 'button';
  explore.addEventListener('click', onExplore);

  function show({ quest, journey }, landmarks) {
    const { state, sites } = quest;
    figures.time.textContent = clock(state.elapsed);
    figures.shards.textContent = `${state.shards.size} / ${sites.shards.length}`;
    figures.landmarks.textContent = `${journey.discovered.size} / ${landmarks.length}`;
    figures.falls.textContent = state.falls;
    root.hidden = false;
    explore.focus({ preventScroll: true });
  }
  function hide() {
    root.hidden = true;
    explore.blur();
  }

  return { show, hide };
}
