// Merges every input device into one intent the game reads once per frame.
import { clamp } from '../core/math.js';

const presses = ['jumpPressed', 'ridePressed', 'touchRidePressed', 'callPressed', 'mapPressed', 'pausePressed'];

export const emptyIntent = () => ({
  moveX: 0, moveY: 0, lookX: 0, lookY: 0, zoom: 0, choice: 0, run: false, jumpHeld: false,
  ...Object.fromEntries(presses.map((name) => [name, false])),
});

export function createPlayerInput(devices) {
  function read() {
    const intent = emptyIntent();
    for (const device of devices) {
      const state = device.read();
      for (const name of ['moveX', 'moveY', 'lookX', 'lookY', 'zoom']) intent[name] += state[name] || 0;
      intent.choice ||= state.choice || 0; // 1, 2 or 3
      for (const name of ['run', 'jumpHeld', ...presses]) intent[name] = intent[name] || Boolean(state[name]);
    }
    intent.moveX = clamp(intent.moveX, -1, 1);
    intent.moveY = clamp(intent.moveY, -1, 1);
    return intent;
  }
  return { read };
}
