// The clock. Turns an hour of the day into sun position, light and sky colour.
import * as THREE from 'three';
import { smoothstep } from '../core/math.js';
import { airUniforms } from './atmosphere.js';

const REAL_SECONDS_PER_DAY = 1080;
const SOUTHWARD = 0.55; // leans the sun's path so the view north is lit from behind
const LINGER = 0.6; // below 1 keeps the sun well up until late, then drops it quickly
const colorNames = ['zenith', 'horizon', 'glow', 'sun', 'sky', 'earth'];
const numberNames = ['sunPower', 'ambient', 'haze', 'stars'];

export function createDayCycle(dayKeys, startHour) {
  const keys = dayKeys.map((key) => ({ ...key, ...Object.fromEntries(colorNames.map((n) => [n, new THREE.Color(key[n])])) }));
  const light = Object.fromEntries(colorNames.map((n) => [n, new THREE.Color()]));
  const sunDirection = new THREE.Vector3(), lightDirection = new THREE.Vector3();
  const cycle = { hour: startHour, light, sunDirection, lightDirection, night: 0, update, apply };

  /** Golden light lingers and deep night hurries, so most play looks its best. */
  function pace() {
    const golden = smoothstep(-0.12, 0.02, sunDirection.y) * smoothstep(0.62, 0.35, sunDirection.y);
    return 1 + cycle.night - golden * 0.65;
  }

  function update(dt) {
    cycle.hour = (cycle.hour + (dt * 24 * pace()) / REAL_SECONDS_PER_DAY) % 24;
    apply();
  }

  function apply() {
    let i = 0;
    while (keys[i + 1].hour < cycle.hour) i++;
    const a = keys[i], b = keys[i + 1], t = (cycle.hour - a.hour) / (b.hour - a.hour);
    for (const name of colorNames) light[name].lerpColors(a[name], b[name], t);
    for (const name of numberNames) light[name] = a[name] + (b[name] - a[name]) * t;

    const angle = ((cycle.hour - 6) / 12) * Math.PI;
    const climb = Math.sin(angle);
    sunDirection.set(Math.cos(angle), Math.sign(climb) * Math.abs(climb) ** LINGER * 0.92, SOUTHWARD).normalize();
    // After dusk the moon takes over the same light from the other side.
    const moon = sunDirection.y < 0;
    lightDirection.copy(sunDirection);
    if (moon) lightDirection.set(-sunDirection.x, -sunDirection.y, sunDirection.z);
    light.sunPower *= smoothstep(0, 0.1, lightDirection.y);
    lightDirection.y = Math.max(lightDirection.y, 0.2);
    lightDirection.normalize();
    cycle.night = smoothstep(0.08, -0.12, sunDirection.y);

    airUniforms.uSunDirection.value.copy(moon ? lightDirection : sunDirection);
    airUniforms.uZenith.value.copy(light.zenith);
    airUniforms.uHorizon.value.copy(light.horizon);
    airUniforms.uGlow.value.copy(light.glow);
    airUniforms.uHaze.value = light.haze;
    airUniforms.uStars.value = light.stars;
    airUniforms.uDaylight.value.copy(light.sun).multiplyScalar((light.sunPower * 0.7) / Math.PI);
    airUniforms.uDaylight.value.r += (light.sky.r * light.ambient) / Math.PI;
    airUniforms.uDaylight.value.g += (light.sky.g * light.ambient) / Math.PI;
    airUniforms.uDaylight.value.b += (light.sky.b * light.ambient) / Math.PI;
  }

  apply();
  return cycle;
}
