// Shader functions that turn the painted rock and grass textures into detail.
// The result is a multiplier around 1, so the colours underneath stay in charge.
export const rockGrainGlsl = /* glsl */ `
  uniform sampler2D uRockGrain;
  vec3 grainOf(vec3 texel, vec3 mean) {
    vec3 ratio = texel / mean;
    return clamp(mix(vec3(dot(ratio, vec3(0.45, 0.45, 0.1))), ratio, 0.3), 0.3, 2.0);
  }
  /** Rock projected from three sides, so no face is ever stretched. */
  vec3 rockGrainAt(vec3 p, vec3 facing) {
    vec3 share = pow(abs(facing), vec3(4.0));
    share /= share.x + share.y + share.z;
    vec3 texel = texture2D(uRockGrain, p.zy).rgb * share.x + texture2D(uRockGrain, p.xz).rgb * share.y
      + texture2D(uRockGrain, p.xy).rgb * share.z;
    return grainOf(texel, vec3(0.558, 0.342, 0.223));
  }
`;

/** Needs rockGrainGlsl in front of it. */
export const grassGrainGlsl = /* glsl */ `
  uniform sampler2D uGrassGrain;
  vec3 grassGrainAt(vec2 uv) { return grainOf(texture2D(uGrassGrain, uv).rgb, vec3(0.445, 0.191, 0.033)); }
`;
