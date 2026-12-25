// Everything solid that is not the ground: landmarks, bridges, trunks, rocks.
// Walkers can be pushed out of a solid sideways or stand on top of it.
import { clamp } from '../core/math.js';

const BUCKET = 32;

export function createSolidObstacles(heightField) {
  const buckets = new Map();
  let visitExtra = null;

  function add(solid) {
    if (solid.shape === 'box') Object.assign(solid, { cos: Math.cos(solid.yaw), sin: Math.sin(solid.yaw) });
    const reach = solid.shape === 'box' ? Math.hypot(solid.halfX, solid.halfZ) : solid.radius;
    for (let iz = Math.floor((solid.z - reach) / BUCKET); iz <= Math.floor((solid.z + reach) / BUCKET); iz++) {
      for (let ix = Math.floor((solid.x - reach) / BUCKET); ix <= Math.floor((solid.x + reach) / BUCKET); ix++) {
        const key = ix * 4096 + iz;
        if (!buckets.has(key)) buckets.set(key, []);
        buckets.get(key).push(solid);
      }
    }
  }

  /** Lets the flora answer for its own trunks: near(x, z, reach, visit). */
  const addSource = (visitSolids) => { visitExtra = visitSolids; };

  function visitNear(x, z, reach, visit) {
    const seen = new Set();
    for (let iz = Math.floor((z - reach) / BUCKET); iz <= Math.floor((z + reach) / BUCKET); iz++) {
      for (let ix = Math.floor((x - reach) / BUCKET); ix <= Math.floor((x + reach) / BUCKET); ix++) {
        for (const solid of buckets.get(ix * 4096 + iz) || []) {
          if (seen.has(solid)) continue;
          seen.add(solid);
          visit(solid);
        }
      }
    }
    visitExtra?.(x, z, reach, visit);
  }

  const localX = (solid, x, z) => (x - solid.x) * solid.cos - (z - solid.z) * solid.sin;
  const localZ = (solid, x, z) => (x - solid.x) * solid.sin + (z - solid.z) * solid.cos;

  function covers(solid, x, z, margin) {
    if (solid.shape !== 'box') return Math.hypot(x - solid.x, z - solid.z) < solid.radius + margin;
    return Math.abs(localX(solid, x, z)) < solid.halfX + margin && Math.abs(localZ(solid, x, z)) < solid.halfZ + margin;
  }

  function topAt(solid, x, z) {
    if (!solid.rise) return solid.top;
    return solid.top + solid.rise * clamp(localZ(solid, x, z), -solid.halfZ, solid.halfZ);
  }

  /** Highest thing under a point that feet at `feet` could rest on. */
  function floorHeight(x, z, feet, stepUp = 0.55) {
    let floor = heightField.groundHeight(x, z);
    visitNear(x, z, 0.1, (solid) => {
      if (!covers(solid, x, z, 0)) return;
      const top = topAt(solid, x, z);
      if (top <= feet + stepUp && top > floor) floor = top;
    });
    return floor;
  }

  /** Lowest underside above a head, or Infinity in the open. */
  function ceilingHeight(x, z, head) {
    let ceiling = Infinity;
    visitNear(x, z, 0.1, (solid) => {
      if (solid.bottom > head - 0.6 && solid.bottom < ceiling && covers(solid, x, z, 0)) ceiling = solid.bottom;
    });
    return ceiling;
  }

  /**
   * Pushes a standing cylinder out of every solid it overlaps.
   * Returns null when nothing touched, else the summed push direction.
   */
  function pushOut(position, radius, height, stepUp = 0.55) {
    let hit = null;
    visitNear(position.x, position.z, radius, (solid) => {
      if (solid.bottom > position.y + height || topAt(solid, position.x, position.z) <= position.y + stepUp) return;
      let px = 0, pz = 0;
      if (solid.shape !== 'box') {
        const dx = position.x - solid.x, dz = position.z - solid.z, distance = Math.hypot(dx, dz) || 1e-4;
        const depth = solid.radius + radius - distance;
        if (depth <= 0) return;
        px = (dx / distance) * depth;
        pz = (dz / distance) * depth;
      } else {
        const lx = localX(solid, position.x, position.z), lz = localZ(solid, position.x, position.z);
        const nx = clamp(lx, -solid.halfX, solid.halfX), nz = clamp(lz, -solid.halfZ, solid.halfZ);
        let ox = lx - nx, oz = lz - nz;
        const gap = Math.hypot(ox, oz);
        if (gap >= radius) return;
        if (gap > 1e-5) {
          ox *= radius / gap - 1;
          oz *= radius / gap - 1;
        } else if (solid.halfX - Math.abs(lx) < solid.halfZ - Math.abs(lz)) {
          ox = Math.sign(lx || 1) * (solid.halfX + radius) - lx;
        } else {
          oz = Math.sign(lz || 1) * (solid.halfZ + radius) - lz;
        }
        px = ox * solid.cos + oz * solid.sin;
        pz = -ox * solid.sin + oz * solid.cos;
      }
      position.x += px;
      position.z += pz;
      hit = hit || { x: 0, z: 0 };
      hit.x += px;
      hit.z += pz;
    });
    if (hit) {
      const length = Math.hypot(hit.x, hit.z) || 1;
      hit.x /= length;
      hit.z /= length;
    }
    return hit;
  }

  /** True when a point is inside the ground or a solid, for the camera. */
  function isInside(x, y, z, margin) {
    if (y < heightField.groundHeight(x, z) + margin) return true;
    let inside = false;
    visitNear(x, z, margin, (solid) => {
      // Slim trunks would make the camera twitch, so it may pass them.
      if (inside || (solid.radius && solid.radius < 0.9)) return;
      if (y > solid.bottom - margin && y < topAt(solid, x, z) + margin && covers(solid, x, z, margin)) inside = true;
    });
    return inside;
  }

  return { add, addSource, floorHeight, ceilingHeight, pushOut, isInside };
}
