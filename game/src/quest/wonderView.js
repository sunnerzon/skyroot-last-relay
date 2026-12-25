// A faint light over every sleeping wonder; it opens into a tall beam on waking.
import * as THREE from 'three';
import { approach } from '../core/math.js';
import { giveAir } from '../sky/atmosphere.js';
import { createHalo } from './questProps.js';

const FAR = 420, BEAM = 26;

export function createWonderView({ waysides, colors, rise }) {
  const group = new THREE.Group(), shape = new THREE.CylinderGeometry(0.5, 1.1, BEAM, 8, 1, true).translate(0, BEAM / 2, 0);
  const marks = waysides.sites.map((site) => {
    const root = new THREE.Group(), halo = createHalo(colors.amber, 2);
    const beam = new THREE.Mesh(shape, giveAir(new THREE.MeshBasicMaterial({ color: colors.light, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide })));
    root.position.set(site.x, site.y, site.z);
    root.add(halo, beam);
    group.add(root);
    return { site, root, halo, beam, power: waysides.found.has(site.id) ? 1 : 0 };
  });
  const asleep = new THREE.Color(colors.amber), awake = new THREE.Color(colors.light);

  function update(time, dt, eye, setPower) {
    for (const mark of marks) {
      const { site, root, halo, beam } = mark;
      mark.power = approach(mark.power, waysides.found.has(site.id) ? 1 : 0, dt / rise);
      setPower(site.id, mark.power);
      root.visible = eye.distanceTo(root.position) < FAR;
      if (!root.visible) continue;
      halo.position.y = 3 + mark.power * 2 + Math.sin(time * 1.6 + site.x) * 0.3;
      halo.scale.setScalar(2.2 + Math.sin(time * 3 + site.z) * 0.4 + mark.power * 1.6);
      halo.material.color.lerpColors(asleep, awake, mark.power);
      beam.visible = mark.power > 0;
      beam.material.opacity = 0.22 * mark.power + 0.5 * Math.sin(Math.PI * mark.power);
      beam.scale.y = Math.max(0.01, mark.power);
    }
  }
  return { group, update };
}
