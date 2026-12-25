// A pillar of light in the world where the player put a marker on the map.
import * as THREE from 'three';

export function createWaypointLight(heightField, color) {
  const geometry = new THREE.CylinderGeometry(1, 1, 1, 16, 1, true);
  geometry.translate(0, 0.5, 0);
  const material = new THREE.ShaderMaterial({
    uniforms: { uColor: { value: new THREE.Color(color) } },
    vertexShader: /* glsl */ `
      varying float vUp;
      varying float vFace;
      void main() {
        vUp = position.y;
        vec4 view = modelViewMatrix * vec4(position, 1.0);
        vFace = abs(normalize(normalMatrix * normal).z);
        gl_Position = projectionMatrix * view;
      }`,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor;
      varying float vUp;
      varying float vFace;
      void main() {
        gl_FragColor = vec4(uColor, pow(1.0 - vUp, 2.2) * 0.55 * vFace);
        #include <colorspace_fragment>
      }`,
    transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.NormalBlending,
  });
  const mesh = new THREE.Mesh(geometry, material);
  mesh.frustumCulled = false;
  mesh.renderOrder = 8;

  function update(waypoint, eye) {
    mesh.visible = Boolean(waypoint);
    if (!waypoint) return;
    const ground = Math.max(heightField.groundHeight(waypoint.x, waypoint.z), heightField.waterLevel(waypoint.x, waypoint.z));
    const distance = Math.hypot(waypoint.x - eye.x, waypoint.z - eye.z);
    // Wider when far away, so it stays visible across the world.
    const radius = 1.1 + distance * 0.0045;
    mesh.position.set(waypoint.x, ground - 4, waypoint.z);
    mesh.scale.set(radius, 170 + distance * 0.12, radius);
  }

  return { mesh, update };
}
