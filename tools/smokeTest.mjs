// Plays the game in one headless browser and checks that the world, the
// traveller, the maps and the save agree with each other.
//   node tools/smokeTest.mjs
import { openGameBrowser } from './gameBrowser.mjs';

const SAVE_KEY = 'openworld.journey.v1';
let game = await openGameBrowser({ width: 960, height: 540 });
const results = [];

async function check(name, run) {
  const troublesBefore = game.problems.length;
  let passed = false, detail = '';
  try {
    detail = await run() ?? '';
    const troubles = game.problems.slice(troublesBefore);
    if (troubles.length) throw new Error(troubles[0]);
    passed = true;
  } catch (error) {
    detail = String(error.message || error).slice(0, 400);
  }
  results.push(passed);
  console.log(`${passed ? 'PASS' : 'FAIL'}  ${name}${detail ? `  (${detail})` : ''}`);
}
function expect(condition, message) {
  if (!condition) throw new Error(message);
}
const metres = (value) => `${value.toFixed(1)} m`;

const openTest = async () => {
  const page = await game.openPage('?test=1');
  await game.waitUntil(page, () => Boolean(window.__game));
  return page;
};

let page;
await check('loads with no error', async () => {
  page = await openTest();
  const cost = await page.evaluate(() => window.__game.draw());
  expect(cost.triangles > 10_000, 'almost nothing was drawn');
  return `${cost.triangles} triangles, ${cost.calls} draw calls at the start`;
});

await check('walking, running and stopping', async () => {
  const run = await page.evaluate(() => {
    const { session, play } = window.__game, { traveller } = session, spot = () => traveller.position.clone();
    const pace = () => Math.hypot(traveller.velocity.x, traveller.velocity.z);
    session.begin();
    play(0.1, { moveY: 1 });
    const first = pace(), from = spot();
    play(3, { moveY: 1 });
    const walked = spot().distanceTo(from), walk = pace();
    play(3, { moveY: 1, run: true });
    const sprint = pace();
    play(1.5);
    return { first, walked, walk, sprint, rest: pace(), mode: traveller.mode };
  });
  expect(run.first < run.walk * 0.8, 'walking starts at full speed');
  expect(run.walked > 5 && run.sprint > run.walk * 1.4 && run.rest < 0.05, JSON.stringify(run));
  return `walk ${run.walk.toFixed(1)} m/s, run ${run.sprint.toFixed(1)} m/s`;
});

await check('jumping, gliding and landing', async () => {
  const flight = await page.evaluate(() => {
    const { session, play, world } = window.__game, { traveller } = session;
    session.begin();
    const ground = traveller.position.y;
    let top = 0;
    play(1 / 60, { jumpHeld: true }, { jumpPressed: true });
    for (let i = 0; i < 40; i++) { play(1 / 60); top = Math.max(top, traveller.position.y - ground); }
    play(1.5);
    const landed = traveller.mode;
    traveller.position.y += 60;
    traveller.mode = 'air';
    const from = traveller.position.clone();
    play(0.3, { moveY: 1 });
    play(3, { moveY: 1, jumpHeld: true }, { jumpPressed: true });
    const gliding = traveller.mode, along = Math.hypot(traveller.position.x - from.x, traveller.position.z - from.z), sunk = from.y - traveller.position.y;
    for (let i = 0; i < 90 && traveller.mode !== 'ground'; i++) play(0.5); // the wing stays open until landing
    const { x, y, z } = traveller.position;
    return { top, landed, gliding, along, sunk, after: traveller.mode, gap: y - world.solids.floorHeight(x, z, y, 0.5) };
  });
  expect(flight.top > 0.8 && flight.landed === 'ground', JSON.stringify(flight));
  expect(flight.gliding === 'glide' && flight.along > flight.sunk * 1.5, JSON.stringify(flight));
  expect(flight.after === 'ground' && Math.abs(flight.gap) < 0.05, JSON.stringify(flight));
  return `jump ${metres(flight.top)}, glide ${metres(flight.along)} along for ${metres(flight.sunk)} down`;
});

await check('feet stay on the ground across the world', async () => {
  const walk = await page.evaluate(() => {
    const { theme, session, play, world, view } = window.__game, { traveller } = session;
    let worst = 0, steps = 0, below = Infinity;
    for (const region of theme.regions) {
      traveller.placeAt(...region.centre, 0);
      for (let i = 0; i < 240; i++) {
        view.camera.yaw = i / 40;
        play(1 / 60, { moveY: 1, run: true });
        const { x, y, z } = traveller.position, ground = world.heightField.groundHeight(x, z);
        if (traveller.mode !== 'swim') below = Math.min(below, y - ground);
        if (traveller.mode !== 'ground') continue;
        steps += 1;
        worst = Math.max(worst, Math.abs(y - world.solids.floorHeight(x, z, y, 0.5)));
      }
    }
    return { worst, steps, below };
  });
  expect(walk.steps > 600 && walk.worst < 0.06 && walk.below > -0.06, JSON.stringify(walk));
  return `${walk.steps} steps, worst gap ${(walk.worst * 100).toFixed(1)} cm`;
});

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

