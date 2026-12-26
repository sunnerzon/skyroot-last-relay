// Keyboard and mouse, turned into the shared control state.
const LOOK_SPEED = 0.0023;
const moves = { KeyW: [0, 1], ArrowUp: [0, 1], KeyS: [0, -1], ArrowDown: [0, -1], KeyA: [-1, 0], ArrowLeft: [-1, 0], KeyD: [1, 0], ArrowRight: [1, 0] };
const presses = { Space: 'jumpPressed', KeyE: 'ridePressed', KeyR: 'callPressed', KeyM: 'mapPressed', Escape: 'pausePressed' };

export function createKeyboardMouse(surface) {
  const held = new Set(), pressed = new Set();
  let lookX = 0, lookY = 0, zoom = 0, choice = 0, dragging = false, captured = false, wanted = false, fingers = false;

  addEventListener('keydown', (event) => {
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    const { code } = event;
    if (moves[code] || presses[code] || code.startsWith('Shift')) event.preventDefault();
    if (!event.repeat && presses[code]) pressed.add(presses[code]);
    if (!event.repeat && /^(Digit|Numpad)[123]$/.test(code)) choice = Number(code.at(-1));
    held.add(code);
  });
  addEventListener('keyup', (event) => held.delete(event.code));
  addEventListener('blur', () => { held.clear(); dragging = false; });

  addEventListener('pointerdown', (event) => { fingers = event.pointerType === 'touch'; }, true);
  surface.addEventListener('pointerdown', (event) => {
    if (event.pointerType !== 'mouse') return;
    dragging = true;
    capture();
  });
  addEventListener('pointerup', () => { dragging = false; });
  addEventListener('mousemove', (event) => {
    // Without pointer lock (some embeds refuse it) dragging still looks around.
    if (!captured && !dragging) return;
    lookX += event.movementX * LOOK_SPEED;
    lookY += event.movementY * LOOK_SPEED;
  });
  surface.addEventListener('wheel', (event) => {
    event.preventDefault();
    zoom += Math.sign(event.deltaY);
  }, { passive: false });
  surface.addEventListener('contextmenu', (event) => event.preventDefault());
  document.addEventListener('pointerlockchange', () => {
    const before = captured;
    captured = document.pointerLockElement === surface;
    // The lock can be granted after a menu has already opened: give it back.
    if (captured && !wanted) document.exitPointerLock();
    // The browser swallows Escape while the pointer is locked.
    if (before && !captured && wanted) pressed.add('pausePressed');
  });

  function capture() {
    if (fingers) return; // a locked pointer hides where fingers are
    wanted = true;
    try {
      surface.requestPointerLock?.()?.catch?.(() => {});
    } catch { /* dragging still works */ }
  }
  function release() {
    wanted = false;
    if (captured) document.exitPointerLock();
  }

  function read() {
    let moveX = 0, moveY = 0;
    for (const code of held) {
      if (!moves[code]) continue;
      moveX += moves[code][0];
      moveY += moves[code][1];
    }
    const state = {
      moveX: Math.max(-1, Math.min(1, moveX)), moveY: Math.max(-1, Math.min(1, moveY)), lookX, lookY, zoom, choice,
      run: held.has('ShiftLeft') || held.has('ShiftRight'), jumpHeld: held.has('Space'),
    };
    for (const name of pressed) state[name] = true;
    pressed.clear();
    lookX = lookY = zoom = choice = 0;
    return state;
  }

  return { read, capture, release };
}
