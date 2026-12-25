// Pages the test groups share: the game with its clock in the test's hands.
export const SAVE_KEY = 'skyroot.journey.v1';

/** Opens the game with `?test=1`; time then moves only when a test says so. */
export async function openTest(game) {
  const page = await game.openPage('?test=1');
  await game.waitUntil(page, () => Boolean(window.__game));
  return page;
}

/** Brings up the title page without drawing the world, so clicks answer at once. */
export async function showTitle(game, page, hasJourney = false) {
  await page.evaluate((saved) => {
    window.requestAnimationFrame = () => 0; // the test pumps the frames
    window.__game.stage.render = () => {};
    window.__game.loop.run(saved);
  }, hasJourney);
  await game.waitUntil(page, () => document.body.dataset.state === 'title');
}
