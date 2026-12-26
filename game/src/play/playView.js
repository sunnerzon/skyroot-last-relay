// Shows a play session: animated models, dust and spray, and the camera.
import * as THREE from 'three';
import { clamp, headingX, headingZ } from '../core/math.js';
import { createTravellerModel } from '../player/travellerModel.js';
import { createTravellerAnimation } from '../player/travellerAnimation.js';
import { createSkiffModel } from '../vehicle/skiffModel.js';
import { createDustPuffs } from '../effects/dustPuffs.js';
import { createFinaleCamera } from '../camera/finaleCamera.js';
import { createLightPaths } from '../quest/lightPaths.js';
import { createQuestView } from '../quest/questView.js';
import { createWonderView } from '../quest/wonderView.js';
import { createRoadView } from '../wind/roadView.js';
import { createStreamView } from '../wind/streamView.js';
import { createFollowCamera } from '../camera/followCamera.js';
import { createWaypointLight } from '../map/waypointLight.js';

const SPRAY = new THREE.Color('#f2fbfa');
const OVERLOOK = 58; // metres round Kitewick in which the camera stands higher
const WIND_TURNS = 3.5; // seconds the winds take to run out along their roads once the vane is turned
const DARK_SEED = 0.3; // the most the Seed glows before the finale
const stillLook = { lookX: 0, lookY: 0, zoom: 0 };

export function createPlayView({ theme, world, stage, session }) {
  const { traveller, skiff, journey, quest, finale } = session, { heightField, surfaceMap } = world;
  const body = createTravellerModel(theme.travellerColors), animation = createTravellerAnimation(body);
  const craft = createSkiffModel(theme.vehicleColors), dust = createDustPuffs();
  const marker = createWaypointLight(heightField, theme.mapColors.waypoint);
  const camera = createFollowCamera(stage.camera, world);
  const village = theme.landmarks.find(({ id }) => id === theme.quest.village);
  const { colors } = theme.quest, { sites, glow } = quest;
  const props = createQuestView({ director: quest, colors });
  const paths = createLightPaths({ quest: theme.quest, sites, landmarks: theme.landmarks, heightField, colors });
  const streams = createStreamView({ wind: session.wind, current: theme.quest.current, color: colors.wind, glow });
  const roads = createRoadView({ roads: sites.roads.roads, ring: theme.windRoads.ring, heightField, glow });
  const wonders = createWonderView({ waysides: quest.state.waysides, colors, rise: theme.quest.waysides.rise });
  const endingCamera = createFinaleCamera(stage.camera, { seed: sites.seed, heightField });
  stage.scene.add(body.root, craft.root, dust.points, marker.mesh, props.group, paths.group, streams.group, roads.group, wonders.group);

  const soil = new THREE.Color();
  let clock = 0, trail = 0, jolt = 0, lastLanding = 0, ending = false;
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
    if (session.riding) return { mode: 'ride', position: skiff.position, velocity: skiff.velocity, yaw: skiff.yaw, bank: skiff.bank, grade: skiff.grade, jolt };
    const { position, velocity, yaw, bank, grade } = traveller;
    return { mode: traveller.mode === 'glide' ? 'glide' : Math.hypot(position.x - village.x, position.z - village.z) < OVERLOOK ? 'overlook' : 'walk', position, velocity, yaw, bank, grade, jolt };
  }

  /** Towers, beams, streams and the Seed follow what the player has lit. */
  function showLight() {
    const { relays, seedLit } = quest.state, lit = theme.quest.relays.reduce((sum, id) => sum + glow[id], 0) / theme.quest.relays.length;
    for (const id of theme.quest.relays) world.landmarkField.setPower(id, glow[id]);
    const seedPower = finale.playing ? Math.max(lit * DARK_SEED, finale.seedPower()) : seedLit ? 1 : lit * DARK_SEED;
    world.landmarkField.setPower(theme.quest.seed, seedPower);
    const surge = finale.playing ? finale.surge() : relays.size ? 0.15 : 0;
    paths.update({ glow, seedPower: seedLit ? seedPower : 0, surge, spread: finale.playing ? finale.wave() : seedLit ? 1 : 0 });
    const laid = Math.min(1, quest.turnedFor() / WIND_TURNS);
    streams.update(quest.state.windsTurned, laid);
    roads.update(clock, stage.camera.position, quest.flight, laid);
    world.landmarkField.pointVane(theme.quest.village, quest.state.windsTurned ? 0 : Math.PI); // out to the relays, or home from them
  }

  /** The follow camera keeps running underneath, ready to take over again. */
  function showFinale() {
    if (finale.playing && !ending) endingCamera.begin(subject().position);
    ending = finale.playing;
    if (ending) endingCamera.update(finale.time / theme.quest.finaleLength);
  }

  /** Poses everything for the frame. `hurry` builds all scenery at once. */
  function update(look, dt, hurry = false) {
    jolt = 0;
    showFootwork(animation.update(traveller, dt, quest.state.wing));
    craft.update(skiff, dt);
    showWake(dt);
    camera.update(subject(), look || stillLook, dt);
    showFinale();
    showLight();
    props.update(dt, subject().position, stage.camera.position);
    clock += dt;
    wonders.update(clock, dt, stage.camera.position, world.landmarkField.setPower);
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
