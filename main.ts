// Lantern Cup — the entrypoint the grader runs (Node 22, standard library
// only). It copies this repository's game/ and screenshots/ to /output and
// writes /output/dossier.json with the vendored make.fun library, so the
// judge can read the game. Outside the grader, MAKEFUN_OUTPUT_DIR stands in
// for /output:
//
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
//
// The run is deterministic: the same repository writes the same bytes twice.

import { cpSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The scorer's own caps (from the bounty's gate): only text_max_bytes shapes
// the dossier's bytes; the others refuse an entry the scorer would refuse.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function handIn(): void {
  mkdirSync(out, { recursive: true });
  cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
  mkdirSync(join(out, 'screenshots'), { recursive: true });
  if (existsSync(join(here, 'screenshots'))) {
    cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
  }
  try {
    const dossier = buildDossier(out, caps);
    writeFileSync(join(out, 'dossier.json'), dossier);
    // Read-back verification: the dossier we just wrote must parse as the
    // schema buildDossier claims, so a truncated or corrupt write fails here
    // instead of in the grader.
    const written = JSON.parse(readFileSync(join(out, 'dossier.json'), 'utf8')) as {
      schema?: string;
    };
    if (written.schema !== 'makefun/dossier/v1') {
      throw new Error(`dossier.json came back with schema ${String(written.schema)}`);
    }
    console.log(`dossier.json verified (${dossier.length} bytes)`);
  } catch (err) {
    if (err instanceof DossierError) {
      console.error(`main.ts: no dossier.json written: ${err.message}`);
      process.exitCode = 1;
      return;
    }
    throw err;
  }
  console.log(`Lantern Cup handed in to ${out}`);
}

handIn();
