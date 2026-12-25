// Everything drawn over the world while playing, fed from the play session.
import { createCompassStrip } from './compassStrip.js';
import { createFieldNotes } from './fieldNotes.js';
import { drawMapImage } from '../map/mapImage.js';
import { createMiniMap } from '../map/miniMap.js';
import { createWorldMap } from '../map/worldMap.js';

const FONT = '"Avenir Next", "Segoe UI", system-ui, sans-serif';

export function createPlayerScreen({ theme, world, session }) {
  const find = (name) => document.querySelector(name);
  const { landmarks, regions, mapColors: colors, vehicleColors, text } = theme, { journey, explored } = session;
  const image = drawMapImage({ heightField: world.heightField, surfaceMap: world.surfaceMap, colors });
  const shared = { size: world.size, image, explored, regions, landmarks, journey, colors, vehicleColors, text, font: FONT };
  const hud = find('.hud'), notes = createFieldNotes(hud, { landmarks, journey, text });
  const compass = createCompassStrip(find('.compass'), shared);
  const miniMap = createMiniMap(find('.minimap'), shared), worldMap = createWorldMap(find('.world-map'), shared);
  find('.map-title').textContent = text.mapTitle;

  function update(viewYaw, dt) {
    const where = session.where();
    compass.update(session.traveller.position, viewYaw);
    miniMap.update(where);
    notes.showPrompt('E', session.riding ? '' : session.skiffInReach() ? text.mountHint : '');
    notes.update(dt);
  }
  const setVisible = (visible) => { hud.hidden = !visible; };

  return { notes, worldMap, update, setVisible };
}
