// Sea and lakes: clear shallows, deep blue, shoreline foam and sun glitter.
// Depth is read from the same height map the land is drawn with.
import * as THREE from 'three';
import { airGlsl, airUniforms, valueNoiseGlsl } from '../sky/atmosphere.js';
import { surfaceLookupGlsl, surfaceUniforms } from '../terrain/surfaceMap.js';

const SEA_RADIUS = 7600;

const vertexShader = /* glsl */ `
  uniform float uTime;
  varying vec3 vWorld;
  void main() {
    vec4 world = modelMatrix * vec4(position, 1.0);
    float calm = smoothstep(260.0, 30.0, distance(world.xz, cameraPosition.xz));
    world.y += calm * (sin(world.x * 0.21 + uTime * 1.1) + sin(world.z * 0.27 - uTime * 0.9)) * 0.06;
    vWorld = world.xyz;
    gl_Position = projectionMatrix * viewMatrix * world;
  }
`;

const fragmentShader = /* glsl */ `
  varying vec3 vWorld;
  uniform sampler2D uHeightMap;
  uniform vec3 uShallow;
  uniform vec3 uDeep;
  uniform vec3 uFoam;
  uniform float uLevel;
  ${airGlsl}
  ${valueNoiseGlsl}
  ${surfaceLookupGlsl}

  void main() {
    vec2 uv = surfaceUv(vWorld.xz);
    float inside = step(0.0, uv.x) * step(uv.x, 1.0) * step(0.0, uv.y) * step(uv.y, 1.0);
    float depth = mix(40.0, uLevel - texture2D(uHeightMap, uv).r, inside);
    if (depth < -0.6) discard;

    vec3 toEye = cameraPosition - vWorld;
    float far = length(toEye);
    vec3 eye = toEye / far;
    float ripple = smoothstep(420.0, 20.0, far);

    vec2 p = vWorld.xz;
    float a = valueNoise(p * 0.22 + vec2(uTime * 0.32, uTime * 0.18));
    float b = valueNoise(p * 0.61 - vec2(uTime * 0.41, uTime * -0.27));
    float c = valueNoise(p * 1.7 + vec2(uTime * -0.6, uTime * 0.7));
    vec3 normal = normalize(vec3((a - 0.5) * 0.24 + (c - 0.5) * 0.14, 1.0, (b - 0.5) * 0.24 + (a - c) * 0.1) * vec3(0.12 + 0.88 * ripple, 1.0, 0.12 + 0.88 * ripple));

    float deep = 1.0 - exp(-max(depth, 0.0) * 0.13);
    float shoal = depth + (valueNoise(p * 0.03) - 0.5) * 3.0 + (a - 0.5) * 0.8;
    deep = clamp(deep + 0.17 * (smoothstep(3.2, 3.8, shoal) + smoothstep(7.0, 7.8, shoal)) - 0.17, 0.0, 1.0);
    vec3 body = mix(uShallow, uDeep, deep) * uDaylight;
    body *= 0.94 + 0.12 * valueNoise(p * 0.012 + uTime * 0.01);

    float fresnel = 0.03 + 0.72 * pow(1.0 - max(dot(eye, normal), 0.0), 4.0);
    vec3 bounce = reflect(-eye, normal);
    bounce.y = abs(bounce.y);
    vec3 color = mix(body, mix(skyGradient(bounce), uZenith * vec3(1.0, 1.3, 1.3), 0.5), fresnel);

    float glint = pow(max(dot(bounce, uSunDirection), 0.0), 220.0);
    color += uGlow * uDaylight * glint * 5.0;

    float swell = sin(depth * 3.4 + uTime * 1.3 + a * 5.0) * 0.5 + 0.5;
    float shore = smoothstep(1.5, 0.1, depth);
    float foam = max(smoothstep(0.62, 0.8, shore * (0.55 + 0.5 * swell) + (b - 0.5) * 0.32), smoothstep(0.34, 0.12, depth));
    foam *= smoothstep(1800.0, 300.0, far) * 0.85;
    color = mix(color, uFoam * uDaylight, foam);

    float alpha = mix(0.42, 0.97, 1.0 - exp(-max(depth, 0.0) * 0.55));
    alpha = max(max(alpha, fresnel), foam) * smoothstep(-0.05, 0.12, depth);
    alpha = mix(alpha, 1.0, smoothstep(700.0, 2400.0, far) * step(0.0, depth));
    gl_FragColor = vec4(applyAir(color, vWorld), alpha);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

/** A disc whose rings widen outward: fine near the eye, vast at the horizon. */
function createSeaGeometry() {
  const rings = 56, spokes = 96, positions = [], index = [];
  for (let r = 0; r <= rings; r++) {
    const radius = SEA_RADIUS * Math.pow(r / rings, 3.2);
    for (let s = 0; s < spokes; s++) {
      const a = (s / spokes) * Math.PI * 2;
      positions.push(Math.cos(a) * radius, 0, Math.sin(a) * radius);
    }
  }
  for (let r = 0; r < rings; r++) {
    for (let s = 0; s < spokes; s++) {
      const a = r * spokes + s, b = r * spokes + ((s + 1) % spokes), c = a + spokes, d = b + spokes;
      index.push(a, b, c, b, d, c);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setIndex(index);
  return geometry;
}

export function createWaterSurface(heightField, textures, waterColors) {
  const group = new THREE.Group();
  const makeMaterial = (level) => new THREE.ShaderMaterial({
    uniforms: {
      ...airUniforms, ...surfaceUniforms(textures, heightField.size),
      uShallow: { value: new THREE.Color(waterColors.shallow) },
      uDeep: { value: new THREE.Color(waterColors.deep) },
      uFoam: { value: new THREE.Color(waterColors.foam) },
      uLevel: { value: level },
    },
    vertexShader, fragmentShader, transparent: true, depthWrite: false, side: THREE.DoubleSide,
  });

  const sea = new THREE.Mesh(createSeaGeometry(), makeMaterial(0));
  sea.frustumCulled = false;
  sea.renderOrder = 6;
  group.add(sea);
  for (const lake of heightField.lakes) {
    if (lake.level <= 0) continue;
    const mesh = new THREE.Mesh(new THREE.CircleGeometry(lake.radius, 48).rotateX(-Math.PI / 2), makeMaterial(lake.level));
    mesh.position.set(lake.x, lake.level, lake.z);
    mesh.renderOrder = 7;
    group.add(mesh);
  }

  /** Keeps the sea centred under the eye. */
  function update(eye) {
    sea.position.set(Math.round(eye.x / 8) * 8, 0, Math.round(eye.z / 8) * 8);
  }

  return { group, update };
}
