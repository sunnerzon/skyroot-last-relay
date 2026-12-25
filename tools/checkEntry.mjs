// Packs the entry the way the grader does, twice, and checks that both come out
// the same and hold exactly the pictures last taken from this very game.
//   node tools/checkEntry.mjs
import { spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { MOST_BYTES, SHOT_SIZE, hashGame, hashOf, listedShots, recordPath, root, sizeOf, unmet } from './shotRecord.mjs';

const shots = listedShots(), troubles = [];

function pack() {
  const output = mkdtempSync(join(tmpdir(), 'skyroot-entry-'));
  try {
    const { status, stderr } = spawnSync(process.execPath, ['main.ts'], { cwd: root, encoding: 'utf8', env: { ...process.env, MAKEFUN_OUTPUT_DIR: output } });
    if (status !== 0) troubles.push(`main.ts ended with ${status}: ${stderr.trim()}`);
    const dossier = join(output, 'dossier.json'), folder = join(output, 'screenshots');
    const pictures = existsSync(folder) ? readdirSync(folder).sort().map((name) => ({ name, content: readFileSync(join(folder, name)) })) : [];
    return { dossier: existsSync(dossier) ? readFileSync(dossier) : null, pictures };
  } finally {
    rmSync(output, { recursive: true });
  }
}

const first = pack(), second = pack();
if (!first.dossier) troubles.push('main.ts wrote no dossier.json');
else if (!second.dossier?.equals(first.dossier)) troubles.push('two runs wrote different dossiers');

const lineUp = (list) => list.map(({ name, sha256 }) => `${name} ${sha256}`).join('\n');
if (!existsSync(recordPath)) troubles.push('shots-record.json is missing: run tools/captureShots.mjs');
else {
  const { game, pictures } = JSON.parse(readFileSync(recordPath, 'utf8')), taken = lineUp(pictures);
  if (game !== hashGame()) troubles.push('the pictures were taken from another state of game/');
  if (String(pictures.map(({ name }) => name)) !== String(shots.map(({ name }) => name))) troubles.push('the pictures taken are not those of shots.json, in its order');
  if (shots.length < 3 || shots.length > 4) troubles.push(`${shots.length} pictures, the contest wants 3 or 4`);
  shots.forEach(({ name, expect }, i) => troubles.push(...unmet({ settled: true, ...expect }, pictures[i]?.report ?? {}).map((line) => `${name}: ${line}`)));
  if (lineUp(first.pictures.map(({ name, content }) => ({ name, sha256: hashOf(content) }))) !== taken) troubles.push('the packed pictures are not the ones taken');
  if (first.dossier && lineUp(JSON.parse(first.dossier).images) !== taken) troubles.push('the dossier holds other pictures than the ones taken');
}
for (const { name, content } of first.pictures) {
  if (content.length > MOST_BYTES) troubles.push(`${name} is ${content.length} bytes`);
  if (sizeOf(content) !== SHOT_SIZE) troubles.push(`${name} is ${sizeOf(content)}, not ${SHOT_SIZE}`);
}

console.log(troubles.length ? troubles.join('\n') : `The entry packs the same twice with the ${shots.length} pictures taken from it, dossier ${(first.dossier.length / 1024).toFixed(0)} KiB`);
process.exitCode = troubles.length ? 1 : 0;
