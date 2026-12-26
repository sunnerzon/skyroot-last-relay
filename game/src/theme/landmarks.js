// Landmarks: the places the player steers by, restores and discovers.
// model names come from landmarks/landmarkModels.js.
// scale 1 is the model's natural size; discoverRadius is in metres;
// yaw turns the front (its stairs) from south towards east, to meet the road;
// pad is the radius of ground levelled under the landmark; `floor` pins the
// model to an absolute height instead of the ground under its centre.
// colors.moss (optional) is what grows on the model's upward faces.
const cyan = '#49e4d6';

/** Which way each Relay lies, for a landmark that is itself turned by `yaw`: [colour, east, south]. */
const rose = (yaw, places) => places.map(([color, x, z]) => ({ color, yaw: Math.atan2(x, z) - yaw }));

export const landmarks = [
  { id: 'relayWest', name: 'Glasswater Relay', hint: 'It listens to the water.', x: -620, z: 60, model: 'glasswaterRelay', scale: 1, yaw: 0.6, pad: 24, discoverRadius: 85, colors: { stone: '#e3cfae', trim: '#3a8f96', glow: cyan } },
  { id: 'relayEast', name: 'Copperwind Relay', hint: 'It turns with every gust.', x: 640, z: -20, model: 'copperwindRelay', scale: 1, yaw: -0.745, pad: 24, discoverRadius: 85, colors: { stone: '#c9774f', trim: '#7d3f2e', glow: cyan, moss: '#d9a24a' } },
  { id: 'relayNorth', name: 'Whisperwood Relay', hint: 'It hums beneath the pines.', x: 60, z: -680, model: 'whisperwoodRelay', scale: 1, yaw: -0.32, pad: 24, discoverRadius: 85, colors: { stone: '#8b93ad', trim: '#3f4a6b', glow: cyan, moss: '#55806a' } },
  { id: 'heartRing', name: 'Heart Ring', hint: 'All the winds once met here.', x: 0, z: 0, model: 'heartRing', scale: 1, yaw: -0.6, pad: 64, discoverRadius: 130, colors: { stone: '#d9bc96', trim: '#b96649', glow: cyan }, arms: rose(-0.6, [['#2f9aa0', -620, 60], ['#e2502a', 640, -20], ['#8a55c8', 60, -680]]) },
  { id: 'glasswaterFalls', name: 'Glasswater Falls', hint: 'Two steps down to the river.', x: -214, z: 131, model: 'steppedFalls', scale: 1, yaw: Math.PI + 0.6, pad: 0, floor: 0, discoverRadius: 120, colors: { stone: '#e0c6a0', trim: '#c08a68', glow: cyan } },
  { id: 'tideLight', name: 'The Tide Light', hint: 'It has never missed a night.', x: -393, z: 166, model: 'tideLight', batch: 'glasswater', scale: 1, yaw: 0, pad: 12, discoverRadius: 60, colors: { stone: '#e2d6bc', trim: '#3b7f86', glow: cyan, moss: '#7f9a58' } },
  { id: 'whisperGate', name: 'Whisper Gate', hint: 'The columns still whisper.', x: 30, z: -440, model: 'columnGate', scale: 1, yaw: 0, pad: 22, discoverRadius: 70, colors: { stone: '#9aa0b4', trim: '#4f5a7a', glow: cyan, moss: '#55806a' } },
  { id: 'lookout', name: 'Pinewatch', hint: 'A platform above the pines.', x: -230, z: -560, model: 'lookout', scale: 1, yaw: 1.36, pad: 20, discoverRadius: 70, colors: { stone: '#8f95a8', trim: '#8a5f42', glow: cyan, moss: '#55806a' } },
  { id: 'kitewick', name: 'Kitewick', hint: 'Three neighbours and a vane that can turn the wind.', x: 104, z: 378, model: 'kiteVillage', scale: 1, yaw: 0, pad: 30, discoverRadius: 52, colors: { stone: '#e6d3ae', trim: '#c25a3c', glow: '#ffc867', moss: '#d9a24a' } },
  { id: 'lanternTree', name: 'The Lantern Tree', hint: 'Left for Pinewatch, straight on for the Relay.', x: 27, z: -543, model: 'lanternTree', scale: 1.45, yaw: 0.4, pad: 16, discoverRadius: 46, colors: { stone: '#57475a', trim: '#8a55c8', glow: '#7dfbe6', moss: '#55806a' } },
  { id: 'windpost', name: 'Windpost Camp', hint: 'Every journey starts at a fire.', x: 0, z: 640, model: 'windpostCamp', scale: 1, yaw: 0, pad: 34, discoverRadius: 60, colors: { stone: '#d9bc96', trim: '#b96649', glow: cyan } },
];
