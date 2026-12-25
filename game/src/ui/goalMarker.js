// A marker over the goal itself. When the goal is out of view it waits at the
// edge of the screen and points the way.
import * as THREE from 'three';
import { element, onChange } from './element.js';
import { icon } from './icons.js';
import { readable } from './distance.js';

const SIGNS = { glideCatch: 'tide', gateRun: 'gate', wispChase: 'wisp', wonder: 'wonder' };
const LIFT = { glideCatch: 0, gateRun: 4.5, wispChase: 0 };
const NEAR = 9, EDGE = { x: 0.93, low: -0.52, high: 0.34 };

export function createGoalMarker(root, { theme }) {
  const arrow = element('div', 'goal-arrow', root), sign = element('div', 'goal-sign', root), far = element('div', 'goal-far', root);
  const spot = new THREE.Vector3(), { colors } = theme.quest;
  const choose = onChange((kind) => {
    sign.innerHTML = icon(SIGNS[kind] ?? 'core');
    root.dataset.kind = kind;
    root.style.setProperty('--trial', colors.trials[kind] ?? (kind === 'wonder' ? colors.light : colors.amber));
  });
  const away = onChange((metres) => { far.textContent = theme.text.metres(metres); });

  /** `goal` is { kind, target, metres } or null; without `metres` the distance over ground is told. */
  function update(goal, position, camera) {
    const distance = goal ? Math.hypot(goal.target.x - position.x, goal.target.z - position.z) : 0;
    root.hidden = !goal || distance < NEAR;
    if (root.hidden) return;
    choose(goal.kind);
    away(readable(goal.metres ?? distance));
    spot.set(goal.target.x, goal.target.y + (LIFT[goal.kind] ?? 3), goal.target.z).applyMatrix4(camera.matrixWorldInverse);
    const behind = spot.z > -0.1, side = { x: spot.x, y: spot.y };
    spot.applyMatrix4(camera.projectionMatrix);
    const off = behind || Math.abs(spot.x) > EDGE.x || spot.y < -0.8 || spot.y > 0.8;
    if (off) {
      if (behind) spot.set(Math.sign(side.x || 1) * EDGE.x, 0, 0);
      const x = THREE.MathUtils.clamp(spot.x, -EDGE.x, EDGE.x), y = THREE.MathUtils.clamp(spot.y, EDGE.low, EDGE.high);
      arrow.style.transform = `rotate(${Math.atan2(behind ? side.x : spot.x, behind ? 0 : spot.y - (Math.abs(spot.x) > EDGE.x ? y : 0))}rad)`;
      spot.set(x, y, 0);
    }
    root.classList.toggle('off', off);
    root.style.left = `${(spot.x + 1) * 50}%`;
    root.style.top = `${(1 - spot.y) * 50}%`;
  }
  return { update };
}
