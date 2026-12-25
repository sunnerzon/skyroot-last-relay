// The ending's camera: in low from the player's side, up past the Seed, then a
// long pull back over the relit world.
import * as THREE from 'three';
import { smoothstep } from '../core/math.js';

const CLEAR = 14;

export function createFinaleCamera(camera, { seed, heightField }) {
  // Shares are of the whole ending; radius and height are around the Seed.
  const path = [
    { at: 0, turn: 0, radius: 270, height: 30, look: -10 },
    { at: 0.28, turn: 0.35, radius: 190, height: 12, look: 4 },
    { at: 0.5, turn: 0.75, radius: 330, height: 90, look: -10 },
    { at: 1, turn: 1.5, radius: 900, height: 330, look: -70 },
  ];
  const target = new THREE.Vector3();
  let bearing = 0;

  /** Starts on the side of the ring where the player stands. */
  function begin({ x, z }) { bearing = Math.atan2(x - seed.x, z - seed.z) - 0.35; }

  function update(share) {
    const next = Math.max(1, path.findIndex(({ at }) => at >= share)), from = path[next - 1], to = path[next];
    const mix = smoothstep(from.at, to.at, share), blend = (key) => from[key] + (to[key] - from[key]) * mix;
    const angle = bearing + blend('turn'), radius = blend('radius');
    const x = seed.x + Math.sin(angle) * radius, z = seed.z + Math.cos(angle) * radius;
    const floor = Math.max(heightField.groundHeight(x, z), heightField.waterLevel(x, z)) + CLEAR;
    camera.position.set(x, Math.max(floor, seed.y + blend('height')), z);
    camera.up.set(0, 1, 0);
    camera.lookAt(target.set(seed.x, seed.y + blend('look'), seed.z));
  }
  return { begin, update };
}
