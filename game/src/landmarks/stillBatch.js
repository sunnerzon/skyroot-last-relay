// Joins the still parts of many small builds into one mesh per material, so a
// whole chain of pylons costs two draw calls instead of two for every pylon.
import * as THREE from 'three';

function join(geometries) {
  const joined = new THREE.BufferGeometry();
  for (const [name, { itemSize }] of Object.entries(geometries[0].attributes)) {
    const arrays = geometries.map((geometry) => geometry.attributes[name].array);
    const all = new Float32Array(arrays.reduce((sum, array) => sum + array.length, 0));
    let start = 0;
    for (const array of arrays) { all.set(array, start); start += array.length; }
    joined.setAttribute(name, new THREE.BufferAttribute(all, itemSize));
  }
  joined.computeBoundingSphere();
  return joined;
}

export function createStillBatch() {
  const byMaterial = new Map();
  return {
    /** Takes the meshes directly under `place` out of it and keeps them for `finish`. */
    take(place) {
      place.updateMatrixWorld(true);
      for (const mesh of place.children.filter((child) => child.isMesh)) {
        if (!byMaterial.has(mesh.material)) byMaterial.set(mesh.material, { shadows: mesh.castShadow, geometries: [] });
        byMaterial.get(mesh.material).geometries.push(mesh.geometry.applyMatrix4(mesh.matrixWorld));
        place.remove(mesh);
      }
    },
    finish(group) {
      for (const [material, { shadows, geometries }] of byMaterial) {
        const mesh = new THREE.Mesh(join(geometries), material);
        mesh.castShadow = mesh.receiveShadow = shadows;
        group.add(mesh);
      }
    },
  };
}
