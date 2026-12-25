// The Tide Core's flight, drawn as a way to fly: a soft pillar of rising air
// at the shore, arrows leaning out along the glide, and a light under the Core.
import * as THREE from 'three';
import { smoothstep } from '../core/math.js';
import { createFlowStrands } from '../effects/flowStrands.js';

const ARROWS = 11, LANES = 5, SIGHT = 900;

/** Bright at the foot, gone at the top. */
function risingFade() {
  const canvas = document.createElement('canvas');
  canvas.width = 4;
  canvas.height = 64;
  const context = canvas.getContext('2d'), fade = context.createLinearGradient(0, 64, 0, 0);
  fade.addColorStop(0, 'rgba(255,255,255,0.9)');
  fade.addColorStop(0.6, 'rgba(255,255,255,0.45)');
  fade.addColorStop(1, 'rgba(255,255,255,0)');
  context.fillStyle = fade;
  context.fillRect(0, 0, 4, 64);
  return new THREE.CanvasTexture(canvas);
}

/** A flat chevron lying in the air, its point towards +z. */
function chevron() {
  const shape = new THREE.Shape([[0, 1.5], [1.9, -0.6], [1.9, -1.6], [0, 0.3], [-1.9, -1.6], [-1.9, -0.6]].map(([x, y]) => new THREE.Vector2(x, y)));
  return new THREE.ShapeGeometry(shape).rotateX(Math.PI / 2);
}

export function createTideMarks({ core }, color) {
  const group = new THREE.Group(), { ledge, home, rise, reach } = core;
  const air = (options) => new THREE.MeshBasicMaterial({ color, transparent: true, depthWrite: false, side: THREE.DoubleSide, ...options });
  const fade = risingFade();
  const pillar = new THREE.Mesh(new THREE.CylinderGeometry(9, 7, rise, 28, 1, true), air({ map: fade, opacity: 0.4 }));
  pillar.position.set(ledge.x, ledge.y + rise / 2, ledge.z);
  const deep = home.y - 1;
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 1.6, 26, 12, 1, true), air({ map: fade, opacity: 0.6 }));
  beam.position.set(home.x, deep - 1, home.z);

  // The glide sinks evenly from the top of the pillar to the Core.
  const top = new THREE.Vector3(ledge.x, ledge.y + rise * 0.94, ledge.z), way = new THREE.Vector3().subVectors(home, top);
  const aside = new THREE.Vector3(-way.z, 0, way.x).normalize();
  const lane = (share, off, lift) => top.clone().addScaledVector(way, share).addScaledVector(aside, off * (1 - share * 0.75)).setY(top.y + way.y * share + lift);
  const strands = createFlowStrands(Array.from({ length: LANES }, (_, i) => {
    const off = (i / (LANES - 1) - 0.5) * 13;
    return Array.from({ length: 20 }, (_, step) => lane(0.04 + (step / 19) * 0.92, off, -2 - Math.abs(off) * 0.25));
  }), { color, width: 0.22, farWidth: 0.0012, dash: 36, speed: 26, steady: 0.35, alpha: 0.75, softEnds: true });

  const arrows = new THREE.InstancedMesh(chevron(), air({ opacity: 0.9 }), ARROWS);
  arrows.frustumCulled = false;
  const pose = new THREE.Object3D();
  pose.rotation.order = 'YXZ';
  pose.rotation.set(Math.atan2(-way.y, Math.hypot(way.x, way.z)), Math.atan2(way.x, way.z), 0);
  group.add(pillar, beam, strands.mesh, arrows);

  function update(time, won, eye) {
    group.visible = !won && eye.distanceTo(home) < SIGHT;
    if (!group.visible) return;
    strands.show(1);
    pillar.material.opacity = 0.34 + Math.sin(time * 1.6) * 0.07;
    for (let i = 0; i < ARROWS; i++) {
      const share = ((i + time * 0.35) % ARROWS) / ARROWS, along = 0.05 + share * (0.92 - reach / way.length());
      pose.position.copy(lane(along, 0, -3.4));
      pose.scale.setScalar(Math.max(0.001, smoothstep(0, 0.12, share) * smoothstep(1, 0.9, share) * 1.25));
      pose.updateMatrix();
      arrows.setMatrixAt(i, pose.matrix);
    }
    arrows.instanceMatrix.needsUpdate = true;
  }
  return { group, update };
}
