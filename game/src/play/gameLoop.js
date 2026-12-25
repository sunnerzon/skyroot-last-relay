// The running game: reads input, advances play, and moves between the title,
// the world, the map and the pause screen. Saves as it goes.
import { eraseJourney, writeJourney } from '../save/savedJourney.js';

const LONGEST_FRAME = 0.1, SAVE_EVERY = 6;

export function createGameLoop({ stage, session, view, screen, title, input, keyboardMouse, text }) {
  let state = 'title', last = 0, sinceSave = 0, warned = false, hasJourney = false;

  function save() {
    sinceSave = 0;
    if (!hasJourney) return;
    if (writeJourney(session.snapshot()) || warned) return;
    warned = true;
    screen.notes.jot(text.saveUnavailable);
  }

  function enter(next) {
    state = next;
    screen.setVisible(next === 'playing');
    document.body.dataset.state = next;
    if (next === 'playing') title.hide();
    else keyboardMouse.release();
  }
  function play() {
    hasJourney = true;
    enter('playing');
    keyboardMouse.capture();
  }
  function pause() {
    save();
    enter('paused');
    title.show('paused', true);
  }
  function startOver() {
    eraseJourney();
    session.begin();
    view.settle();
    screen.notes.refreshGoal();
    play();
  }
  function openMap() {
    enter('map');
    screen.worldMap.show(session.where());
  }
  function closeMap() {
    screen.worldMap.hide();
    save();
    play();
  }

  /** One frame of the current state; `dt` in seconds. */
  function frame(dt) {
    const intent = input.read();
    if (state === 'playing') {
      if (intent.pausePressed) pause();
      else if (intent.mapPressed) openMap();
      else {
        session.advance(intent, view.camera.yaw, dt);
        sinceSave += dt;
        if (sinceSave > SAVE_EVERY) save();
      }
    } else if (state === 'map' && (intent.mapPressed || intent.pausePressed)) closeMap();
    else if (state === 'paused' && intent.pausePressed) play();

    if (state === 'map') return; // the map covers the world
    view.update(state === 'playing' ? intent : null, state === 'playing' ? dt : 0);
    if (state === 'playing') screen.update(view.camera.yaw, dt);
    stage.render();
  }

  function tick(now) {
    requestAnimationFrame(tick);
    const elapsed = (now - last) / 1000;
    last = now;
    stage.adaptResolution(elapsed);
    frame(Math.min(elapsed, LONGEST_FRAME));
  }

  /** Shows the title over the world and starts drawing. */
  function run(resuming) {
    hasJourney = resuming;
    enter('title');
    title.show('title', resuming);
    addEventListener('pagehide', save);
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden) return;
      if (state === 'playing') pause();
      else save();
    });
    last = performance.now();
    requestAnimationFrame(tick);
  }

  return { run, frame, play, startOver, openMap, closeMap, save, state: () => state };
}
