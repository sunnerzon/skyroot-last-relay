// Short-lived puffs: dust under boots, spray behind the skiff, landing rings.
import * as THREE from 'three';
import { TAU } from '../core/math.js';
import { airUniforms } from '../sky/atmosphere.js';

const LIMIT = 160;

export function createDustPuffs() {
  const geometry = new THREE.BufferGeometry();
  const place = new Float32Array(LIMIT * 3), tint = new Float32Array(LIMIT * 4), size = new Float32Array(LIMIT);
  geometry.setAttribute('position', new THREE.BufferAttribute(place, 3));
  geometry.setAttribute('tint', new THREE.BufferAttribute(tint, 4));
  geometry.setAttribute('size', new THREE.BufferAttribute(size, 1));
  const material = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false,
    uniforms: { uDaylight: airUniforms.uDaylight, uScale: { value: 600 } },
    vertexShader: 'attribute vec4 tint; attribute float size; varying vec4 vTint; uniform float uScale; void main() { vTint = tint; vec4 p = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * p; gl_PointSize = min(size * uScale / max(0.5, -p.z), 180.0); }',
    fragmentShader: 'varying vec4 vTint; uniform vec3 uDaylight; void main() { float r = length(gl_PointCoord - 0.5) * 2.0; float a = vTint.a * smoothstep(1.0, 0.45, r); if (a < 0.01) discard; gl_FragColor = vec4(vTint.rgb * uDaylight, a);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}',
  });
  const points = new THREE.Points(geometry, material);
  points.frustumCulled = false;
  const puffs = Array.from({ length: LIMIT }, () => ({ life: 0 }));
  let next = 0;

  function emit(x, y, z, options) {
    const { color, count = 3, spread = 1, rise = 0.8, grow = 1.2, span = 0.7, radius = 0.35, alpha = 0.5 } = options;
    for (let i = 0; i < count; i++) {
      const a = (i / count) * TAU + Math.random() * 0.9, push = spread * (0.6 + Math.random() * 0.6);
      Object.assign(puffs[next], {
        x: x + Math.cos(a) * 0.15, y: y + 0.12, z: z + Math.sin(a) * 0.15, vx: Math.cos(a) * push, vz: Math.sin(a) * push,
        vy: rise * (0.5 + Math.random() * 0.7), life: span, span, radius: radius * (0.7 + Math.random() * 0.6), grow, alpha, r: color.r, g: color.g, b: color.b,
      });
      next = (next + 1) % LIMIT;
    }
  }

  function update(dt, viewHeight) {
    material.uniforms.uScale.value = viewHeight;
    puffs.forEach((puff, i) => {
      size[i] = 0;
      if (puff.life <= 0) return;
      puff.life -= dt;
      const left = Math.max(0, puff.life / puff.span), drag = Math.exp(-3 * dt);
      puff.vx *= drag;
      puff.vz *= drag;
      puff.x += puff.vx * dt;
      puff.y += puff.vy * dt;
      puff.z += puff.vz * dt;
      place.set([puff.x, puff.y, puff.z], i * 3);
      tint.set([puff.r, puff.g, puff.b, left * puff.alpha], i * 4);
      size[i] = puff.radius * (1 + (1 - left) * puff.grow) * 2;
    });
    for (const name of ['position', 'tint', 'size']) geometry.attributes[name].needsUpdate = true;
  }

  return { points, emit, update };
}