await check('solid landmarks stop the traveller', async () => {
  const wall = await page.evaluate(() => {
    const { theme, session, play, world, view } = window.__game, { traveller } = session;
    const spire = theme.landmarks.find((mark) => mark.model === 'spire') || theme.landmarks[0];
    let inside = 0;
    for (let i = 0; i < 8; i++) {
      const yaw = (i / 8) * Math.PI * 2, reach = 45;
      traveller.placeAt(spire.x + Math.sin(yaw) * reach, spire.z + Math.cos(yaw) * reach, yaw);
      view.camera.yaw = yaw;
      for (let step = 0; step < 480; step++) {
        play(1 / 60, { moveY: 1, run: true });
        const { x, y, z } = traveller.position;
        if (world.solids.isInside(x, y + 1, z, -0.05)) inside += 1;
      }
    }
    return { inside };
  });
  expect(wall.inside === 0, `${wall.inside} steps inside a wall`);
});

await check('the skiff can be ridden and left', async () => {
  const ride = await page.evaluate(() => {
    const { session, play, view } = window.__game, { traveller, skiff } = session;
    session.begin();
    traveller.placeAt(skiff.position.x + 2, skiff.position.z, 0);
    play(1 / 60, {}, { ridePressed: true });
    const mounted = session.riding, from = skiff.position.clone();
    view.camera.yaw = skiff.yaw;
    play(5, { moveY: 1 });
    const far = skiff.position.distanceTo(from), pace = skiff.velocity.length();
    play(1 / 60, {}, { ridePressed: true });
    play(1);
    return { mounted, far, pace, left: !session.riding, mode: traveller.mode };
  });
  expect(ride.mounted && ride.far > 25 && ride.left && ride.mode === 'ground', JSON.stringify(ride));
  return `${metres(ride.far)} in 5 s, ${ride.pace.toFixed(1)} m/s`;
});

await check('camera never sinks into the ground', async () => {
  const lowest = await page.evaluate(() => {
    const { theme, session, play, world, view, stage } = window.__game, { traveller } = session;
    let least = Infinity;
    for (const mark of theme.landmarks) {
      traveller.placeAt(mark.x + 40, mark.z - 30, 0);
      view.settle();
      for (let i = 0; i < 90; i++) {
        view.camera.yaw = i / 14;
        view.camera.pitch = 0.4 * Math.sin(i / 9);
        play(1 / 60, { moveY: 1, run: true });
        view.update({ lookX: 0, lookY: 0, zoom: 0 }, 1 / 60);
        const { x, y, z } = stage.camera.position;
        least = Math.min(least, y - world.heightField.groundHeight(x, z));
      }
    }
    return least;
  });
  expect(lowest > 0.1, `camera came to ${metres(lowest)}`);
  return `closest ${metres(lowest)}`;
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
    let wrong = 0, seen = 0;
    for (let i = 0; i < 600; i++) {
      const x = (((i * 0.618034) % 1) - 0.5) * 3600, z = (((i * 0.414214) % 1) - 0.5) * 3600;
      const depth = world.heightField.waterLevel(x, z) - world.heightField.groundHeight(x, z);
      if (Math.abs(depth) < 6 || theme.landmarks.some((mark) => Math.hypot(mark.x - x, mark.z - z) < 260)) continue;
      const at = screen.worldMap.toScreen(x, z), pixel = (Math.round(at.v * ratio) * canvas.width + Math.round(at.u * ratio)) * 4;
      const red = data[pixel], blue = data[pixel + 2];
      seen += 1;
      if ((blue > red + 12) !== depth > 0) wrong += 1;
    }
    return { drift, wrong, seen, left: box.left, top: box.top };
  });
  expect(map.drift < 0.01 && map.seen > 150, JSON.stringify(map));
  expect(map.wrong / map.seen < 0.03, `${map.wrong} of ${map.seen} points show the wrong kind of ground`);
  await game.waitUntil(page, () => !document.pointerLockElement);
  // A real click must put the marker at the place under the pointer.
  const target = await page.evaluate(() => window.__game.screen.worldMap.toScreen(500, 600));
  await page.mouse.click(map.left + Math.round(target.u), map.top + Math.round(target.v));
  const miss = await page.evaluate(() => {
    const { journey } = window.__game.session;
    return journey.waypoint ? Math.hypot(journey.waypoint.x - 500, journey.waypoint.z - 600) : Infinity;
  });
  expect(miss < 12, `marker landed ${miss} m away`);
  return `${map.seen} ground samples, ${map.wrong} differ; marker ${metres(miss)} off`;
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
    return { before, after: session.journey.discovered.size, all: theme.landmarks.length, complete: session.journey.isComplete() };
  });
  expect(found.before === 0 && found.after === found.all && found.complete, JSON.stringify(found));
  return `${found.after} of ${found.all}`;
});

