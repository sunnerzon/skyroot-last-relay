// Copperwind's wind towers: a banded stone tower with five turning sails.
import { TAU } from '../core/math.js';
import { cloth, pennant } from './cloth.js';
import { taperedShaft, tier } from './masonry.js';

const HUB = 23, SAIL = 12.5;

/** The mill that marks Copperwind from the air: gold rims, long streamers and a ring of flags to walk among. */
export function buildCrownMill(parts) {
  const { stone, glow, colors, solids } = parts, gold = '#ffb42e', coral = '#e2502a', cream = '#fff0cc';
  buildWindmill(parts, { bright: coral, pale: gold, rim: '#ffb84a' });
  for (const y of [9.6, 16.6]) stone.tube(4.45 - y * 0.085, 4.5 - y * 0.085, 0.5, 8, gold, { at: [0, y, 0], leaf: 0.4 });
  glow.blob(0.8, 1, '#ffc867', { at: [0, 27.2, 0] });
  stone.tube(0.07, 0.12, 5, 5, '#7d4f38', { at: [0, 29.4, 0] });
  for (const [y, length, color, shade] of [[31.8, 10, coral, '#a93c22'], [30.1, 8, gold, '#d08a1e']]) pennant(stone, { x: 0, y, z: 0, length, drop: 1.4, sway: 1.1 }, color, shade);
  for (const side of [-1, 1]) { // banners down the shaft
    const x = side * 3.7;
    cloth(stone, [[x, 18.6, 1], [x, 18.6, -1], [x * 1.2, 7, -1], [x * 1.23, 5.6, 0], [x * 1.2, 7, 1]], side < 0 ? coral : gold, cream);
  }
  tier(stone, { bottom: -3, top: 0.08, radius: 9.6, sides: 16, chamfer: 0.04 }, '#e0a86c');
  for (let i = 0; i < 10; i++) {
    const a = ((i + 0.5) / 10) * TAU, x = Math.sin(a) * 8.8, z = Math.cos(a) * 8.8, height = i % 2 ? 4.4 : 5.4;
    stone.tube(0.06, 0.1, height, 5, '#7d4f38', { at: [x, height / 2, z] });
    pennant(stone, { x, y: height - 0.1, z, length: 2, drop: 0.9, sway: 0.3 }, [coral, gold, cream][i % 3], '#a93c22');
    solids.push({ shape: 'cylinder', x, z, radius: 0.2, bottom: -1, top: height });
  }
}

export function buildWindmill({ stone, glow, colors, solids, addMoving }, { bright = '#d5805a', pale = '#f5e6c8', rim } = {}) {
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
        if (rim) hub.box(0.2, SAIL - 2, 0.2, rim, { at: at(-0.3, SAIL / 2 + 1, 0), turn: [0, 0, a] }); // seen even against the sun
        const root = [0.15, 2.4], tip = [0.15, SAIL], belly = 3.1;
        const sheet = [at(...root, 0), at(belly * 0.7, 3.2, 0.9), at(belly, 7, 1.1), at(belly * 0.55, 10.8, 0.7), at(...tip, 0)];
        for (let k = 1; k + 1 < sheet.length; k++) {
          sails.faces([sheet[0], sheet[k], sheet[k + 1]], k === 2 ? bright : i % 2 ? pale : '#f5e6c8', { leaf: 0.9 });
          sails.faces([sheet[0], sheet[k + 1], sheet[k]], k === 2 ? '#b96649' : '#e3cda8', { leaf: 0.9 });
        }
      }
    },
  });
  solids.push({ shape: 'cylinder', x: 0, z: 0, radius: 5.8, bottom: -4, top: 2.2 }, { shape: 'cylinder', x: 0, z: 0, radius: 3.8, bottom: 0, top: 22 });
}
