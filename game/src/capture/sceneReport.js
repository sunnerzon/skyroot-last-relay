// What is really going on in a staged scene, read from the running game rather
// than from the scene's own settings. The capture tool checks every picture by it.

export function reportScene(name, settled, { session, screen, world }) {
  const { traveller, quest, journey, explored } = session, { state } = quest, trial = quest.running(), { heightField } = world;
  const isLand = (x, z) => heightField.groundHeight(x, z) > heightField.waterLevel(x, z);
  return {
    scene: name, settled, mode: traveller.mode, riding: session.riding,
    region: world.regionField.regionAt(traveller.position.x, traveller.position.z).id,
    trial: trial?.core.trial ?? null, run: trial?.core.id ?? null, stage: trial?.stage ?? null,
    progress: trial?.reached ?? trial?.progress ?? 0, timeLeft: trial?.timeLeft ?? null,
    map: screen.worldMap.isOpen(), explored: explored.share(isLand), discovered: journey.discovered.size,
    cores: state.cores.size, relays: state.relays.size, shards: state.shards.size, wonders: state.waysides.found.size,
    roads: quest.sites.roads.roads.filter(({ opensWith }) => state.relays.has(opensWith)).length, flown: Object.keys(state.flights).length, windsTurned: state.windsTurned, use: quest.offer(session.actor())?.type ?? null,
  };
}
