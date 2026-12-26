// Takes the contest screenshots from the running game, unedited.
//   node tools/captureShots.mjs                    all of shots.json, to screenshots/
//   node tools/captureShots.mjs <folder> <scene>…  drafts of single scenes
// The game is first played for real (tools/playJourney.mjs) and every scene opens on that journey.
// The full run empties screenshots/ first and writes nothing back unless every
// scene loaded, was in the state shots.json expects and fits the size limit.
import { mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { openGameBrowser } from './gameBrowser.mjs';
import { playJourney } from './playJourney.mjs';
import { SAVE_KEY } from './tests/testPage.mjs';
import { MOST_BYTES, SHOT_SIZE, hashGame, hashOf, listedShots, recordPath, root, unmet } from './shotRecord.mjs';

const [folder, ...drafts] = process.argv.slice(2), full = !folder, official = join(root, 'screenshots');
const target = full ? official : resolve(root, folder);
if (!full && (target === official || !drafts.length)) throw new Error('Drafts need a folder other than screenshots/ and the names of scenes');
const shots = full ? listedShots() : drafts.map((name) => ({ name: `${name}.jpg`, query: `?shot=${name}&seed=1`, journey: ['map', 'roads'].includes(name) ? 'late' : 'early', expect: {} }));

mkdirSync(target, { recursive: true });
if (full) {
  for (const name of readdirSync(target)) rmSync(join(target, name));
  rmSync(recordPath, { force: true });
}

const sourceHash = hashGame(), taken = [];
const [width, height] = SHOT_SIZE.split('x').map(Number), game = await openGameBrowser({ width, height });

/** The best JPEG of the page that fits the limit. */
async function photograph(page, name) {
  for (let quality = 88; quality >= 40; quality -= 8) {
    const bytes = await page.screenshot({ type: 'jpeg', quality });
    if (bytes.length <= MOST_BYTES) return bytes;
  }
  throw new Error(`${name} does not fit ${MOST_BYTES} bytes`);
}

/** Opens the game with a journey already in the browser's storage. */
async function openWith(journey, query) {
  const page = await game.openPage('icon.svg');
  await page.evaluate(([key, saved]) => localStorage.setItem(key, saved), [SAVE_KEY, journey]);
  await page.close();
  return game.openPage(query);
}

try {
  const played = await playJourney(game);
  for (const { name, query, journey, expect } of shots) {
    const page = await openWith(played[journey], query);
    await game.waitUntil(page, () => window.__shotReady === true);
    const bytes = await photograph(page, name);
    const report = await page.evaluate(() => window.__sceneReport());
    const onScreen = await page.evaluate(() => document.body.innerText.split('\n').map((line) => line.trim()).filter(Boolean));
    const wrong = unmet({ scene: new URLSearchParams(query).get('shot'), settled: true, ...expect }, report);
    if (wrong.length) throw new Error(`${name}: ${wrong.join('; ')}`);
    taken.push({ name, bytes, report, onScreen });
    await page.close();
  }
  const troubles = [...new Set(game.problems), ...game.strangers];
  if (troubles.length) throw new Error(troubles.join('\n').slice(0, 3500));
  if (hashGame() !== sourceHash) throw new Error('game/ changed while the pictures were taken');
  if (new Set(taken.map(({ bytes }) => hashOf(bytes))).size !== taken.length) throw new Error('Two pictures are the same');

  for (const { name, bytes } of taken) {
    writeFileSync(join(target, name), bytes);
    console.log(`${name} ${bytes.length} bytes`);
  }
  if (full) {
    const pictures = taken.map(({ name, bytes, report, onScreen }) => ({ name, bytes: bytes.length, sha256: hashOf(bytes), report, onScreen }));
    writeFileSync(recordPath, `${JSON.stringify({ takenAt: new Date().toISOString(), game: sourceHash, pictures }, null, 2)}\n`);
  }
} catch (error) {
  console.error(`No pictures written. ${error.message}`);
  process.exitCode = 1;
} finally {
  await game.close();
}
