// Real keys and real touches: the page as players get it, and a phone's stick and buttons.
import { openTest, showTitle } from './testPage.mjs';

export async function input({ openGame, check, expect, metres }) {
  let game = await openGame({ width: 640, height: 360 }), page;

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
    page = await openTest(game);
    await showTitle(game, page);
    await page.locator('.start').tap();
    await game.waitUntil(page, () => document.body.dataset.state === 'playing');
    const fingers = await game.context.newCDPSession(page);
    const touch = (type, ...touchPoints) => fingers.send('Input.dispatchTouchEvent', { type, touchPoints });
    const walk = () => page.evaluate(() => { // two seconds of play, and how far they led
      const { loop, session } = window.__game, { x, z } = session.actor().position;
      for (let i = 0; i < 60; i++) loop.frame(1 / 30);
      return Math.hypot(session.actor().position.x - x, session.actor().position.z - z);
    });
    await touch('touchStart', { x: 150, y: 260, id: 1 });
    await touch('touchMove', { x: 150, y: 200, id: 1 });
    const moved = await walk();
    await touch('touchEnd');
    await walk(); // slows to a stand
    const after = await walk();
    expect(moved > 3 && after < 0.1, `the stick moved the traveller ${metres(moved)}, letting go ${metres(after)}`);
    await page.locator('.touch-map').tap();
    await page.evaluate(() => window.__game.loop.frame(1 / 30)); // buttons are read once a frame
    await game.waitUntil(page, () => document.body.dataset.state === 'map');
    await page.locator('.map-close').tap();
    await game.waitUntil(page, () => document.body.dataset.state === 'playing');
    return `${metres(moved)} with the stick`;
  });
  await game.close();
}
