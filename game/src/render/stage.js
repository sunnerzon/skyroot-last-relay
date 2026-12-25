// The renderer, scene and camera, plus the resolution scaler that keeps the
// frame rate up on slower machines.
import * as THREE from 'three';
import { clamp } from '../core/math.js';

const SLOW_FRAME = 1 / 42, FAST_FRAME = 1 / 57;

export function createStage(canvas, { fixedRatio, shadows = true } = {}) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance', preserveDrawingBuffer: Boolean(fixedRatio) });
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.shadowMap.enabled = shadows;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(62, 1, 0.45, 9000);

  const sharpest = fixedRatio || Math.min(devicePixelRatio || 1, 2);
  let ratio = fixedRatio || Math.min(sharpest, 1.5), average = 1 / 60, sinceChange = 0;

  function resize() {
    const width = canvas.clientWidth || innerWidth, height = canvas.clientHeight || innerHeight;
    renderer.setPixelRatio(ratio);
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
  }
  addEventListener('resize', resize);
  resize();

  /** Feed with real frame times; trades sharpness for smoothness when needed. */
  function adaptResolution(frameTime) {
    if (fixedRatio || frameTime > 0.25) return;
    average += (frameTime - average) * 0.05;
    sinceChange += frameTime;
    if (sinceChange < 2) return;
    const wanted = average > SLOW_FRAME ? ratio * 0.86 : average < FAST_FRAME ? ratio * 1.08 : ratio;
    const next = clamp(wanted, 0.6, sharpest);
    sinceChange = 0;
    if (Math.abs(next - ratio) < 0.03) return;
    ratio = next;
    resize();
  }

  const render = () => renderer.render(scene, camera);
  const viewHeight = () => renderer.domElement.height;
  return { renderer, scene, camera, render, adaptResolution, viewHeight };
}
