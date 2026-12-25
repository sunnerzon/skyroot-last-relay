// Sound: silent until the first key, then really audible; mute and volume
// hold, and outlast a reload. A meter listens just before the speakers.
import { openTest, showTitle } from './testPage.mjs';

/** Runs in the page before the game: a meter on whatever reaches the speakers. */
function fitMeter() {
  const { connect } = AudioNode.prototype;
  window.__loudest = async (ms) => {
    if (!window.__meter) return null;
    const samples = new Float32Array(window.__meter.fftSize);
    let loudest = 0;
    for (const end = performance.now() + ms; performance.now() < end;) {
      await new Promise((done) => setTimeout(done, 20));
      window.__meter.getFloatTimeDomainData(samples);
      loudest = Math.max(loudest, Math.hypot(...samples) / Math.sqrt(samples.length));
    }
    return loudest;
  };
  AudioNode.prototype.connect = function (target, ...rest) {
    if (target instanceof AudioDestinationNode) connect.call(this, window.__meter = new AnalyserNode(this.context, { fftSize: 2048 }));
    return connect.call(this, target, ...rest);
  };
}

export async function sound({ openGame, check, expect }) {
  const game = await openGame({ width: 844, height: 390 });
  await game.context.addInitScript(fitMeter);
  let page = await openTest(game);
  const loudest = (ms) => page.evaluate((time) => window.__loudest(time), ms);

  await check('sound starts with the first key and can be heard', async () => {
    await showTitle(game, page);
    expect(await loudest(100) === null, 'sound was set up before the first key');
    await page.keyboard.press('Enter');
    await game.waitUntil(page, () => document.body.dataset.state === 'playing');
    const step = (event) => page.evaluate((type) => {
      const { session, loop } = window.__game;
      if (type === 'shard') session.traveller.position.copy(session.quest.sites.shards[0]);
      for (let i = 0; i < 15; i++) loop.frame(1 / 30);
    }, event);
    await step();
    const calm = await loudest(1500);
    await step('shard');
    const chime = await loudest(1000);
    expect(calm > 0.0005 && calm < 0.5, `the open land measures ${calm}`);
    expect(chime > calm * 1.3 && chime < 0.9, `a shard measures ${chime} over ${calm}`);
    return `wind and music ${calm.toFixed(3)}, a shard ${chime.toFixed(3)}`;
  });

  await check('mute and volume hold after a reload', async () => {
    await page.keyboard.press('Escape');
    await page.evaluate(() => window.__game.loop.frame(1 / 30));
    await game.waitUntil(page, () => document.body.dataset.state === 'paused');
    await page.locator('.sound-volume').fill('35');
    await page.locator('.sound-mute').click();
    await page.waitForTimeout(700);
    const muted = await loudest(300);
    expect(muted < 0.0005, `still measures ${muted} when muted`);
    await page.close();
    page = await openTest(game);
    await showTitle(game, page);
    const kept = await page.evaluate(() => [document.querySelector('.sound-volume').value, document.querySelector('.sound-mute').textContent, window.__game.theme.text.unmute]);
    expect(kept[0] === '35' && kept[1] === kept[2], `came back as ${kept.join(', ')}`);
  });
  await game.close();
}
