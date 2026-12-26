// Built things that dress the land but are not places to discover.
// Same fields as theme/landmarks.js, without a name or a hint; `follows` names
// the landmark whose power also lights this one, and everything small that
// shares a `batch` is drawn together.
const copper = { stone: '#d8b48c', trim: '#b3583c', glow: '#49e4d6', moss: '#d9a24a' };

const river = { stone: '#e2d6bc', trim: '#3b7f86', glow: '#49e4d6', moss: '#7f9a58' };
const wood = { stone: '#aeb0bc', trim: '#5a6480', glow: '#49e4d6', moss: '#5f8f7c' };

/** Beacons between a relay and the Heart Ring, as [x, z] pairs. */
const chain = (follows, colors, places) => places.map(([x, z], i) => (
  { id: `${follows}Pylon${i}`, follows, x, z, model: 'relayPylon', scale: 1.15, yaw: i * 0.7, pad: 5, colors }
));

/** Many of one model in one region, as [x, z, yaw, scale]. */
const many = (model, batch, colors, pad, places) => places.map(([x, z, yaw = 0, scale = 1], i) => (
  { id: `${batch}-${model}${i}`, batch, x, z, model, scale, yaw, pad, colors }
));
const meadow = { stone: '#dcc8a0', trim: '#b08a5c', glow: '#ffc45e', moss: '#b9a54a' };
const redrock = { stone: '#c4643f', trim: '#a04a30', glow: '#ffb14a', moss: '#c9803f' };
const solemn = { stone: '#c9c8c0', trim: '#8f93a0', glow: '#49e4d6', moss: '#9fae7d' };

/** Finger-posts at the forks where the footpaths to the wonders begin. */
const posts = (batch, colors, places) => many('wayPost', batch, colors, 0, places);

/** Each fork as [x, z, arms], every arm as [sign, east, south]: what it shows and where it points. */
const forks = (places) => places.map(([x, z, arms], i) => (
  { id: `fork${i}`, batch: 'signs', x, z, model: 'forkSign', scale: 1, yaw: 0, pad: 0, colors: meadow, arms: arms.map(([sign, east, south]) => ({ sign, yaw: Math.atan2(-south, east) })) }
));

