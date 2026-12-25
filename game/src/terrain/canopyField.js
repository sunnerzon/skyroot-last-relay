// Where woods gather and where clearings open. Trees are planted by it and the
// ground is tinted by it, so distant forests keep their shape past tree range.
import { smoothstep } from '../core/math.js';

const TREES = ['broadleaf', 'birch', 'pine', 'willow'];
const FULL_FOREST = 50; // trees per hectare that count as closed canopy

export function createCanopyField(regions, regionField, noise) {
  const treeDensity = regions.map((region) => TREES.reduce((sum, kind) => sum + (region.flora[kind] || 0), 0) / FULL_FOREST);
  const weights = new Float32Array(regions.length);

  /** 0 in a clearing, up to about 2 in the heart of a wood. */
  function clumpAt(x, z) {
    return smoothstep(-0.18, 0.42, noise.fbm(x / 230 + 11, z / 230 - 7, 3)) * 2;
  }

  /** 0..1 how closed the canopy is. */
  function coverAt(x, z) {
    regionField.weightsAt(x, z, weights);
    let density = 0;
    for (let i = 0; i < regions.length; i++) density += weights[i] * treeDensity[i];
    return Math.min(1, density * clumpAt(x, z) * 1.3);
  }

  return { clumpAt, coverAt };
}
