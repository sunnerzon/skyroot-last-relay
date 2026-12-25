// Keeps the journey in this browser. Storage may be blocked, full or damaged;
// every path here answers with null or false instead of throwing.
const KEY = 'openworld.journey.v1';

const isNumber = (value) => typeof value === 'number' && Number.isFinite(value);
const isPlace = (place) => Boolean(place) && isNumber(place.x) && isNumber(place.z);

/** Accepts only data this version wrote; anything odd is dropped. */
function checked(data, worldSize) {
  const inside = (place) => isPlace(place) && Math.abs(place.x) < worldSize / 2 && Math.abs(place.z) < worldSize / 2;
  if (!data || data.version !== 1 || !inside(data.player)) return null;
  return {
    seed: data.seed,
    player: { x: data.player.x, z: data.player.z, yaw: isNumber(data.player.yaw) ? data.player.yaw : 0 },
    skiff: inside(data.skiff) ? { x: data.skiff.x, z: data.skiff.z, yaw: isNumber(data.skiff.yaw) ? data.skiff.yaw : 0 } : null,
    riding: data.riding === true,
    hour: isNumber(data.hour) && data.hour >= 0 && data.hour < 24 ? data.hour : 9,
    discovered: Array.isArray(data.discovered) ? data.discovered.filter((id) => typeof id === 'string') : [],
    waypoint: inside(data.waypoint) ? { x: data.waypoint.x, z: data.waypoint.z } : null,
    explored: typeof data.explored === 'string' ? data.explored : '',
  };
}

export function readJourney(worldSize, seed) {
  try {
    const data = checked(JSON.parse(localStorage.getItem(KEY)), worldSize);
    return data && data.seed === seed ? data : null; // a different world needs a new journey
  } catch {
    return null;
  }
}

export function writeJourney(state) {
  try {
    localStorage.setItem(KEY, JSON.stringify({ version: 1, ...state }));
    return true;
  } catch {
    return false;
  }
}

export function eraseJourney() {
  try {
    localStorage.removeItem(KEY);
  } catch { /* nothing was kept */ }
}
