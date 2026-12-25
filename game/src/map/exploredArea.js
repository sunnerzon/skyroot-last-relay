// Remembers which parts of the world the traveller has seen, and keeps the
// mist that lies over the rest of the map.
import { smoothstep } from '../core/math.js';

const CELLS = 64;
export const COVER_OPACITY = 0.4, COVER_COLOR = '#e4ece6'; // mist, thin enough to see land and roads through

export function createExploredArea(size) {
  const seen = new Uint8Array(CELLS * CELLS);
  const cover = document.createElement('canvas');
  cover.width = cover.height = CELLS * 4;
  const context = cover.getContext('2d');
  let dirty = true, last = '';

  /** Marks everything within `reach` metres as seen; true when something was new. */
  function reveal(x, z, reach) {
    const cell = size / CELLS, cx = (x / size + 0.5) * CELLS, cz = (z / size + 0.5) * CELLS, r = reach / cell;
    const key = `${cx.toFixed(1)} ${cz.toFixed(1)} ${r.toFixed(1)}`;
    if (key === last) return false;
    last = key;
    let fresh = false;
    for (let j = Math.max(0, Math.floor(cz - r)); j < Math.min(CELLS, cz + r); j++) {
      for (let i = Math.max(0, Math.floor(cx - r)); i < Math.min(CELLS, cx + r); i++) {
        if (seen[j * CELLS + i] || Math.hypot(i + 0.5 - cx, j + 0.5 - cz) > r) continue;
        seen[j * CELLS + i] = 1;
        fresh = dirty = true;
      }
    }
    return fresh;
  }

  /** The cover as a canvas: opaque where unseen, with a soft edge. */
  function coverImage() {
    if (!dirty) return cover;
    dirty = false;
    const image = context.createImageData(cover.width, cover.height);
    const rgb = [1, 3, 5].map((i) => parseInt(COVER_COLOR.slice(i, i + 2), 16));
    const at = (i, j) => seen[Math.min(CELLS - 1, Math.max(0, j)) * CELLS + Math.min(CELLS - 1, Math.max(0, i))];
    for (let y = 0; y < cover.height; y++) {
      for (let x = 0; x < cover.width; x++) {
        const gx = (x + 0.5) / 4 - 0.5, gy = (y + 0.5) / 4 - 0.5, i = Math.floor(gx), j = Math.floor(gy), fx = gx - i, fy = gy - j;
        const open = (at(i, j) * (1 - fx) + at(i + 1, j) * fx) * (1 - fy) + (at(i, j + 1) * (1 - fx) + at(i + 1, j + 1) * fx) * fy;
        const p = (y * cover.width + x) * 4;
        image.data.set(rgb, p);
        image.data[p + 3] = 255 * COVER_OPACITY * (1 - smoothstep(0.1, 0.75, open));
      }
    }
    context.putImageData(image, 0, 0);
    return cover;
  }

  const isSeen = (x, z) => {
    const i = Math.floor((x / size + 0.5) * CELLS), j = Math.floor((z / size + 0.5) * CELLS);
    return i >= 0 && j >= 0 && i < CELLS && j < CELLS && seen[j * CELLS + i] === 1;
  };
  /** How much has been seen, 0..1, of the cells whose middle passes `counts(x, z)`. */
  function share(counts) {
    const middle = (index) => ((index + 0.5) / CELLS - 0.5) * size;
    let all = 0, known = 0;
    seen.forEach((cell, index) => {
      if (!counts(middle(index % CELLS), middle(Math.floor(index / CELLS)))) return;
      all += 1;
      known += cell;
    });
    return known / all;
  }

  /** Packs the grid into hex, four cells per digit. */
  function toText() {
    let out = '';
    for (let i = 0; i < seen.length; i += 4) out += (seen[i] | (seen[i + 1] << 1) | (seen[i + 2] << 2) | (seen[i + 3] << 3)).toString(16);
    return out;
  }
  function fromText(packed) {
    seen.fill(0);
    if (typeof packed === 'string' && /^[0-9a-f]+$/.test(packed) && packed.length === seen.length / 4) {
      for (let i = 0; i < seen.length; i++) seen[i] = (parseInt(packed[i >> 2], 16) >> (i & 3)) & 1;
    }
    dirty = true;
    last = '';
  }

  return { reveal, coverImage, isSeen, share, toText, fromText };
}
