// main.js — boot, input, and run flow: map movement, node screens (battle,
// reward, rest, shop, event, treasure), and the ?seed= / ?shot= staging
// modes used for screenshots. Rules live in combat.js; rendering in ui.js.

import { G, newRun, reachable, hasRelic, gainGold, heal, loseHp, addRelic, addPotion } from './state.js';
import { CARD_BY_ID, makeCard, rollRewardCard, rollRewardChoices } from './cards.js';
import { RELICS, POTIONS, EVENTS, POTION_BY_ID } from './relics.js';
import { ENEMIES } from './enemies.js';
import { startCombat, playCard, usePotion, beginEnemyPhase, actEnemy, finishEnemyPhase, canPlay } from './combat.js';
import { render, playFx } from './ui.js';
import { sfx, toggleSound } from './audio.js';

const delay = (ms) => new Promise((r) => setTimeout(r, ms));
const params = new URLSearchParams(location.search);

// ---------- node entry ----------

function enterNode(id) {
  const node = G.map.nodes.get(id);
  if (!node) return;
  G.pos = id;
  G.visited.add(id);
  G.floor = node.floor;
  G.message = '';
  sfx('click');
  if (node.type === 'battle' || node.type === 'elite' || node.type === 'boss') {
    const fx = startCombat(node.type);
    render();
    playFx(fx, 700);
  } else if (node.type === 'rest') {
    G.screen = 'rest'; render();
  } else if (node.type === 'shop') {
    genShop(); G.screen = 'shop'; render();
  } else if (node.type === 'event') {
    G.event = G.rng.pick(EVENTS); G.screen = 'event'; render();
  } else if (node.type === 'treasure') {
    G.reward = { relic: randomRelic(), gold: 40, claimed: false };
    G.screen = 'treasure'; render();
  }
}

function toMap() {
  G.combat = null;
  G.reward = null;
  G.overlay = null;
  G.selectedCard = null;
  G.selectedPotion = null;
  G.screen = 'map';
  render();
}

function randomRelic() {
  const pool = RELICS.filter((r) => !G.relics.includes(r.id));
  return pool.length ? G.rng.pick(pool).id : null;
}

// ---------- combat flow ----------

async function resolveCombatEnd() {
  const c = G.combat;
  if (!c || !c.over || c.over === 'resolved') return false;
  const won = c.over === 'won';
  c.over = 'resolved';
  await delay(950);
  if (!won) {
    sfx('defeat');
    G.screen = 'over';
    render();
    return true;
  }
  sfx('victory');
  if (c.kind === 'boss') {
    G.screen = 'victory';
    render();
    return true;
  }
  if (c.kind === 'elite') G.stats.elitesSlain++;
  genReward(c.kind);
  G.screen = 'reward';
  render();
  return true;
}

function genReward(kind) {
  const elite = kind === 'elite';
  let gold = elite ? G.rng.int(32, 48) : G.rng.int(13, 26) + G.floor;
  if (hasRelic('golden_idol')) gold = Math.round(gold * 1.25);
  gainGold(gold);
  const reward = { kind, gold, relic: null, potion: null, healed: 0, choices: [] };

  if (elite) {
    reward.relic = randomRelic();
    if (reward.relic) addRelic(reward.relic);
    const before = G.hp;
    heal(5 + (hasRelic('blood_chalice') ? 6 : 0));
    reward.healed = G.hp - before;
  }
  if (G.rng.chance(0.38) && G.potions.includes(null)) {
    reward.potion = G.rng.pick(POTIONS).id;
    addPotion(reward.potion);
  }
  reward.choices = rollRewardChoices(G.rng, { elite });
  if (hasRelic('gamblers_coin')) {
    let extra = rollRewardCard(G.rng, { elite });
    let guard = 0;
    while (reward.choices.some((c) => c.id === extra) && guard++ < 30) {
      extra = rollRewardCard(G.rng, { elite });
    }
    reward.choices.push(makeCard(extra));
  }
  G.reward = reward;
}

