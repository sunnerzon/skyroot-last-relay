// How the traveller moves: weight on foot, momentum in the air, a banking
// glide and swimming. No graphics here, so tests can step it directly.
import * as THREE from 'three';
import { approach, clamp, damp, dampAngle, headingX, headingZ, smoothstep, wrapAngle, yawTowards } from '../core/math.js';

export const BODY_RADIUS = 0.42;
export const BODY_HEIGHT = 1.8;

const JOG = 5.2, SPRINT = 9.5;
const PUSH_OFF = 24, BRAKING = 34, AIR_CONTROL = 9;
const JUMP_SPEED = 7.4, RISE_GRAVITY = 18, FALL_GRAVITY = 29, FALL_LIMIT = 42;
const COYOTE_TIME = 0.12, JUMP_MEMORY = 0.14;
const STEEP = 0.64; // normal.y below this and boots lose their grip
const STEP_DOWN = 0.5;
const GLIDE = { cruise: 15.5, surge: 27, sink: 2.1, surgeSink: 3.4, turn: 1.5, clearance: 1.6, draftClearance: 0.5 };
const CIRCLE = { pace: 9.5, room: 7, turn: 2.6 }; // riding an updraft hands-off
const DRAFT_JUMP = 1.35; // rising air under the boots
const PLAIN_WING = { sink: 1, turn: 1, pace: 1 };
const CARRY_AGAINST = 0.35; // steering harder than this against a current leaves it
const SWIM = { float: 1.08, enter: 1.15, speed: 3.2, fast: 4.6 };