await check('cost at each landmark', async () => {
  const costs = await page.evaluate(() => {
    const { theme, session, view, draw, world } = window.__game;
    world.dayCycle.hour = 10;
    return theme.landmarks.map((mark) => {
      const away = Math.hypot(mark.x, mark.z), yaw = Math.atan2(mark.x, mark.z);
      session.traveller.placeAt(mark.x + (mark.x / away) * 90, mark.z + (mark.z / away) * 90, yaw);
      view.settle(yaw);
      return draw();
    });
  });
  const most = (name) => Math.max(...costs.map((cost) => cost[name]));
  expect(most('calls') < 600 && most('triangles') < 3_000_000, JSON.stringify(costs));
  return `at most ${most('triangles')} triangles, ${most('calls')} draw calls`;
});

await check('a saved journey comes back', async () => {
  const before = await page.evaluate(() => {
    const { session, play, loop, world, theme } = window.__game;
    session.begin();
    loop.play();
    session.traveller.placeAt(theme.landmarks[0].x + 30, theme.landmarks[0].z, 0.7);
    session.journey.waypoint = { x: 321, z: -123 };
    play(1);
    world.dayCycle.hour = 15.5;
    loop.save();
    return session.snapshot();
  });
  await page.close();
  page = await openTest();
  const after = await page.evaluate(() => window.__game.session.snapshot());
  const moved = Math.hypot(after.player.x - before.player.x, after.player.z - before.player.z);
  expect(moved < 0.5, `came back ${metres(moved)} away`);
  expect(after.discovered.join() === before.discovered.join() && before.discovered.length === 1, 'discoveries were lost');
  expect(after.waypoint?.x === 321 && Math.abs(after.hour - before.hour) < 0.05, 'marker or hour was lost');
  expect(after.explored === before.explored, 'the explored map was lost');
});

await check('a damaged save starts a fresh journey', async () => {
  await page.evaluate((key) => localStorage.setItem(key, '{"version":1,"player":{"x":"no"'), SAVE_KEY);
  await page.close();
  page = await openTest();
  const off = await page.evaluate(() => {
    const { session, theme } = window.__game, { spawn } = theme.worldShape;
    return Math.hypot(session.traveller.position.x - spawn.x, session.traveller.position.z - spawn.z);
  });
  expect(off < 1, `started ${metres(off)} from the start`);
  await page.evaluate((key) => localStorage.removeItem(key), SAVE_KEY);
  await page.close();
});

await check('plays with real keys, and without storage', async () => {
  await game.context.addInitScript(() => {
    Object.defineProperty(window, 'localStorage', { get() { throw new DOMException('blocked', 'SecurityError'); } });
  });
  page = await game.openPage('');
  const state = (name) => `document.body.dataset.state === '${name}'`;
  await game.waitUntil(page, state('title'));
  await page.keyboard.press('Enter');
  await game.waitUntil(page, state('playing'));
  const look = () => page.locator('.world').screenshot();
  const before = await look();
  await page.keyboard.down('KeyW');
  await page.waitForTimeout(4000);
  await page.keyboard.up('KeyW');
  expect(!before.equals(await look()), 'nothing moved on screen');
  await page.keyboard.press('KeyM');
  await game.waitUntil(page, state('map'));
  await page.keyboard.press('KeyM');
  await game.waitUntil(page, state('playing'));
});

const strangers = [...game.strangers];
await game.close();

game = await openGameBrowser({ width: 844, height: 390, hasTouch: true, isMobile: true });
await check('plays by touch on a phone-sized screen', async () => {
  page = await game.openPage('');
  await game.waitUntil(page, () => document.body.dataset.state === 'title');
  await page.locator('.start').tap();
  await game.waitUntil(page, () => document.body.dataset.state === 'playing');
  const place = () => page.evaluate((key) => {
    dispatchEvent(new Event('pagehide')); // leaving the page saves
    return JSON.parse(localStorage.getItem(key)).player;
  }, SAVE_KEY);
  const fingers = await game.context.newCDPSession(page), from = await place();
  const touch = (type, ...touchPoints) => fingers.send('Input.dispatchTouchEvent', { type, touchPoints });
  await touch('touchStart', { x: 150, y: 260, id: 1 });
  await touch('touchMove', { x: 150, y: 200, id: 1 });
  await page.waitForTimeout(5000);
  if (process.env.TOUCH_PICTURE) await page.screenshot({ path: process.env.TOUCH_PICTURE });
  await touch('touchEnd');
  const to = await place(), moved = Math.hypot(to.x - from.x, to.z - from.z);
  expect(moved > 1, `the stick moved the traveller ${metres(moved)}`);
  await page.locator('.touch-button.map').tap();
  await game.waitUntil(page, () => document.body.dataset.state === 'map');
  await page.locator('.map-close').tap();
  await game.waitUntil(page, () => document.body.dataset.state === 'playing');
  return `${metres(moved)} with the stick`;
});
strangers.push(...game.strangers);
await game.close();
await check('nothing asked for the outside network', () => {
  expect(!strangers.length, strangers.slice(0, 3).join(' '));
});
const failed = results.filter((passed) => !passed).length;
console.log(failed ? `${failed} of ${results.length} checks failed` : `All ${results.length} checks passed`);
process.exitCode = failed ? 1 : 0;
