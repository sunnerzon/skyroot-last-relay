// The saved journey: it comes back, survives damage and is only erased on purpose.
import { SAVE_KEY, openTest, showTitle } from './testPage.mjs';

export async function save({ openGame, check, expect, metres }) {
  let game = await openGame({ width: 640, height: 360 });
  let page = await openTest(game);

  await check('a saved journey comes back', async () => {
    const before = await page.evaluate(() => {
      const { session, play, loop, world, theme } = window.__game;
      session.begin();
      loop.play();
      session.traveller.placeAt(theme.landmarks[0].x + 30, theme.landmarks[0].z, 0.7);
      session.journey.waypoint = { x: 321, z: -123 };
      play(1);
      world.dayCycle.hour = 15.5;
      loop.save();
      return session.snapshot();
    });
    await page.close();
    page = await openTest(game);
    const after = await page.evaluate(() => window.__game.session.snapshot());
    const moved = Math.hypot(after.player.x - before.player.x, after.player.z - before.player.z);
    expect(moved < 0.5, `came back ${metres(moved)} away`);
    expect(after.discovered.join() === before.discovered.join() && before.discovered.length === 1, 'discoveries were lost');
    expect(after.waypoint?.x === 321 && Math.abs(after.hour - before.hour) < 0.05, 'marker or hour was lost');
    expect(after.explored === before.explored, 'the explored map was lost');
  });

  await check('every wonder can be walked up to, woken with E, and stays awake', async () => {
    const woken = await page.evaluate(() => {
      const { session, view, play, loop, theme } = window.__game, { waysides } = session.quest.state;
      const failed = [], steps = 12 / 0.25;
      loop.play();
      for (const { id, x, z, pad = 0 } of theme.wonders) {
        const from = pad + 12;
        session.traveller.placeAt(x, z + from, 0);
        view.camera.yaw = 0; // north, straight at it
        for (let i = 0; i < steps && session.quest.offer(session.actor())?.id !== id; i++) play(0.25, { moveY: 1 });
        play(0.1, {}, { ridePressed: true });
        if (!waysides.found.has(id)) failed.push(id);
      }
      loop.save();
      return { failed, count: waysides.count, total: waysides.total };
    });
    expect(woken.failed.length === 0, `could not wake ${woken.failed.join(', ')}`);
    await page.close();
    page = await openTest(game);
    const kept = await page.evaluate(() => window.__game.session.quest.state.waysides.count);
    expect(kept === woken.total, `${kept} of ${woken.total} came back`);
    return `${kept} of ${woken.total}`;
  });

  await check('a damaged save starts a fresh journey', async () => {
    await page.evaluate((key) => localStorage.setItem(key, '{"version":1,"player":{"x":"no"'), SAVE_KEY);
    await page.close();
    page = await openTest(game);
    const off = await page.evaluate(() => {
      const { session, theme } = window.__game, { spawn } = theme.worldShape;
      return Math.hypot(session.traveller.position.x - spawn.x, session.traveller.position.z - spawn.z);
    });
    expect(off < 1, `started ${metres(off)} from the start`);
    await page.evaluate((key) => localStorage.removeItem(key), SAVE_KEY);
    await page.close();
  });

  await check('a journey is only erased after a second yes', async () => {
    page = await openTest(game);
    await page.evaluate(() => {
      const { session, loop } = window.__game;
      session.begin();
      loop.play();
      session.quest.state.relays.add('relayWest');
      loop.save();
    });
    await page.close();
    page = await openTest(game);
    await showTitle(game, page, true);
    const saved = () => page.evaluate((key) => JSON.parse(localStorage.getItem(key))?.quest.relays.length ?? 0, SAVE_KEY);
    await page.locator('.restart').click();
    expect(await page.locator('.confirm').isVisible(), 'erased without asking');
    await page.locator('.confirm-no').click();
    expect(!await page.locator('.confirm').isVisible() && await saved() === 1, 'saying no lost the journey');
    await page.locator('.restart').click();
    await page.locator('.confirm-yes').click();
    await game.waitUntil(page, () => document.body.dataset.state === 'playing');
    await page.evaluate(() => window.__game.loop.save());
    const lit = await page.evaluate(() => window.__game.session.quest.state.relays.size);
    expect(lit === 0 && await saved() === 0, 'the old journey is still there');
    await page.evaluate((key) => localStorage.removeItem(key), SAVE_KEY);
    await page.close();
  });

  await game.close();
}
