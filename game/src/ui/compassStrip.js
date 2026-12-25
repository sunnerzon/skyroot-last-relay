// The compass along the top edge: bearings, nearby landmarks and the marker.
import { TAU, wrapAngle, yawTowards } from '../core/math.js';
import { drawLandmark, drawWaypoint } from '../map/mapSymbols.js';

const SPAN = Math.PI * 0.95; // how much of the circle the strip shows
const SIGHT = 1500; // metres at which an undiscovered landmark appears

export function createCompassStrip(canvas, { landmarks, journey, colors, text, font }) {
  const context = canvas.getContext('2d');

  function update(position, viewYaw) {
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
    const base = 21;

    context.lineCap = 'round';
    context.textAlign = 'center';
    context.textBaseline = 'middle';
    context.shadowColor = 'rgba(20, 24, 34, 0.75)';
    context.shadowBlur = 5;
    for (let i = 0; i < 24; i++) {
      const x = across(-(i / 24) * TAU);
      if (x < 0 || x > width) continue;
      context.globalAlpha = fade(x);
      if (i % 3 === 0) {
        const main = i % 6 === 0;
        context.font = `${main ? 700 : 600} ${main ? 17 : 12}px ${font}`;
        context.fillStyle = i === 0 ? colors.waypoint : '#fffaf0';
        context.fillText(text.compass[i / 3], x, base - 9);
      } else {
        context.fillStyle = '#fffaf0';
        context.fillRect(x - 0.75, base - 13, 1.5, 8);
      }
    }
    context.shadowBlur = 0;

    const point = (x, z) => ({ at: across(yawTowards(x - position.x, z - position.z)), distance: Math.hypot(x - position.x, z - position.z) });
    const showDistance = (at, distance) => {
      context.font = `600 11px ${font}`;
      context.fillStyle = '#fffaf0';
      context.shadowBlur = 4;
      context.fillText(distance < 1000 ? `${Math.round(distance / 10) * 10} m` : `${(distance / 1000).toFixed(1)} km`, at, base + 34);
      context.shadowBlur = 0;
    };
    let nearest = null;
    for (const mark of landmarks) {
      const { at, distance } = point(mark.x, mark.z), found = journey.discovered.has(mark.id);
      if (at < 8 || at > width - 8 || (!found && distance > SIGHT) || distance < 25) continue;
      context.globalAlpha = fade(at) * (found ? 0.75 : 1);
      drawLandmark(context, at, base + 13, 10, mark, found, colors);
      if (!found && (!nearest || distance < nearest.distance)) nearest = { at, distance };
    }
    if (nearest) {
      context.globalAlpha = fade(nearest.at);
      showDistance(nearest.at, nearest.distance);
    }
    if (journey.waypoint) {
      const { at, distance } = point(journey.waypoint.x, journey.waypoint.z);
      const kept = Math.min(width - 12, Math.max(12, at));
      context.globalAlpha = 1;
      drawWaypoint(context, kept, base + 22, 9, colors.waypoint, colors.paper);
      showDistance(kept, distance);
    }
    context.globalAlpha = 1;
  }

  return { update };
}
