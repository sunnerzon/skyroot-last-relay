// Built things that dress the land but are not places to discover.
// Same fields as theme/landmarks.js, without a name or a hint.
const copper = { stone: '#d8b48c', trim: '#b3583c', glow: '#49e4d6', moss: '#d9a24a' };

export const scenery = [
  { id: 'millMesa', x: 268, z: -34, model: 'windmill', scale: 1.15, yaw: 2.6, pad: 14, colors: copper },
  { id: 'millSouth', x: 560, z: 190, model: 'windmill', scale: 1, yaw: 2.2, pad: 12, colors: copper },
  { id: 'millNorth', x: 480, z: -200, model: 'windmill', scale: 0.95, yaw: 2.5, pad: 12, colors: copper },
  { id: 'millEast', x: 800, z: 110, model: 'windmill', scale: 1.1, yaw: 1.9, pad: 12, colors: copper },
  { id: 'millFar', x: 780, z: -170, model: 'windmill', scale: 1.05, yaw: 2.2, pad: 12, colors: copper },
  { id: 'glowRingWood', x: 118, z: -560, model: 'crystalCluster', scale: 1.2, yaw: 0.4, pad: 0, colors: { stone: '#7e86a0', trim: '#5a6480', glow: '#49e4d6' } },
  { id: 'glowGate', x: 2, z: -474, model: 'crystalCluster', scale: 0.8, yaw: 2, pad: 0, colors: { stone: '#7e86a0', trim: '#5a6480', glow: '#49e4d6' } },
  { id: 'glowRelay', x: 92, z: -700, model: 'crystalCluster', scale: 1.4, yaw: 1.1, pad: 0, colors: { stone: '#7e86a0', trim: '#5a6480', glow: '#49e4d6' } },
];
