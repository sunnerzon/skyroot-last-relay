// PLACEHOLDER table: the world branch owns this file and its version wins.
// Landmarks: tall silhouettes the player steers by and discovers.
// model names come from landmarks/landmarkModels.js.
// scale 1 is the model's natural size; discoverRadius is in metres;
// pad is the radius of ground levelled under the landmark.
export const landmarks = [
  { id: 'heartRing', name: 'The Heart Ring', hint: 'The Seed sleeps inside the break.', x: 0, z: 0, model: 'stoneRing', scale: 3, yaw: 0, pad: 130, discoverRadius: 130, colors: { stone: '#d9bc96', trim: '#b96649', glow: '#ffc867' } },
  { id: 'relayWest', name: 'Glasswater Relay', hint: 'It listens to the water.', x: -620, z: 60, model: 'beacon', scale: 0.55, yaw: 0, pad: 44, discoverRadius: 70, colors: { stone: '#d9bc96', trim: '#368c91', glow: '#49e4d6' } },
  { id: 'relayEast', name: 'Copperwind Relay', hint: 'Red steps lead up to it.', x: 640, z: -20, model: 'beacon', scale: 0.55, yaw: 0, pad: 44, discoverRadius: 70, colors: { stone: '#d9bc96', trim: '#b96649', glow: '#49e4d6' } },
  { id: 'relayNorth', name: 'Whisperwood Relay', hint: 'The trees lean towards it.', x: 60, z: -680, model: 'beacon', scale: 0.55, yaw: 0, pad: 44, discoverRadius: 70, colors: { stone: '#d9bc96', trim: '#225854', glow: '#49e4d6' } },
  { id: 'windpost', name: 'Sunrise Ridge', hint: 'The last courier camp.', x: 0, z: 640, model: 'arch', scale: 0.3, yaw: 0, pad: 40, discoverRadius: 60, colors: { stone: '#d9bc96', trim: '#b96649', glow: '#ffc867' } },
  { id: 'greatTree', name: 'The Great Tree', hint: 'Older than the wood around it.', x: -1090, z: -300, model: 'greatTree', scale: 1.1, yaw: 0.6, pad: 48, discoverRadius: 95, colors: { stone: '#7a5a45', trim: '#5fa35c', glow: '#d8ff9a' } },
  { id: 'steps', name: 'The Steps', hint: 'Climb them to look back.', x: 820, z: -760, model: 'steppedTemple', scale: 1, yaw: 0.7, pad: 74, discoverRadius: 100, colors: { stone: '#7a6f8c', trim: '#d98aa4', glow: '#ffb0d0' } },
];
