// Loading, title and pause: one panel in three states, with the sound
// controls and a question before a saved journey is erased.
import { element } from './element.js';
import { icon } from './icons.js';

const FADE = 600; // milliseconds the title takes to leave, as in menus.css

export function createTitleScreen(panel, text, { onStart, onRestart, sound }) {
  const find = (name) => panel.querySelector(name);
  const loading = find('.loading'), menu = find('.menu'), confirm = find('.confirm');
  const start = find('.start'), restart = find('.restart'), mute = find('.sound-mute'), volume = find('.sound-volume');
  let leaving = 0;

  const say = (name, words) => { find(name).textContent = words; };
  document.title = `${text.title}: ${text.subtitle}`;
  say('.premise', text.premise);
  say('.loading-words', text.loading);
  say('.touch-words', text.touchControls);
  say('.confirm-words', text.eraseQuestion);
  say('.confirm-yes', text.eraseYes);
  say('.confirm-no', text.eraseNo);
  for (const [key, meaning] of text.controls) {
    const row = element('div', '', find('.controls'));
    element('dt', '', row, key);
    element('dd', '', row, meaning);
  }

  function ask(asking) {
    confirm.hidden = !asking;
    restart.hidden = asking;
    (asking ? find('.confirm-no') : start).focus({ preventScroll: true });
  }
  function showSound() {
    mute.innerHTML = `${icon(sound.muted ? 'silent' : 'sound')}<span>${sound.muted ? text.unmute : text.mute}</span>`;
    volume.value = Math.round(sound.volume * 100);
  }

  start.addEventListener('click', () => onStart());
  restart.addEventListener('click', () => ask(true));
  find('.confirm-no').addEventListener('click', () => ask(false));
  find('.confirm-yes').addEventListener('click', () => onRestart());
  volume.setAttribute('aria-label', text.volume);
  volume.addEventListener('input', () => {
    sound.setVolume(volume.value / 100);
    showSound();
  });
  mute.addEventListener('click', () => {
    sound.setMuted(!sound.muted);
    showSound();
  });

  const showProgress = (share) => { find('.loading-bar i').style.transform = `scaleX(${share})`; };

  /** state: 'title' before the first step, 'paused' afterwards. */
  function show(state, hasJourney) {
    const paused = state === 'paused';
    clearTimeout(leaving);
    panel.hidden = false;
    panel.classList.remove('leaving');
    panel.classList.toggle('paused', paused);
    panel.dataset.mode = state;
    loading.hidden = true;
    menu.hidden = false;
    say('h1', paused ? text.paused : text.title);
    say('.restart', paused ? text.eraseSave : text.restart);
    say('.start', paused ? text.back : hasJourney ? text.resume : text.start);
    ask(false);
    restart.hidden = !hasJourney;
    showSound();
    start.focus({ preventScroll: true });
  }
  /** The title fades off the world; the pause screen is gone at once. */
  function hide() {
    document.activeElement?.blur();
    clearTimeout(leaving);
    if (panel.dataset.mode !== 'title') {
      panel.hidden = true;
      return;
    }
    panel.classList.add('leaving');
    leaving = setTimeout(() => { panel.hidden = true; }, FADE);
  }
  function fail(words) {
    loading.hidden = false;
    menu.hidden = true;
    say('.loading-words', words);
    find('.loading-bar').hidden = true;
  }

  say('h1', text.title);
  say('.subtitle', text.subtitle);
  panel.dataset.mode = 'loading';
  return { showProgress, show, hide, fail };
}
