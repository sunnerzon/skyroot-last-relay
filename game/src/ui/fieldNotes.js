// Words over the world: the goal, region names, discoveries and prompts.
const REGION_SECONDS = 3.6, DISCOVERY_SECONDS = 5.2, NOTE_SECONDS = 2.4;

export function createFieldNotes(root, { landmarks, journey, text }) {
  const find = (name) => root.querySelector(name);
  const goal = find('.goal'), count = find('.goal-count'), pips = find('.goal-pips');
  const place = find('.place'), placeKicker = find('.place-kicker'), placeName = find('.place-name');
  const prompt = find('.prompt'), promptKey = find('.prompt-key'), promptWords = find('.prompt-words'), note = find('.note');
  const queue = [];
  let showing = 0, noteLeft = 0, currentPrompt = '';

  for (const mark of landmarks) {
    const pip = document.createElement('i');
    pip.dataset.id = mark.id;
    pips.append(pip);
  }

  function refreshGoal() {
    goal.textContent = journey.isComplete() ? text.allFound : text.objective;
    count.textContent = `${journey.discovered.size} / ${landmarks.length}`;
    for (const pip of pips.children) pip.classList.toggle('found', journey.discovered.has(pip.dataset.id));
  }

  /** Large title in the upper middle; discoveries push region names aside. */
  function announce(kicker, name, isDiscovery) {
    if (isDiscovery) {
      for (let i = queue.length - 1; i >= 0; i--) if (!queue[i].isDiscovery) queue.splice(i, 1);
      if (!place.classList.contains('discovery')) showing = 0;
    }
    queue.push({ kicker, name, isDiscovery });
  }

  /** Drops every waiting title. */
  function hush() {
    queue.length = 0;
  }

  function showPrompt(key, words) {
    const wanted = words ? `${key} ${words}` : '';
    if (wanted === currentPrompt) return;
    currentPrompt = wanted;
    prompt.classList.toggle('shown', Boolean(words));
    if (!words) return;
    promptKey.textContent = key;
    promptWords.textContent = words;
  }

  function jot(words) {
    note.textContent = words;
    note.classList.add('shown');
    noteLeft = NOTE_SECONDS;
  }

  function update(dt) {
    showing -= dt;
    if (showing <= 0.5) place.classList.remove('shown');
    if (showing <= 0 && queue.length) {
      const next = queue.shift();
      placeKicker.textContent = next.kicker;
      placeName.textContent = next.name;
      place.classList.toggle('discovery', next.isDiscovery);
      place.classList.add('shown');
      showing = next.isDiscovery ? DISCOVERY_SECONDS : REGION_SECONDS;
    }
    if (noteLeft > 0 && (noteLeft -= dt) <= 0) note.classList.remove('shown');
  }

  refreshGoal();
  return { refreshGoal, announce, hush, showPrompt, jot, update };
}
