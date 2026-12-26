// Poses the traveller from what the body is doing. All motion is computed.
import { clamp, damp, lerp, smoothstep, TAU, wrapAngle } from '../core/math.js';

const JOINTS = ['hipsY', 'hipsPitch', 'hipsRoll', 'chestPitch', 'chestTwist', 'headPitch', 'armL', 'armR', 'armSpread', 'elbow', 'legL', 'legR', 'kneeL', 'kneeR'];
const SPREAD = { plain: [1, 1], broad: [1.22, 1.12], swift: [0.82, 0.9] }; // span and depth of each wing

export function createTravellerAnimation(model) {
  const pose = Object.fromEntries(JOINTS.map((name) => [name, 0]));
  let stride = 0, squash = 0, wingOpen = 0, lastYaw = 0, lean = 0, time = 0, shownY = null, footfall = 0;

  function strideCycle(speed, dt) {
    const run = smoothstep(5.5, 9, speed), going = smoothstep(0.2, 2.2, speed);
    const before = Math.floor(stride / Math.PI);
    stride += dt * speed * lerp(1.72, 1.34, run);
    if (speed < 0.2) stride = damp(stride, Math.round(stride / Math.PI) * Math.PI, 8, dt);
    else if (Math.floor(stride / Math.PI) !== before) footfall = 0.35 + run * 0.65;
    const swing = Math.sin(stride) * lerp(0.62, 1.0, run) * going;
    const lift = (phase) => Math.max(0, Math.cos(phase)) * lerp(0.95, 1.75, run) * going;
    return {
      hipsY: Math.abs(Math.cos(stride)) * lerp(0.035, 0.085, run) * going - 0.03 * going + Math.sin(time * 1.9) * 0.006,
      hipsPitch: -lerp(0.05, 0.24, run) * going, hipsRoll: Math.sin(stride) * 0.03 * going,
      chestPitch: -0.05 * going + Math.sin(time * 1.9) * 0.012, chestTwist: -swing * 0.22, headPitch: lerp(0.03, 0.2, run) * going,
      armL: -swing * 0.95, armR: swing * 0.95, armSpread: 0.13 + run * 0.1, elbow: lerp(0.22, 1.35, run * going) + 0.25 * going,
      legL: swing + 0.12 * going, legR: -swing + 0.12 * going, kneeL: -lift(stride) - 0.08 * going, kneeR: -lift(stride + Math.PI) - 0.08 * going,
    };
  }

  const airborne = (rising) => ({
    hipsY: 0, hipsPitch: -0.1, hipsRoll: 0, chestPitch: rising ? 0.05 : -0.18, chestTwist: 0, headPitch: rising ? 0.1 : -0.1,
    armL: rising ? 0.9 : 0.3, armR: rising ? -0.5 : 0.2, armSpread: rising ? 0.35 : 1.05, elbow: 0.5,
    legL: rising ? 0.85 : 0.35, legR: rising ? -0.35 : -0.15, kneeL: rising ? -1.2 : -0.6, kneeR: -0.5,
  });
  const hanging = () => ({
    hipsY: -0.05, hipsPitch: -0.55, hipsRoll: 0, chestPitch: 0.1, chestTwist: 0, headPitch: 0.45,
    armL: 2.95, armR: 2.95, armSpread: 0.06, elbow: 0.12,
    legL: -0.35 + Math.sin(time * 2.3) * 0.08, legR: -0.2 - Math.sin(time * 2.3) * 0.08, kneeL: -0.35, kneeR: -0.55,
  });
  function swimming(speed, dt) {
    stride += dt * (2.4 + speed * 1.1);
    const going = smoothstep(0.3, 2, speed), kick = Math.sin(stride * 1.6) * 0.38;
    return {
      hipsY: Math.sin(time * 1.7) * 0.05 + going * 0.22, hipsPitch: -1.15 * going, hipsRoll: Math.sin(stride) * 0.14 * going,
      chestPitch: 0.12 * going, chestTwist: 0, headPitch: 0.75 * going,
      armL: going ? Math.sin(stride) * 1.3 + 1.5 * going : 0.4, armR: going ? -Math.sin(stride) * 1.3 + 1.5 * going : 0.4, armSpread: lerp(1.1, 0.4, going), elbow: 0.45,
      legL: kick - 1.1 * going, legR: -kick - 1.1 * going, kneeL: -0.35, kneeR: -0.35,
    };
  }
  const seated = () => ({
    hipsY: -0.34, hipsPitch: 0.04, hipsRoll: 0, chestPitch: -0.12, chestTwist: 0, headPitch: 0.08,
    armL: 1.05, armR: 1.05, armSpread: 0.1, elbow: 0.45, legL: 1.35, legR: 1.35, kneeL: -1.2, kneeR: -1.2,
  });

  /** body: travellerMotion state, or the same shape while riding. */
  /** `wingKind` is the wing in use: the kitemaker's are longer or shorter than the plain one. */
  function update(body, dt, wingKind = 'plain') {
    const { position, velocity } = body;
    const speed = Math.hypot(velocity.x, velocity.z);
    time += dt;
    footfall = 0;
    const wanted = body.mode === 'ride' ? seated()
      : body.mode === 'glide' ? hanging()
        : body.mode === 'swim' ? swimming(speed, dt)
          : body.mode === 'air' && body.airTime > 0.05 ? airborne(velocity.y > 0) : strideCycle(speed, dt);
    const rate = body.mode === 'ground' ? 18 : 9;
    for (const name of JOINTS) pose[name] = damp(pose[name], wanted[name], rate, dt);

    if (body.landing > 0) {
      squash = Math.max(squash, body.landing);
      body.landing = 0;
    }
    squash = damp(squash, 0, 6.5, dt);
    const turnRate = dt > 0 ? wrapAngle(body.yaw - lastYaw) / dt : 0;
    lastYaw = body.yaw;
    lean = damp(lean, body.mode === 'ground' ? clamp(turnRate * speed * 0.0075, -0.3, 0.3) : 0, 7, dt);

    const { root, hips, chest, tail, head, arms, legs, scarf, wing } = model;
    // Small steps and stairs are smoothed on the model, never on the body.
    const ground = body.mode === 'ground' && shownY !== null && Math.abs(shownY - position.y) < 1;
    shownY = ground ? damp(shownY, position.y, 24, dt) : position.y;
    root.position.set(position.x, shownY, position.z);
    root.rotation.set(body.pitch || 0, body.yaw, body.bank + lean, 'YXZ');
    const crouch = squash * 0.42;
    hips.position.y = 0.92 + pose.hipsY - crouch;
    hips.rotation.set(pose.hipsPitch - crouch * 0.7, 0, pose.hipsRoll);
    chest.rotation.set(pose.chestPitch - crouch * 0.6, pose.chestTwist, 0);
    head.rotation.set(pose.headPitch + crouch * 0.9, -pose.chestTwist, 0);
    [pose.armL, pose.armR].forEach((angle, i) => {
      const side = i ? 1 : -1;
      arms[i].upper.rotation.set(angle, 0, side * (pose.armSpread + crouch * 0.9));
      arms[i].lower.rotation.x = pose.elbow;
    });
    // The feet stay under a crouching body: thighs forward, shins back.
    const bend = Math.acos(clamp(1 - crouch / 0.84, -1, 1));
    legs[0].upper.rotation.x = pose.legL + bend - hips.rotation.x;
    legs[1].upper.rotation.x = pose.legR + bend - hips.rotation.x;
    legs[0].lower.rotation.x = pose.kneeL - bend * 2;
    legs[1].lower.rotation.x = pose.kneeR - bend * 2;
    tail.rotation.x = clamp(-speed * 0.02, -0.35, 0) + Math.sin(stride * 2) * 0.03;

    const wind = clamp(Math.hypot(speed, velocity.y) / 10, 0.08, 1);
    scarf.forEach((link, i) => {
      const flutter = Math.sin(time * (5 + wind * 9) - i * 0.95) * (0.05 + wind * 0.16);
      const droop = lerp(i ? 0.1 : 1.25, i ? 0.02 : 0.12, wind);
      link.rotation.x = damp(link.rotation.x, droop + flutter * 0.7, 14, dt);
      link.rotation.y = damp(link.rotation.y, flutter + clamp(-turnRate * 0.05, -0.3, 0.3), 12, dt);
    });

    wingOpen = damp(wingOpen, body.mode === 'glide' ? 1 : 0, body.mode === 'glide' ? 9 : 16, dt);
    wing.visible = wingOpen > 0.03;
    const [span, depth] = SPREAD[wingKind] ?? SPREAD.plain;
    wing.scale.set(wingOpen * span, lerp(0.5, 1, wingOpen), lerp(0.4, 1, wingOpen) * depth);
    wing.rotation.set(-0.08 + Math.sin(time * 2.1) * 0.02, 0, Math.sin(time * 1.4) * 0.025);
    return { footfall, squash };
  }

  return { update, reset: () => { shownY = null; squash = 0; stride = (Math.floor(stride / TAU) + 0.12) * TAU; } };
}
