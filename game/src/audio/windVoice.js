// The sounds that never stop: a breeze that rises with speed and height, the
// hiss of a glider in a stream, and the hum of the Skiff.
import { clamp } from '../core/math.js';

const EASE = 0.25; // seconds a voice takes to follow

export function createWindVoice({ context, dry, noise }) {
  const now = () => context.currentTime;

  function airVoice(type, frequency, Q) {
    const source = new AudioBufferSourceNode(context, { buffer: noise, loop: true });
    const filter = new BiquadFilterNode(context, { type, frequency, Q }), gain = new GainNode(context, { gain: 0 });
    source.connect(filter).connect(gain).connect(dry);
    source.start(0, Math.random() * 2);
    return { filter, gain };
  }
  const breeze = airVoice('bandpass', 320, 0.7), hiss = airVoice('highpass', 2600, 0.4);

  // A slow swell keeps the breeze from sounding like a machine.
  const swell = new OscillatorNode(context, { frequency: 0.13 }), swellDepth = new GainNode(context, { gain: 90 });
  swell.connect(swellDepth).connect(breeze.filter.frequency);
  swell.start();

  const engine = new GainNode(context, { gain: 0 }), tone = new BiquadFilterNode(context, { type: 'lowpass', frequency: 420 });
  const strings = [1, 1.006, 1.5].map((ratio) => {
    const string = new OscillatorNode(context, { type: 'triangle', frequency: 70 * ratio });
    string.connect(tone);
    string.start();
    return { string, ratio };
  });
  tone.connect(engine).connect(dry);

  const lead = (param, value) => param.setTargetAtTime(value, now(), EASE);

  /** `mode` as in the wind gauge, `speed` in m/s, `height` above the sea in m. */
  function update({ mode, speed, height }) {
    const rush = clamp(speed / 34, 0, 1), aloft = mode === 'air' || mode === 'glide' || mode === 'stream';
    lead(breeze.gain.gain, 0.05 + clamp(height / 160, 0, 1) * 0.05 + rush * (aloft ? 0.34 : 0.16));
    lead(breeze.filter.frequency, 260 + rush * 620 + (mode === 'stream' ? 220 : 0));
    lead(hiss.gain.gain, mode === 'stream' ? 0.05 : aloft ? 0.02 * rush : 0);
    const riding = mode === 'ride' || mode === 'boost';
    lead(engine.gain, riding ? 0.07 + rush * 0.07 : 0);
    lead(tone.frequency, 320 + rush * 700 + (mode === 'boost' ? 500 : 0));
    for (const { string, ratio } of strings) lead(string.frequency, (66 + rush * 46 + (mode === 'boost' ? 14 : 0)) * ratio);
  }

  return { update };
}
