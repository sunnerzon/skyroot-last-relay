// With `?test=1` the clock stops and `window.__game` lets the smoke test move
// time forward itself, so results do not depend on how fast frames draw.
import { emptyIntent } from '../input/playerInput.js';

const STEP = 1 / 60;

export function exposeTestHandle(parts) {
  const { session, view, stage } = parts;

  /** Plays `seconds` with the given intent held; presses happen once. */
  function play(seconds, held = {}, pressed = {}) {
    for (let i = 0; i < Math.round(seconds / STEP); i++) {
      session.advance({ ...emptyIntent(), ...held, ...(i ? {} : pressed) }, view.camera.yaw, STEP);
    }
  }
  /** Draws one finished frame and reports what it cost. */
  function draw() {
    while (!view.update(null, STEP, true)) { /* builds until settled */ }
    stage.render();
    const { triangles, calls } = stage.renderer.info.render;
    return { triangles, calls };
  }

  window.__game = { ...parts, play, draw };
}
