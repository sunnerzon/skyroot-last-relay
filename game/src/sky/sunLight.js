// Sun, moon and sky light, with a shadow window that travels with the player.
import * as THREE from 'three';
import { airUniforms } from './atmosphere.js';

const SHADOW_REACH = 95;
const LIGHT_DISTANCE = 420;

export function createSunLight(scene, dayCycle, shadowSize) {
  const sun = new THREE.DirectionalLight(0xffffff, 1);
  sun.castShadow = true;
  sun.shadow.mapSize.set(shadowSize, shadowSize);
  sun.shadow.bias = -0.0006;
  sun.shadow.normalBias = 0.35;
  sun.shadow.intensity = 0.86;
  Object.assign(sun.shadow.camera, { left: -SHADOW_REACH, right: SHADOW_REACH, top: SHADOW_REACH, bottom: -SHADOW_REACH, near: 10, far: 900 });
  const skyLight = new THREE.HemisphereLight(0xffffff, 0xffffff, 1);
  scene.add(sun, sun.target, skyLight);

  const right = new THREE.Vector3(), up = new THREE.Vector3(), centre = new THREE.Vector3();

  function update(focus) {
    airUniforms.uFocus.value.copy(focus);
    const { light, lightDirection } = dayCycle;
    sun.color.copy(light.sun);
    sun.intensity = light.sunPower;
    skyLight.color.copy(light.sky);
    skyLight.groundColor.copy(light.earth);
    skyLight.intensity = light.ambient * 1.25;

    // Move in whole shadow texels so edges do not crawl.
    const texel = (SHADOW_REACH * 2) / shadowSize;
    right.set(0, 1, 0).cross(lightDirection).normalize();
    up.crossVectors(lightDirection, right);
    const a = Math.round(focus.dot(right) / texel) * texel, b = Math.round(focus.dot(up) / texel) * texel;
    centre.copy(right).multiplyScalar(a).addScaledVector(up, b).addScaledVector(lightDirection, focus.dot(lightDirection));
    sun.target.position.copy(centre);
    sun.position.copy(centre).addScaledVector(lightDirection, LIGHT_DISTANCE);
    sun.target.updateMatrixWorld();
  }

  return { update };
}
