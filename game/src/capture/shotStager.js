// Stages one still scene for `?shot=NAME&seed=N`, then raises
// `window.__shotReady` once the finished picture is on the canvas.
import { Vector2 } from 'three';
import { emptyIntent } from '../input/playerInput.js';
import { createRandom } from '../core/random.js';
import { LESSONS } from '../quest/questDirector.js';

const STEP = 1 / 60;
const nextFrame = () => new Promise((resolve) => requestAnimationFrame(resolve));

const actions = {
  stand: () => ({}),
  run: () => ({ moveY: 1, run: true }),
  glide: () => ({ moveY: 0.6, jumpHeld: true }),
  ride: () => ({ moveY: 1 }),
};

/** The quest as it stands in the scene, in the form a saved journey has. */
function progressOf({ lit, holds = [], shards, seedLit = false }, { sites, state }) {
  const won = sites.cores.filter(({ id, relay }) => lit.includes(relay) || holds.includes(id));
  return {
    cores: won.map(({ id }) => id), relays: lit, shards: sites.shards.slice(0, shards).map(({ id }) => id),
    seedLit, camp: state.camp, lesson: LESSONS.done, elapsed: 0, falls: 0,
  };
}

function prepare(scene, { session, world, screen }) {
  const { traveller, skiff, journey, explored, quest, energy } = session, { at, yaw, act } = scene;
  session.begin();
  world.dayCycle.hour = scene.hour;
  scene.found.forEach((id) => journey.discovered.add(id));
  quest.restore(progressOf(scene, quest));
  energy.widen(scene.shards);
  energy.fill();
  traveller.placeAt(at.x, at.z, yaw);
  journey.region = world.regionField.regionAt(at.x, at.z); // no title across the view
  screen.notes.hush();
  if (act === 'glide') {
    traveller.position.y += scene.lift;
    traveller.mode = 'glide';
    traveller.velocity.set(-Math.sin(yaw) * 15, -1, -Math.cos(yaw) * 15);
  }
  if (act === 'ride') {
    skiff.placeAt(at.x, at.z, yaw);
    session.setRiding(true);
  }
  if (scene.map) {
    for (const mark of scene.landmarks) if (journey.discovered.has(mark.id)) explored.reveal(mark.x, mark.z, 620);
  }
}

/** Slides the picture sideways, so the traveller stands off centre. */
function setAside({ camera, renderer }, share) {
  const { x: width, y: height } = renderer.getSize(new Vector2());
  if (share) camera.setViewOffset(width, height, share * width, 0, width, height);
}

export async function stageShot(name, seed, { theme, world, session, view, screen, stage }) {
  const scene = { ...(theme.stagedShots[name] || Object.values(theme.stagedShots)[0]), landmarks: theme.landmarks };
  Math.random = createRandom(seed); // dust is the only thing left to chance
  document.body.dataset.state = scene.map ? 'map' : 'playing';
  prepare(scene, { session, world, screen });

  const cameraYaw = scene.yaw + scene.look, still = { lookX: 0, lookY: 0, zoom: 0 };
  view.settle(cameraYaw, scene.pitch);
  view.camera.zoom = scene.zoom;
  setAside(stage, scene.aside || 0);
  for (let time = 0; time < scene.seconds; time += STEP) {
    session.advance({ ...emptyIntent(), ...actions[scene.act]() }, scene.yaw, STEP);
    view.camera.yaw = cameraYaw;
    view.camera.pitch = scene.pitch;
    view.update(still, STEP);
    screen.notes.update(STEP);
  }
  while (!view.update(still, 0, true)) await nextFrame();

  if (scene.map) {
    session.journey.waypoint = { x: scene.landmarks.at(-2).x, z: scene.landmarks.at(-2).z };
    screen.setVisible(false);
    screen.worldMap.show(session.where(), undefined, scene.middle);
  } else screen.setVisible(true);
  screen.notes.refreshGoal();
  for (let i = 0; i < 3; i++) {
    screen.update(view.camera.yaw, 0);
    stage.render();
    await nextFrame();
  }
  window.__shotReady = true;
}
