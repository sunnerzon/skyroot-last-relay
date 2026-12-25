// The five regions. Each one owns a stretch of land around `centre` and
// decides its relief, its ground colours and what grows there.
//
// terrain: base      typical height above the sea (m)
//          relief    height of rolling hills (m), hillSize their width (m)
//          ridge     height of sharp crests (m), ridgeSize their spacing (m)
//          terrace   0..1 how strongly the land steps, stepHeight in metres
//          roughness small bumps underfoot (m)
//          cliff     0..1 gentle beach .. sheer coast
// ground:  low/high  two ground tones mixed by noise and height
//          rock, sand, forest (tint under dense trees), snowLine (m or null)
// nameShift  metres the name moves east on the map, clear of the wind river
// flora:   plants per hectare, by plant model name (see flora/plantModels.js)
export const regions = [
  {
    id: 'sunriseRidge', name: 'Sunrise Ridge', centre: [140, 660], radius: 640, nameShift: 210,
    terrain: { base: 34, relief: 17, hillSize: 360, ridge: 0, ridgeSize: 500, terrace: 0, stepHeight: 10, roughness: 0.6, cliff: 0.5 },
    ground: { low: '#cf9a3e', high: '#f2c25c', rock: '#c9a27c', sand: '#ecd3a0', forest: '#a8713a', snowLine: null },
    flora: { windPine: 3, copperShrub: 22, goldGrass: 130, meadowFlower: 90, boulder: 2.4, grass: 1 },
    foliage: ['#fff1dc', '#ffe2c4', '#f3d6b8'],
  },
  {
    id: 'glasswaterBasin', name: 'Glasswater Basin', centre: [-640, 200], radius: 540,
    terrain: { base: 9, relief: 9, hillSize: 260, ridge: 0, ridgeSize: 400, terrace: 0.25, stepHeight: 7, roughness: 0.5, cliff: 0.1 },
    ground: { low: '#5f9a78', high: '#a9b566', rock: '#d9bc96', sand: '#efdcb4', forest: '#3f8070', snowLine: null },
    flora: { windPine: 7, reed: 46, goldGrass: 40, meadowFlower: 80, copperShrub: 4, boulder: 3, grass: 1 },
    foliage: ['#e6f6ea', '#d2efe6', '#f4f8dc'],
  },
  {
    id: 'copperwindTerraces', name: 'Copperwind Terraces', centre: [690, 40], radius: 560,
    terrain: { base: 42, relief: 58, hillSize: 380, ridge: 0, ridgeSize: 400, terrace: 0.95, stepHeight: 19, roughness: 0.7, cliff: 0.85 },
    ground: { low: '#c9935a', high: '#efc169', rock: '#c67d5c', sand: '#eec08c', forest: '#a9603a', snowLine: null },
    flora: { copperShrub: 30, goldGrass: 120, meadowFlower: 26, windPine: 4, column: 0.3, boulder: 3.5, grass: 0.8 },
    foliage: ['#ffd9c0', '#ffc4a4', '#ffe6c8'],
  },
  {
    id: 'whisperwood', name: 'Whisperwood', centre: [20, -740], radius: 600,
    terrain: { base: 44, relief: 34, hillSize: 320, ridge: 14, ridgeSize: 420, terrace: 0, stepHeight: 16, roughness: 1.1, cliff: 0.6 },
    ground: { low: '#2f6a5c', high: '#5d8a62', rock: '#7e86a0', sand: '#c9c0a4', forest: '#225854', snowLine: null },
    flora: { windPine: 58, crystal: 5, boulder: 4, goldGrass: 14, copperShrub: 2, grass: 0.9 },
    foliage: ['#cfeee6', '#b4dfe0', '#dcf2dc'],
  },
  {
    id: 'heartRing', name: 'Heart Ring', centre: [70, 40], radius: 330,
    terrain: { base: 15, relief: 6, hillSize: 240, ridge: 0, ridgeSize: 400, terrace: 0, stepHeight: 10, roughness: 0.4, cliff: 0.3 },
    ground: { low: '#8fa650', high: '#dcbf5c', rock: '#d9bc96', sand: '#e9d4a8', forest: '#6f8a4c', snowLine: null },
    flora: { windPine: 9, copperShrub: 26, goldGrass: 85, meadowFlower: 110, boulder: 3, column: 0.5, grass: 1 },
    foliage: ['#ffeed4', '#f8f4d6', '#ffe0c0'],
  },
];

// Above these heights every region turns to the same violet rock and snow.
export const highland = { from: 85, full: 165, low: '#5f6a92', high: '#8d8bb4', rock: '#6d74a0', snowLine: 172 };
