// Touch: a stick that rests at the lower left and jumps under the thumb,
// look-drag on the right, and action buttons. Appears on a touch screen, or at the first touch.
import { element, onChange } from '../ui/element.js';

const STICK_REACH = 52, KNOB_REACH = 32, LOOK_SPEED = 0.0052, STICK_SHARE = 0.45;

export function createTouchControls(surface, layer, text) {
  const pressed = new Set();
  const stick = { id: null, x: 0, y: 0, moveX: 0, moveY: 0 }, looks = new Map();
  let lookX = 0, lookY = 0, zoom = 0, running = false, jumping = false, active = false;

  const base = element('div', 'stick', layer), knob = element('div', 'stick-knob', base);
  const button = (name, words) => element('button', `touch-button touch-${name}`, layer, words);
  const jump = button('jump', text.touchJump.ground), run = button('run', text.touchRun.ground), use = button('use', text.touchUse.call);
  const map = button('map', text.touchMap), pause = button('pause', text.touchPause);

  const onTouch = (node, down, up) => {
    node.addEventListener('pointerdown', (event) => {
      event.preventDefault();
      down();
    });
    for (const name of ['pointerup', 'pointercancel', 'pointerleave']) node.addEventListener(name, () => up());
  };
  const press = (node, onDown, onUp) => onTouch(node, () => {
    node.classList.add('held');
    onDown();
  }, () => {
    node.classList.remove('held');
    onUp?.();
  });
  press(jump, () => { pressed.add('jumpPressed'); jumping = true; }, () => { jumping = false; });
  press(use, () => pressed.add('touchRidePressed'));
  press(map, () => pressed.add('mapPressed'));
  press(pause, () => pressed.add('pausePressed'));
  onTouch(run, () => { running = !running; run.classList.toggle('held', running); }, () => {}); // stays on until tapped again

  /** What the Use button would do now, or null when it can do nothing. */
  const showUse = onChange((kind) => {
    use.textContent = text.touchUse[kind ?? 'call'];
    use.classList.toggle('ready', Boolean(kind));
  });

  /** The two action buttons say what they do on foot, in the air and on the skiff. */
  const showActs = onChange((way) => {
    jump.textContent = text.touchJump[way] ?? text.touchJump.ground;
    run.textContent = text.touchRun[way];
  });

  function show() {
    if (active) return;
    active = true;
    document.body.classList.add('touch');
  }
  function placeKnob() {
    knob.style.transform = `translate(${stick.moveX * KNOB_REACH}px, ${-stick.moveY * KNOB_REACH}px)`;
    base.classList.toggle('held', stick.id !== null);
  }

  if (matchMedia('(pointer: coarse)').matches) show();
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
    base.style.left = base.style.top = ''; // back to where it rests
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

  return { read, showUse, showActs };
}
