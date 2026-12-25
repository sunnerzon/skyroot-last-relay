// The one conversion between world metres and map pixels. North (-z) is up.

/** World position to a pixel on a square map `pixels` wide. */
export const worldToMap = (x, z, size, pixels) => ({ u: (x / size + 0.5) * pixels, v: (z / size + 0.5) * pixels });

/** Pixel on a square map back to the world position it shows. */
export const mapToWorld = (u, v, size, pixels) => ({ x: (u / pixels - 0.5) * size, z: (v / pixels - 0.5) * size });
