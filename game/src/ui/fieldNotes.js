// Words over the world: large announcements, the prompt for E, and one-line
// notes. Announcements wait their turn; a new region gives way to better news.
const REGION = 3.2, DISCOVERY = 4.6, NOTE = 3.2, UNREAD = 2.5; // seconds on screen

/**
 * `held` says what leaves no room for large words now: 'trial', 'prompt',
 * 'choice' or null. Great news waits for the first two; beside a choice, which
 * may stay for long, it is told in one line instead.
 */
export function createFieldNotes(root, held = () => null) {
  const find = (name) => root.querySelector(name);
  const place = find('.place'), kicker = find('.place-kicker'), title = find('.place-name'), words = find('.place-words');
  const prompt = find('.prompt'), key = find('.prompt-key'), promptWords = find('.prompt-words'), note = find('.note');
  const matters = (news) => news.isGreat || news.detail;
  let queue = [], showing = 0, noteLeft = 0, current = null;

  function present(news) {
    kicker.textContent = news.kicker;
    title.textContent = news.name;
    words.textContent = news.detail;
    place.classList.toggle('discovery', news.isGreat);
    place.classList.add('shown');
    showing = news.isGreat ? DISCOVERY : REGION;
    current = news;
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

  /** Takes the big words away at once. What was hardly read yet comes again; a plain region name does not. */
  function clearPlace() {
    if (!showing && !queue.length) return;
    if (showing > UNREAD) queue.unshift(current);
    queue = queue.filter(matters);
    showing = 0;
    place.classList.remove('shown');
  }

  /** The prompt near something usable; without a key it only informs. */
  function showPrompt(keyName, promptText) {
    prompt.classList.toggle('shown', Boolean(promptText));
    if (!promptText) return false;
    prompt.classList.toggle('idle', !keyName);
    key.textContent = keyName ?? '';
    promptWords.textContent = promptText;
    return true;
  }
  function jot(line) {
    note.textContent = line;
    note.classList.add('shown');
    noteLeft = NOTE;
  }

  function update(dt) {
    const reason = held();
    root.classList.toggle('crowded', Boolean(reason));
    if (reason) clearPlace();
    if (reason === 'choice' && !noteLeft) {
      const great = queue.find((news) => news.isGreat);
      queue = queue.filter((news) => news !== great);
      if (great) jot(great.name);
    }
    showing = Math.max(0, showing - dt);
    if (!showing) {
      if (queue.length && !reason) present(queue.shift());
      else place.classList.remove('shown');
    }
    noteLeft = Math.max(0, noteLeft - dt);
    if (!noteLeft) note.classList.remove('shown');
  }

  return { announce, hush, showPrompt, jot, update };
}
