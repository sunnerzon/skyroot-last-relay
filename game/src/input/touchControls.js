// Touch: a floating stick under the left thumb, look-drag on the right, and
// round buttons. Appears at the first touch.
const STICK_REACH = 52, LOOK_SPEED = 0.0052, STICK_SHARE = 0.45;

export function createTouchControls(surface, layer, text) {
  const pressed = new Set();
  const stick = { id: null, x: 0, y: 0, moveX: 0, moveY: 0 }, looks = new Map();
  let lookX = 0, lookY = 0, zoom = 0, running = false, jumping = false, active = false;

  const element = (className, label, parent = layer) => {
    const node = document.createElement(label === undefined ? 'div' : 'button');
    node.className = className;
    if (label !== undefined) node.textContent = label;
    parent.append(node);
    return node;
  };
  const base = element('stick'), knob = element('stick-knob', undefined, base);
  const buttons = element('touch-buttons');
  const jump = element('touch-button jump', text.touchJump, buttons), run = element('touch-button run', text.touchRun, buttons);
  const ride = element('touch-button ride', text.touchRide, buttons), map = element('touch-button map', text.touchMap, buttons);

  const press = (node, onDown, onUp) => {
    node.addEventListener('pointerdown', (event) => {
      event.preventDefault();
      node.classList.add('down');
      onDown();
    });
    for (const name of ['pointerup', 'pointercancel', 'pointerleave']) {
      node.addEventListener(name, () => {
        node.classList.remove('down');
        onUp?.();
      });
    }
  };
  press(jump, () => { pressed.add('jumpPressed'); jumping = true; }, () => { jumping = false; });
  press(run, () => { running = !running; run.classList.toggle('on', running); });
  press(ride, () => pressed.add('touchRidePressed'));
  press(map, () => pressed.add('mapPressed'));

  function show() {
    if (active) return;
    active = true;
    document.body.classList.add('touch');
  }
  function placeKnob() {
    knob.style.transform = `translate(${stick.moveX * STICK_REACH}px, ${-stick.moveY * STICK_REACH}px)`;
    base.classList.toggle('held', stick.id !== null);
  }

  addEventListener('pointerdown', (event) => { if (event.pointerType === 'touch') show(); }, true);
  surface.addEventListener('pointerdown', (event) => {
    if (event.pointerType !== 'touch') return;
    event.preventDefault();
    if (stick.id === null && event.clientX < innerWidth * STICK_SHARE) {
      Object.assign(stick, { id: event.pointerId, x: event.clientX, y: event.clientY });
      base.style.left = `${event.clientX}px`;
      base.style.top = `${event.clientY}px`;
      placeKnob();
    } else looks.set(event.pointerId, { x: event.clientX, y: event.clientY });
  });
  addEventListener('pointermove', (event) => {
    if (event.pointerId === stick.id) {
      const dx = event.clientX - stick.x, dy = event.clientY - stick.y, length = Math.max(STICK_REACH, Math.hypot(dx, dy));
      stick.moveX = dx / length;
      stick.moveY = -dy / length;
      placeKnob();
    } else if (looks.has(event.pointerId)) {
      const last = looks.get(event.pointerId);
      const spread = () => { const [a, b] = [...looks.values()]; return Math.hypot(a.x - b.x, a.y - b.y); };
      const before = looks.size === 2 ? spread() : 0;
      if (looks.size === 1) {
        lookX += (event.clientX - last.x) * LOOK_SPEED;
        lookY += (event.clientY - last.y) * LOOK_SPEED;
      }
      last.x = event.clientX;
      last.y = event.clientY;
      if (looks.size === 2) zoom += (before - spread()) * 0.04;
    }
  });
  const lift = (event) => {
    looks.delete(event.pointerId);
    if (event.pointerId !== stick.id) return;
    Object.assign(stick, { id: null, moveX: 0, moveY: 0 });
    placeKnob();
  };
  addEventListener('pointerup', lift);
  addEventListener('pointercancel', lift);

  function read() {
    const state = { moveX: stick.moveX, moveY: stick.moveY, lookX, lookY, zoom, run: running && stick.id !== null, jumpHeld: jumping };
    for (const name of pressed) state[name] = true;
    pressed.clear();
    lookX = lookY = zoom = 0;
    return state;
  }

  return { read };
}
