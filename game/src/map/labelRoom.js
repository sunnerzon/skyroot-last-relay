// Keeps the names on the map from covering each other: every symbol and name
// takes its room, and a new name goes to the first side that is still free.
import { drawLabel } from './mapSymbols.js';

export function createLabelRoom(context, width, height) {
  const taken = [];
  const isFree = (box) => box.x > 0 && box.y > 0 && box.x + box.w < width && box.y + box.h < height
    && !taken.some((other) => box.x < other.x + other.w && other.x < box.x + box.w && box.y < other.y + other.h && other.y < box.y + box.h);

  /** Reserves a box round (x, y). */
  const take = (x, y, w, h = w) => taken.push({ x: x - w / 2, y: y - h / 2, w, h });

  /** Writes `words` beside a symbol of `radius`, or not at all when there is no room. */
  function write(words, x, y, radius, pixels, font, color, halo) {
    context.font = font;
    const w = context.measureText(words).width + 8, h = pixels * 1.3, side = radius + 4 + w / 2, drop = radius + 3 + h / 2;
    for (const [dx, dy] of [[0, drop], [0, -drop], [side, 0], [-side, 0], [0, -drop - radius * 2]]) {
      const box = { x: x + dx - w / 2, y: y + dy - h / 2, w, h };
      if (!isFree(box)) continue;
      taken.push(box);
      drawLabel(context, words, x + dx, y + dy, font, color, halo);
      return;
    }
  }

  return { take, write };
}
