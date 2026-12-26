// The quest in numbers: what there is to find, where it roughly lies and how
// the wind behaves. Offsets are metres from a landmark; quest/questSites.js
// settles every one of them onto the real terrain.
export const quest = {
  seed: 'heartRing',
  camp: 'windpost',
  village: 'kitewick', // also a camp: it sets you down again and calls the Skiff
  firstSurge: 'ringSouth', // the updraft the first surge leads to; the first river of air ends just short of it
  relays: ['relayWest', 'relayEast', 'relayNorth'],
  reach: { height: 6, socket: 9, seed: 14, core: 3.4, shard: 2.6, camp: 60 },

  // Each relay's core is won in a different way. `leap` is how far the Tide
  // Core hangs from the shore, `glide` the metres flown for each one of height.
  cores: [
    { id: 'tide', relay: 'relayWest', trial: 'glideCatch', name: 'Tide Core', height: 15, reach: 6.5, shore: { near: 40, far: 330 }, open: 18, leap: 90, glide: 5 },
    {
      id: 'copper', relay: 'relayEast', trial: 'gateRun', name: 'Copper Core', width: 8.5, firstGate: 11, perGate: 7.5,
      // Bearings turn around the relay; 0 points at the Heart Ring.
      gates: [
        { bearing: 0.55, distance: 95 }, { bearing: 1.15, distance: 130 }, { bearing: 1.7, distance: 165 },
        { bearing: 2.2, distance: 150 }, { bearing: 2.75, distance: 165 }, { bearing: 3.3, distance: 130 },
      ],
    },
    {
      id: 'grove', relay: 'relayNorth', trial: 'wispChase', name: 'Grove Core', pace: 7.4, leash: 34, patience: 5,
      stops: [
        { bearing: 0.5, distance: 58 }, { bearing: 1.0, distance: 88 }, { bearing: 1.5, distance: 72 },
        { bearing: 1.95, distance: 104 }, { bearing: 2.45, distance: 82 }, { bearing: 2.9, distance: 112 },
      ],
    },
  ],

  // The Lake Run: a race for the Skiff that nobody has to win. Its gates float at
  // fixed places [x, z] and are passed in this order. The prize is a keel that
  // halves what a boost costs.
  lakeRun: {
    id: 'lakeRun', trial: 'gateRun', name: 'The Lake Run', width: 8.5, firstGate: 10, perGate: 5.8, keel: 0.5,
    course: [[-459, 126], [-458, 72], [-398, 68], [-368, 116], [-358, 168], [-396, 210], [-450, 223]],
  },

  // What the kitemaker's wings do, as shares of the plain one.
  wings: {
    plain: { sink: 1, turn: 1, pace: 1 },
    broad: { sink: 0.6, turn: 0.78, pace: 0.96 },
    swift: { sink: 1.2, turn: 1.45, pace: 1.1 },
  },

  // Columns that lift a glider, and rivers of air that carry it along. A column keeps
  // whoever circles in it; only one that `handsOn` lets a river take them on the way up.
  updrafts: [
    { id: 'ridge', near: 'windpost', dx: 0, dz: -46, height: 44, radius: 13, handsOn: true },
    { id: 'shore', core: 'tide', radius: 13 },
    { id: 'west', near: 'relayWest', dx: 34, dz: 22, height: 62, radius: 13, opensWith: 'relayWest' },
    { id: 'east', near: 'relayEast', dx: -34, dz: 22, height: 62, radius: 13, opensWith: 'relayEast' },
    { id: 'north', near: 'relayNorth', dx: 22, dz: 36, height: 58, radius: 13, opensWith: 'relayNorth' },
    { id: 'kite', near: 'kitewick', dx: 46, dz: 34, height: 46, radius: 13 },
    { id: 'ringSouth', near: 'heartRing', dx: 0, dz: 176, height: 70, radius: 15 },
  ],
  currents: [
    { id: 'ridgeRun', from: 'ridge', to: 'ringSouth', stopShort: 60 },
    { id: 'westRun', from: 'west', to: 'ringSouth', stopShort: 40, opensWith: 'relayWest' },
    { id: 'eastRun', from: 'east', to: 'ringSouth', stopShort: 40, opensWith: 'relayEast' },
    { id: 'northRun', from: 'north', to: 'ringSouth', stopShort: 40, bend: { x: 210, z: 20 }, opensWith: 'relayNorth' },
  ],
  current: { radius: 15, speed: 37, clearance: 26, arch: 14 },

  // Twelve shards; each one widens the wind bar.
  shards: [
    { near: 'windpost', dx: 16, dz: -38 }, // ahead of the first step, on the way to the first updraft
    { current: 'ridgeRun', at: 0.16 },
    { current: 'ridgeRun', at: 0.55 },
    { updraft: 'ridge', up: 0.94 },
    { near: 'heartRing', dx: 60, dz: 120 },
    { updraft: 'ringSouth', up: 0.92 },
    { near: 'relayWest', dx: 60, dz: -52 },
    { updraft: 'shore', up: 0.5 },
    { near: 'relayEast', dx: 72, dz: 58 },
    { current: 'eastRun', at: 0.4 },
    { near: 'relayNorth', dx: -66, dz: 48 },
    { current: 'northRun', at: 0.35 },
  ],

  // Waking a wonder fills the wind and draws the land around it on the map.
  waysides: { reach: 6, height: 8, hint: 110, reveal: 300, rise: 1.6 },

  wind: { base: 100, perShard: 10, surge: 21, mastered: 0.5, boost: 10, groundRefill: 17, streamRefill: 48, wakeAt: 0.18 },
  recovery: { swim: 4.5, fallSpeed: 34, border: 70, fadeOut: 0.45, fadeIn: 0.7 },
  relayRise: 3.2, // seconds a relay takes to reach full light
  finaleLength: 15,
  colors: {
    amber: '#ffd181', light: '#5de3d4', wind: '#f1fbf6',
    trials: { glideCatch: '#6fc8ff', gateRun: '#ffa17d', wispChase: '#c6f46a' },
  },
};
