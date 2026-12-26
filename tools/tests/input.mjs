// Real keys and real touches: the page as players get it, and a phone's stick and buttons.
import { openTest, showTitle } from './testPage.mjs';

/** In the page: measures the thumb buttons, the gauge in every mode, and the goal marker all round the traveller. */
async function layoutFaults() {
  const { theme, session, stage, loop } = window.__game, faults = [];
  const { createGoalMarker } = await import('/src/ui/goalMarker.js'), { createWindGauge } = await import('/src/ui/windGauge.js');
  const find = (name) => document.querySelector(name), hud = find('.hud');
  loop.frame(1 / 30);
  const apart = (a, b) => Math.hypot(Math.max(0, a.left - b.right, b.left - a.right), Math.max(0, a.top - b.bottom, b.top - a.bottom));
  const inside = (box, by) => Math.min(box.left, box.top, innerWidth - box.right, innerHeight - box.bottom) >= by - 0.01;

  const names = ['.touch-jump', '.touch-run', '.touch-use', '.touch-map', '.touch-pause', '.gauge', '.minimap'];
  let gap = Infinity;
  for (const words of Object.values(theme.text.touchUse)) {
    find('.touch-use').textContent = words;
    if (find('.touch-use').scrollWidth > find('.touch-use').clientWidth) faults.push(`Use cannot hold "${words}"`);
  }
  names.forEach((name, i) => {
    const box = find(name).getBoundingClientRect();
    if (!box.width || !inside(box, 8)) faults.push(`${name} leaves the screen`);
    for (const other of names.slice(i + 1)) {
      const space = apart(box, find(other).getBoundingClientRect());
      const thumbs = [name, other].every((one) => one.startsWith('.touch-'));
      if (thumbs) gap = Math.min(gap, space);
      if (space < (thumbs ? 8 : 4)) faults.push(`${name} and ${other} are ${space.toFixed(1)} px apart`);
    }
  });

  const gauge = createWindGauge(find('.gauge'), theme.text), energy = { level: 200, max: 200, spent: false };
  for (const mode of ['ground', 'air', 'glide', 'stream', 'swim', 'ride', 'boost']) {
    const riding = mode === 'ride' || mode === 'boost';
    gauge.update({ energy, riding, skiff: { boosting: mode === 'boost' }, traveller: { mode: mode === 'stream' ? 'glide' : mode, stream: mode === 'stream' } });
    const [head] = [...document.querySelectorAll('.gauge-head')].slice(-1), words = head.querySelector('.gauge-mode span');
    if (words.scrollWidth > words.clientWidth || words.scrollHeight > words.clientHeight || head.scrollWidth > head.clientWidth) faults.push(`the gauge cuts off "${words.textContent}"`);
  }

  const root = document.createElement('div');
  root.className = 'goal';
  hud.append(root);
  const marker = createGoalMarker(root, { theme }), { position } = session.actor();
  let margin = Infinity;
  for (const kind of ['place', 'wonder', 'glideCatch', 'gateRun', 'wispChase']) for (const away of [12, 64, 1280]) for (const up of [-60, 0, 60]) for (let turn = 0; turn < 360; turn += 3) {
    const angle = (turn * Math.PI) / 180, target = { x: position.x + Math.sin(angle) * away, y: position.y + up, z: position.z + Math.cos(angle) * away };
    marker.update({ kind, target }, position, stage.camera);
    if (root.hidden) continue;
    for (const part of root.querySelectorAll('.goal-sign, .goal-far')) {
      const box = part.getBoundingClientRect(), left = Math.min(box.left, box.top, innerWidth - box.right, innerHeight - box.bottom);
      margin = Math.min(margin, left);
      if (left < 11.9 && faults.length < 20) faults.push(`${kind} ${away} m off at ${turn} degrees is ${left.toFixed(1)} px from the edge`);
    }
  }
  root.remove();
  return { faults, gap, margin };
}

