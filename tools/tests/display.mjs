// The display in every window it is drawn for: choosing a Relay, at a fork of the winds, at the turned vane, exploring, on a wind road, in
// the Lake Run, on the map and paused. Measured from what the page really shows.
import { openTest, showTitle } from './testPage.mjs';

export const WINDOWS = [
  { width: 1280, height: 800 }, { width: 800, height: 500 }, { width: 640, height: 400 }, { width: 480, height: 300 }, { width: 800, height: 600 },
  { width: 844, height: 390, touch: true }, { width: 390, height: 844, touch: true },
];
export const SCREENS = ['choosing', 'fork', 'vane turned', 'exploring', 'wind road', 'Lake Run', 'map', 'paused'];

/** In the page: brings the running game to one of the screens, through its own rules. */
export function goTo(name) {
  const { session, screen, loop, theme, view, stage } = window.__game, { quest } = session, { gates } = quest.sites.lakeRun;
  if (name !== 'map' && name !== 'paused') { // each from the same journey, so that no trial outlives its screen
    session.begin();
    quest.restore({ cores: ['tide'], relays: ['relayWest'], shards: [], seedLit: false, camp: 'windpost', lesson: 3, elapsed: 9, falls: 0 });
    loop.play();
    screen.notes.hush();
  }
  const { traveller, skiff } = session;
  window.dispatchEvent(new KeyboardEvent('keyup', { code: 'Space' }));
  const { kicker, out } = theme.text.news.windsTurned, longest = theme.text.news.windsTurned.words(theme.windRoads.roads.slice(0, 2)); // the longest words there are
  /** Whether large words shown a moment before are gone in the very frame in which the trial has begun. */
  const enter = () => {
    screen.notes.announce(kicker, out, true, longest);
    screen.update(view.camera.yaw, 1 / 30, stage.camera);
    const isLarge = () => document.querySelector('.place').checkVisibility({ visibilityProperty: true, opacityProperty: false }) && document.querySelector('.place').classList.contains('shown');
    window.__wasLarge = isLarge();
    return () => { screen.update(view.camera.yaw, 1 / 30, stage.camera); window.__staysLarge = isLarge(); };
  };
  if (name === 'choosing') {
    quest.restore({ cores: [], relays: [], shards: [], seedLit: false, camp: 'windpost', lesson: 2.7, elapsed: 9, falls: 0 });
    screen.notes.announce(theme.text.entering, 'Copperwind Terraces', false);
  } else if (name === 'fork') {
    const west = quest.sites.updrafts.find(({ id }) => id === 'west');
    traveller.placeAt(west.x + 20, west.z, 0);
    skiff.placeAt(west.x + 22, west.z, 0); // so that its prompt shows beside the choice
    screen.notes.announce(theme.text.news.relay(1), theme.text.news.relayLit('Whisperwood Relay'), true, theme.text.news.relayGift('The High Shore', 'The Pine Cut'));
  } else if (name === 'vane turned') {
    const spot = quest.sites.village.find(({ kind }) => kind === 'vane');
    traveller.placeAt(spot.x, spot.z, 0);
    window.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyE' }));
  } else if (name === 'exploring') {
    traveller.placeAt(0, 560, 0); // nothing to use and nothing to choose: here the large words have their place
    screen.notes.announce(kicker, out, true, longest);
    screen.notes.jot(theme.text.news.wonderNear);
  } else if (name === 'wind road') {
    const look = enter();
    window.dispatchEvent(new KeyboardEvent('keydown', { code: 'Space' }));
    loop.frame(1 / 30); // held from before, so the press itself does nothing
    const { points } = quest.sites.roads.roads.find(({ opensWith }) => opensWith === 'relayWest'), at = points[6], next = points[7];
    traveller.placeAt(at.x, at.z, Math.atan2(at.x - next.x, at.z - next.z));
    traveller.position.y = at.y;
    traveller.mode = 'glide';
    for (let i = 0; i < 12 && !quest.running(); i++) loop.frame(1 / 30);
    look();
    for (let i = 0; i < 9; i++) loop.frame(1 / 30);
  } else if (name === 'Lake Run') {
    const look = enter(), [from, to] = gates.slice(1), yaw = Math.atan2(from.x - to.x, from.z - to.z); // large words first, where there is room for them
    skiff.placeAt(from.x, from.z, yaw);
    traveller.placeAt(from.x, from.z, yaw);
    session.setRiding(true);
    Object.assign(quest.lakeRun, { stage: 'running', progress: 2, timeLeft: 9 });
    look();
    screen.notes.jot(theme.text.news.gatesStart);
  } else if (name === 'map') {
    const canvas = document.querySelector('.map-canvas'), written = [], write = CanvasRenderingContext2D.prototype.fillText;
    CanvasRenderingContext2D.prototype.fillText = function fillText(words, x, y, ...more) {
      if (this.canvas === canvas) written.push({ words, x, y, half: this.measureText(words).width / 2 });
      return write.call(this, words, x, y, ...more);
    };
    loop.openMap();
    CanvasRenderingContext2D.prototype.fillText = write;
    window.__written = written;
    return;
  } else {
    document.querySelector('.map-close').click();
    window.dispatchEvent(new KeyboardEvent('keydown', { code: 'Escape' }));
  }
  if (name !== 'paused') window.__game.view.settle();
  loop.frame(1 / 30);
  if (['choosing', 'fork', 'vane turned'].includes(name)) screen.notes.jot(theme.text.news.wonderNear); // a long line as well
}

