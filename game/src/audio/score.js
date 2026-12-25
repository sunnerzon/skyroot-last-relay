// The music: long quiet chords that gain a voice with every relay lit, and one
// written piece for the moment the Seed wakes.
import { scaleNote, strike } from './chimes.js';

const PHRASE = 9.6; // seconds a chord lasts
const CHORDS = [[-10, -7, 0, 2], [-8, -6, -1, 3], [-9, -5, 1, 4], [-10, -7, -2, 2]];

// [seconds, note of the scale, seconds held]: light gathers, breaks at 4.6 and settles.
const GATHER = [[0, 0], [0.55, 2], [1.1, 3], [1.65, 5], [2.2, 7], [2.65, 8], [3.1, 10], [3.45, 12], [3.8, 13], [4.15, 15]];
const MELODY = [[4.6, 12], [5.5, 10], [6.1, 8], [6.8, 10], [7.9, 13], [8.8, 12], [9.5, 10], [10.2, 7], [11.2, 8], [12, 10], [12.9, 15]];
const FINALE_CHORDS = [[4.6, [-10, -5, 0, 2, 5]], [7.0, [-6, -3, -1, 3, 6]], [9.4, [-8, -4, 1, 4, 7]], [11.6, [-10, -5, 0, 3, 5]]];

export function createScore({ context, spacious }) {
  const calm = new GainNode(context, { gain: 1 }), grand = new GainNode(context, { gain: 1 });
  calm.connect(spacious);
  grand.connect(spacious);
  let nextPhrase = context.currentTime + 1.5, phrase = 0, inFinale = false;

  /** A held chord that swells in and out. */
  function pad(out, notes, at, length, level) {
    const tone = new BiquadFilterNode(context, { type: 'lowpass', frequency: 500 }), gain = new GainNode(context, { gain: 0 });
    tone.frequency.setValueAtTime(500, at);
    tone.frequency.linearRampToValueAtTime(1300, at + length * 0.45);
    tone.frequency.linearRampToValueAtTime(400, at + length);
    gain.gain.setValueAtTime(0, at);
    gain.gain.linearRampToValueAtTime(level, at + length * 0.35);
    gain.gain.linearRampToValueAtTime(0, at + length);
    tone.connect(gain).connect(out);
    for (const note of notes) {
      for (const detune of [-5, 6]) {
        const voice = new OscillatorNode(context, { type: 'triangle', frequency: scaleNote(note), detune });
        voice.connect(tone);
        voice.start(at);
        voice.stop(at + length + 0.1);
      }
    }
  }

  function playPhrase(at, lit) {
    const chord = CHORDS[phrase % CHORDS.length];
    pad(calm, chord.slice(0, 2 + Math.min(lit, 2)), at, PHRASE * 1.25, 0.05);
    for (let bell = 0; bell < 1 + lit * 2; bell++) {
      const note = chord[1 + Math.floor(Math.random() * 3)] + 5 * (1 + Math.floor(Math.random() * 2));
      strike(context, calm, { frequency: scaleNote(note), at: at + 1 + Math.random() * (PHRASE - 1.5), level: 0.028, length: 2.6 });
    }
    phrase += 1;
  }

  function playFinale() {
    const from = context.currentTime + 0.05;
    grand.gain.cancelScheduledValues(0);
    grand.gain.setValueAtTime(1, from);
    calm.gain.setTargetAtTime(0, from, 0.4);
    pad(grand, [-10, -5], from, 6, 0.12);
    for (const [at, note] of GATHER) strike(context, grand, { frequency: scaleNote(note), at: from + at, level: 0.06 + at * 0.02, length: 1.8 });
    for (const [at, chord] of FINALE_CHORDS) pad(grand, chord, from + at - 0.4, 3.8, 0.11);
    for (const [at, note] of MELODY) strike(context, grand, { frequency: scaleNote(note), at: from + at, level: 0.17, length: 3 });
  }

  /** `lit` relays colour the chords; `finale` starts and ends the great piece. */
  function update(lit, finale) {
    const now = context.currentTime;
    if (finale !== inFinale) {
      inFinale = finale;
      if (finale) playFinale();
      else {
        grand.gain.setTargetAtTime(0, now, 1.2);
        calm.gain.setTargetAtTime(1, now, 2);
        nextPhrase = now + 3;
      }
    }
    if (finale || now < nextPhrase - 0.3) return;
    nextPhrase = Math.max(nextPhrase, now);
    playPhrase(nextPhrase, lit);
    nextPhrase += PHRASE;
  }

  return { update };
}
