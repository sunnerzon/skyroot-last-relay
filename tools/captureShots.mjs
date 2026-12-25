// Renders the scenes in shots.json to screenshots/, unedited.
//   node tools/captureShots.mjs [folder] [scene names...]
import { mkdirSync, readFileSync, statSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { openGameBrowser } from './gameBrowser.mjs';

const MOST_BYTES = 256 * 1024;
const root = fileURLToPath(new URL('..', import.meta.url));
const [folder = 'screenshots', ...wanted] = process.argv.slice(2), target = resolve(root, folder);
const listed = JSON.parse(readFileSync(join(root, 'shots.json'), 'utf8'));
const shots = wanted.length ? wanted.map((name) => ({ name: `${name}.jpg`, query: `?shot=${name}&seed=1` })) : listed;

mkdirSync(target, { recursive: true });
const game = await openGameBrowser();
try {
  for (const { name, query } of shots) {
    const path = join(target, name), page = await game.openPage(query);
    await game.waitUntil(page, () => window.__shotReady === true);
    for (let quality = 88; ; quality -= 8) {
      await page.screenshot({ path, type: 'jpeg', quality });
      if (statSync(path).size <= MOST_BYTES || quality < 40) break;
    }
    console.log(`${path} ${Math.round(statSync(path).size / 1024)} KiB`);
    await page.close();
  }
} catch (error) {
  console.error(String(error).split('\n')[0]);
  process.exitCode = 1;
} finally {
  await game.close();
}
if (game.problems.length || game.strangers.length) {
  console.error([...new Set(game.problems), ...game.strangers].join('\n').slice(0, 3500));
  process.exitCode = 1;
}
