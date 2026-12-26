// Entry point: loads the world, wires the parts together, starts the game.
// Read the imports from the top: the rules of play, what the player sees and
// presses, then the world, its picture and its sound.
import { createPlaySession } from './play/playSession.js';
import { createGameLoop } from './play/gameLoop.js';
import { createPlayerScreen } from './ui/playerScreen.js';
import { createQuestHerald } from './ui/questHerald.js';
import { createPlayerInput } from './input/playerInput.js';
import { createKeyboardMouse } from './input/keyboardMouse.js';
import { createGamepad } from './input/gamepad.js';
import { createTouchControls } from './input/touchControls.js';
import { createTitleScreen } from './ui/titleScreen.js';
import { createResultsPanel } from './ui/resultsPanel.js';
import { readJourney } from './save/savedJourney.js';
import { createPlayView } from './play/playView.js';
import { createStage } from './render/stage.js';
import * as theme from './theme/theme.js';
import { loadWorld } from './world/worldLoader.js';
import { createGameSound } from './audio/gameSound.js';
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
  let stage, loop, screen, hear;
  const sound = createGameSound();
  const title = createTitleScreen(document.querySelector('.title'), text, { onStart: () => loop.play(), onRestart: () => loop.startOver(), sound });
  try {
    stage = createStage(canvas, { fixedRatio: shot ? 1 : 0 });
  } catch {
    title.fail(text.webglMissing);
    return;
  }

  const world = await loadWorld({ theme, scene: stage.scene, quality: chooseQuality(), report: title.showProgress });
  const session = createPlaySession({
    theme, world,
    onDiscover(mark) {
      if (session.quest.running()) screen?.notes.jot(`${text.discovered}: ${mark.name}`); // no large words over the next gate or ring
      else screen?.notes.announce(text.discovered, mark.name, true, mark.hint);
      screen?.notes.refreshGoal();
    },
    onRegion: (region) => { if (!session.quest.running()) screen?.notes.announce(text.entering, region.name, false); },
    onQuest(event) {
      hear?.(event);
      loop?.hearQuest(event);
    },
  });
  const view = createPlayView({ theme, world, stage, session });
  screen = createPlayerScreen({ theme, world, session });
  hear = createQuestHerald({ notes: screen.notes, theme, sound, quest: session.quest });

  if (shot) {
    title.hide();
    await stageShot(shot, Number(query.get('seed')) || 1, { theme, world, session, view, screen, stage });
    return;
  }

  const keyboardMouse = createKeyboardMouse(canvas);
  const touch = createTouchControls(canvas, document.querySelector('.touch-layer'), text);
  const input = createPlayerInput([keyboardMouse, touch, createGamepad()]);
  const results = createResultsPanel(document.querySelector('.results'), text, () => loop.play());
  loop = createGameLoop({ stage, session, view, screen, title, results, input, keyboardMouse, touch, sound, theme });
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
