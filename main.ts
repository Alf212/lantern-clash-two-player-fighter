// main.ts — hands Lantern Clash in to make.fun (Node 22, stdlib only).
//
// The entry is this repository: game/ (static files, index.html at its
// root, no network request), screenshots/ (3–4 renders of the game itself),
// vendor/makefun-game.ts (the kit's library, unchanged). This program copies
// game/ and screenshots/ into the output directory and writes
// dossier.json there with buildDossier, exactly as the kit asks.
//
// Outside the grader, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError } from './vendor/makefun-game.ts';
import type { DossierCaps } from './vendor/makefun-game.ts';

const repoRoot = fileURLToPath(new URL('.', import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The caps the gate itself enforces, so a local run refuses exactly what
// the sealed scorer would refuse: at most 4 screenshots of 256 KiB, at
// most 993 game entries totalling 48 MiB, no game path over 1,000 bytes,
// and the dossier text capped at 160 KiB.
const dossierCaps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function handInEntry(): void {
  mkdirSync(outputDir, { recursive: true });
  cpSync(join(repoRoot, 'game'), join(outputDir, 'game'), { recursive: true });
  mkdirSync(join(outputDir, 'screenshots'), { recursive: true });
  if (existsSync(join(repoRoot, 'screenshots'))) {
    cpSync(join(repoRoot, 'screenshots'), join(outputDir, 'screenshots'), { recursive: true });
  }
  try {
    writeFileSync(join(outputDir, 'dossier.json'), buildDossier(outputDir, dossierCaps));
  } catch (error) {
    if (!(error instanceof DossierError)) throw error;
    console.error(`main.ts: no dossier.json written: ${error.message}`);
    process.exitCode = 1;
    return;
  }
  console.log(`main.ts: wrote ${outputDir}/game, ${outputDir}/screenshots and ${outputDir}/dossier.json`);
}

handInEntry();
