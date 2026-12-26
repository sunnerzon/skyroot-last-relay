// The ring of winds: closed until its relay is lit, a steady and a quick way
// to the same place, the Great Vane that turns it round, and all of it kept.
import { installFlyer } from './flyer.mjs';
import { openTest } from './testPage.mjs';

export async function roads({ openGame, check, expect }) {
  const game = await openGame({ width: 640, height: 360 });
  let page = await openTest(game);
  await page.evaluate(installFlyer);
  const plan = await page.evaluate(() => window.__game.theme.windRoads.roads.map(({ id, kind, opensWith }) => ({ id, kind, opensWith })));

  await check('every road is shut before its relay is lit and open after', async () => {
    const state = await page.evaluate(() => {
      const { session, theme, play } = window.__game, { wind, quest } = session, { journeyWith, roadOf } = window.__flyer;
      return theme.windRoads.roads.map(({ id, opensWith }) => {
        const road = roadOf(id), middle = road.points[Math.floor(road.points.length / 2)];
        const blows = () => wind.flowAt(middle).stream?.id === id;
        journeyWith();
        const before = blows(), others = theme.quest.relays.filter((one) => one !== opensWith);
        journeyWith({ relays: others });
        const wrong = blows();
        journeyWith();
        quest.state.cores.add('tide');
        quest.state.lightRelay(opensWith);
        play(0.1);
        return { id, before, wrong, after: blows() };
      });
    });
    const bad = state.filter(({ before, wrong, after }) => before || wrong || !after);
    expect(state.length === 6 && !bad.length, JSON.stringify(bad));
  });

  await check('lighting a relay shows: rings appear and the wind socks fill', async () => {
    const shown = await page.evaluate(() => {
      const { session, view, stage, play } = window.__game, { quest } = session, { journeyWith } = window.__flyer;
      const count = () => { // rings and arrows drawn at more than nothing
        let drawn = 0;
        stage.scene.traverse((node) => {
          if (!node.visible || !['windRings', 'windArrows'].includes(node.name)) return;
          for (let i = 0; i < node.count; i++) if (Math.abs(node.instanceMatrix.array[i * 16]) + Math.abs(node.instanceMatrix.array[i * 16 + 2]) > 0.05) drawn += 1;
        });
        return drawn;
      };
      journeyWith();
      session.traveller.placeAt(-600, 90, 0);
      view.settle(0);
      view.update(null, 0.1);
      const dark = count();
      quest.state.cores.add('tide');
      quest.state.lightRelay('relayWest');
      play(4);
      view.update(null, 0.1);
      return { dark, lit: count() };
    });
    expect(shown.dark === 0 && shown.lit > 10, JSON.stringify(shown));
    return `${shown.lit} rings and arrows in sight`;
  });

  await check('steady roads carry a loose hand, quick ones throw it off', async () => {
    const flights = await page.evaluate((list) => list.map(({ id, kind, opensWith }) => {
      window.__flyer.journeyWith({ relays: [opensWith] });
      return { id, kind, ...window.__flyer.fly(id, { hands: false }) };
    }), plan);
    const wrong = flights.filter(({ kind, joined, reached }) => !joined || reached !== (kind === 'steady'));
    expect(!wrong.length, JSON.stringify(wrong));
  });

  await check('a flyer who steers wins every ring, and quick roads are quicker', async () => {
    const flights = await page.evaluate((list) => list.map(({ id, kind, opensWith }) => {
      window.__flyer.journeyWith({ relays: [opensWith] });
      return { id, kind, opensWith, ...window.__flyer.fly(id) };
    }), plan);
    const missed = flights.filter(({ seconds, reached }) => !seconds || !reached);
    expect(!missed.length, JSON.stringify(missed));
    for (const quick of flights.filter(({ kind }) => kind === 'quick')) {
      const steady = flights.find((one) => one.kind === 'steady' && one.opensWith === quick.opensWith);
      expect(quick.seconds < steady.seconds * 0.8, `${quick.id} ${quick.seconds} s, ${steady.id} ${steady.seconds} s`);
    }
    return flights.map(({ id, seconds }) => `${id} ${seconds.toFixed(1)} s`).join(', ');
  });

  await check('hands off, every updraft but the first carries you to its top and keeps you there', async () => {
    const lost = await page.evaluate(() => {
      const { session, play, view } = window.__game, { quest, traveller } = session, lost = [];
      window.__flyer.journeyWith({ relays: ['relayWest', 'relayNorth', 'relayEast'] });
      play(2);
      for (const draft of quest.sites.updrafts.filter(({ handsOn }) => !handsOn)) {
        for (let turn = 0; turn < 8; turn++) {
          const yaw = (turn * Math.PI) / 4;
          view.camera.yaw = yaw;
          traveller.placeAt(draft.x + Math.sin(yaw) * 3, draft.z + Math.cos(yaw) * 3, yaw);
          for (let i = 0; i < 160; i++) play(0.1, { jumpHeld: true }, { jumpPressed: traveller.mode !== 'glide' && i % 2 === 0 });
          const { x, y, z } = traveller.position;
          if (Math.hypot(x - draft.x, z - draft.z) > draft.radius || y < draft.top - 13) lost.push(`${draft.id} from ${turn * 45}: ${x.toFixed(0)},${y.toFixed(0)},${z.toFixed(0)}`);
        }
      }
      return lost;
    });
    expect(!lost.length, lost.join('; '));
  });

  await check('no large words cover the rings in flight; a place found on the way is told in one line', async () => {
    const seen = await page.evaluate(() => {
      const { session, view, screen, stage, theme } = window.__game, { quest, traveller, journey } = session, { journeyWith, roadOf } = window.__flyer;
      const refresh = (seconds) => screen.update(view.camera.yaw, seconds, stage.camera), text = (name) => document.querySelector(name);
      const flyPast = (racing) => {
        journeyWith({ relays: ['relayWest'] });
        screen.notes.hush();
        const mark = theme.landmarks.find(({ id }) => id === 'whisperGate');
        journey.discovered.delete(mark.id);
        Object.assign(quest.flight, { stage: racing ? 'running' : 'ready', road: racing ? roadOf('pineCut') : null });
        const busy = Boolean(quest.running());
        traveller.placeAt(mark.x + 8, mark.z + 8, 0);
        window.__game.play(1 / 60);
        refresh(0.1);
        const result = { busy, found: journey.discovered.has(mark.id), large: text('.place').classList.contains('shown'), line: text('.note').textContent };
        quest.flight.reset();
        return result;
      };
      return { racing: flyPast(true), walking: flyPast(false) };
    });
    const { racing, walking } = seen;
    expect(racing.busy && racing.found && !racing.large && racing.line.includes('Whisper Gate') && walking.found && walking.large, JSON.stringify(seen));
  });

  await check('a slow hand misses more on a quick road than on a steady one', async () => {
    const [quick, steady] = await page.evaluate(() => ['redStair', 'snowSide'].map((id) => {
      window.__flyer.journeyWith({ relays: ['relayNorth'] });
      const { rings } = window.__flyer.fly(id, { delay: 0.9 });
      return rings / window.__flyer.roadOf(id).gates.length;
    }));
    expect(steady === 1 && quick < 1, `quick ${quick}, steady ${steady}`);
    return `${Math.round(quick * 100)}% against ${Math.round(steady * 100)}% of the rings with a 0.9 s delay`;
  });

  await check('the roads stay clear of the land and of everything built', async () => {
    const lowest = await page.evaluate(() => {
      const { session, world } = window.__game, { heightField, solids } = world;
      return session.quest.sites.roads.roads.map(({ id, points }) => ({
        id, gap: Math.min(...points.map(({ x, y, z }) => y - Math.max(heightField.groundHeight(x, z), heightField.waterLevel(x, z)))), hits: points.filter(({ x, y, z }) => solids.isInside(x, y, z, 7)).length,
      }));
    });
    expect(lowest.every(({ gap, hits }) => gap > 15 && !hits), JSON.stringify(lowest));
    return `lowest ${Math.min(...lowest.map(({ gap }) => gap)).toFixed(0)} m up`;
  });

  await check('with the vane turned they blow the other way, from an updraft that rises for them', async () => {
    const flights = await page.evaluate((list) => list.map(({ id, opensWith }) => {
      window.__flyer.journeyWith({ relays: [opensWith], windsTurned: true });
      const { session } = window.__game, road = window.__flyer.roadOf(id), draft = session.quest.sites.updrafts.find((one) => one.id === road.from);
      return { id, from: road.from, rises: session.wind.isOpen(draft), ...window.__flyer.fly(id) };
    }), plan);
    const wrong = flights.filter(({ rises, seconds }) => !rises || !seconds);
    expect(!wrong.length, JSON.stringify(wrong));
    return flights.map(({ id, from }) => `${id} from ${from}`).join(', ');
  });

  await check('open roads, best times and their direction come back after a reload', async () => {
    const read = () => page.evaluate(() => {
      const { quest } = window.__game.session, { flights, windsTurned, wing, lakeRun } = quest.state, { points, from } = window.__game.session.quest.sites.roads.roads[1];
      return JSON.stringify({ flights, windsTurned, wing, lakeRun, from, first: [points[0].x, points[0].z], relays: [...quest.state.relays] });
    });
    await page.evaluate(() => {
      const { session, loop } = window.__game;
      window.__flyer.journeyWith({ relays: ['relayWest'], windsTurned: true, wing: 'swift', lakeRun: 18.4 });
      window.__flyer.fly('pineCut');
      session.traveller.placeAt(20, 600, 0);
      loop.play();
      loop.save();
    });
    const before = await read();
    await page.close();
    page = await openTest(game);
    const after = await read();
    expect(before === after && /"pineCut":\d/.test(after) && /"from":"north"/.test(after), `${before} became ${after}`);
  });

  await check('the first goal stands ahead, and nothing else speaks before the first lessons are done', async () => {
    const seen = await page.evaluate(() => {
      const { session, play, screen, view, stage } = window.__game, { traveller, quest } = session, wrap = (angle) => Math.atan2(Math.sin(angle), Math.cos(angle));
      session.begin();
      const { target } = quest.heading(session.actor()), { x, z } = traveller.position, aside = Math.abs(wrap(Math.atan2(-(target.x - x), -(target.z - z)) - traveller.yaw)), away = Math.hypot(target.x - x, target.z - z);
      play(1);
      screen.update(view.camera.yaw, 0.1, stage.camera);
      return { aside, away, note: document.querySelector('.note').classList.contains('shown') };
    });
    expect(seen.aside < 0.4 && seen.away > 5 && seen.away < 25 && !seen.note, JSON.stringify(seen));
    return `${seen.away.toFixed(0)} m off, ${(seen.aside * 57.3).toFixed(0)} degrees aside`;
  });

  await check('the card at a fork tells the truth: way, time, risk and rings', async () => {
    await page.evaluate(installFlyer);
    const told = await page.evaluate((list) => ['relayWest', 'relayNorth', 'relayEast'].map((relay) => {
      const { session, screen, view, stage } = window.__game, { quest, traveller } = session, { journeyWith, fly, roadOf } = window.__flyer;
      journeyWith({ relays: [relay] });
      const draft = quest.sites.updrafts.find((one) => one.id === roadOf(list.find((one) => one.opensWith === relay).id).from);
      traveller.placeAt(draft.x + 30, draft.z, 0);
      screen.update(view.camera.yaw, 1 / 30, stage.camera);
      const { roads } = quest.choice(session.actor()), card = document.querySelector('.choice').textContent;
      return roads.map((road) => {
        journeyWith({ relays: [relay] });
        const flown = fly(road.id);
        journeyWith({ relays: [relay] });
        const loose = fly(road.id, { hands: false }), [first] = roadOf(road.id).points;
        return { ...road, flown: flown.seconds, all: flown.rings, loose: loose.reached, right: Math.hypot(first.x - road.x, first.z - road.z) < 0.01, shown: card.includes(road.name) && card.includes(`~${road.seconds} s`) };
      });
    }), plan);
    for (const pair of told) {
      expect(pair.length === 2 && pair.every(({ shown, right }) => shown && right), JSON.stringify(pair));
      for (const { id, seconds, flown, steers, loose, rings, all } of pair) {
        expect(Math.abs(seconds - flown) < flown * 0.12 && steers === loose && rings === all, JSON.stringify({ id, seconds, flown, steers, loose, rings, all }));
      }
      const quick = pair.find(({ steers }) => !steers), steady = pair.find(({ steers }) => steers);
      expect(quick.sooner === steady.seconds - quick.seconds && quick.sooner > 0 && steady.sooner === 0, JSON.stringify(pair));
    }
    return told.flat().map(({ name, seconds, flown }) => `${name} ~${seconds} s, flown ${flown.toFixed(1)}`).join('; ');
  });

  await check('all six winds flown one by one: only the sixth halves what a surge costs, and a reload keeps it', async () => {
    /** Wind spent by a second and a half on the real Shift key. */
    const spent = async () => {
      await page.evaluate(() => {
        const { session } = window.__game, { traveller, energy } = session;
        window.requestAnimationFrame = () => 0;
        window.__game.stage.render = () => {};
        window.__game.loop.play();
        traveller.placeAt(-300, 800, 0); // still air: no road or river of wind to refill the bar
        traveller.position.y += 90;
        traveller.mode = 'glide';
        energy.fill();
      });
      await page.keyboard.down('KeyW');
      await page.keyboard.down('ShiftLeft');
      const used = await page.evaluate(() => {
        const { session: { energy }, loop } = window.__game, full = energy.level;
        for (let i = 0; i < 45; i++) {
          loop.frame(1 / 30);
          if (window.__game.session.traveller.stream) throw new Error('the wind refills the bar here');
        }
        return full - energy.level;
      });
      await page.keyboard.up('ShiftLeft');
      await page.keyboard.up('KeyW');
      return used;
    };
    await page.evaluate(installFlyer);
    await page.evaluate(() => window.__flyer.journeyWith({ relays: ['relayWest', 'relayNorth', 'relayEast'] }));
    const costs = [await spent()], known = [];
    for (const { id } of plan) {
      known.push(await page.evaluate((road) => { window.__flyer.fly(road); return Object.keys(window.__game.session.quest.state.flights).length; }, id));
      costs.push(await spent());
    }
    await page.evaluate(() => {
      const { session, loop } = window.__game;
      session.traveller.placeAt(20, 600, 0);
      loop.save();
    });
    await page.close();
    page = await openTest(game);
    const reloaded = await spent(), kept = await page.evaluate(() => Object.keys(window.__game.session.quest.state.flights).length), [full] = costs;
    expect(known.join() === '1,2,3,4,5,6' && kept === 6 && full > 5, JSON.stringify({ known, kept, costs }));
    expect(costs.slice(0, 6).every((cost) => Math.abs(cost / full - 1) < 0.05) && [costs[6], reloaded].every((cost) => Math.abs(cost / full - 0.5) < 0.05), JSON.stringify({ costs, reloaded }));
    return `${costs.map((cost) => cost.toFixed(1)).join(', ')}, reloaded ${reloaded.toFixed(1)}`;
  });

  await check('a save from before the winds had roads still opens', async () => {
    await page.evaluate(() => {
      const { session, loop } = window.__game, key = 'skyroot.journey.v1';
      session.begin();
      loop.play();
      session.quest.state.cores.add('tide');
      session.quest.state.lightRelay('relayWest');
      loop.save();
      const saved = JSON.parse(localStorage.getItem(key));
      for (const name of ['wing', 'windsTurned', 'flights', 'lakeRun']) delete saved.quest[name];
      localStorage.setItem(key, JSON.stringify(saved));
    });
    await page.close();
    page = await openTest(game);
    const kept = await page.evaluate(() => {
      const { state } = window.__game.session.quest;
      return { relays: [...state.relays], wing: state.wing, turned: state.windsTurned, flights: Object.keys(state.flights).length, open: window.__game.session.wind.isOpen(window.__game.session.quest.sites.roads.roads[0]) };
    });
    expect(kept.relays.join() === 'relayWest' && kept.wing === 'plain' && !kept.turned && !kept.flights && kept.open, JSON.stringify(kept));
  });
  await game.close();
}
