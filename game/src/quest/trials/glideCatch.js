// Tide Core: it hangs above open water, too high for the skiff and too far to
// jump. The shore updraft and a steady glide are the way.
export function createGlideCatch(core) {
  return {
    core, stage: 'ready', progress: 0,
    position: core.home,
    reset() {},
    target: ({ mode }) => (mode === 'glide' ? core.home : core.ledge),
    /** True on the step the core is caught. */
    update(dt, { position }) {
      return position.distanceTo(core.home) < core.reach;
    },
  };
}
