// Emberfall Duel entrypoint (Node 22, standard library only).
// The game itself is the static game/ folder beside this file: index.html
// plus plain ES modules, no library, no network request, playable offline.
// This program hands the entry in: it copies game/ and screenshots/ into
// the output directory and writes dossier.json there with the vendored
// make.fun dossier builder, under this competition's caps.
// Local run: mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const repoRoot = dirname(fileURLToPath(import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// Caps from this competition's gate: at most 4 screenshots of 256 KiB,
// a small static game tree, and a bounded dossier text size.
const emberfallCaps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function copyTree(name: string): void {
  const from = join(repoRoot, name);
  const to = join(outputDir, name);
  mkdirSync(to, { recursive: true });
  if (existsSync(from)) cpSync(from, to, { recursive: true });
}

mkdirSync(outputDir, { recursive: true });
copyTree('game');
copyTree('screenshots');

try {
  const dossier = buildDossier(outputDir, emberfallCaps);
  writeFileSync(join(outputDir, 'dossier.json'), dossier);
  console.log(`Emberfall Duel dossier written: ${dossier.length} bytes`);
} catch (err) {
  if (err instanceof DossierError) {
    console.error(`Emberfall Duel dossier refused: ${err.message}`);
    process.exitCode = 1;
  } else {
    throw err;
  }
}
