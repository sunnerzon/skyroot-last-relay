// The clock of the ending: when the light runs in along the three roads, when
// the Seed catches and when the wave rolls out over the world.
import { clamp, smoothstep } from '../core/math.js';

const SKIP_AFTER = 1.5;

export function createFinale({ length, onEnd }) {
  const finale = { playing: false, time: 0, begin, update, skip, clear, seedPower, surge, wave };

  function begin() { Object.assign(finale, { playing: true, time: 0 }); }
  function clear() { Object.assign(finale, { playing: false, time: 0 }); }
  function finish() { clear(); onEnd(); }
  function update(dt) {
    if (!finale.playing) return;
    finale.time += dt;
    if (finale.time >= length) finish();
  }
  function skip() { if (finale.playing && finale.time > SKIP_AFTER) finish(); }

  /** 0..1 light in the Seed. */
  function seedPower() { return smoothstep(3.2, 6, finale.time); }
  /** 0..1 how far the rush of light has run from the relays to the ring. */
  function surge() { return clamp(finale.time / 3.4, 0, 1); }
  /** Radius share of the wave crossing the land, 0 before it starts. */
  function wave() { return clamp((finale.time - 4.6) / 6.5, 0, 1); }

  return finale;
}
