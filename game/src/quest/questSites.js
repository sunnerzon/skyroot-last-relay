// Where the quest happens. Reads theme/quest.js and the landmark table, and
// settles every core, gate, wisp stop, shard, updraft and current on the
// terrain, so a changed map needs no changed numbers.
import * as THREE from 'three';
import { yawTowards } from '../core/math.js';
import { createSiteFinder } from './siteFinder.js';
import { createWindRoads } from '../wind/windRoads.js';

const CURRENT_STEPS = 40;

export function createQuestSites({ quest, windRoads, landmarks, landmarkField, heightField, solids }) {
  const finder = createSiteFinder({ heightField, solids });
  const byId = new Map(landmarks.map((mark) => [mark.id, mark]));
  const heart = byId.get(quest.seed);
  const place = (id) => {
    const mark = byId.get(id);
    if (!mark) throw new Error(`theme/quest.js names an unknown landmark: ${id}`);
    return mark;
  };

  const sockets = new Map();
  for (const id of [quest.seed, ...quest.relays]) sockets.set(id, landmarkField.anchor(id, 'socket').clone());
  const lamps = new Map(quest.relays.map((id) => [id, landmarkField.anchor(id, 'lamp').clone()]));
  const seed = landmarkField.anchor(quest.seed, 'seed').clone();

  /** A point at a bearing around a mark, where 0 looks at the Heart Ring. */
  function around(mark, { bearing, distance }) {
    const angle = Math.atan2(heart.z - mark.z, heart.x - mark.x) + bearing;
    return { x: mark.x + Math.cos(angle) * distance, z: mark.z + Math.sin(angle) * distance };
  }

  const cores = quest.cores.map((core) => ({ ...core, ...trials[core.trial](core, place(core.relay), { finder, around, socket: sockets.get(core.relay) }) }));

  const updrafts = quest.updrafts.map((draft) => {
    const source = cores.find((core) => core.id === draft.core);
    const spot = source ? source.ledge
      : finder.ground(place(draft.near).x + draft.dx, place(draft.near).z + draft.dz, { room: draft.radius * 0.6, level: 0.8, reach: 40 });
    const height = source ? source.rise : draft.height;
    return { ...draft, height, x: spot.x, z: spot.z, base: spot.y, top: spot.y + height };
  });
  const roads = createWindRoads({ plan: windRoads, updrafts, heightField, solids });
  const homeward = quest.currents.map((current) => layCurrent(current, quest.current, updrafts, heightField)), currents = [...homeward, ...roads.roads];

  const shards = quest.shards.map((shard, index) => {
    const id = `shard${index + 1}`;
    if (shard.current) {
      const { points } = currents.find((current) => current.id === shard.current);
      const { x, y, z } = points[Math.round(shard.at * (points.length - 1))];
      return { id, x, y, z };
    }
    if (shard.updraft) {
      const draft = updrafts.find((one) => one.id === shard.updraft);
      return { id, x: draft.x, y: draft.base + draft.height * shard.up, z: draft.z };
    }
    const mark = place(shard.near), spot = finder.ground(mark.x + shard.dx, mark.z + shard.dz, { room: 1.4 });
    return { id, x: spot.x, y: spot.y + 1.3, z: spot.z };
  });

  /** Where a camp sets you down: beside its socket, facing the Heart Ring, with a berth for the skiff. */
  function camp(id) {
    const mark = place(id), socket = sockets.get(id);
    const spot = finder.ground(socket?.x ?? mark.x + 8, socket?.z ?? mark.z, { room: 0.8, reach: 24 });
    const { x, z } = finder.ground(spot.x + 8, spot.z + 5, { room: 2.6, reach: 30 });
    return { x: spot.x, z: spot.z, berth: { x, z }, yaw: yawTowards(heart.x - spot.x || 0, heart.z - spot.z || -1) };
  }
  const camps = new Map([quest.camp, quest.village, quest.seed, ...quest.relays].map((id) => [id, { id, mark: place(id), ...camp(id) }]));

  /** The Lake Run's gates stand in open water, each facing the way through. */
  const buoys = quest.lakeRun.course.map(([x, z]) => finder.settle(x, z));
  buoys.forEach((gate, i) => {
    const from = buoys[i - 1] ?? gate, to = buoys[i + 1] ?? gate;
    gate.yaw = yawTowards(to.x - from.x, to.z - from.z);
  });
  const lakeRun = { ...quest.lakeRun, gates: buoys, home: new THREE.Vector3(buoys.at(-1).x, buoys.at(-1).y + 2.4, buoys.at(-1).z) };
  const village = ['vane', 'broad', 'swift', 'chart'].map((kind) => ({ kind, ...landmarkField.anchor(quest.village, kind).clone() }));

  return { cores, lakeRun, village, roads, updrafts, currents, shards, camps, sockets, lamps, seed };
}

