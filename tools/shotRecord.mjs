// Ties the screenshots to the game they were taken from: shots-record.json
// holds a hash of game/, and for every picture its hash and the game's state.
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';

export const root = resolve(import.meta.dirname, '..');
export const recordPath = join(root, 'shots-record.json');
export const MOST_BYTES = 256 * 1024;
export const SHOT_SIZE = '1280x720';
export const hashOf = (bytes) => createHash('sha256').update(bytes).digest('hex');
export const listedShots = () => JSON.parse(readFileSync(join(root, 'shots.json'), 'utf8'));

/** Width and height written in a JPEG's own frame header, like "1280x720". */
export function sizeOf(jpeg) {
  for (let at = 2; at + 9 < jpeg.length && jpeg[at] === 0xff; at += 2 + jpeg.readUInt16BE(at + 2)) {
    const kind = jpeg[at + 1];
    if (kind >= 0xc0 && kind <= 0xc3) return `${jpeg.readUInt16BE(at + 7)}x${jpeg.readUInt16BE(at + 5)}`;
  }
  return 'unreadable';
}

/** One hash over every path and byte of game/. */
export function hashGame() {
  const game = join(root, 'game'), whole = createHash('sha256');
  const files = readdirSync(game, { recursive: true }).map((name) => join(game, name)).filter((path) => statSync(path).isFile());
  for (const path of files.sort()) whole.update(`${relative(game, path)}\0${hashOf(readFileSync(path))}\n`);
  return whole.digest('hex');
}

/** What the report lacks of what shots.json expects; `progressAtLeast: 3` asks for progress of 3 or more. */
export function unmet(expect, report) {
  return Object.entries(expect).filter(([key, wanted]) => {
    const least = key.endsWith('AtLeast') && key.slice(0, -7);
    return least ? !(report[least] >= wanted) : report[key] !== wanted;
  }).map(([key, wanted]) => `${key} should be ${wanted}, is ${report[key.replace(/AtLeast$/, '')]}`);
}
