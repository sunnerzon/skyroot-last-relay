// Large-scale shape of the world: coastline, mountains, valleys, water.
// Units are metres. The map is centred on (0, 0); +x is east, -z is north.
// Everything here is data; the terrain generator reads it and nothing else.
export const worldShape = {
  seed: 20261225,
  size: 4096,
  seaFloor: -46,

  // The coastline is the union of these ellipses, roughened by noise.
  landmasses: [
    { x: -60, z: -60, rx: 1560, rz: 1330 },
    { x: 820, z: 760, rx: 780, rz: 640 },
    { x: -1010, z: 760, rx: 620, rz: 560 },
    { x: 960, z: -960, rx: 660, rz: 560 },
    { x: -1560, z: 1420, rx: 210, rz: 170 },
    { x: 1690, z: -330, rx: 170, rz: 230 },
  ],
  // Bites taken out of the land. depth 0..1 is how strongly the sea wins.
  bays: [
    { x: -60, z: 1330, radius: 520, depth: 0.55 },
    { x: 1560, z: -420, radius: 330, depth: 0.4 },
    { x: -1620, z: 330, radius: 380, depth: 0.45 },
  ],

  peaks: [
    { x: -330, z: -1010, radius: 560, height: 330 },
    { x: 240, z: -1120, radius: 470, height: 235 },
    { x: -830, z: -840, radius: 430, height: 190 },
    { x: 1120, z: -1020, radius: 480, height: 250, crater: 74 },
    { x: 60, z: -190, radius: 330, height: 52 },
  ],
  ridges: [
    { points: [[-1180, -640], [-830, -840], [-330, -1010], [240, -1120], [640, -900]], width: 330, height: 120 },
    { points: [[640, -900], [700, -560], [820, -260]], width: 220, height: 70 },
  ],
  // Broad dry valleys: ground is pulled down towards `floor`.
  valleys: [
    { points: [[-60, -330], [-90, -700], [30, -1330]], width: 210, floor: 62 },
    { points: [[330, 60], [700, 40], [1180, 330]], width: 170, floor: 34 },
  ],
  // Channels sit below sea level, so the sea fills them like a river.
  channels: [
    { points: [[-330, 260], [-250, 520], [-60, 700], [-120, 930], [-40, 1330]], width: 62, floor: -7 },
    { points: [[-330, 260], [-620, 60], [-900, 130], [-1240, 60], [-1700, 250]], width: 44, floor: -5 },
  ],
  // level: null means "just below the lowest point of the rim".
  lakes: [
    { x: -350, z: 230, radius: 215, depth: 16, level: 0 },
    { x: -610, z: -640, radius: 95, depth: 14, level: null },
    { x: 560, z: 420, radius: 90, depth: 9, level: null },
  ],

  startHour: 9,
  spawn: { x: 236, z: 690, yaw: 0.2 },
  vehicleStart: { x: 224, z: 676, yaw: 0.5 },
};
