// Wind: columns lift an open wing, rivers of air carry it, and a relay's
// streams stay still until that relay is lit.
import { openTest } from './testPage.mjs';

export async function wind({ openGame, check, expect, metres }) {
  const game = await openGame({ width: 844, height: 390 });
  const page = await openTest(game);

  await check('an updraft lifts the glider, still air does not', async () => {
    const { rise, sink, mode } = await page.evaluate(() => {
      const { session, play } = window.__game, { traveller } = session, column = session.quest.sites.updrafts[0];
      session.begin();
      /** Two real presses of jump from the ground, then hold the wing open. */
      const hop = (x, z) => {
        traveller.placeAt(x, z, 0);
        session.energy.fill();
        play(0.3);
        const from = traveller.position.y;
        play(0.35, { jumpHeld: true }, { jumpPressed: true });
        play(3, { jumpHeld: true }, { jumpPressed: true });
        return traveller.position.y - from;
      };
      const rise = hop(column.x, column.z), { mode } = traveller;
      return { rise, mode, sink: hop(column.x + column.radius * 2.5, column.z) };
    });
    expect(mode === 'glide' && rise > 15, `rose ${metres(rise)}, ${mode}`);
    expect(sink < 8, `still air lifted ${metres(sink)}`);
    return `${metres(rise)} up in 3 s inside, ${metres(sink)} outside`;
  });

  await check('a relay wakes its own updraft', async () => {
    const lifts = await page.evaluate(() => {
      const { session, play } = window.__game, { traveller, quest } = session;
      return quest.sites.updrafts.filter((column) => column.opensWith).map((column) => {
        const lift = () => {
          traveller.placeAt(column.x, column.z, 0);
          session.energy.fill();
          play(0.3);
          const from = traveller.position.y;
          play(0.35, { jumpHeld: true }, { jumpPressed: true });
          play(3, { jumpHeld: true }, { jumpPressed: true });
          return traveller.position.y - from;
        };
        session.begin();
        const before = lift();
        quest.state.relays.add(column.opensWith);
        play(6); // the wind takes a moment to wake
        return { id: column.id, before, after: lift() };
      });
    });
    expect(lifts.length === 3, 'there should be one for each relay');
    for (const { id, before, after } of lifts) expect(before < 8 && after > 15, `${id}: ${metres(before)} before, ${metres(after)} after`);
    return lifts.map(({ id, before, after }) => `${id} ${metres(before)} to ${metres(after)}`).join(', ');
  });

  await check('a current carries a glider faster than still air', async () => {
    const { carried, plain } = await page.evaluate(() => {
      const { session, play } = window.__game, { traveller, quest } = session;
      const glide = (from, to, aside) => {
        const yaw = Math.atan2(-(to.x - from.x), -(to.z - from.z));
        session.begin();
        traveller.placeAt(from.x + Math.cos(yaw) * aside, from.z - Math.sin(yaw) * aside, yaw);
        traveller.position.y = from.y;
        traveller.mode = 'air';
        window.__game.view.camera.yaw = yaw;
        play(0.4);
        play(3, { jumpHeld: true, moveY: 1 }, { jumpPressed: true });
        return Math.hypot(traveller.velocity.x, traveller.velocity.z);
      };
      const { points } = quest.sites.currents[0], middle = Math.floor(points.length * 0.4);
      return { carried: glide(points[middle], points[middle + 1], 0), plain: glide(points[middle], points[middle + 1], 60) };
    });
    expect(carried > plain * 1.4, `${carried.toFixed(1)} m/s against ${plain.toFixed(1)} m/s`);
    return `${carried.toFixed(1)} m/s against ${plain.toFixed(1)} m/s`;
  });

  await check('shards widen the wind bar', async () => {
    const { before, after, found } = await page.evaluate(() => {
      const { session, play, theme } = window.__game, { traveller, quest, energy } = session;
      session.begin();
      play(0.1);
      const before = energy.max;
      for (const shard of quest.sites.shards) {
        traveller.placeAt(shard.x, shard.z, 0);
        traveller.position.y = shard.y - 1;
        play(0.1);
      }
      return { before, after: energy.max, found: quest.state.shards.size === theme.quest.shards.length && quest.state.shards.size };
    });
    expect(found >= 9 && found <= 12 && after === before + found * 10, `${found} shards, ${before} to ${after}`);
    return `${found} shards, ${before} to ${after}`;
  });
  await game.close();
}
