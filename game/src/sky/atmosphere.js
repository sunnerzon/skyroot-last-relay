// Air. One set of sky colours lights the dome, tints the distance and shows in
// the water, so land fades into exactly the sky behind it.
import * as THREE from 'three';

export const airUniforms = {
  uTime: { value: 0 },
  uSunDirection: { value: new THREE.Vector3(0.4, 0.7, 0.3) },
  uZenith: { value: new THREE.Color() },
  uHorizon: { value: new THREE.Color() },
  uGlow: { value: new THREE.Color() },
  uDaylight: { value: new THREE.Color() },
  uHaze: { value: 1 },
  uStars: { value: 0 },
};

export const airGlsl = /* glsl */ `
  uniform float uTime;
  uniform vec3 uSunDirection;
  uniform vec3 uZenith;
  uniform vec3 uHorizon;
  uniform vec3 uGlow;
  uniform vec3 uDaylight;
  uniform float uHaze;
  uniform float uStars;

  vec3 skyGradient(vec3 dir) {
    float up = clamp(dir.y, 0.0, 1.0);
    vec3 sky = mix(uHorizon, uZenith, 1.0 - pow(1.0 - up, 3.2));
    float toSun = max(dot(dir, uSunDirection), 0.0);
    float low = pow(1.0 - up, 3.0);
    sky = mix(sky, uGlow, (pow(toSun, 5.0) * 0.55 + pow(toSun, 40.0) * 0.35) * (0.25 + 0.75 * low));
    return sky;
  }

  vec3 applyAir(vec3 color, vec3 worldPosition) {
    vec3 ray = worldPosition - cameraPosition;
    float far = length(ray);
    vec3 dir = ray / max(far, 0.001);
    float lowland = exp(-max(worldPosition.y, 0.0) / 120.0);
    float amount = 1.0 - exp(-far * uHaze * 0.000155 * (0.8 + 0.65 * lowland));
    amount = max(amount, smoothstep(3600.0, 6800.0, far));
    vec3 air = skyGradient(normalize(vec3(dir.x, max(dir.y, 0.0) * 0.5 + 0.015, dir.z)));
    return mix(color, air, amount);
  }
`;

export const valueNoiseGlsl = /* glsl */ `
  float hash21(vec2 p) {
    p = fract(p * vec2(123.34, 456.21));
    p += dot(p, p + 45.32);
    return fract(p.x * p.y);
  }
  float valueNoise(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash21(i), hash21(i + vec2(1, 0)), f.x), mix(hash21(i + vec2(0, 1)), hash21(i + vec2(1, 1)), f.x), f.y);
  }
`;

/**
 * Makes a built-in material fade into the air, and lets it add shader code.
 * extras: { key, uniforms, vertexHead, vertexMove, fragmentHead, colorCode, normalCode }
 */
export function giveAir(material, extras = {}) {
  material.fog = false;
  material.customProgramCacheKey = () => `air:${extras.key || 'plain'}`;
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, airUniforms, extras.uniforms);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>\nvarying vec3 vAirPosition;\nuniform float uTime;\n${extras.vertexHead || ''}`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>\n${extras.vertexMove || ''}`)
      .replace('#include <project_vertex>', `#include <project_vertex>
        vec4 airPosition = vec4(transformed, 1.0);
        #ifdef USE_INSTANCING
          airPosition = instanceMatrix * airPosition;
        #endif
        vAirPosition = (modelMatrix * airPosition).xyz;`);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\nvarying vec3 vAirPosition;\n${airGlsl}\n${extras.fragmentHead || ''}`)
      .replace('#include <color_fragment>', `#include <color_fragment>\n${extras.colorCode || ''}`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>\n${extras.normalCode || ''}`)
      .replace('#include <opaque_fragment>', `#include <opaque_fragment>\ngl_FragColor.rgb = applyAir(gl_FragColor.rgb, vAirPosition);`);
  };
  return material;
}
