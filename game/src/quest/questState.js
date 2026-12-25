// What has been achieved, and nothing else: cores won, relays lit, the Seed,
// shards, wonders and the last camp. Every change is told to one listener.
export function createQuestState(quest, waysides, tell) {
  const coreIds = quest.cores.map(({ id }) => id);
  const state = {
    cores: new Set(), relays: new Set(), shards: new Set(), waysides,
    seedLit: false, camp: quest.camp, lesson: 0, elapsed: 0, falls: 0,
    held, winCore, lightRelay, lightSeed, takeShard, reachCamp, learn, reset, snapshot, restore,
  };

  /** Cores in hand: any core fits any relay, so counting is enough. */
  function held() { return state.cores.size - state.relays.size; }

  function winCore(id) {
    if (state.cores.has(id)) return false;
    state.cores.add(id);
    tell({ type: 'core', id, count: state.cores.size });
    return true;
  }
  function lightRelay(id) {
    if (state.relays.has(id) || held() < 1) return false;
    state.relays.add(id);
    tell({ type: 'relay', id, count: state.relays.size });
    return true;
  }
  function lightSeed() {
    if (state.seedLit || state.relays.size < quest.relays.length) return false;
    state.seedLit = true;
    tell({ type: 'seed' });
    return true;
  }
  function takeShard(id) {
    if (state.shards.has(id)) return false;
    state.shards.add(id);
    tell({ type: 'shard', id, count: state.shards.size });
    return true;
  }
  function reachCamp(id) { state.camp = id; }
  function learn(lesson) { state.lesson = Math.max(state.lesson, lesson); }

  function reset() {
    for (const set of [state.cores, state.relays, state.shards]) set.clear();
    waysides.restore([]);
    Object.assign(state, { seedLit: false, camp: quest.camp, lesson: 0, elapsed: 0, falls: 0 });
  }

  function snapshot() {
    const { cores, relays, shards, seedLit, camp, lesson, elapsed, falls } = state;
    return { cores: [...cores], relays: [...relays], shards: [...shards], waysides: [...waysides.found], seedLit, camp, lesson, elapsed, falls };
  }

  /** Takes back a checked snapshot, dropping whatever cannot be true. */
  function restore(saved) {
    reset();
    for (const id of coreIds) if (saved.cores.includes(id)) state.cores.add(id);
    for (const id of quest.relays) if (saved.relays.includes(id) && held() > 0) state.relays.add(id);
    quest.shards.forEach((_, i) => { if (saved.shards.includes(`shard${i + 1}`)) state.shards.add(`shard${i + 1}`); });
    waysides.restore(saved.waysides ?? []);
    state.seedLit = saved.seedLit && state.relays.size === quest.relays.length;
    state.camp = [quest.camp, quest.seed, ...quest.relays].includes(saved.camp) ? saved.camp : quest.camp;
    Object.assign(state, { lesson: saved.lesson, elapsed: saved.elapsed, falls: saved.falls });
  }

  return state;
}