/** Each trial's own geography. */
const trials = {
  glideCatch(core, relay, { finder }) {
    const lake = finder.water(relay.x, relay.z, { ...core.shore, open: core.open });
    if (!lake) throw new Error(`No open water near ${core.relay} for the ${core.name}`);
    // Step back towards the relay until there is land to leap from.
    const dx = relay.x - lake.x, dz = relay.z - lake.z, distance = Math.hypot(dx, dz);
    const step = Math.min(distance * 0.75, core.leap);
    const ledge = finder.ground(lake.x + (dx / distance) * step, lake.z + (dz / distance) * step, { room: 5, level: 0.8, reach: 50 });
    const home = new THREE.Vector3(lake.x, lake.y + core.height, lake.z);
    // High enough that an unhurried glide still arrives, however wide the water.
    const rise = home.y - ledge.y + Math.hypot(ledge.x - lake.x, ledge.z - lake.z) / core.glide;
    return { home, ledge, rise, start: ledge };
  },

  gateRun(core, relay, { finder, around }) {
    const gates = core.gates.map((gate) => {
      const { x, z } = around(relay, gate);
      return finder.ground(x, z, { room: core.width * 0.8, level: 0.88, reach: 48 });
    });
    gates.forEach((gate, i) => {
      const from = gates[i - 1] ?? relay, to = gates[i + 1] ?? gate;
      gate.yaw = yawTowards(to.x - from.x, to.z - from.z);
    });
    const last = gates.at(-1);
    return { gates, home: new THREE.Vector3(last.x, last.y + 2.4, last.z), start: gates[0] };
  },

  wispChase(core, relay, { finder, around }) {
    const stops = core.stops.map((stop) => {
      const { x, z } = around(relay, stop);
      return finder.ground(x, z, { room: 1.8, level: 0.8, reach: 40 });
    });
    const last = stops.at(-1);
    return { stops, home: new THREE.Vector3(last.x, last.y + 2, last.z), start: stops[0] };
  },
};

/** A smooth line of air from the top of one updraft to near another. */
function layCurrent(current, { clearance, arch }, updrafts, heightField) {
  const from = updrafts.find((draft) => draft.id === current.from), to = updrafts.find((draft) => draft.id === current.to);
  const fromTop = from.top - 4, toTop = to.top - 8;
  const length = Math.hypot(to.x - from.x, to.z - from.z), end = 1 - current.stopShort / length;
  const heights = [], points = [];
  for (let i = 0; i <= CURRENT_STEPS; i++) {
    const t = (i / CURRENT_STEPS) * end, bow = Math.sin(t * Math.PI), bend = current.bend ?? { x: 0, z: 0 };
    const x = from.x + (to.x - from.x) * t + bend.x * bow, z = from.z + (to.z - from.z) * t + bend.z * bow;
    points.push(new THREE.Vector3(x, 0, z));
    heights.push(Math.max(fromTop + (toTop - fromTop) * t + arch * bow, heightField.groundHeight(x, z) + clearance));
  }
  // Ease the climbs so the line never kinks over a ridge.
  for (let pass = 0; pass < 6; pass++) {
    for (let i = 1; i < CURRENT_STEPS; i++) heights[i] = Math.max(heights[i], (heights[i - 1] + heights[i + 1]) / 2 - 0.4);
  }
  points.forEach((point, i) => { point.y = heights[i]; });
  return { ...current, points };
}
