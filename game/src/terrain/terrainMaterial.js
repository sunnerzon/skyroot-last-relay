// Ground shader: painted region colours far away, with crisp rock edges,
// paved roads, strata and photographed grain added up close.
import * as THREE from 'three';
import { giveAir, valueNoiseGlsl } from '../sky/atmosphere.js';
import { grassGrainGlsl, rockGrainGlsl } from './grainGlsl.js';
import { ROAD_RANGE, surfaceLookupGlsl, surfaceUniforms } from './surfaceMap.js';

/** Irregular flagstones: x = 0 in the joints and 1 on a stone, y = shade of the stone. */
const pavingGlsl = /* glsl */ `
  vec3 pavingAt(vec2 p) {
    p *= vec2(2.0, 2.2);
    vec2 cell = floor(p), inside = p - cell;
    float nearest = 9.0, second = 9.0, shade = 0.0;
    for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) {
      vec2 step2 = vec2(float(i), float(j)), id = cell + step2;
      vec2 middle = step2 + 0.2 + 0.6 * vec2(hash21(id), hash21(id + 17.3)) - inside;
      float d = dot(middle, middle);
      if (d < nearest) { second = nearest; nearest = d; shade = hash21(id + 5.7); }
      else if (d < second) second = d;
    }
    return vec3(smoothstep(0.02, 0.14, sqrt(second) - sqrt(nearest)), shade, 0.0);
  }
`;

/** Rock broken into leaning blocks: xyz = lean of the face, w = 0 in the joints. */
const blocksGlsl = /* glsl */ `
  vec4 blocksAt(vec3 p) {
    vec3 corner = floor(p - 0.5), chosen = corner;
    float nearest = 9.0, second = 9.0;
    for (int i = 0; i < 8; i++) {
      vec3 id = corner + vec3(i & 1, (i >> 1) & 1, i >> 2);
      vec3 away = id + 0.25 + 0.5 * vec3(hash21(id.xy + id.z * 7.3), hash21(id.yz + id.x * 5.1), hash21(id.zx + id.y * 3.7)) - p;
      float d = dot(away, away);
      if (d < nearest) { second = nearest; nearest = d; chosen = id; }
      else if (d < second) second = d;
    }
    vec3 lean = vec3(hash21(chosen.xz + chosen.y * 9.1), hash21(chosen.yx + chosen.z * 4.3), hash21(chosen.zy + chosen.x * 6.7)) - 0.5;
    return vec4(lean, smoothstep(0.0, 0.09, sqrt(second) - sqrt(nearest)));
  }
`;

