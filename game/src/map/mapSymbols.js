// Small drawings shared by the world map and the minimap.
const TAU = Math.PI * 2;

/** Outlined silhouettes in a unit box, so every landmark reads as itself. */
const silhouettes = {
  heartRing: [[-0.18, -0.95], [-0.7, -0.68], [-0.95, 0], [-0.7, 0.68], [0, 0.95], [0.7, 0.68], [0.95, 0], [0.7, -0.68], [0.18, -0.95], [0.1, -0.55], [0.45, -0.42], [0.58, 0], [0.42, 0.42], [0, 0.58], [-0.42, 0.42], [-0.58, 0], [-0.45, -0.42], [-0.1, -0.55]],
  glasswaterRelay: [[-0.42, 1], [-0.16, 0.6], [-0.12, -0.1], [-0.62, -0.42], [-0.58, -0.95], [-0.28, -0.5], [0.28, -0.5], [0.58, -0.95], [0.62, -0.42], [0.12, -0.1], [0.16, 0.6], [0.42, 1]],
  steppedFalls: [[-0.9, -0.8], [0.1, -0.8], [0.1, -0.1], [0.55, -0.1], [0.55, 0.55], [0.95, 0.55], [0.95, 0.9], [-0.1, 0.9], [-0.1, 0.4], [-0.5, 0.4], [-0.5, -0.35], [-0.9, -0.35]],
  columnGate: [[-0.8, 0.95], [-0.8, -0.8], [0.8, -0.8], [0.8, 0.95], [0.4, 0.95], [0.4, -0.35], [-0.4, -0.35], [-0.4, 0.95]],
  lookout: [[-0.35, 1], [-0.2, -0.05], [-0.8, -0.25], [-0.8, -0.5], [0, -0.95], [0.8, -0.5], [0.8, -0.25], [0.2, -0.05], [0.35, 1]],
  kiteVillage: [[0, -0.95], [0.6, -0.3], [0.1, 0.35], [0.35, 0.95], [-0.35, 0.95], [-0.1, 0.35], [-0.6, -0.3]],
  lanternTree: [[-0.14, 0.95], [-0.14, 0.25], [-0.85, 0.2], [-0.5, -0.2], [-0.7, -0.3], [0, -0.95], [0.7, -0.3], [0.5, -0.2], [0.85, 0.2], [0.14, 0.25], [0.14, 0.95]],
  windpostCamp: [[-0.95, 0.75], [-0.1, -0.85], [0.75, 0.75], [0.2, 0.75], [-0.1, 0.05], [-0.4, 0.75]],
};
silhouettes.copperwindRelay = silhouettes.whisperwoodRelay = silhouettes.glasswaterRelay;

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
  for (const [px, py] of silhouettes[landmark.model] || silhouettes.lookout) context.lineTo(px * radius * 0.62, py * radius * 0.62);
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
  context.lineJoin = 'round';
  for (const [wide, tone] of [[0.72, '#172a32'], [0.38, edge]]) {
    context.lineWidth = radius * wide;
    context.strokeStyle = tone;
    context.stroke();
  }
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

/** Words on a plate, for the few things that must be found at a glance. */
export function drawTag(context, words, x, y, pixels, font, color, plate) {
  context.font = font;
  const wide = context.measureText(words).width + pixels * 0.8, tall = pixels * 1.36;
  context.beginPath();
  context.roundRect(x - wide / 2, y - tall / 2, wide, tall, pixels * 0.32);
  context.fillStyle = plate;
  context.fill();
  context.textAlign = 'center';
  context.textBaseline = 'middle';
  context.fillStyle = color;
  context.fillText(words, x, y + pixels * 0.06);
}

/** Text with a paper-coloured halo so it reads on any ground. */
export function drawLabel(context, words, x, y, font, color, halo, haloWidth = 4) {
  context.font = font;
  context.textAlign = 'center';
  context.textBaseline = 'middle';
  context.lineJoin = 'round';
  context.lineWidth = haloWidth;
  context.strokeStyle = halo;
  context.strokeText(words, x, y);
  context.fillStyle = color;
  context.fillText(words, x, y);
}
