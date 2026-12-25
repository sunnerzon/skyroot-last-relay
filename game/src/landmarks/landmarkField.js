// Raises the landmarks from the theme data and registers what blocks the way.
import * as THREE from 'three';
import { createMeshBuilder } from '../core/meshBuilder.js';
import { airUniforms, giveAir } from '../sky/atmosphere.js';
import { landmarkModels } from './landmarkModels.js';

const BEAM_LENGTH = 520;

function toWorldSolid(solid, landmark, ground) {
  const { scale, yaw } = landmark, cos = Math.cos(yaw), sin = Math.sin(yaw);
  const x = landmark.x + (solid.x * cos + solid.z * sin) * scale;
  const z = landmark.z + (-solid.x * sin + solid.z * cos) * scale;
  const world = { ...solid, x, z, bottom: ground + solid.bottom * scale, top: ground + solid.top * scale };
  if (solid.shape === 'cylinder') return { ...world, radius: solid.radius * scale };
  return { ...world, halfX: solid.halfX * scale, halfZ: solid.halfZ * scale, yaw: solid.yaw + yaw };
}

function createBeam(color) {
  const geometry = new THREE.ConeGeometry(26, BEAM_LENGTH, 20, 1, true).translate(0, -BEAM_LENGTH / 2, 0).rotateX(Math.PI / 2);
  return new THREE.Mesh(geometry, new THREE.ShaderMaterial({
    uniforms: { uColor: { value: new THREE.Color(color) }, uStrength: { value: 0 } },
    vertexShader: `varying float vAlong; void main() { vAlong = abs(position.z) / ${BEAM_LENGTH.toFixed(1)}; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: 'uniform vec3 uColor; uniform float uStrength; varying float vAlong; void main() { gl_FragColor = vec4(uColor, uStrength * pow(1.0 - vAlong, 1.6)); }',
    transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
  }));
}

export function createLandmarkField({ landmarks, heightField, solids }) {
  const group = new THREE.Group();
  const stoneMaterial = giveAir(new THREE.MeshLambertMaterial({ vertexColors: true }), { key: 'stone' });
  const glowStrength = { value: 1 };
  const glowMaterial = giveAir(new THREE.MeshBasicMaterial({ vertexColors: true }), {
    key: 'glow', uniforms: { uGlowStrength: glowStrength }, fragmentHead: 'uniform float uGlowStrength;', colorCode: 'diffuseColor.rgb *= uGlowStrength;',
  });
  const beams = [];

  for (const landmark of landmarks) {
    const build = landmarkModels[landmark.model];
    if (!build) throw new Error(`Unknown landmark model: ${landmark.model}`);
    const stone = createMeshBuilder(landmark.id.length * 31), glow = createMeshBuilder(7), local = [];
    build({ stone, glow, colors: landmark.colors, solids: local });
    const ground = heightField.groundHeight(landmark.x, landmark.z);
    const place = new THREE.Group();
    place.position.set(landmark.x, ground, landmark.z);
    place.rotation.y = landmark.yaw;
    place.scale.setScalar(landmark.scale);
    const body = new THREE.Mesh(stone.build(), stoneMaterial);
    body.castShadow = body.receiveShadow = true;
    place.add(body, new THREE.Mesh(glow.build(), glowMaterial));
    if (landmark.model === 'beacon') {
      const beam = createBeam(landmark.colors.glow);
      beam.position.y = 59;
      place.add(beam);
      beams.push(beam);
    }
    group.add(place);
    for (const solid of local) solids.add(toWorldSolid(solid, landmark, ground));
  }

  function update(night) {
    glowStrength.value = 1 + night * 1.1;
    for (const beam of beams) {
      beam.rotation.y = airUniforms.uTime.value * 0.45;
      beam.material.uniforms.uStrength.value = night * 0.42;
      beam.visible = night > 0.02;
    }
  }

  return { group, update };
}
