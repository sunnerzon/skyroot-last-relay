// Milliseconds for one finished frame at three fixed views, in software rendering: only good for comparing two versions on one quiet machine.
//   node tools/measureFrames.mjs [folder of another version]
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const root = pathToFileURL(`${resolve(process.argv[2] ?? '.')}/`);
const { openGameBrowser } = await import(new URL('tools/gameBrowser.mjs', root)), { openTest } = await import(new URL('tools/tests/testPage.mjs', root));
const game = await openGameBrowser({ width: 480, height: 300 });
try {
  const page = await openTest(game);
  page.setDefaultTimeout(120000);
  console.log(JSON.stringify(await page.evaluate(() => {
    const { session, view, stage, world, draw, screen } = window.__game, pen = stage.renderer.getContext(), pixel = new Uint8Array(4), result = {};
    const views = { lake: [-560, 170, -1.2], copperwind: [548, 62, 0], kitewick: [70, 390, -1.4] };
    screen.setVisible(true);
    world.dayCycle.hour = 16;
    for (const [name, [x, z, yaw]] of Object.entries(views)) {
      session.begin();
      session.quest.restore({ cores: ['tide', 'copper', 'grove'], relays: ['relayWest', 'relayEast', 'relayNorth'], shards: [], waysides: [], seedLit: false, camp: 'windpost', lesson: 3, elapsed: 0, falls: 0 });
      session.traveller.placeAt(x, z, yaw);
      view.settle(yaw);
      const { triangles, calls } = draw(), frames = [];
      for (let i = 0; i < 7; i++) {
        const start = performance.now();
        view.update(null, 1 / 60);
        screen.update(view.camera.yaw, 1 / 60, stage.camera);
        stage.render();
        pen.readPixels(0, 0, 1, 1, pen.RGBA, pen.UNSIGNED_BYTE, pixel); // waits until the frame is really done
        if (i) frames.push(Math.round(performance.now() - start)); // the first one still warms up
      }
      result[name] = { frames, median: [...frames].sort((a, b) => a - b)[3], triangles, calls };
    }
    return result;
  })));
} finally {
  await game.close();
}
