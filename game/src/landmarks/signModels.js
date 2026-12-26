// Fork signs: a tall striped post with one painted arm for every road. The
// picture on an arm stands for the place it leads to, on both of its sides.
const LOOKS = {
  ring: { board: '#f6e8ce', ink: '#3b3a4a' }, drop: { board: '#2f9aa0', ink: '#f6fbf4' }, sail: { board: '#c8532f', ink: '#ffe3b4' },
  pine: { board: '#24564c', ink: '#c9f3dc' }, kite: { board: '#ffc867', ink: '#a2331f' }, mill: { board: '#8f3d2a', ink: '#ffd9a0' },
  tower: { board: '#4f5a7a', ink: '#e4ecff' }, boat: { board: '#1d3e64', ink: '#ffc867' },
};
const box = (x, y, w, h) => [[x - w, y - h], [x + w, y - h], [x + w, y + h], [x - w, y + h]];

/** Each picture as convex shapes in a square from -1 to 1, y up. */
const PICTURES = {
  ring: [...Array(8)].map((_, i) => {
    const at = (k, r) => [Math.sin((k / 9) * Math.PI * 2 + 0.36) * r, Math.cos((k / 9) * Math.PI * 2 + 0.36) * r];
    return [at(i, 0.5), at(i, 0.95), at(i + 1, 0.95), at(i + 1, 0.5)];
  }),
  drop: [[[0, 1], [-0.62, -0.1], [-0.5, -0.65], [0, -0.92], [0.5, -0.65], [0.62, -0.1]]],
  sail: [[[-0.1, 1], [-0.1, -0.45], [0.85, -0.45]], [[-0.25, 0.7], [-0.8, -0.45], [-0.25, -0.45]], [[-0.9, -0.6], [-0.55, -0.95], [0.6, -0.95], [0.95, -0.6]]],
  pine: [[[0, 1], [-0.55, 0.2], [0.55, 0.2]], [[0, 0.5], [-0.75, -0.55], [0.75, -0.55]], box(0, -0.75, 0.14, 0.22)],
  kite: [[[0, 1], [-0.62, 0.25], [0, -0.55], [0.62, 0.25]], [[0, -0.5], [-0.3, -0.95], [0.3, -0.95]]],
  mill: [...[0, 1, 2, 3].map((i) => { const a = i * 1.571 + 0.5, at = (r, off) => [Math.sin(a + off) * r, Math.cos(a + off) * r + 0.2]; return [at(0.08, 0), at(0.8, -0.05), at(0.8, 0.4)]; }), [[-0.12, 0.1], [0.12, 0.1], [0.34, -0.98], [-0.34, -0.98]]],
  tower: [[[0, 1], [-0.75, 0.42], [0.75, 0.42]], box(0, 0.12, 0.55, 0.2), box(-0.4, -0.5, 0.1, 0.45), box(0.4, -0.5, 0.1, 0.45)],
  boat: [[[0, 1], [0, -0.3], [0.7, -0.3]], [[-0.95, -0.42], [-0.6, -0.9], [0.6, -0.9], [0.95, -0.42]]],
};

export function buildForkSign({ stone, solids, arms }) {
  const height = 3.1 + arms.length * 1.35;
  for (let i = 0; i < 6; i++) stone.tube(0.17, 0.19, height / 6, 7, i % 2 ? '#f5e6c8' : '#b8402a', { at: [0, (height / 6) * (i + 0.5), 0], leaf: 0.5 });
  stone.tube(0.55, 0.85, 0.7, 6, '#b9a78c', { at: [0, 0.2, 0], jitter: 0.05 });
  stone.blob(0.32, 1, '#ffc867', { at: [0, height + 0.15, 0] });
  arms.forEach(({ sign, yaw }, i) => {
    const y = height - 0.85 - i * 1.35, { board, ink } = LOOKS[sign], cos = Math.cos(yaw), sin = Math.sin(yaw);
    const place = (along, up, out) => [along * cos + out * sin, y + up, -along * sin + out * cos];
    for (const side of [1, -1]) {
      const plate = (points, out, color) => {
        for (let k = 1; k + 1 < points.length; k++) {
          const corners = [points[0], points[k], points[k + 1]].map(([along, up]) => place(along, up, out * side));
          const turn = (points[k][0] - points[0][0]) * (points[k + 1][1] - points[0][1]) - (points[k][1] - points[0][1]) * (points[k + 1][0] - points[0][0]);
          stone.faces(turn * side > 0 ? corners : corners.reverse(), color, { leaf: 0.6 });
        }
      };
      plate([[0.1, -0.56], [2.7, -0.56], [3.5, 0], [2.7, 0.56], [0.1, 0.56]], 0.24, '#5a3a28');
      plate([[0.2, -0.46], [2.65, -0.46], [3.32, 0], [2.65, 0.46], [0.2, 0.46]], 0.26, board);
      for (const shape of PICTURES[sign]) plate(shape.map(([across, up]) => [1.15 + across * 0.42 * side, up * 0.4]), 0.28, ink);
      plate([[2.1, -0.24], [2.45, -0.24], [2.8, 0], [2.45, 0.24], [2.1, 0.24], [2.4, 0]].slice(1, 4).concat([[2.4, 0]]), 0.28, ink);
    }
    stone.box(3, 0.1, 0.46, '#5a3a28', { at: place(1.55, 0.56, 0), turn: [0, yaw, 0] });
  });
  solids.push({ shape: 'cylinder', x: 0, z: 0, radius: 0.45, bottom: -1, top: height });
}
