// Everything drawn over the world while playing, updated from one place.
import { drawMapImage } from '../map/mapImage.js';
import { createMiniMap } from '../map/miniMap.js';
import { createQuestLayer } from '../map/questLayer.js';
import { createProgressPanel } from '../map/progressPanel.js';
import { createWorldMap } from '../map/worldMap.js';
import { createCompassStrip } from './compassStrip.js';
import { createControlHints } from './controlHints.js';
import { onChange } from './element.js';
import { createFieldNotes } from './fieldNotes.js';
import { createQuestTracker } from './questTracker.js';
import { createWindGauge } from './windGauge.js';

const FONT = '"Avenir Next", "Segoe UI", system-ui, sans-serif';

export function createPlayerScreen({ theme, world, session }) {
  const { text } = theme, { journey, explored, quest } = session;
  const find = (name) => document.querySelector(name);
  const hud = find('.hud'), veil = find('.veil');
  const { heightField, surfaceMap, regionField } = world;
  const image = drawMapImage({ heightField, surfaceMap, regionField, regions: theme.regions, colors: theme.mapColors });
  const questLayer = createQuestLayer({ theme, session });
  const shared = {
    size: world.size, image, explored, regions: theme.regions, landmarks: theme.landmarks, journey, questLayer,
    colors: theme.mapColors, vehicleColors: theme.vehicleColors, text, font: FONT, north: text.compass[0],
  };
  const compass = createCompassStrip(find('.compass'), shared);
  const miniMap = createMiniMap(find('.minimap'), shared);
  const tracker = createQuestTracker(find('.quest'), { theme, quest, energy: session.energy });
  const gauge = createWindGauge(find('.gauge'), text), hints = createControlHints(find('.hints'), text);
  const notes = createFieldNotes(hud);
  const refreshGoal = () => tracker.update(session.actor());
  const progress = createProgressPanel(find('.map-progress'), {
    theme, quest, explored,
    isLand: (x, z) => heightField.groundHeight(x, z) > heightField.waterLevel(x, z),
    goalWords: () => { refreshGoal(); return find('.quest-line').textContent; },
  });
  const worldMap = createWorldMap(find('.world-map'), { ...shared, heightField, progress });

  const showVeil = onChange((share) => { veil.style.opacity = share; });
  const showFinale = onChange((playing) => {
    hud.classList.toggle('finale', playing);
    find('.skip').textContent = document.body.classList.contains('touch') ? text.skipFinaleTouch : text.skipFinale;
  });

  function promptHere(actor) {
    const offer = quest.offer(actor);
    if (offer) return notes.showPrompt(offer.type === 'needCore' ? null : 'E', text.prompts[offer.type]);
    return session.skiffInReach() && !session.riding ? notes.showPrompt('E', text.prompts.ride) : notes.showPrompt();
  }

  function update(viewYaw, dt) {
    const actor = session.actor();
    refreshGoal();
    compass.update(actor.position, viewYaw, quest.objective(actor).target);
    miniMap.update(session.where());
    gauge.update(session);
    hints.update(session);
    promptHere(actor);
    notes.update(dt);
    showVeil(session.recovery.veil.toFixed(2));
    showFinale(session.finale.playing);
  }

  return { notes: { ...notes, refreshGoal }, worldMap, update, setVisible: (visible) => { hud.hidden = !visible; } };
}
