// What the signs on the world map mean and how to move it. Folded away until
// the button, K or a gamepad's A asks for it, so the land stays
// in view; only the signs that matter most are always beside the map.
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
  const button = panel.querySelector('.map-more'), sheet = panel.querySelector('.map-key');
  const drawings = {
    ...keyDrawings,
    you: (pen, x, y) => drawArrow(pen, x, y, 9, 0, colors.player, colors.paper),
    skiff: (pen, x, y) => drawSkiff(pen, x, y, 7, 0, vehicleColors.trim, colors.ink),
    marker: (pen, x, y) => drawWaypoint(pen, x, y + 9, 9, colors.waypoint, colors.paper),
  };
  for (const [name, words] of Object.entries(text.mapKey)) {
    if (['wonder', 'woken'].includes(name) && !questLayer.hasWonders) continue;
    const row = element('div', '', sheet);
    drawSample(row, 24, drawings[name]);
    element('span', '', row, words);
  }
  const hints = [panel.querySelector('.map-hint'), element('p', '', sheet)], brief = panel.querySelector('.map-brief');
  const dots = (pen, x, y) => [-8, 0, 8].forEach((step) => drawDot(pen, x + step, y, colors.goal));
  const road = (pen, x, y) => [[6, colors.roadEdge], [3.4, colors.road]].forEach(([wide, tone]) => {
    Object.assign(pen, { lineWidth: wide, strokeStyle: tone, lineCap: 'round' });
    pen.beginPath();
    pen.moveTo(x - 8, y + 3);
    pen.lineTo(x + 8, y - 3);
    pen.stroke();
  });
  const winds = [];
  for (const [drawSign, words, kind] of [[drawings.you, text.mapKey.you], [drawings.goal, text.mapKey.goal], [dots, text.progress.bearing], [road, text.progress.road], [drawings.steady, text.mapKey.steady, 'steady'], [drawings.quick, text.mapKey.quick, 'quick']]) {
    const sign = element('div', '', brief);
    if (kind) winds.push(sign);
    drawSample(sign, 24, drawSign);
    element('span', '', sign, words);
  }
  const label = element('span', '', button);
  element('kbd', '', button, 'K');

  function fold(isFolded) {
    sheet.hidden = isFolded;
    button.setAttribute('aria-expanded', String(!isFolded));
    label.textContent = isFolded ? text.mapMore : text.mapLess;
  }
  /** Called when the map opens: a tablet may have been touched since the last time. */
  function tellHow() {
    const words = document.body.classList.contains('touch') ? text.mapHintTouch : text.mapHint;
    for (const sign of winds) sign.hidden = !questLayer.openRoads().length; // no sign for what is not on the map
    for (const hint of hints) hint.textContent = words;
  }
  button.addEventListener('click', () => fold(!sheet.hidden));
  addEventListener('keydown', ({ code, repeat }) => { if (code === 'KeyK' && !repeat && !panel.hidden) fold(!sheet.hidden); });
  fold(true);
  return { tellHow };
}
