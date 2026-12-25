// Relay pylon: a slim beacon that hands a tower's light on towards the ring.
// It sleeps and wakes with the relay it `follows` in theme/scenery.js.
import { TAU } from '../core/math.js';
import { taperedShaft, tier } from './masonry.js';

const HEIGHT = 20;

export function buildPylon({ stone, glow, colors, solids, anchors }) {
  tier(stone, { bottom: -3, top: 1.4, radius: 3.4, sides: 8, chamfer: 0.4 }, colors.stone);
  taperedShaft(stone, { bottom: 1.2, top: HEIGHT - 4, wide: 2, narrow: 1.05, sides: 6, courses: 5, twist: 0.12 }, colors.stone);
  stone.tube(1.9, 1.2, 1, 6, colors.trim, { at: [0, HEIGHT - 3.6, 0] });
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * TAU;
    stone.box(0.45, 5.6, 0.7, colors.trim, { at: [Math.sin(a) * 1.75, HEIGHT - 0.6, Math.cos(a) * 1.75], turn: [0, a, 0] });
    glow.box(0.35, 9, 0.2, colors.glow, { at: [Math.sin(a) * 1.68, 8.4, Math.cos(a) * 1.68], turn: [-0.055, a, 0, 'YXZ'] });
  }
  glow.tube(0, 0.95, 1.7, 6, colors.glow, { at: [0, HEIGHT + 0.45, 0], leaf: 0.08 });
  glow.tube(0.95, 0, 1.7, 6, colors.glow, { at: [0, HEIGHT - 1.25, 0], leaf: 0.08 });
  solids.push({ shape: 'cylinder', x: 0, z: 0, radius: 2.2, bottom: -3, top: HEIGHT - 2 });
  anchors.lamp = [0, HEIGHT, 0];
}
