// How each region looks on the maps: its tint, and where its name stands so
// that it stays clear of the landmarks (world metres). No tint is mostly blue,
// which is kept for water.
export const NAME_FILL = '#f8e8cf', NAME_INK = '#23332b';
export const regionLooks = {
  sunriseRidge: { tint: '#c9a047', name: [-310, 900] },
  glasswaterBasin: { tint: '#8ab56e', name: [-1010, 400] },
  copperwindTerraces: { tint: '#c36b47', name: [1000, 530] },
  whisperwood: { tint: '#386f59', name: [80, -1080] },
  heartRing: { tint: '#9e79ac', name: [330, 250] },
};