export const scenery = [
  ...chain('relayEast', copper, [[112, 22], [204, -64], [300, -26], [420, -6], [530, -34]]),
  ...chain('relayWest', river, [[-122, 14], [-236, -24], [-356, 4], [-480, 40]]),
  ...chain('relayNorth', wood, [[-60, -190], [90, -330], [-40, -560]]),
  { id: 'millMesa', x: 240, z: -22, model: 'windmill', scale: 1.15, yaw: 2.6, pad: 14, colors: copper },
  { id: 'millSouth', x: 560, z: 190, model: 'windmill', scale: 1, yaw: 2.2, pad: 12, colors: copper },
  { id: 'millNorth', x: 480, z: -200, model: 'crownMill', scale: 1.9, yaw: 2.5, pad: 21, colors: copper }, // stands at the end of its road, and over the terraces,
  { id: 'millEast', x: 800, z: 110, model: 'windmill', scale: 1.1, yaw: 1.9, pad: 12, colors: copper },
  { id: 'millFar', x: 780, z: -170, model: 'windmill', scale: 1.05, yaw: 2.2, pad: 12, colors: copper },
  { id: 'glowRingWood', x: 118, z: -560, model: 'crystalCluster', scale: 1.2, yaw: 0.4, pad: 0, colors: { stone: '#7e86a0', trim: '#5a6480', glow: '#49e4d6' } },
  { id: 'glowGate', x: 2, z: -474, model: 'crystalCluster', scale: 0.8, yaw: 2, pad: 0, colors: { stone: '#7e86a0', trim: '#5a6480', glow: '#49e4d6' } },
  { id: 'glowRelay', x: 92, z: -700, model: 'crystalCluster', scale: 1.4, yaw: 1.1, pad: 0, colors: { stone: '#7e86a0', trim: '#5a6480', glow: '#49e4d6' } },

  // Sunrise Ridge: field walls and the houses they belonged to.
  ...many('lowWall', 'sunrise', meadow, 0, [[45, 588, 1.29], [19, 556, 1.35], [48, 676, 1.5], [2, 690, 1.6], [66, 470, 1.6], [22, 486, 1.5], [-52, 574, 0.3], [90, 520, 0.2], [-30, 360, 1]]),
  ...many('ruinCorner', 'sunrise', meadow, 6, [[-19, 556, 0.6], [104, 500, -0.7], [-24, 432, 0.9], [100, 760, 2.6], [-120, 384, 1.2]]),

  // Glasswater Basin: what the lake has swallowed.
  ...many('drownedArch', 'glasswater', river, 0, [[-420, 238, 0.15], [-326, 212, 0.7, 0.9], [-505, 205, -0.6]]),
  ...many('ruinCorner', 'glasswater', river, 6, [[-372, 272, 2.6], [-204, 250, 0.4]]),
  ...many('lowWall', 'glasswater', river, 0, [[-160, 283, 0.1], [-430, 310, 0.5]]),
  { id: 'jetty', batch: 'glasswater', x: -516, z: 159, model: 'jetty', scale: 1, yaw: 1.87, pad: 0, floor: 0, colors: river },
  ...many('skerry', 'glasswater', river, 5, [[-424, 100, 0.4, 0.9], [-432, 52, 2, 1.1], [-352, 128, 1.2, 1.2], [-428, 200, 2.8, 0.8], [-300, 196, 0.8]]),
  ...many('buoy', 'glasswater', river, 0, [[-447, 118], [-437, 146], [-418, 128], [-410, 78], [-388, 112], [-366, 196], [-340, 178], [-322, 190]]).map((buoy) => ({ ...buoy, floor: 0 })),

  // Copperwind Terraces: the old raceway between arches of red rock.
  ...many('rockArch', 'copperwind', redrock, 0, [[330, 100, 1.99], [452, -60, 2.93], [500, 112, 0.5, 1.35], [700, 90, 2.4, 1.5], [410, -120, 1.1, 1.2]]),
  ...many('raceGate', 'copperwind', redrock, 0, [[530, 24, 1.72], [220, 128, 1.75]]),
  ...many('flagRow', 'copperwind', redrock, 0, [[277, 122, 0.25], [384, 74, 0.58], [481, 38, 0.1], [571, 7, 0.2]]),
  ...many('grandstand', 'copperwind', redrock, 8, [[536, 54, 3.14], [640, -226, 0]]),
  // Rails stand on the inside of the track only: a skiff that drifts wide finds nothing in its way.
  ...many('raceFence', 'copperwind', redrock, 0, [[581, -98, 1.22], [615, -145, 0.58], [637, -159, 0.58], [675, -160, -0.53], [696, -148, -0.53], [741, -115, -0.71], [761, -98, -0.71], [772, -60, -1.82], [766, -35, -1.82]]),
  ...many('turnBoard', 'copperwind', redrock, 0, [[593, -163, 0.58], [680, -199, -0.53], [753, -142, -0.71], [812, -70, -1.82]]),
  { id: 'aqueduct', batch: 'copperwind', x: 905, z: 10, model: 'aqueduct', scale: 1, yaw: 2.1, pad: 0, colors: redrock },

  // Whisperwood: gates over the road, elder pines above the canopy.
  ...many('stoneGate', 'whisperwood', wood, 0, [[0, -250, 0], [30, -350, -0.16], [6.2, -495, 0.31]]),
  ...many('elderPine', 'whisperwood', wood, 0, [[70, -300, 0], [-62, -338, 1], [-75, -520, 2], [92, -478, 3], [132, -640, 4], [-92, -665, 5], [-30, -250, 2.4]]),
  ...many('fallenLog', 'whisperwood', wood, 0, [[14, -395, 0.4], [-14, -494, 1.2], [46, -560, 0.9], [54, -410, 2.1], [-58, -536, 0.2]]),

  // Finger-posts at the forks; the arm points along the path to a wonder.
  ...posts('sunrise', meadow, [[25, 736, 2.8], [43, 570, -0.4]]),
  ...posts('glasswater', river, [[-474, 279, -0.9], [-241, 314, -1.4], [-392, 292, 1.6]]),
  ...posts('copperwind', redrock, [[351, 95, 1.3], [443, 35, -1.2]]),
  ...posts('whisperwood', wood, [[26, -378, 2.9], [28, -604, 0.1]]),
  ...posts('sunrise', { ...solemn, moss: meadow.moss }, [[-22, 110, -2.4], [56, -123, -0.6]]).map((post) => ({ ...post, id: `ring-${post.id}` })),

  // Painted signs where the main roads part: each arm points down a road and
  // shows, by shape and colour, what lies at its end.
  ...forks([
    [31, 291, [['ring', -7, -40], ['drop', -90, 0]]],
    [14, 405, [['ring', -8, -44], ['kite', 60, -10]]],
    [72, 87, [['sail', 64, 6], ['pine', 32, -48], ['ring', -60, -10]]],
    [421, 45, [['sail', 100, -10], ['mill', 24, -96]]],
    [1, -531, [['pine', 34, -78], ['tower', -80, -22]]],
    [-550, 183, [['drop', -48, -90], ['boat', 34, -14]]],
  ]),

  // Heart Ring: standing stones that wake together with it.
  ...[[7, 213, 0.27], [-7, 217, 0.27], [2, 168, 0], [-14, 168, 0], [-24, 86, -0.55], [-44, 97, -0.55], [105, 52, -0.3], [91, 48, -0.3], [77, -93, 0.46], [63, -87, 0.46], [37, -163, 0.41], [23, -157, 0.41]]
    .map(([x, z, yaw], i) => ({ id: `ringStone${i}`, follows: 'heartRing', x, z, model: 'standingStone', scale: 1, yaw, pad: 0, colors: solemn })),
];
