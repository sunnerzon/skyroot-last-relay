// Second chances. Notices deep water, a hard fall or the edge of the map and
// carries the traveller back to the last camp behind a short veil.
export function createRecovery({ rules, size, onReturn }) {
  const recovery = { reason: null, veil: 0, update, clear, isBusy: () => recovery.reason !== null };
  let swimming = 0, falling = 0, clock = 0, moved = false;

  function clear() {
    Object.assign(recovery, { reason: null, veil: 0 });
    swimming = falling = clock = 0;
    moved = false;
  }

  function trouble({ position, velocity, mode }, dt) {
    swimming = mode === 'swim' ? swimming + dt : 0;
    if (swimming > rules.swim) return 'water';
    const hitHard = mode === 'ground' && falling > rules.fallSpeed;
    falling = mode === 'air' ? -velocity.y : 0;
    if (hitHard) return 'fall';
    const limit = size / 2 - rules.border;
    return Math.max(Math.abs(position.x), Math.abs(position.z)) > limit ? 'border' : null;
  }

  function update(dt, traveller) {
    if (!recovery.reason) {
      recovery.reason = trouble(traveller, dt);
      clock = 0;
      moved = false;
      return;
    }
    clock += dt;
    if (!moved && clock >= rules.fadeOut) {
      moved = true;
      onReturn(recovery.reason);
    }
    const since = clock - rules.fadeOut;
    recovery.veil = moved ? Math.max(0, 1 - since / rules.fadeIn) : clock / rules.fadeOut;
    if (moved && since >= rules.fadeIn) clear();
  }

  return recovery;
}
