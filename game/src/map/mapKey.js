// What the signs on the world map mean and how to move it. Folded away until
// the button, K or a gamepad's A asks for it, so the land stays in view.
import { element } from '../ui/element.js';
import { drawArrow, drawSkiff, drawWaypoint } from './mapSymbols.js';
import { keyDrawings } from './questLayer.js';
import { drawSample } from './sample.js';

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
  const hint = element('p', '', sheet);
  element('kbd', '', button, 'K');
  const label = element('span', '', button);

  function fold(isFolded) {
    sheet.hidden = isFolded;
    button.setAttribute('aria-expanded', String(!isFolded));
    label.textContent = isFolded ? text.mapMore : text.mapLess;
    hint.textContent = document.body.classList.contains('touch') ? text.mapHintTouch : text.mapHint;
  }
  button.addEventListener('click', () => fold(!sheet.hidden));
  addEventListener('keydown', ({ code, repeat }) => { if (code === 'KeyK' && !repeat && !panel.hidden) fold(!sheet.hidden); });
  fold(true);
}
