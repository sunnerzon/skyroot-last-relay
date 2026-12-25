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
//          accent    a third tone that lies over them in broad swaths
//          rock, sand, forest (tint under dense trees), snowLine (m or null)
// nameShift  metres the name moves east on the map, clear of the wind river
// flora:   plants per hectare, by plant model name (see flora/plantModels.js)
// air:     mist colour that hangs in this region only (one region may have it)
export const regions = [
  {
    id: 'sunriseRidge', name: 'Sunrise Ridge', centre: [140, 660], radius: 640, nameShift: 210,
    terrain: { base: 34, relief: 17, hillSize: 360, ridge: 0, ridgeSize: 500, terrace: 0, stepHeight: 10, roughness: 0.6, cliff: 0.5 },
    ground: { low: '#dba844', high: '#f7da7c', accent: '#e0913c', rock: '#cdb491', sand: '#f2dfb0', forest: '#a98a3c', snowLine: null },
    flora: { windPine: 5, copperShrub: 26, goldGrass: 120, meadowFlower: 140, boulder: 3.4, grass: 1 },
    foliage: ['#fff1dc', '#ffe2c4', '#f3d6b8'],
  },
  {
    id: 'glasswaterBasin', name: 'Glasswater Basin', centre: [-640, 200], radius: 540,
    terrain: { base: 9, relief: 9, hillSize: 260, ridge: 0, ridgeSize: 400, terrace: 0.25, stepHeight: 7, roughness: 0.5, cliff: 0.1 },
    ground: { low: '#4f9462', high: '#9cc25c', accent: '#dccb66', rock: '#cfc6a6', sand: '#f0e6c4', forest: '#2f7a66', snowLine: null },
    flora: { windPine: 8, reed: 210, flatStone: 34, goldGrass: 64, meadowFlower: 90, copperShrub: 2, boulder: 3.4, grass: 1 },
    foliage: ['#e6f6ea', '#d2efe6', '#f4f8dc'],
  },
  {
    id: 'copperwindTerraces', name: 'Copperwind Terraces', centre: [690, 40], radius: 560,
    terrain: { base: 42, relief: 58, hillSize: 380, ridge: 0, ridgeSize: 400, terrace: 0.95, stepHeight: 19, roughness: 0.7, cliff: 0.85 },
    ground: { low: '#b8623c', high: '#dd9159', accent: '#f0b456', rock: '#a9492e', sand: '#e2a877', forest: '#8d452e', snowLine: null },
    flora: { copperShrub: 46, goldGrass: 100, meadowFlower: 14, windPine: 3, column: 0.7, boulder: 7, grass: 0.75 },
    foliage: ['#ffb694', '#ff9f78', '#ffcfa6'],
  },
  {
    id: 'whisperwood', name: 'Whisperwood', centre: [20, -740], radius: 600,
    terrain: { base: 44, relief: 34, hillSize: 320, ridge: 14, ridgeSize: 420, terrace: 0, stepHeight: 16, roughness: 1.1, cliff: 0.6 },
    ground: { low: '#2a6457', high: '#4a8763', accent: '#8fb75c', rock: '#6a7392', sand: '#a9b3a8', forest: '#17403f', snowLine: null },
    flora: { windPine: 12, tallPine: 44, crystal: 9, glowcap: 48, boulder: 5, goldGrass: 5, copperShrub: 1, grass: 0.8 },
    air: '#3fb3c4',
    foliage: ['#b9e6e0', '#9fd4d8', '#c6ead8'],
  },
  {
    id: 'heartRing', name: 'Heart Ring', centre: [70, 40], radius: 330,
    terrain: { base: 15, relief: 6, hillSize: 240, ridge: 0, ridgeSize: 400, terrace: 0, stepHeight: 10, roughness: 0.4, cliff: 0.3 },
    ground: { low: '#84a566', high: '#d3cd86', accent: '#e2bd6c', rock: '#d6cbb4', sand: '#e9dfc0', forest: '#6c8260', snowLine: null },
    flora: { windPine: 6, copperShrub: 5, goldGrass: 40, meadowFlower: 60, boulder: 3, column: 2.2, grass: 1 },
    foliage: ['#f4f2dc', '#e6efd6', '#fbf0d2'],
  },
];

// Above these heights every region turns to the same violet rock and snow.
export const highland = { from: 85, full: 165, low: '#5f6a92', high: '#8d8bb4', rock: '#6d74a0', snowLine: 172 };
