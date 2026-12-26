// Copper Core and the Lake Run: gates that stay lit only for a few breaths. Each one passed
// buys time for the next; miss the time and the run starts over.
import { headingX, headingZ } from '../../core/math.js';

export function createGateRun(core, tell) {
  const { gates, width, firstGate, perGate } = core;
  const run = { core, stage: 'ready', progress: 0, total: gates.length, timeLeft: 0, elapsed: 0, position: core.home, reset, target, update };
  let before = null;

  function reset() {
    Object.assign(run, { stage: 'ready', progress: 0, timeLeft: 0, elapsed: 0 });
    before = null;
  }
  function target() { return gates[run.progress]; }

  /** Did this step cross the plane of the gate, between its posts? */
  function crossed(gate, { x, y, z }) {
    if (!before) return false;
    const ahead = (px, pz) => (px - gate.x) * headingX(gate.yaw) + (pz - gate.z) * headingZ(gate.yaw);
    const aside = Math.abs((x - gate.x) * Math.cos(gate.yaw) - (z - gate.z) * Math.sin(gate.yaw));
    return ahead(before.x, before.z) * ahead(x, z) <= 0 && aside < width && Math.abs(y - gate.y) < 9;
  }

  function update(dt, { position, riding }) {
    if (run.stage === 'running') {
      run.timeLeft -= dt;
      run.elapsed += dt;
      if (run.timeLeft <= 0) {
        reset();
        tell({ type: 'trialLost', core });
        return false;
      }
    }
    const through = riding && crossed(gates[run.progress], position);
    before = { x: position.x, z: position.z };
    if (!through) return false;
    run.progress += 1;
    if (run.progress === gates.length) {
      run.progress = gates.length - 1;
      return true;
    }
    run.timeLeft = run.stage === 'ready' ? firstGate : run.timeLeft * 0.35 + perGate;
    run.stage = 'running';
    tell({ type: 'trialStep', core, index: run.progress });
    return false;
  }

  return run;
}
