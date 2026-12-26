// What the signs on the world map mean, how to move it, and every key of the
// game. It lies under the counts on the page beside the map, which scrolls by
// itself; the button, K or a gamepad's A goes there and back.
import { element } from '../ui/element.js';
import { drawArrow, drawSkiff, drawWaypoint } from './mapSymbols.js';
import { keyDrawings } from './questLayer.js';
import { drawSample } from './sample.js';

function drawDot(pen, x, y, color) {
  pen.beginPath();
  pen.arc(x, y, 2.6, 0, Math.PI * 2);
  pen.fillStyle = color;
  pen.fill();
}

export function createMapKey(panel, { colors, vehicleColors, questLayer, text }) {
  const button = panel.querySelector('.map-more'), page = panel.querySelector('.map-scroll'), sheet = panel.querySelector('.map-key');
  const drawings = {
    ...keyDrawings,
    you: (pen, x, y) => drawArrow(pen, x, y, 9, 0, colors.player, colors.paper),
    skiff: (pen, x, y) => drawSkiff(pen, x, y, 7, 0, vehicleColors.trim, colors.ink),
    marker: (pen, x, y) => drawWaypoint(pen, x, y + 9, 9, colors.waypoint, colors.paper),
    bearing: (pen, x, y) => [-8, 0, 8].forEach((step) => drawDot(pen, x + step, y, colors.goal)),
    road: (pen, x, y) => [[6, colors.roadEdge], [3.4, colors.road]].forEach(([wide, tone]) => {
      Object.assign(pen, { lineWidth: wide, strokeStyle: tone, lineCap: 'round' });
      pen.beginPath();
      pen.moveTo(x - 8, y + 3);
      pen.lineTo(x + 8, y - 3);
      pen.stroke();
    }),
  };
  const winds = [];
  const title = element('h3', '', sheet, text.mapLegend), { bearing, road } = text.progress;
  for (const [name, words] of Object.entries({ ...text.mapKey, bearing, road })) {
    if (['wonder', 'woken'].includes(name) && !questLayer.hasWonders) continue;
    const row = element('div', '', sheet);
    if (name === 'steady' || name === 'quick') winds.push(row);
    drawSample(row, 24, drawings[name]);
    element('span', '', row, words);
  }
  element('p', '', sheet, text.mapWinds);
  const hints = [panel.querySelector('.map-hint'), element('p', '', sheet)];
  const keys = element('dl', 'map-keys', sheet);
  element('h3', '', keys, text.mapKeys);
  for (const [key, meaning] of text.controls) {
    const row = element('div', '', keys);
    element('kbd', '', element('dt', '', row), key);
    element('dd', '', row, meaning);
  }
  const label = element('span', '', button);
  element('kbd', '', button, 'K');

  const legendAt = () => Math.min(title.getBoundingClientRect().top - page.getBoundingClientRect().top + page.scrollTop, page.scrollHeight - page.clientHeight);
  const isThere = () => page.scrollTop > 0 && page.scrollTop >= legendAt() - 2;
  const tell = () => {
    button.hidden = page.scrollHeight <= page.clientHeight + 1; // nothing to scroll to
    label.textContent = isThere() ? text.mapLess : text.mapMore;
  };
  const turn = () => { page.scrollTop = isThere() ? 0 : legendAt(); tell(); };

  /** Called when the map opens: a tablet may have been touched since the last time. */
  function open() {
    const words = document.body.classList.contains('touch') ? text.mapHintTouch : text.mapHint;
    for (const sign of winds) sign.hidden = !questLayer.openRoads().length; // no sign for what is not on the map
    for (const hint of hints) hint.textContent = words;
    page.scrollTop = 0;
    button.hidden = false;
    tell();
  }
  button.addEventListener('click', turn);
  page.addEventListener('scroll', tell);
  addEventListener('resize', () => { if (!panel.hidden) tell(); });
  addEventListener('keydown', ({ code, repeat }) => { if (code === 'KeyK' && !repeat && !panel.hidden) turn(); });
  return { open };
}
