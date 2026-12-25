// Roads. Each is a smooth curve through its points [x, z]. The ground is
// levelled along them, and a bridge appears wherever a road crosses water.
export const routes = [
  { id: 'ridgeRoad', width: 6.5, points: [[90, 980], [60, 830], [24, 710], [20, 620], [46, 530], [40, 450], [4, 394], [-6, 352], [2, 318], [22, 284], [16, 250], [0, 215], [-6, 168], [6, 120], [2, 82]] },
  { id: 'basinRoad', width: 5, points: [[22, 284], [-20, 287], [-70, 280], [-190, 300], [-330, 316], [-470, 276], [-560, 190], [-598, 92], [-610.4, 74]] },
  { id: 'terraceRoad', width: 5, points: [[6, 120], [60, 104], [130, 110], [220, 128], [330, 100], [430, 34], [530, 24], [616, 6], [628.8, -7.9]] },
  { id: 'whisperRoad', width: 5, points: [[60, 104], [98, 50], [100, -20], [70, -90], [30, -160], [0, -250], [30, -350], [30, -440], [-10, -540], [28, -620], [52, -656], [54.7, -664.3]] },
  { id: 'lookoutTrail', width: 3.5, points: [[-10, -540], [-90, -560], [-165, -546], [-204, -554.6]] },
  { id: 'millRoad', width: 4, points: [[430, 34], [452, -60], [470, -150], [474, -180]] },
];