async function activateCard(inst) {
  const c = G.combat;
  if (!c || G.busy || c.over) return;
  if (!canPlay(inst)) { sfx('click'); G.message = 'Not enough Energy for that card.'; render(); return; }
  const def = CARD_BY_ID[inst.id];
  if (def.target === 'enemy') {
    G.selectedCard = G.selectedCard === inst.uid ? null : inst.uid;
    G.selectedPotion = null;
    sfx('click');
    render();
    return;
  }
  G.busy = true;
  G.selectedCard = null;
  const fx = playCard(inst.uid, -1);
  render();
  await playFx(fx, 500);
  G.busy = false;
  if (!(await resolveCombatEnd())) render();
}

async function targetEnemy(idx) {
  const c = G.combat;
  if (!c || G.busy || c.over) return;
  if (G.selectedPotion !== null) {
    G.busy = true;
    const slot = G.selectedPotion;
    G.selectedPotion = null;
    const fx = usePotion(slot, idx);
    render();
    await playFx(fx, 500);
    G.busy = false;
    if (!(await resolveCombatEnd())) render();
    return;
  }
  if (G.selectedCard === null) return;
  G.busy = true;
  const uid = G.selectedCard;
  G.selectedCard = null;
  const fx = playCard(uid, idx);
  render();
  await playFx(fx, 560);
  G.busy = false;
  if (!(await resolveCombatEnd())) render();
}

async function endTurn() {
  const c = G.combat;
  if (!c || G.busy || c.over) return;
  G.busy = true;
  G.selectedCard = null;
  G.selectedPotion = null;
  let fx = beginEnemyPhase();
  render();
  await playFx(fx, 520);
  const acting = c.enemies.filter((e) => !e.dead);
  for (const enemy of acting) {
    if (c.over) break;
    fx = actEnemy(enemy);
    render();
    await playFx(fx, 760);
  }
  if (!c.over) {
    fx = finishEnemyPhase();
    render();
    await playFx(fx, 560);
  }
  G.busy = false;
  if (!(await resolveCombatEnd())) render();
}

async function activatePotion(slot) {
  const c = G.combat;
  if (!c || G.busy || c.over || !G.potions[slot]) return;
  const potion = POTION_BY_ID[G.potions[slot]];
  if (potion.target === 'enemy') {
    G.selectedPotion = G.selectedPotion === slot ? null : slot;
    G.selectedCard = null;
    sfx('click');
    render();
    return;
  }
  G.busy = true;
  G.selectedPotion = null;
  const fx = usePotion(slot, -1);
  render();
  await playFx(fx, 500);
  G.busy = false;
  if (!(await resolveCombatEnd())) render();
}

// ---------- shop / events / rest ----------

const PRICE = { common: [42, 58], uncommon: [68, 92], rare: [128, 168], starter: [30, 40] };

function genShop() {
  const cardIds = new Set();
  while (cardIds.size < 5) cardIds.add(rollRewardCard(G.rng, {}));
  const cards = [...cardIds].map((id) => {
    const [lo, hi] = PRICE[CARD_BY_ID[id].rarity];
    return { inst: makeCard(id), price: G.rng.int(lo, hi), sold: false };
  });
  const relicPool = RELICS.filter((r) => !G.relics.includes(r.id));
  const relics = G.rng.shuffle(relicPool).slice(0, 2)
    .map((r) => ({ id: r.id, price: G.rng.int(135, 185), sold: false }));
  G.shop = {
    cards, relics,
    potion: { id: G.rng.pick(POTIONS).id, price: G.rng.int(42, 58), sold: false },
    removePrice: 75 + (G.removeCount || 0) * 25,
  };
}

function upgradeRandomCards(n) {
  const pool = G.rng.shuffle(G.deck.filter((c) => !c.up));
  const done = [];
  for (const card of pool.slice(0, n)) { card.up = true; done.push(CARD_BY_ID[card.id].name + '+'); }
  return done;
}

