// Copperwind's wind towers: a banded stone tower with five turning sails.
import { TAU } from '../core/math.js';
import { taperedShaft, tier } from './masonry.js';

const HUB = 23, SAIL = 12.5;

export function buildWindmill({ stone, glow, colors, solids, addMoving }) {
  tier(stone, { bottom: -4, top: 2.2, radius: 5.6, sides: 8, chamfer: 0.5, flare: 1 }, colors.stone);
  taperedShaft(stone, { bottom: 1.6, top: 21, wide: 4, narrow: 2.3, courses: 5, joint: 0.12 }, colors.stone, { foot: '#c08e6c' });
  for (const y of [8, 15]) stone.tube(4.3 - y * 0.085, 4.35 - y * 0.085, 0.7, 8, colors.trim, { at: [0, y, 0], leaf: 0.4 });
  stone.tube(3.4, 2.5, 1.3, 8, colors.trim, { at: [0, 21.4, 0], leaf: 0.4 });
  stone.tube(0.3, 3, 4.6, 8, '#a24d36', { at: [0, 24.2, 0], foot: colors.trim, leaf: 0.4 });
  stone.tube(0.55, 0.7, 5, 8, colors.trim, { at: [0, HUB, -2.6], turn: [Math.PI / 2, 0, 0] });
  stone.box(0.3, 5, 3.6, colors.trim, { at: [0, HUB + 1.2, 5], turn: [-0.25, 0, 0], leaf: 0.6 });
  glow.box(1.1, 2.1, 0.3, colors.glow, { at: [0, 4.3, -3.55] });
  for (const x of [-1.9, 1.9]) glow.box(0.5, 1.1, 0.3, colors.glow, { at: [x, 12, -2.6] });
  addMoving({
    at: [0, HUB, -5.1], spin: [0, 0, 0.55],
    build(sails, hub) {
      sails.blob(0.95, 1, colors.trim, { leaf: 0.5 });
      hub.ring(1.2, 0.12, 14, colors.glow);
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * TAU, cos = Math.cos(a), sin = Math.sin(a);
        const at = (across, along, z) => [across * cos - along * sin, across * sin + along * cos, z];
        sails.box(0.26, SAIL, 0.26, '#7d5038', { at: at(0, SAIL / 2, 0), turn: [0, 0, a] });
        const root = [0.15, 2.4], tip = [0.15, SAIL], belly = 3.1;
        const cloth = [at(...root, 0), at(belly * 0.7, 3.2, 0.9), at(belly, 7, 1.1), at(belly * 0.55, 10.8, 0.7), at(...tip, 0)];
        for (let k = 1; k + 1 < cloth.length; k++) {
          sails.faces([cloth[0], cloth[k], cloth[k + 1]], k === 2 ? '#d5805a' : '#f5e6c8', { leaf: 0.9 });
          sails.faces([cloth[0], cloth[k + 1], cloth[k]], k === 2 ? '#b96649' : '#e3cda8', { leaf: 0.9 });
        }
      }
    },
  });
  solids.push({ shape: 'cylinder', x: 0, z: 0, radius: 5.8, bottom: -4, top: 2.2 }, { shape: 'cylinder', x: 0, z: 0, radius: 3.8, bottom: 0, top: 22 });
}
