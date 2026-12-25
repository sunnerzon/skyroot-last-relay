// Everything the player hears. Silent until `wake`, then it follows the
// session frame by frame and answers quest events.
import { movementMode } from '../ui/windGauge.js';
import { createChimes } from './chimes.js';
import { createFootsteps } from './footsteps.js';
import { createScore } from './score.js';
import { createSoundOutput } from './soundOutput.js';
import { createWindVoice } from './windVoice.js';

export function createGameSound() {
  const output = createSoundOutput();
  let voices = null;

  /** Call from a click, tap or key press; browsers allow sound only then. */
  function wake() {
    const parts = output.wake();
    if (parts) voices = { wind: createWindVoice(parts), steps: createFootsteps(parts), chimes: createChimes(parts), score: createScore(parts) };
  }

  function update(session, dt) {
    if (!voices) return;
    const { velocity, position } = session.traveller;
    const body = { mode: movementMode(session), speed: Math.hypot(velocity.x, velocity.z), drop: velocity.y, height: position.y };
    voices.wind.update({ ...body, speed: velocity.length() });
    voices.steps.update(body, dt);
    voices.score.update(session.quest.state.relays.size, session.finale.playing);
  }

  return {
    wake, update, hush: output.hush, setVolume: output.setVolume, setMuted: output.setMuted,
    play: (type, event) => voices?.chimes.play(type, event),
    get volume() { return output.volume; },
    get muted() { return output.muted; },
  };
}
