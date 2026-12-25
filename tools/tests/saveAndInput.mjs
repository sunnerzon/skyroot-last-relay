// Saves and input: the journey survives a reload, bad data does not hurt, and
// real keys, clicks and fingers play the game.
import { SAVE_KEY, openTest, showTitle } from './testPage.mjs';

export async function saveAndInput({ openGame, check, expect, metres }) {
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

  await check('plays with real keys, and without storage', async () => {
    await game.context.addInitScript(() => {
      Object.defineProperty(window, 'localStorage', { get() { throw new DOMException('blocked', 'SecurityError'); } });
    });
    page = await game.openPage('');
    const state = (name) => `document.body.dataset.state === '${name}'`;
    await game.waitUntil(page, state('title'));
    await page.keyboard.press('Enter');
    await game.waitUntil(page, state('playing'));
    const look = () => page.locator('.world').screenshot();
    const before = await look();
    await page.keyboard.down('KeyW');
    await page.waitForTimeout(4000);
    await page.keyboard.up('KeyW');
    expect(!before.equals(await look()), 'nothing moved on screen');
    await page.keyboard.press('KeyM');
    await game.waitUntil(page, state('map'));
    await page.keyboard.press('KeyM');
    await game.waitUntil(page, state('playing'));
  });

  await game.close();

  game = await openGame({ width: 844, height: 390, hasTouch: true, isMobile: true });
  await check('plays by touch on a phone-sized screen', async () => {
    page = await game.openPage('');
    await game.waitUntil(page, () => document.body.dataset.state === 'title');
    await page.locator('.start').tap();
    await game.waitUntil(page, () => document.body.dataset.state === 'playing');
    const place = () => page.evaluate((key) => {
      dispatchEvent(new Event('pagehide')); // leaving the page saves
      return JSON.parse(localStorage.getItem(key)).player;
    }, SAVE_KEY);
    const fingers = await game.context.newCDPSession(page), from = await place();
    const touch = (type, ...touchPoints) => fingers.send('Input.dispatchTouchEvent', { type, touchPoints });
    await touch('touchStart', { x: 150, y: 260, id: 1 });
    await touch('touchMove', { x: 150, y: 200, id: 1 });
    await page.waitForTimeout(5000);
    await touch('touchEnd');
    const to = await place(), moved = Math.hypot(to.x - from.x, to.z - from.z);
    expect(moved > 1, `the stick moved the traveller ${metres(moved)}`);
    await page.locator('.touch-map').tap();
    await game.waitUntil(page, () => document.body.dataset.state === 'map');
    await page.locator('.map-close').tap();
    await game.waitUntil(page, () => document.body.dataset.state === 'playing');
    return `${metres(moved)} with the stick`;
  });
  await game.close();
}
