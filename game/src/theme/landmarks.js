// Landmarks: tall silhouettes the player steers by and discovers.
// model names come from landmarks/landmarkModels.js.
// scale 1 is the model's natural size; discoverRadius is in metres;
// pad is the radius of ground levelled under the landmark.
export const landmarks = [
  { id: 'spire', name: 'The Spire', hint: 'Every road can see it.', x: 60, z: -190, model: 'spire', scale: 1, yaw: 0.3, pad: 46, discoverRadius: 90, colors: { stone: '#e9dfc8', trim: '#c9654a', glow: '#ffd27a' } },
  { id: 'arch', name: 'The Arch', hint: 'A doorway cut by nobody.', x: 1130, z: 150, model: 'arch', scale: 1.1, yaw: 1.15, pad: 60, discoverRadius: 100, colors: { stone: '#cf7449', trim: '#a94f36', glow: '#ffcf8a' } },
  { id: 'ring', name: 'The Ring', hint: 'Stones standing in shallow water.', x: -800, z: 660, model: 'stoneRing', scale: 1.15, yaw: 0, pad: 62, discoverRadius: 85, colors: { stone: '#a9b5a6', trim: '#6f8f86', glow: '#8ff0d2' } },
  { id: 'beacon', name: 'The Beacon', hint: 'Its light turns all night.', x: 470, z: 1262, model: 'beacon', scale: 1.05, yaw: 0, pad: 34, discoverRadius: 80, colors: { stone: '#f4efe4', trim: '#d4553f', glow: '#ffe39a' } },
  { id: 'greatTree', name: 'The Great Tree', hint: 'Older than the wood around it.', x: -1090, z: -300, model: 'greatTree', scale: 1.1, yaw: 0.6, pad: 48, discoverRadius: 95, colors: { stone: '#7a5a45', trim: '#5fa35c', glow: '#d8ff9a' } },
  { id: 'steps', name: 'The Steps', hint: 'Climb them to look back.', x: 820, z: -760, model: 'steppedTemple', scale: 1, yaw: 0.7, pad: 74, discoverRadius: 100, colors: { stone: '#7a6f8c', trim: '#d98aa4', glow: '#ffb0d0' } },
  { id: 'twins', name: 'The Twins', hint: 'They hold the northern pass.', x: -40, z: -800, model: 'twinStones', scale: 1.1, yaw: 0.05, pad: 52, discoverRadius: 90, colors: { stone: '#b9c1d2', trim: '#6d7f9f', glow: '#bfe4ff' } },
];
