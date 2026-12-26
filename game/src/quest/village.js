// Kitewick: four things to do for whoever leaves the road. The Great Vane
// turns the ring of winds round, the kitemaker lends one of two wings, and the
// chart keeper marks the nearest sleeping wonder. None of it is ever required.
const HANDS = 3.4, TALL = 6; // metres within which something can be used

export function createVillage({ spots, state, tell }) {
  const away = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
  const isWing = (kind) => kind === 'broad' || kind === 'swift';

  /** What E would do beside one of the four spots: { type, id }, or null. */
  function offer(position) {
    const spot = spots.find((one) => away(one, position) < HANDS && Math.abs(position.y - one.y) < TALL);
    if (!spot) return null;
    const { kind } = spot;
    if (kind === 'vane') return { type: state.relays.size ? 'vane' : 'vaneStill', id: kind };
    if (kind === 'chart') return state.waysides.nearest(position) ? { type: 'chart', id: kind } : null;
    return { type: state.wing === kind ? 'plainWing' : `${kind}Wing`, id: kind };
  }

  function use({ id }, position) {
    if (id === 'vane') {
      state.windsTurned = !state.windsTurned;
      tell({ type: 'windsTurned', turned: state.windsTurned });
    } else if (isWing(id)) {
      state.wing = state.wing === id ? 'plain' : id;
      tell({ type: 'wing', wing: state.wing });
    } else {
      const wonder = state.waysides.nearest(position);
      tell({ type: 'charted', wonder, from: { x: position.x, z: position.z } });
    }
    return true;
  }
  return { spots, offer, use };
}
