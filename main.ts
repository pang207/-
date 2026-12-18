// main.ts — Moonpetal Gambit's hand-in program (Node 22, standard library
// only). The grader runs this file in a sandbox with the repository read-only
// and /output writable; locally, MAKEFUN_OUTPUT_DIR stands in for /output:
//
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
//
// It copies the playable game (game/, static files a desktop browser opens
// offline) and its screenshots (screenshots/, real renders of the game) into
// the output directory, then writes dossier.json — the summary the judge
// reads — with buildDossier from the vendored make.fun library, unchanged.
// Both grader runs must write identical bytes, so nothing here reads the
// clock, the network, or anything outside this repository.

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(out, { recursive: true });

// The game itself: index.html plus every script and style it loads, all
// under game/ so the page plays from static files with no network request.
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });

// The screenshots the judge sees first: title, table, win and loss, taken
// from the running game in a desktop browser.
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

// The dossier, under the same caps the scorer enforces: 160 KiB of source
// text, at most 4 screenshots of 256 KiB, game/ within 993 entries / 48 MiB.
const dossier = buildDossier(out, {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
});
writeFileSync(join(out, 'dossier.json'), dossier);

console.log('Moonpetal Gambit handed in: game/, screenshots/ and dossier.json written.');