export function createTerrainMaterial(textures, groundArt, size, roadColors) {
  return giveAir(new THREE.MeshLambertMaterial({ color: 0xffffff }), {
    key: 'terrain',
    uniforms: {
      ...surfaceUniforms(textures, size),
      uRoadSurface: { value: new THREE.Color(roadColors.surface) },
      uGrassGrain: { value: groundArt.grass },
      uRockGrain: { value: groundArt.rock },
      uRoadEdge: { value: new THREE.Color(roadColors.edge) },
    },
    vertexHead: 'varying vec3 vGroundNormal;',
    vertexMove: 'vGroundNormal = normal;',
    fragmentHead: /* glsl */ `
      uniform sampler2D uGroundMap;
      uniform sampler2D uRockMap;
      uniform sampler2D uSlopeMap;
      uniform vec3 uRoadSurface;
      uniform vec3 uRoadEdge;
      varying vec3 vGroundNormal;
      ${surfaceLookupGlsl}
      ${valueNoiseGlsl}
      ${rockGrainGlsl}
      ${grassGrainGlsl}
      ${pavingGlsl}
      ${blocksGlsl}
    `,
    colorCode: /* glsl */ `
      vec2 paintUv = surfaceUv(vAirPosition.xz);
      vec4 groundPaint = texture2D(uGroundMap, paintUv);
      vec4 rockPaint = texture2D(uRockMap, paintUv);
      vec4 slopePaint = texture2D(uSlopeMap, paintUv);
      float viewDistance = distance(vAirPosition, cameraPosition);
      float nearby = smoothstep(190.0, 25.0, viewDistance);
      float midway = smoothstep(900.0, 150.0, viewDistance);
      float coarse = valueNoise(vAirPosition.xz * 0.16);
      float medium = valueNoise(vAirPosition.xz * 0.55 + 9.0);
      float fine = valueNoise(vAirPosition.xz * vec2(2.9, 2.6));

      vec3 soil = groundPaint.rgb;
      soil *= 1.0 + midway * (coarse - 0.5) * 0.16 + nearby * ((medium - 0.5) * 0.16 + (fine - 0.5) * 0.13);

      float grainAmount = smoothstep(260.0, 20.0, viewDistance);
      vec3 grassGrain = mix(grassGrainAt(vAirPosition.xz / 7.0), grassGrainAt(vAirPosition.zx / 31.0), 0.4);
      soil *= mix(vec3(1.0), grassGrain, grainAmount * 0.75 * (1.0 - slopePaint.b));

      float strataWide = valueNoise(vec2(vAirPosition.y * 0.055 + coarse * 0.5 * midway, 5.0));
      float strata = mix(strataWide, valueNoise(vec2(vAirPosition.y * 0.42 + coarse * 1.4, 3.0)), midway * 0.7);
      float strataFine = valueNoise(vec2(vAirPosition.y * 1.7 + medium, 8.0));
      vec3 cliff = rockPaint.rgb * (0.82 + 0.3 * strata + nearby * 0.16 * (strataFine - 0.5));
      cliff *= 1.0 + nearby * (fine - 0.5) * 0.14;
      float seam = valueNoise(vec2(vAirPosition.y * 0.21 + coarse * 0.7, 21.0));
      cliff = mix(cliff, cliff * vec3(0.86, 0.6, 0.5), smoothstep(0.52, 0.66, seam) * midway * 0.75);
      float gully = valueNoise(vAirPosition.xz * 0.21 + 40.0) * 0.65 + valueNoise(vAirPosition.xz * 0.6) * 0.35;
      cliff *= mix(1.0, 0.84 + 0.24 * smoothstep(0.25, 0.6, gully), midway);
      cliff *= mix(vec3(1.0), rockGrainAt(vAirPosition / 13.0, vGroundNormal), smoothstep(620.0, 60.0, viewDistance) * 0.85);
      float steep = rockPaint.a + (coarse - 0.5) * 0.24 * midway + (medium - 0.5) * 0.2 * nearby;
      float bare = smoothstep(0.38, mix(0.62, 0.48, midway), steep);
      vec3 lean = vec3(0.0);
      if (bare > 0.0 && viewDistance < 1600.0) {
        float clear = smoothstep(1600.0, 700.0, viewDistance);
        vec4 block = blocksAt(vAirPosition / vec3(15.0, 19.0, 15.0));
        float close = smoothstep(420.0, 120.0, viewDistance);
        vec4 chip = close > 0.0 ? blocksAt(vAirPosition / vec3(5.3, 4.2, 5.3)) : vec4(0.0);
        lean = (block.xyz * 1.25 + chip.xyz * 0.6 * close) * clear * bare;
        // Each face takes its own share of warm light or cool shade.
        float face = clamp(0.5 + block.x * 0.9 + chip.x * 0.4 * close, 0.0, 1.0);
        cliff *= mix(vec3(1.0), mix(vec3(0.46, 0.51, 0.76), vec3(1.3, 1.19, 1.04), face) * mix(mix(0.97, 0.76, smoothstep(0.55, 0.95, steep)), 1.0, block.w) * mix(1.0, mix(0.93, 1.0, chip.w), close), clear);
      }
      // Turf hangs bright over the edge and the stone right under it lies in shade.
      soil *= 1.0 + 0.16 * smoothstep(0.12, 0.34, steep);
      cliff *= 1.0 - 0.3 * smoothstep(0.75, 0.45, steep);
      // A bank too low to be a cliff shows worn stone, without a cliff's deep shade.
      float bank = smoothstep(0.85, 0.5, max(rockPaint.a, steep));
      cliff = mix(cliff, mix(soil, rockPaint.rgb, 0.6) * (0.86 + 0.2 * fine), bank * 0.85);
      vec3 land = mix(soil, cliff, bare);

      float road = groundPaint.a * ${ROAD_RANGE.toFixed(1)} - 4.0 + (medium - 0.5) * 1.1 * midway;
      vec3 track = mix(uRoadSurface, uRoadEdge, smoothstep(-1.1, 0.1, road) * 0.6);
      if (road < 1.0 && viewDistance < 260.0) {
        vec3 stones = pavingAt(vAirPosition.xz);
        float laid = smoothstep(260.0, 60.0, viewDistance);
        track *= mix(1.0, (0.98 + 0.26 * stones.y) * mix(0.66, 1.0, stones.x), laid);
      }
      land = mix(land, track, smoothstep(0.55, -0.15, road) * step(groundPaint.a, 0.6));
      diffuseColor.rgb = land;
    `,
    normalCode: /* glsl */ `
      vec2 leaning = slopePaint.rg * 2.0 - 1.0;
      vec3 paintedNormal = vec3(leaning.x, sqrt(max(0.02, 1.0 - dot(leaning, leaning))), leaning.y);
      vec3 worldNormal = normalize(mix(paintedNormal, vGroundNormal, smoothstep(150.0, 60.0, viewDistance)));
      worldNormal = normalize(worldNormal + lean);
      worldNormal.xz += nearby * (vec2(fine, medium) - 0.5) * 0.16;
      normal = normalize((viewMatrix * vec4(worldNormal, 0.0)).xyz);
    `,
  });
}
