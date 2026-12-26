// Everything with a symbol or a name on the world map, the most important on
// top. From afar that is five regions, the relays and cores, you and your
// goal; the rest stays small and gets its name once you are close.
import { clamp, TAU } from '../core/math.js';
import { createLabelRoom } from './labelRoom.js';
import { drawArrow, drawLabel, drawLandmark, drawSkiff, drawTag, drawWaypoint } from './mapSymbols.js';
import { NAME_FILL, NAME_INK, regionLooks } from './regionLooks.js';

// Radii in pixels on a map 720 pixels tall that shows the whole land.
const SIZE = { player: 19, goal: 18, relay: 14, core: 10.5, landmark: 11, find: 8.5, skiff: 7, pin: 11 };
const RINGS = 9, RING_STEP = 16, BEARINGS = 12; // how far, in pixels, a region's name may step aside

export function createMapPlaces({ regions, regionField, heightField, landmarks, journey, colors, vehicleColors, questLayer, font }) {
  const bySize = [...regions].sort((a, b) => a.radius - b.radius); // the smallest has the least choice
  const isRegion = ({ name }) => regions.some((region) => region.name === name);

  /** Draws it all; `place` and `toWorld` turn world into screen and back, `covered` are the boxes that buttons and hints lie over. */
  function draw(context, { place, toWorld, detail, width, height, scene, isClose, covered }) {
    const unit = Math.max(0.72, detail / 1.11), size = (name) => SIZE[name] * unit, room = createLabelRoom(context, width, height), named = [];
    for (const { x, y, w, h } of covered) room.take(x, y, w, h);

    function reserveRoads(wide) {
      for (const { samples } of heightField.roads) {
        let last = null;
        for (const sample of samples) {
          const at = place(sample.x, sample.z);
          if (last && Math.hypot(at.x - last.x, at.y - last.y) < wide) continue;
          room.takeRoad(at.x, at.y, wide);
          last = at;
        }
      }
    }

    /**
     * A region's name stands on its own land, clear of symbols and roads, as near as can be to its usual spot, and
     * shrinks a little before it gives up. From afar it may then step just off its land; close up it rather crosses a road.
     */
    function nameRegion({ id, name, centre }) {
      const home = place(...regionLooks[id].name), middle = place(...centre), lines = name.toUpperCase().split(' ');
      const near = ({ x, y }, rings) => {
        const spots = [{ x, y }];
        for (let index = 0; index < rings * BEARINGS; index++) {
          const angle = (index / BEARINGS) * TAU, away = (1 + Math.floor(index / BEARINGS)) * RING_STEP * unit;
          spots.push({ x: x + Math.cos(angle) * away, y: y + Math.sin(angle) * away });
        }
        return spots;
      };
      const isHome = (x, y) => { const { x: east, z } = toWorld(x, y); return regionField.regionAt(east, z).id === id; };
      const third = (Math.max(...lines.map((words) => words.length)) * clamp(31 * detail, narrowest, 40)) / 5; // most of the name lies on the land
      const own = [...near(home, RINGS), ...near(middle, RINGS)].filter(({ x, y }) => isHome(x, y) && isHome(x - third, y) && isHome(x + third, y)), tries = [[own, 1], [own, 0.82]];
      if (!isClose) tries.push([near(home, 4), 1]);
      tries.push([own, 1, true], [own, 0.82, true]);
      if (!isClose) tries.push([near(home, RINGS), 0.82], [near(home, RINGS), 0.82, true]); // rather off its land than not named
      for (const [spots, scale, mayCross] of tries) {
        const pixels = clamp(31 * detail, narrowest, 40) * scale, line = pixels * 0.98;
        context.font = `800 ${pixels}px ${font}`;
        const wide = Math.max(...lines.map((words) => context.measureText(words).width)) + 10, at = room.settle(spots, wide, lines.length * line + 4, mayCross);
        if (!at) continue;
        lines.forEach((words, index) => drawLabel(context, words, at.x, at.y + (index - (lines.length - 1) / 2) * line, context.font, NAME_FILL, NAME_INK, pixels * 0.24));
        return;
      }
    }

    const aim = scene && questLayer.goal();
    if (scene) questLayer.drawWay(context, place, scene.player, 5 * unit);
    questLayer.drawFinds(context, place, size('find'), isClose);
    questLayer.drawRaces(context, place, size('find'));
    if (isClose) for (const { name, points } of questLayer.openRoads()) { const { x, z } = points[Math.round(points.length * 0.4)], at = place(x, z); named.push([name, at.x, at.y, 6]); }
    for (const mark of landmarks) {
      const { x, y } = place(mark.x, mark.z), found = journey.discovered.has(mark.id), relay = questLayer.isRelay(mark);
      const radius = relay ? size('relay') : size('landmark') * (found ? 1 : 0.8);
      if (!relay) drawLandmark(context, x, y, radius, mark, found, colors);
      room.take(x, y, radius * 2);
      const isChosen = journey.waypoint?.x === mark.x && journey.waypoint.z === mark.z;
      if ((isClose || isChosen) && (found || relay) && !isRegion(mark)) named.push([mark.name, x, y, radius]);
    }
    questLayer.drawCores(context, place, size('core'));
    for (const { name, x: east, z } of questLayer.cores()) {
      const { x, y } = place(east, z);
      room.take(x, y, size('core') * 2);
      if (isClose && name !== aim?.name) named.push([name, x, y, size('core')]);
    }
    for (const mark of landmarks) {
      const { x, y } = place(mark.x, mark.z);
      questLayer.drawMark(context, x, y, size('relay'), mark);
    }

    if (journey.waypoint) {
      const { x, y } = place(journey.waypoint.x, journey.waypoint.z);
      drawWaypoint(context, x, y, size('pin'), colors.waypoint, colors.paper);
      room.take(x, y - size('pin'), size('pin') * 2);
    }
    const narrowest = Math.min(width, height) < 340 ? 13 : 17; // a very small map still names all five regions
    const nameGoal = [];
    if (scene) {
      const { player, skiff, riding } = scene, you = place(player.x, player.z), boat = place(skiff.x, skiff.z);
      if (!riding) drawSkiff(context, boat.x, boat.y, size('skiff'), skiff.yaw, vehicleColors.trim, colors.ink);
      const goal = questLayer.drawGoal(context, place, size('goal'), 1.1);
      drawArrow(context, you.x, you.y, size('player'), player.yaw, colors.player, '#fff');
      room.take(you.x, you.y, size('player') * 2.2);
      if (goal) {
        room.take(goal.x, goal.y, size('goal') * 2);
        const pixels = clamp(21 * unit, 14, 26), label = `800 ${pixels}px ${font}`;
        if (goal.name) nameGoal.push(() => room.write(goal.name, goal.x, goal.y, size('goal'), pixels, label, (words, x, y) => drawTag(context, words, x, y, pixels, label, colors.goal, colors.plate)));
      }
    }
    reserveRoads(10 * unit);
    // The goal's name comes first, but on a very small map it can stand anywhere and a region cannot.
    const inOrder = [nameGoal, bySize.map((region) => () => nameRegion(region))];
    for (const write of (narrowest < 17 ? inOrder.reverse() : inOrder).flat()) write();

    const pixels = clamp(18 * unit, 13, 22), label = `700 ${pixels}px ${font}`;
    for (const [name, x, y, radius] of named) room.write(name, x, y, radius, pixels, label, (words, u, v) => drawLabel(context, words, u, v, label, colors.ink, colors.paper));
  }

  return { draw };
}
