// Packs the entry the way the grader does, twice, and checks what comes out.
//   node tools/checkEntry.mjs
import { spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

const root = resolve(import.meta.dirname, '..');
const wantedShots = JSON.parse(readFileSync(join(root, 'shots.json'), 'utf8')).map(({ name }) => name).sort();
const troubles = [];

function pack() {
  const output = mkdtempSync(join(tmpdir(), 'skyroot-entry-'));
  try {
    const { status, stderr } = spawnSync(process.execPath, ['main.ts'], { cwd: root, encoding: 'utf8', env: { ...process.env, MAKEFUN_OUTPUT_DIR: output } });
    if (status !== 0) troubles.push(`main.ts ended with ${status}: ${stderr.trim()}`);
    const dossier = join(output, 'dossier.json'), shots = join(output, 'screenshots');
    return { dossier: existsSync(dossier) ? readFileSync(dossier) : null, shots: existsSync(shots) ? readdirSync(shots).sort() : [] };
  } finally {
    rmSync(output, { recursive: true });
  }
}

const first = pack(), second = pack();
if (!first.dossier) troubles.push('main.ts wrote no dossier.json');
else if (!second.dossier?.equals(first.dossier)) troubles.push('two runs wrote different dossiers');
if (String(first.shots) !== String(wantedShots)) troubles.push(`screenshots are ${first.shots}, shots.json asks for ${wantedShots}`);

console.log(troubles.length ? troubles.join('\n') : `The entry packs the same twice, dossier ${(first.dossier.length / 1024).toFixed(0)} KiB`);
process.exitCode = troubles.length ? 1 : 0;
