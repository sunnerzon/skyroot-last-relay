// Small drawings for the things of the quest. Shape alone tells a lit relay
// from a dark one, so the maps never rely on colour.
import { quest } from '../theme/quest.js';

const TAU = Math.PI * 2, INK = '#172a32', PAPER = '#efe3c6';
const GOLD = quest.colors.amber, PALE = '#dffaf4', DONE = '#9fe0a0', BLOOM = '#ff9ec4';

function outline(context, points) {
  context.beginPath();
  points.forEach(([x, y], index) => (index ? context.lineTo(x, y) : context.moveTo(x, y)));
  context.closePath();
}
function paint(context, fill, edge, width) {
  context.lineJoin = 'round';
  context.lineWidth = width;
  context.strokeStyle = edge;
  context.stroke();
  context.fillStyle = fill;
  context.fill();
}
const diamond = (x, y, wide, tall) => [[x, y - tall], [x + wide, y], [x, y + tall], [x - wide, y]];

function rays(context, x, y, from, to, count) {
  context.beginPath();
  for (let index = 0; index < count; index++) {
    const angle = (index / count) * TAU, dx = Math.cos(angle), dy = Math.sin(angle);
    context.moveTo(x + dx * from, y + dy * from);
    context.lineTo(x + dx * to, y + dy * to);
  }
  context.lineCap = 'round';
  context.stroke();
}

/** Where the quest points now. */
export function drawTarget(context, x, y, radius) {
  outline(context, diamond(x, y, radius * 0.82, radius));
  paint(context, GOLD, INK, radius * 0.42);
  paint(context, GOLD, '#fff', radius * 0.16);
}

/** A relay: a hollow tower while dark, a filled one with rays once lit. */
export function drawRelay(context, x, y, radius, lit) {
  if (lit) {
    context.strokeStyle = INK;
    context.lineWidth = radius * 0.42;
    rays(context, x, y, radius * 0.9, radius * 1.32, 8);
    context.strokeStyle = GOLD;
    context.lineWidth = radius * 0.2;
    rays(context, x, y, radius * 0.9, radius * 1.32, 8);
  }
  context.beginPath();
  context.arc(x, y, radius, 0, TAU);
  paint(context, lit ? GOLD : PAPER, INK, Math.max(1.5, radius * 0.24));
  const s = radius / 10;
  outline(context, [[x - 4 * s, y + 6 * s], [x - 2 * s, y - s], [x + 2 * s, y - s], [x + 4 * s, y + 6 * s]]);
  paint(context, lit ? INK : PAPER, INK, 1.4 * s);
  outline(context, diamond(x, y - 4.2 * s, 2.3 * s, 3 * s));
  paint(context, lit ? INK : PAPER, INK, 1.4 * s);
}

/** A Sun Core: a small sun, or a tick in a plain disc once it is won. */
export function drawCore(context, x, y, radius, won = false) {
  if (!won) {
    context.strokeStyle = INK;
    context.lineWidth = radius * 0.42;
    rays(context, x, y, radius * 0.7, radius * 1.16, 8);
    context.strokeStyle = GOLD;
    context.lineWidth = radius * 0.18;
    rays(context, x, y, radius * 0.7, radius * 1.16, 8);
  }
  context.beginPath();
  context.arc(x, y, radius * 0.68, 0, TAU);
  paint(context, won ? DONE : GOLD, INK, Math.max(2, radius * 0.24));
  if (won) drawTick(context, x, y, radius * 0.4);
}

export function drawTick(context, x, y, radius, color = INK) {
  context.beginPath();
  context.moveTo(x - radius, y);
  context.lineTo(x - radius * 0.25, y + radius * 0.75);
  context.lineTo(x + radius, y - radius * 0.7);
  context.lineCap = context.lineJoin = 'round';
  context.lineWidth = radius * 0.5;
  context.strokeStyle = color;
  context.stroke();
}

export function drawShard(context, x, y, radius) {
  outline(context, diamond(x, y, radius * 0.45, radius));
  paint(context, PALE, INK, Math.max(1.6, radius * 0.24));
}

/** A wayside wonder: a question while it sleeps, a flower of light once awake. */
export function drawWonder(context, x, y, radius, found) {
  context.beginPath();
  if (found) {
    for (let step = 0; step <= 40; step++) {
      const angle = (step / 40) * TAU, reach = radius * (0.78 + 0.3 * Math.cos(angle * 5));
      context.lineTo(x + Math.sin(angle) * reach, y - Math.cos(angle) * reach);
    }
  } else context.arc(x, y, radius * 0.86, 0, TAU);
  context.closePath();
  paint(context, found ? BLOOM : PAPER, INK, Math.max(1.6, radius * 0.24));
  context.fillStyle = INK;
  if (found) {
    context.beginPath();
    context.arc(x, y, radius * 0.24, 0, TAU);
    context.fill();
    return;
  }
  context.font = `800 ${radius * 1.3}px sans-serif`;
  context.textAlign = 'center';
  context.textBaseline = 'middle';
  context.fillText('?', x, y + radius * 0.08);
}
