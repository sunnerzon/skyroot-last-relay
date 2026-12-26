// Movement: walking, jumping, gliding and riding obey the ground, the walls
// and the camera.
import { openTest } from './testPage.mjs';

export async function movement({ openGame, check, expect, metres }) {
  const game = await openGame({ width: 960, height: 540 });
  let page;
  await check('loads with no error', async () => {
    page = await openTest(game);
    const cost = await page.evaluate(() => window.__game.draw());
    expect(cost.triangles > 10_000, 'almost nothing was drawn');
    return `${cost.triangles} triangles, ${cost.calls} draw calls at the start`;
  });

  await check('walking, running and stopping', async () => {
    const run = await page.evaluate(() => {
      const { session, play } = window.__game, { traveller } = session, spot = () => traveller.position.clone();
      const pace = () => Math.hypot(traveller.velocity.x, traveller.velocity.z);
      session.begin();
      play(0.1, { moveY: 1 });
      const first = pace(), from = spot();
      play(3, { moveY: 1 });
      const walked = spot().distanceTo(from), walk = pace();
      play(3, { moveY: 1, run: true });
      const sprint = pace();
      play(1.5);
      return { first, walked, walk, sprint, rest: pace(), mode: traveller.mode };
    });
    expect(run.first < run.walk * 0.8, 'walking starts at full speed');
    expect(run.walked > 5 && run.sprint > run.walk * 1.4 && run.rest < 0.05, JSON.stringify(run));
    return `walk ${run.walk.toFixed(1)} m/s, run ${run.sprint.toFixed(1)} m/s`;
  });

  await check('jumping, gliding and landing', async () => {
    const flight = await page.evaluate(() => {
      const { session, play, world } = window.__game, { traveller } = session;
      session.begin();
      const ground = traveller.position.y;
      let top = 0;
      play(1 / 60, { jumpHeld: true }, { jumpPressed: true });
      for (let i = 0; i < 40; i++) { play(1 / 60); top = Math.max(top, traveller.position.y - ground); }
      play(1.5);
      const landed = traveller.mode;
      traveller.position.y += 60;
      traveller.mode = 'air';
      const from = traveller.position.clone();
      play(0.3, { moveY: 1 });
      play(3, { moveY: 1, jumpHeld: true }, { jumpPressed: true });
      const gliding = traveller.mode, along = Math.hypot(traveller.position.x - from.x, traveller.position.z - from.z), sunk = from.y - traveller.position.y;
      for (let i = 0; i < 200 && traveller.mode !== 'ground'; i++) play(0.5, { moveX: 1 }); // sideways, off the line to the ring's updraft
      const { x, y, z } = traveller.position;
      return { top, landed, gliding, along, sunk, after: traveller.mode, gap: y - world.solids.floorHeight(x, z, y, 0.5) };
    });
    expect(flight.top > 0.8 && flight.landed === 'ground', JSON.stringify(flight));
    expect(flight.gliding === 'glide' && flight.along > flight.sunk * 1.5, JSON.stringify(flight));
    expect(flight.after === 'ground' && Math.abs(flight.gap) < 0.05, JSON.stringify(flight));
    return `jump ${metres(flight.top)}, glide ${metres(flight.along)} along for ${metres(flight.sunk)} down`;
  });

  await check('feet stay on the ground across the world', async () => {
    const walk = await page.evaluate(() => {
      const { theme, session, play, world, view } = window.__game, { traveller } = session;
      let worst = 0, steps = 0, below = Infinity;
      for (const region of theme.regions) {
        traveller.placeAt(...region.centre, 0);
        for (let i = 0; i < 240; i++) {
          view.camera.yaw = i / 40;
          play(1 / 60, { moveY: 1, run: true });
          const { x, y, z } = traveller.position, ground = world.heightField.groundHeight(x, z);
          if (traveller.mode !== 'swim') below = Math.min(below, y - ground);
          if (traveller.mode !== 'ground') continue;
          steps += 1;
          worst = Math.max(worst, Math.abs(y - world.solids.floorHeight(x, z, y, 0.5)));
        }
      }
      return { worst, steps, below };
    });
    expect(walk.steps > 600 && walk.worst < 0.06 && walk.below > -0.06, JSON.stringify(walk));
    return `${walk.steps} steps, worst gap ${(walk.worst * 100).toFixed(1)} cm`;
  });

  await check('solid landmarks stop the traveller', async () => {
    const wall = await page.evaluate(() => {
      const { theme, session, play, world, view } = window.__game, { traveller } = session;
      const tower = theme.landmarks[0];
      let inside = 0;
      for (let i = 0; i < 8; i++) {
        const yaw = (i / 8) * Math.PI * 2, reach = 45;
        traveller.placeAt(tower.x + Math.sin(yaw) * reach, tower.z + Math.cos(yaw) * reach, yaw);
        view.camera.yaw = yaw;
        for (let step = 0; step < 480; step++) {
          play(1 / 60, { moveY: 1, run: true });
          const { x, y, z } = traveller.position;
          if (world.solids.isInside(x, y + 1, z, -0.05)) inside += 1;
        }
      }
      return { inside };
    });
    expect(wall.inside === 0, `${wall.inside} steps inside a wall`);
  });

  await check('the skiff can be ridden and left', async () => {
    const ride = await page.evaluate(() => {
      const { session, play, view } = window.__game, { traveller, skiff } = session;
      session.begin();
      traveller.placeAt(skiff.position.x + 2, skiff.position.z, 0);
      play(1 / 60, {}, { ridePressed: true });
      const mounted = session.riding, from = skiff.position.clone();
      view.camera.yaw = skiff.yaw;
      play(5, { moveY: 1 });
      const far = skiff.position.distanceTo(from), pace = skiff.velocity.length();
      play(1 / 60, {}, { ridePressed: true });
      play(1);
      return { mounted, far, pace, left: !session.riding, mode: traveller.mode };
    });
    expect(ride.mounted && ride.far > 25 && ride.left && ride.mode === 'ground', JSON.stringify(ride));
    return `${metres(ride.far)} in 5 s, ${ride.pace.toFixed(1)} m/s`;
  });

  await check('a called skiff always stops where it can be boarded', async () => {
    const calls = await page.evaluate(() => {
      const { theme, session, play, world } = window.__game, { traveller, skiff } = session, missed = [];
      let count = 0, farthest = 0;
      for (const { id, x, z } of [...theme.wonders, ...theme.landmarks]) {
        for (let turn = 0.4; turn < 6.2; turn += 1.6) {
          const at = { x: x + Math.cos(turn) * 9, z: z + Math.sin(turn) * 9 };
          if (world.heightField.waterLevel(at.x, at.z) > world.heightField.groundHeight(at.x, at.z)) continue;
          session.begin();
          traveller.placeAt(at.x, at.z, 0);
          skiff.placeAt(at.x + Math.sin(turn) * 34, at.z + Math.cos(turn) * 34, turn);
          play(1 / 60, {}, { callPressed: true });
          let used = 0;
          while (used < 15 && (used < 1 || skiff.coming || skiff.velocity.length() > 0.2)) { play(0.25); used += 0.25; }
          const away = traveller.position.distanceTo(skiff.position);
          count += 1;
          farthest = Math.max(farthest, away);
          for (let i = 0; i < 2 && !session.riding; i++) play(1 / 60, {}, { ridePressed: true }); // the first may wake a wonder
          if (!session.riding) missed.push(`${id} ${turn.toFixed(1)}: ${away.toFixed(1)} m`);
        }
      }
      return { count, farthest, missed };
    });
    expect(calls.count > 40 && !calls.missed.length, `${calls.missed.length} of ${calls.count} out of reach: ${calls.missed.slice(0, 5).join('; ')}`);
    return `${calls.count} calls, never farther than ${metres(calls.farthest)}`;
  });

  await check('camera never sinks into the ground', async () => {
    const lowest = await page.evaluate(() => {
      const { theme, session, play, world, view, stage } = window.__game, { traveller } = session;
      let least = Infinity;
      for (const mark of theme.landmarks) {
        traveller.placeAt(mark.x + 40, mark.z - 30, 0);
        view.settle();
        for (let i = 0; i < 90; i++) {
          view.camera.yaw = i / 14;
          view.camera.pitch = 0.4 * Math.sin(i / 9);
          play(1 / 60, { moveY: 1, run: true });
          view.update({ lookX: 0, lookY: 0, zoom: 0 }, 1 / 60);
          const { x, y, z } = stage.camera.position;
          least = Math.min(least, y - world.heightField.groundHeight(x, z));
        }
      }
      return least;
    });
    expect(lowest > 0.1, `camera came to ${metres(lowest)}`);
    return `closest ${metres(lowest)}`;
  });

  await game.close();
}
