// Keeps the names on the map from covering each other: every symbol and name
// takes its room, and a new name goes to the first place that is still free.
export function createLabelRoom(context, width, height) {
  const taken = [], roads = [];
  const meets = (box) => (other) => box.x < other.x + other.w && other.x < box.x + box.w && box.y < other.y + other.h && other.y < box.y + box.h;
  const isInside = (box) => box.x > 0 && box.y > 0 && box.x + box.w < width && box.y + box.h < height;
  const around = (x, y, w, h) => ({ x: x - w / 2, y: y - h / 2, w, h });

  /** Reserves a box round (x, y). */
  const take = (x, y, w, h = w) => taken.push(around(x, y, w, h));

  /** Reserves a piece of road: only the names of regions keep off it. */
  const takeRoad = (x, y, w) => roads.push(around(x, y, w, w));

  /** Takes the first of `spots` where a box of w × h covers nothing; null when there is none. Roads count unless `mayCross`. */
  function settle(spots, w, h, mayCross = false) {
    for (const { x, y } of spots) {
      const box = around(x, y, w, h), hits = meets(box);
      if (!isInside(box) || taken.some(hits) || (!mayCross && roads.some(hits))) continue;
      taken.push(box);
      return { x, y };
    }
    return null;
  }

  /** Finds room for `words` beside a symbol of `radius` and hands the place to `draw`; without room nothing is written. */
  function write(words, x, y, radius, pixels, font, draw) {
    context.font = font;
    const w = context.measureText(words).width + pixels * 0.8, h = pixels * 1.36, side = radius + 4 + w / 2, drop = radius + 3 + h / 2;
    for (const [dx, dy] of [[0, -drop], [0, drop], [side, 0], [-side, 0], [side, -drop], [-side, -drop], [side, drop], [-side, drop]]) {
      const box = around(x + dx, y + dy, w, h);
      if (!isInside(box) || taken.some(meets(box))) continue;
      taken.push(box);
      draw(words, x + dx, y + dy);
      return;
    }
  }

  return { take, takeRoad, settle, write };
}
