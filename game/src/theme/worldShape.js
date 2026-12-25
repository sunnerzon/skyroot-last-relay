// Large-scale shape of the world: coastline, mountains, plateaus, water.
// Units are metres. The map is centred on (0, 0); +x is east, -z is north.
// Everything here is data; the terrain generator reads it and nothing else.
export const worldShape = {
  seed: 20261225,
  size: 4096,
  seaFloor: -46,

  // The coastline is the union of these ellipses, roughened by noise.
  landmasses: [
    { x: 0, z: -400, rx: 1720, rz: 1600 },
    { x: 760, z: 640, rx: 620, rz: 520 },
    { x: -720, z: 620, rx: 560, rz: 520 },
    { x: 1560, z: 1240, rx: 210, rz: 170 },
    { x: -1580, z: 1180, rx: 230, rz: 180 },
  ],
  // Bites taken out of the land. depth 0..1 is how strongly the sea wins.
  bays: [
    { x: 330, z: 1330, radius: 380, depth: 0.5 },
    { x: -1500, z: 420, radius: 330, depth: 0.4 },
  ],

  // The snow wall behind Whisperwood, and its lower arms east and west.
  peaks: [
    { x: -180, z: -1500, radius: 620, height: 640 },
    { x: 470, z: -1420, radius: 560, height: 560 },
    { x: -800, z: -1330, radius: 580, height: 520 },
    { x: 1060, z: -1180, radius: 520, height: 470 },
    { x: -1290, z: -800, radius: 500, height: 400 },
    { x: 1370, z: -600, radius: 460, height: 380 },
    { x: -1400, z: -60, radius: 380, height: 230 },
    { x: 1430, z: 130, radius: 380, height: 260 },
  ],
  ridges: [
    { points: [[-1290, -800], [-800, -1330], [-180, -1500], [470, -1420], [1060, -1180], [1370, -600]], width: 360, height: 150 },
  ],
  // Broad dry valleys: ground is pulled down towards `floor`.
  valleys: [
    { points: [[0, -120], [30, -440], [40, -680]], width: 170, floor: 34 },
  ],
  // Flat-topped hills with steep stepped sides; `height` is the top above the sea.
  plateaus: [
    { x: -26, z: 402, radius: 46, height: 50, steps: 2 }, // the overlook above the bridge
    { x: -270, z: 50, radius: 92, height: 42, steps: 1 }, // the shelf Glasswater Falls drops from
    { x: 268, z: -34, radius: 84, height: 76, steps: 3 }, // the mill mesa, first of the Copperwind terraces
  ],
  // Channels sit below sea level, so the sea fills them like a river.
  channels: [
    { points: [[-400, 130], [-200, 218], [0, 215], [190, 258], [320, 420], [385, 700], [320, 1100], [330, 1420]], width: 34, floor: -6 },
    { points: [[-207, 142], [-200, 218]], width: 28, floor: -5 },
    { points: [[-400, 130], [-620, 330], [-860, 380], [-1200, 420], [-1560, 460]], width: 38, floor: -6 },
  ],
  // level: null means "just below the lowest point of the rim".
  lakes: [
    { x: -410, z: 135, radius: 125, depth: 12, level: 0 },
    { x: -236, z: 98, radius: 27, depth: 5, level: 41, outlet: [-214, 131] },
  ],

  startHour: 17,
  spawn: { x: 14, z: 612, yaw: 0.02 },
  vehicleStart: { x: 31, z: 624, yaw: -0.05 },
};
