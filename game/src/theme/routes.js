// Roads. Each is a smooth curve through its points [x, z]. The ground is
// levelled along them, and a bridge appears wherever a road crosses water.
export const routes = [
  { id: 'ridgeRoad', width: 6, points: [[14, 690], [16, 610], [40, 500], [120, 380], [130, 240], [150, 120], [150, -40], [100, -170], [60, -330], [60, -500], [76, -640]] },
  { id: 'copperRoad', width: 5, points: [[150, 120], [300, 130], [460, 60], [600, 20], [700, 40]] },
  { id: 'glassRoad', width: 5, points: [[120, 380], [-30, 330], [-160, 200], [-190, 60], [-330, -10], [-480, 20], [-590, 30]] },
  { id: 'farWoodRoad', width: 4.5, points: [[-590, 30], [-720, -90], [-900, -210], [-1040, -290]] },
];
