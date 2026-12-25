// The round north-up minimap in the corner. Far landmarks sit on its rim.
import { MAP_PIXELS } from './mapImage.js';
import { worldToMap } from './mapProjection.js';
import { drawArrow, drawLandmark, drawSkiff, drawWaypoint } from './mapSymbols.js';

const TAU = Math.PI * 2;

export function createMiniMap(canvas, { size, image, landmarks, journey, colors, vehicleColors }) {
  const context = canvas.getContext('2d');
  let reach = 260; // metres from the middle to the rim

  function update({ player, skiff, riding }) {
    const ratio = Math.min(devicePixelRatio || 1, 2), width = canvas.clientWidth;
    if (!width) return;
    const wanted = Math.round(width * ratio);
    if (canvas.width !== wanted) canvas.width = canvas.height = wanted;
    const middle = width / 2, rim = middle - 13;
    reach += ((riding ? 420 : 260) - reach) * 0.05;
    context.setTransform(ratio, 0, 0, ratio, 0, 0);
    context.clearRect(0, 0, width, width);
    context.save();
    context.beginPath();
    context.arc(middle, middle, middle - 3, 0, TAU);
    context.fillStyle = colors.deep;
    context.fill();
    context.clip();
    const { u, v } = worldToMap(player.x, player.z, size, MAP_PIXELS);
    const scale = middle / ((reach / size) * MAP_PIXELS);
    context.drawImage(image, middle - u * scale, middle - v * scale, MAP_PIXELS * scale, MAP_PIXELS * scale);
    context.restore();
    context.lineWidth = 3;
    context.strokeStyle = colors.paper;
    context.beginPath();
    context.arc(middle, middle, middle - 2.5, 0, TAU);
    context.stroke();

    // Points beyond the edge slide along the rim, so they still show the way.
    const place = (x, z) => {
      const dx = ((x - player.x) / reach) * middle, dy = ((z - player.z) / reach) * middle, length = Math.hypot(dx, dy) || 1;
      const kept = Math.min(1, rim / length);
      return { x: middle + dx * kept, y: middle + dy * kept, outside: length > rim };
    };
    for (const mark of landmarks) {
      const at = place(mark.x, mark.z), found = journey.discovered.has(mark.id);
      if (at.outside && Math.hypot(mark.x - player.x, mark.z - player.z) > 1000) continue;
      drawLandmark(context, at.x, at.y, at.outside ? 7 : 10, mark, found, colors);
    }
    if (!riding) {
      const at = place(skiff.x, skiff.z);
      if (!at.outside) drawSkiff(context, at.x, at.y, 6, skiff.yaw, vehicleColors.trim, colors.ink);
    }
    if (journey.waypoint) {
      const at = place(journey.waypoint.x, journey.waypoint.z);
      drawWaypoint(context, at.x, at.y + 5, 9, colors.waypoint, colors.paper);
    }
    drawArrow(context, middle, middle, 9, player.yaw, colors.player, colors.paper);
  }

  return { update };
}
