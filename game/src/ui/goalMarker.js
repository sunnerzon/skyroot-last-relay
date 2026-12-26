// A marker over the goal itself. When the goal is out of view it waits at the
// edge of the screen and points the way.
import * as THREE from 'three';
import { element, onChange } from './element.js';
import { icon } from './icons.js';
import { readable } from './distance.js';

const SIGNS = { glideCatch: 'tide', gateRun: 'gate', wispChase: 'wisp', windFlight: 'stream', wonder: 'wonder' };
const LIFT = { glideCatch: 0, gateRun: 4.5, wispChase: 0, windFlight: 0 };
const NEAR = 9, MARGIN = 12, ARROW = 44; // px: kept clear at the screen's edge, and from the middle to the arrow's point
// How high the waiting marker may sit; a short screen has thumb buttons under it and the wind gauge above.
const TALL = { low: -0.52, high: 0.34 }, SHORT = { low: -0.2, high: 0 };

export function createGoalMarker(root, { theme }) {
  const arrow = element('div', 'goal-arrow', root), sign = element('div', 'goal-sign', root), far = element('div', 'goal-far', root);
  const spot = new THREE.Vector3(), { colors } = theme.quest;
  const tint = onChange((color) => { root.style.setProperty('--trial', color); });
  const choose = onChange((kind) => {
    sign.innerHTML = icon(SIGNS[kind] ?? 'core');
    root.dataset.kind = kind;
  });
  const away = onChange((metres) => { far.textContent = theme.text.metres(metres); });

  // The sign and its words as drawn, in either look; digits are all one width, so few changes need measuring.
  const reach = { x: ARROW, down: ARROW };
  const measure = onChange(() => {
    root.classList.remove('off');
    const size = root.dataset.kind === 'place' || root.dataset.kind === 'wonder' ? 0.8 : 1;
    reach.x = Math.max(ARROW, (Math.max(sign.offsetWidth, far.offsetWidth) / 2) * size) + MARGIN;
    reach.down = Math.max(ARROW, (sign.offsetHeight / 2 + 2 + far.offsetHeight) * size) + MARGIN;
  });

  /** `goal` is { kind, target, wind, metres } or null; without `metres` the distance over ground is told. */
  function update(goal, position, camera) {
    const distance = goal ? Math.hypot(goal.target.x - position.x, goal.target.z - position.z) : 0;
    root.hidden = !goal || distance < NEAR;
    if (root.hidden) return;
    choose(goal.kind);
    tint(theme.windRoads.kinds[goal.wind]?.color ?? colors.trials[goal.kind] ?? (goal.kind === 'wonder' ? colors.light : colors.amber));
    away(readable(goal.metres ?? distance));
    measure(`${goal.kind} ${far.textContent.length} ${innerWidth} ${innerHeight} ${root.parentNode.hidden}`);
    const edge = 1 - (reach.x * 2) / innerWidth, floor = (reach.down * 2) / innerHeight - 1, wait = innerHeight <= 480 ? SHORT : TALL;
    spot.set(goal.target.x, goal.target.y + (LIFT[goal.kind] ?? 3), goal.target.z).applyMatrix4(camera.matrixWorldInverse);
    const behind = spot.z > -0.1, side = { x: spot.x, y: spot.y };
    spot.applyMatrix4(camera.projectionMatrix);
    const off = behind || Math.abs(spot.x) > edge || spot.y < Math.max(-0.8, floor) || spot.y > 0.8;
    if (off) {
      if (behind) spot.set(Math.sign(side.x || 1) * edge, 0, 0);
      const x = THREE.MathUtils.clamp(spot.x, -edge, edge), y = THREE.MathUtils.clamp(spot.y, wait.low, wait.high);
      arrow.style.transform = `rotate(${Math.atan2(behind ? side.x : spot.x, behind ? 0 : spot.y - (Math.abs(spot.x) > edge ? y : 0))}rad)`;
      spot.set(x, y, 0);
    }
    root.classList.toggle('off', off);
    root.style.left = `clamp(var(--safe-x) + ${reach.x}px, ${(spot.x + 1) * 50}%, 100% - var(--safe-x) - ${reach.x}px)`;
    root.style.top = `${(1 - spot.y) * 50}%`;
  }
  return { update };
}
