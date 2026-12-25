// Weathered cloth for flags, sails and awnings: flat pieces seen from both sides.

/** Draws a convex piece of cloth through `points`; the back shows the darker shade. */
export function cloth(b, points, color, shade) {
  const front = [], back = [];
  for (let i = 1; i + 1 < points.length; i++) {
    front.push(points[0], points[i], points[i + 1]);
    back.push(points[0], points[i + 1], points[i]);
  }
  b.faces(front, color, { leaf: 0.9 });
  b.faces(back, shade, { leaf: 0.9 });
}

/** A pennant in two folds, flying from a pole at (x, z) towards +x. */
export function pennant(b, { x, y, z, length, drop, sway = 0.5 }, color, shade) {
  const middle = [x + length * 0.5, y - drop * 0.42, z + sway];
  cloth(b, [[x, y, z], [x, y - drop, z], [middle[0], middle[1] - drop * 0.3, middle[2]], [middle[0], middle[1] + drop * 0.3, middle[2]]], color, shade);
  cloth(b, [[middle[0], middle[1] + drop * 0.3, middle[2]], [middle[0], middle[1] - drop * 0.3, middle[2]], [x + length, y - drop * 0.35, z - sway * 0.6]], shade, color);
}
