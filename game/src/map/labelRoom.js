// Keeps the names on the map from covering each other: every symbol and name
// takes its room, and a new name goes to the first side that is still free.

export function createLabelRoom(context, width, height) {
  const taken = [];
  const isFree = (box) => box.x > 0 && box.y > 0 && box.x + box.w < width && box.y + box.h < height
    && !taken.some((other) => box.x < other.x + other.w && other.x < box.x + box.w && box.y < other.y + other.h && other.y < box.y + box.h);

  /** Reserves a box round (x, y). */
  const take = (x, y, w, h = w) => taken.push({ x: x - w / 2, y: y - h / 2, w, h });

  /** Finds room for `words` beside a symbol of `radius` and hands the place to `draw`; without room nothing is written. */
  function write(words, x, y, radius, pixels, font, draw) {
    context.font = font;
    const w = context.measureText(words).width + pixels * 0.8, h = pixels * 1.36, side = radius + 4 + w / 2, drop = radius + 3 + h / 2;
    for (const [dx, dy] of [[0, drop], [0, -drop], [side, 0], [-side, 0], [0, -drop - radius * 2], [side, drop], [-side, drop]]) {
      const box = { x: x + dx - w / 2, y: y + dy - h / 2, w, h };
      if (!isFree(box)) continue;
      taken.push(box);
      draw(words, x + dx, y + dy);
      return;
    }
  }

  return { take, write };
}
