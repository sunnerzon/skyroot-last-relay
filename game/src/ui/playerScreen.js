// Everything drawn over the world while playing, updated from one place.
import { createQuestTracker } from './questTracker.js';
import { createTrialPanel } from './trialPanel.js';
import { drawMapImage } from '../map/mapImage.js';
import { createMiniMap } from '../map/miniMap.js';
import { createQuestLayer } from '../map/questLayer.js';
import { createProgressPanel } from '../map/progressPanel.js';
import { createWorldMap } from '../map/worldMap.js';
import { createCompassStrip } from './compassStrip.js';
import { createControlHints } from './controlHints.js';
import { element, onChange } from './element.js';
import { createWhereabouts } from './distance.js';
import { createFieldNotes } from './fieldNotes.js';
import { createGoalMarker } from './goalMarker.js';
import { createWindGauge } from './windGauge.js';
import { LESSONS } from '../quest/questDirector.js';

const FONT = '"Avenir Next", "Segoe UI", system-ui, sans-serif';

export function createPlayerScreen({ theme, world, session }) {
  const { text } = theme, { journey, explored, quest } = session;
  const find = (name) => document.querySelector(name);
  const hud = find('.hud'), veil = find('.veil');
  const { heightField, surfaceMap, regionField } = world;
  const image = drawMapImage({ heightField, surfaceMap, regionField, regions: theme.regions, colors: theme.mapColors });
  const questLayer = createQuestLayer({ theme, session });
  const shared = {
    size: world.size, image, explored, regionField, regions: theme.regions, landmarks: theme.landmarks, journey, questLayer,
    colors: theme.mapColors, vehicleColors: theme.vehicleColors, text, font: FONT, north: text.compass[0],
  };
  const compass = createCompassStrip(find('.compass'), shared);
  const miniMap = createMiniMap(find('.minimap'), shared);
  const tracker = createQuestTracker(find('.quest'), { theme, quest });
  const gauge = createWindGauge(find('.gauge'), text), hints = createControlHints(find('.hints'), text);
  const notes = createFieldNotes(hud), { waysides } = quest.state, hintedAt = new Set();
  const panel = createTrialPanel(element('div', 'trial', hud), { theme, quest });
  const marker = createGoalMarker(element('div', 'goal', hud), { theme });
  const refreshGoal = () => tracker.update(session.actor());
  const progress = createProgressPanel(find('.map-progress'), find('.map-steps'), {
    theme, quest, explored,
    isLand: (x, z) => heightField.groundHeight(x, z) > heightField.waterLevel(x, z),
    goalWords: () => { refreshGoal(); return { line: find('.quest-line').textContent, away: find('.quest-more').textContent }; },
  });
  const worldMap = createWorldMap(find('.world-map'), { ...shared, heightField, progress });

  const whereabouts = createWhereabouts(text), showVeil = onChange((share) => { veil.style.opacity = share; });
  const showFinale = onChange((playing) => {
    hud.classList.toggle('finale', playing);
    find('.skip').textContent = document.body.classList.contains('touch') ? text.skipFinaleTouch : text.skipFinale;
  });

  function promptHere(actor) {
    const offer = quest.offer(actor);
    if (offer) return notes.showPrompt(offer.type === 'needCore' || offer.type === 'vaneStill' ? null : 'E', text.prompts[offer.type]);
    return session.skiffInReach() && !session.riding ? notes.showPrompt('E', text.prompts.ride) : notes.showPrompt();
  }

  /** Says once that a sleeping wonder is close. */
  function hintAtWonder(position) {
    const site = waysides.nearest(position);
    if (quest.state.lesson < LESSONS.done || !site || hintedAt.has(site.id) || quest.running() || Math.hypot(site.x - position.x, site.z - position.z) > theme.quest.waysides.hint) return;
    hintedAt.add(site.id);
    notes.jot(text.news.wonderNear);
  }

  /** Once, as a new journey opens: which Relay to make for first. */
  let greeted = false;
  function pointToFirstRelay({ position }) {
    const { state, sites } = quest;
    if (greeted && state.elapsed > 1) return;
    greeted = state.elapsed > 1;
    if (!greeted || state.elapsed > 5 || state.cores.size) return;
    const gap = (id) => Math.hypot(sites.sockets.get(id).x - position.x, sites.sockets.get(id).z - position.z);
    const id = [...theme.quest.relays].sort((a, b) => gap(a) - gap(b))[0], { firstRelay } = text.news;
    notes.announce(firstRelay.kicker, firstRelay.name(theme.landmarks.find((mark) => mark.id === id).name), true, firstRelay.words(whereabouts(sites.sockets.get(id), position)));
  }

  function update(viewYaw, dt, camera) {
    const actor = session.actor();
    pointToFirstRelay(actor);
    refreshGoal();
    const { target, trial, wonder } = quest.heading(actor), goal = target ?? wonder ?? null;
    compass.update(actor.position, viewYaw, goal);
    panel.update();
    // Once the core itself is the goal, the marker says what the trial card says.
    const metres = trial?.position === goal ? trial?.distance : undefined;
    marker.update(goal && { kind: trial?.core.trial ?? (wonder ? 'wonder' : 'place'), wind: trial?.road?.kind, target: goal, metres }, actor.position, camera);
    hintAtWonder(actor.position);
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
