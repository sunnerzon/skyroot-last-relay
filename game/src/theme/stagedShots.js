// Scenes for the contest screenshots, opened with `?shot=NAME`. Each one is
// the running game put in a chosen place at a chosen hour.
//   at      where the traveller stands (x east, z south, metres)
//   yaw     where they face; `look` turns the camera away from that
//   act     'stand' | 'run' | 'glide' | 'ride', kept up for `seconds`
//   aside   slides the picture, as a share of its width; the traveller moves left
//   lift    metres above the ground to start from when gliding
//   found   landmark ids already discovered; `map` opens the world map over `middle`
//   lit     relays woken so far; `holds` cores carried, `shards` how many are
//           taken, `seedLit` once the ending has played
const everyLandmark = ['relayWest', 'relayEast', 'relayNorth', 'heartRing', 'glasswaterFalls', 'whisperGate', 'lookout', 'windpost'];
const everyRelay = ['relayWest', 'relayEast', 'relayNorth'];

export const stagedShots = {
  vista: { at: { x: -5.5, z: 349 }, yaw: -0.02, look: 0.16, aside: 0.13, pitch: -0.05, zoom: 0.8, act: 'stand', seconds: 0.6, hour: 17.1, found: ['windpost', 'relayWest', 'relayEast'], lit: ['relayWest', 'relayEast'], shards: 5 },
  glide: { at: { x: -246, z: 330 }, yaw: 0.02, look: 0.1, aside: 0.17, pitch: -0.13, zoom: 0.85, act: 'glide', lift: 62, seconds: 1.4, hour: 17, found: ['windpost', 'glasswaterFalls', 'relayWest'], lit: ['relayWest'], holds: ['copper'], shards: 4 },
  skiff: { at: { x: 548, z: 62 }, yaw: -0.02, look: -0.25, aside: 0.22, pitch: -0.08, zoom: 0.8, act: 'ride', seconds: 2, hour: 16.6, found: ['windpost', 'relayEast'], lit: ['relayEast'], shards: 3 },
  night: { at: { x: -130, z: 290 }, yaw: 0.05, look: 0.1, aside: 0.1, pitch: -0.06, zoom: 0.85, act: 'glide', lift: 42, seconds: 1.2, hour: 19.1, found: everyLandmark, lit: everyRelay, shards: 9, seedLit: true },
  map: { at: { x: -330, z: 250 }, yaw: 0.6, look: 0, pitch: -0.1, zoom: 1, act: 'stand', seconds: 0.3, hour: 17, found: ['windpost', 'heartRing', 'glasswaterFalls', 'relayWest', 'whisperGate'], lit: ['relayWest'], shards: 5, map: true, middle: { x: 0, z: 0 } },
};
