// A flight along a road of the ring of winds. It starts by itself when the
// wing is carried in at the mouth, counts the rings and, on a quick road, the
// seconds. Leaving the wind ends it; nothing is lost but the time.
const LATE = 0.3; // share of a road after which joining it is no flight from end to end

export function createWindFlight({ roads, ring, patience, tell }) {
  const flight = { core: { id: 'windFlight', trial: 'windFlight' }, stage: 'ready', road: null, progress: 0, hits: 0, total: 0, elapsed: 0, left: 0, reset, target, update };
  let adrift = 0, reached = 0;

  function reset() {
    Object.assign(flight, { stage: 'ready', road: null, progress: 0, hits: 0, total: 0, elapsed: 0, left: 0 });
    adrift = reached = 0;
  }
  function target() { return flight.road?.gates[flight.progress] ?? null; }

  /** How far along its line the road has carried someone, as an index into its points. */
  function placeOn({ points }, { x, y, z }) {
    let best = Infinity, index = 0;
    points.forEach((point, i) => {
      const away = Math.hypot(point.x - x, point.y - y, point.z - z);
      if (away < best) [best, index] = [away, i];
    });
    const { x: wayX, z: wayZ } = points[Math.min(index + 1, points.length - 1)].clone().sub(points[Math.max(index - 1, 0)]).normalize();
    return index + ((x - points[index].x) * wayX + (z - points[index].z) * wayZ) / (flight.road.length / points.length);
  }

  function begin(road, position) {
    flight.road = road;
    reached = placeOn(road, position);
    if (reached > road.points.length * LATE) return reset();
    Object.assign(flight, { stage: 'running', total: road.gates.length, progress: road.gates.filter(({ index }) => index < reached).length });
    tell({ type: 'flightStart', road });
    return undefined;
  }

  function finish() {
    const { road, hits, total, elapsed } = flight;
    reset();
    tell({ type: 'flightDone', road, hits, total, seconds: elapsed, clean: hits === total });
  }

  function update(dt, { position, stream }) {
    const road = roads.includes(stream) ? stream : null;
    if (!flight.road) {
      if (road) begin(road, position);
      return;
    }
    flight.elapsed += dt;
    adrift = road === flight.road ? 0 : adrift + dt;
    const { points, gates, length } = flight.road, now = placeOn(flight.road, position);
    reached = Math.max(reached, now);
    flight.left = length * (1 - Math.min(1, reached / (points.length - 1)));
    const gate = gates[flight.progress];
    if (gate && reached >= gate.index) {
      const hit = Math.hypot(position.x - gate.x, position.y + 1 - gate.y, position.z - gate.z) < ring + 3 && !adrift;
      flight.progress += 1;
      if (hit) flight.hits += 1;
      tell({ type: hit ? 'ring' : 'ringMissed', road: flight.road, index: flight.progress });
    }
    if (reached >= points.length - 2.5) finish();
    else if (adrift > patience) {
      const { hits, total } = flight;
      reset();
      tell({ type: 'flightLost', road: null, hits, total });
    }
  }

  return flight;
}
