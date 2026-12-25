// Roads. Each is a smooth curve through its points [x, z]. The ground is
// levelled along them, and a bridge appears wherever a road crosses water.
export const routes = [
  { id: 'northRoad', width: 6, points: [[470, 1225], [420, 1090], [330, 860], [236, 690], [210, 470], [150, 240], [130, 30], [105, -120], [-15, -290], [-70, -470], [-85, -640], [-40, -760], [-20, -930], [20, -1100]] },
  { id: 'eastRoad', width: 5, points: [[210, 470], [380, 300], [560, 180], [780, 90], [960, 130], [1090, 190]] },
  { id: 'westRoad', width: 5, points: [[210, 470], [40, 560], [-150, 640], [-360, 610], [-570, 640], [-750, 650]] },
  { id: 'forestRoad', width: 4.5, points: [[-15, -290], [-230, -250], [-470, -180], [-720, -210], [-920, -260], [-1040, -290]] },
  { id: 'ashRoad', width: 4.5, points: [[780, 90], [740, -140], [600, -330], [610, -520], [700, -660], [770, -715]] },
  { id: 'coastRoad', width: 5, points: [[420, 1090], [620, 1010], [850, 930], [1010, 760], [1010, 520], [960, 320], [960, 130]] },
];
