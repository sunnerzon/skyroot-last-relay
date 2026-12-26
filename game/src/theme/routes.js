// Roads. Each is a smooth curve through its points [x, z]. The ground is
// levelled along them, and a bridge appears wherever a road crosses water.

/**
 * Straight legs through fixed points. A road keeps the height of the land only
 * at its two ends, so every leg starts or ends exactly on a gate or a stop.
 */
const legs = (id, width, points) => points.slice(1)
  .map((to, i) => ({ id: `${id}${i}`, width, points: i % 2 ? [to, points[i]] : [points[i], to] }))
  .sort((a, b) => a.id.at(-1) % 2 - b.id.at(-1) % 2);

export const routes = [
  { id: 'ridgeRoad', width: 6.5, points: [[90, 980], [60, 830], [24, 710], [20, 620], [46, 530], [40, 450], [4, 394], [-6, 352], [2, 318], [22, 284], [16, 250], [0, 215], [-6, 168], [6, 120], [-24, 98], [-42, 61]] },
  { id: 'basinRoad', width: 5, points: [[22, 284], [-20, 287], [-70, 280], [-190, 300], [-330, 316], [-470, 276], [-560, 190], [-598, 92], [-610.4, 74]] },
  { id: 'terraceRoad', width: 5, points: [[6, 120], [60, 104], [130, 110], [220, 128], [330, 100], [430, 34], [530, 24], [616, 6], [628.8, -7.9]] },
  { id: 'whisperRoad', width: 5, points: [[60, 104], [98, 50], [100, -20], [70, -90], [30, -160], [0, -250], [30, -350], [30, -440], [-10, -540], [28, -620], [52, -656], [54.7, -664.3]] },
  { id: 'lookoutTrail', width: 3.5, points: [[-10, -540], [-90, -560], [-165, -546], [-204, -554.6]] },
  { id: 'millRoad', width: 4, points: [[430, 34], [452, -60], [470, -150], [474, -180]] },
  { id: 'beaconRoad', width: 4.5, points: [[-602, 38], [-560, 39], [-506, 14], [-452, -8], [-392, -18], [-350, -58], [-282, -80], [-208, -70], [-158, -36], [-138, 12], [-96, 58], [-42, 61]] },
  { id: 'kiteLane', width: 4, points: [[4, 394], [34, 396], [60, 390], [80, 387], [92, 385.2], [103.8, 382.9]] },
  { id: 'kiteSquare', width: 2.8, points: [[103.8, 382.9], [108, 385.4], [113.5, 389]] },
  { id: 'jettyPath', width: 2.8, points: [[-570, 176], [-556, 172], [-544, 169]] },
  { id: 'lightCauseway', width: 4, points: [[-398, 298], [-399, 262], [-396, 226], [-394, 186]] },
  { id: 'raceReturn', width: 4.5, points: [[652, 14], [700, 8], [740, 4], [769, -3.5]] },
  ...legs('raceway', 9, [[557.5, -67.1], [583.2, -136.9], [656.1, -184.2], [724.4, -144], [790.5, -87.7], [769, -3.5]]),
  { id: 'raceEntry', width: 5, points: [[557.5, -67.1], [560, -30], [552, 4], [548, 19]] },
  ...legs('wispTrail', 2.8, [[27.8, -631.7], [-17.9, -639.1], [-12, -681.2], [-32.9, -726.8], [13.5, -747.5], [42.9, -790.7]]),

  // Footpaths from the roads to the ten wonders; each stops short of its clearing.
  { id: 'dialPath', width: 2.6, points: [[31, 728], [-4, 742], [-22, 744]] },
  { id: 'chimesPath', width: 2.6, points: [[36, 562], [58, 572], [71, 575]] },
  { id: 'organPath', width: 2.6, points: [[-464, 279], [-474, 288], [-482, 297]] },
  { id: 'mastPath', width: 2.6, points: [[-236, 306], [-234, 322], [-229, 335]] },
  { id: 'galleonPath', width: 2.6, points: [[345, 91], [350, 74], [349, 50]] },
  { id: 'racersPath', width: 2.6, points: [[446, 29], [452, 46], [461, 60]] },
  { id: 'lanternPath', width: 2.6, points: [[31, -372], [6, -380], [-22, -384]] },
  { id: 'hollowPath', width: 2.6, points: [[24, -612], [55, -606], [82, -601]] },
  { id: 'vowPath', width: 2.6, points: [[-12, 108], [-38, 128], [-45, 148]] },
  { id: 'quietPath', width: 2.6, points: [[56, -114], [74, -128], [84, -136]] },
];
