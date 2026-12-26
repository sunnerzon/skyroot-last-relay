// Hands for the wind roads in tests and pictures: looks along the line, turns a
// moment late, and only ever holds the keys a player has.

/** Runs inside the page: adds `window.__flyer`, which flies a road the way a player would. */
export function installFlyer() {
  const { session, view, play } = window.__game, { quest, traveller } = session, wrap = (angle) => Math.atan2(Math.sin(angle), Math.cos(angle));
  const heading = (from, to) => Math.atan2(-(to.x - from.x), -(to.z - from.z)), nearest = (points) => points.reduce((best, point, i) => (point.distanceTo(traveller.position) < points[best].distanceTo(traveller.position) ? i : best), 0);
  const roadOf = (id) => quest.sites.roads.roads.find((road) => road.id === id);

  function journeyWith({ relays = [], ...more } = {}) {
    session.begin();
    quest.restore({ cores: ['tide', 'copper', 'grove'].slice(0, relays.length), relays, shards: [], seedLit: false, camp: 'windpost', lesson: 3, elapsed: 0, falls: 0, ...more });
  }

  /**
   * Along a road from the updraft where it begins; `hands` false lets go once the wind has hold. `climb` rises
   * from the ground by jumping, as a player must; otherwise the flight starts at the top of the updraft.
   */
  function fly(id, { hands = true, delay = 0.25, climb = false } = {}) {
    const road = roadOf(id), { points } = road, draft = quest.sites.updrafts.find((one) => one.id === road.from), result = { rings: 0, seconds: null, reached: false, joined: false };
    if (climb) {
      for (let i = 0; i < 400 && (traveller.mode !== 'glide' || traveller.position.y < draft.top - 5); i++) play(0.1, { jumpHeld: true }, { jumpPressed: traveller.mode !== 'glide' && i % 2 === 0 });
    } else {
      traveller.placeAt(draft.x, draft.z, heading(draft, points[2]));
      traveller.position.y = draft.top - 3;
      traveller.mode = 'glide';
    }
    const seen = []; // the flyer acts on what they saw `delay` seconds ago
    for (let time = 0; time < 70; time += 0.05) {
      const { flight } = quest;
      if (flight.road === road) {
        result.joined = true;
        result.rings = flight.hits;
      } else if (result.joined || traveller.mode !== 'glide') break;
      const at = nearest(points), goal = result.joined ? points[Math.min(points.length - 1, at + 3)] : points[1];
      seen.push(wrap(heading(traveller.position, goal) - traveller.yaw));
      const off = seen.at(-1 - Math.round(delay / 0.05)) ?? seen[0];
      view.camera.yaw = traveller.yaw;
      play(0.05, hands || !result.joined ? { moveX: -Math.sin(off), moveY: Math.cos(off), jumpHeld: true } : { jumpHeld: true });
    }
    result.reached = traveller.position.distanceTo(points.at(-1)) < 45;
    result.seconds = quest.state.flights[id] ?? null;
    return result;
  }
  window.__flyer = { fly, journeyWith, roadOf };
}
