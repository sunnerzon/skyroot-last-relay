// Scenes for the contest screenshots, opened with `?shot=NAME`. Each one is
// the running game put in a chosen place at a chosen hour.
//   at      where the traveller stands (x east, z south, metres)
//   yaw     where they face; `look` turns the camera away from that
//   act     'stand' | 'run' | 'glide' | 'ride', kept up for `seconds`
//   press   one key pressed as the scene opens, by its name in input/playerInput.js
//   aside   slides the picture, as a share of its width; the traveller moves left
//   trial   plays this trial for real, up to `progress` steps and `near` metres
//           from what comes next; `look` then turns away from that goal
//   scout   goes up an updraft by its id, to a height above its foot, then glides
//           `over` these points [x, z] until `near` the last
//   lift    metres above the ground to start from when gliding
//   found   landmark ids already discovered; `map` opens the world map over `middle`
//   lit     relays woken so far; `holds` cores carried, `shards` how many are
//           taken, `wonders` already awake, `seedLit` once the ending has played
const everyLandmark = ['relayWest', 'relayEast', 'relayNorth', 'heartRing', 'glasswaterFalls', 'whisperGate', 'lookout', 'windpost', 'tideLight'];
const everyRelay = ['relayWest', 'relayEast', 'relayNorth'];

export const stagedShots = {
  vista: { at: { x: -5.5, z: 349 }, yaw: -0.02, look: 0.16, aside: 0.13, pitch: -0.05, zoom: 0.8, act: 'stand', seconds: 0.6, hour: 17.1, found: ['windpost', 'relayWest', 'relayEast'], lit: ['relayWest', 'relayEast'], shards: 5 },
  soar: { at: { x: -246, z: 330 }, yaw: 0.02, look: 0.1, aside: 0.17, pitch: -0.13, zoom: 0.85, act: 'glide', lift: 62, seconds: 1.4, hour: 17, found: ['windpost', 'glasswaterFalls', 'relayWest'], lit: ['relayWest'], holds: ['copper'], shards: 4 },
  skiff: { at: { x: 548, z: 62 }, yaw: -0.02, look: -0.25, aside: 0.22, pitch: -0.08, zoom: 0.8, act: 'ride', seconds: 2, hour: 16.6, found: ['windpost', 'relayEast'], lit: ['relayEast'], shards: 3 },
  night: { at: { x: -130, z: 290 }, yaw: 0.05, look: 0.1, aside: 0.1, pitch: -0.06, zoom: 0.85, act: 'glide', lift: 42, seconds: 1.2, hour: 19.1, found: everyLandmark, lit: everyRelay, shards: 9, seedLit: true },
  grove: { trial: 'wispChase', progress: 2, near: 10, look: 0.62, aside: 0.13, pitch: -0.07, zoom: 0.72, seconds: 1.2, hour: 16.7, found: ['windpost', 'whisperGate', 'relayWest'], lit: ['relayWest'], shards: 4, wonders: ['tide-organ', 'reed-mast'] },
  roads: { scout: { draft: 'ringSouth', height: 64, over: [[62, 246], [112, 244], [104, 200], [40, 80]] }, near: 128, look: 0.08, aside: 0.15, pitch: 0.02, zoom: 3, seconds: 0.6, hour: 16.4, found: ['windpost', 'heartRing', 'relayWest', 'relayNorth'], lit: ['relayWest', 'relayNorth'], shards: 3, wonders: ['tide-organ'] },
  village: { at: { x: 104, z: 383 }, yaw: 2.9, look: 3.62, aside: 0.17, pitch: 0.2, zoom: 6, act: 'run', press: 'ridePressed', seconds: 4.2, hour: 16.6, found: ['windpost', 'kitewick', 'relayWest'], lit: ['relayWest'], shards: 4, wonders: ['tide-organ'] },
  lake: { trial: 'lakeRun', progress: 2, near: 30, look: -0.24, aside: 0.13, pitch: -0.11, zoom: 6.5, seconds: 0.4, hour: 16.6, found: ['windpost', 'relayWest'], lit: ['relayWest'], shards: 3, wonders: ['tide-organ'] },
  glide: { trial: 'glideCatch', near: 74, look: 0.56, aside: 0.17, pitch: -0.17, zoom: 0.72, seconds: 0.8, hour: 16.4, found: ['windpost', 'glasswaterFalls'], lit: [], shards: 3, wonders: ['dawn-dial'] },
  gates: { trial: 'gateRun', progress: 2, near: 62, look: 0.24, aside: 0.14, pitch: -0.1, zoom: 0.8, seconds: 0.8, hour: 16.8, found: ['windpost', 'relayEast'], lit: [], shards: 3, wonders: ['dawn-dial', 'red-galleon'] },
  map: { at: { x: -330, z: 250 }, yaw: 0.6, look: 0, pitch: -0.1, zoom: 1, act: 'stand', seconds: 0.3, hour: 17, found: ['windpost', 'heartRing', 'glasswaterFalls', 'relayWest', 'whisperGate'], lit: ['relayWest'], shards: 5, wonders: ['tide-organ', 'reed-mast', 'dawn-dial'], map: true, middle: { x: 0, z: 0 } },
};
