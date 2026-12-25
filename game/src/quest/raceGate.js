// A gate of the Copper run: two posts, a crossbeam with a number board and
// banners that tell its state. Amber is next, dull is later, teal is passed.
import * as THREE from 'three';
import { createMeshBuilder } from '../core/meshBuilder.js';
import { giveAir } from '../sky/atmosphere.js';

const HALF = 7.6, TALL = 9.6, SIGHT = 1100, FLASH = 0.9;
const LOOKS = {
  next: { flag: '#ff8b45', plate: '#ffb14d', ink: '#2a1408' },
  later: { flag: '#8d4a33', plate: '#4a2c22', ink: '#f3d9b8' },
  passed: { flag: '#2f9f96', plate: '#1d6f6a', ink: '#d9fff8' },
};

function frameGeometry() {
  const build = createMeshBuilder(7);
  for (const side of [-1, 1]) {
    build
      .box(1.5, 1.4, 1.5, '#6d655c', { at: [side * HALF, 0.4, 0] })
      .box(0.85, TALL + 7, 0.85, '#7c4a2e', { at: [side * HALF, TALL / 2 - 3.2, 0], foot: '#4c3024' })
      .box(1.1, 0.35, 1.1, '#d98a4c', { at: [side * HALF, 2.4, 0] })
      .box(1.1, 0.35, 1.1, '#d98a4c', { at: [side * HALF, TALL - 1.5, 0] })
      .tube(0, 0.75, 1.5, 4, '#e59a55', { at: [side * HALF, TALL + 1.7, 0] });
  }
  return build
    .box(HALF * 2 + 3.4, 0.7, 0.75, '#7c4a2e', { at: [0, TALL, 0] })
    .box(HALF * 2 + 1.2, 0.28, 0.5, '#d98a4c', { at: [0, TALL - 1, 0] })
    .box(4.6, 4.2, 0.4, '#d98a4c', { at: [0, TALL + 0.7, 0] })
    .build();
}

/** Four swallow-tailed banners hung from the beam, and a pennant off each post. */
function flagGeometry() {
  const points = [];
  const triangle = (...corners) => points.push(...corners.flat());
  for (const side of [-1, 1]) {
    for (const [near, far, drop] of [[HALF - 0.6, HALF - 2.3, 5.4], [HALF - 2.6, HALF - 3.9, 3.2]]) {
      const top = TALL - 1.1, low = top - drop, middle = (near + far) / 2, a = side * near, b = side * far;
      triangle([a, top, 0], [b, top, 0], [a, low, 0.25]);
      triangle([b, top, 0], [b, low, 0.25], [a, low, 0.25]);
      triangle([a, low, 0.25], [side * middle, low, 0.25], [a, low - 1, 0.3]);
      triangle([b, low, 0.25], [side * middle, low, 0.25], [b, low - 1, 0.3]);
    }
    triangle([side * HALF, TALL + 1.4, 0], [side * HALF, TALL - 0.3, 0], [side * (HALF + 4), TALL + 0.5, 0.5]);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(points, 3));
  return geometry;
}

function plateTexture(words, { plate, ink }) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 128;
  const context = canvas.getContext('2d');
  context.fillStyle = plate;
  context.fillRect(0, 0, 128, 128);
  context.fillStyle = context.strokeStyle = ink;
  context.lineWidth = 5;
  context.strokeRect(8, 8, 112, 112);
  context.font = '900 104px system-ui, sans-serif';
  context.textAlign = 'center';
  context.textBaseline = 'middle';
  context.fillText(words, 64, 70);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

let shared = null;
function sharedParts() {
  if (shared) return shared;
  const flat = (options) => new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, ...options });
  shared = {
    frame: frameGeometry(), wood: giveAir(new THREE.MeshLambertMaterial({ vertexColors: true }), { key: 'raceGate' }),
    flags: flagGeometry(), cloth: Object.fromEntries(Object.entries(LOOKS).map(([role, { flag }]) => [role, flat({ color: flag })])),
    plate: new THREE.PlaneGeometry(4, 3.6), arrow: new THREE.ConeGeometry(1.5, 2.6, 4).rotateX(Math.PI),
    veil: new THREE.PlaneGeometry(HALF * 2 - 0.9, TALL - 0.6),
  };
  return shared;
}

export function createRaceGate(number, color) {
  const parts = sharedParts(), root = new THREE.Group();
  const flags = new THREE.Mesh(parts.flags, parts.cloth.later);
  const plates = Object.fromEntries(Object.entries(LOOKS).map(([role, look]) => [role, plateTexture(role === 'passed' ? '\u2713' : String(number), look)]));
  const board = new THREE.Mesh(parts.plate, new THREE.MeshBasicMaterial({ map: plates.later }));
  board.position.set(0, TALL + 0.7, 0.24);
  const veil = new THREE.Mesh(parts.veil, new THREE.MeshBasicMaterial({ color, transparent: true, depthWrite: false, side: THREE.DoubleSide }));
  veil.position.y = TALL / 2;
  const arrow = new THREE.Mesh(parts.arrow, new THREE.MeshBasicMaterial({ color: LOOKS.next.plate }));
  const frame = new THREE.Mesh(parts.frame, parts.wood);
  frame.castShadow = true;
  root.add(frame, flags, board, veil, arrow);
  let role = 'later', flash = 0;

  /** `next` stands out from afar; passing it sends a flash through the frame. */
  function show(wanted, time, dt, distance) {
    if (wanted !== role) {
      if (role === 'next' && wanted === 'passed') flash = 1;
      role = wanted;
      flags.material = parts.cloth[role];
      board.material.map = plates[role];
    }
    flash = Math.max(0, flash - dt / FLASH);
    root.visible = distance < SIGHT || role === 'next';
    arrow.visible = role === 'next';
    arrow.position.y = TALL + 5.6 + Math.sin(time * 4) * 0.5;
    arrow.rotation.y = time * 1.5;
    veil.visible = arrow.visible || flash > 0;
    veil.material.opacity = flash > 0 ? flash * 0.75 : 0.13 + Math.sin(time * 4) * 0.05;
    flags.position.z = Math.sin(time * 2.3 + number) * 0.12;
  }
  return { root, show };
}