/** In the page: what is wrong with the screen that shows now. */
export function faultsOf(name) {
  const { theme, session, loop } = window.__game, faults = [], isTouch = document.body.classList.contains('touch');
  const find = (one) => document.querySelector(one), all = (one) => [...document.querySelectorAll(one)];
  const isShown = (node) => node.checkVisibility({ visibilityProperty: true }) && node.getBoundingClientRect().width > 0;
  const clash = (a, b) => a.left < b.right - 0.5 && b.left < a.right - 0.5 && a.top < b.bottom - 0.5 && b.top < a.bottom - 0.5;
  const isWhole = (box, room = { left: 0, top: 0, right: innerWidth, bottom: innerHeight }) => box.left >= room.left - 0.5 && box.top >= room.top - 0.5 && box.right <= room.right + 0.5 && box.bottom <= room.bottom + 0.5;
  function compare(wanted, also = []) {
    const parts = [...wanted, ...also.filter((one) => isShown(find(one)))].map((one) => ({ one, box: find(one).getBoundingClientRect() }));
    parts.forEach(({ one, box }, i) => {
      if (!isShown(find(one))) faults.push(`${one} is not shown`);
      if (!isWhole(box)) faults.push(`${one} leaves the window`);
      for (const other of parts.slice(i + 1)) if (clash(box, other.box)) faults.push(`${one} over ${other.one}`);
    });
  }
  /** Words may not reach out of the card, button or bar they belong to. */
  function wordsInside(...cards) {
    for (const card of cards.flatMap(all).filter(isShown)) for (const node of card.querySelectorAll('*')) {
      if (!node.children.length && node.textContent && isShown(node) && !isWhole(node.getBoundingClientRect(), card.getBoundingClientRect())) faults.push(`"${node.textContent}" leaves its card`);
      if (node.scrollWidth > node.clientWidth + 1 && getComputedStyle(node).overflowX === 'hidden') faults.push(`"${node.textContent}" is cut`);
    }
  }
  const big = (nodes) => { for (const node of nodes) { const { width, height } = node.getBoundingClientRect(); if (width < 44 || height < 44) faults.push(`${node.className || node.tagName} is ${width.toFixed(0)} by ${height.toFixed(0)}, too small for a thumb`); } };

  if (name === 'map') {
    compare(['.map-title', '.map-close', '.map-view', '.map-side']);
    if (all('.world-map button').filter((node) => isShown(node) && /close|\u00d7/i.test(node.textContent)).length !== 1) faults.push('the map has not exactly one way out');
    const canvas = find('.map-canvas'), page = find('.map-scroll'), room = page.getBoundingClientRect();
    for (const { name: region } of theme.regions) for (const word of region.toUpperCase().split(' ')) {
      const line = window.__written.find(({ words }) => words === word);
      if (!line) faults.push(`the map does not name ${region}`);
      else if (line.x - line.half < 0 || line.x + line.half > canvas.clientWidth || line.y < 8 || line.y > canvas.clientHeight - 8) faults.push(`the map cuts ${region}`);
    }
    const { progress, mapKey } = theme.text;
    for (const words of [progress.now, progress.cores, progress.relays, progress.explored, progress.wonders, progress.roads, progress.shards, ...Object.values(mapKey)]) {
      const node = [...page.querySelectorAll('span')].find((one) => one.textContent === words && isShown(one));
      if (!node) { faults.push(`the page does not tell "${words}"`); continue; }
      node.scrollIntoView({ block: 'nearest' });
      if (!isWhole(node.getBoundingClientRect(), room)) faults.push(`"${words}" cannot be scrolled into view`);
    }
    page.scrollTop = page.scrollHeight;
    const last = [...page.querySelectorAll('.map-key *')].filter(isShown).pop().getBoundingClientRect();
    if (last.bottom > room.bottom + 0.5) faults.push('the page cannot be scrolled to its end');
    if (page.scrollWidth > page.clientWidth) faults.push('the page beside the map is too wide');
    page.scrollTop = 0;
    if (isTouch) big(all('.world-map button').filter(isShown));
  } else if (name === 'paused') {
    const parts = [...all('.title h1, .menu > button, .sound > *, .controls > div, .touch-words')].filter(isShown);
    parts.forEach((node, i) => {
      if (!isWhole(node.getBoundingClientRect())) faults.push(`"${node.textContent || node.className}" leaves the window`);
      for (const other of parts.slice(i + 1)) if (clash(node.getBoundingClientRect(), other.getBoundingClientRect())) faults.push(`"${node.textContent}" over "${other.textContent}"`);
    });
    if (isTouch) big(all('.title button, .title input').filter(isShown));
  } else {
    const free = !['wind road', 'Lake Run'].includes(name), card = free ? '.quest-card' : '.trial', thumbs = ['.stick', '.touch-jump', '.touch-run', '.touch-use', '.touch-pause'];
    compare([card, '.compass', isTouch ? '.touch-map' : '.slot-map', '.gauge', ...(isTouch ? thumbs : ['.hints'])], [...(free ? ['.place.shown', '.choice:not([hidden])'] : []), '.note.shown', '.prompt.shown'].filter(find));
    const running = session.quest.running()?.core.trial ?? '';
    if (running !== ({ 'wind road': 'windFlight', 'Lake Run': 'gateRun' }[name] ?? '')) faults.push(`the trial that runs is "${running}"`);
    if (all('.quest-card, .trial').filter(isShown).length !== 1) faults.push('the goal and the trial do not share one card');
    if (!free && all('.trial-pips .done').length !== session.quest.running().progress) faults.push('the bar does not fill the gates passed');
    if (!free && (!window.__wasLarge || window.__staysLarge)) faults.push(`large words before ${window.__wasLarge}, still there as the trial begins ${window.__staysLarge}`);
    if (!free && (isShown(find('.place')) || isShown(find('.choice')))) faults.push('large words or a choice during a trial');
    const large = find('.place'), wantsLarge = name === 'exploring';
    if (isShown(large) !== wantsLarge && (wantsLarge || large.classList.contains('shown') || isShown(large))) faults.push(wantsLarge ? 'no large words while exploring' : 'large words beside a trial, a choice or a prompt');
    if ((name === 'fork' || name === 'vane turned') && !find('.prompt.shown')) faults.push('no prompt beside the choice');
    // Whatever the prompt may have to say, it keeps clear of everything else.
    const promptWords = find('.prompt-words'), said = promptWords.textContent;
    if (find('.prompt.shown')) for (const words of Object.values(theme.text.prompts)) {
      promptWords.textContent = words;
      const box = find('.prompt').getBoundingClientRect();
      if (!isWhole(box)) faults.push(`the prompt "${words}" leaves the window`);
      for (const one of ['.quest-card', '.compass', '.choice', '.slot-map', '.gauge', '.hints', '.note.shown', ...thumbs]) if (find(one) && isShown(find(one)) && clash(box, find(one).getBoundingClientRect())) faults.push(`the prompt "${words}" over ${one}`);
    }
    promptWords.textContent = said;
    const rows = all('.choice-row').filter(isShown);
    if (rows.length !== ({ choosing: 3, fork: 2, 'vane turned': 2 }[name] ?? 0)) faults.push(`${rows.length} rows to choose from`);
    if (isTouch && name === 'choosing') big(rows);
    if (name === 'vane turned' && !session.quest.state.windsTurned) faults.push('E did not turn the vane');
    wordsInside('.choice', '.quest-card', '.trial', '.hints', '.gauge');
    for (const words of Object.values(theme.text.modes)) {
      find('.gauge-mode').textContent = words;
      const range = document.createRange(), head = find('.gauge-head').getBoundingClientRect(), level = find('.gauge-level').getBoundingClientRect();
      range.selectNodeContents(find('.gauge-mode'));
      if (level.left - head.left - range.getBoundingClientRect().width < 6 + 8) faults.push(`the gauge has no room to spare for "${words}"`); // the gap, and what another typeface may take
    }
    if (innerWidth <= 480 && all('.hint').filter(isShown).length > 3) faults.push('more than three keys in the smallest window');
    if (isTouch) big(all('.touch-button').filter(isShown));
  }
  if (name === 'map' || name === 'paused') { // time stands still
    const { lakeRun } = session.quest, before = lakeRun.timeLeft;
    for (let i = 0; i < 20; i++) loop.frame(1 / 30);
    if (lakeRun.stage !== 'running' || lakeRun.timeLeft !== before) faults.push('the clock went on');
  }
  return faults;
}

