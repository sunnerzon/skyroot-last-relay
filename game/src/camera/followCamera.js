// Third-person camera: trails the traveller, keeps the horizon in frame and
// shortens its boom instead of passing through hills and walls.
import { clamp, damp, dampAngle, smoothstep, wrapAngle } from '../core/math.js';

const PITCH_LOW = -1.15, PITCH_HIGH = 0.5, REST_PITCH = -0.13;
const CLOSEST = 3, FARTHEST = 14, CLEARANCE = 0.35, MARCH_STEP = 0.45;
const IDLE_BEFORE_RECENTRE = 1.6;
const framing = {
  overlook: { reach: 1.15, height: 2.5, recentre: 0.55, lean: 0, aside: 0, pitch: -0.24 }, // on foot among houses and high grass
  walk: { reach: 1, height: 1.75, recentre: 0.55, lean: 0, aside: 0 },
  ride: { reach: 1.5, height: 2.3, recentre: 2.6, lean: 0.16, aside: 2.2 },
  glide: { reach: 1.45, height: 2.1, recentre: 1.6, lean: 0.24, aside: 2.8 },
};

export function createFollowCamera(camera, { heightField, solids }) {
  const view = { yaw: 0, pitch: REST_PITCH, zoom: 6.4, update, snapBehind };
  const focus = { x: 0, y: 0, z: 0 };
  let boom = 6.4, reach = 6.4, height = 1.75, sinceLook = 9, fieldOfView = 62, shake = 0, time = 0, lean = 0;

  /** How far the boom can extend from the head before touching something. */
  function clearLength(dx, dy, dz, wanted) {
    for (let d = 0.5; d < wanted; d += MARCH_STEP) {
      if (solids.isInside(focus.x + dx * d, focus.y + dy * d, focus.z + dz * d, CLEARANCE)) return Math.max(0.7, d - MARCH_STEP);
    }
    return wanted;
  }

  function aim() {
    const cosPitch = Math.cos(view.pitch);
    const backX = Math.sin(view.yaw) * cosPitch, backY = -Math.sin(view.pitch), backZ = Math.cos(view.yaw) * cosPitch;
    return { backX, backY, backZ };
  }

  function update(subject, look, dt) {
    const mode = framing[subject.mode] || framing.walk, onFoot = mode === framing.walk || mode === framing.overlook;
    const speed = Math.hypot(subject.velocity.x, subject.velocity.z);
    time += dt;
    view.zoom = clamp(view.zoom * Math.exp(look.zoom * 0.12), CLOSEST, FARTHEST);
    view.yaw = wrapAngle(view.yaw - look.lookX);
    view.pitch = clamp(view.pitch - look.lookY, PITCH_LOW, PITCH_HIGH);
    sinceLook = Math.abs(look.lookX) + Math.abs(look.lookY) > 0.0004 ? 0 : sinceLook + dt;
    if (sinceLook > IDLE_BEFORE_RECENTRE && speed > 2.5) {
      const ease = mode.recentre * smoothstep(IDLE_BEFORE_RECENTRE, IDLE_BEFORE_RECENTRE + 1, sinceLook);
      // Walking towards the camera must not swing it around.
      const behind = Math.abs(wrapAngle(subject.yaw - view.yaw)) < 2.2 || subject.mode === 'ride';
      if (behind) view.yaw = dampAngle(view.yaw, subject.yaw, ease, dt);
      const slope = clamp((subject.grade || 0) * 0.35, -0.2, 0.25);
      view.pitch = damp(view.pitch, (subject.mode === 'glide' ? -0.24 : mode.pitch ?? REST_PITCH) + slope, ease * 0.8, dt);
    }

    height = damp(height, mode.height, 4, dt);
    // Horizontal lag grows with speed, which makes acceleration visible.
    const rate = onFoot ? 13 : 16;
    focus.x = damp(focus.x, subject.position.x, rate, dt);
    focus.z = damp(focus.z, subject.position.z, rate, dt);
    focus.y = damp(focus.y, subject.position.y + height, onFoot ? 9 : 12, dt);

    lean = damp(lean, subject.bank || 0, 4, dt);
    reach = damp(reach, view.zoom * mode.reach, 3, dt);
    const { backX, backY, backZ } = aim();
    const clear = clearLength(backX, backY, backZ, reach);
    boom = clear < boom ? damp(boom, clear, 28, dt) : damp(boom, clear, 3.2, dt);
    boom = Math.min(boom, clear + 0.5);

    shake = Math.max(damp(shake, 0, 7, dt), subject.jolt || 0);
    const tremble = shake * 0.22 * Math.sin(time * 46);
    // In a turn the camera slides to the outside, so the way ahead shows beside the traveller.
    const aside = clear < reach - 0.5 ? 0 : lean * mode.aside;
    const x = focus.x + backX * boom + Math.cos(view.yaw) * aside, z = focus.z + backZ * boom - Math.sin(view.yaw) * aside;
    const lowest = Math.max(heightField.groundHeight(x, z), heightField.waterLevel(x, z)) + 0.4;
    camera.position.set(x, Math.max(lowest, focus.y + backY * boom) + tremble, z);
    camera.rotation.set(view.pitch, view.yaw, lean * mode.lean, 'YXZ');

    const wide = 62 + 12 * smoothstep(9, 32, speed) + (camera.aspect < 1 ? 10 : 0);
    fieldOfView = damp(fieldOfView, wide, 3, dt);
    if (Math.abs(camera.fov - fieldOfView) > 0.02) {
      camera.fov = fieldOfView;
      camera.updateProjectionMatrix();
    }
  }

  function snapBehind(subject, yaw = subject.yaw, pitch = REST_PITCH) {
    const mode = framing[subject.mode] || framing.walk;
    Object.assign(view, { yaw, pitch });
    height = mode.height;
    reach = view.zoom * mode.reach;
    Object.assign(focus, { x: subject.position.x, y: subject.position.y + height, z: subject.position.z });
    const { backX, backY, backZ } = aim();
    boom = clearLength(backX, backY, backZ, reach);
    update(subject, { lookX: 0, lookY: 0, zoom: 0 }, 1 / 60);
  }

  return view;
}
