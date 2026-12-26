// Plays the real game from its first second with simulated keys and keeps the
// journey at two moments, so the pictures show progress that was really made.
import { installFlyer } from './tests/flyer.mjs';
import { installPilot } from './tests/pilot.mjs';
import { SAVE_KEY, openTest } from './tests/testPage.mjs';

/** Returns { early, late } as saved journeys: after the first relay, and after two with some sights on the way. */
export async function playJourney(game) {
  const page = await openTest(game);
  await page.evaluate((key) => localStorage.removeItem(key), SAVE_KEY);
  await page.evaluate(installPilot);
  await page.evaluate(installFlyer);
  const kept = await page.evaluate((key) => {
    const { session, loop, theme } = window.__game, { quest } = session, { playUntil, visit, press } = window.__pilot, { fly } = window.__flyer;
    const wonder = (id) => theme.wonders.find((one) => one.id === id), must = (done, what) => { if (!done) throw new Error(`The journey stopped: ${what} ${JSON.stringify([session.riding, session.traveller.mode, session.traveller.position, session.skiff.position])}`); };
    const keep = () => { loop.save(); return localStorage.getItem(key); };
    const wake = (id) => {
      const { x, z, pad } = wonder(id);
      visit({ x, z }, pad / 2 + 4);
      press();
      must(quest.state.waysides.found.has(id), id);
    };
    const village = (kind) => {
      must(visit(quest.sites.village.find((spot) => spot.kind === kind), 1.6), `Kitewick's ${kind}`);
      press();
    };
    session.begin();
    loop.play();
    playUntil(() => quest.state.lesson >= 3, 60);
    wake('ridge-chimes');
    visit({ x: 46, z: 500 }, 8);
    visit({ x: 40, z: 397 }, 6);
    village('chart');
    playUntil(() => quest.isLit('relayWest'), 240, 'relayWest');
    must(quest.isLit('relayWest'), 'Glasswater Relay');
    const early = keep();

    must(visit(quest.sites.updrafts.find(({ id }) => id === 'west'), 3), 'the updraft by Glasswater Relay');
    const flight = fly('pineCut', { climb: true });
    must(flight.reached, `the Pine Cut ${JSON.stringify(flight)}`);
    playUntil(() => quest.isLit('relayNorth'), 300, 'relayNorth');
    must(quest.isLit('relayNorth'), 'Whisperwood Relay');
    wake('hollow-chimes');
    visit({ x: 30, z: -430 });
    wake('quiet-organ');
    visit({ x: 48, z: 112 });
    return { early, late: keep() };
  }, SAVE_KEY);
  await page.close();
  return kept;
}
