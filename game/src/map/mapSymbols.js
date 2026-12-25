// Small drawings shared by the world map and the minimap.
const TAU = Math.PI * 2;

/** Outlined silhouettes in a unit box, so every landmark reads as itself. */
const silhouettes = {
  spire: [[-0.18, 1], [-0.1, -0.5], [0, -1], [0.1, -0.5], [0.18, 1]],
  arch: [[-0.85, 0.9], [-0.75, -0.3], [-0.3, -0.75], [0.3, -0.75], [0.75, -0.3], [0.85, 0.9], [0.45, 0.9], [0.35, 0], [0, -0.3], [-0.35, 0], [-0.45, 0.9]],
  stoneRing: [[-0.95, 0.7], [-0.95, -0.1], [-0.6, -0.1], [-0.6, 0.35], [-0.25, 0.35], [-0.25, -0.65], [0.25, -0.65], [0.25, 0.35], [0.6, 0.35], [0.6, -0.1], [0.95, -0.1], [0.95, 0.7]],
  beacon: [[-0.4, 1], [-0.24, -0.35], [-0.42, -0.35], [-0.42, -0.5], [0, -1], [0.42, -0.5], [0.42, -0.35], [0.24, -0.35], [0.4, 1]],
  greatTree: [[-0.14, 1], [-0.14, 0.35], [-0.85, 0.2], [-0.8, -0.4], [-0.3, -0.9], [0.3, -0.9], [0.8, -0.4], [0.85, 0.2], [0.14, 0.35], [0.14, 1]],
  steppedTemple: [[-1, 0.8], [-1, 0.35], [-0.65, 0.35], [-0.65, -0.1], [-0.3, -0.1], [-0.3, -0.65], [0.3, -0.65], [0.3, -0.1], [0.65, -0.1], [0.65, 0.35], [1, 0.35], [1, 0.8]],
  twinStones: [[-0.75, 0.9], [-0.65, -0.8], [-0.25, -0.95], [-0.15, 0.65], [0.15, 0.65], [0.3, -0.6], [0.7, -0.45], [0.75, 0.9]],
};

export function drawLandmark(context, x, y, radius, landmark, found, colors) {
  context.save();
  context.translate(x, y);
  context.beginPath();
  context.arc(0, 0, radius, 0, TAU);
  context.fillStyle = found ? colors.paper : colors.unknown;
  context.fill();
  context.lineWidth = Math.max(1.5, radius * 0.13);
  context.strokeStyle = colors.ink;
  context.setLineDash(found ? [] : [radius * 0.34, radius * 0.26]);
  context.stroke();
  context.setLineDash([]);
  context.beginPath();
  for (const [px, py] of silhouettes[landmark.model] || silhouettes.spire) context.lineTo(px * radius * 0.62, py * radius * 0.62);
  context.closePath();
  context.fillStyle = colors.ink;
  context.globalAlpha = found ? 1 : 0.42;
  context.fill();
  context.restore();
}

export function drawArrow(context, x, y, radius, yaw, color, edge) {
  context.save();
  context.translate(x, y);
  context.rotate(-yaw);
  context.beginPath();
  context.moveTo(0, -radius);
  context.lineTo(radius * 0.72, radius * 0.8);
  context.lineTo(0, radius * 0.42);
  context.lineTo(-radius * 0.72, radius * 0.8);
  context.closePath();
  context.lineWidth = radius * 0.34;
  context.lineJoin = 'round';
  context.strokeStyle = edge;
  context.stroke();
  context.fillStyle = color;
  context.fill();
  context.restore();
}

export function drawWaypoint(context, x, y, radius, color, edge) {
  context.save();
  context.translate(x, y);
  context.beginPath();
  context.arc(0, -radius * 1.25, radius * 0.8, Math.PI * 0.85, Math.PI * 0.15);
  context.lineTo(0, 0);
  context.closePath();
  context.lineWidth = radius * 0.3;
  context.lineJoin = 'round';
  context.strokeStyle = edge;
  context.stroke();
  context.fillStyle = color;
  context.fill();
  context.beginPath();
  context.arc(0, -radius * 1.25, radius * 0.28, 0, TAU);
  context.fillStyle = edge;
  context.fill();
  context.restore();
}

export function drawSkiff(context, x, y, radius, yaw, color, edge) {
  context.save();
  context.translate(x, y);
  context.rotate(-yaw);
  context.beginPath();
  context.moveTo(0, -radius * 1.2);
  context.quadraticCurveTo(radius * 0.9, -radius * 0.1, radius * 0.55, radius);
  context.lineTo(-radius * 0.55, radius);
  context.quadraticCurveTo(-radius * 0.9, -radius * 0.1, 0, -radius * 1.2);
  context.lineWidth = radius * 0.4;
  context.strokeStyle = edge;
  context.stroke();
  context.fillStyle = color;
  context.fill();
  context.restore();
}

/** Text with a paper-coloured halo so it reads on any ground. */
export function drawLabel(context, words, x, y, font, color, halo) {
  context.font = font;
  context.textAlign = 'center';
  context.textBaseline = 'middle';
  context.lineJoin = 'round';
  context.lineWidth = 4;
  context.strokeStyle = halo;
  context.strokeText(words, x, y);
  context.fillStyle = color;
  context.fillText(words, x, y);
}
