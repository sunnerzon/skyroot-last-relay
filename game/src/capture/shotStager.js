// Stages one still scene for `?shot=NAME&seed=N`, then raises
// `window.__shotReady` once the finished picture is on the canvas, with
// `window.__sceneReport()` telling what the game was doing in it.
import { Vector2 } from 'three';
import { emptyIntent } from '../input/playerInput.js';
import { createRandom } from '../core/random.js';
import { yawTowards } from '../core/math.js';
import { createTrialRunner } from './trialRunner.js';
import { createScoutRunner } from './scoutRunner.js';
import { readJourney } from '../save/savedJourney.js';
import { reportScene } from './sceneReport.js';
import { LESSONS } from '../quest/questDirector.js';

const STEP = 1 / 60, LONGEST_RUN = 120;
const nextFrame = () => new Promise((resolve) => requestAnimationFrame(resolve));

const actions = {
  stand: () => ({}),
  run: () => ({ moveY: 1, run: true }),
  glide: () => ({ moveY: 0.6, jumpHeld: true }),
  ride: () => ({ moveY: 1 }),
};

/** The quest as it stands in the scene, in the form a saved journey has. */
function progressOf({ lit, holds = [], shards, wonders = [], seedLit = false }, { sites, state }) {
  const won = sites.cores.filter(({ id, relay }) => lit.includes(relay) || holds.includes(id));
  return {
    cores: won.map(({ id }) => id), relays: lit, shards: sites.shards.slice(0, shards).map(({ id }) => id), waysides: wonders,
    seedLit, camp: state.camp, lesson: LESSONS.done, elapsed: 0, falls: 0,
  };
}

/** Plays the scene's trial from its start until it is as far on as the scene asks. */
function enterTrial(scene, session) {
  const runner = scene.scout ? createScoutRunner(session, scene.scout) : createTrialRunner(session, scene.trial);
  runner.begin();
  for (let time = 0; !runner.isAt(scene); time += STEP) {
    if (time > LONGEST_RUN) throw new Error(`The ${scene.trial ?? 'scouting'} scene never got under way`);
    session.advance({ ...emptyIntent(), ...runner.intent() }, runner.yaw(), STEP);
  }
  return runner;
}

function prepare(scene, { session, world, screen }) {
  const { traveller, skiff, journey, explored, quest, energy } = session, { at, yaw, act, trial } = scene;
  // A journey really played, kept in this browser, comes before the scene's own numbers.
  const played = readJourney(world.size, scene.worldSeed);
  if (played) session.resumeFrom(played);
  else {
    session.begin();
    scene.found.forEach((id) => journey.discovered.add(id));
    quest.restore(progressOf(scene, quest));
    energy.widen(scene.shards);
    energy.fill();
  }
  if (session.riding) session.setRiding(false);
  if (!scene.map) journey.waypoint = null;
  const runner = (trial || scene.scout) && enterTrial(scene, session);
  if (!runner && !(scene.map && played)) traveller.placeAt(at.x, at.z, yaw);
  journey.region = world.regionField.regionAt(traveller.position.x, traveller.position.z); // no title across the view
  screen.notes.hush();
  world.dayCycle.hour = scene.hour;
  if (act === 'glide') {
    traveller.position.y += scene.lift;
    traveller.mode = 'glide';
    traveller.velocity.set(-Math.sin(yaw) * 15, -1, -Math.cos(yaw) * 15);
  }
  if (act === 'ride') {
    skiff.placeAt(at.x, at.z, yaw);
    session.setRiding(true);
  }
  if (scene.map && !played) {
    for (const mark of scene.landmarks) if (journey.discovered.has(mark.id)) explored.reveal(mark.x, mark.z, 620);
  }
  return runner;
}

/** Slides the picture sideways, so the traveller stands off centre. */
function setAside({ camera, renderer }, share) {
  const { x: width, y: height } = renderer.getSize(new Vector2());
  if (share) camera.setViewOffset(width, height, share * width, 0, width, height);
}

export async function stageShot(name, seed, { theme, world, session, view, screen, stage }) {
  if (!theme.stagedShots[name]) throw new Error(`No scene called ${name}`);
  const scene = { ...theme.stagedShots[name], landmarks: theme.landmarks, worldSeed: theme.worldShape.seed };
  Math.random = createRandom(seed); // dust is the only thing left to chance
  document.body.dataset.state = scene.map ? 'map' : 'playing';
  const runner = prepare(scene, { session, world, screen });

  const { position } = session.traveller, goal = runner?.target();
  const facing = goal ? yawTowards(goal.x - position.x, goal.z - position.z) : scene.yaw;
  const cameraYaw = facing + scene.look, still = { lookX: 0, lookY: 0, zoom: 0 };
  view.settle(cameraYaw, scene.pitch);
  view.camera.zoom = scene.zoom;
  setAside(stage, scene.aside || 0);
  if (!scene.map) screen.setVisible(true);
  if (scene.press) session.advance({ ...emptyIntent(), [scene.press]: true }, facing, STEP); // one real key press
  for (let time = 0; time < scene.seconds; time += STEP) {
    session.advance({ ...emptyIntent(), ...(runner ? runner.intent() : actions[scene.act]()) }, runner ? runner.yaw() : facing, STEP);
    view.camera.yaw = cameraYaw;
    view.camera.pitch = scene.pitch;
    view.update(still, STEP);
    screen.update(view.camera.yaw, STEP, stage.camera);
  }
  while (!view.update(still, 0, true)) await nextFrame();

  if (scene.map) {
    screen.setVisible(false);
    screen.worldMap.show(session.where(), undefined, scene.middle);
  }
  screen.notes.refreshGoal();
  let settled = false;
  for (let i = 0; i < 3; i++) {
    settled = view.update(still, 0, true);
    screen.update(view.camera.yaw, 0, stage.camera);
    stage.render();
    await nextFrame();
  }
  window.__sceneReport = () => reportScene(name, settled, { session, screen, world });
  window.__shotReady = true;
}
