import { element } from '../ui/element.js';

/** A small canvas inside `parent` holding one map symbol, sharp on dense screens. */
export function drawSample(parent, pixels, draw) {
  const canvas = element('canvas', '', parent), pen = canvas.getContext('2d');
  canvas.width = canvas.height = pixels * 2;
  canvas.style.width = canvas.style.height = `${pixels}px`;
  pen.scale(2, 2);
  draw(pen, pixels / 2, pixels / 2);
}
