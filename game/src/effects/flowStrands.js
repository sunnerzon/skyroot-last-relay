// Ribbons of light that always face the camera, with dashes running along
// them. Wind and the light paths are both drawn with these.
import * as THREE from 'three';
import { airUniforms } from '../sky/atmosphere.js';

const vertexShader = /* glsl */ `
  attribute vec3 heading;
  attribute vec4 strand; // side, metres along, share along, phase
  uniform float uWidth;
  uniform float uFarWidth;
  varying vec4 vStrand;
  varying float vFar;
  void main() {
    vec4 world = modelMatrix * vec4(position, 1.0);
    vec3 toEye = cameraPosition - world.xyz;
    vFar = length(toEye);
    vec3 across = cross(heading, toEye / max(vFar, 0.01));
    world.xyz += across / max(length(across), 0.05) * strand.x * (uWidth + vFar * uFarWidth);
    vStrand = strand;
    gl_Position = projectionMatrix * viewMatrix * world;
  }`;

const fragmentShader = /* glsl */ `
  uniform vec3 uColor;
  uniform float uTime;
  uniform float uSpeed;
  uniform float uDash;
  uniform float uSteady;
  uniform float uAlpha;
  uniform float uBright;
  uniform float uPower;
  uniform float uReach;
  uniform float uSoftEnds;
  uniform float uSight;
  uniform vec2 uNear;
  uniform float uWay;
  varying vec4 vStrand;
  varying float vFar;
  void main() {
    float share = uWay > 0.0 ? vStrand.z : 1.0 - vStrand.z;
    if (share > uReach) discard;
    float run = fract((vStrand.y * uWay - uTime * uSpeed) / uDash + vStrand.w);
    float dash = smoothstep(0.0, 0.75, run) * smoothstep(1.0, 0.92, run);
    float edge = 1.0 - vStrand.x * vStrand.x;
    float ends = mix(1.0, smoothstep(0.0, 0.12, share) * smoothstep(1.0, 0.8, share), uSoftEnds);
    float front = uReach < 1.0 ? smoothstep(uReach - 0.08, uReach, share) : 0.0;
    float near = smoothstep(uNear.x, uNear.y, vFar);
    float alpha = uAlpha * uPower * edge * edge * ends * near * smoothstep(uSight, uSight * 0.3, vFar) * max(mix(dash, 1.0, uSteady), front);
    gl_FragColor = vec4(mix(uColor, vec3(1.0), dash * uBright + front * 0.6), alpha);
    #include <colorspace_fragment>
  }`;

function buildGeometry(lines) {
  const position = [], heading = [], strand = [], index = [];
  const way = new THREE.Vector3();
  lines.forEach((points, line) => {
    const total = points.reduce((sum, point, i) => sum + (i ? point.distanceTo(points[i - 1]) : 0), 0);
    let along = 0;
    points.forEach((point, i) => {
      if (i) along += point.distanceTo(points[i - 1]);
      way.subVectors(points[Math.min(i + 1, points.length - 1)], points[Math.max(i - 1, 0)]).normalize();
      for (const side of [-1, 1]) {
        position.push(point.x, point.y, point.z);
        heading.push(way.x, way.y, way.z);
        strand.push(side, along, along / total, (line * 0.618) % 1);
      }
      const last = position.length / 3 - 1;
      if (i) index.push(last - 3, last - 2, last - 1, last - 1, last - 2, last);
    });
  });
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  geometry.setAttribute('heading', new THREE.Float32BufferAttribute(heading, 3));
  geometry.setAttribute('strand', new THREE.Float32BufferAttribute(strand, 4));
  geometry.setIndex(index);
  geometry.computeBoundingSphere();
  return geometry;
}

/**
 * One mesh for many lines of Vector3 points. `steady` 0 shows only the running
 * dashes, 1 an unbroken line; `softEnds` is how much both ends fade, 0 to 1;
 * `bright` how white the dashes glow;
 * `sight` is how far off they fade away and
 * `near` between which distances they clear before the eye. Returns { mesh, show(power, reach), turn(backwards) }.
 */
export function createFlowStrands(lines, { color, width, farWidth = 0.0009, dash = 40, speed = 30, steady = 0, alpha = 1, bright = 0.35, softEnds = 0, sight = 1e5, near = [1.5, 7] }) {
  const material = new THREE.ShaderMaterial({
    vertexShader, fragmentShader, transparent: true, depthWrite: false, side: THREE.DoubleSide,
    uniforms: {
      uTime: airUniforms.uTime, uColor: { value: new THREE.Color(color) }, uWidth: { value: width }, uFarWidth: { value: farWidth },
      uDash: { value: dash }, uSpeed: { value: speed }, uSteady: { value: steady }, uAlpha: { value: alpha }, uBright: { value: bright },
      uSoftEnds: { value: softEnds }, uSight: { value: sight }, uNear: { value: new THREE.Vector2(...near) }, uPower: { value: 1 }, uWay: { value: 1 }, uReach: { value: 1 },
    },
  });
  const mesh = new THREE.Mesh(buildGeometry(lines), material);
  mesh.renderOrder = 7;

  function show(power, reach = 1) {
    mesh.visible = power > 0.004 && reach > 0;
    material.uniforms.uPower.value = power;
    material.uniforms.uReach.value = reach;
  }
  /** Runs the light from the last point to the first instead. */
  function turn(backwards) { material.uniforms.uWay.value = backwards ? -1 : 1; }
  return { mesh, show, turn };
}
