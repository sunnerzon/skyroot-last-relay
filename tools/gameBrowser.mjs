// Opens the game in one headless browser and records everything that goes wrong.
import { createRequire } from 'node:module';
import { serveGame } from '../serve.ts';

const { chromium } = createRequire(import.meta.url)('playwright'); // found through NODE_PATH
const FLAGS = ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'];

export async function openGameBrowser({ width = 1280, height = 720, ...options } = {}) {
  const { server, url } = await serveGame();
  const browser = await chromium.launch({ args: FLAGS });
  const context = await browser.newContext({ viewport: { width, height }, ...options });
  const problems = [], strangers = [];

  // Nothing may leave the local server, and any attempt is a failure.
  await context.route((address) => !address.href.startsWith(url), (route) => {
    strangers.push(route.request().url());
    return route.abort();
  });

  async function openPage(query) {
    const page = await context.newPage();
    page.setDefaultTimeout(240_000);
    page.on('pageerror', (error) => problems.push(`error: ${error.stack || error}`));
    page.on('console', (message) => {
      if (['error', 'warning'].includes(message.type()) && !/GPU stall|swiftshader/i.test(message.text())) problems.push(`${message.type()}: ${message.text()}`);
    });
    page.on('response', (response) => { if (response.status() >= 400) problems.push(`${response.status()} ${response.url()}`); });
    await page.goto(url + query);
    return page;
  }
  /** Waits for a condition in the page, giving up at once if the page throws. */
  async function waitUntil(page, condition) {
    let stop;
    const crashed = new Promise((_, failed) => {
      stop = setInterval(() => problems.some((problem) => problem.startsWith('error: ')) && failed(new Error('The page threw an error')), 250);
    });
    try {
      await Promise.race([page.waitForFunction(condition), crashed]);
    } finally {
      clearInterval(stop);
    }
  }
  async function close() {
    await browser.close();
    server.closeAllConnections();
    await new Promise((done) => server.close(done));
  }
  return { context, openPage, waitUntil, close, problems, strangers };
}
