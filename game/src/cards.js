// cards.js — the card pool: 46 original cards with rarities, upgrade values,
// and the effect numbers combat.js resolves. Text uses {dmg}-style tokens so
// upgraded copies and Strength-adjusted numbers stay truthful on the card.
//
// Effect keys: dmg, hits, block, draw, energy, venom, burn, vuln, weak,
// str, dex, heal, selfDmg, thorns, regen, exhaust, stripBlock, power (id),
// special (id for one-off logic in combat.js).

export const RARITY = {
  starter: { label: 'Starter', color: '#9aa7b4' },
  common: { label: 'Common', color: '#c8d3dd' },
  uncommon: { label: 'Uncommon', color: '#4fc3e8' },
  rare: { label: 'Rare', color: '#ffb02e' },
};

const C = (id, name, cost, type, rarity, target, icon, hue, text, fx, up = {}) =>
  ({ id, name, cost, type, rarity, target, icon, hue, text, fx, up });

export const CARDS = [
  // ---- starter deck ----
  C('ember_strike', 'Ember Strike', 1, 'attack', 'starter', 'enemy', 'sword', 18,
    'Deal {dmg} damage.', { dmg: 6 }, { dmg: 9 }),
  C('ash_guard', 'Ash Guard', 1, 'skill', 'starter', 'self', 'shield', 210,
    'Gain {block} Block.', { block: 6 }, { block: 9 }),
  C('kindle', 'Kindle', 1, 'skill', 'starter', 'enemy', 'flame', 28,
    'Apply {burn} Burn. Draw {draw} card.', { burn: 3, draw: 1 }, { burn: 5 }),

  // ---- common attacks ----
  C('cinder_slash', 'Cinder Slash', 1, 'attack', 'common', 'enemy', 'slash', 16,
    'Deal {dmg} damage.', { dmg: 9 }, { dmg: 13 }),
  C('twin_fangs', 'Twin Fangs', 1, 'attack', 'common', 'enemy', 'fangs', 95,
    'Deal {dmg} damage {hits} times.', { dmg: 4, hits: 2 }, { dmg: 5 }),
  C('piercing_shard', 'Piercing Shard', 1, 'attack', 'common', 'enemy', 'shard', 190,
    'Deal {dmg} damage. Apply {vuln} Vulnerable.', { dmg: 7, vuln: 1 }, { dmg: 10, vuln: 2 }),
  C('sweeping_arc', 'Sweeping Arc', 1, 'attack', 'common', 'all', 'arc', 24,
    'Deal {dmg} damage to ALL enemies.', { dmg: 5 }, { dmg: 8 }),
  C('venom_dart', 'Venom Dart', 0, 'attack', 'common', 'enemy', 'dart', 130,
    'Deal {dmg} damage. Apply {venom} Venom.', { dmg: 3, venom: 3 }, { dmg: 5, venom: 5 }),
  C('heavy_maul', 'Heavy Maul', 2, 'attack', 'common', 'enemy', 'maul', 35,
    'Deal {dmg} damage.', { dmg: 15 }, { dmg: 20 }),
  C('quick_jab', 'Quick Jab', 0, 'attack', 'common', 'enemy', 'fist', 45,
    'Deal {dmg} damage. Draw {draw} card.', { dmg: 4, draw: 1 }, { dmg: 7 }),
  C('shrapnel', 'Shrapnel Burst', 1, 'attack', 'common', 'random', 'burst', 8,
    'Deal {dmg} damage to a random enemy {hits} times.', { dmg: 3, hits: 3 }, { hits: 4 }),
  C('leeching_bite', 'Leeching Bite', 1, 'attack', 'common', 'enemy', 'fang', 340,
    'Deal {dmg} damage. Heal {heal} HP.', { dmg: 6, heal: 2 }, { dmg: 9, heal: 3 }),
  C('reckless_charge', 'Reckless Charge', 1, 'attack', 'common', 'enemy', 'charge', 0,
    'Deal {dmg} damage. Lose {selfDmg} HP.', { dmg: 11, selfDmg: 2 }, { dmg: 15 }),
  C('guard_break', 'Guard Break', 1, 'attack', 'common', 'enemy', 'crack', 200,
    "Remove the enemy's Block. Deal {dmg} damage.", { dmg: 7, stripBlock: 1 }, { dmg: 11 }),
  C('ember_lash', 'Ember Lash', 1, 'attack', 'common', 'enemy', 'lash', 22,
    'Deal {dmg} damage. Apply {burn} Burn.', { dmg: 5, burn: 3 }, { dmg: 7, burn: 5 }),

  // ---- common skills ----
  C('stone_skin', 'Stone Skin', 1, 'skill', 'common', 'self', 'stone', 220,
    'Gain {block} Block.', { block: 10 }, { block: 14 }),
  C('sidestep', 'Sidestep', 1, 'skill', 'common', 'self', 'step', 175,
    'Gain {block} Block. Draw {draw} card.', { block: 5, draw: 1 }, { block: 8 }),
  C('second_wind', 'Second Wind', 1, 'skill', 'common', 'self', 'wind', 160,
    'Draw {draw} cards.', { draw: 2 }, { draw: 3 }),
  C('tripwire', 'Tripwire', 0, 'skill', 'common', 'enemy', 'wire', 260,
    'Apply {weak} Weak.', { weak: 2 }, { weak: 3 }),
  C('expose', 'Expose', 1, 'skill', 'common', 'enemy', 'eye', 275,
    'Apply {vuln} Vulnerable.', { vuln: 2 }, { vuln: 3 }),
  C('field_dressing', 'Field Dressing', 1, 'skill', 'common', 'self', 'cross', 150,
    'Heal {heal} HP. Exhaust.', { heal: 5, exhaust: 1 }, { heal: 8 }),
  C('bramble_brace', 'Bramble Brace', 1, 'skill', 'common', 'self', 'thorn', 110,
    'Gain {block} Block and {thorns} Thorns.', { block: 5, thorns: 2 }, { block: 8, thorns: 3 }),
  C('stoke', 'Stoke the Coals', 0, 'skill', 'common', 'self', 'coal', 30,
    'Gain {energy} Energy. Exhaust.', { energy: 1, exhaust: 1 }, { energy: 2 }),

  // ---- uncommon ----
  C('furnace_heart', 'Furnace Heart', 1, 'power', 'uncommon', 'self', 'heart', 12,
    'At the start of your turn, gain {str} Strength.', { power: 'furnace_heart', str: 1 }, { cost: 0 }),
  C('ashen_veil', 'Ashen Veil', 1, 'power', 'uncommon', 'self', 'veil', 250,
    'Gain {thorns} Thorns. Attackers also take {burn} Burn.', { power: 'ashen_veil', thorns: 3, burn: 1 }, { thorns: 5 }),
  C('pyre_dance', 'Pyre Dance', 1, 'attack', 'uncommon', 'enemy', 'dance', 20,
    'Deal {dmg} damage, plus {per} for each Burn on the target.', { dmg: 4, per: 2, special: 'per_burn' }, { dmg: 6, per: 3 }),
  C('venom_bloom', 'Venom Bloom', 1, 'skill', 'uncommon', 'all', 'bloom', 125,
    "Double every enemy's Venom.", { special: 'double_venom' }, { cost: 0 }),
  C('iron_tempest', 'Iron Tempest', 1, 'attack', 'uncommon', 'enemy', 'tempest', 205,
    'Deal damage equal to your Block (plus {dmg}).', { dmg: 0, special: 'block_as_dmg' }, { dmg: 6 }),
  C('blood_pact', 'Blood Pact', 0, 'skill', 'uncommon', 'self', 'pact', 355,
    'Lose {selfDmg} HP. Gain {energy} Energy. Draw {draw} cards.', { selfDmg: 3, energy: 1, draw: 2 }, { draw: 3 }),
  C('regrowth', 'Regrowth', 1, 'skill', 'uncommon', 'self', 'sprout', 140,
    'Gain {regen} Regen.', { regen: 3 }, { regen: 5 }),
  C('shatter', 'Shatter', 2, 'attack', 'uncommon', 'enemy', 'shatter', 195,
    'Deal {dmg} damage. If the target is Vulnerable, deal {bonus} more.', { dmg: 13, bonus: 9, special: 'vuln_bonus' }, { dmg: 17, bonus: 12 }),
  C('arc_of_sparks', 'Arc of Sparks', 2, 'attack', 'uncommon', 'all', 'spark', 42,
    'Deal {dmg} damage to ALL enemies. Apply {burn} Burn to each.', { dmg: 7, burn: 2 }, { dmg: 10, burn: 3 }),
  C('deep_roots', 'Deep Roots', 1, 'skill', 'uncommon', 'self', 'roots', 100,
    'Gain {dex} Dexterity. Exhaust.', { dex: 2, exhaust: 1 }, { dex: 3 }),
  C('war_chant', 'War Chant', 1, 'skill', 'uncommon', 'self', 'chant', 32,
    'Gain {str} Strength.', { str: 2 }, { str: 3 }),
  C('adrenal_surge', 'Adrenal Surge', 0, 'skill', 'uncommon', 'self', 'surge', 55,
    'Gain {energy} Energy. Draw {draw} card. Exhaust.', { energy: 2, draw: 1, exhaust: 1 }, { draw: 2 }),
  C('smoke_bomb', 'Smoke Bomb', 1, 'skill', 'uncommon', 'all', 'smoke', 230,
    'Apply {weak} Weak to ALL enemies. Gain {block} Block.', { weak: 2, block: 4 }, { weak: 3, block: 7 }),
  C('soul_harvest', 'Soul Harvest', 1, 'attack', 'uncommon', 'enemy', 'sickle', 280,
    'Deal {dmg} damage. If this kills, gain {energy} Energy and draw {draw}.',
    { dmg: 9, energy: 1, draw: 1, special: 'on_kill' }, { dmg: 13 }),

  // ---- rare ----
  C('meteor_brand', 'Meteor Brand', 3, 'attack', 'rare', 'all', 'meteor', 14,
    'Deal {dmg} damage to ALL enemies. Apply {burn} Burn to each.', { dmg: 18, burn: 4 }, { dmg: 24, burn: 6 }),
  C('dragons_breath', "Dragon's Breath", 2, 'attack', 'rare', 'enemy', 'dragon', 6,
    'Deal {dmg} damage {hits} times. Apply {burn} Burn.', { dmg: 7, hits: 3, burn: 3 }, { dmg: 9 }),
  C('obsidian_aegis', 'Obsidian Aegis', 2, 'skill', 'rare', 'self', 'aegis', 255,
    'Gain {block} Block. Gain {dex} Dexterity.', { block: 18, dex: 1 }, { block: 24 }),
  C('time_dilation', 'Time Dilation', 0, 'skill', 'rare', 'self', 'hourglass', 290,
    'Gain {energy} Energy. Draw {draw} cards. Exhaust.', { energy: 2, draw: 3, exhaust: 1 }, { draw: 4 }),
  C('venom_sovereign', 'Venom Sovereign', 2, 'skill', 'rare', 'all', 'crown', 120,
    'Apply {venom} Venom to ALL enemies.', { venom: 9 }, { venom: 13 }),
  C('ember_avatar', 'Ember Avatar', 2, 'power', 'rare', 'self', 'avatar', 18,
    'Your attacks apply {burn} Burn. At the start of your turn, gain {str} Strength.',
    { power: 'ember_avatar', burn: 2, str: 1 }, { cost: 1 }),
  C('phoenix_rebirth', 'Phoenix Rebirth', 2, 'power', 'rare', 'self', 'phoenix', 38,
    'The next time you would die, revive at {heal} HP instead. Exhaust.',
    { power: 'phoenix', heal: 25, exhaust: 1 }, { heal: 40, cost: 1 }),
  C('final_gambit', 'Final Gambit', 1, 'attack', 'rare', 'enemy', 'gambit', 320,
    'Deal {per} damage for each card in your hand. Exhaust.',
    { per: 4, exhaust: 1, special: 'per_hand' }, { per: 6 }),
  C('executioners_oath', "Executioner's Oath", 2, 'attack', 'rare', 'enemy', 'axe', 350,
    'Deal {dmg} damage. Double it if the target is below half HP.',
    { dmg: 14, special: 'execute' }, { dmg: 18 }),
];

