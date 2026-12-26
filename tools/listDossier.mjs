// Lists which source files the packed dossier shows, and fails when the heart
// of the game is not among them.
//   node tools/listDossier.mjs [--all]
import { spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { isSourcePath, readGameTree } from '../vendor/makefun-game.ts';

const root = resolve(import.meta.dirname, '..');
const CORE = [
  'quest/questDirector', 'quest/trials/glideCatch', 'quest/trials/gateRun', 'quest/trials/wispChase', 'quest/waysides',
  'quest/village', 'quest/trials/windFlight', 'wind/windRoads', 'wind/windField',
  'player/travellerMotion', 'vehicle/skiffMotion', 'play/playSession', 'play/gameLoop',
  'map/worldMap', 'map/questLayer', 'ui/questTracker',
].map((name) => `src/${name}.js`).filter((path) => !path.endsWith('waysides.js') || existsSync(join(root, 'game', path)));

/** The dossier's text, packed by the entry itself. */
function packedText() {
  const output = mkdtempSync(join(tmpdir(), 'skyroot-dossier-'));
  try {
    const { status, stderr } = spawnSync(process.execPath, ['main.ts'], { cwd: root, encoding: 'utf8', env: { ...process.env, MAKEFUN_OUTPUT_DIR: output } });
    if (status !== 0) throw new Error(`main.ts ended with ${status}: ${stderr.trim()}`);
    return JSON.parse(readFileSync(join(output, 'dossier.json'), 'utf8')).text;
  } finally {
    rmSync(output, { recursive: true });
  }
}

const text = packedText();
const files = readGameTree(join(root, 'game'), {}).files.filter(({ path }) => isSourcePath(path)).map(({ path }) => {
  const source = readFileSync(join(root, 'game', path), 'utf8');
  const heading = text.indexOf(`\n### game/${path} (`);
  return { path, bytes: Buffer.byteLength(source), heading, whole: heading >= 0 && text.startsWith(source, text.indexOf('\n', text.indexOf('```', heading)) + 1) };
});
const shown = files.filter(({ whole }) => whole).sort((a, b) => a.heading - b.heading);
const cut = files.filter(({ whole }) => !whole).sort((a, b) => b.bytes - a.bytes);
const missing = CORE.filter((path) => !shown.some((file) => file.path === path));
const total = (list) => list.reduce((sum, { bytes }) => sum + bytes, 0);
const print = (list) => list.forEach(({ path, bytes, heading, whole }) => console.log(`${String(bytes).padStart(8)}  ${path}${!whole && heading >= 0 ? '  (partly shown)' : ''}`));

console.log(`Shown whole: ${shown.length} of ${files.length} files, ${total(shown)} bytes`);
print(shown);
const listed = process.argv.includes('--all') ? cut : cut.slice(0, 20);
console.log(`\nCut off: ${cut.length} files, ${total(cut)} bytes${listed.length < cut.length ? '; the largest' : ''}`);
print(listed);
console.log(missing.length ? `\nCore files missing: ${missing.join(', ')}` : '\nEvery core file is shown whole');
process.exitCode = missing.length ? 1 : 0;
