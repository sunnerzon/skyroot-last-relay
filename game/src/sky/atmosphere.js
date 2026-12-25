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
  uGrove: { value: new THREE.Vector4(0, 0, 1, 0) },
  uGroveAir: { value: new THREE.Color() },
  uFocus: { value: new THREE.Vector3() },
};

/** Gives one region air of its own colour; the theme marks it with `air`. */
export function setGroveAir(regions) {
  const region = regions.find(({ air }) => air);
  if (!region) return;
  airUniforms.uGrove.value.set(region.centre[0], region.centre[1], region.radius, 1);
  airUniforms.uGroveAir.value.set(region.air);
}

export const airGlsl = /* glsl */ `
  uniform float uTime;
  uniform vec3 uSunDirection;
  uniform vec3 uZenith;
  uniform vec3 uHorizon;
  uniform vec3 uGlow;
  uniform vec3 uDaylight;
  uniform float uHaze;
  uniform float uStars;
  uniform vec4 uGrove; // x, z, radius, strength
  uniform vec3 uGroveAir;
  uniform vec3 uFocus; // the traveller

  float insideGrove(vec3 at) {
    float near = 1.0 - smoothstep(0.5, 0.95, distance(at.xz, uGrove.xy) / uGrove.z);
    return near * uGrove.w * exp(-max(at.y - 30.0, 0.0) / 90.0);
  }

  vec3 groveLight() {
    return uGroveAir * (0.1 + 0.62 * uDaylight);
  }

  /** Sun left under the drifting clouds, 0..1; always clear round the traveller. */
  float cloudGap(vec3 at) {
    vec2 p = at.xz * 0.0125 + uTime * vec2(0.012, 0.005);
    float cloud = sin(p.x + 1.7 * sin(p.y * 0.8)) + sin(p.y * 1.3 + 1.3 * sin(p.x * 0.7 + 2.0)) + 0.45 * sin(p.x * 2.9 - p.y * 2.3);
    return max(smoothstep(-1.1, -0.3, cloud), smoothstep(110.0, 35.0, distance(at.xz, uFocus.xz)));
  }

  /** Sun that slips between the crowns and lands on the forest floor. */
  float sunFleck(vec3 at) {
    vec2 q = (at.xz - uSunDirection.xz / max(uSunDirection.y, 0.25) * at.y) * 0.62;
    float fleck = sin(q.x + 1.4 * sin(q.y * 0.6)) * sin(q.y * 1.15 + 1.6 * sin(q.x * 0.5));
    return smoothstep(0.35, 0.8, fleck) * smoothstep(85.0, 30.0, distance(at, cameraPosition));
  }

  /** Shafts leaning out of the sun, thicker the more forest air lies in between. */
  vec3 sunShafts(vec3 dir, float far) {
    float grove = insideGrove(cameraPosition);
    if (grove < 0.01) return vec3(0.0);
    vec3 side = normalize(cross(uSunDirection, vec3(0.0, 1.0, 0.0))), over = cross(side, uSunDirection);
    float turn = atan(dot(dir, side), dot(dir, over)), walk = dot(cameraPosition.xz, side.xz) * 0.06;
    float rays = sin(turn * 13.0 + walk) + sin(turn * 23.0 - walk * 1.7 + 2.0) * 0.8 + sin(turn * 41.0 + walk * 2.3) * 0.4;
    float toSun = 0.5 + 0.5 * dot(dir, uSunDirection);
    float depth = smoothstep(6.0, 60.0, far) * smoothstep(-0.25, 0.12, dir.y);
    return mix(uGlow, vec3(1.0, 0.95, 0.7), 0.5) * uDaylight * smoothstep(0.4, 2.0, rays) * 0.5 * depth * grove * toSun * toSun;
  }

  vec3 skyGradient(vec3 dir) {
    float up = clamp(dir.y, 0.0, 1.0);
    vec3 sky = mix(uHorizon, uZenith, 1.0 - pow(1.0 - up, 3.2));
    float toSun = max(dot(dir, uSunDirection), 0.0);
    float low = pow(1.0 - up, 3.0);
    sky = mix(sky, uGlow, (pow(toSun, 5.0) * 0.55 + pow(toSun, 40.0) * 0.35) * (0.25 + 0.75 * low));
    return mix(sky, groveLight(), insideGrove(cameraPosition) * pow(1.0 - up, 4.0) * 0.6);
  }

  vec3 applyAir(vec3 color, vec3 worldPosition) {
    vec3 ray = worldPosition - cameraPosition;
    float far = length(ray);
    vec3 dir = ray / max(far, 0.001);
    float lowland = exp(-max(worldPosition.y, 0.0) / 120.0);
    float amount = 1.0 - exp(-max(far - 90.0, 0.0) * uHaze * 0.00021 * (0.8 + 0.65 * lowland));
    float beyond = smoothstep(3600.0, 6800.0, far);
    vec3 air = skyGradient(normalize(vec3(dir.x, max(dir.y, 0.0) * 0.5 + 0.015, dir.z)));
    // Far land leans to the blue overhead, so its outline parts from the pale sky.
    vec3 distant = mix(air, uZenith * 1.15, 0.36 * (1.0 - beyond));
    float mist = insideGrove(worldPosition) * (0.02 + 0.56 * (1.0 - exp(-max(far - 9.0, 0.0) * 0.011)));
    return mix(mix(color, groveLight(), mist), distant, max(amount, beyond)) + sunShafts(dir, far);
  }
`;

/** Clouds dim the sun, flecks fall through the crowns, a lamp glows on the traveller. */
const litThroughAir = /* glsl */ `#include <lights_fragment_end>
  reflectedLight.directDiffuse *= mix(0.36, 1.0, cloudGap(vAirPosition));
  float shelter = insideGrove(vAirPosition), dark = clamp(1.0 - uDaylight.g * 1.1, 0.0, 1.0);
  vec3 fromLamp = vAirPosition - uFocus;
  float lamp = exp(-dot(fromLamp, fromLamp) / 240.0) * max(shelter, dark);
  reflectedLight.indirectDiffuse *= 1.0 + lamp * vec3(4.4, 3.4, 1.7);
  if (shelter > 0.01) reflectedLight.directDiffuse += diffuseColor.rgb * uGlow * uDaylight * sunFleck(vAirPosition) * shelter * 3.4;`;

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
      .replace('#include <lights_fragment_end>', litThroughAir)
      .replace('#include <opaque_fragment>', `#include <opaque_fragment>\ngl_FragColor.rgb = applyAir(gl_FragColor.rgb, vAirPosition);`);
  };
  return material;
}
