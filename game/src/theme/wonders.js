// Small sleeping things to come across. `words` is what one says on waking.
const copper = { stone: '#d8b48c', trim: '#b3583c', glow: '#49e4d6', moss: '#d9a24a' };
const river = { stone: '#e2d6bc', trim: '#3b7f86', glow: '#49e4d6', moss: '#7f9a58' };
const wood = { stone: '#aeb0bc', trim: '#5a6480', glow: '#49e4d6', moss: '#5f8f7c' };

export const wonders = [
  { id: 'singing-mill', name: 'Singing Mill', region: 'sunriseRidge', x: 210, z: 560, model: 'windmill', scale: 0.8, yaw: 0.6, pad: 8, colors: copper, words: 'Its sails remember every breeze.' },
  { id: 'river-lamp', name: 'River Lamp', region: 'glasswaterBasin', x: -330, z: 250, model: 'relayPylon', scale: 0.9, yaw: 1.2, pad: 5, colors: river, words: 'It lit the way for boats of reed.' },
  { id: 'humming-stones', name: 'Humming Stones', region: 'whisperwood', x: -90, z: -520, model: 'crystalCluster', scale: 1.1, yaw: 0.3, pad: 4, colors: wood, words: 'Lean close. The forest is still talking.' },
];
