// Scenes for the contest screenshots, opened with `?shot=NAME`. Each one is
// the running game put in a chosen place at a chosen hour.
//   at      where the traveller stands (x east, z south, metres)
//   yaw     where they face; `look` turns the camera away from that
//   act     'stand' | 'run' | 'glide' | 'ride', kept up for `seconds`
//   aside   slides the picture, as a share of its width; the traveller moves left
//   lift    metres above the ground to start from when gliding
//   found   landmark ids already discovered; `map` opens the world map over `middle`
//   power   how far each landmark has been woken, 0 to 1
const everyLandmark = ['relayWest', 'relayEast', 'relayNorth', 'heartRing', 'glasswaterFalls', 'whisperGate', 'lookout', 'windpost'];
const allAwake = { relayWest: 1, relayEast: 1, relayNorth: 1, heartRing: 1 };

export const stagedShots = {
  vista: { at: { x: -5.5, z: 349 }, yaw: -0.02, look: 0.16, aside: 0.13, pitch: -0.05, zoom: 0.8, act: 'stand', seconds: 0.6, hour: 17.1, found: ['windpost'], power: { heartRing: 0.6 } },
  glide: { at: { x: -246, z: 330 }, yaw: 0.02, look: 0.1, aside: 0.17, pitch: -0.13, zoom: 0.85, act: 'glide', lift: 62, seconds: 1.4, hour: 17, found: ['windpost', 'glasswaterFalls'], power: { relayWest: 1, heartRing: 0.6 } },
  skiff: { at: { x: 548, z: 62 }, yaw: -0.02, look: -0.6, aside: 0.14, pitch: -0.08, zoom: 0.8, act: 'ride', seconds: 2, hour: 16.6, found: ['windpost'], power: { relayEast: 1 } },
  night: { at: { x: 0.2, z: 147 }, yaw: 0.02, look: 0.06, aside: 0.1, pitch: 0.14, zoom: 0.75, act: 'stand', seconds: 0.6, hour: 19.1, found: everyLandmark, power: allAwake },
  map: { at: { x: 14, z: 612 }, yaw: 0.02, look: 0, pitch: -0.1, zoom: 1, act: 'stand', seconds: 0.3, hour: 17, found: everyLandmark, map: true, middle: { x: 0, z: 0 } },
};
