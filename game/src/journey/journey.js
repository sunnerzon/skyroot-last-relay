// What the player has achieved: landmarks found, the region they are in, and
// the marker they set. Announces changes; knows nothing about the screen.
const REGION_SETTLE = 1.4; // seconds inside before a region is announced

export function createJourney({ landmarks, regionField, onDiscover, onRegion }) {
  const journey = { discovered: new Set(), waypoint: null, region: null, update, reset, isComplete };
  let candidate = null, held = 0;

  function update(position, dt) {
    for (const mark of landmarks) {
      if (journey.discovered.has(mark.id) || Math.hypot(position.x - mark.x, position.z - mark.z) > mark.discoverRadius) continue;
      journey.discovered.add(mark.id);
      onDiscover(mark);
    }
    if (journey.waypoint && Math.hypot(position.x - journey.waypoint.x, position.z - journey.waypoint.z) < 9) journey.waypoint = null;

    const region = regionField.regionAt(position.x, position.z);
    held = region === candidate ? held + dt : 0;
    candidate = region;
    if (region !== journey.region && (held > REGION_SETTLE || !journey.region)) {
      journey.region = region;
      onRegion(region);
    }
  }

  function reset() {
    journey.discovered.clear();
    journey.waypoint = journey.region = candidate = null;
  }
  function isComplete() {
    return journey.discovered.size === landmarks.length;
  }

  return journey;
}
