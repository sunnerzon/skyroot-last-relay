// Things to collect and steer by: cores, shards, gates and the glow around them.
import * as THREE from 'three';

let haloTexture = null;
/** A soft round glow, drawn once. */
function softGlow() {
  if (haloTexture) return haloTexture;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 64;
  const context = canvas.getContext('2d'), fade = context.createRadialGradient(32, 32, 2, 32, 32, 32);
  fade.addColorStop(0, 'rgba(255,255,255,0.95)');
  fade.addColorStop(0.3, 'rgba(255,255,255,0.4)');
  fade.addColorStop(1, 'rgba(255,255,255,0)');
  context.fillStyle = fade;
  context.fillRect(0, 0, 64, 64);
  haloTexture = new THREE.CanvasTexture(canvas);
  return haloTexture;
}

function createHalo(color, size) {
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: softGlow(), color, transparent: true, depthWrite: false, opacity: 0.8 }));
  halo.scale.setScalar(size);
  halo.renderOrder = 6;
  return halo;
}

/** An Amber Sun Core: a faceted ember inside two slow brass hoops. */
export function createCoreModel(color) {
  const root = new THREE.Group();
  const ember = new THREE.Mesh(new THREE.IcosahedronGeometry(0.62, 0), new THREE.MeshBasicMaterial({ color }));
  const heart = new THREE.Mesh(new THREE.IcosahedronGeometry(0.4, 1), new THREE.MeshBasicMaterial({ color: '#fff6dc' }));
  const facets = new THREE.LineSegments(new THREE.EdgesGeometry(ember.geometry), new THREE.LineBasicMaterial({ color: '#fff2cd' }));
  ember.material.transparent = true;
  ember.material.opacity = 0.72;
  const brass = new THREE.MeshBasicMaterial({ color: '#a8672a' });
  const hoops = [0, 1].map((i) => {
    const hoop = new THREE.Mesh(new THREE.TorusGeometry(0.92 + i * 0.16, 0.045, 6, 36), brass);
    hoop.rotation.set(i * 1.2, i * 0.7, 0);
    return hoop;
  });
  const halo = createHalo(color, 5);
  root.add(halo, heart, ember, facets, ...hoops);
  function spin(time) {
    ember.rotation.set(time * 0.4, time * 0.7, 0);
    facets.rotation.copy(ember.rotation);
    hoops[0].rotation.y = time * 1.1;
    hoops[1].rotation.x = 1.2 + time * 0.8;
    halo.material.opacity = 0.7 + Math.sin(time * 2.4) * 0.12;
  }
  return { root, spin };
}

/** A Wind Shard: a sliver of pale crystal. */
export function createShardModel(color) {
  const root = new THREE.Group();
  const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.42, 0), new THREE.MeshBasicMaterial({ color }));
  crystal.scale.set(0.7, 1.7, 0.7);
  const edges = new THREE.LineSegments(new THREE.EdgesGeometry(crystal.geometry), new THREE.LineBasicMaterial({ color: '#ffffff' }));
  edges.scale.copy(crystal.scale);
  root.add(createHalo(color, 3), crystal, edges);
  return { root, spin: (time) => { root.rotation.y = time * 1.6; } };
}

/** One hoop of the gate run. `show` takes 'next', 'later' or null. */
export function createGateModel(color, radius) {
  const material = new THREE.MeshBasicMaterial({ color, transparent: true });
  const root = new THREE.Mesh(new THREE.TorusGeometry(radius, 0.26, 8, 48), material);
  const veil = new THREE.Mesh(new THREE.CircleGeometry(radius, 40), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.16, depthWrite: false, side: THREE.DoubleSide }));
  root.add(veil);
  function show(role) {
    root.visible = Boolean(role);
    veil.visible = role === 'next';
    material.opacity = role === 'next' ? 1 : 0.4;
  }
  return { root, show };
}
