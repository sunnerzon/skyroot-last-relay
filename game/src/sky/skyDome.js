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

  float ringNoise(float turn, float count, float seed) {
    float at = turn * count, id = floor(at), t = fract(at);
    float here = hash21(vec2(mod(id, count), seed)), next = hash21(vec2(mod(id + 1.0, count), seed));
    return mix(here, next, t * t * (3.0 - 2.0 * t));
  }

  // Domes scattered over a grid that closes on itself after "period" cells.
  float puffs(vec2 p, float period) {
    vec2 cell = floor(p), inside = p - cell;
    float best = 0.0;
    for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) {
      vec2 near = vec2(float(i), float(j)), id = cell + near;
      id.x = mod(id.x, period);
      vec2 away = near + 0.15 + 0.7 * vec2(hash21(id), hash21(id + 31.7)) - inside;
      best = max(best, 1.0 - dot(away, away) * (1.1 + 0.7 * hash21(id + 7.1)));
    }
    return best;
  }

  float cauliflower(vec2 p, float period) {
    float shape = puffs(p, period) * 0.52 + puffs(p * 2.0, period * 2.0) * 0.27;
    return shape + puffs(p * 4.0, period * 4.0) * 0.14 + puffs(p * 8.0, period * 8.0) * 0.07;
  }

  // One bank of cumulus standing round the horizon: rgb, and cover in alpha.
  // Flat feet, domed heads, lit on the side that faces the sun.
  vec4 cumulus(vec3 dir, float period, float foot, float top, float seed, float drift) {
    float turn = atan(dir.x, -dir.z) / 6.28318 + 0.5 + uTime * drift;
    float height = (dir.y - foot) / (top - foot);
    float room = ringNoise(turn, 7.0, seed) * 0.72 + ringNoise(turn, 17.0, seed + 3.0) * 0.4;
    if (height > room + 0.3 || height < -0.2) return vec4(0.0);
    vec2 p = vec2(turn * period, dir.y * period / 6.28318 * 1.25 + seed);
    float shape = cauliflower(p, period);
    float density = room - height * 0.95 - 0.58 + shape * 0.62;
    density -= smoothstep(0.1, -0.12, height + (shape - 0.5) * 0.1) * 0.8;
    float body = smoothstep(0.0, 0.055, density);
    if (body < 0.004) return vec4(0.0);
    float sunTurn = atan(uSunDirection.x, -uSunDirection.z) / 6.28318 + 0.5 + uTime * drift;
    float across = sin((sunTurn - turn) * 6.28318);
    vec2 sunward = normalize(vec2(across, 0.75));
    float relief = shape - cauliflower(p + sunward * 0.16, period);
    float lit = clamp(0.62 - 0.22 * dot(dir, uSunDirection) + relief * 1.9 + height * 0.4 - (1.0 - smoothstep(0.0, 0.4, height)) * 0.25, 0.0, 1.0);
    vec3 shade = mix(uHorizon, uZenith, 0.34) * vec3(0.98, 1.08, 1.14);
    vec3 bright = mix(uHorizon, uGlow, 0.45) * 1.2 + 0.09 * uDaylight;
    float rim = (1.0 - smoothstep(0.0, 0.2, density)) * pow(max(dot(dir, uSunDirection), 0.0), 4.0);
    return vec4(mix(shade, bright, smoothstep(0.05, 0.95, lit)) + uGlow * rim * 0.4, body);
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
      float veil = smoothstep(0.52, 0.86, wisp) * smoothstep(0.1, 0.4, dir.y) * 0.3;
      color = mix(color, mix(uHorizon, uGlow, 0.35) * 1.12 + 0.05, veil);
      vec4 far = cumulus(dir, 64.0, 0.015, 0.2, 2.0, 0.00012);
      color = mix(color, mix(far.rgb, uHorizon, 0.3), far.a * 0.85 * smoothstep(0.0, 0.05, dir.y));
      vec4 near = cumulus(dir, 26.0, 0.07, 0.56, 9.0, 0.00025);
      color = mix(color, near.rgb, near.a * 0.95 * smoothstep(0.02, 0.12, dir.y));
    }

    gl_FragColor = vec4(color + sunShafts(dir, 400.0), 1.0);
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
