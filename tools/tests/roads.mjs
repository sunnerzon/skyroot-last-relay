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
