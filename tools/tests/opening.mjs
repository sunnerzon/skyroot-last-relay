// The first minute as a new player has it: real keys and mouse, doing only
// what the card in the corner says, through every step up to the first goal.
import { openTest, showTitle } from './testPage.mjs';

const TURN = 0.0023; // radians for one pixel of mouse movement

/** Plays by the card alone: walks and looks at the diamond, holds the key it names, then picks a Relay. */
export async function playOpening(page, { pick = 2, limit = 90, each } = {}) {
  const steps = [], down = new Set();
  let mouse = 300, seconds = 0;
  const hold = async (key, wanted) => {
    if (wanted === down.has(key)) return;
    await page.keyboard[wanted ? 'down' : 'up'](key);
    down[wanted ? 'add' : 'delete'](key);
  };
  const look = () => page.evaluate(() => {
    const { loop, session, view } = window.__game, { traveller, quest, energy } = session;
    for (let i = 0; i < 3; i++) loop.frame(1 / 30);
    const { key, target } = quest.heading(session.actor()), { x, y, z } = traveller.position, shown = (name) => { const node = document.querySelector(name); return node?.checkVisibility() ? node.textContent : ''; };
    return {
      key, mode: traveller.mode, y, away: target ? Math.hypot(target.x - x, target.z - z) : 0, off: target ? Math.atan2(-(target.x - x), -(target.z - z)) - view.camera.yaw : 0,
      line: shown('.quest-line'), hints: shown('.hints'), large: document.querySelector('.place').classList.contains('shown') ? shown('.place-name') : '', card: shown('.choice'), wind: Math.round(energy.level), taught: document.querySelector('.gauge').classList.contains('taught'),
    };
  });
  let now = await look();
  while (seconds < limit) {
    if (steps.at(-1)?.key !== now.key) steps.push({ at: Number(seconds.toFixed(1)), ...now });
    await each?.(now, seconds);
    if (!now.key.startsWith('lesson')) break;
    const turn = Math.round(Math.atan2(Math.sin(-now.off), Math.cos(-now.off)) / TURN);
    if (now.away && now.key !== 'lessonRide' && Math.abs(turn) > 8) await page.mouse.move(mouse += turn, 200);
    await hold('KeyW', now.key === 'lessonShard' || now.key === 'lessonSurge' || (now.key === 'lessonLift' || now.key === 'lessonGlide') && now.mode === 'ground' && now.away > 2);
    await hold('Space', now.key === 'lessonGlide' && now.away <= 3);
    await hold('ShiftLeft', now.key === 'lessonSurge');
    if (now.key === 'lessonChoose') await page.keyboard.press(`Digit${pick}`);
    now = await look();
    seconds += 0.1;
  }
  for (const key of [...down]) await hold(key, false);
  return { steps, seconds };
}

export async function opening({ openGame, check, expect }) {
  const game = await openGame({ width: 800, height: 500 });
  await check('the first minute teaches walking, gliding, spending wind and choosing a goal, by doing', async () => {
    const page = await openTest(game);
    await showTitle(game, page);
    await page.keyboard.press('Enter');
    await game.waitUntil(page, () => document.body.dataset.state === 'playing');
    const { steps, seconds } = await playOpening(page), order = steps.map(({ key }) => key);
    const story = steps.map(({ at, line }) => `${at} s ${line}`).join('; ');
    for (const key of ['lessonShard', 'lessonLift', 'lessonGlide', 'lessonRide', 'lessonSurge', 'lessonChoose']) expect(order.includes(key), `${key} never came: ${story}`);
    expect(seconds < 60, `it took ${seconds.toFixed(0)} s: ${story}`);
    const step = (key) => steps.find((one) => one.key === key);
    expect(step('lessonSurge').taught, 'the wind bar is not pointed out');
    expect(['Glasswater', 'Whisperwood', 'Copperwind'].every((name) => step('lessonChoose').card.includes(name)), step('lessonChoose').card);
    expect(steps.every(({ key, large }) => key !== 'lessonLift' && key !== 'lessonGlide' || !large.includes('Relay')), 'large words about Relays came in between');
    const chosen = await page.evaluate(() => {
      const { session, loop } = window.__game, { objective, state } = session.quest, first = objective(session.actor());
      loop.frame(1 / 30);
      loop.save();
      return { id: first.id, lesson: state.lesson, marker: Boolean(session.journey.waypoint), card: document.querySelector('.choice').checkVisibility() };
    });
    expect(chosen.id === 'relayNorth' && chosen.lesson === 3 && chosen.marker && !chosen.card, JSON.stringify(chosen));
    await page.close();
    const again = await openTest(game), kept = await again.evaluate(() => window.__game.session.quest.objective(window.__game.session.actor()).id);
    expect(kept === 'relayNorth', `after a reload the goal is ${kept}`);
    await again.close();
    return story;
  });

  await check('a click on another Relay on the map changes the goal', async () => {
    const page = await openTest(game);
    await showTitle(game, page, true);
    await page.keyboard.press('Enter');
    await game.waitUntil(page, () => document.body.dataset.state === 'playing');
    await page.keyboard.press('KeyM');
    await page.evaluate(() => window.__game.loop.frame(1 / 30));
    const at = await page.evaluate(() => { const { x, z } = window.__game.theme.landmarks.find(({ id }) => id === 'relayEast'), { u, v } = window.__game.screen.worldMap.toScreen(x, z), box = document.querySelector('.map-canvas').getBoundingClientRect(); return { x: box.x + u, y: box.y + v }; });
    await page.mouse.click(at.x, at.y);
    await page.keyboard.press('KeyM');
    const goal = await page.evaluate(() => { const { loop, session } = window.__game; loop.frame(1 / 30); loop.frame(1 / 30); return { id: session.quest.objective(session.actor()).id, line: document.querySelector('.quest-line').textContent }; });
    expect(goal.id === 'relayEast', JSON.stringify(goal));
    return goal.line;
  });
  await game.close();

  const phone = await openGame({ width: 844, height: 390, hasTouch: true, isMobile: true });
  await check('on a phone, Jump held opens the wing and a tap picks the Relay', async () => {
    const page = await openTest(phone);
    await showTitle(phone, page);
    await page.locator('.start').tap();
    await phone.waitUntil(page, () => document.body.dataset.state === 'playing');
    const fingers = await phone.context.newCDPSession(page), at = await page.locator('.touch-jump').boundingBox();
    await page.evaluate(() => {
      const { session, loop } = window.__game, [draft] = session.quest.sites.updrafts;
      session.traveller.placeAt(draft.x, draft.z, 0);
      loop.frame(1 / 30);
    });
    await fingers.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: at.x + 40, y: at.y + 20, id: 1 }] });
    const mode = await page.evaluate(() => { for (let i = 0; i < 40; i++) window.__game.loop.frame(1 / 30); return window.__game.session.traveller.mode; });
    await fingers.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await page.evaluate(() => { const { session, loop } = window.__game; session.quest.state.learn(2.7); loop.frame(1 / 30); });
    await page.locator('.choice-row').nth(2).tap();
    const line = await page.evaluate(() => { for (let i = 0; i < 2; i++) window.__game.loop.frame(1 / 30); return document.querySelector('.quest-line').textContent; });
    expect(mode === 'glide' && line === 'Find the Copper Core', JSON.stringify({ mode, line }));
    return line;
  });
  await phone.close();
}
