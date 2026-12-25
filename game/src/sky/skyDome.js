// The painted sky: gradient, sun and moon discs, stars, high wisps
// and two banks of cumulus drifting round the horizon.
import * as THREE from 'three';
import { airGlsl, airUniforms, valueNoiseGlsl } from './atmosphere.js';

const vertexShader = /* glsl */ `
  varying vec3 vDirection;
  void main() {
    vDirection = position;
    vec4 clip = projectionMatrix * vec4(mat3(viewMatrix) * position, 1.0);
    gl_Position = clip.xyww;
  }
`;

const fragmentShader = /* glsl */ `
  varying vec3 vDirection;
  uniform vec3 uSolarDirection;
  ${airGlsl}
  ${valueNoiseGlsl}

  float valueNoise3(vec3 p) {
    vec2 slide = vec2(37.0, 17.0);
    float floorZ = floor(p.z), t = fract(p.z);
    return mix(valueNoise(p.xy + slide * floorZ), valueNoise(p.xy + slide * (floorZ + 1.0)), t * t * (3.0 - 2.0 * t));
  }

  float billow(vec3 p) {
    float shape = valueNoise3(p) * 0.5 + valueNoise3(p * 2.3 + 5.0) * 0.27;
    return shape + valueNoise3(p * 4.9 + 9.0) * 0.15 + valueNoise3(p * 10.7) * 0.08;
  }

  // One bank of cumulus standing round the horizon: rgb, and cover in alpha.
  // Directions are wrapped round a cylinder, so the bank has no seam.
  vec4 cumulus(vec3 dir, float size, float foot, float top, float gaps, float drift) {
    float turn = uTime * drift, c = cos(turn), s = sin(turn);
    vec2 around = normalize(dir.xz) * mat2(c, s, -s, c);
    vec3 p = vec3(around * size, dir.y * size * 1.9);
    float height = (dir.y - foot) / (top - foot);
    float bank = valueNoise(around * size * 0.42 + 11.0);
    float needed = gaps + 0.42 * height - 0.36 * bank + smoothstep(0.12, -0.08, height) * 0.5;
    float shape = billow(p);
    float body = smoothstep(needed, needed + 0.075, shape);
    if (body < 0.004) return vec4(0.0);
    vec2 sunward = normalize(uSunDirection.xz + 1e-4) * mat2(c, s, -s, c);
    float relief = shape - billow(p + vec3(sunward * 0.16, 0.2));
    float lit = clamp(0.42 + relief * 3.6 + height * 0.35, 0.0, 1.0);
    vec3 shade = mix(uHorizon, uZenith, 0.5) * 0.98;
    vec3 bright = mix(uHorizon, uGlow, 0.45) * 1.16 + 0.05 * uDaylight;
    float rim = (1.0 - smoothstep(0.0, 0.5, body)) * pow(max(dot(dir, uSunDirection), 0.0), 4.0);
    return vec4(mix(shade, bright, lit) + uGlow * rim * 0.4, body);
  }

  void main() {
    vec3 dir = normalize(vDirection);
    vec3 color = skyGradient(dir);

    if (uStars > 0.01 && dir.y > 0.0) {
      vec2 grid = vec2(atan(dir.z, dir.x) * 60.0, asin(dir.y) * 90.0);
      float seed = hash21(floor(grid));
      float spark = smoothstep(0.24, 0.0, length(fract(grid) - 0.5)) * step(0.965, seed);
      color += spark * uStars * smoothstep(0.02, 0.3, dir.y) * (0.6 + 0.4 * sin(uTime * 2.0 + seed * 900.0));
    }

    float solar = dot(dir, uSolarDirection);
    color += uGlow * smoothstep(0.99935, 0.99955, solar) * 3.0;
    vec3 moonDirection = vec3(-uSolarDirection.x, -uSolarDirection.y, uSolarDirection.z);
    float moon = dot(dir, normalize(moonDirection));
    color = mix(color, vec3(0.86, 0.9, 1.0), smoothstep(0.9996, 0.99972, moon) * uStars);

    if (dir.y > 0.0) {
      vec2 high = dir.xz / (dir.y + 0.22) + uTime * vec2(0.0016, 0.0006);
      float wisp = valueNoise(high * vec2(1.3, 5.2) + valueNoise(high * 1.7) * 2.4) * 0.6 + valueNoise(high * vec2(3.1, 14.0)) * 0.4;
      float veil = smoothstep(0.52, 0.86, wisp) * smoothstep(0.1, 0.4, dir.y) * 0.5;
      color = mix(color, mix(uHorizon, uGlow, 0.35) * 1.05, veil);
      vec4 far = cumulus(dir, 5.2, 0.015, 0.2, 0.5, 0.00035);
      color = mix(color, mix(far.rgb, uHorizon, 0.3), far.a * 0.85 * smoothstep(0.0, 0.05, dir.y));
      vec4 near = cumulus(dir, 2.6, 0.07, 0.52, 0.52, 0.0007);
      color = mix(color, near.rgb, near.a * 0.95 * smoothstep(0.02, 0.12, dir.y));
    }

    gl_FragColor = vec4(color, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

export function createSkyDome(solarDirection) {
  const material = new THREE.ShaderMaterial({
    uniforms: { ...airUniforms, uSolarDirection: { value: solarDirection } },
    vertexShader, fragmentShader, side: THREE.BackSide, depthWrite: false, depthFunc: THREE.LessEqualDepth,
  });
  const dome = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 4), material);
  dome.frustumCulled = false;
  dome.renderOrder = 5; // after opaque ground, so hidden sky costs nothing
  return dome;
}
