// The full-screen world map: pan, zoom, landmarks, and a marker of your own.
import { clamp } from '../core/math.js';
import { element } from '../ui/element.js';
import { COVER_OPACITY } from './exploredArea.js';
import { MAP_PIXELS } from './mapImage.js';
import { keyDrawings } from './questLayer.js';
import { mapToWorld, worldToMap } from './mapProjection.js';
import { drawArrow, drawLabel, drawLandmark, drawSkiff, drawWaypoint } from './mapSymbols.js';

const DEEPEST_ZOOM = 5, CLICK_SLOP = 6, KEY_PIXELS = 22;

export function createWorldMap(panel, { size, image, explored, regions, landmarks, journey, colors, vehicleColors, questLayer, text, font }) {
  const canvas = panel.querySelector('canvas'), context = canvas.getContext('2d');
  const view = { x: 0, z: 0, zoom: 1.25 }; // world point at the middle, zoom 1 = whole world fits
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
    const drawings = { ...keyDrawings, skiff: (pen, x, y) => drawSkiff(pen, x, y, 7, 0, vehicleColors.trim, colors.ink) };
    const key = panel.querySelector('.map-key');
    for (const [name, words] of Object.entries(text.mapKey)) {
      const row = element('div', '', key), sample = element('canvas', '', row);
      sample.width = sample.height = KEY_PIXELS * 2;
      const pen = sample.getContext('2d');
      pen.scale(2, 2);
      drawings[name](pen, KEY_PIXELS / 2, KEY_PIXELS / 2);
      element('span', '', row, words);
    }
  }

  function keepInside() {
    const limit = (extent) => Math.max(0, size / 2 - (extent / pixels()) * size * 0.35);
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
      if (Math.hypot(at.u - u, at.v - 12 - v) < 18) {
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
    context.fillStyle = colors.unknown;
    context.fillRect(0, 0, width, height);
    context.globalAlpha = 1;
    const snap = (value) => Math.round(value * ratio) / ratio; // a half-covered pixel would show as a line round the map
    const corner = toScreen(-size / 2, -size / 2), whole = snap(pixels());
    context.imageSmoothingQuality = 'high';
    context.drawImage(image, 0, 0, MAP_PIXELS, MAP_PIXELS, snap(corner.u), snap(corner.v), whole, whole);
    context.drawImage(explored.coverImage(), snap(corner.u), snap(corner.v), whole, whole);
    questLayer.drawLinks(context, place, 1.6 + view.zoom * 0.5);

    context.save();
    context.globalAlpha = 0.72;
    context.letterSpacing = '3px';
    for (const region of regions) {
      const [x, z] = region.centre, at = toScreen(x + (region.nameShift ?? 0), z - region.radius * 0.42); // clear of any landmark at the centre
      if (explored.isSeen(x, z)) drawLabel(context, region.name.toUpperCase(), at.u, at.v, `600 ${clamp(11 + view.zoom * 2.4, 12, 20)}px ${font}`, colors.ink, colors.paper);
    }
    context.restore();

    const radius = clamp(9 + view.zoom * 3.2, 11, 21), named = [];
    for (const mark of landmarks) {
      const found = journey.discovered.has(mark.id), at = toScreen(mark.x, mark.z);
      const relay = questLayer.drawMark(context, at.u, at.v, radius, mark);
      if (!relay) drawLandmark(context, at.u, at.v, found ? radius : radius * 0.86, mark, found, colors);
      if (found || relay) named.push([mark.name, at]);
    }
    for (const [name, at] of named) { // after every symbol, so none covers a name
      const drop = questLayer.crowdsBelow(place, at.u, at.v, radius + 26) ? -radius - 12 : radius + 12;
      drawLabel(context, name, at.u, at.v + drop, `600 13px ${font}`, colors.ink, colors.paper);
    }
    questLayer.drawFinds(context, place, radius * 0.62);
    questLayer.drawGoal(context, place, radius * 0.7);
    if (scene) {
      const skiff = toScreen(scene.skiff.x, scene.skiff.z), player = toScreen(scene.player.x, scene.player.z);
      if (!scene.riding) drawSkiff(context, skiff.u, skiff.v, 8, scene.skiff.yaw, vehicleColors.trim, colors.ink);
      drawArrow(context, player.u, player.v, 13, scene.player.yaw, colors.player, colors.paper);
    }
    if (journey.waypoint) {
      const at = toScreen(journey.waypoint.x, journey.waypoint.z);
      drawWaypoint(context, at.u, at.v, 12, colors.waypoint, colors.paper);
    }
  }

  /** Opens the map for `where`: { player:{x,z,yaw}, skiff:{x,z,yaw}, riding }. */
  function show(where, zoom = Math.max(view.zoom, 1.25), middle = where.player) {
    scene = where;
    open = true;
    panel.hidden = false;
    panel.querySelector('.map-hint').textContent = document.body.classList.contains('touch') ? text.mapHintTouch : text.mapHint;
    Object.assign(view, { x: middle.x, z: middle.z, zoom });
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