function resolveEvent(outcome) {
  let text = 'You move on, deeper into the ash.';
  const giveRelic = () => {
    const id = randomRelic();
    if (id) { addRelic(id); return RELICS.find((r) => r.id === id).name; }
    gainGold(80); return '80 gold (your pack already holds every relic)';
  };
  switch (outcome) {
    case 'leave': break;
    case 'shrine_relic': gainGold(-40); text = `The flame bows. You gain the ${giveRelic()}.`; break;
    case 'shrine_flame':
      loseHp(8); G.maxHp += 2; G.hp = G.maxHp;
      text = 'It burns going down, then blooms warm in your chest. Max HP +2, fully healed.';
      break;
    case 'scout_satchel': {
      gainGold(35);
      const p = G.rng.pick(POTIONS);
      text = addPotion(p.id)
        ? `Inside: 35 gold and a ${p.name}. You close her eyes and climb on.`
        : 'Inside: 35 gold. Your potion belt is already full.';
      break;
    }
    case 'scout_help': {
      loseHp(6);
      const up = upgradeRandomCards(1);
      text = `She teaches you a grip trick between winces. ${up[0] || 'A card'} upgraded.`;
      break;
    }
    case 'imp_bet':
      if (G.rng.chance(0.5)) { gainGold(80); text = 'The ember was under the middle cup. The imp pays 130 gold, applauding.'; }
      else { gainGold(-50); text = 'Empty cup. The imp vanishes in a puff of smug smoke, 50 gold richer.'; }
      break;
    case 'imp_flip': gainGold(25); loseHp(5); text = 'Coins scatter; so do the imp\'s claws. +25 gold, −5 HP.'; break;
    case 'library_rare': {
      const rare = rollRewardCard(G.rng, { boss: true });
      G.deck.push(makeCard(rare));
      text = `The tablet's technique settles into your hands: ${CARD_BY_ID[rare].name} joins your deck.`;
      break;
    }
    case 'library_upgrade': {
      const up = upgradeRandomCards(2);
      text = `Hours pass like minutes. Upgraded: ${up.join(' and ') || 'nothing left to upgrade'}.`;
      break;
    }
    case 'spring_heal': heal(25); text = 'You emerge steaming and strangely refreshed. +25 HP.'; break;
    case 'spring_temper': {
      loseHp(7);
      const up = upgradeRandomCards(2);
      text = `The magma takes its tithe of skin. Upgraded: ${up.join(' and ') || 'nothing left to upgrade'}.`;
      break;
    }
    case 'chest_open': gainGold(90); loseHp(10); text = 'Gold, and teeth. Mostly gold. +90 gold, −10 HP.'; break;
    case 'chest_burn': G.maxHp += 12; heal(12); text = 'The scratching stops. Something grateful leaves you stronger: +12 max HP.'; break;
    default: break;
  }
  if (G.hp <= 0) { G.hp = 0; G.screen = 'over'; sfx('defeat'); render(); return; }
  G.event = { title: 'The Descent Continues', body: text,
    choices: [{ label: 'Continue ▸', hint: '', outcome: 'done' }] };
  G.screen = 'event';
  render();
}

// ---------- input ----------