/** In the page: everything a small desktop window shows on foot, in the Lake Run and on the map, checked for overlaps and cut words. */
function windowFaults() {
  const { session, screen, view, stage, theme } = window.__game, { quest } = session, { gates } = quest.sites.lakeRun, faults = [];
  const find = (name) => document.querySelector(name), refresh = () => screen.update(view.camera.yaw, 0.1, stage.camera);
  function compare(state, names) {
    const boxes = names.map((name) => ({ name, box: find(name).getBoundingClientRect() }));
    boxes.forEach(({ name, box }, i) => {
      if (!box.width || box.left < 0 || box.top < 0 || box.right > innerWidth || box.bottom > innerHeight) faults.push(`${state}: ${name} is not all on screen`);
      for (const other of boxes.slice(i + 1)) if (box.left < other.box.right && other.box.left < box.right && box.top < other.box.bottom && other.box.top < box.bottom) faults.push(`${state}: ${name} over ${other.name}`);
    });
  }
  const always = ['.quest-card', '.counts', '.compass', '.minimap', '.hints', '.gauge'];
  find('.title').hidden = true;
  session.begin();
  quest.restore({ cores: ['tide'], relays: ['relayWest'], shards: [], seedLit: false, camp: 'windpost', lesson: 3, elapsed: 9, falls: 0 });
  screen.setVisible(true);
  screen.notes.hush();
  const spot = quest.sites.village.find(({ kind }) => kind === 'vane');
  session.traveller.placeAt(spot.x, spot.z, 0);
  screen.notes.announce(theme.text.news.windsTurned.kicker, theme.text.news.windsTurned.out, true, theme.text.news.windsTurned.words);
  screen.notes.jot(theme.text.news.wonderNear);
  refresh();
  compare('on foot', [...always, '.place', '.prompt', '.note']);

  session.skiff.placeAt(gates[2].x, gates[2].z, 0);
  session.traveller.placeAt(gates[2].x, gates[2].z, 0);
  session.setRiding(true);
  Object.assign(quest.lakeRun, { stage: 'running', progress: 2, timeLeft: 6 });
  screen.notes.jot(theme.text.news.gatesStart);
  refresh();
  compare('racing', [...always, '.trial', '.note']);
  const mode = find('.gauge-mode span');
  for (const words of Object.values(theme.text.modes)) {
    mode.textContent = words;
    if (mode.scrollWidth > mode.clientWidth) faults.push(`the gauge cuts "${words}"`);
  }

  const canvas = find('.map-canvas'), written = [], write = CanvasRenderingContext2D.prototype.fillText;
  CanvasRenderingContext2D.prototype.fillText = function fillText(words, x, y, ...more) {
    if (this.canvas === canvas) written.push({ words, x, y, half: this.measureText(words).width / 2 });
    return write.call(this, words, x, y, ...more);
  };
  screen.setVisible(false);
  screen.worldMap.show(session.where());
  CanvasRenderingContext2D.prototype.fillText = write;
  for (const { name } of theme.regions) for (const word of name.toUpperCase().split(' ')) {
    const line = written.find(({ words }) => words === word);
    if (!line) faults.push(`the map does not name ${name}`);
    else if (line.x - line.half < 0 || line.x + line.half > canvas.clientWidth || line.y < 8 || line.y > canvas.clientHeight - 8) faults.push(`the map cuts ${name}`);
  }
  const side = find('.map-side');
  if (side.scrollHeight > side.clientHeight + 1) faults.push(`the page beside the map is ${side.scrollHeight - side.clientHeight} px too tall`);
  compare('map', ['.map-side', '.map-canvas']);
  return faults;
}

export async function input({ openGame, check, expect, metres }) {
  let game = await openGame({ width: 640, height: 360 }), page;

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

  await game.close();

  game = await openGame({ width: 844, height: 390, hasTouch: true, isMobile: true });
  await check('plays by touch on a phone-sized screen', async () => {
    page = await openTest(game);
    await showTitle(game, page);
    await page.locator('.start').tap();
    await game.waitUntil(page, () => document.body.dataset.state === 'playing');
    const fingers = await game.context.newCDPSession(page);
    const touch = (type, ...touchPoints) => fingers.send('Input.dispatchTouchEvent', { type, touchPoints });
    const walk = () => page.evaluate(() => { // two seconds of play, and how far they led
      const { loop, session } = window.__game, { x, z } = session.actor().position;
      for (let i = 0; i < 60; i++) loop.frame(1 / 30);
      return Math.hypot(session.actor().position.x - x, session.actor().position.z - z);
    });
    await touch('touchStart', { x: 150, y: 260, id: 1 });
    await touch('touchMove', { x: 150, y: 200, id: 1 });
    const moved = await walk();
    await touch('touchEnd');
    await walk(); // slows to a stand
    const after = await walk();
    expect(moved > 3 && after < 0.1, `the stick moved the traveller ${metres(moved)}, letting go ${metres(after)}`);
    await page.locator('.touch-map').tap();
    await page.evaluate(() => window.__game.loop.frame(1 / 30)); // buttons are read once a frame
    await game.waitUntil(page, () => document.body.dataset.state === 'map');
    await page.locator('.map-close').tap();
    await game.waitUntil(page, () => document.body.dataset.state === 'playing');
    return `${metres(moved)} with the stick`;
  });
  await game.close();

  for (const [width, height] of [[480, 300], [640, 400], [800, 600]]) {
    game = await openGame({ width, height });
    await check(`in a ${width} by ${height} window no card lies over another and the map is whole`, async () => {
      page = await openTest(game);
      const faults = await page.evaluate(windowFaults);
      expect(!faults.length, faults.slice(0, 8).join('; '));
    });
    await game.close();
  }

  for (const [width, height] of [[844, 390], [390, 844]]) {
    game = await openGame({ width, height, hasTouch: true, isMobile: true });
    await check(`nothing is cut off or crowded at ${width} by ${height}`, async () => {
      page = await openTest(game);
      await showTitle(game, page);
      await page.locator('.start').tap();
      await game.waitUntil(page, () => document.body.dataset.state === 'playing');
      const found = await page.evaluate(layoutFaults);
      expect(!found.faults.length, found.faults.slice(0, 6).join('; '));
      return `thumb buttons ${found.gap.toFixed(0)} px apart, goal marker ${found.margin.toFixed(1)} px from the edge at the closest`;
    });
    await game.close();
  }
}
