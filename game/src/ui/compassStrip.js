// The compass along the top edge: eight bearings, where the quest points and
// your own marker. Landmarks stay on the maps, so this never gets crowded.
import { TAU, wrapAngle, yawTowards } from '../core/math.js';
import { drawWaypoint } from '../map/mapSymbols.js';
import { drawTarget } from '../map/questSymbols.js';

const SPAN = Math.PI * 0.9; // how much of the circle the strip shows
const TICKS = 24, LINE = 12, POINTERS = 36;
const NORTH = '#ffc867';

export function createCompassStrip(canvas, { journey, colors, text, font }) {
  const context = canvas.getContext('2d');

  function update(position, viewYaw, target) {
    const ratio = Math.min(devicePixelRatio || 1, 2), width = canvas.clientWidth, height = canvas.clientHeight;
    if (!width) return;
    if (canvas.width !== Math.round(width * ratio)) {
      canvas.width = Math.round(width * ratio);
      canvas.height = Math.round(height * ratio);
    }
    context.setTransform(ratio, 0, 0, ratio, 0, 0);
    context.clearRect(0, 0, width, height);
    // Turning left (positive yaw) moves everything on the strip to the right.
    const across = (yaw) => width / 2 - (wrapAngle(yaw - viewYaw) / SPAN) * width;
    const fade = (x) => Math.max(0, 1 - Math.pow(Math.abs(x / width - 0.5) * 2, 4));

    context.textAlign = 'center';
    context.textBaseline = 'middle';
    context.shadowColor = 'rgba(16, 30, 38, 0.9)';
    context.shadowBlur = 5;
    for (let i = 0; i < TICKS; i++) {
      const x = across(-(i / TICKS) * TAU);
      if (x < 0 || x > width) continue;
      context.globalAlpha = fade(x);
      context.fillStyle = i === 0 ? NORTH : colors.paper;
      if (i % 3 === 0) {
        const main = i % 6 === 0;
        context.font = `${main ? 750 : 600} ${main ? 17 : 12}px ${font}`;
        context.fillText(text.compass[i / 3], x, LINE);
      } else {
        context.globalAlpha *= 0.6;
        context.fillRect(x - 0.75, LINE - 3, 1.5, 6);
      }
    }

    // What you are heading for never leaves the strip; it waits at the edge.
    const pointer = (point, draw) => {
      const dx = point.x - position.x, dz = point.z - position.z;
      if (Math.hypot(dx, dz) < 12) return;
      draw(Math.min(width - 12, Math.max(12, across(yawTowards(dx, dz)))));
    };
    context.globalAlpha = 1;
    context.shadowBlur = 0;
    if (journey.waypoint) pointer(journey.waypoint, (x) => drawWaypoint(context, x, POINTERS + 2, 8, colors.waypoint, colors.paper));
    if (target) pointer(target, (x) => drawTarget(context, x, POINTERS - 4, 6));
  }

  return { update };
}
