// How each region looks on the maps: its tint, and where its name stands so
// that it stays clear of the landmarks (world metres). No tint is blue, which
// is kept for water.
export const NAME_INK = '#43301f'; // brown for the same reason
export const regionLooks = {
  sunriseRidge: { tint: '#f0c64a', name: [60, 1000] },
  glasswaterBasin: { tint: '#a9d873', name: [-1010, 400] },
  copperwindTerraces: { tint: '#e07a3e', name: [1000, 530] },
  whisperwood: { tint: '#4c8f4f', name: [80, -1080] },
  heartRing: { tint: '#cf8fc4', name: [330, 250] },
};
