// Loading, title and pause: one panel in three states.
export function createTitleScreen(panel, text, { onStart, onRestart }) {
  const find = (name) => panel.querySelector(name);
  const bar = find('.loading-bar i'), loading = find('.loading'), menu = find('.menu');
  const start = find('.start'), restart = find('.restart'), title = find('h1'), subtitle = find('.subtitle');
  let armed = false;

  document.title = title.textContent = text.title;
  subtitle.textContent = text.subtitle;
  find('.loading-words').textContent = text.loading;
  find('.controls-title').textContent = text.controlsTitle;
  find('.touch-words').textContent = text.touchControls;
  const list = find('.controls');
  for (const [key, meaning] of text.controls) {
    const term = document.createElement('dt'), detail = document.createElement('dd');
    term.textContent = key;
    detail.textContent = meaning;
    list.append(term, detail);
  }

  const calmDown = () => {
    armed = false;
    restart.textContent = text.restart;
  };
  start.addEventListener('click', () => onStart());
  restart.addEventListener('click', () => {
    if (!armed) {
      armed = true;
      restart.textContent = text.restartConfirm;
      return;
    }
    calmDown();
    onRestart();
  });

  const showProgress = (share) => { bar.style.transform = `scaleX(${share})`; };

  /** state: 'title' before the first step, 'paused' afterwards. */
  function show(state, hasJourney) {
    calmDown();
    panel.hidden = false;
    loading.hidden = true;
    menu.hidden = false;
    panel.classList.toggle('paused', state === 'paused');
    title.textContent = state === 'paused' ? text.paused : text.title;
    subtitle.hidden = state === 'paused';
    start.textContent = state === 'paused' ? text.back : hasJourney ? text.resume : text.start;
    restart.hidden = !hasJourney;
    start.focus({ preventScroll: true });
  }
  const hide = () => {
    panel.hidden = true;
    start.blur();
  };
  function fail(words) {
    loading.hidden = false;
    menu.hidden = true;
    find('.loading-words').textContent = words;
    find('.loading-bar').hidden = true;
  }

  return { showProgress, show, hide, fail };
}
