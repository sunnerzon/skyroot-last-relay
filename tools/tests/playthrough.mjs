// The whole main quest from the title page to free roam, with nothing but
// real key presses and mouse movement: no teleports, no shortcuts. Only the
// drawing is left out, so five minutes of play take about one.
import { installPilot } from './pilot.mjs';
import { openTest, showTitle } from './testPage.mjs';

const TURN = 0.0023; // radians for one pixel of mouse movement
const FRAMES = 5, LIMIT = 420; // frames for each decision, seconds of play

export async function playthrough({ openGame, check, expect }) {
  const game = await openGame({ width: 844, height: 390 });
  const page = await openTest(game);
  const down = new Set();
  let mouse = 400;

  /** Holds or lets go of a key, only when that changes something. */
  const hold = async (key, wanted) => {
    if (wanted === down.has(key)) return;
    await page.keyboard[wanted ? 'down' : 'up'](key);
    down[wanted ? 'add' : 'delete'](key);
  };

  /** Turns what the pilot wants into fingers on the keyboard and mouse. */
  async function press(wish, beat) {
    const turn = wish.yaw === undefined ? 0 : Math.round(Math.atan2(Math.sin(wish.look - wish.yaw), Math.cos(wish.look - wish.yaw)) / TURN);
    if (turn) await page.mouse.move(mouse += turn, 200);
    await hold('KeyW', wish.forward > 0.9 || (wish.forward > 0 && beat % 2 === 0));
    await hold('KeyA', wish.steer < -0.25);
    await hold('KeyD', wish.steer > 0.25);
    await hold('ShiftLeft', Boolean(wish.run));
    if (wish.jump) await hold('Space', false);
    await hold('Space', Boolean(wish.jump || wish.jumpHeld));
    if (wish.use) await page.keyboard.press('KeyE');
    if (wish.call) await page.keyboard.press('KeyR');
    if (wish.choice) await page.keyboard.press(`Digit${wish.choice}`);
  }

  /** Lets a few frames pass, then asks the pilot what to do next. */
  const nextBeat = () => page.evaluate((frames) => {
    const { loop, session, view } = window.__game, { quest, finale } = session;
    for (let i = 0; i < frames; i++) loop.frame(1 / 30);
    return { ...window.__pilot.decide(undefined, frames / 30), look: view.camera.yaw, relays: quest.state.relays.size, lit: quest.state.seedLit, ending: finale.playing, state: document.body.dataset.state };
  }, FRAMES);

  await check('the main quest can be finished with keyboard and mouse alone', async () => {
    await showTitle(game, page);
    await page.evaluate(installPilot);
    await page.keyboard.press('Enter');
    await game.waitUntil(page, () => document.body.dataset.state === 'playing');

    const marks = [];
    let wish = await nextBeat(), beat = 0;
    while (!wish.lit && beat * FRAMES / 30 < LIMIT) {
      await press(wish, beat++);
      wish = await nextBeat();
      if (wish.relays > marks.length) marks.push(Math.round(beat * FRAMES / 30));
    }
    for (const key of [...down]) await hold(key, false);
    expect(wish.lit, `stopped at ${await page.evaluate(() => { const { quest, traveller, actor } = window.__game.session; return JSON.stringify([quest.objective(actor()).key, [...quest.state.relays], traveller.position]); })}`);
    expect(wish.ending, 'the ending did not play');

    for (let i = 0; i < 200 && wish.state !== 'results'; i++) wish = await nextBeat();
    expect(wish.state === 'results', `the results never came: ${wish.state}`);
    await page.locator('.explore').click();
    await game.waitUntil(page, () => document.body.dataset.state === 'playing');
    const walk = () => page.evaluate(() => {
      const { loop, session: { traveller: { position } } } = window.__game;
      for (let i = 0; i < 60; i++) loop.frame(1 / 30);
      return [position.x, position.z];
    });
    const from = await walk();
    await hold('KeyS', true);
    const to = await walk();
    await hold('KeyS', false);
    expect(Math.hypot(to[0] - from[0], to[1] - from[1]) > 3, 'could not walk on after the ending');
    const { elapsed, falls } = await page.evaluate(() => window.__game.session.quest.state);
    return `${Math.round(elapsed)} s of play, relays at ${marks.join(', ')} s, ${falls} falls`;
  });
  await game.close();
}
