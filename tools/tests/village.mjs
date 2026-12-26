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
      const { session, view, play, world } = window.__game, { traveller, journey } = session, paved = (name) => world.heightField.roads.find(({ id }) => id === name).samples, lane = paved('kiteLane');
      session.begin();
      traveller.placeAt(lane[0].x, lane[0].z, 0);
      const early = journey.discovered.has('kitewick');
      let seconds = 0;
      const follow = (path) => { for (const { x, z } of path) for (let i = 0; i < 60 && Math.hypot(x - traveller.position.x, z - traveller.position.z) > 1.5; i++, seconds += 0.1) {
        view.camera.yaw = Math.atan2(-(x - traveller.position.x), -(z - traveller.position.z));
        play(0.1, { moveY: 1, run: true });
      } };
      const offer = () => session.quest.offer(session.actor())?.type ?? null, end = (path) => Math.hypot(path.at(-1).x - traveller.position.x, path.at(-1).z - traveller.position.z);
      follow(lane);
      const vane = { offer: offer(), short: end(lane) };
      follow(paved('kiteSquare'));
      return { vane, chart: { offer: offer(), short: end(paved('kiteSquare')) }, early, found: journey.discovered.has('kitewick'), camp: session.quest.state.camp, seconds };
    });
    expect(!walk.early && walk.found && walk.camp === 'kitewick' && walk.vane.offer?.startsWith('vane') && walk.chart.offer === 'chart' && Math.max(walk.vane.short, walk.chart.short) < 1.6, JSON.stringify(walk));
    return `${walk.seconds.toFixed(0)} s on foot from the main road, past the vane to the chart`;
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

  await check('turning the vane shows at once: card, sky, wind socks and map all run the new way', async () => {
    const seen = [];
    for (const relays of [['relayWest'], ['relayWest', 'relayEast']]) for (const turned of [true, false]) {
      seen.push(await page.evaluate(async ([lit, first]) => {
        const { session, screen, view, stage, play, theme } = window.__game, { quest, traveller } = session, roads = quest.sites.roads.roads;
        if (first) {
          session.begin();
          quest.restore({ cores: ['tide', 'copper'].slice(0, lit.length), relays: lit, shards: [], seedLit: false, camp: 'kitewick', lesson: 3, elapsed: 0, falls: 0 });
        }
        const spot = quest.sites.village.find(({ kind }) => kind === 'vane'), before = roads.map(({ from }) => from);
        traveller.placeAt(spot.x, spot.z, 0);
        view.settle(0);
        play(1 / 30, {}, { ridePressed: true });
        view.update(null, 1 / 30);
        screen.update(view.camera.yaw, 1 / 30, stage.camera);
        const card = document.querySelector('.choice'), rows = [...card.querySelectorAll('.choice-name b')].map((node) => node.textContent), choice = quest.choice(session.actor()), title = card.querySelector('.card-kicker').textContent;
        const nodes = {}, arrows = [], open = roads.filter(({ opensWith }) => lit.includes(opensWith));
        stage.scene.traverse((node) => { nodes[node.name] = node; if (node.name === 'windArrows') arrows.push(node); });
        const early = open.every(({ id }) => nodes[`wind ${id}`].material.uniforms.uReach.value < 0.2);
        for (let i = 0; i < 120; i++) { play(1 / 30); view.update(null, 1 / 30); }
        const spots = () => arrows.map(({ instanceMatrix: { array } }) => Array.from({ length: array.length / 16 }, (_, i) => ({ size: Math.abs(array[i * 16]) + Math.abs(array[i * 16 + 2]), x: array[i * 16 + 12], z: array[i * 16 + 14] }))).flat();
        const from = spots();
        view.update(null, 0.05);
        const to = spots();
        const wrong = [];
        for (const { id, points, name } of open) {
          const mesh = nodes[`wind ${id}`], { uWay, uReach } = mesh.material.uniforms, ends = mesh.geometry.attributes.position.array, laid = uWay.value > 0 ? [ends[0], ends[2]] : [ends.at(-3), ends.at(-1)];
          if (Math.hypot(laid[0] - points[0].x, laid[1] - points[0].z) > 25) wrong.push(`the light on ${name} starts at the wrong end`);
          if (uReach.value !== 1) wrong.push(`${name} has not run out`);
          const near = (one) => points.reduce((best, point, i) => (Math.hypot(point.x - one.x, point.z - one.z) < Math.hypot(points[best].x - one.x, points[best].z - one.z) ? i : best), 0);
          let moved = 0;
          from.forEach((one, i) => {
            const at = near(one), way = points[Math.min(at + 1, points.length - 1)], last = points[Math.max(at - 1, 0)];
            if (one.size < 0.05 || to[i].size < 0.05 || Math.hypot(points[at].x - one.x, points[at].z - one.z) > 9) return;
            if ((to[i].x - one.x) * (way.x - last.x) + (to[i].z - one.z) * (way.z - last.z) <= 0) wrong.push(`an arrow drifts against ${name}`);
            moved += 1;
          });
          if (id === 'riverReach' && !moved) wrong.push(`no arrows drift along ${name}`);
          const flow = { ...session.wind.flowAt(points[4]) }, step = points[5].clone().sub(points[3]);
          if (flow.stream?.id !== id || flow.along.dot(step) <= 0) wrong.push(`the air on ${name} pushes the other way`);
        }
        // Every sock beside an open mouth streams down its road.
        const socks = [];
        stage.scene.traverse((node) => { if (node.name === 'windSocks') for (let i = 0; i < node.count; i++) socks.push(node.instanceMatrix.array.slice(i * 16, i * 16 + 16)); });
        for (const { points: [mouth, , next], name } of open) {
          const beside = socks.filter((m) => Math.hypot(m[12] - mouth.x, m[14] - mouth.z) < 1);
          if (!beside.length || beside.some((m) => m[8] * (next.x - mouth.x) + m[10] * (next.z - mouth.z) <= 0)) wrong.push(`the sock of ${name} does not stream down it`);
        }
        // The world map as drawn: every arrowhead is a path of four points, tip first and notch third.
        const heads = [], pen = CanvasRenderingContext2D.prototype, { beginPath, moveTo, lineTo, fill } = pen, canvas = document.querySelector('.map-canvas');
        let path = [];
        pen.beginPath = function begin() { path = []; return beginPath.call(this); };
        pen.moveTo = function move(x, y) { path.push([x, y]); return moveTo.call(this, x, y); };
        pen.lineTo = function line(x, y) { path.push([x, y]); return lineTo.call(this, x, y); };
        pen.fill = function paint(...more) { if (this.canvas === canvas && path.length === 4) heads.push({ color: this.fillStyle, tip: path[0], notch: path[2] }); return fill.apply(this, more); };
        screen.worldMap.show(session.where());
        Object.assign(pen, { beginPath, moveTo, lineTo, fill });
        for (const { points, name, color } of open) {
          let found = 0;
          for (const head of heads.filter((one) => one.color === color)) {
            const tip = screen.worldMap.toWorld(...head.tip), notch = screen.worldMap.toWorld(...head.notch);
            const at = points.reduce((best, point, i) => (Math.hypot(point.x - notch.x, point.z - notch.z) < Math.hypot(points[best].x - notch.x, points[best].z - notch.z) ? i : best), 0);
            if (Math.hypot(points[at].x - notch.x, points[at].z - notch.z) > 14) continue;
            const way = points[Math.min(at + 1, points.length - 1)], last = points[Math.max(at - 1, 0)];
            if ((tip.x - notch.x) * (way.x - last.x) + (tip.z - notch.z) * (way.z - last.z) <= 0) wrong.push(`the map points against ${name}`);
            found += 1;
          }
          if (!found) wrong.push(`the map has no arrowhead on ${name}`);
        }
        screen.worldMap.hide();
        return { windsTurned: quest.state.windsTurned, flipped: roads.every(({ from: now }, i) => now !== before[i]), rows, title, names: choice.roads.map(({ name }) => name), from: choice.from, large: document.querySelector('.place').classList.contains('shown'), line: document.querySelector('.note.shown')?.textContent ?? '', said: theme.text.news.windsTurned, early, wrong, told: theme.text.drafts };
      }, [relays, turned]));
    }
    const starts = ['north', 'west', 'kite', 'east'];
    seen.forEach((one, i) => {
      expect(one.windsTurned === (i % 2 === 0) && one.flipped && one.early && !one.wrong.length && one.from === starts[i], JSON.stringify(one));
      expect(one.rows.join() === one.names.join() && one.rows.length === 2 && one.title.startsWith(one.told[one.from]) && !one.large && one.line === (one.windsTurned ? one.said.out : one.said.home), JSON.stringify(one));
    });
    return seen.map(({ title }) => title).join('; ');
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
