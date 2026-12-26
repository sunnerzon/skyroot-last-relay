// The round north-up minimap in the corner. Relays and the goal sit on its
// rim when they are far away.
import { MAP_PIXELS } from './mapImage.js';
import { worldToMap } from './mapProjection.js';
import { drawArrow, drawLabel, drawLandmark, drawSkiff, drawWaypoint } from './mapSymbols.js';

const TAU = Math.PI * 2;

export function createMiniMap(canvas, { size, image, landmarks, journey, colors, vehicleColors, questLayer, north }) {
  const context = canvas.getContext('2d');
  let reach = 260; // metres from the middle to the rim

  function update({ player, skiff, riding }) {
    const ratio = Math.min(devicePixelRatio || 1, 2), width = canvas.clientWidth;
    if (!width) return;
    const wanted = Math.round(width * ratio);
    if (canvas.width !== wanted) canvas.width = canvas.height = wanted;
    const middle = width / 2, unit = Math.min(1, Math.max(0.62, width / 144)), rim = middle - 13 * unit;
    reach += ((questLayer.isRacing() ? 165 : questLayer.isTurning() ? 980 : riding ? 420 : 260) - reach) * 0.05;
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
    questLayer.drawLinks(context, (x, z) => ({ x: middle + ((x - player.x) / reach) * middle, y: middle + ((z - player.z) / reach) * middle }), questLayer.isTurning() ? 2.4 : 1.7);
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
    const racing = questLayer.isRacing() || questLayer.isTurning(); // only what the race or the winds need
    for (const mark of landmarks) {
      const at = place(mark.x, mark.z), radius = (at.outside ? 9 : 13) * unit;
      if (questLayer.drawMark(context, at.x, at.y, radius, mark)) continue;
      if (!at.outside && !racing) drawLandmark(context, at.x, at.y, radius, mark, journey.discovered.has(mark.id), colors);
    }
    const drawRaces = () => questLayer.drawRaces(context, (x, z) => { const at = place(x, z); return at.outside ? { x: -99, y: -99 } : at; }, questLayer.isRacing() ? width * 0.07 : 9 * unit);
    if (!racing) drawRaces();
    if (!riding) {
      const at = place(skiff.x, skiff.z);
      if (!at.outside) drawSkiff(context, at.x, at.y, 6 * unit, skiff.yaw, vehicleColors.trim, colors.ink);
    }
    if (journey.waypoint && !racing) {
      const at = place(journey.waypoint.x, journey.waypoint.z);
      drawWaypoint(context, at.x, at.y + 5, 9 * unit, colors.waypoint, colors.paper);
    }
    if (questLayer.isRacing()) drawRaces(); // the gates still to come lie over everything but you
    else questLayer.drawGoal(context, place, 12 * unit);
    drawLabel(context, north, middle, 11 * unit, `700 ${12 * unit}px sans-serif`, colors.ink, colors.paper);
    drawArrow(context, middle, middle, 13 * unit, player.yaw, colors.player, colors.paper);
  }

  return { update };
}
