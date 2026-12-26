// The hover skiff: a spring under the hull, drift through turns, and slopes
// that push back. Rides over land and water alike.
import * as THREE from 'three';
import { clamp, damp, headingX, headingZ, wrapAngle, yawTowards } from '../core/math.js';

const HOVER = 1.15, HULL_RADIUS = 1.5, HULL_HEIGHT = 1.6, HALF_LENGTH = 2.3;
const CRUISE = 25, BOOST = 35, REVERSE = 7, THRUST = 15, BRAKE = 24;
const GRIP = 2.7, TURN = 1.55, GRAVITY = 20;
const DRIFT = { from: 9, brake: 7, turn: 1.55, grip: 1.5 }; // braking into a turn at speed swings the stern round
const CALL_SPEED = 32, CALL_STOP = 5.5;
export const CALL_RANGE = 90;
export const SEAT = { y: -0.28, z: 0.35 }; // where the rider's feet origin goes

/** `boost` pays for the fast gear: { energy, cost } or nothing at all. */
export function createSkiffMotion({ heightField, solids, start, boost }) {
  const edge = heightField.size / 2 - 40;
  const normal = new THREE.Vector3();
  const skiff = {
    position: new THREE.Vector3(start.x, 0, start.z), velocity: new THREE.Vector3(),
    yaw: start.yaw, bank: 0, pitch: 0, turnRate: 0, bump: 0, grade: 0, coming: false, boosting: false,
    waiting: false, // called, and not ridden since
    step, placeAt, call,
  };
  placeAt(start.x, start.z, start.yaw);

  function baseHeight(x, z, feet) {
    return Math.max(solids.floorHeight(x, z, feet, 0.9), heightField.waterLevel(x, z));
  }

  function placeAt(x, z, yaw) {
    skiff.position.set(x, baseHeight(x, z, heightField.groundHeight(x, z)) + HOVER, z);
    skiff.velocity.set(0, 0, 0);
    Object.assign(skiff, { yaw, bank: 0, pitch: 0, turnRate: 0, coming: false, waiting: false, boosting: false });
  }

  /** Starts flying towards a caller; skips ahead when it is far away. */
  function call(target) {
    const { position } = skiff;
    const dx = target.x - position.x, dz = target.z - position.z, distance = Math.hypot(dx, dz);
    if (distance > CALL_RANGE) {
      placeAt(target.x - (dx / distance) * CALL_RANGE, target.z - (dz / distance) * CALL_RANGE, yawTowards(dx, dz));
    }
    skiff.coming = skiff.waiting = true;
  }

  function comeTo(target, dt) {
    const { position, velocity } = skiff;
    const dx = target.x - position.x, dz = target.z - position.z, distance = Math.hypot(dx, dz);
    if (distance < CALL_STOP) {
      skiff.coming = false;
      return;
    }
    const speed = Math.min(CALL_SPEED, (distance - CALL_STOP) * 1.6 + 2.5);
    velocity.x = damp(velocity.x, (dx / distance) * speed, 4, dt);
    velocity.z = damp(velocity.z, (dz / distance) * speed, 4, dt);
    skiff.turnRate = clamp(wrapAngle(yawTowards(dx, dz) - skiff.yaw) * 3, -2.4, 2.4);
    skiff.yaw = wrapAngle(skiff.yaw + skiff.turnRate * dt);
  }

  function drive(intent, dt) {
    const { position, velocity } = skiff;
    const forwardX = headingX(skiff.yaw), forwardZ = headingZ(skiff.yaw);
    let along = velocity.x * forwardX + velocity.z * forwardZ;
    let sideways = velocity.x * -forwardZ + velocity.z * forwardX;
    const ahead = heightField.groundHeight(position.x + forwardX * 6, position.z + forwardZ * 6);
    const here = heightField.groundHeight(position.x, position.z);
    skiff.grade = Math.max(ahead, 0) - Math.max(here, 0) > 0 ? (Math.max(ahead, 0) - Math.max(here, 0)) / 6 : 0;

    const throttle = intent.moveY;
    skiff.boosting = intent.run && throttle > 0.05 && boost.energy.spend(boost.cost, dt);
    const top = (skiff.boosting ? BOOST : CRUISE) * clamp(1.05 - skiff.grade * 0.85, 0.12, 1);
    const drifting = throttle < -0.05 && Math.abs(intent.moveX) > 0.3 && along > DRIFT.from;
    if (drifting) along -= DRIFT.brake * dt;
    else if (throttle > 0.05) along += clamp(top * throttle - along, -BRAKE * 0.5 * dt, THRUST * (skiff.boosting ? 1.35 : 1) * dt);
    else if (throttle < -0.05) along += clamp(REVERSE * throttle - along, -BRAKE * dt, BRAKE * dt);
    else along = damp(along, 0, 0.55, dt);
    sideways = damp(sideways, 0, drifting ? DRIFT.grip : GRIP, dt);
    velocity.x = forwardX * along - forwardZ * sideways;
    velocity.z = forwardZ * along + forwardX * sideways;

    const bite = clamp(Math.abs(along) / 7, 0.35, 1) * (1 - 0.25 * clamp((along - CRUISE) / 10, 0, 1));
    skiff.turnRate = damp(skiff.turnRate, -intent.moveX * TURN * (drifting ? DRIFT.turn : 1) * bite * (along < -0.5 ? -1 : 1), 5, dt);
    skiff.yaw = wrapAngle(skiff.yaw + skiff.turnRate * dt);
  }

  function step(intent, caller, dt) {
    const { position, velocity } = skiff;
    if (!intent) skiff.boosting = false;
    if (intent) drive(intent, dt);
    else if (skiff.coming && caller) comeTo(caller, dt);
    else {
      velocity.x = damp(velocity.x, 0, 2.2, dt);
      velocity.z = damp(velocity.z, 0, 2.2, dt);
      skiff.turnRate = damp(skiff.turnRate, 0, 5, dt);
    }
    const arriving = skiff.coming && !intent;
    if (heightField.waterLevel(position.x, position.z) < heightField.groundHeight(position.x, position.z)) {
      heightField.groundNormal(position.x, position.z, normal, 2.5);
      if (normal.y < 0.9 && !arriving) {
        velocity.x += normal.x * GRAVITY * 0.55 * dt;
        velocity.z += normal.z * GRAVITY * 0.55 * dt;
      }
    }

    position.x = clamp(position.x + velocity.x * dt, -edge, edge);
    position.z = clamp(position.z + velocity.z * dt, -edge, edge);
    position.y -= HOVER * 0.7;
    const wall = arriving ? null : solids.pushOut(position, HULL_RADIUS, HULL_HEIGHT, 0.7);
    position.y += HOVER * 0.7;
    skiff.bump = 0;
    if (wall) {
      const into = velocity.x * wall.x + velocity.z * wall.z;
      if (into < 0) {
        velocity.x -= wall.x * into * 1.35;
        velocity.z -= wall.z * into * 1.35;
        skiff.bump = clamp(-into / 20, 0, 1);
      }
    }

    const forwardX = headingX(skiff.yaw), forwardZ = headingZ(skiff.yaw), feet = position.y - HOVER * 0.7;
    const base = baseHeight(position.x, position.z, feet);
    const front = baseHeight(position.x + forwardX * HALF_LENGTH, position.z + forwardZ * HALF_LENGTH, feet);
    const back = baseHeight(position.x - forwardX * HALF_LENGTH, position.z - forwardZ * HALF_LENGTH, feet);
    const height = position.y - Math.max(base, (front + back) / 2);
    const push = height < HOVER * 1.6 ? (HOVER - height) * 62 - velocity.y * 10 : -Infinity;
    velocity.y = clamp(velocity.y + Math.max(push, -GRAVITY) * dt, -45, 22);
    position.y += velocity.y * dt;
    const lowest = base + 0.3;
    if (position.y < lowest) {
      skiff.bump = Math.max(skiff.bump, clamp((-velocity.y - 6) / 20, 0, 1));
      position.y = lowest;
      velocity.y = Math.max(velocity.y, 0);
    }

    const speed = Math.hypot(velocity.x, velocity.z);
    const nose = height < HOVER * 2.5 ? Math.atan2(front - back, HALF_LENGTH * 2) : clamp(velocity.y * 0.02, -0.35, 0.3);
    skiff.pitch = damp(skiff.pitch, nose, 7, dt);
    skiff.bank = damp(skiff.bank, clamp(skiff.turnRate * speed * 0.017, -0.5, 0.5), 5, dt);
  }

  return skiff;
}
