// Bells for what happens in the quest. All of them keep to one five-note
// scale, the one the music uses, so nothing ever clashes.
const HOME = 293.66; // D4
const STEPS = [0, 2, 4, 7, 9];

/** Frequency of the scale's `index`-th note, counting on through octaves. */
export function scaleNote(index) {
  const octave = Math.floor(index / STEPS.length);
  return HOME * 2 ** (octave + STEPS[index - octave * STEPS.length] / 12);
}

/** One struck bell at time `at`. */
export function strike(context, out, { frequency, at = context.currentTime, level = 0.16, length = 1.6 }) {
  for (const [ratio, share, life] of [[1, 1, 1], [2.01, 0.34, 0.6], [3.9, 0.13, 0.28]]) {
    const partial = new OscillatorNode(context, { frequency: frequency * ratio }), gain = new GainNode(context, { gain: 0 });
    gain.gain.setValueAtTime(0, at);
    gain.gain.linearRampToValueAtTime(level * share, at + 0.006);
    gain.gain.exponentialRampToValueAtTime(0.0002, at + length * life);
    partial.connect(gain).connect(out);
    partial.start(at);
    partial.stop(at + length * life + 0.05);
  }
}

export function createChimes({ context, spacious, noise }) {
  /** Notes of the scale, one after another, `gap` seconds apart. */
  function run(notes, gap, options) {
    notes.forEach((note, index) => strike(context, spacious, { frequency: scaleNote(note), at: context.currentTime + index * gap, ...options }));
  }
  function gust(from, to, length, level) {
    const at = context.currentTime, source = new AudioBufferSourceNode(context, { buffer: noise, loop: true });
    const filter = new BiquadFilterNode(context, { type: 'bandpass', frequency: from, Q: 1.4 }), gain = new GainNode(context, { gain: 0 });
    filter.frequency.exponentialRampToValueAtTime(to, at + length);
    gain.gain.linearRampToValueAtTime(level, at + length * 0.4);
    gain.gain.linearRampToValueAtTime(0, at + length);
    source.connect(filter).connect(gain).connect(spacious);
    source.start(at);
    source.stop(at + length);
  }

  const sounds = {
    shard: ({ count }) => run([5 + (count % 5), 7 + (count % 5)], 0.09),
    core: () => run([0, 2, 3, 5, 7], 0.11, { length: 2.2 }),
    relay() {
      gust(200, 1800, 2.4, 0.3);
      run([-10, -5, 0, 2, 5, 7, 10], 0.14, { length: 3.6, level: 0.2 });
    },
    wonder: () => run([0, 4, 7, 9], 0.11, { level: 0.3 }),
    trialStep: ({ core, index }) => (core.trial === 'gateRun' ? run([index, 4 + index, 7 + index], 0.06, { level: 0.26 }) : run([3 + index], 0, { level: 0.2 })),
    trialLost: () => run([3, 1, -2], 0.16, { level: 0.13 }),
    returned: () => gust(1200, 220, 1.4, 0.35),
    skiffComing: () => run([3, 5], 0.13, { length: 0.8 }),
    skiffTooFar: () => run([-4, -5], 0.13, { length: 0.6 }),
  };

  return { play: (type, event) => sounds[type]?.(event) };
}
