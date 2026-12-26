// The two moments at which there is something to choose: which Relay to make
// for first, and which of two wind roads to take. Every number told about a
// road comes from the road itself.
const NEAR_FORK = 140; // metres from an updraft within which its roads are compared
const AFTER_TURN = 14; // seconds for which the vane's new roads are shown at Kitewick
const JOINING = 1.04; // a flight takes a little longer than the wind itself, for the turn into it

export function createChoices({ quest, sites, state, trials, isOpen }) {
  const flat = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
  const draftOf = (id) => sites.updrafts.find((draft) => draft.id === id);

  /** Every Relay still dark, from west to east: { id, trial, x, z }, `x` and `z` being where its core is won. */
  function relays(actor) {
    return trials.filter(({ core }) => !state.relays.has(core.relay)).map((trial) => ({ id: trial.core.relay, trial: trial.core.trial, ...pick(trial.target(actor)) }))
      .sort((a, b) => sites.sockets.get(a.id).x - sites.sockets.get(b.id).x);
  }
  const pick = ({ x, z }) => ({ x, z });

  /** What a road offers whoever takes it, beside the one it is compared with. */
  function terms(road, other) {
    const seconds = (one) => Math.round((one.length / one.speed) * JOINING), { x, z } = road.points[0];
    return {
      id: road.id, name: road.name, kind: road.kind, x, z, seconds: seconds(road), best: state.flights[road.id] ?? 0,
      rings: road.gates.length, steers: road.guide > 0, sooner: Math.max(0, seconds(other) - seconds(road)),
    };
  }

  /** The open roads that begin at the updraft nearest to `position`: { from, to, away, roads }, or null. */
  function fork(position) {
    const open = sites.roads.roads.filter(isOpen), starts = [...new Set(open.map(({ from }) => from))].map((id) => ({ id, away: flat(draftOf(id), position) }));
    if (!starts.length) return null;
    const { id, away } = starts.reduce((best, one) => (one.away < best.away ? one : best)), roads = open.filter(({ from }) => from === id);
    return { from: id, to: roads[0].to, away, roads: roads.map((road) => terms(road, roads.find((one) => one !== road) ?? road)) };
  }

  /** What there is to choose here and now: { type: 'relays' | 'roads', ... }, or null. */
  function here(actor, { choosing, turnedFor }) {
    if (choosing) return { type: 'relays', relays: relays(actor) };
    const roads = fork(actor.position), turned = turnedFor < AFTER_TURN;
    return roads && (turned || roads.away < NEAR_FORK) ? { type: 'roads', turned, ...roads } : null;
  }

  return { here, fork };
}
