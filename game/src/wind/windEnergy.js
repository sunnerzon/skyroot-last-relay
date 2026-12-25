// The wind bar: spent by the glider's surge and the skiff's boost, filled on
// firm ground and, much faster, inside moving air.
import { clamp } from '../core/math.js';

export function createWindEnergy({ base, perShard, groundRefill, streamRefill, wakeAt }) {
  const energy = { level: base, max: base, spent: false, spend, rest, drink, widen, fill };

  /** Pays for `dt` seconds at `rate`; false once the bar has run dry. */
  function spend(rate, dt) {
    if (energy.spent) return false;
    energy.level = Math.max(0, energy.level - rate * dt);
    energy.spent = energy.level === 0;
    return !energy.spent;
  }
  function add(rate, dt) {
    energy.level = clamp(energy.level + rate * dt, 0, energy.max);
    if (energy.level >= energy.max * wakeAt) energy.spent = false;
  }
  function rest(dt) { add(groundRefill, dt); }
  function drink(dt) { add(streamRefill, dt); }
  function widen(shards) { energy.max = base + perShard * shards; }
  function fill() { Object.assign(energy, { level: energy.max, spent: false }); }

  return energy;
}