export async function display({ openGame, check, expect }) {
  for (const byTouch of [false, true]) {
    const sizes = WINDOWS.filter(({ touch = false }) => touch === byTouch), [{ width, height }] = sizes;
    const game = await openGame({ width, height, ...(byTouch ? { hasTouch: true, isMobile: true } : {}) });
    let page;
    for (const size of sizes) await check(`all eight screens fit ${size.width} by ${size.height}${byTouch ? ' by touch' : ''}`, async () => {
      if (!page) {
        page = await openTest(game);
        await showTitle(game, page);
      }
      await page.setViewportSize({ width: size.width, height: size.height });
      const faults = [];
      for (const name of SCREENS) {
        await page.evaluate(goTo, name);
        const measure = async (when) => faults.push(...(await page.evaluate(faultsOf, name)).map((fault) => `${name}${when}: ${fault}`));
        if (name !== 'paused' && name !== 'map') await measure(' at once');
        await page.waitForTimeout(250); // words fade in
        await measure('');
        if (name === 'paused' || name === 'map') continue;
        const wide = await page.addStyleTag({ content: '.hud * { letter-spacing: 0.05em; }' }); // as on a machine with a wider typeface
        await measure(' in wider letters');
        await wide.evaluate((node) => node.remove());
      }
      expect(!faults.length, faults.slice(0, 8).join('; '));
    });
    await game.close();
  }
  const game = await openGame({ width: 480, height: 300 });
  await check('in the smallest window the map moves by mouse, its page scrolls apart, and Esc leads back', async () => {
    const page = await openTest(game), box = (name) => page.locator(name).boundingBox();
    await showTitle(game, page);
    await page.evaluate(goTo, 'Lake Run');
    await page.evaluate(goTo, 'map');
    const look = () => page.evaluate(() => {
      const { toScreen } = window.__game.screen.worldMap, a = toScreen(0, 0), b = toScreen(100, 0);
      return { x: a.u, wide: b.u - a.u, scroll: document.querySelector('.map-scroll').scrollTop };
    });
    const land = await box('.map-view'), side = await box('.map-scroll'), first = await look();
    await page.mouse.move(land.x + 140, land.y + 120);
    await page.mouse.wheel(0, -200);
    await page.waitForTimeout(100);
    const near = await look();
    await page.mouse.down();
    await page.mouse.move(land.x + 100, land.y + 110, { steps: 3 });
    await page.mouse.up();
    const moved = await look();
    await page.mouse.move(side.x + 40, side.y + 60);
    await page.mouse.wheel(0, 120);
    await page.waitForTimeout(200);
    const rolled = await look();
    await page.keyboard.press('KeyK');
    const legend = await page.evaluate(() => document.querySelector('.map-key h3').getBoundingClientRect().top - document.querySelector('.map-scroll').getBoundingClientRect().top);
    await page.keyboard.press('Escape');
    await page.evaluate(() => window.__game.loop.frame(1 / 30));
    const state = await page.evaluate(() => document.body.dataset.state);
    const seen = { zoomed: near.wide > first.wide * 1.1, dragged: Math.abs(moved.x - near.x) > 25, scrolled: rolled.scroll > 40 && rolled.wide === moved.wide, legend: legend >= -1 && legend < 60, state };
    expect(Object.values(seen).every(Boolean) && state === 'playing', JSON.stringify(seen));
  });
  await game.close();
}
