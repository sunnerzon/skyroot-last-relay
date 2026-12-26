// Gamepad in the standard layout: sticks to move and look, A jumps, X uses
// what is here, B calls the skiff, Y opens the map, Start pauses,
// left, up and right on the cross choose the first, second and third of what is offered.
const DEAD = 0.18, LOOK_SPEED = 2.6, LONGEST_GAP = 0.05;
const presses = [[0, 'jumpPressed'], [2, 'ridePressed'], [1, 'callPressed'], [3, 'mapPressed'], [9, 'pausePressed']], choices = [14, 12, 15];

export function createGamepad() {
  let before = new Set(), last = 0;
  const bend = (value) => (Math.abs(value) < DEAD ? 0 : (value - Math.sign(value) * DEAD) / (1 - DEAD));

  /** Outside play, A presses the first button on show. */
  function press() {
    if (document.body.dataset.state !== 'playing') [...document.querySelectorAll('section button')].find((one) => one.offsetParent && !one.disabled)?.click();
  }

  function read() {
    const pad = [...(navigator.getGamepads?.() ?? [])].find((one) => one?.connected && one.mapping === 'standard');
    if (!pad) return {};
    const now = performance.now(), turn = LOOK_SPEED * Math.min((now - last) / 1000, LONGEST_GAP);
    last = now;
    const down = new Set(pad.buttons.flatMap(({ pressed }, i) => (pressed ? [i] : []))), [moveX, moveY, lookX, lookY] = pad.axes.map(bend);
    const state = { moveX, moveY: -moveY, lookX: lookX * turn, lookY: lookY * turn, run: down.has(5) || down.has(7), jumpHeld: down.has(0) };
    for (const [button, name] of presses) state[name] = down.has(button) && !before.has(button);
    state.choice = choices.findIndex((button) => down.has(button) && !before.has(button)) + 1;
    before = down;
    if (state.jumpPressed) press();
    return state;
  }
  return { read };
}
