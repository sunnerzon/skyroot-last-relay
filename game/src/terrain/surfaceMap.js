// Paints the whole world once, at one texel per 4 m: ground colour, rock,
// slope and height. The terrain shader and the map screen share this painting.
import * as THREE from 'three';
import { clamp, lerp, smoothstep } from '../core/math.js';
import { SURFACE_CELL } from './heightField.js';

const hexToBytes = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
export const ROAD_RANGE = 16; // metres of road distance kept in the texture

export function createSurfaceMap({ regions, highland, regionField, canopy, noise, heightField }) {
  const stride = heightField.surfaceStride;
  const heights = heightField.surfaceHeights;
  const ground = new Uint8Array(stride * stride * 4); // rgb colour, a = road distance
  const rock = new Uint8Array(stride * stride * 4); // rgb colour, a = steepness
  const slope = new Uint8Array(stride * stride * 4); // rg = normal x/z, b = snow, a = forest
  const palettes = regions.map(({ ground: g }) => ({
    low: hexToBytes(g.low), high: hexToBytes(g.high), accent: hexToBytes(g.accent), rock: hexToBytes(g.rock),
    sand: hexToBytes(g.sand), forest: hexToBytes(g.forest), snowLine: g.snowLine ?? 900,
  }));
  const weights = new Float32Array(regions.length);
  const origin = -heightField.size / 2;
  const snow = [244, 248, 255];
  const alpine = { low: hexToBytes(highland.low), high: hexToBytes(highland.high), rock: hexToBytes(highland.rock) };

  const at = (ix, iz) => heights[clamp(iz, 0, stride - 1) * stride + clamp(ix, 0, stride - 1)];

  /** Paints one row; heights must already be complete. */
  function paintRow(iz) {
    const z = origin + iz * SURFACE_CELL;
    for (let ix = 0; ix < stride; ix++) {
      const x = origin + ix * SURFACE_CELL, i = iz * stride + ix, o = i * 4, h = heights[i];
      let nx = at(ix - 1, iz) - at(ix + 1, iz), nz = at(ix, iz - 1) - at(ix, iz + 1);
      const inverse = 1 / Math.hypot(nx, SURFACE_CELL * 2, nz);
      const ny = SURFACE_CELL * 2 * inverse;
      nx *= inverse;
      nz *= inverse;

      regionField.weightsAt(x, z, weights);
      const patch = noise.fbm(x / 95, z / 95, 3), grain = noise.noise(x / 21, z / 21);
      const tone = clamp(0.5 + patch * 0.85 + grain * 0.16, 0, 1);
      const swath = smoothstep(0.02, 0.16, noise.fbm(x / 74 + 31, z / 52 - 17, 2) + grain * 0.12) * 0.72;
      const lift = h - heightField.waterLevel(x, z);
      const beach = smoothstep(4.6, 1.7, lift + patch * 2.2 + grain * 0.6);
      const cover = canopy.coverAt(x, z) * (1 - beach) * smoothstep(0.7, 0.88, ny);
      const c = [0, 0, 0], r = [0, 0, 0];
      let snowLine = 0;
      for (let k = 0; k < palettes.length; k++) {
        const w = weights[k];
        if (w < 0.003) continue;
        const p = palettes[k];
        snowLine += w * p.snowLine;
        for (let ch = 0; ch < 3; ch++) {
          let v = lerp(p.low[ch], p.high[ch], tone);
          v = lerp(lerp(v, p.accent[ch], swath), p.forest[ch], cover * 0.8);
          c[ch] += w * lerp(v, p.sand[ch], beach);
          r[ch] += w * p.rock[ch];
        }
      }
      // Whatever the region, high ground turns into the same cool mountain country.
      const altitude = smoothstep(highland.from, highland.full, h + patch * 30);
      if (altitude > 0) {
        for (let ch = 0; ch < 3; ch++) {
          c[ch] = lerp(c[ch], lerp(alpine.low[ch], alpine.high[ch], tone), altitude);
          r[ch] = lerp(r[ch], alpine.rock[ch], altitude);
        }
        snowLine = lerp(snowLine, highland.snowLine, altitude);
      }
      const snowAmount = smoothstep(snowLine - 22, snowLine + 26, h + patch * 34) * smoothstep(0.4, 0.66, ny);
      const around = (at(ix - 5, iz) + at(ix + 5, iz) + at(ix, iz - 5) + at(ix, iz + 5)) / 4;
      const relief = 1 + clamp((h - around) / 26, -0.24, 0.14);
      const underwater = lift < 0 ? lerp(1, 0.55, clamp(-lift / 9, 0, 1)) : 1;
      for (let ch = 0; ch < 3; ch++) {
        ground[o + ch] = clamp(lerp(c[ch], snow[ch], snowAmount) * relief * underwater, 0, 255);
        rock[o + ch] = clamp(lerp(r[ch], snow[ch], snowAmount * 0.35) * relief * underwater, 0, 255);
      }
      ground[o + 3] = clamp((heightField.roadDistance[i] + 4) / ROAD_RANGE, 0, 1) * 255;
      rock[o + 3] = clamp((0.97 - ny) / 0.3, 0, 1) * 255;
      slope[o] = (nx * 0.5 + 0.5) * 255;
      slope[o + 1] = (nz * 0.5 + 0.5) * 255;
      slope[o + 2] = snowAmount * 255;
      slope[o + 3] = cover * 255;
    }
  }

  function makeTexture(data, format, type, colorSpace, mipmaps) {
    const texture = new THREE.DataTexture(data, stride, stride, format, type);
    texture.colorSpace = colorSpace;
    texture.magFilter = THREE.LinearFilter;
    texture.minFilter = mipmaps ? THREE.LinearMipmapLinearFilter : THREE.LinearFilter;
    texture.generateMipmaps = mipmaps;
    texture.anisotropy = mipmaps ? 8 : 1;
    texture.needsUpdate = true;
    return texture;
  }

  /** Call once every row is painted. */
  function createTextures() {
    const halfHeights = new Uint16Array(heights.length);
    for (let i = 0; i < heights.length; i++) halfHeights[i] = THREE.DataUtils.toHalfFloat(heights[i]);
    return {
      ground: makeTexture(ground, THREE.RGBAFormat, THREE.UnsignedByteType, THREE.SRGBColorSpace, true),
      rock: makeTexture(rock, THREE.RGBAFormat, THREE.UnsignedByteType, THREE.SRGBColorSpace, true),
      slope: makeTexture(slope, THREE.RGBAFormat, THREE.UnsignedByteType, THREE.NoColorSpace, true),
      height: makeTexture(halfHeights, THREE.RedFormat, THREE.HalfFloatType, THREE.NoColorSpace, false),
    };
  }

  /** Painted ground colour (sRGB 0..1) under a point, for tinting grass. */
  function groundColorAt(x, z, out) {
    const ix = clamp(Math.round((x - origin) / SURFACE_CELL), 0, stride - 1);
    const iz = clamp(Math.round((z - origin) / SURFACE_CELL), 0, stride - 1);
    const o = (iz * stride + ix) * 4;
    return out.setRGB(ground[o] / 255, ground[o + 1] / 255, ground[o + 2] / 255, THREE.SRGBColorSpace);
  }

  return { stride, ground, rock, slope, paintRow, createTextures, groundColorAt };
}

/** Uniforms and lookup that let any shader read the painted world. */
export function surfaceUniforms(textures, size) {
  return {
    uGroundMap: { value: textures.ground },
    uRockMap: { value: textures.rock },
    uSlopeMap: { value: textures.slope },
    uHeightMap: { value: textures.height },
    uWorldSize: { value: size },
  };
}

export const surfaceLookupGlsl = /* glsl */ `
  uniform float uWorldSize;
  vec2 surfaceUv(vec2 worldXz) {
    float texels = uWorldSize / ${SURFACE_CELL.toFixed(1)} + 1.0;
    return ((worldXz + uWorldSize * 0.5) / ${SURFACE_CELL.toFixed(1)} + 0.5) / texels;
  }
`;
