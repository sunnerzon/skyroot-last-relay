// The full-screen world map: pan, zoom, regions, landmarks, the quest, and a
// marker of your own.
import { clamp } from '../core/math.js';
import { element } from '../ui/element.js';
import { COVER_COLOR, COVER_OPACITY } from './exploredArea.js';
import { createLabelRoom } from './labelRoom.js';
import { drawRoads, MAP_PIXELS, ROAD_PIXELS } from './mapImage.js';
import { keyDrawings } from './questLayer.js';
import { NAME_INK, regionLooks } from './regionLooks.js';
import { drawSample } from './sample.js';
import { mapToWorld, worldToMap } from './mapProjection.js';
import { drawArrow, drawLabel, drawLandmark, drawSkiff, drawWaypoint } from './mapSymbols.js';

const DEEPEST_ZOOM = 5, CLICK_SLOP = 6;
const KEPT = 0.42; // share of the world, from the middle, that may reach the edge of the view

export function createWorldMap(panel, { size, heightField, image, explored, regions, landmarks, journey, colors, vehicleColors, questLayer, progress, text, font }) {
  const canvas = panel.querySelector('canvas'), context = canvas.getContext('2d');
  const view = { x: 0, z: 0, zoom: 1 }; // world point at the middle, zoom 1 = whole world fits
  const fingers = new Map();
  let open = false, travelled = 0, scene = null;

  const fitted = () => Math.min(canvas.clientWidth, canvas.clientHeight);
  const pixels = () => fitted() * view.zoom; // width of the whole world on screen
  const toScreen = (x, z) => {
    const { u, v } = worldToMap(x - view.x, z - view.z, size, pixels());
    const shift = pixels() / 2;
    return { u: u - shift + canvas.clientWidth / 2, v: v - shift + canvas.clientHeight / 2 };
  };
  const toWorld = (u, v) => {
    const shift = pixels() / 2;
    const point = mapToWorld(u + shift - canvas.clientWidth / 2, v + shift - canvas.clientHeight / 2, size, pixels());
    return { x: point.x + view.x, z: point.z + view.z };
  };

  const place = (x, z) => { const { u, v } = toScreen(x, z); return { x: u, y: v }; };

  function writeKey() {
    const drawings = {
      ...keyDrawings,
      you: (pen, x, y) => drawArrow(pen, x, y, 9, 0, colors.player, colors.paper),
      skiff: (pen, x, y) => drawSkiff(pen, x, y, 7, 0, vehicleColors.trim, colors.ink),
    };
    for (const [name, words] of Object.entries(text.mapKey)) {
      if (name === 'wonder' && !questLayer.hasWonders) continue;
      const row = element('div', '', panel.querySelector('.map-key'));
      drawSample(row, 24, drawings[name]);
      element('span', '', row, words);
    }
  }

  function keepInside() {
    const limit = (extent) => Math.max(0, size * KEPT - (extent / pixels()) * size * 0.5);
    view.x = clamp(view.x, -limit(canvas.clientWidth), limit(canvas.clientWidth));
    view.z = clamp(view.z, -limit(canvas.clientHeight), limit(canvas.clientHeight));
  }
  function zoomAt(u, v, factor) {
    const before = toWorld(u, v);
    view.zoom = clamp(view.zoom * factor, 0.95, DEEPEST_ZOOM);
    const after = toWorld(u, v);
    view.x += before.x - after.x;
    view.z += before.z - after.z;
    keepInside();
    draw();
  }

  function setMarker(u, v) {
    const { x, z } = toWorld(u, v), current = journey.waypoint;
    const half = size / 2;
    if (current) {
      const at = toScreen(current.x, current.z);
      if (Math.hypot(at.u - u, at.v - 16 - v) < 20) {
        journey.waypoint = null;
        draw();
        return;
      }
    }
    if (Math.abs(x) > half || Math.abs(z) > half) return;
    const near = landmarks.find((mark) => {
      const at = toScreen(mark.x, mark.z);
      return Math.hypot(at.u - u, at.v - v) < 20;
    });
    journey.waypoint = near ? { x: near.x, z: near.z } : { x, z };
    draw();
  }

  canvas.addEventListener('pointerdown', (event) => {
    canvas.setPointerCapture?.(event.pointerId);
    if (!fingers.size) travelled = 0;
    fingers.set(event.pointerId, { u: event.offsetX, v: event.offsetY });
  });
  canvas.addEventListener('pointermove', (event) => {
    const finger = fingers.get(event.pointerId);
    if (!finger) return;
    const du = event.offsetX - finger.u, dv = event.offsetY - finger.v;
    const spread = () => { const [a, b] = [...fingers.values()]; return Math.hypot(a.u - b.u, a.v - b.v); };
    const before = fingers.size === 2 ? spread() : 0;
    finger.u = event.offsetX;
    finger.v = event.offsetY;
    travelled += Math.abs(du) + Math.abs(dv);
    const scale = size / pixels() / fingers.size;
    view.x -= du * scale;
    view.z -= dv * scale;
    keepInside();
    if (before) {
      const [a, b] = [...fingers.values()];
      zoomAt((a.u + b.u) / 2, (a.v + b.v) / 2, spread() / before);
    } else draw();
  });
  canvas.addEventListener('pointerup', (event) => {
    if (fingers.size === 1 && travelled < CLICK_SLOP) setMarker(event.offsetX, event.offsetY);
    fingers.delete(event.pointerId);
  });
  canvas.addEventListener('pointercancel', (event) => fingers.delete(event.pointerId));
  canvas.addEventListener('wheel', (event) => {
    event.preventDefault();
    zoomAt(event.offsetX, event.offsetY, event.deltaY < 0 ? 1.18 : 1 / 1.18);
  }, { passive: false });
  addEventListener('resize', () => { if (open) draw(); });

  function draw() {
    const ratio = Math.min(devicePixelRatio || 1, 2), width = canvas.clientWidth, height = canvas.clientHeight;
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    context.setTransform(ratio, 0, 0, ratio, 0, 0);
    context.fillStyle = colors.deep;
    context.fillRect(0, 0, width, height);
    context.globalAlpha = COVER_OPACITY; // beyond the edge looks like unexplored sea
    context.fillStyle = COVER_COLOR;
    context.fillRect(0, 0, width, height);
    context.globalAlpha = 1;
    const snap = (value) => Math.round(value * ratio) / ratio; // a half-covered pixel would show as a line round the map
    const corner = toScreen(-size / 2, -size / 2), whole = snap(pixels());
    context.imageSmoothingQuality = 'high';
    context.drawImage(image, 0, 0, MAP_PIXELS, MAP_PIXELS, snap(corner.u), snap(corner.v), whole, whole);
    context.drawImage(explored.coverImage(), snap(corner.u), snap(corner.v), whole, whole);

    const detail = clamp((fitted() / 720) * (0.55 + view.zoom * 0.35), 0.55, 1.5); // symbols follow the size of the map
    drawRoads(context, heightField, colors, place, Math.max(7 * detail, (ROAD_PIXELS / MAP_PIXELS) * pixels()));
    questLayer.drawLinks(context, place, 2.6 * detail);
    drawPlaces(detail, createLabelRoom(context, width, height));
  }

  function nameRegion({ id, name }, pixels, room) {
    const at = place(...regionLooks[id].name), lines = name.toUpperCase().split(' ');
    context.font = `800 ${pixels}px ${font}`;
    lines.forEach((line, index) => {
      const y = at.y + (index - (lines.length - 1) / 2) * pixels;
      const { width } = context.measureText(line), edge = width / 2 + 8;
      const x = at.x > 0 && at.x < canvas.clientWidth ? clamp(at.x, edge, canvas.clientWidth - edge) : at.x;
      room.take(x, y, width, pixels);
      drawLabel(context, line, x, y, context.font, NAME_INK, colors.paper, pixels * 0.24);
    });
  }

  /** Everything with a symbol or a name, the most important on top. */
  function drawPlaces(detail, room) {
    const radius = 19 * detail, letters = clamp(17 * detail, 12, 20), named = [];
    if (scene) questLayer.drawWay(context, place, scene.player, 4 * detail);
    questLayer.drawFinds(context, place, radius);
    for (const mark of landmarks) {
      const found = journey.discovered.has(mark.id), { x, y } = place(mark.x, mark.z);
      const relay = questLayer.drawMark(context, x, y, radius, mark);
      if (!relay) drawLandmark(context, x, y, found ? radius : radius * 0.86, mark, found, colors);
      room.take(x, y, radius * 2);
      if ((found || relay) && !regions.some((region) => region.name === mark.name)) named.push([mark.name, x, y]);
    }
    questLayer.drawCores(context, place, radius);
    for (const core of questLayer.cores()) {
      const { x, y } = place(core.x, core.z);
      room.take(x, y, radius * 2);
      named.push([core.name, x, y]);
    }
    if (scene) {
      const player = place(scene.player.x, scene.player.z), skiff = place(scene.skiff.x, scene.skiff.z);
      const goal = questLayer.drawGoal(context, place, radius * 0.95, 1.4);
      if (goal) room.take(goal.x, goal.y, radius * 2);
      if (!scene.riding) drawSkiff(context, skiff.x, skiff.y, radius * 0.6, scene.skiff.yaw, vehicleColors.trim, colors.ink);
      drawArrow(context, player.x, player.y, radius * 1.15, scene.player.yaw, colors.player, '#fff');
      room.take(player.x, player.y, radius * 2.2);
    }
    if (journey.waypoint) {
      const { x, y } = place(journey.waypoint.x, journey.waypoint.z);
      drawWaypoint(context, x, y, radius * 0.85, colors.waypoint, colors.paper);
    }
    for (const region of regions) nameRegion(region, Math.min(clamp(33 * detail, 17, 40), canvas.clientWidth / 22), room);
    for (const [name, x, y] of named) room.write(name, x, y, radius, letters, `700 ${letters}px ${font}`, colors.ink, colors.paper);
  }

  /** Opens the map for `where`: { player:{x,z,yaw}, skiff:{x,z,yaw}, riding }. Without a zoom, the last one or enough to see the land. */
  function show(where, zoom = 0, middle = where.player) {
    scene = where;
    open = true;
    panel.hidden = false;
    panel.querySelector('.map-hint').textContent = document.body.classList.contains('touch') ? text.mapHintTouch : text.mapHint;
    const nearest = canvas.clientWidth > canvas.clientHeight ? 1.6 : 1.35; // a tall view needs all the width
    Object.assign(view, { x: middle.x, z: middle.z, zoom: zoom || Math.max(view.zoom, nearest) });
    progress.refresh();
    keepInside();
    draw();
  }
  function hide() {
    open = false;
    panel.hidden = true;
    fingers.clear();
  }

  panel.querySelector('.map-title').textContent = text.mapTitle;
  writeKey();

  return { show, hide, toScreen, toWorld, isOpen: () => open };
}
