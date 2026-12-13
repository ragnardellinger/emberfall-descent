// relics.js — passive relics, drinkable potions, and the choice events that
// wait behind "?" nodes. Hooks are checked by id in combat.js / main.js.

export const RELICS = [
  { id: 'ember_heart', name: 'Ember Heart', icon: 'heart', hue: 12,
    text: 'Start each combat with 8 Block.' },
  { id: 'swift_boots', name: 'Swift Boots', icon: 'boot', hue: 45,
    text: 'Draw 1 extra card on the first turn of each combat.' },
  { id: 'war_drum', name: 'War Drum', icon: 'drum', hue: 350,
    text: 'Start each combat with 1 Strength.' },
  { id: 'golden_idol', name: 'Golden Idol', icon: 'idol', hue: 48,
    text: 'Gain 25% more gold from battles.' },
  { id: 'blood_chalice', name: 'Blood Chalice', icon: 'chalice', hue: 355,
    text: 'Heal 6 HP after winning an elite fight.' },
  { id: 'thorn_crown', name: 'Thorn Crown', icon: 'crown', hue: 115,
    text: 'Start each combat with 3 Thorns.' },
  { id: 'anchor_stone', name: 'Anchor Stone', icon: 'anchor', hue: 215,
    text: 'Keep up to 8 Block between turns instead of losing it all.' },
  { id: 'venom_vial', name: 'Venom Vial', icon: 'vial', hue: 130,
    text: 'Enemies start combat with 3 Venom.' },
  { id: 'phoenix_feather', name: 'Phoenix Feather', icon: 'feather', hue: 36,
    text: 'Rest sites heal 15 extra HP.' },
  { id: 'energy_crystal', name: 'Energy Crystal', icon: 'crystal', hue: 275,
    text: 'Gain 1 extra Energy on the first turn of each combat.' },
  { id: 'iron_bark', name: 'Iron Bark', icon: 'bark', hue: 95,
    text: 'Start each combat with 1 Dexterity.' },
  { id: 'gamblers_coin', name: "Gambler's Coin", icon: 'coin', hue: 52,
    text: 'Card rewards offer a 4th choice.' },
  { id: 'soul_lantern', name: 'Soul Lantern', icon: 'lantern', hue: 190,
    text: 'Heal 2 HP whenever you play a Power.' },
  { id: 'obsidian_mirror', name: 'Obsidian Mirror', icon: 'mirror', hue: 255,
    text: 'The first attack against you each combat deals 0 damage.' },
];

export const RELIC_BY_ID = Object.fromEntries(RELICS.map((r) => [r.id, r]));

// Potion effects resolve in combat.js; target: 'enemy' | 'all' | 'self'.
export const POTIONS = [
  { id: 'healing_draught', name: 'Healing Draught', icon: 'flask', hue: 150,
    text: 'Heal 15 HP.', target: 'self', fx: { heal: 15 } },
  { id: 'fire_flask', name: 'Fire Flask', icon: 'flask', hue: 16,
    text: 'Deal 12 damage to ALL enemies and apply 3 Burn.', target: 'all', fx: { dmg: 12, burn: 3 } },
  { id: 'energy_tonic', name: 'Energy Tonic', icon: 'flask', hue: 275,
    text: 'Gain 2 Energy.', target: 'self', fx: { energy: 2 } },
  { id: 'iron_brew', name: 'Iron Brew', icon: 'flask', hue: 215,
    text: 'Gain 12 Block.', target: 'self', fx: { block: 12 } },
  { id: 'strength_elixir', name: 'Strength Elixir', icon: 'flask', hue: 350,
    text: 'Gain 2 Strength.', target: 'self', fx: { str: 2 } },
  { id: 'venom_flask', name: 'Venom Flask', icon: 'flask', hue: 125,
    text: 'Apply 8 Venom to an enemy.', target: 'enemy', fx: { venom: 8 } },
  { id: 'swift_potion', name: 'Swift Potion', icon: 'flask', hue: 190,
    text: 'Draw 3 cards.', target: 'self', fx: { draw: 3 } },
];

export const POTION_BY_ID = Object.fromEntries(POTIONS.map((p) => [p.id, p]));

// Events: each choice resolves in main.js by `outcome` id.
export const EVENTS = [
  { id: 'ember_shrine', title: 'The Ember Shrine', art: 'shrine',
    body: 'A shrine of black glass pulses with trapped fire. Offerings of old coins ring its base, and the flame leans toward you, curious.',
    choices: [
      { label: 'Offer 40 gold', hint: 'Gain a random relic', outcome: 'shrine_relic', needsGold: 40 },
      { label: 'Drink the flame', hint: 'Lose 8 HP, gain 2 max HP and heal fully', outcome: 'shrine_flame' },
      { label: 'Walk away', hint: 'Nothing happens', outcome: 'leave' },
    ] },
  { id: 'wounded_scout', title: 'The Wounded Scout', art: 'scout',
    body: 'A scout in singed leathers slumps against the basalt, clutching a satchel. "Take it," she rasps. "I am not climbing out. You still can."',
    choices: [
      { label: 'Take the satchel', hint: 'Gain a random potion and 35 gold', outcome: 'scout_satchel' },
      { label: 'Bandage her wounds', hint: 'Lose 6 HP, upgrade a random card', outcome: 'scout_help' },
      { label: 'Leave her be', hint: 'Nothing happens', outcome: 'leave' },
    ] },
  { id: 'gambling_imp', title: 'The Gambling Imp', art: 'imp',
    body: 'An imp in a waistcoat shuffles three obsidian cups. "Double or nothing, tall one? The caldera provides!"',
    choices: [
      { label: 'Bet 50 gold', hint: '50% chance to win 130 gold', outcome: 'imp_bet', needsGold: 50 },
      { label: 'Flip the cups over', hint: 'Gain 25 gold, lose 5 HP', outcome: 'imp_flip' },
      { label: 'Decline politely', hint: 'Nothing happens', outcome: 'leave' },
    ] },
  { id: 'obsidian_library', title: 'The Obsidian Library', art: 'library',
    body: 'Shelves of stone tablets hum with stored techniques. One tablet is warm to the touch, as if recently read by something with claws.',
    choices: [
      { label: 'Study the warm tablet', hint: 'Add a random rare card to your deck', outcome: 'library_rare' },
      { label: 'Meditate among the stacks', hint: 'Upgrade 2 random cards', outcome: 'library_upgrade' },
      { label: 'Leave the dust undisturbed', hint: 'Nothing happens', outcome: 'leave' },
    ] },
  { id: 'magma_spring', title: 'The Magma Spring', art: 'spring',
    body: 'A spring of slow, bright magma bubbles in a stone basin. Old carvings promise: what the fire takes, the fire returns stronger.',
    choices: [
      { label: 'Bathe in the spring', hint: 'Heal 25 HP', outcome: 'spring_heal' },
      { label: 'Temper your blade', hint: 'Lose 7 HP, upgrade 2 random cards', outcome: 'spring_temper' },
      { label: 'Move on', hint: 'Nothing happens', outcome: 'leave' },
    ] },
  { id: 'cursed_chest', title: 'The Cursed Chest', art: 'chest',
    body: 'A chest bound in cold iron sits in the middle of the path. Something inside is scratching, slowly, in time with your heartbeat.',
    choices: [
      { label: 'Pry it open', hint: 'Gain 90 gold, lose 10 HP', outcome: 'chest_open' },
      { label: 'Burn it shut forever', hint: 'Gain 12 max HP', outcome: 'chest_burn' },
      { label: 'Step around it', hint: 'Nothing happens', outcome: 'leave' },
    ] },
];
