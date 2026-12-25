// Shows a play session: animated models, dust and spray, and the camera.
import * as THREE from 'three';
import { clamp, headingX, headingZ } from '../core/math.js';
import { createTravellerModel } from '../player/travellerModel.js';
import { createTravellerAnimation } from '../player/travellerAnimation.js';
import { createSkiffModel } from '../vehicle/skiffModel.js';
import { createDustPuffs } from '../effects/dustPuffs.js';
import { createFollowCamera } from '../camera/followCamera.js';
import { createWaypointLight } from '../map/waypointLight.js';

const SPRAY = new THREE.Color('#f2fbfa');
const stillLook = { lookX: 0, lookY: 0, zoom: 0 };

export function createPlayView({ theme, world, stage, session }) {
  const { traveller, skiff, journey } = session, { heightField, surfaceMap } = world;
  const body = createTravellerModel(theme.travellerColors), animation = createTravellerAnimation(body);
  const craft = createSkiffModel(theme.vehicleColors), dust = createDustPuffs();
  const marker = createWaypointLight(heightField, theme.mapColors.waypoint);
  const camera = createFollowCamera(stage.camera, world);
  stage.scene.add(body.root, craft.root, dust.points, marker.mesh);

  const soil = new THREE.Color();
  let trail = 0, jolt = 0, lastLanding = 0;
  const speedOf = ({ velocity }) => Math.hypot(velocity.x, velocity.z);
  const overWater = (x, z) => heightField.waterLevel(x, z) > heightField.groundHeight(x, z) + 0.05;

  /** Dust in the colour of the ground, or spray where there is water. */
  function kickUp(x, y, z, look) {
    if (overWater(x, z)) {
      dust.emit(x, heightField.waterLevel(x, z) + 0.1, z, { ...look, color: SPRAY, rise: (look.rise || 1) * 1.8 });
      return;
    }
    surfaceMap.groundColorAt(x, z, soil);
    dust.emit(x, y, z, { ...look, color: soil.lerp(SPRAY, 0.35) });
  }

  function showFootwork({ footfall }) {
    const { x, y, z } = traveller.position, pace = clamp(speedOf(traveller) / 9, 0, 1);
    if (footfall > 0 && traveller.mode === 'ground' && pace > 0.4) {
      kickUp(x, y + 0.08, z, { count: 1 + Math.round(footfall * 2), spread: 0.5, rise: 0.5, grow: 1.6, span: 0.6, radius: 0.16, alpha: 0.4 });
    }
    // `landing` stays up for several frames; only its leading edge matters.
    if (traveller.landing > lastLanding + 0.12) {
      jolt = Math.max(jolt, traveller.landing * 0.8);
      kickUp(x, y + 0.1, z, { count: 5 + Math.round(traveller.landing * 14), spread: 2.6, rise: 0.8, grow: 2.2, span: 0.9, radius: 0.24, alpha: 0.5 });
    }
    lastLanding = traveller.landing;
  }

  function showWake(dt) {
    const pace = clamp(speedOf(skiff) / 26, 0, 1);
    if (skiff.bump > 0.15) jolt = Math.max(jolt, skiff.bump * 0.7);
    trail += dt * pace * 34;
    for (; trail > 1; trail--) {
      const side = Math.random() - 0.5, { position, yaw } = skiff;
      const x = position.x - headingX(yaw) * 2 + Math.cos(yaw) * side * 2, z = position.z - headingZ(yaw) * 2 - Math.sin(yaw) * side * 2;
      kickUp(x, heightField.groundHeight(x, z) + 0.15, z, { count: 1, spread: 1.2, rise: 0.9, grow: 2.4, span: 1.1, radius: 0.35, alpha: 0.32 });
    }
  }

  function subject() {
    if (session.riding) return { mode: 'ride', position: skiff.position, velocity: skiff.velocity, yaw: skiff.yaw, grade: skiff.grade, jolt };
    const { position, velocity, yaw, grade } = traveller;
    return { mode: traveller.mode === 'glide' ? 'glide' : 'walk', position, velocity, yaw, grade, jolt };
  }

  /** Poses everything for the frame. `hurry` builds all scenery at once. */
  function update(look, dt, hurry = false) {
    jolt = 0;
    showFootwork(animation.update(traveller, dt));
    craft.update(skiff, dt);
    showWake(dt);
    camera.update(subject(), look || stillLook, dt);
    dust.update(dt, stage.viewHeight());
    marker.update(journey.waypoint, stage.camera.position);
    return world.follow(stage.camera, traveller.position, hurry);
  }

  /** Jumps the camera behind the player, after any teleport. */
  function settle(yaw = subject().yaw, pitch) {
    animation.reset();
    camera.snapBehind(subject(), yaw, pitch);
  }

  return { camera, update, settle };
}
