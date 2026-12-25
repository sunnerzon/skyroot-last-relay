// Steps, strokes and landings: short bursts of filtered noise, one for every
// stride actually travelled.
const STRIDE = { walk: 1.35, run: 2.1, swim: 1.5 }, RUN_FROM = 6;

export function createFootsteps({ context, dry, noise }) {
  let travelled = 0, lastMode = 'ground', fallSpeed = 0;

  function burst(frequency, level, length, type = 'lowpass') {
    const at = context.currentTime, source = new AudioBufferSourceNode(context, { buffer: noise });
    const filter = new BiquadFilterNode(context, { type, frequency: frequency * (0.85 + Math.random() * 0.3), Q: 0.8 });
    const gain = new GainNode(context, { gain: 0 });
    gain.gain.linearRampToValueAtTime(level, at + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0005, at + length);
    source.connect(filter).connect(gain).connect(dry);
    source.start(at, Math.random() * 2.5, length + 0.02);
  }

  function update({ mode, speed, drop }, dt) {
    const landed = mode === 'ground' && (lastMode === 'air' || lastMode === 'glide' || lastMode === 'stream');
    if (landed) burst(240, Math.min(0.5, 0.12 + fallSpeed * 0.02), 0.22);
    if (mode === 'swim' && lastMode !== 'swim') burst(900, 0.4, 0.6, 'bandpass');
    lastMode = mode;
    fallSpeed = Math.max(0, -drop);
    if (mode !== 'ground' && mode !== 'swim') return;
    const running = speed > RUN_FROM;
    travelled += speed * dt;
    if (travelled < (mode === 'swim' ? STRIDE.swim : running ? STRIDE.run : STRIDE.walk)) return;
    travelled = 0;
    if (mode === 'swim') burst(700, 0.12, 0.4, 'bandpass');
    else burst(running ? 620 : 480, running ? 0.2 : 0.12, 0.1);
  }

  return { update };
}
