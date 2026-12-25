// Ten sleeping wonders, two in each region, set back from the roads but in
// sight of them. `words` is what a traveller reads on waking one.
// `model` names a builder in landmarks/landmarkModels.js; x east, z south.
const GLOW = '#49e4d6';
const ember = { stone: '#e2cfa8', trim: '#b98d58', glow: '#ffc45e', moss: '#d9a24a' };
const lake = { stone: '#d9dfcf', trim: '#3f8a8d', glow: GLOW, moss: '#6fa05a' };
const copper = { stone: '#c8603c', trim: '#8f3d2a', glow: '#ffb14a', moss: '#c9803f' };
const spore = { stone: '#7a4f9c', trim: '#48306f', glow: '#5ff2dc', moss: '#4c8f86' };
const solemn = { stone: '#d5d3c6', trim: '#8f93a0', glow: GLOW, moss: '#9fae7d' };

export const wonders = [
  { id: 'dawn-dial', name: 'The Dawn Dial', region: 'sunrise', x: -36, z: 744, model: 'sunDial', scale: 1, yaw: 0.9, pad: 9, colors: ember, words: 'It never told the hour, only how long until everyone was home.' },
  { id: 'ridge-chimes', name: 'Ridge Chimes', region: 'sunrise', x: 84, z: 576, model: 'windChime', scale: 1, yaw: -0.4, pad: 7, colors: ember, words: 'Each bell was cast for a traveller, so the wind could call them by name.' },
  { id: 'tide-organ', name: 'The Tide Organ', region: 'glasswater', x: -492, z: 312, model: 'tideOrgan', scale: 1, yaw: 2.6, pad: 10, colors: lake, words: 'The lake breathes in, and an old song remembers its own ending.' },
  { id: 'reed-mast', name: 'Reedwatch Mast', region: 'glasswater', x: -228, z: 348, model: 'pennantMast', scale: 0.95, yaw: 0.3, pad: 7, colors: lake, words: 'Ferrymen steered by these streamers when mist hid both shores.' },
  { id: 'red-galleon', name: 'The Red Galleon', region: 'copperwind', x: 348, z: 36, model: 'rustedSail', scale: 1.1, yaw: 0.5, pad: 9, colors: copper, words: 'She sailed the grass for forty summers and never once touched the sea.' },
  { id: 'racers-mast', name: "The Racers' Mast", region: 'copperwind', x: 468, z: 72, model: 'pennantMast', scale: 1.05, yaw: 1.2, pad: 7, colors: copper, words: 'The last race was never finished; the flags are still waiting for a winner.' },
  { id: 'lantern-mother', name: 'The Lantern Mother', region: 'whisperwood', x: -36, z: -384, model: 'sporeLantern', scale: 1.15, yaw: 0, pad: 8, colors: spore, words: 'Whoever was lost in the wood walked towards her light, and was not lost.' },
  { id: 'hollow-chimes', name: 'Hollow Chimes', region: 'whisperwood', x: 96, z: -600, model: 'windChime', scale: 1.1, yaw: 2, pad: 7, colors: spore, words: 'The trees learned to whisper by listening to these.' },
  { id: 'vow-stone', name: 'The Vow Dial', region: 'heartRing', x: -48, z: 168, model: 'sunDial', scale: 0.9, yaw: 2.8, pad: 8, colors: solemn, words: 'Three keepers swore here to hold up the sky, one for each road.' },
  { id: 'quiet-organ', name: 'The Quiet Organ', region: 'heartRing', x: 96, z: -144, model: 'tideOrgan', scale: 0.9, yaw: -0.6, pad: 10, colors: solemn, words: 'It played one note on the day the Ring went dark, and has held its breath since.' },
];
