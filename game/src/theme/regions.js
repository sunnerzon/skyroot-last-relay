// The regions of the world. Each one owns a stretch of land around `centre`
// and decides its relief, its ground colours and what grows there.
//
// terrain: base      typical height above the sea (m)
//          relief    height of rolling hills (m), hillSize their width (m)
//          ridge     height of sharp crests (m), ridgeSize their spacing (m)
//          terrace   0..1 how strongly the land steps, stepHeight in metres
//          roughness small bumps underfoot (m)
//          cliff     0..1 gentle beach .. sheer coast
// ground:  low/high  two ground tones mixed by noise and height
//          rock, sand, forest (tint under dense trees), snowLine (m or null)
// flora:   plants per hectare, by plant model name (see flora/plantModels.js)
export const regions = [
  {
    id: 'meadow', name: 'The Meadow', centre: [160, 420], radius: 660,
    terrain: { base: 21, relief: 17, hillSize: 420, ridge: 0, ridgeSize: 500, terrace: 0, stepHeight: 10, roughness: 0.7, cliff: 0.25 },
    ground: { low: '#6fa646', high: '#a9c257', rock: '#9a917f', sand: '#ead9a4', forest: '#4a8040', snowLine: null },
    flora: { broadleaf: 9, birch: 4, bush: 7, boulder: 1.6, flower: 60, grass: 1 },
    foliage: ['#5f9c3c', '#7fb446', '#94bd4c'],
  },
  {
    id: 'highland', name: 'The Highland', centre: [-160, -1010], radius: 740,
    terrain: { base: 84, relief: 42, hillSize: 380, ridge: 95, ridgeSize: 430, terrace: 0, stepHeight: 20, roughness: 2.4, cliff: 0.9 },
    ground: { low: '#7f9a63', high: '#a3a883', rock: '#7d8294', sand: '#cfc9b4', forest: '#4c7258', snowLine: 205 },
    flora: { pine: 16, boulder: 5, bush: 2, flower: 12, grass: 0.55 },
    foliage: ['#3f7560', '#4d8266', '#5b8d6c'],
  },
  {
    id: 'mesa', name: 'The Mesa', centre: [1130, 210], radius: 560,
    terrain: { base: 58, relief: 58, hillSize: 460, ridge: 0, ridgeSize: 400, terrace: 0.92, stepHeight: 27, roughness: 0.9, cliff: 0.85 },
    ground: { low: '#d99a5b', high: '#e6b36c', rock: '#c0603f', sand: '#f0cf96', forest: '#b58b4d', snowLine: null },
    flora: { column: 5, bush: 4, boulder: 4, flower: 10, grass: 0.25 },
    foliage: ['#7f9a4e', '#93a552', '#6f8f56'],
  },
  {
    id: 'marsh', name: 'The Marsh', centre: [-950, 800], radius: 560,
    terrain: { base: 4.5, relief: 9, hillSize: 230, ridge: 0, ridgeSize: 400, terrace: 0, stepHeight: 10, roughness: 0.6, cliff: 0.05 },
    ground: { low: '#4f8f6c', high: '#8fb06a', rock: '#7a8074', sand: '#b9ab7c', forest: '#3a7560', snowLine: null },
    flora: { willow: 9, reed: 34, bush: 6, boulder: 0.8, flower: 34, grass: 1 },
    foliage: ['#4d9a7c', '#66a877', '#83b578'],
  },
  {
    id: 'pinewood', name: 'The Pinewood', centre: [-1120, -330], radius: 600,
    terrain: { base: 42, relief: 44, hillSize: 340, ridge: 22, ridgeSize: 420, terrace: 0, stepHeight: 16, roughness: 1.5, cliff: 0.6 },
    ground: { low: '#4b7d48', high: '#6f9452', rock: '#80827c', sand: '#cdbf98', forest: '#2f5f45', snowLine: 235 },
    flora: { pine: 52, broadleaf: 5, bush: 8, boulder: 3, flower: 14, grass: 0.8 },
    foliage: ['#2f6a4f', '#3b7a55', '#4a8657'],
  },
  {
    id: 'ashland', name: 'The Ashland', centre: [1080, -930], radius: 560,
    terrain: { base: 48, relief: 30, hillSize: 320, ridge: 34, ridgeSize: 300, terrace: 0.15, stepHeight: 18, roughness: 1.9, cliff: 0.8 },
    ground: { low: '#6b5f73', high: '#a0708a', rock: '#4a4657', sand: '#6d6470', forest: '#7c4f6e', snowLine: null },
    flora: { deadwood: 6, column: 1, bush: 9, boulder: 7, flower: 26, grass: 0.45 },
    foliage: ['#b0587f', '#c56c86', '#9a4f7c'],
  },
  {
    id: 'goldcoast', name: 'The Gold Coast', centre: [830, 960], radius: 560,
    terrain: { base: 15, relief: 22, hillSize: 300, ridge: 0, ridgeSize: 400, terrace: 0, stepHeight: 10, roughness: 0.8, cliff: 0.35 },
    ground: { low: '#c9b04e', high: '#e3c766', rock: '#b3a184', sand: '#f3e0ae', forest: '#c08a3c', snowLine: null },
    flora: { broadleaf: 8, birch: 9, bush: 6, boulder: 2, flower: 40, grass: 1 },
    foliage: ['#d98a35', '#e6a83e', '#cf6b36'],
  },
];
