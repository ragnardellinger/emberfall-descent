// enemies.js — every creature in the caldera: stats, the moves behind their
// intent icons, and which packs appear on which floors. Move fields:
//   kind: attack | defend | buff | debuff | attackDebuff | charge | summon
//   dmg/hits: attack numbers (Strength is added in combat.js)
//   block/str/regen: self gains · weak/vuln/venom/burn: applied to the player
//   w: weight for pattern 'weighted'; pattern 'cycle' walks the list in order.

const E = (id, name, hp, art, hue, scale, pattern, moves, extra = {}) =>
  ({ id, name, hp, art, hue, scale, pattern, moves, ...extra });

export const ENEMIES = {
  ash_imp: E('ash_imp', 'Ash Imp', [18, 24], 'imp', 24, 0.72, 'weighted', [
    { kind: 'attack', name: 'Scratch', dmg: 4, w: 3 },
    { kind: 'attack', name: 'Double Swipe', dmg: 3, hits: 2, w: 2 },
    { kind: 'buff', name: 'Cackle', str: 2, w: 1 },
  ]),
  cinder_hound: E('cinder_hound', 'Cinder Hound', [26, 34], 'hound', 16, 0.85, 'cycle', [
    { kind: 'attack', name: 'Bite', dmg: 6 },
    { kind: 'attack', name: 'Maul', dmg: 5, hits: 2 },
    { kind: 'debuff', name: 'Ash Snarl', weak: 1 },
  ]),
  magma_slime: E('magma_slime', 'Magma Slime', [30, 40], 'slime', 10, 0.9, 'weighted', [
    { kind: 'attack', name: 'Slam', dmg: 7, w: 3 },
    { kind: 'attackDebuff', name: 'Spit Magma', dmg: 4, burn: 2, w: 2 },
    { kind: 'defend', name: 'Harden', block: 8, w: 1 },
  ], { splits: 'mini_slime' }),
  mini_slime: E('mini_slime', 'Mini Slime', [10, 14], 'slime', 32, 0.55, 'weighted', [
    { kind: 'attack', name: 'Bump', dmg: 4, w: 3 },
    { kind: 'attackDebuff', name: 'Sizzle', dmg: 2, burn: 1, w: 1 },
  ]),
  smoke_wraith: E('smoke_wraith', 'Smoke Wraith', [24, 32], 'wraith', 265, 0.9, 'weighted', [
    { kind: 'attackDebuff', name: 'Chilling Touch', dmg: 6, weak: 1, w: 3 },
    { kind: 'debuff', name: 'Dread Gaze', vuln: 2, w: 2 },
    { kind: 'attack', name: 'Wail', dmg: 8, w: 2 },
  ]),
  basalt_beetle: E('basalt_beetle', 'Basalt Beetle', [38, 48], 'beetle', 220, 0.95, 'cycle', [
    { kind: 'defend', name: 'Shell Up', block: 12, thorns: 2 },
    { kind: 'attack', name: 'Ram', dmg: 9 },
    { kind: 'attack', name: 'Ram', dmg: 9 },
  ]),
  pyre_cultist: E('pyre_cultist', 'Pyre Cultist', [28, 36], 'cultist', 350, 0.9, 'cycle', [
    { kind: 'buff', name: 'Ritual', str: 2 },
    { kind: 'attack', name: 'Ember Bolt', dmg: 6 },
    { kind: 'attackDebuff', name: 'Brand', dmg: 5, burn: 2 },
  ]),
  slag_serpent: E('slag_serpent', 'Slag Serpent', [30, 38], 'serpent', 120, 0.9, 'weighted', [
    { kind: 'attackDebuff', name: 'Venom Fang', dmg: 5, venom: 3, w: 3 },
    { kind: 'attack', name: 'Coil Crush', dmg: 10, w: 2 },
    { kind: 'defend', name: 'Shed Skin', block: 7, regen: 2, w: 1 },
  ]),
  obsidian_sentry: E('obsidian_sentry', 'Obsidian Sentry', [44, 54], 'sentry', 240, 1.0, 'cycle', [
    { kind: 'charge', name: 'Gathering Heat' },
    { kind: 'attack', name: 'Molten Lance', dmg: 16 },
    { kind: 'defend', name: 'Reform', block: 10 },
  ]),
  cinder_archer: E('cinder_archer', 'Cinder Archer', [24, 30], 'archer', 40, 0.85, 'weighted', [
    { kind: 'attack', name: 'Volley', dmg: 3, hits: 3, w: 3 },
    { kind: 'attack', name: 'Piercing Shot', dmg: 10, w: 2 },
    { kind: 'buff', name: 'Take Aim', str: 2, w: 1 },
  ]),
  furnace_brute: E('furnace_brute', 'Furnace Brute', [52, 64], 'brute', 8, 1.1, 'weighted', [
    { kind: 'attack', name: 'Overhead Smash', dmg: 13, w: 3 },
    { kind: 'attack', name: 'Wild Swings', dmg: 6, hits: 2, w: 2 },
    { kind: 'buff', name: 'Stoke Furnace', str: 2, block: 6, w: 1 },
  ]),

  // ---- elites ----
  furnace_colossus: E('furnace_colossus', 'Furnace Colossus', [110, 125], 'colossus', 14, 1.35, 'cycle', [
    { kind: 'charge', name: 'Furnace Roar' },
    { kind: 'attack', name: 'Seismic Slam', dmg: 21 },
    { kind: 'summon', name: 'Call Imps', summon: 'ash_imp', count: 1 },
    { kind: 'attack', name: 'Backhand', dmg: 13 },
  ], { elite: true }),
  ashen_matriarch: E('ashen_matriarch', 'Ashen Matriarch', [95, 110], 'matriarch', 290, 1.2, 'weighted', [
    { kind: 'attack', name: 'Talon Rake', dmg: 5, hits: 3, w: 3 },
    { kind: 'debuff', name: 'Ashen Curse', weak: 2, vuln: 1, w: 2 },
    { kind: 'buff', name: 'Dark Blessing', str: 3, regen: 3, w: 1 },
    { kind: 'attackDebuff', name: 'Soul Rend', dmg: 11, venom: 3, w: 2 },
  ], { elite: true }),
  obsidian_hydra: E('obsidian_hydra', 'Obsidian Hydra', [120, 135], 'hydra', 200, 1.3, 'cycle', [
    { kind: 'attack', name: 'Triple Bite', dmg: 5, hits: 3 },
    { kind: 'buff', name: 'Regrow Heads', regen: 5, str: 1 },
    { kind: 'attackDebuff', name: 'Acid Spray', dmg: 8, venom: 4 },
    { kind: 'attack', name: 'Crushing Coils', dmg: 15 },
  ], { elite: true }),

  // ---- boss: two phases, enrages below half HP ----
  vexhal: E('vexhal', 'Vexhal, Heart of the Caldera', [195, 215], 'dragon', 6, 1.65, 'weighted', [
    { kind: 'attack', name: 'Claw Rend', dmg: 12, w: 3 },
    { kind: 'attackDebuff', name: 'Ember Breath', dmg: 8, burn: 3, w: 2 },
    { kind: 'charge', name: 'Inhaling…' },
    { kind: 'attack', name: 'Caldera Eruption', dmg: 22, w: 0, afterCharge: true },
    { kind: 'summon', name: 'Birth of Imps', summon: 'ash_imp', count: 2, w: 1, once: true },
    { kind: 'buff', name: 'Heart Surge', str: 2, block: 12, w: 1 },
  ], { boss: true }),
};

const PACKS_EARLY = [
  ['ash_imp', 'ash_imp'], ['cinder_hound'], ['magma_slime'], ['ash_imp', 'cinder_archer'],
  ['smoke_wraith'], ['slag_serpent'], ['basalt_beetle'],
];
const PACKS_LATE = [
  ['pyre_cultist', 'ash_imp'], ['obsidian_sentry'], ['furnace_brute'],
  ['cinder_archer', 'cinder_hound'], ['smoke_wraith', 'slag_serpent'],
  ['basalt_beetle', 'pyre_cultist'], ['magma_slime', 'magma_slime'],
  ['furnace_brute', 'ash_imp'], ['obsidian_sentry', 'cinder_archer'],
];
const ELITES = ['furnace_colossus', 'ashen_matriarch', 'obsidian_hydra'];

// Enemy ids for a fight node. HP scales a little with depth in combat.js.
export function encounterFor(floor, rng, kind) {
  if (kind === 'boss') return ['vexhal'];
  if (kind === 'elite') return [rng.pick(ELITES)];
  return rng.pick(floor <= 6 ? PACKS_EARLY : PACKS_LATE).slice();
}
