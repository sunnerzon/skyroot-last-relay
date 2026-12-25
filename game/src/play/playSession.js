// The rules of play: one traveller, one skiff, and who is steering which.
// Steps in fixed slices of time and never touches the screen.
import { createTravellerMotion } from '../player/travellerMotion.js';
import { createSkiffMotion } from '../vehicle/skiffMotion.js';
import { SEAT } from '../vehicle/skiffModel.js';
import { createExploredArea } from '../map/exploredArea.js';
import { createJourney } from '../journey/journey.js';
import { emptyIntent } from '../input/playerInput.js';
import { clamp, headingX, headingZ } from '../core/math.js';

const MOUNT_REACH = 4.6, STEP_ASIDE = 2.3, LONGEST_STEP = 1 / 60;
const SIGHT = { near: 210, perMetreUp: 1.1, far: 520 }; // how far the map fills in

export function createPlaySession({ theme, world, onDiscover, onRegion, onRide }) {
  const { heightField, solids, regionField, size, dayCycle } = world;
  const { spawn, vehicleStart, startHour } = theme.worldShape;
  const traveller = createTravellerMotion({ heightField, solids, start: spawn });
  const skiff = createSkiffMotion({ heightField, solids, start: vehicleStart });
  const explored = createExploredArea(size, theme.mapColors.unknown);
  const journey = createJourney({ landmarks: theme.landmarks, regionField, onDiscover, onRegion });
  const session = { traveller, skiff, explored, journey, riding: false, advance, begin, resumeFrom, snapshot, skiffInReach, setRiding, where };

  function skiffInReach() {
    return !session.riding && traveller.position.distanceTo(skiff.position) < MOUNT_REACH;
  }

  /** Puts the rider on the seat and gives the body the craft's attitude. */
  function holdSeat() {
    const { position, yaw } = skiff;
    traveller.position.set(position.x - headingX(yaw) * SEAT.z, position.y + SEAT.y, position.z - headingZ(yaw) * SEAT.z);
    traveller.velocity.copy(skiff.velocity);
    Object.assign(traveller, { mode: 'ride', yaw, bank: skiff.bank, pitch: skiff.pitch, landing: 0, airTime: 0 });
  }

  /** The first clear side of the skiff, or its own spot when hemmed in. */
  function groundBeside() {
    const { position, yaw } = skiff, rightX = Math.cos(yaw), rightZ = -Math.sin(yaw);
    const here = heightField.groundHeight(position.x, position.z);
    for (const [side, along] of [[-1, 0], [1, 0], [0, -1.6], [0, 1.6]]) {
      const x = position.x + (rightX * side + headingX(yaw) * along) * STEP_ASIDE;
      const z = position.z + (rightZ * side + headingZ(yaw) * along) * STEP_ASIDE;
      const y = heightField.groundHeight(x, z);
      if (Math.abs(y - here) < 2.5 && !solids.isInside(x, y + 1, z, 0.5)) return { x, z };
    }
    return position;
  }

  function setRiding(riding) {
    if (riding === session.riding) return;
    session.riding = riding;
    if (riding) {
      skiff.coming = false;
      holdSeat();
    } else {
      const { x, z } = groundBeside();
      traveller.pitch = 0;
      traveller.placeAt(x, z, skiff.yaw);
      traveller.velocity.set(skiff.velocity.x * 0.3, 0, skiff.velocity.z * 0.3);
    }
    onRide?.(riding);
  }

  function answerPresses(intent) {
    if (intent.ridePressed || intent.touchRidePressed) {
      if (session.riding) setRiding(false);
      else if (skiffInReach()) setRiding(true);
      else if (intent.touchRidePressed) skiff.call(traveller.position);
    }
    if (intent.callPressed && !session.riding) skiff.call(traveller.position);
  }

  function step(intent, cameraYaw, dt) {
    if (session.riding) {
      skiff.step(intent, null, dt);
      holdSeat();
    } else {
      traveller.step(intent, cameraYaw, dt);
      skiff.step(null, traveller.position, dt);
    }
    world.passTime(dt);
    const { x, y, z } = traveller.position;
    explored.reveal(x, z, clamp(SIGHT.near + Math.max(0, y) * SIGHT.perMetreUp, SIGHT.near, SIGHT.far));
    journey.update(traveller.position, dt);
  }

  /** Moves the world on by `dt`, in slices short enough to stay stable. */
  function advance(intent, cameraYaw, dt) {
    answerPresses(intent);
    const slices = Math.max(1, Math.ceil(dt / LONGEST_STEP - 0.01));
    let held = intent;
    for (let i = 0; i < slices; i++) {
      step(held, cameraYaw, dt / slices);
      if (held.jumpPressed) held = { ...held, jumpPressed: false }; // a press counts once
    }
  }

  /** A fresh journey from the starting point. */
  function begin() {
    session.riding = false;
    journey.reset();
    explored.fromText('');
    traveller.pitch = 0;
    traveller.placeAt(spawn.x, spawn.z, spawn.yaw);
    skiff.placeAt(vehicleStart.x, vehicleStart.z, vehicleStart.yaw);
    dayCycle.hour = startHour;
    step(emptyIntent(), spawn.yaw, LONGEST_STEP);
  }

  const place = ({ position, yaw }) => ({ x: position.x, z: position.z, yaw });
  /** Where everyone is, in the shape the maps draw. */
  function where() {
    return { player: place(traveller), skiff: place(skiff), riding: session.riding };
  }
  function snapshot() {
    return {
      seed: theme.worldShape.seed, ...where(), hour: dayCycle.hour,
      discovered: [...journey.discovered], waypoint: journey.waypoint, explored: explored.toText(),
    };
  }
  function resumeFrom(saved) {
    begin();
    journey.discovered.clear();
    for (const { id } of theme.landmarks) if (saved.discovered.includes(id)) journey.discovered.add(id);
    journey.waypoint = saved.waypoint;
    explored.fromText(saved.explored);
    dayCycle.hour = saved.hour;
    const { player, skiff: craft } = saved;
    if (craft) skiff.placeAt(craft.x, craft.z, craft.yaw);
    traveller.placeAt(player.x, player.z, player.yaw);
    if (saved.riding && craft) setRiding(true);
  }

  return session;
}
