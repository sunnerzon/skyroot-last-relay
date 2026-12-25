// Roads. Each is a smooth curve through its points [x, z]. The ground is
// levelled along them, and a bridge appears wherever a road crosses water.
export const routes = [
  { id: 'ridgeRoad', width: 6.5, points: [[90, 980], [60, 830], [24, 710], [20, 620], [52, 530], [112, 455], [112, 370], [58, 306], [10, 262], [0, 215], [-6, 168], [6, 120], [2, 82]] },
  { id: 'basinRoad', width: 5, points: [[10, 262], [-80, 306], [-200, 306], [-330, 316], [-470, 276], [-560, 190], [-598, 92]] },
  { id: 'terraceRoad', width: 5, points: [[6, 120], [60, 104], [130, 110], [220, 128], [330, 100], [430, 34], [530, 24], [616, 6]] },
  { id: 'whisperRoad', width: 5, points: [[60, 104], [98, 50], [100, -20], [70, -90], [30, -160], [0, -250], [30, -350], [30, -440], [-10, -540], [28, -620], [52, -656]] },
  { id: 'lookoutTrail', width: 3.5, points: [[-10, -540], [-90, -560], [-165, -546], [-212, -556]] },
  { id: 'millRoad', width: 4, points: [[430, 34], [452, -60], [470, -150], [474, -180]] },
];
