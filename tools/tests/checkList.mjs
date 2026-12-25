// Runs named checks one after another and keeps the score. A check fails when
// it throws, or when the page reported any trouble while it ran.
export function createCheckList(openGameBrowser) {
  const results = [], strangers = [];
  let game = null;

  async function openGame(options) {
    game = await openGameBrowser(options);
    const { close } = game;
    return Object.assign(game, { close: () => { strangers.push(...game.strangers); return close(); } });
  }
  async function check(name, run) {
    const troublesBefore = game.problems.length, start = Date.now();
    let passed = false, detail = '';
    try {
      detail = await run() ?? '';
      const troubles = game.problems.slice(troublesBefore);
      if (troubles.length) throw new Error(troubles[0]);
      passed = true;
    } catch (error) {
      detail = String(error.message || error).slice(0, 400);
    }
    results.push(passed);
    console.log(`${passed ? 'PASS' : 'FAIL'}  ${name}  ${((Date.now() - start) / 1000).toFixed(1)} s${detail ? `  (${detail})` : ''}`);
  }
  const failed = () => results.filter((passed) => !passed).length;
  return { openGame, check, expect, metres, strangers, failed, count: () => results.length };
}

function expect(condition, message) {
  if (!condition) throw new Error(message);
}
const metres = (value) => `${value.toFixed(1)} m`;