document.addEventListener('click', (event) => {
  const el = event.target.closest('[data-action]');
  if (!el || el.disabled) return;
  const action = el.dataset.action;
  switch (action) {
    case 'start-run': G.screen = 'map'; sfx('power'); render(); break;
    case 'new-run': newRun(); G.screen = 'map'; sfx('power'); render(); break;
    case 'how-to': G.overlay = 'help'; render(); break;
    case 'deck-view': G.overlay = 'deck'; render(); break;
    case 'close-overlay': G.overlay = null; render(); break;
    case 'sound-toggle': toggleSound(); render(); break;
    case 'map-node':
      if (reachable().includes(el.dataset.id)) enterNode(el.dataset.id);
      break;
    case 'hand-card': {
      const inst = G.combat?.hand.find((c) => c.uid === Number(el.dataset.uid));
      if (inst) activateCard(inst);
      break;
    }
    case 'enemy': targetEnemy(Number(el.dataset.idx)); break;
    case 'potion': activatePotion(Number(el.dataset.slot)); break;
    case 'end-turn': endTurn(); break;
    case 'reward-card': {
      const inst = G.reward.choices.find((c) => c.uid === Number(el.dataset.uid));
      if (inst) { G.deck.push(inst); sfx('coin'); }
      toMap();
      break;
    }
    case 'reward-skip': toMap(); break;
    case 'leave-node': toMap(); break;
    case 'rest-heal': {
      const amount = Math.round(G.maxHp * 0.3) + (hasRelic('phoenix_feather') ? 15 : 0);
      heal(amount); sfx('heal'); toMap();
      break;
    }
    case 'rest-upgrade': G.overlay = 'upgrade'; render(); break;
    case 'upgrade-card': {
      const inst = G.deck.find((c) => c.uid === Number(el.dataset.uid));
      if (inst && !inst.up) { inst.up = true; sfx('power'); }
      G.overlay = null;
      toMap();
      break;
    }
    case 'shop-buy-card': {
      const offer = G.shop.cards[Number(el.dataset.i)];
      if (offer && !offer.sold && G.gold >= offer.price) {
        gainGold(-offer.price); offer.sold = true; G.deck.push(offer.inst); sfx('coin');
      }
      render(); break;
    }
    case 'shop-buy-relic': {
      const offer = G.shop.relics[Number(el.dataset.i)];
      if (offer && !offer.sold && G.gold >= offer.price) {
        gainGold(-offer.price); offer.sold = true; addRelic(offer.id); sfx('power');
      }
      render(); break;
    }
    case 'shop-buy-potion': {
      const offer = G.shop.potion;
      if (!offer.sold && G.gold >= offer.price) {
        if (addPotion(offer.id)) { gainGold(-offer.price); offer.sold = true; sfx('coin'); }
        else G.message = 'Potion belt full.';
      }
      render(); break;
    }
    case 'shop-remove':
      if (G.gold >= G.shop.removePrice) { G.overlay = 'remove'; render(); }
      break;
    case 'remove-card': {
      const i = G.deck.findIndex((c) => c.uid === Number(el.dataset.uid));
      if (i >= 0 && G.gold >= G.shop.removePrice) {
        gainGold(-G.shop.removePrice);
        G.removeCount = (G.removeCount || 0) + 1;
        G.shop.removePrice += 25;
        G.deck.splice(i, 1);
        sfx('burn');
      }
      G.overlay = null;
      render(); break;
    }
    case 'event-choice': {
      const choice = G.event.choices[Number(el.dataset.i)];
      if (!choice) break;
      if (choice.outcome === 'done') toMap();
      else resolveEvent(choice.outcome);
      break;
    }
    case 'treasure-claim': {
      if (!G.reward.claimed) {
        G.reward.claimed = true;
        if (G.reward.relic) addRelic(G.reward.relic);
        gainGold(G.reward.gold || 0);
        sfx('coin');
      }
      toMap();
      break;
    }
    default: break;
  }
});

document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape') {
    if (G.overlay) { G.overlay = null; render(); }
    else if (G.selectedCard !== null || G.selectedPotion !== null) {
      G.selectedCard = null; G.selectedPotion = null; render();
    }
    return;
  }
  if (G.screen !== 'battle' || G.overlay) return;
  if (event.key === ' ' || event.key.toLowerCase() === 'e') {
    event.preventDefault();
    endTurn();
  } else if (/^[1-9]$/.test(event.key)) {
    const inst = G.combat?.hand[Number(event.key) - 1];
    if (inst) activateCard(inst);
  }
});

// ---------- screenshot staging (?shot=...&seed=N) ----------
// Builds a real mid-run state through the same code paths as play, then
// jumps to the requested screen so screenshots show genuine game states.

function stageMidRun() {
  G.deck.push(
    makeCard('dragons_breath', true), makeCard('arc_of_sparks'), makeCard('war_chant'),
    makeCard('stone_skin', true), makeCard('venom_bloom'), makeCard('shatter'),
    makeCard('second_wind'), makeCard('ember_lash', true), makeCard('smoke_bomb'),
  );
  ['ember_heart', 'war_drum', 'gamblers_coin', 'thorn_crown'].forEach(addRelic);
  G.potions = ['fire_flask', 'healing_draught', 'energy_tonic'];
  G.gold = 214;
  G.hp = 58;
  // Walk a real path down the map so visited/reachable states are honest.
  for (let step = 0; step < 6; step++) {
    const options = reachable().map((id) => G.map.nodes.get(id));
    const pick = options.find((n) => n.type === 'elite') ||
      options.find((n) => n.type === 'battle') || options[0];
    G.pos = pick.id;
    G.visited.add(pick.id);
    G.floor = pick.floor;
  }
  G.stats.slain = 11;
  G.stats.elitesSlain = 1;
  G.stats.cardsPlayed = 47;
}

