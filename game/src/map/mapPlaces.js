// Everything with a symbol or a name on the world map, the most important on
// top. From afar that is five regions, three relays, you and your goal; the
// rest gets its full symbol and its name once you are close.
import { clamp } from '../core/math.js';
import { createLabelRoom } from './labelRoom.js';
import { drawArrow, drawLabel, drawLandmark, drawSkiff, drawTag, drawWaypoint } from './mapSymbols.js';
import { NAME_INK, regionLooks } from './regionLooks.js';

export function createMapPlaces({ regions, landmarks, journey, colors, vehicleColors, questLayer, text, font }) {
  function draw(context, { place, detail, width, height, scene, isClose }) {
    const room = createLabelRoom(context, width, height), radius = 19 * detail, named = [];
    const relaySize = isClose ? radius : radius * 1.35, letters = clamp(17 * detail, 12, 20), big = clamp(25 * detail, 14, 30);

    function nameRegion({ id, name }) {
      const at = place(...regionLooks[id].name), lines = name.toUpperCase().split(' ');
      const pixels = Math.min(clamp(43 * detail, 18, 50), width / 19);
      context.font = `800 ${pixels}px ${font}`;
      lines.forEach((line, index) => {
        const y = at.y + (index - (lines.length - 1) / 2) * pixels * 0.95;
        const { width: long } = context.measureText(line), edge = long / 2 + 8;
        const x = at.x > 0 && at.x < width ? clamp(at.x, edge, width - edge) : at.x;
        room.take(x, y, long, pixels);
        drawLabel(context, line, x, y, context.font, NAME_INK, colors.paper, pixels * 0.24);
      });
    }

    if (scene) questLayer.drawWay(context, place, scene.player, (isClose ? 4 : 6) * detail);
    questLayer.drawFinds(context, place, radius, isClose);
    for (const mark of landmarks) {
      const { x, y } = place(mark.x, mark.z), found = journey.discovered.has(mark.id), relay = questLayer.isRelay(mark);
      const wide = relay ? relaySize : radius * (isClose ? 1 : 0.72) * (found ? 1 : 0.86);
      if (!relay) drawLandmark(context, x, y, wide, mark, found, colors);
      room.take(x, y, wide * 2);
      if ((found || relay) && !regions.some((region) => region.name === mark.name)) named.push([mark.name, x, y]);
    }
    for (const mark of landmarks) {
      const { x, y } = place(mark.x, mark.z);
      questLayer.drawMark(context, x, y, relaySize, mark);
    }
    if (isClose) {
      questLayer.drawCores(context, place, radius);
      for (const core of questLayer.cores()) {
        const { x, y } = place(core.x, core.z);
        room.take(x, y, radius * 2);
        named.push([core.name, x, y]);
      }
    } else questLayer.drawBadges(context, place, relaySize);
    regions.forEach(nameRegion);

    if (journey.waypoint) {
      const { x, y } = place(journey.waypoint.x, journey.waypoint.z);
      drawWaypoint(context, x, y, radius * 0.85, colors.waypoint, colors.paper);
    }
    if (scene) {
      const { player, skiff, riding } = scene, you = place(player.x, player.z), boat = place(skiff.x, skiff.z);
      if (!riding) drawSkiff(context, boat.x, boat.y, radius * 0.6, skiff.yaw, vehicleColors.trim, colors.ink);
      const goal = questLayer.drawGoal(context, place, radius * (isClose ? 0.95 : 1.3), 1.3);
      const size = radius * (isClose ? 1.15 : 1.5);
      drawArrow(context, you.x, you.y, size, player.yaw, colors.player, '#fff');
      room.take(you.x, you.y, size * 2);
      if (goal) room.take(goal.x, goal.y, radius * 2.6);
      const tag = (color, plate) => (words, x, y) => drawTag(context, words, x, y, big, `800 ${big}px ${font}`, color, plate);
      if (goal?.name) room.write(goal.name, goal.x, goal.y, radius * 1.3, big, `800 ${big}px ${font}`, tag(colors.goal, colors.plate));
      room.write(text.mapKey.you, you.x, you.y, size, big, `800 ${big}px ${font}`, tag('#fff', colors.player));
    }
    if (!isClose) return;
    const label = `700 ${letters}px ${font}`;
    for (const [name, x, y] of named) room.write(name, x, y, radius, letters, label, (words, u, v) => drawLabel(context, words, u, v, label, colors.ink, colors.paper));
  }

  return { draw };
}
