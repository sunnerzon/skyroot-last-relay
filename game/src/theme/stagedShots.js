// Scenes for the contest screenshots, opened with `?shot=NAME`. Each one is
// the running game put in a chosen place at a chosen hour.
//   at      where the traveller stands (x east, z south, metres)
//   yaw     where they face; `look` turns the camera away from that
//   act     'stand' | 'run' | 'glide' | 'ride', kept up for `seconds`
//   lift    metres above the ground to start from when gliding
//   found   landmark ids already discovered; `map` opens the world map over `middle`
const everySide = ['spire', 'arch', 'ring', 'greatTree', 'twins'];

export const stagedShots = {
  vista: { at: { x: 330, z: 560 }, yaw: 0.35, look: -0.24, pitch: -0.1, zoom: 1, act: 'glide', lift: 120, seconds: 1.6, hour: 17.2, found: ['spire'] },
  traveller: { at: { x: 236, z: 640 }, yaw: 0.15, look: 0.5, pitch: -0.08, zoom: 0.62, act: 'run', seconds: 1.4, hour: 8.6, found: [] },
  skiff: { at: { x: 250, z: 470 }, yaw: 0.3, look: 0.35, pitch: -0.12, zoom: 0.85, act: 'ride', seconds: 2.2, hour: 10.5, found: ['spire'] },
  map: { at: { x: 236, z: 640 }, yaw: 0.15, look: 0, pitch: -0.1, zoom: 1, act: 'stand', seconds: 0.3, hour: 10, found: everySide, map: true, middle: { x: 0, z: -60 } },
};
