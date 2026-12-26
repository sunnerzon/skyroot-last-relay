// The Lantern Tree: fifty metres of old trunk where the forest road parts, its
// crown in flat shelves above the pines and in violet, hung with pale lamps: the mark of Whisperwood.
import { TAU } from '../core/math.js';

const SHELVES = [[17, 9, 0.4], [23, 11.5, 2.3], [30, 10, 4.1], [36, 8.5, 5.9], [43, 7.5, 1.2]]; // height, reach, bearing

export function buildLanternTree({ stone, glow, colors, solids }) {
  let below = [0, -2, 0];
  for (let i = 0; i < 6; i++) { // the trunk winds as it climbs
    const top = [Math.sin(i * 1.3) * 1.5, 6 + i * 7.4, Math.cos(i * 1.1) * 1.3 - 1.3], middle = below.map((v, k) => (v + top[k]) / 2);
    const [dx, dy, dz] = top.map((v, k) => v - below[k]), wide = 3 - i * 0.42;
    stone.tube(wide - 0.4, wide, Math.hypot(dx, dy, dz) + 0.8, 9, colors.stone, { at: middle, turn: [Math.atan2(dz, dy), 0, -Math.atan2(dx, dy)], foot: '#3a3042', leaf: 0.3, jitter: 0.12 });
    below = top;
  }
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * TAU;
    stone.tube(0.2, 1.3, 7, 5, '#463a4b', { at: [Math.cos(a) * 3.4, 0.6, Math.sin(a) * 3.4], turn: [Math.sin(a) * 1.15, 0, -Math.cos(a) * 1.15], leaf: 0.4 });
  }
  SHELVES.forEach(([y, reach, bearing], shelf) => {
    for (const [turn, share] of [[0, 1], [2.2, 0.8], [4.2, 0.9]]) {
      const a = bearing + turn, far = reach * share, x = Math.cos(a) * far * 0.72, z = Math.sin(a) * far * 0.72, wide = 4.6 + (4 - shelf) * 0.55;
      stone.tube(0.22, 0.62, far * 0.86, 5, colors.stone, { at: [x * 0.52, y - 1, z * 0.52], turn: [Math.sin(a) * 1.35, 0, -Math.cos(a) * 1.35], leaf: 0.5 });
      stone.blob(wide, 1, colors.trim, { at: [x, y + 1.4, z], stretch: [1, 0.42, 1], foot: '#4d2f86', leaf: 1, jitter: 0.32 });
      stone.blob(wide * 0.6, 1, '#d48af0', { at: [x + 0.6, y + 3.1, z - 0.4], stretch: [1, 0.4, 1], foot: colors.trim, leaf: 1, jitter: 0.22 });
      const drop = 3 + ((shelf * 3 + turn) % 2.4);
      stone.tube(0.04, 0.04, drop, 3, '#463a4b', { at: [x * 1.15, y - drop / 2, z * 1.15], leaf: 0.6 });
      stone.tube(0.1, 0.75, 0.5, 6, '#8a4a34', { at: [x * 1.15, y - drop + 0.1, z * 1.15], leaf: 0.6 });
      glow.tube(0.62, 0.42, 1.3, 6, colors.glow, { at: [x * 1.15, y - drop - 0.7, z * 1.15] });
    }
  });
  stone.blob(4.6, 1, colors.trim, { at: [below[0], 48, below[2]], stretch: [1, 0.55, 1], foot: '#4d2f86', leaf: 1, jitter: 0.3 });
  glow.blob(1.1, 1, colors.glow, { at: [below[0], 51.6, below[2]] });
  for (let i = 0; i < 5; i++) glow.box(0.5, 1.1, 0.2, colors.glow, { at: [Math.sin(i * 1.25) * 2.75, 2.6 + i * 1.1, Math.cos(i * 1.25) * 2.75], turn: [0, i * 1.25, 0] });
  for (let i = 0; i < 9; i++) { // a ring of small lights to walk into, well clear of the road
    const a = (i / 9) * TAU + 0.2, x = Math.cos(a) * 7.6, z = Math.sin(a) * 7.6, tall = 0.9 + (i % 3) * 0.5;
    stone.tube(0.1, 0.16, tall, 5, '#cfd9d2', { at: [x, tall / 2, z], leaf: 0.6 });
    glow.tube(0.12, 0.6, 0.4, 7, i % 2 ? colors.glow : '#d9a2ff', { at: [x, tall + 0.1, z] });
  }
  solids.push({ shape: 'cylinder', x: 0, z: 0, radius: 3, bottom: -3, top: 16 }, { shape: 'cylinder', x: 0, z: 0, radius: 2, bottom: 16, top: 42 });
}
