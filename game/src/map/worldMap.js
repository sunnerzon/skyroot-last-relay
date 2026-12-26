// The full-screen world map: pan, zoom and a marker of your own. What stands
// on it is drawn by mapPlaces.js; the words for its signs wait in mapKey.js.
import { clamp } from '../core/math.js';
import { COVER_COLOR, COVER_OPACITY } from './exploredArea.js';
import { element } from '../ui/element.js';
import { createMapKey } from './mapKey.js';
import { drawRoads, MAP_PIXELS, ROAD_PIXELS } from './mapImage.js';
import { createMapPlaces } from './mapPlaces.js';
import { mapToWorld, worldToMap } from './mapProjection.js';

const LAND = 0.766; // share of the world's width that must be in view for all five regions to show
const DEEPEST_ZOOM = 5, CLICK_SLOP = 6;
const KEPT = 0.42; // share of the world, from the middle, that may reach the edge of the view

const CLOSE = 2.2; // from this zoom on, every landmark, shard and wonder is shown and named

export function createWorldMap(panel, shared) {
  const { size, heightField, image, explored, landmarks, journey, colors, questLayer, progress } = shared;
  const canvas = panel.querySelector('canvas'), context = canvas.getContext('2d');
  const view = { x: 0, z: 0, zoom: 1 }; // world point at the middle, zoom 1 = whole world fits
  const fingers = new Map(), places = createMapPlaces(shared), key = createMapKey(panel, shared);
  let open = false, travelled = 0, scene = null, zoomed = false; // zoomed: by hand, so it is kept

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

  function keepInside() {
    const limit = (extent) => Math.max(0, size * KEPT - (extent / pixels()) * size * 0.5);
    view.x = clamp(view.x, -limit(canvas.clientWidth), limit(canvas.clientWidth));
    view.z = clamp(view.z, -limit(canvas.clientHeight), limit(canvas.clientHeight));
  }
  function zoomAt(u, v, factor) {
    const before = toWorld(u, v);
    zoomed = true;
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
  addEventListener('resize', () => {
    if (!open) return;
    if (!zoomed) view.zoom = nearest();
    keepInside();
    draw();
  });

  /** Where the page lies over the map, so no name is written under it. */
  function coveredBoxes() {
    const { left, top } = canvas.getBoundingClientRect();
    return [...panel.querySelectorAll('.map-hint')].map((node) => node.getBoundingClientRect())
      .map((box) => ({ x: box.x - left + box.width / 2, y: box.y - top + box.height / 2, w: box.width, h: box.height }));
  }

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
    drawRoads(context, heightField, colors, place, Math.max(9 * detail, (ROAD_PIXELS / MAP_PIXELS) * pixels()));
    questLayer.drawLinks(context, place, 2 * detail);
    places.draw(context, { place, toWorld, detail, width, height, scene, isClose: view.zoom >= CLOSE, covered: coveredBoxes() });
  }

  /** The zoom at which all five regions are in view; a tall window needs all its width. */
  const nearest = () => (canvas.clientWidth > canvas.clientHeight ? Math.min(1.6, canvas.clientWidth / canvas.clientHeight / LAND) : 1.35);

  /** Opens the map for `where`: { player:{x,z,yaw}, skiff:{x,z,yaw}, riding }. Without a zoom, the last one or enough to see the land. */
  function show(where, zoom = 0, middle = where.player) {
    scene = where;
    open = true;
    panel.hidden = false;
    Object.assign(view, { x: middle.x, z: middle.z, zoom: zoom || (zoomed ? Math.max(view.zoom, nearest()) : nearest()) });
    progress.refresh();
    key.open();
    keepInside();
    draw();
  }
  function hide() {
    open = false;
    panel.hidden = true;
    fingers.clear();
  }

  panel.querySelector('.map-title').textContent = shared.text.mapTitle;
  const close = panel.querySelector('.map-close');
  element('kbd', '', close, 'Esc');
  element('span', '', close, shared.text.mapClose);

  return { show, hide, toScreen, toWorld, isOpen: () => open };
}
