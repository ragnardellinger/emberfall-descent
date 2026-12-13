// Emberfall Descent — entry program (Node 22, standard library only).
//
// The game is the static site in game/ beside this file: index.html plus ES
// modules and one stylesheet, no libraries and no network requests, so it
// plays offline in desktop Chrome. This program hands the entry in: it
// copies game/ and screenshots/ to the output directory (/output in the
// grader, MAKEFUN_OUTPUT_DIR locally) and writes dossier.json — the summary
// the judge reads — with the vendored make.fun library in vendor/.
//
// The game itself: a roguelike deckbuilder. Fifteen floors of branching map
// (battles, elites, rest sites, shops, events, treasure, boss), card combat
// with energy, draw/discard/exhaust piles, enemy intents, statuses
// (Strength, Vulnerable, Weak, Venom, Burn, Thorns, Regen), 46 cards,
// 14 relics, 7 potions, and a two-phase dragon boss. Source is split by job:
//   game/src/cards.js    the card pool and reward rolls
//   game/src/enemies.js  creatures, intent move patterns, encounter packs
//   game/src/relics.js   relics, potions, choice events
//   game/src/state.js    run state and branching-map generation
//   game/src/combat.js   combat rules; returns fx events for the UI
//   game/src/art.js      all SVG art, drawn in code
//   game/src/audio.js    WebAudio synth sound effects
//   game/src/ui.js       DOM rendering of every screen + fx playback
//   game/src/main.js     boot, input, run flow, ?seed= / ?shot= staging
//   game/src/rng.js      deterministic seeded randomness
//
// Run locally:  mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

// The scorer's caps: 160 KiB of source text in the dossier, at most 4
// screenshots of 256 KiB each, and generous file/size limits for game/.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

try {
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
  console.log(`Emberfall Descent handed in: game/, screenshots/, and dossier.json written to ${out}`);
} catch (err) {
  if (err instanceof DossierError) {
    console.error(`Dossier refused: ${err.message}`);
    console.error('Fix the named file, then re-run: mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts');
    process.exitCode = 1;
  } else {
    throw err;
  }
}