/** `air` tells the glider what the wind does here, pays for its surges and holds the `wing` in use. */
export function createTravellerMotion({ heightField, solids, start, air }) {
  const edge = heightField.size / 2 - 40;
  const normal = new THREE.Vector3();
  const body = {
    position: new THREE.Vector3(start.x, 0, start.z), velocity: new THREE.Vector3(),
    yaw: start.yaw, bank: 0, mode: 'ground', stream: null, surging: false, grade: 0, landing: 0, airTime: 0,
    step, placeAt,
  };
  let sinceGround = 0, sinceJumpPress = 1, folded = false; // folded: closed by hand, so Space must be let go before it opens again
  placeAt(start.x, start.z, start.yaw);

  function placeAt(x, z, yaw = body.yaw) {
    const water = heightField.waterLevel(x, z), floor = solids.floorHeight(x, z, heightField.groundHeight(x, z));
    const afloat = water - floor > SWIM.enter;
    body.position.set(x, afloat ? water - SWIM.float : floor, z);
    body.velocity.set(0, 0, 0);
    Object.assign(body, { yaw, bank: 0, landing: 0, airTime: 0, mode: afloat ? 'swim' : 'ground' });
  }

  function steer(targetX, targetZ, grip, dt) {
    const { velocity } = body;
    const dx = targetX - velocity.x, dz = targetZ - velocity.z, gap = Math.hypot(dx, dz);
    const share = gap > 0 ? Math.min(1, (grip * dt) / gap) : 0;
    velocity.x += dx * share;
    velocity.z += dz * share;
  }

  function leap(speed) {
    body.velocity.y = speed;
    body.mode = 'air';
    sinceGround = COYOTE_TIME;
    sinceJumpPress = 1;
  }

  function walk(wish, dt) {
    const { position, velocity } = body;
    const onStone = position.y > heightField.groundHeight(position.x, position.z) + 0.08;
    if (onStone) normal.set(0, 1, 0);
    else heightField.groundNormal(position.x, position.z, normal);
    body.grade = -(normal.x * wish.x + normal.z * wish.z) / normal.y;
    const wading = heightField.waterLevel(position.x, position.z) - position.y;
    const effort = clamp(1 - body.grade * 0.55, 0.35, 1.15) * (1 - 0.45 * smoothstep(0.2, 1.1, wading));
    const speed = (wish.run ? SPRINT : JOG) * wish.amount * effort;
    const slipping = normal.y < STEEP;
    steer(wish.x * speed, wish.z * speed, (wish.amount > 0.05 ? PUSH_OFF : BRAKING) * (slipping ? 0.25 : 1), dt);
    if (slipping) {
      const pull = (STEEP - normal.y + 0.25) * 52 * dt;
      velocity.x += normal.x * pull;
      velocity.z += normal.z * pull;
    }
    if (wish.amount > 0.05) body.yaw = dampAngle(body.yaw, yawTowards(wish.x, wish.z), 11, dt);
    velocity.y = 0;
    sinceGround = 0;
    if (sinceJumpPress < JUMP_MEMORY) leap(JUMP_SPEED * (air.flowAt(position).lift > 0 ? DRAFT_JUMP : 1));
  }

  function fall(wish, intent, dt) {
    const { velocity, position } = body;
    if (sinceJumpPress < JUMP_MEMORY && sinceGround < COYOTE_TIME && velocity.y <= 0) return leap(JUMP_SPEED);
    const floor = solids.floorHeight(position.x, position.z, position.y);
    const clearance = air.flowAt(position).lift > 0 ? GLIDE.draftClearance : GLIDE.clearance;
    folded &&= intent.jumpHeld;
    // A second press opens the wing, and so does holding on once the jump is spent.
    if ((intent.jumpPressed || (intent.jumpHeld && !folded && velocity.y <= 0)) && position.y - floor > clearance) {
      body.mode = 'glide';
      sinceJumpPress = 1;
      return undefined;
    }
    const speed = Math.max(JOG * wish.amount, Math.hypot(velocity.x, velocity.z) * (wish.amount > 0.05 ? 1 : 0.6));
    if (wish.amount > 0.05) {
      steer(wish.x * speed, wish.z * speed, AIR_CONTROL, dt);
      body.yaw = dampAngle(body.yaw, yawTowards(wish.x, wish.z), 5, dt);
    }
    const gravity = velocity.y > 0 && intent.jumpHeld ? RISE_GRAVITY : FALL_GRAVITY;
    velocity.y = Math.max(velocity.y - gravity * dt, -FALL_LIMIT);
    return undefined;
  }

  function glide(wish, intent, dt) {
    const { velocity, position } = body;
    if (intent.jumpPressed) {
      folded = true;
      body.mode = 'air';
      sinceJumpPress = 1;
      return;
    }
    const flow = air.flowAt(position, body.stream), wing = air.wing ?? PLAIN_WING;
    const carried = flow.carry > 0 && !isLeaving(wish, flow);
    body.surging = !carried && wish.run && air.energy.spend(air.surgeCost, dt);
    body.stream = flow.stream;
    if (flow.stream) air.energy.drink(dt);
    const steering = wish.amount > 0.1, guided = carried && flow.guide > 0, rising = flow.stream && !flow.stream.points, circling = !carried && !steering && rising; // above its top too, where the lift is spent
    const heading = guided ? currentHeading(flow, position) : steering ? yawTowards(wish.x, wish.z) : circling ? circleHeading(flow.stream, position) : body.yaw;
    const limit = circling ? CIRCLE.turn : GLIDE.turn * wing.turn;
    const turn = clamp(wrapAngle(heading - body.yaw) * 1.8 * (limit / GLIDE.turn), -limit, limit);
    // The wing rolls out of a turn faster than into one, so weaving left and right stays crisp.
    body.bank = damp(body.bank, turn * 0.42, circling ? 9 : turn * body.bank < 0 ? 8.5 : 5.5, dt);
    body.yaw = wrapAngle(body.yaw + (body.bank / 0.42) * dt);
    const forwardX = headingX(body.yaw), forwardZ = headingZ(body.yaw);
    const cruise = circling ? CIRCLE.pace : (body.surging ? GLIDE.surge : GLIDE.cruise) * wing.pace;
    const pace = damp(Math.hypot(velocity.x, velocity.z), carried ? Math.max(flow.carry, cruise) : cruise, circling ? 3 : carried ? 1.8 : 1.1, dt);
    // Air pushed up a hillside carries the wing over it.
    const ground = Math.max(heightField.groundHeight(position.x, position.z), 0);
    const ahead = Math.max(heightField.groundHeight(position.x + forwardX * 26, position.z + forwardZ * 26), 0);
    const slopeLift = clamp((ahead - ground) / 26, 0, 1) * 13 * smoothstep(60, 12, position.y - ground);
    const sink = (body.surging ? GLIDE.surgeSink : GLIDE.sink) * wing.sink + Math.abs(body.bank) * 1.6;
    const climb = carried ? flow.along.y * flow.carry + (flow.centre.y - position.y) * 0.9 : slopeLift + flow.lift - sink;
    velocity.set(forwardX * pace, damp(velocity.y, climb, 2.6, dt), forwardZ * pace);
  }

  /** Steering across or against a current is how you climb out of it. */
  function isLeaving(wish, { along }) {
    return wish.amount > 0.1 && wish.x * along.x + wish.z * along.z < CARRY_AGAINST;
  }

  /** Round and round inside a rising column, whichever way the wing already leans. */
  function circleHeading(draft, position) {
    const outX = position.x - draft.x, outZ = position.z - draft.z, out = Math.hypot(outX, outZ) || 1;
    const hand = outX * headingZ(body.yaw) - outZ * headingX(body.yaw) >= 0 ? 1 : -1;
    const inward = clamp((out - CIRCLE.room) / 3, -0.8, 1.6);
    return yawTowards((-outZ * hand - outX * inward) / out, (outX * hand - outZ * inward) / out);
  }

  /** Down the current, leaning back towards its middle. */
  function currentHeading({ along, centre }, position) {
    return yawTowards(along.x * 26 + (centre.x - position.x), along.z * 26 + (centre.z - position.z));
  }

  function swim(wish, water, dt) {
    const { position, velocity } = body;
    const speed = (wish.run ? SWIM.fast : SWIM.speed) * wish.amount;
    steer(wish.x * speed, wish.z * speed, 7, dt);
    if (wish.amount > 0.05) body.yaw = dampAngle(body.yaw, yawTowards(wish.x, wish.z), 5, dt);
    velocity.y = damp(velocity.y, (water - SWIM.float - position.y) * 5, 7, dt);
    if (sinceJumpPress < JUMP_MEMORY) leap(JUMP_SPEED * 0.8);
  }

  /** Moves the body, then settles it against walls, floors and water. */
  function settle(dt) {
    const { position, velocity } = body;
    const wasGrounded = body.mode === 'ground', beforeX = position.x, beforeZ = position.z;
    position.addScaledVector(velocity, dt);
    position.x = clamp(position.x, -edge, edge);
    position.z = clamp(position.z, -edge, edge);
    const wall = solids.pushOut(position, BODY_RADIUS, BODY_HEIGHT);
    if (wall) {
      const into = velocity.x * wall.x + velocity.z * wall.z;
      if (into < 0) {
        velocity.x -= wall.x * into;
        velocity.z -= wall.z * into;
        if (body.mode === 'glide' && into < -6) body.mode = 'air';
      }
    }
    if (velocity.y > 0) {
      const ceiling = solids.ceilingHeight(position.x, position.z, position.y + BODY_HEIGHT);
      if (position.y + BODY_HEIGHT > ceiling) {
        position.y = ceiling - BODY_HEIGHT;
        velocity.y = 0;
      }
    }

    const floor = solids.floorHeight(position.x, position.z, position.y, wasGrounded ? 0.55 : 0.3);
    const water = heightField.waterLevel(position.x, position.z), deep = water - floor > SWIM.enter;
    if (body.mode === 'swim') {
      if (!deep) body.mode = 'ground';
      else return;
    }
    if (deep && velocity.y <= 0 && position.y <= water - SWIM.float + 0.15) {
      body.landing = Math.max(body.landing, clamp(-velocity.y / 24, 0, 1));
      velocity.y *= 0.25;
      body.mode = 'swim';
      return;
    }
    const mode = body.mode;
    if (wasGrounded && mode === 'ground') {
      const travelled = Math.hypot(position.x - beforeX, position.z - beforeZ);
      if (floor < position.y - STEP_DOWN - travelled * 1.4) {
        body.mode = 'air';
        velocity.y = 0;
      } else position.y = floor;
    } else if (position.y <= floor && (velocity.y <= 0 || position.y < floor - 0.3)) {
      const impact = clamp((-velocity.y - 4) / 26, 0, 1);
      body.landing = Math.max(body.landing, impact);
      velocity.x *= 1 - impact * 0.55;
      velocity.z *= 1 - impact * 0.55;
      velocity.y = 0;
      position.y = floor;
      body.mode = 'ground';
    }
  }

  /** wish: camera-relative stick turned into a world direction. */
  function step(intent, cameraYaw, dt) {
    const push = Math.min(1, Math.hypot(intent.moveX, intent.moveY));
    const wish = { x: 0, z: 0, amount: push, run: intent.run };
    if (push > 0) {
      const forward = intent.moveY / push, side = intent.moveX / push;
      wish.x = headingX(cameraYaw) * forward + Math.cos(cameraYaw) * side;
      wish.z = headingZ(cameraYaw) * forward - Math.sin(cameraYaw) * side;
    }
    sinceJumpPress = intent.jumpPressed ? 0 : sinceJumpPress + dt;
    sinceGround += dt;
    if (body.mode === 'ground') walk(wish, dt);
    else if (body.mode === 'air') fall(wish, intent, dt);
    else if (body.mode === 'glide') glide(wish, intent, dt);
    else swim(wish, heightField.waterLevel(body.position.x, body.position.z), dt);
    if (body.mode !== 'glide') Object.assign(body, { bank: approach(body.bank, 0, dt * 3), stream: null, surging: false });
    settle(dt);
    body.airTime = body.mode === 'air' || body.mode === 'glide' ? body.airTime + dt : 0;
  }

  return body;
}
