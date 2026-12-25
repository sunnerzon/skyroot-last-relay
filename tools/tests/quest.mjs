// The quest: every order of relays leads to the ending, each lit relay
// survives a reload, and mishaps cost no progress. The pilot walks, glides
// and rides with the game's own controls; it is only set down near each task.
import { installPilot } from './pilot.mjs';
import { openTest } from './testPage.mjs';

export async function quest({ openGame, check, expect }) {
  const game = await openGame({ width: 844, height: 390 });
  let page = await openTest(game);

  /** Wins one relay's core and lights it, starting a short walk from the task. */
  const lightRelay = (relay) => page.evaluate((id) => {
    const { session, play } = window.__game, { quest, traveller, skiff } = session;
    const trial = quest.trials.find((one) => one.core.relay === id), start = trial.core.ledge ?? trial.target(session.actor());
    const camp = quest.sites.camps.get(id), away = Math.hypot(camp.x - start.x, camp.z - start.z), near = Math.min(1, 45 / away);
    if (session.riding) session.setRiding(false);
    traveller.placeAt(start.x + (camp.x - start.x) * near, start.z + (camp.z - start.z) * near, camp.yaw);
    skiff.placeAt(traveller.position.x + 6, traveller.position.z, camp.yaw);
    play(0.5);
    const early = quest.isLit(id);
    const seconds = window.__pilot.playUntil(() => quest.isLit(id), 200, id);
    play(4);
    window.__game.loop.save();
    return { early, lit: quest.isLit(id), relays: [...quest.state.relays], cores: quest.state.cores.size, seconds: Math.round(seconds) };
  }, relay);

  for (const order of [['relayWest', 'relayNorth', 'relayEast'], ['relayEast', 'relayWest', 'relayNorth']]) {
    await check(`${order.join(', ').replaceAll('relay', '')}: every relay lights and stays lit after a reload`, async () => {
      await page.evaluate(() => window.__game.loop.startOver());
      const times = [];
      for (const [index, relay] of order.entries()) {
        await page.close();
        page = await openTest(game);
        await page.evaluate(installPilot);
        const kept = await page.evaluate(() => {
          const { session } = window.__game;
          window.__game.loop.play();
          return [...session.quest.state.relays].sort();
        });
        expect(kept.join() === order.slice(0, index).sort().join(), `after the reload only ${kept.join() || 'nothing'} was lit`);
        const run = await lightRelay(relay);
        expect(!run.early && run.lit && run.cores === index + 1, `${relay}: ${JSON.stringify(run)}`);
        times.push(run.seconds);
      }
      return `${times.join(', ')} s of play`;
    });

    await check('the Seed wakes, the ending plays and the world stays open', async () => {
      const end = await page.evaluate(() => {
        const { session, play, view } = window.__game, { quest, traveller, finale } = session;
        const before = quest.objective(session.actor()).key;
        traveller.placeAt(20, 75, 0);
        window.__pilot.playUntil(() => quest.state.seedLit, 90);
        const played = finale.playing;
        play(16);
        const { elapsed } = quest.state, from = traveller.position.clone();
        traveller.placeAt(40, 90, 0);
        from.copy(traveller.position);
        view.camera.yaw = Math.PI;
        play(3, { moveY: 1 });
        window.__game.loop.save();
        return { before, played, over: !finale.playing, after: quest.objective(session.actor()).key, seedLit: quest.state.seedLit, roamed: from.distanceTo(traveller.position), stopped: quest.state.elapsed === elapsed };
      });
      expect(end.before === 'seed' && end.seedLit && end.played && end.over, JSON.stringify(end));
      expect(end.after === 'roam' && end.roamed > 5 && end.stopped, JSON.stringify(end));
      await page.close();
      page = await openTest(game);
      expect(await page.evaluate(() => window.__game.session.quest.state.seedLit), 'the Seed went dark after a reload');
    });
  }

  await check('water, a hard fall and the edge lead back to camp with all progress', async () => {
    const returns = await page.evaluate(() => {
      const { session, play, world } = window.__game, { traveller, quest, recovery } = session, { heightField } = world;
      const half = heightField.size / 2, tide = quest.sites.cores.find((core) => core.ledge).home;
      const mishaps = {
        water: () => traveller.placeAt(tide.x, tide.z, 0),
        fall: () => { traveller.placeAt(300, 300, 0); traveller.position.y += 120; traveller.mode = 'air'; },
        border: () => traveller.placeAt(half - 60, 0, 0),
      };
      return Object.entries(mishaps).map(([expected, happen]) => {
        session.begin();
        quest.state.cores.add('tide');
        quest.state.relays.add('relayEast');
        quest.state.shards.add(0);
        happen();
        let reason = null;
        for (let i = 0; i < 150 && !quest.state.falls; i++) { play(0.1); reason = recovery.reason ?? reason; }
        play(1.5);
        const near = [...quest.sites.camps.values()].map((camp) => Math.hypot(camp.x - traveller.position.x, camp.z - traveller.position.z));
        return { expected, reason, off: Math.min(...near), mode: traveller.mode, busy: recovery.isBusy(), kept: quest.state.cores.has('tide') && quest.state.relays.has('relayEast') && quest.state.shards.has(0) };
      });
    });
    for (const { expected, reason, off, mode, busy, kept } of returns) {
      expect(reason === expected && off < 3 && mode === 'ground' && !busy && kept, `${expected}: ${JSON.stringify({ reason, off, mode, busy, kept })}`);
    }
  });
  await game.close();
}
