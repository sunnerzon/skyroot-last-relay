// Ground shader: painted region colours far away, with crisp rock edges,
// road borders, strata and fine grain added up close.
import * as THREE from 'three';
import { giveAir, valueNoiseGlsl } from '../sky/atmosphere.js';
import { ROAD_RANGE, surfaceLookupGlsl, surfaceUniforms } from './surfaceMap.js';

export function createTerrainMaterial(textures, size, roadColors) {
  return giveAir(new THREE.MeshLambertMaterial({ color: 0xffffff }), {
    key: 'terrain',
    uniforms: {
      ...surfaceUniforms(textures, size),
      uRoadSurface: { value: new THREE.Color(roadColors.surface) },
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

      float strataWide = valueNoise(vec2(vAirPosition.y * 0.055 + coarse * 0.5 * midway, 5.0));
      float strata = mix(strataWide, valueNoise(vec2(vAirPosition.y * 0.42 + coarse * 1.4, 3.0)), midway * 0.7);
      float strataFine = valueNoise(vec2(vAirPosition.y * 1.7 + medium, 8.0));
      vec3 cliff = rockPaint.rgb * (0.82 + 0.3 * strata + nearby * 0.16 * (strataFine - 0.5));
      cliff *= 1.0 + nearby * (fine - 0.5) * 0.14;
      float steep = rockPaint.a + (coarse - 0.5) * 0.24 * midway + (medium - 0.5) * 0.2 * nearby;
      vec3 land = mix(soil, cliff, smoothstep(0.4, mix(0.72, 0.52, midway), steep));

      float road = groundPaint.a * ${ROAD_RANGE.toFixed(1)} - 4.0 + (medium - 0.5) * 1.1 * midway;
      vec3 track = mix(uRoadSurface, uRoadEdge, smoothstep(-1.3, 0.1, road) * 0.65);
      track *= 0.92 + 0.16 * mix(0.5, fine, nearby);
      land = mix(land, track, smoothstep(0.55, -0.15, road) * step(groundPaint.a, 0.6));
      diffuseColor.rgb = land;
    `,
    normalCode: /* glsl */ `
      vec2 leaning = slopePaint.rg * 2.0 - 1.0;
      vec3 paintedNormal = vec3(leaning.x, sqrt(max(0.02, 1.0 - dot(leaning, leaning))), leaning.y);
      vec3 worldNormal = normalize(mix(paintedNormal, vGroundNormal, smoothstep(150.0, 60.0, viewDistance)));
      worldNormal.xz += nearby * (vec2(fine, medium) - 0.5) * 0.16;
      normal = normalize((viewMatrix * vec4(worldNormal, 0.0)).xyz);
    `,
  });
}
