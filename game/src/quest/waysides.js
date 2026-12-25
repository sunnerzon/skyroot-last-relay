// The small wonders beside the way: asleep until someone stops to wake them.
export function createWaysides({ wonders, rules, heightField, tell }) {
  const found = new Set();
  const sites = wonders.map((wonder) => ({ ...wonder, y: heightField.groundHeight(wonder.x, wonder.z), reach: rules.reach + (wonder.pad ?? 0) / 2 }));
  const away = (site, { x, z }) => Math.hypot(site.x - x, site.z - z);

  /** The closest one still asleep, or null. */
  function nearest(position) {
    let best = null;
    for (const site of sites) if (!found.has(site.id) && (!best || away(site, position) < away(best, position))) best = site;
    return best;
  }
  /** The sleeping wonder close enough to touch, or null. */
  function inReach(position) {
    return sites.find((site) => !found.has(site.id) && away(site, position) < site.reach && Math.abs(position.y - site.y) < rules.height) ?? null;
  }
  function wake(id) {
    const site = sites.find((one) => one.id === id);
    if (!site || found.has(id)) return false;
    found.add(id);
    tell({ type: 'wonder', id, name: site.name, words: site.words, x: site.x, z: site.z, count: found.size, total: sites.length });
    return true;
  }
  function restore(ids) {
    found.clear();
    for (const { id } of sites) if (ids.includes(id)) found.add(id);
  }
  return { found, sites, nearest, inReach, wake, restore, get count() { return found.size; }, total: sites.length };
}
