// The painted sky: gradient, sun and moon discs, drifting clouds and stars.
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

  float cloudShape(vec2 p) {
    float shape = valueNoise(p) * 0.52 + valueNoise(p * 2.1 + 7.0) * 0.27;
    return shape + valueNoise(p * 4.3 + 3.0) * 0.14 + valueNoise(p * 9.1) * 0.07;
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

    if (dir.y > 0.015) {
      vec2 p = dir.xz / (dir.y + 0.16) * 1.15 + vec2(uTime * 0.0035, uTime * 0.0012);
      float shape = cloudShape(p);
      float body = smoothstep(0.53, 0.63, shape);
      float lit = smoothstep(0.0, 0.1, shape - cloudShape(p + uSunDirection.xz * 0.16));
      vec3 shade = mix(uHorizon, uZenith, 0.32) * 0.96;
      vec3 bright = mix(uHorizon, uGlow, 0.55) * 1.12;
      vec3 cloud = mix(shade, bright, 0.35 + 0.65 * lit);
      color = mix(color, cloud, body * 0.86 * smoothstep(0.015, 0.16, dir.y));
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
