// Kitewick and the Lake Run: found by walking in, used with real presses, and
// worth it: a wing that flies differently, a wind that turns, a wonder marked.
import { openTest, showTitle } from './testPage.mjs';

export async function village({ openGame, check, expect, metres }) {
  let game = await openGame({ width: 640, height: 360 }), page = await openTest(game);

  /** Walks up to one of the four spots from the south and presses E. */
  const walkTo = (kind, press = true) => page.evaluate(([wanted, use]) => {
    const { session, view, play } = window.__game, { quest, traveller } = session, spot = quest.sites.village.find((one) => one.kind === wanted);
    traveller.placeAt(spot.x, spot.z + 9, 0);
    view.camera.yaw = 0;
    let offered = null;
    for (let i = 0; i < 40 && !offered; i++) {
      play(0.1, { moveY: 1 });
      offered = quest.offer(session.actor());
    }
    if (use) play(0.1, {}, { ridePressed: true });
    return offered?.type ?? null;
  }, [kind, press]);

  await check('the lane from the road leads in, and arriving is noticed', async () => {
    const walk = await page.evaluate(() => {
      const { session, view, play, world } = window.__game, { traveller, journey } = session, lane = world.heightField.roads.find(({ id }) => id === 'kiteLane').samples;
      session.begin();
      traveller.placeAt(lane[0].x, lane[0].z, 0);
      const early = journey.discovered.has('kitewick');
      let seconds = 0;
      for (const { x, z } of lane) for (let i = 0; i < 60 && Math.hypot(x - traveller.position.x, z - traveller.position.z) > 1.5; i++, seconds += 0.1) {
        view.camera.yaw = Math.atan2(-(x - traveller.position.x), -(z - traveller.position.z));
        play(0.1, { moveY: 1, run: true });
      }
      return { early, found: journey.discovered.has('kitewick'), camp: session.quest.state.camp, seconds };
    });
    expect(!walk.early && walk.found && walk.camp === 'kitewick', JSON.stringify(walk));
    return `${walk.seconds.toFixed(0)} s on foot from the main road`;
  });

  await check('the chart keeper marks the nearest sleeping wonder', async () => {
    const offered = await walkTo('chart');
    const marked = await page.evaluate(() => {
      const { session, theme } = window.__game, { waypoint } = session.journey, { position } = session.traveller, away = (one) => Math.hypot(one.x - position.x, one.z - position.z);
      const nearest = [...theme.wonders].sort((a, b) => away(a) - away(b))[0];
      return { right: waypoint?.x === nearest.x && waypoint?.z === nearest.z, name: nearest.name };
    });
    expect(offered === 'chart' && marked.right, JSON.stringify({ offered, marked }));
    return marked.name;
  });

  await check('the two wings fly differently, and either can be given back', async () => {
    const trial = () => page.evaluate(() => {
      const { session, view, play } = window.__game, { traveller } = session;
      const start = () => {
        traveller.placeAt(560, 640, 0);
        traveller.position.y += 150;
        traveller.mode = 'glide';
        traveller.velocity.set(0, -2, -15);
        view.camera.yaw = 0;
        play(1, { moveY: 1 });
      };
      start();
      const high = traveller.position.y;
      play(5, { moveY: 1 });
      const sunk = high - traveller.position.y;
      start();
      play(0.9, { moveX: 1 });
      return { sunk, turned: Math.abs(traveller.yaw) };
    });
    const flown = { plain: await trial() };
    for (const wing of ['broad', 'swift']) {
      expect(await walkTo(wing) === `${wing}Wing`, `${wing} was not offered`);
      flown[wing] = await trial();
    }
    expect(flown.broad.sunk < flown.plain.sunk * 0.8 && flown.broad.turned < flown.plain.turned, JSON.stringify(flown));
    expect(flown.swift.sunk > flown.plain.sunk && flown.swift.turned > flown.plain.turned * 1.15, JSON.stringify(flown));
    expect(await walkTo('swift') === 'plainWing' && await page.evaluate(() => window.__game.session.quest.state.wing) === 'plain', 'the swift wing could not be given back');
    return Object.entries(flown).map(([wing, { sunk, turned }]) => `${wing} sinks ${metres(sunk)}, turns ${Math.round(turned * 57)}°`).join('; ');
  });

  await check('the Great Vane waits for a relay, then turns the winds and the map with them', async () => {
    const early = await walkTo('vane'), before = await page.evaluate(() => {
      const { quest } = window.__game.session, still = quest.state.windsTurned;
      quest.state.cores.add('copper');
      quest.state.lightRelay('relayEast');
      return { still, from: quest.sites.roads.roads.at(-1).from };
    });
    const offered = await walkTo('vane');
    const after = await page.evaluate(() => {
      const { quest } = window.__game.session;
      return { turned: quest.state.windsTurned, from: quest.sites.roads.roads.at(-1).from };
    });
    expect(early === 'vaneStill' && !before.still && offered === 'vane' && after.turned, JSON.stringify({ early, before, offered, after }));
    expect(before.from === 'east' && after.from === 'kite', JSON.stringify({ before, after }));
  });

  await check('houses, legs and racks stop the traveller', async () => {
    const inside = await page.evaluate(() => {
      const { session, play, world, view, theme } = window.__game, { traveller } = session, home = theme.landmarks.find(({ id }) => id === 'kitewick');
      let steps = 0;
      for (let i = 0; i < 12; i++) {
        const yaw = (i / 12) * Math.PI * 2;
        traveller.placeAt(home.x + Math.sin(yaw) * 34, home.z + Math.cos(yaw) * 34, yaw);
        view.camera.yaw = yaw;
        for (let step = 0; step < 420; step++) {
          play(1 / 60, { moveY: 1, run: true });
          const { x, y, z } = traveller.position;
          if (world.solids.isInside(x, y + 1, z, -0.05)) steps += 1;
        }
      }
      return steps;
    });
    expect(inside === 0, `${inside} steps inside a wall`);
  });

  await check('a mishap near Kitewick leads back to it', async () => {
    const back = await page.evaluate(() => {
      const { session, play } = window.__game, { traveller, quest } = session, camp = quest.sites.camps.get('kitewick');
      quest.state.reachCamp('kitewick');
      traveller.placeAt(300, 300, 0);
      traveller.position.y += 120;
      traveller.mode = 'air';
      play(12);
      return { off: Math.hypot(traveller.position.x - camp.x, traveller.position.z - camp.z), falls: quest.state.falls, mode: traveller.mode };
    });
    expect(back.off < 3 && back.falls > 0 && back.mode === 'ground', JSON.stringify(back));
  });

  /** Rides the Lake Run; `rash` never eases off for a bend. */
  const race = (rash) => page.evaluate((heedless) => {
    const { session, play } = window.__game, { quest, skiff, traveller } = session, { lakeRun } = quest, wrap = (angle) => Math.atan2(Math.sin(angle), Math.cos(angle));
    const [first] = quest.sites.lakeRun.gates, order = [];
    if (session.riding) session.setRiding(false);
    skiff.placeAt(first.x + Math.sin(first.yaw) * 18, first.z + Math.cos(first.yaw) * 18, first.yaw);
    traveller.placeAt(skiff.position.x, skiff.position.z, first.yaw);
    session.setRiding(true);
    let started = false, least = Infinity;
    for (let time = 0; time < 60; time += 0.05) {
      if (lakeRun.stage === 'running') {
        started = true;
        least = Math.min(least, lakeRun.timeLeft);
        if (order.at(-1) !== lakeRun.progress) order.push(lakeRun.progress);
      } else if (started) break;
      const goal = lakeRun.target(), off = wrap(Math.atan2(-(goal.x - skiff.position.x), -(goal.z - skiff.position.z)) - skiff.yaw - skiff.turnRate * 0.25);
      play(0.05, { moveX: Math.abs(off) < 0.06 ? 0 : Math.max(-1, Math.min(1, -off * 2.5)), moveY: !heedless && Math.abs(off) > 0.5 ? 0.45 : 1, run: heedless });
    }
    return { order, least, best: quest.state.lakeRun };
  }, rash);

  await check('the Lake Run: gates in order, a real clock, a prize, and it can be lost', async () => {
    const boostUse = () => page.evaluate(() => {
      const { session, play } = window.__game, { skiff, energy } = session;
      skiff.placeAt(300, 600, 0);
      if (!session.riding) session.setRiding(true);
      energy.fill();
      play(1.5, { moveY: 1, run: true });
      return energy.max - energy.level;
    });
    const lost = await race(true), dear = await boostUse(), won = await race(false), cheap = await boostUse();
    expect(lost.best === 0 && lost.order.length > 0, `racing blindly should lose: ${JSON.stringify(lost)}`);
    expect(won.best > 5 && won.order.join() === '1,2,3,4,5,6' && won.least > 0, JSON.stringify(won));
    expect(cheap < dear * 0.6, `a boost costs ${cheap}, before ${dear}`);
    return `${won.best.toFixed(1)} s with ${won.least.toFixed(1)} s to spare; blindly ${lost.order.length} of 7 gates`;
  });

  await check('pausing stops the clock of a race and resuming goes on with it', async () => {
    await showTitle(game, page);
    const times = await page.evaluate(() => {
      const { session, loop } = window.__game, { lakeRun } = session.quest;
      loop.play();
      Object.assign(lakeRun, { stage: 'running', progress: 1, timeLeft: 9 });
      loop.frame(1 / 30);
      const running = lakeRun.timeLeft;
      dispatchEvent(new KeyboardEvent('keydown', { code: 'Escape' }));
      loop.frame(1 / 30);
      const { state } = document.body.dataset;
      for (let i = 0; i < 60; i++) loop.frame(1 / 30);
      const held = lakeRun.timeLeft;
      loop.play();
      loop.frame(1 / 30);
      return { state, running, held, after: lakeRun.timeLeft };
    });
    expect(times.state === 'paused' && times.running === times.held && times.after < times.held, JSON.stringify(times));
  });
  await game.close();

  game = await openGame({ width: 844, height: 390, hasTouch: true, isMobile: true });
  await check('on a phone the Use button does all four things, and says which', async () => {
    page = await openTest(game);
    await showTitle(game, page);
    await page.locator('.start').tap();
    await game.waitUntil(page, () => document.body.dataset.state === 'playing');
    const labels = [];
    for (const kind of ['chart', 'broad', 'swift', 'vane']) {
      await page.evaluate((wanted) => {
        const { session, loop } = window.__game, { quest } = session, spot = quest.sites.village.find((one) => one.kind === wanted);
        quest.state.relays.add('relayWest');
        session.traveller.placeAt(spot.x, spot.z + 1.5, 0);
        for (let i = 0; i < 3; i++) loop.frame(1 / 30);
      }, kind);
      labels.push(await page.locator('.touch-use').textContent());
      await page.locator('.touch-use').tap();
      await page.evaluate(() => window.__game.loop.frame(1 / 30));
    }
    const after = await page.evaluate(() => {
      const { state } = window.__game.session.quest;
      return { wing: state.wing, turned: state.windsTurned, marked: Boolean(window.__game.session.journey.waypoint) };
    });
    expect(labels.join() === 'Ask,Take,Take,Turn' && after.wing === 'swift' && after.turned && after.marked, JSON.stringify({ labels, after }));
    return labels.join(', ');
  });
  await game.close();
}
