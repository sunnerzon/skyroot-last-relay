// Tide Core: it hangs above open water, too high for the skiff and too far to
// jump. The shore updraft and a steady glide are the way.
export function createGlideCatch(core) {
  const span = Math.hypot(core.home.x - core.ledge.x, core.home.z - core.ledge.z);
  const glide = {
    core, stage: 'ready', progress: 0, distance: span, span,
    position: core.home,
    reset() { Object.assign(glide, { stage: 'ready', distance: span }); },
    target: ({ mode }) => (mode === 'glide' ? core.home : core.ledge),
    update,
  };

  /** True on the step the core is caught. Under way from take-off by the shore until the next landing. */
  function update(dt, { position, mode }) {
    glide.distance = position.distanceTo(core.home);
    if (mode !== 'glide') {
      if (mode !== 'air') glide.stage = 'ready';
    } else if (glide.distance < span * 1.3) glide.stage = 'running';
    return glide.distance < core.reach;
  }
  return glide;
}
