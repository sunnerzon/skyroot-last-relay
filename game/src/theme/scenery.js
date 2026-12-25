// Built things that dress the land but are not places to discover.
// Same fields as theme/landmarks.js, without a name or a hint; `follows` names
// the landmark whose power also lights this one.
const copper = { stone: '#d8b48c', trim: '#b3583c', glow: '#49e4d6', moss: '#d9a24a' };

const river = { stone: '#e2d6bc', trim: '#3b7f86', glow: '#49e4d6', moss: '#7f9a58' };
const wood = { stone: '#aeb0bc', trim: '#5a6480', glow: '#49e4d6', moss: '#5f8f7c' };

/** Beacons between a relay and the Heart Ring, as [x, z] pairs. */
const chain = (follows, colors, places) => places.map(([x, z], i) => (
  { id: `${follows}Pylon${i}`, follows, x, z, model: 'relayPylon', scale: 1.15, yaw: i * 0.7, pad: 5, colors }
));

export const scenery = [
  ...chain('relayEast', copper, [[112, 22], [204, -64], [300, -26], [420, -6], [530, -34]]),
  ...chain('relayWest', river, [[-122, 14], [-236, -24], [-356, 4], [-480, 40]]),
  ...chain('relayNorth', wood, [[-60, -190], [90, -330], [-40, -560]]),
  { id: 'millMesa', x: 240, z: -22, model: 'windmill', scale: 1.15, yaw: 2.6, pad: 14, colors: copper },
  { id: 'millSouth', x: 560, z: 190, model: 'windmill', scale: 1, yaw: 2.2, pad: 12, colors: copper },
  { id: 'millNorth', x: 480, z: -200, model: 'windmill', scale: 0.95, yaw: 2.5, pad: 12, colors: copper },
  { id: 'millEast', x: 800, z: 110, model: 'windmill', scale: 1.1, yaw: 1.9, pad: 12, colors: copper },
  { id: 'millFar', x: 780, z: -170, model: 'windmill', scale: 1.05, yaw: 2.2, pad: 12, colors: copper },
  { id: 'glowRingWood', x: 118, z: -560, model: 'crystalCluster', scale: 1.2, yaw: 0.4, pad: 0, colors: { stone: '#7e86a0', trim: '#5a6480', glow: '#49e4d6' } },
  { id: 'glowGate', x: 2, z: -474, model: 'crystalCluster', scale: 0.8, yaw: 2, pad: 0, colors: { stone: '#7e86a0', trim: '#5a6480', glow: '#49e4d6' } },
  { id: 'glowRelay', x: 92, z: -700, model: 'crystalCluster', scale: 1.4, yaw: 1.1, pad: 0, colors: { stone: '#7e86a0', trim: '#5a6480', glow: '#49e4d6' } },
];
