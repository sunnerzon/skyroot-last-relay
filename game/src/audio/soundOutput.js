// The way out to the speakers: volume, mute, a soft echo and a limiter. Built
// at the first call of `wake`, which must come from a click, tap or key.
import { readSoundSettings, writeSoundSettings } from '../save/soundSettings.js';

const FADE = 0.08, ECHO = { delay: 0.34, again: 0.38, level: 0.3 }, HUSHED = 0.35;

function makeNoise(context) {
  const buffer = context.createBuffer(1, context.sampleRate * 3, context.sampleRate), samples = buffer.getChannelData(0);
  for (let index = 0; index < samples.length; index++) samples[index] = Math.random() * 2 - 1;
  return buffer;
}

export function createSoundOutput() {
  const settings = readSoundSettings();
  let context = null, master = null, hushed = false;

  const loudness = () => (settings.muted ? 0 : settings.volume ** 1.6) * (hushed ? HUSHED : 1);
  function apply() {
    master?.gain.setTargetAtTime(loudness(), context.currentTime, FADE);
  }

  function build() {
    context = new AudioContext();
    master = new GainNode(context, { gain: 0 });
    master.connect(new DynamicsCompressorNode(context, { threshold: -14, ratio: 5 })).connect(context.destination);
    const dry = new GainNode(context), wet = new GainNode(context, { gain: ECHO.level });
    const delay = new DelayNode(context, { delayTime: ECHO.delay }), again = new GainNode(context, { gain: ECHO.again });
    dry.connect(master);
    wet.connect(delay).connect(new BiquadFilterNode(context, { type: 'lowpass', frequency: 2400 })).connect(again).connect(delay);
    again.connect(master);
    document.addEventListener('visibilitychange', () => (document.hidden ? context.suspend() : context.resume()));
    // `dry` is for near sounds, `spacious` for those that ring over the land.
    const spacious = new GainNode(context);
    spacious.connect(dry);
    spacious.connect(wet);
    return { context, dry, spacious, noise: makeNoise(context) };
  }

  return {
    /** Starts the sound; returns the parts on the first call that works. */
    wake() {
      if (context) {
        context.resume();
        return null;
      }
      try {
        const parts = build();
        context.resume();
        apply();
        return parts;
      } catch {
        context = master = null; // no sound card: the game plays on in silence
        return null;
      }
    },
    /** Quieter behind the map and the pause screen. */
    hush(on) {
      if (on === hushed) return;
      hushed = on;
      apply();
    },
    setVolume(volume) {
      Object.assign(settings, { volume, muted: false });
      writeSoundSettings(settings);
      apply();
    },
    setMuted(muted) {
      settings.muted = muted;
      writeSoundSettings(settings);
      apply();
    },
    get volume() { return settings.volume; },
    get muted() { return settings.muted; },
  };
}