function stageBattle(kind) {
  G.floor = kind === 'boss' ? 15 : 7;
  startCombat(kind);
  const c = G.combat;
  c.turn = kind === 'boss' ? 6 : 4;
  c.energy = 3;
  c.player.block = 9;
  c.player.status.str = 2;
  c.player.status.thorns = 3;
  // A power already in play, piles with history.
  const avatar = makeCard('ember_avatar');
  c.powers.ember_avatar = { burn: 2, str: 1 };
  c.powersInPlay = [avatar];
  c.discard = c.drawPile.splice(0, 6);
  c.exhaustPile = c.drawPile.splice(0, 2);
  c.hand = [
    makeCard('meteor_brand'), makeCard('dragons_breath', true), makeCard('pyre_dance'),
    makeCard('venom_dart'), makeCard('stone_skin', true), makeCard('blood_pact'),
  ];
  // Wound and afflict the enemies so intents/statuses read at a glance.
  c.enemies.forEach((enemy, i) => {
    enemy.hp = Math.round(enemy.maxHp * (kind === 'boss' ? 0.62 : 0.68 - i * 0.14));
    if (i === 0) { enemy.status.burn = 6; enemy.status.vuln = 2; }
    if (i === 1) { enemy.status.venom = 5; enemy.status.weak = 1; enemy.block = 6; }
    if (i === 2) { enemy.status.str = 2; }
  });
  if (kind === 'battle') {
    // Guarantee a three-enemy tableau for the cover shot.
    const extras = ['cinder_hound', 'ash_imp'];
    while (c.enemies.length < 3) {
      const def = ENEMIES[extras[c.enemies.length - 1] || 'ash_imp'];
      const hp = Math.round((def.hp[0] + def.hp[1]) / 2);
      c.enemies.push({
        def, id: def.id, name: def.name, hp: Math.round(hp * 0.8), maxHp: hp, block: 0,
        status: { str: 0, dex: 0, vuln: 0, weak: 0, venom: 0, burn: 0, thorns: 0, regen: 0 },
        fresh: {}, intent: def.moves[0], moveIndex: 0, charged: false,
        usedOnce: new Set(), lastMove: null, repeat: 0, enraged: false, dead: false,
      });
    }
    c.enemies[2].status.str = 2;
    G.message = 'Block the maul, or burn them down first.';
  } else {
    G.message = 'Vexhal is charging something enormous…';
  }
  G.screen = 'battle';
}

function setupShot(shot) {
  stageMidRun();
  switch (shot) {
    case 'map': G.screen = 'map'; break;
    case 'battle': stageBattle('battle'); break;
    case 'boss': stageBattle('boss'); break;
    case 'reward':
      G.floor = 9;
      G.reward = {
        kind: 'elite', gold: 42, relic: 'soul_lantern', potion: 'swift_potion', healed: 0,
        choices: [makeCard('meteor_brand'), makeCard('ember_avatar'),
          makeCard('venom_sovereign'), makeCard('final_gambit')],
      };
      G.screen = 'reward';
      break;
    case 'shop': G.gold = 286; genShop(); G.screen = 'shop'; break;
    case 'rest': G.screen = 'rest'; break;
    case 'event': G.event = EVENTS[0]; G.screen = 'event'; break;
    case 'treasure':
      G.reward = { relic: 'obsidian_mirror', gold: 40, claimed: false };
      G.screen = 'treasure';
      break;
    case 'victory': G.floor = 15; G.screen = 'victory'; break;
    default: G.screen = 'title'; break;
  }
}

// ---------- boot ----------

newRun(params.get('seed') || undefined);
const shot = params.get('shot');
if (shot) setupShot(shot);
render();
