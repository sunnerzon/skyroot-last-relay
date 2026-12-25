// Entry point: loads the world, wires the parts together, starts the game.
import * as theme from './theme/theme.js';
import { createStage } from './render/stage.js';
import { loadWorld } from './world/worldLoader.js';
import { createPlaySession } from './play/playSession.js';
import { createPlayView } from './play/playView.js';
import { createGameLoop } from './play/gameLoop.js';
import { createPlayerScreen } from './ui/playerScreen.js';
import { createTitleScreen } from './ui/titleScreen.js';
import { createKeyboardMouse } from './input/keyboardMouse.js';
import { createTouchControls } from './input/touchControls.js';
import { createPlayerInput } from './input/playerInput.js';
import { readJourney } from './save/savedJourney.js';
import { stageShot } from './capture/shotStager.js';
import { exposeTestHandle } from './capture/testHandle.js';

const { text, worldShape } = theme;
const query = new URLSearchParams(location.search), shot = query.get('shot');
const canvas = document.querySelector('.world');

/** Phones get thinner planting and a smaller shadow map. */
function chooseQuality() {
  const handheld = matchMedia('(pointer: coarse)').matches;
  return handheld ? { richness: 0.6, shadowSize: 1024 } : { richness: 1, shadowSize: 2048 };
}

async function start() {
  const title = createTitleScreen(document.querySelector('.title'), text, { onStart: () => loop.play(), onRestart: () => loop.startOver() });
  let stage, loop;
  try {
    stage = createStage(canvas, { fixedRatio: shot ? 1 : 0 });
  } catch {
    title.fail(text.webglMissing);
    return;
  }

  const world = await loadWorld({ theme, scene: stage.scene, quality: chooseQuality(), report: title.showProgress });
  let screen;
  const session = createPlaySession({
    theme, world,
    onDiscover(mark) {
      screen?.notes.announce(text.discovered, mark.name, true);
      screen?.notes.refreshGoal();
    },
    onRegion: (region) => screen?.notes.announce(text.entering, region.name, false),
    onRide: (riding) => riding && screen?.notes.jot(`E  ${text.leaveHint}`),
  });
  const view = createPlayView({ theme, world, stage, session });
  screen = createPlayerScreen({ theme, world, session });

  if (shot) {
    title.hide();
    await stageShot(shot, Number(query.get('seed')) || 1, { theme, world, session, view, screen, stage });
    return;
  }

  const keyboardMouse = createKeyboardMouse(canvas);
  const touch = createTouchControls(canvas, document.querySelector('.touch-layer'), text);
  const input = createPlayerInput([keyboardMouse, touch]);
  loop = createGameLoop({ stage, session, view, screen, title, input, keyboardMouse, text });
  document.querySelector('.map-close').addEventListener('click', loop.closeMap);

  const saved = readJourney(world.size, worldShape.seed);
  if (saved) session.resumeFrom(saved);
  else session.begin();
  screen.notes.refreshGoal();
  view.settle();
  if (query.has('test')) exposeTestHandle({ theme, world, stage, session, view, screen, loop });
  else loop.run(Boolean(saved));
}

start();
