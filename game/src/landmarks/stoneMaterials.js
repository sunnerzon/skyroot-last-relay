// The three surfaces every built thing shares: weathered stone, cyan inlay
// that lights up with power, and falling water.
import * as THREE from 'three';
import { airGlsl, airUniforms, giveAir, valueNoiseGlsl } from '../sky/atmosphere.js';
import { rockGrainGlsl } from '../terrain/grainGlsl.js';

/** Rock grain on every face and moss on the faces that catch the rain. */
export function createStoneMaterial(rockArt, moss = '#8a9a52') {
  return giveAir(new THREE.MeshLambertMaterial({ vertexColors: true }), {
    key: 'stonework',
    uniforms: { uRockGrain: { value: rockArt }, uMoss: { value: new THREE.Color(moss) } },
    vertexHead: 'attribute float leaf;\nvarying float vClean;\nvarying vec3 vStoneNormal;',
    vertexMove: 'vClean = leaf;\nvStoneNormal = mat3(modelMatrix) * normal;',
    fragmentHead: `uniform vec3 uMoss;\nvarying float vClean;\nvarying vec3 vStoneNormal;\n${valueNoiseGlsl}\n${rockGrainGlsl}`,
    colorCode: /* glsl */ `
      vec3 stoneUp = normalize(vStoneNormal);
      vec3 stoneGrain = rockGrainAt(vAirPosition / 9.0, stoneUp);
      diffuseColor.rgb *= mix(mix(vec3(1.0), stoneGrain, 0.62), vec3(1.0), vClean);
      float mossy = smoothstep(0.55, 0.95, stoneUp.y) * smoothstep(0.35, 0.62, valueNoise(vAirPosition.xz * 0.23) * 0.7 + valueNoise(vAirPosition.xz * 1.1) * 0.3);
      diffuseColor.rgb = mix(diffuseColor.rgb, uMoss * (0.7 + 0.5 * stoneGrain.g), mossy * 0.75 * (1.0 - vClean));`,
  });
}

/**
 * Inlay and lamps. `power` runs from 0 (a faint trace) to 1 (lit); parts
 * built with `leaf: 1` are embers and stay visible while the rest sleeps.
 */
export function createGlowMaterial(power, brightness) {
  return giveAir(new THREE.MeshBasicMaterial({ vertexColors: true }), {
    key: 'inlay',
    uniforms: { uPower: power, uBrightness: brightness },
    vertexHead: 'attribute float leaf;\nvarying float vEmber;\nvarying float vFacet;',
    vertexMove: 'vEmber = leaf;\nvFacet = 0.8 + 0.34 * dot(mat3(modelMatrix) * normal, vec3(0.35, 0.62, 0.7));',
    fragmentHead: 'uniform float uPower;\nuniform float uBrightness;\nvarying float vEmber;\nvarying float vFacet;',
    colorCode: /* glsl */ `
      diffuseColor.rgb *= vFacet;
      vec3 slate = vec3(0.1, 0.13, 0.17) * vFacet;
      vec3 asleep = mix(slate + diffuseColor.rgb * 0.06, diffuseColor.rgb, vEmber);
      vec3 awake = mix(diffuseColor.rgb, vec3(0.75, 1.0, 1.0), 0.05 * (1.0 - vEmber));
      float pulse = 0.94 + 0.06 * sin(uTime * 2.1 + vAirPosition.y * 0.25);
      diffuseColor.rgb = mix(asleep, awake * uBrightness * pulse, uPower);`,
  });
}

/** Sheets of falling water; uv.y runs down the fall in metres, uv.x across it 0..1. */
export function createCascadeMaterial() {
  return new THREE.ShaderMaterial({
    uniforms: airUniforms,
    transparent: true, depthWrite: false, side: THREE.DoubleSide,
    vertexShader: /* glsl */ `
      varying vec2 vSheet;
      varying vec3 vWorld;
      void main() {
        vSheet = uv;
        vWorld = (modelMatrix * vec4(position, 1.0)).xyz;
        gl_Position = projectionMatrix * viewMatrix * vec4(vWorld, 1.0);
      }`,
    fragmentShader: /* glsl */ `
      varying vec2 vSheet;
      varying vec3 vWorld;
      ${airGlsl}
      ${valueNoiseGlsl}
      void main() {
        float across = vSheet.x * 26.0;
        float strands = valueNoise(vec2(across, vSheet.y * 0.16 - uTime * 1.5));
        float threads = valueNoise(vec2(across * 3.3, vSheet.y * 0.3 - uTime * 2.4));
        float foam = smoothstep(0.25, 0.8, strands * 0.65 + threads * 0.45);
        float edge = smoothstep(0.0, 0.07, vSheet.x) * smoothstep(1.0, 0.93, vSheet.x);
        vec3 color = mix(vec3(0.27, 0.62, 0.66), vec3(0.97, 0.98, 0.96), foam) * (0.24 + 0.8 * uDaylight);
        gl_FragColor = vec4(applyAir(color, vWorld), edge * (0.72 + 0.28 * foam));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
}

/** A soft ball of light around a lamp; `ember` is what is left of it asleep. */
export function createHaloMaterial(color, power, ember) {
  return new THREE.ShaderMaterial({
    uniforms: { uColor: { value: new THREE.Color(color) }, uPower: power, uEmber: { value: ember } },
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: /* glsl */ `
      varying vec3 vFacing;
      varying vec3 vToEye;
      void main() {
        vec4 seen = modelViewMatrix * vec4(position, 1.0);
        vFacing = normalMatrix * normal;
        vToEye = -seen.xyz;
        gl_Position = projectionMatrix * seen;
      }`,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor;
      uniform float uPower;
      uniform float uEmber;
      varying vec3 vFacing;
      varying vec3 vToEye;
      void main() {
        float core = max(0.0, dot(normalize(vFacing), normalize(vToEye)));
        gl_FragColor = vec4(uColor, pow(core, 4.0) * mix(uEmber, 0.7, uPower));
      }`,
  });
}

/** An upright shaft of light that fades towards its top and its rim. */
export function createBeamMaterial(color, power) {
  return new THREE.ShaderMaterial({
    uniforms: { uColor: { value: new THREE.Color(color) }, uPower: power },
    transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
    vertexShader: /* glsl */ `
      varying vec2 vSheet;
      varying vec3 vFacing;
      varying vec3 vToEye;
      void main() {
        vSheet = uv;
        vec4 seen = modelViewMatrix * vec4(position, 1.0);
        vFacing = normalMatrix * normal;
        vToEye = -seen.xyz;
        gl_Position = projectionMatrix * seen;
      }`,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor;
      uniform float uPower;
      varying vec2 vSheet;
      varying vec3 vFacing;
      varying vec3 vToEye;
      void main() {
        float core = pow(abs(dot(normalize(vFacing), normalize(vToEye))), 2.0);
        gl_FragColor = vec4(uColor, uPower * core * 0.55 * smoothstep(1.0, 0.55, vSheet.y) * smoothstep(0.0, 0.04, vSheet.y));
      }`,
  });
}
