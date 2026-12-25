// The light the player brings back: a beam from each woken relay to the Seed,
// the Seed's own pillar, and in the finale a wave that links every landmark.
import * as THREE from 'three';
import { createFlowStrands } from '../effects/flowStrands.js';

const STEPS = 48, PILLAR = 620;
const WAVE = { reach: 1900, height: 46 };

/** A shallow arc between two high points. */
function arc(from, to, lift) {
  return Array.from({ length: STEPS + 1 }, (_, i) => {
    const share = i / STEPS, point = new THREE.Vector3().lerpVectors(from, to, share);
    point.y += Math.sin(share * Math.PI) * lift;
    return point;
  });
}

function createWave(color, centre) {
  const geometry = new THREE.CylinderGeometry(1, 1, 1, 96, 1, true).translate(0, 0.5, 0);
  const material = new THREE.ShaderMaterial({
    uniforms: { uColor: { value: new THREE.Color(color) }, uAlpha: { value: 0 } },
    vertexShader: /* glsl */ `
      varying float vUp;
      void main() {
        vUp = position.y;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor;
      uniform float uAlpha;
      varying float vUp;
      void main() {
        gl_FragColor = vec4(uColor, uAlpha * pow(1.0 - vUp, 1.6));
        #include <colorspace_fragment>
      }`,
    transparent: true, depthWrite: false, side: THREE.DoubleSide,
  });
  const mesh = new THREE.Mesh(geometry, material);
  mesh.frustumCulled = false;
  mesh.renderOrder = 6;
  function show(share) {
    mesh.visible = share > 0 && share < 1;
    mesh.position.set(centre.x, -6, centre.z);
    mesh.scale.set(share * WAVE.reach, WAVE.height + 120, share * WAVE.reach);
    material.uniforms.uAlpha.value = 0.7 * (1 - share);
  }
  return { mesh, show };
}

export function createLightPaths({ quest, sites, landmarks, heightField, colors }) {
  const group = new THREE.Group(), { seed, lamps } = sites;
  const beams = quest.relays.map((id) => {
    const line = [arc(lamps.get(id), seed, 34)];
    return {
      id,
      core: createFlowStrands(line, { color: colors.light, width: 0.75, farWidth: 0.0016, dash: 90, speed: 85, steady: 0.6 }),
      halo: createFlowStrands(line, { color: colors.light, width: 3.4, farWidth: 0.004, dash: 90, speed: 85, steady: 0.7, alpha: 0.28 }),
    };
  });
  const others = landmarks.filter(({ id }) => id !== quest.seed && !quest.relays.includes(id))
    .map(({ x, z }) => arc(seed, new THREE.Vector3(x, heightField.groundHeight(x, z) + 26, z), 60));
  const rim = quest.relays.map((id, i) => arc(lamps.get(id), lamps.get(quest.relays[(i + 1) % quest.relays.length]), 70));
  const links = createFlowStrands([...others, ...rim], { color: colors.amber, width: 0.7, farWidth: 0.0013, dash: 120, speed: 70, steady: 0.45, alpha: 0.85 });
  const pillar = createFlowStrands([[seed, seed.clone().setY(seed.y + PILLAR * 0.5), seed.clone().setY(seed.y + PILLAR)]], { color: colors.amber, width: 3.2, farWidth: 0.002, dash: 160, speed: 120, steady: 0.7, alpha: 0.6, softEnds: true });
  const wave = createWave(colors.amber, seed);
  group.add(...beams.flatMap(({ core, halo }) => [core.mesh, halo.mesh]), links.mesh, pillar.mesh, wave.mesh);

  /** `glow` per relay, `seedPower` 0..1, `spread` 0..1 for the finale's wave. */
  function update({ glow, seedPower, surge, spread }) {
    for (const { id, core, halo } of beams) {
      core.show(1, glow[id]);
      halo.show(1 + surge * 1.6, glow[id]);
    }
    pillar.show(seedPower);
    links.show(1, spread);
    wave.show(spread);
  }
  return { group, update };
}
