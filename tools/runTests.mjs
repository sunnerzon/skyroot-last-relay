// Plays the game in a headless browser and checks it, one group at a time.
//   node tools/runTests.mjs                  every group
//   node tools/runTests.mjs movement quest   only these; two halves may run side by side
import { openGameBrowser } from './gameBrowser.mjs';
import { createCheckList } from './tests/checkList.mjs';
import { movement } from './tests/movement.mjs';
import { world } from './tests/world.mjs';
import { wind } from './tests/wind.mjs';
import { roads } from './tests/roads.mjs';
import { village } from './tests/village.mjs';
import { quest } from './tests/quest.mjs';
import { save } from './tests/save.mjs';
import { opening } from './tests/opening.mjs';
import { display } from './tests/display.mjs';
import { input } from './tests/input.mjs';
import { sound } from './tests/sound.mjs';
import { playthrough } from './tests/playthrough.mjs';

const groups = { opening, movement, world, wind, roads, village, quest, save, input, display, sound, playthrough };
const wanted = process.argv.slice(2);
const unknown = wanted.filter((name) => !groups[name]);
if (unknown.length) throw new Error(`No group called ${unknown.join(', ')}; there are ${Object.keys(groups).join(', ')}`);

const list = createCheckList(openGameBrowser);
for (const name of wanted.length ? wanted : Object.keys(groups)) {
  const start = Date.now();
  console.log(`\n${name}`);
  await groups[name](list);
  console.log(`${name} took ${Math.round((Date.now() - start) / 1000)} s`);
}
const { strangers } = list;
console.log(strangers.length ? `\nFAIL  asked for the outside network: ${strangers.slice(0, 3).join(' ')}` : '\nPASS  nothing asked for the outside network');
const failed = list.failed();
console.log(failed ? `${failed} of ${list.count()} checks failed` : `All ${list.count()} checks passed`);
process.exitCode = failed || strangers.length ? 1 : 0;
