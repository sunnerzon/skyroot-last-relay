// World: what is drawn, what is solid and what the maps show are the same
// place, and every landmark stays affordable to draw.
import { openTest } from './testPage.mjs';

export async function world({ openGame, check, expect, metres }) {
  const game = await openGame({ width: 960, height: 540 });
  const page = await openTest(game);

  await check('drawn terrain matches collision height', async () => {
    const match = await page.evaluate(async () => {
      const THREE = await import('three');
      const { theme, session, world, stage, view, draw } = window.__game, { traveller } = session;
      const ray = new THREE.Raycaster(), down = new THREE.Vector3(0, -1, 0);
      let worst = 0, hits = 0, missed = 0;
      for (const mark of theme.landmarks) {
        traveller.placeAt(mark.x + 60, mark.z + 60, 0);
        view.settle();
        draw();
        const ground = [];
        stage.scene.traverse((node) => { if (node.name === 'terrain' && node.visible) ground.push(node); });
        for (let i = 0; i < 24; i++) {
          const x = traveller.position.x + Math.cos(i * 2.4) * i * 1.3, z = traveller.position.z + Math.sin(i * 2.4) * i * 1.3;
          ray.set(new THREE.Vector3(x, 900, z), down);
          const hit = ray.intersectObjects(ground, false)[0];
          if (!hit) { missed += 1; continue; }
          hits += 1;
          worst = Math.max(worst, Math.abs(hit.point.y - world.heightField.groundHeight(x, z)));
        }
      }
      return { worst, hits, missed };
    });
    expect(match.missed === 0 && match.worst < 0.05, JSON.stringify(match));
    return `${match.hits} points, worst ${(match.worst * 100).toFixed(1)} cm`;
  });

  await check('map positions match the world', async () => {
    const map = await page.evaluate(() => {
      const { theme, session, screen, loop, world } = window.__game;
      session.begin();
      loop.play();
      loop.openMap();
      const canvas = document.querySelector('.world-map canvas'), box = canvas.getBoundingClientRect();
      let drift = 0;
      for (const mark of theme.landmarks) {
        const at = screen.worldMap.toScreen(mark.x, mark.z), back = screen.worldMap.toWorld(at.u, at.v);
        drift = Math.max(drift, Math.hypot(back.x - mark.x, back.z - mark.z));
      }
      // Colours on the uncovered map: water must be drawn exactly where the world has water.
      session.explored.fromText('f'.repeat(session.explored.toText().length));
      screen.worldMap.hide();
      screen.worldMap.show(session.where(), 1, { x: 0, z: 0 });
      const { data } = canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height), ratio = canvas.width / box.width;
      const kinds = { water: { seen: 0, wrong: 0 }, land: { seen: 0, wrong: 0 } };
      for (let i = 0; i < 600; i++) {
        const x = (((i * 0.618034) % 1) - 0.5) * 3600, z = (((i * 0.414214) % 1) - 0.5) * 3600;
        const depth = world.heightField.waterLevel(x, z) - world.heightField.groundHeight(x, z);
        if (Math.abs(depth) < 6 || theme.landmarks.some((mark) => Math.hypot(mark.x - x, mark.z - z) < 260)) continue;
        const at = screen.worldMap.toScreen(x, z), pixel = (Math.round(at.v * ratio) * canvas.width + Math.round(at.u * ratio)) * 4;
        const [red, green, blue] = data.subarray(pixel, pixel + 3); // only water is mostly blue
        const kind = kinds[depth > 0 ? 'water' : 'land'];
        kind.seen += 1;
        if ((blue > red + 12 && blue > green) !== depth > 0) kind.wrong += 1;
      }
      return { drift, kinds, left: box.left, top: box.top };
    });
    expect(map.drift < 0.01, JSON.stringify(map));
    // Counted apart, so that plenty of good land cannot hide missing water.
    const { water, land } = map.kinds;
    for (const [kind, { seen, wrong }] of Object.entries(map.kinds)) expect(seen >= 60 && wrong / seen < 0.02, `${wrong} of ${seen} points of ${kind} show the wrong kind of ground`);
    await game.waitUntil(page, () => !document.pointerLockElement);
    // A real click must put the marker at the place under the pointer.
    const target = await page.evaluate(() => window.__game.screen.worldMap.toScreen(500, 600));
    await page.mouse.click(map.left + Math.round(target.u), map.top + Math.round(target.v));
    const miss = await page.evaluate(() => {
      const { journey } = window.__game.session;
      return journey.waypoint ? Math.hypot(journey.waypoint.x - 500, journey.waypoint.z - 600) : Infinity;
    });
    expect(miss < 12, `marker landed ${miss} m away`);
    return `${water.seen} points of water, ${water.wrong} wrong; ${land.seen} of land, ${land.wrong} wrong; marker ${metres(miss)} off`;
  });

  await check('landmarks are discovered on arrival', async () => {
    const found = await page.evaluate(() => {
      const { theme, session, play, loop } = window.__game;
      loop.closeMap();
      session.begin();
      const before = session.journey.discovered.size;
      for (const mark of theme.landmarks) {
        session.traveller.placeAt(mark.x + mark.discoverRadius * 0.7, mark.z, 0);
        play(0.1);
      }
      return { before, after: session.journey.discovered.size, all: theme.landmarks.length };
    });
    expect(found.before === 0 && found.after === found.all, JSON.stringify(found));
    return `${found.after} of ${found.all}`;
  });

  await check('cost at each landmark', async () => {
    const costs = await page.evaluate(() => {
      const { theme, session, view, draw, world } = window.__game;
      world.dayCycle.hour = 10;
      return theme.landmarks.map((mark) => {
        const away = Math.hypot(mark.x, mark.z) || 1, yaw = Math.atan2(mark.x, mark.z);
        session.traveller.placeAt(mark.x + (mark.x / away) * 90, mark.z + (mark.z / away) * 90, yaw);
        view.settle(yaw);
        return draw();
      });
    });
    const most = (name) => Math.max(...costs.map((cost) => cost[name]));
    expect(most('calls') < 600 && most('triangles') < 3_000_000, JSON.stringify(costs));
    return `at most ${most('triangles')} triangles, ${most('calls')} draw calls`;
  });

  await check('wonders stand on dry, walkable ground clear of roads and trials', async () => {
    const wonders = await page.evaluate(() => {
      const { theme, session, world } = window.__game, { heightField } = world;
      const stops = [];
      const collect = (entry) => {
        if (!entry || typeof entry !== 'object') return;
        if (Number.isFinite(entry.x) && Number.isFinite(entry.z)) stops.push(entry);
        Object.values(entry).forEach(collect);
      };
      collect(session.quest.sites.cores);
      return theme.wonders.map(({ id, x, z }) => {
        const ground = heightField.groundHeight(x, z);
        const rise = [[5, 0], [-5, 0], [0, 5], [0, -5]].map(([dx, dz]) => Math.abs(heightField.groundHeight(x + dx, z + dz) - ground));
        return {
          id, dry: ground - heightField.waterLevel(x, z), slope: Math.max(...rise) / 5, road: heightField.roadDistanceAt(x, z),
          trial: Math.min(...stops.map((stop) => Math.hypot(stop.x - x, stop.z - z))),
        };
      });
    });
    const wrong = wonders.filter((spot) => !(spot.dry > 0.2 && spot.slope < 0.6 && spot.road > 8 && spot.trial > 15));
    expect(wonders.length >= 8 && wrong.length === 0, JSON.stringify(wrong));
    return `${wonders.length} wonders, nearest trial point ${metres(Math.min(...wonders.map((spot) => spot.trial)))}`;
  });

  await check('the marks of three regions can be walked up to, and stand over the land', async () => {
    const marks = await page.evaluate(() => {
      const { theme, session, play, view, world } = window.__game, { traveller } = session, { heightField, solids } = world;
      return [['millNorth', 474, -178, 13, 60], ['lanternTree', -8, -541, 7, 55], ['heartRing', -42, 61, 26, 90]].map(([id, x, z, near, tall]) => {
        const mark = [...theme.landmarks, ...theme.scenery].find((one) => one.id === id), away = () => Math.hypot(mark.x - traveller.position.x, mark.z - traveller.position.z);
        session.begin();
        traveller.placeAt(x, z, 0);
        for (let i = 0; i < 200 && away() > near; i++) { view.camera.yaw = Math.atan2(-(mark.x - traveller.position.x), -(mark.z - traveller.position.z)); play(0.1, { moveY: 1 }); }
        const box = new traveller.position.constructor();
        let top = 0;
        for (let i = 0; i < 24; i++) for (let y = 4; y < 170; y += 2) if (solids.pushOut(box.set(mark.x + Math.cos(i) * 2.9 * i, heightField.groundHeight(mark.x, mark.z) + y, mark.z + Math.sin(i) * 2.9 * i), 0.4, 1.7, 0.7)) top = Math.max(top, y);
        return { id, short: away() - near, top, tall: tall * 0.6 };
      });
    });
    const wrong = marks.filter(({ short, top, tall }) => short > 0.1 || top < tall);
    expect(!wrong.length, JSON.stringify(marks));
    return marks.map(({ id, top }) => `${id} ${top} m`).join(', ');
  });

  await check('a wonder is dark until it is woken', async () => {
    const light = await page.evaluate(() => {
      const { theme, session, view, draw, world } = window.__game, { waysides } = session.quest.state;
      const { id, x, z } = theme.wonders.find((entry) => entry.id === 'lantern-mother');
      const copy = document.createElement('canvas'), pen = copy.getContext('2d', { willReadFrequently: true });
      copy.width = 96; copy.height = 54;
      world.dayCycle.hour = 23;
      session.traveller.placeAt(x, z + 26, 0);
      view.settle(0);
      const still = { lookX: 0, lookY: 0, zoom: 0 };
      const look = (woken) => {
        waysides.restore([]);
        if (woken) waysides.wake(id);
        for (let step = 0; step < 24; step++) view.update(still, 0.1); // time enough for the light to rise or fade
        draw();
        pen.drawImage(document.querySelector('canvas'), 0, 0, copy.width, copy.height);
        return pen.getImageData(0, 0, copy.width, copy.height).data.reduce((sum, value) => sum + value, 0) / (copy.width * copy.height * 4);
      };
      const result = { asleep: look(false), awake: look(true), again: look(false) };
      world.dayCycle.hour = 10;
      return result;
    });
    expect(light.awake > light.asleep + 0.3 && Math.abs(light.again - light.asleep) < 0.2, JSON.stringify(light));
    return `mean brightness ${light.asleep.toFixed(1)} asleep, ${light.awake.toFixed(1)} awake`;
  });

  await game.close();
}
