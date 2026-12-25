// Packs the entry: copies the playable game and its screenshots to the output
// folder, then writes the dossier.json the unchanged kit helper makes of them.
import { cpSync, mkdirSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const MIB = 1024 * 1024;
const entryDirectory = fileURLToPath(new URL('.', import.meta.url));
const outputDirectory = resolve(process.env.MAKEFUN_OUTPUT_DIR ?? '/output');

// The limits published for this contest.
const limits: DossierCaps = {
  text_max_bytes: 160 * 1024,
  screenshots: { max: 4, max_bytes: 256 * 1024 },
  game_max_files: 993,
  game_max_bytes: 48 * MIB,
  game_path_max_bytes: 1000,
};

function packEntry(): void {
  mkdirSync(outputDirectory, { recursive: true });
  for (const part of ['game', 'screenshots']) {
    cpSync(join(entryDirectory, part), join(outputDirectory, part), { recursive: true });
  }
  writeFileSync(join(outputDirectory, 'dossier.json'), buildDossier(outputDirectory, limits));
  console.log(`Packed the game into ${outputDirectory}`);
}

try {
  packEntry();
} catch (error) {
  if (!(error instanceof DossierError)) throw error;
  console.error(`The entry breaks a contest limit: ${error.message}`);
  process.exitCode = 1;
}
