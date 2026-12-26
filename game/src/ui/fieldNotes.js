// Words over the world: large announcements, the prompt for E, and one-line
// notes. Announcements wait their turn; a new region gives way to better news.
const REGION = 3.2, DISCOVERY = 4.6, NOTE = 3.2; // seconds on screen

/** `held` says when nothing large may be shown; great news then waits. */
export function createFieldNotes(root, held = () => false) {
  const find = (name) => root.querySelector(name);
  const place = find('.place'), kicker = find('.place-kicker'), title = find('.place-name'), words = find('.place-words');
  const prompt = find('.prompt'), key = find('.prompt-key'), promptWords = find('.prompt-words'), note = find('.note');
  let queue = [], showing = 0, noteLeft = 0;

  function present(news) {
    kicker.textContent = news.kicker;
    title.textContent = news.name;
    words.textContent = news.detail;
    place.classList.toggle('discovery', news.isGreat);
    place.classList.add('shown');
    showing = news.isGreat ? DISCOVERY : REGION;
  }

  /** Big words in the sky. `isGreat` news pushes out plain region names. */
  function announce(kickerWords, name, isGreat = false, detail = '') {
    if (isGreat) {
      queue = queue.filter((news) => news.isGreat);
      if (showing && !place.classList.contains('discovery')) showing = 0;
    } else if (showing || queue.length) return;
    queue.push({ kicker: kickerWords, name, isGreat, detail });
  }
  function hush() {
    queue = [];
    showing = noteLeft = 0;
    place.classList.remove('shown');
    note.classList.remove('shown');
  }

  /** Takes the big words away at once, and whatever plain region name was waiting. */
  function clearPlace() {
    if (!showing && !queue.length) return;
    queue = queue.filter((news) => news.isGreat);
    showing = 0;
    place.classList.remove('shown');
  }

  /** The prompt near something usable; without a key it only informs. */
  function showPrompt(keyName, promptText) {
    prompt.classList.toggle('shown', Boolean(promptText));
    if (!promptText) return;
    prompt.classList.toggle('idle', !keyName);
    key.textContent = keyName ?? '';
    promptWords.textContent = promptText;
  }
  function jot(line) {
    note.textContent = line;
    note.classList.add('shown');
    noteLeft = NOTE;
  }

  function update(dt) {
    showing = Math.max(0, showing - dt);
    if (!showing) {
      if (queue.length && !held()) present(queue.shift());
      else place.classList.remove('shown');
    }
    noteLeft = Math.max(0, noteLeft - dt);
    if (!noteLeft) note.classList.remove('shown');
  }

  return { clearPlace, announce, hush, showPrompt, jot, update };
}