export const CARD_BY_ID = Object.fromEntries(CARDS.map((c) => [c.id, c]));

export const STARTER_DECK = [
  'ember_strike', 'ember_strike', 'ember_strike', 'ember_strike', 'ember_strike',
  'ash_guard', 'ash_guard', 'ash_guard', 'ash_guard', 'kindle',
];

let uidCounter = 1;
export function makeCard(id, up = false) {
  return { uid: uidCounter++, id, up };
}

// Effective numbers for a card instance (base merged with upgrade deltas).
export function cardValues(inst) {
  const def = CARD_BY_ID[inst.id];
  const v = { ...def.fx };
  if (inst.up) {
    for (const [k, val] of Object.entries(def.up)) if (k !== 'cost') v[k] = val;
  }
  return v;
}
export function cardCost(inst) {
  const def = CARD_BY_ID[inst.id];
  return inst.up && def.up.cost !== undefined ? def.up.cost : def.cost;
}
export function cardName(inst) {
  return CARD_BY_ID[inst.id].name + (inst.up ? '+' : '');
}

// Rendered rules text with numbers substituted; `boost` adds Strength to dmg.
export function cardText(inst, boost = 0) {
  const def = CARD_BY_ID[inst.id];
  const v = cardValues(inst);
  return def.text.replace(/\{(\w+)\}/g, (_, key) => {
    let n = v[key] ?? 0;
    if (key === 'dmg' && def.type === 'attack') n += boost;
    return `<b>${n}</b>`;
  });
}

// Roll one reward card id. `elite`/`boss` shift the rarity odds upward.
export function rollRewardCard(rng, { elite = false, boss = false } = {}) {
  const rareChance = boss ? 0.45 : elite ? 0.16 : 0.05;
  const uncommonChance = boss ? 0.45 : elite ? 0.42 : 0.32;
  const roll = rng.next();
  const rarity = roll < rareChance ? 'rare' : roll < rareChance + uncommonChance ? 'uncommon' : 'common';
  const pool = CARDS.filter((c) => c.rarity === rarity);
  return rng.pick(pool).id;
}

export function rollRewardChoices(rng, opts = {}) {
  const picks = new Set();
  let guard = 0;
  while (picks.size < 3 && guard++ < 60) picks.add(rollRewardCard(rng, opts));
  return [...picks].map((id) => makeCard(id));
}
