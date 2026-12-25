// Plays one trial with ordinary input, so a staged scene can open in the middle
// of it. Nothing is set by hand after the start: gates are ridden through, the
// wisp is followed and the wing is opened over the shore wind.
import { headingX, headingZ, wrapAngle, yawTowards } from '../core/math.js';

const RUN_UP = 40, BEHIND_WISP = 5.5;

export function createTrialRunner({ traveller, skiff, quest, energy, actor, setRiding }, name) {
  const trial = quest.trials.find(({ core }) => core.trial === name), { core } = trial;
  const gap = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), headingTo = (from, to) => yawTowards(to.x - from.x, to.z - from.z);
  let beats = 0;

  const ways = {
    gateRun() {
      const off = wrapAngle(headingTo(skiff.position, trial.target()) - skiff.yaw - skiff.turnRate * 0.25);
      return { moveX: Math.abs(off) < 0.06 ? 0 : Math.max(-1, Math.min(1, -off * 2.5)), moveY: Math.abs(off) > 0.9 ? 0.45 : 1 };
    },
    wispChase: () => (gap(traveller.position, trial.position) < BEHIND_WISP ? {} : { moveY: 1, run: energy.level > 25 }),
    glideCatch() {
      const { position, mode } = traveller, gliding = mode === 'glide', { ledge, home } = core;
      const across = gliding && (gap(position, ledge) > 6 || position.y > home.y + gap(position, home) / 8);
      return { moveY: across || !gliding && gap(position, ledge) > 2.5 ? 1 : 0, jumpPressed: !gliding && beats++ % 12 === 0, jumpHeld: true };
    },
  };

  /** Where the running start is taken from, facing the way in. */
  function begin() {
    const { start } = core, yaw = start.yaw ?? headingTo(start, trial.position), back = name === 'gateRun' ? RUN_UP : name === 'wispChase' ? 6 : 1;
    const x = start.x - headingX(yaw) * back, z = start.z - headingZ(yaw) * back;
    traveller.placeAt(x, z, yaw);
    if (name !== 'gateRun') return;
    skiff.placeAt(x, z, yaw);
    setRiding(true);
  }

  const target = () => (name === 'glideCatch' ? core.home : trial.target(actor()));
  function yaw() {
    const { position, mode } = traveller, climbing = name === 'glideCatch' && !(mode === 'glide' && (gap(position, core.ledge) > 6 || position.y > core.home.y));
    return headingTo(position, climbing ? core.ledge : target());
  }

  return {
    begin, yaw, target, intent: () => ways[name](),
    /** Far enough into the trial, and near enough to what comes next? */
    isAt: ({ progress = 0, near = Infinity }) => trial.stage === 'running' && trial.progress >= progress && gap(traveller.position, target()) <= near,
  };
}
