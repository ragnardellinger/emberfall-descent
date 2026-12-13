// combat.js — turn-based card combat: energy, draw/discard/exhaust piles,
// statuses (Strength, Dexterity, Vulnerable, Weak, Venom, Burn, Thorns,
// Regen), enemy intents and move patterns, potions, and relic hooks.
// Every action returns a list of fx events ({t:'dmg', who, amount, ...})
// that ui.js turns into damage numbers, flashes, shakes, and sounds.
// `who` is 'player' or an enemy index.

import { G, hasRelic, heal } from './state.js';
import { CARD_BY_ID, cardCost, cardValues } from './cards.js';
import { ENEMIES, encounterFor } from './enemies.js';
import { POTION_BY_ID } from './relics.js';

const blankStatus = () => ({ str: 0, dex: 0, vuln: 0, weak: 0, venom: 0, burn: 0, thorns: 0, regen: 0 });

function spawnEnemy(id, floor) {
  const def = ENEMIES[id];
  const scale = 1 + Math.max(0, floor - 5) * 0.03;
  const hp = Math.round(G.rng.int(def.hp[0], def.hp[1]) * (def.boss || def.elite ? 1 : scale));
  const enemy = {
    def, id, name: def.name, hp, maxHp: hp, block: 0,
    status: blankStatus(), fresh: {}, intent: null, moveIndex: -1,
    charged: false, usedOnce: new Set(), lastMove: null, repeat: 0,
    enraged: false, dead: false,
  };
  chooseIntent(enemy);
  return enemy;
}

export function startCombat(kind) {
  const fx = [];
  const ids = encounterFor(G.floor, G.rng, kind);
  const c = G.combat = {
    kind, turn: 1, energy: 3, maxEnergy: 3,
    drawPile: G.rng.shuffle(G.deck.slice()),
    hand: [], discard: [], exhaustPile: [], powersInPlay: [],
    enemies: ids.map((id) => spawnEnemy(id, G.floor)),
    player: { block: 0, status: blankStatus(), fresh: {} },
    powers: {}, mirrorUsed: false, over: null,
  };
  G.screen = 'battle';
  G.selectedCard = null; G.selectedPotion = null;

  // Relic openers.
  if (hasRelic('ember_heart')) gainBlock('player', 8, fx);
  if (hasRelic('war_drum')) applyStatus('player', 'str', 1, fx);
  if (hasRelic('iron_bark')) applyStatus('player', 'dex', 1, fx);
  if (hasRelic('thorn_crown')) applyStatus('player', 'thorns', 3, fx);
  if (hasRelic('venom_vial')) c.enemies.forEach((e) => applyStatus(e, 'venom', 3, fx));
  if (hasRelic('energy_crystal')) c.energy += 1;

  drawCards(5 + (hasRelic('swift_boots') ? 1 : 0), fx);
  fx.push({ t: 'banner', text: kind === 'boss' ? 'VEXHAL AWAKENS' : kind === 'elite' ? 'ELITE ENEMY' : `FLOOR ${G.floor}` });
  return fx;
}

const idx = (enemy) => G.combat.enemies.indexOf(enemy);
const whoOf = (target) => (target === 'player' ? 'player' : idx(target));
const statusOf = (target) => (target === 'player' ? G.combat.player.status : target.status);

export function applyStatus(target, key, amount, fx) {
  if (!amount) return;
  const st = statusOf(target);
  st[key] = Math.max(0, st[key] + amount);
  if ((key === 'vuln' || key === 'weak') && amount > 0) {
    (target === 'player' ? G.combat.player.fresh : target.fresh)[key] = true;
  }
  fx.push({ t: 'status', who: whoOf(target), key, amount });
}

export function gainBlock(target, amount, fx) {
  if (amount <= 0) return;
  if (target === 'player') {
    amount += G.combat.player.status.dex;
    G.combat.player.block += amount;
  } else target.block += amount;
  fx.push({ t: 'block', who: whoOf(target), amount });
  fx.push({ t: 'sfx', name: 'block' });
}

export function drawCards(n, fx) {
  const c = G.combat;
  for (let i = 0; i < n; i++) {
    if (c.hand.length >= 10) break;
    if (c.drawPile.length === 0) {
      if (c.discard.length === 0) break;
      c.drawPile = G.rng.shuffle(c.discard);
      c.discard = [];
      fx.push({ t: 'shuffle' });
    }
    c.hand.push(c.drawPile.pop());
  }
  if (n > 0) fx.push({ t: 'sfx', name: 'draw' });
}

// Damage to an enemy. opts: {kind, ignoreBlock, fromAttack}
export function damageEnemy(enemy, amount, fx, opts = {}) {
  if (enemy.dead || amount <= 0) return 0;
  let dmg = amount;
  if (!opts.ignoreBlock && enemy.status.vuln > 0) dmg = Math.floor(dmg * 1.5);
  let blocked = 0;
  if (!opts.ignoreBlock && enemy.block > 0) {
    blocked = Math.min(enemy.block, dmg);
    enemy.block -= blocked;
    dmg -= blocked;
  }
  enemy.hp -= dmg;
  G.stats.damageDealt += dmg;
  fx.push({ t: 'dmg', who: idx(enemy), amount: dmg, blocked, kind: opts.kind || 'hit' });
  fx.push({ t: 'sfx', name: dmg >= 18 ? 'bigHit' : 'hit' });
  if (dmg >= 16) fx.push({ t: 'shake', big: dmg >= 26 });

  // Thorns bite back at the attacker.
  if (opts.fromAttack && enemy.status.thorns > 0 && !enemy.dead) {
    damagePlayer(enemy.status.thorns, fx, { kind: 'thorns', ignoreBlock: false });
  }
  if (enemy.hp <= 0 && !enemy.dead) killEnemy(enemy, fx);
  else checkEnrage(enemy, fx);
  return dmg;
}

function killEnemy(enemy, fx) {
  enemy.dead = true;
  enemy.hp = 0;
  G.stats.slain++;
  fx.push({ t: 'death', who: idx(enemy) });
  fx.push({ t: 'sfx', name: 'death' });
  // Magma slimes split into two minis (room permitting).
  if (enemy.def.splits && G.combat.enemies.filter((e) => !e.dead).length < 4) {
    for (let i = 0; i < 2; i++) {
      const mini = spawnEnemy(enemy.def.splits, G.floor);
      G.combat.enemies.push(mini);
      fx.push({ t: 'summon', who: idx(mini) });
    }
  }
  if (G.combat.enemies.every((e) => e.dead)) G.combat.over = 'won';
}

function checkEnrage(enemy, fx) {
  if (enemy.def.boss && !enemy.enraged && enemy.hp <= enemy.maxHp / 2) {
    enemy.enraged = true;
    applyStatus(enemy, 'str', 2, fx);
    gainBlock(enemy, 12, fx);
    fx.push({ t: 'banner', text: 'VEXHAL ENRAGES!' });
    fx.push({ t: 'enrage', who: idx(enemy) });
    fx.push({ t: 'shake', big: true });
    fx.push({ t: 'sfx', name: 'bigHit' });
  }
}

// Damage to the player. opts: {kind, ignoreBlock, fromAttack}
export function damagePlayer(amount, fx, opts = {}) {
  const c = G.combat;
  if (amount <= 0 || c.over === 'lost') return 0;
  if (opts.fromAttack && hasRelic('obsidian_mirror') && !c.mirrorUsed) {
    c.mirrorUsed = true;
    fx.push({ t: 'dmg', who: 'player', amount: 0, blocked: amount, kind: 'mirror' });
    fx.push({ t: 'banner', text: 'The mirror shatters the blow!' });
    return 0;
  }
  let dmg = amount;
  if (!opts.ignoreBlock && c.player.status.vuln > 0) dmg = Math.floor(dmg * 1.5);
  let blocked = 0;
  if (!opts.ignoreBlock && c.player.block > 0) {
    blocked = Math.min(c.player.block, dmg);
    c.player.block -= blocked;
    dmg -= blocked;
  }
  G.hp -= dmg;
  G.stats.damageTaken += dmg;
  fx.push({ t: 'dmg', who: 'player', amount: dmg, blocked, kind: opts.kind || 'hit' });
  if (dmg > 0) fx.push({ t: 'sfx', name: 'hurt' });
  if (dmg >= 14) fx.push({ t: 'shake', big: dmg >= 22 });

  if (G.hp <= 0) {
    if (c.powers.phoenix) {
      G.hp = c.powers.phoenix.heal;
      delete c.powers.phoenix;
      c.powersInPlay = c.powersInPlay.filter((p) => p.id !== 'phoenix_rebirth');
      fx.push({ t: 'banner', text: 'THE PHOENIX RISES!' });
      fx.push({ t: 'heal', who: 'player', amount: G.hp });
      fx.push({ t: 'sfx', name: 'power' });
    } else {
      G.hp = 0;
      c.over = 'lost';
      fx.push({ t: 'death', who: 'player' });
    }
  }
  return dmg;
}

function healPlayer(amount, fx) {
  const before = G.hp;
  heal(amount);
  if (G.hp > before) {
    fx.push({ t: 'heal', who: 'player', amount: G.hp - before });
    fx.push({ t: 'sfx', name: 'heal' });
  }
}

export function canPlay(inst) {
  const c = G.combat;
  return c && !c.over && cardCost(inst) <= c.energy;
}

// Play a card from hand. targetIdx is required for target:'enemy' cards.
export function playCard(uid, targetIdx) {
  const c = G.combat;
  const fx = [];
  const handIdx = c.hand.findIndex((card) => card.uid === uid);
  if (handIdx === -1 || c.over) return fx;
  const inst = c.hand[handIdx];
  const def = CARD_BY_ID[inst.id];
  const v = cardValues(inst);
  if (cardCost(inst) > c.energy) return fx;

  const handSizeAtPlay = c.hand.length;
  c.energy -= cardCost(inst);
  c.hand.splice(handIdx, 1);
  G.stats.cardsPlayed++;
  fx.push({ t: 'sfx', name: def.type === 'power' ? 'power' : 'play' });

  const alive = () => c.enemies.filter((e) => !e.dead);
  let targets = [];
  if (def.target === 'enemy') targets = [c.enemies[targetIdx]].filter((e) => e && !e.dead);
  else if (def.target === 'all') targets = alive();
  else if (def.target === 'random') targets = alive().length ? [G.rng.pick(alive())] : [];

  // --- damage ---
  let killedTarget = false;
  if (def.type === 'attack' || v.dmg) {
    const hits = v.hits || 1;
    for (let h = 0; h < hits; h++) {
      let hitTargets = targets;
      if (def.target === 'random') hitTargets = alive().length ? [G.rng.pick(alive())] : [];
      for (const enemy of hitTargets) {
        if (v.stripBlock) enemy.block = 0;
        let dmg = (v.dmg || 0) + c.player.status.str;
        if (v.special === 'per_burn') dmg += (v.per || 0) * enemy.status.burn;
        if (v.special === 'block_as_dmg') dmg = c.player.block + (v.dmg || 0);
        if (v.special === 'vuln_bonus' && enemy.status.vuln > 0) dmg += v.bonus || 0;
        if (v.special === 'per_hand') dmg = (v.per || 0) * handSizeAtPlay;
        if (v.special === 'execute' && enemy.hp < enemy.maxHp / 2) dmg *= 2;
        if (c.player.status.weak > 0) dmg = Math.floor(dmg * 0.75);
        const wasAlive = !enemy.dead;
        damageEnemy(enemy, Math.max(0, dmg), fx, { fromAttack: true });
        if (wasAlive && enemy.dead) killedTarget = true;
        if (def.type === 'attack' && c.powers.ember_avatar && !enemy.dead) {
          applyStatus(enemy, 'burn', c.powers.ember_avatar.burn, fx);
        }
      }
    }
  }

  // --- statuses on enemies ---
  for (const enemy of targets) {
    if (enemy.dead) continue;
    if (v.venom) applyStatus(enemy, 'venom', v.venom, fx);
    if (v.burn) applyStatus(enemy, 'burn', v.burn, fx);
    if (v.vuln) applyStatus(enemy, 'vuln', v.vuln, fx);
    if (v.weak) applyStatus(enemy, 'weak', v.weak, fx);
  }
  if (v.special === 'double_venom') {
    for (const enemy of alive()) {
      if (enemy.status.venom > 0) applyStatus(enemy, 'venom', enemy.status.venom, fx);
    }
    fx.push({ t: 'sfx', name: 'venom' });
  }

  // --- self effects ---
  if (v.block) gainBlock('player', v.block, fx);
  if (v.str && def.type !== 'power') applyStatus('player', 'str', v.str, fx);
  if (v.dex) applyStatus('player', 'dex', v.dex, fx);
  if (v.thorns && def.type !== 'power') applyStatus('player', 'thorns', v.thorns, fx);
  if (v.regen) applyStatus('player', 'regen', v.regen, fx);
  if (v.heal && def.type !== 'power') healPlayer(v.heal, fx);
  if (v.selfDmg) damagePlayer(v.selfDmg, fx, { kind: 'self', ignoreBlock: true });

  const onKill = v.special === 'on_kill';
  if (v.energy && (!onKill || killedTarget)) c.energy += v.energy;
  if (v.draw && (!onKill || killedTarget)) drawCards(v.draw, fx);

  // --- powers stay in play ---
  if (def.type === 'power') {
    c.powers[v.power] = v;
    c.powersInPlay.push(inst);
    if (v.thorns) applyStatus('player', 'thorns', v.thorns, fx);
    if (hasRelic('soul_lantern')) healPlayer(2, fx);
  } else if (v.exhaust) {
    c.exhaustPile.push(inst);
  } else {
    c.discard.push(inst);
  }
  return fx;
}

export function usePotion(slot, targetIdx) {
  const c = G.combat;
  const fx = [];
  const id = G.potions[slot];
  if (!id || !c || c.over) return fx;
  const potion = POTION_BY_ID[id];
  const v = potion.fx;
  G.potions[slot] = null;
  fx.push({ t: 'sfx', name: 'power' });
  const alive = c.enemies.filter((e) => !e.dead);
  const targets = potion.target === 'all' ? alive
    : potion.target === 'enemy' ? [c.enemies[targetIdx]].filter((e) => e && !e.dead) : [];
  for (const enemy of targets) {
    if (v.dmg) damageEnemy(enemy, v.dmg, fx, { kind: 'burn' });
    if (!enemy.dead && v.burn) applyStatus(enemy, 'burn', v.burn, fx);
    if (!enemy.dead && v.venom) applyStatus(enemy, 'venom', v.venom, fx);
  }
  if (v.heal) healPlayer(v.heal, fx);
  if (v.energy) c.energy += v.energy;
  if (v.block) gainBlock('player', v.block, fx);
  if (v.str) applyStatus('player', 'str', v.str, fx);
  if (v.draw) drawCards(v.draw, fx);
  return fx;
}

// What an enemy's intent icon should show right now (live numbers).
export function intentDisplay(enemy) {
  const move = enemy.intent;
  if (!move) return { kind: 'unknown', label: '?' };
  const out = { kind: move.kind, name: move.name, hits: move.hits || 1 };
  if (move.dmg) {
    let dmg = move.dmg + enemy.status.str;
    if (enemy.status.weak > 0) dmg = Math.floor(dmg * 0.75);
    if (G.combat.player.status.vuln > 0) dmg = Math.floor(dmg * 1.5);
    out.dmg = Math.max(0, dmg);
    out.lethal = out.dmg * out.hits >= G.hp + G.combat.player.block;
  }
  if (move.block) out.block = move.block;
  if (move.str) out.str = move.str;
  const debuffs = ['weak', 'vuln', 'venom', 'burn'].filter((k) => move[k]);
  if (debuffs.length) out.debuffs = debuffs.map((k) => `${move[k]} ${k}`);
  return out;
}

function chooseIntent(enemy) {
  const moves = enemy.def.moves;
  if (enemy.charged) {
    enemy.intent = moves.find((m) => m.afterCharge) || moves[0];
    return;
  }
  const usable = moves.filter((m) => !m.afterCharge && !(m.once && enemy.usedOnce.has(m.name)));
  if (enemy.def.pattern === 'cycle') {
    enemy.moveIndex = (enemy.moveIndex + 1) % usable.length;
    enemy.intent = usable[enemy.moveIndex];
  } else {
    let pool = usable.map((m) => ({ ...m, w: m.w ?? 1 }));
    if (enemy.repeat >= 2) pool = pool.filter((m) => m.name !== enemy.lastMove);
    enemy.intent = G.rng.weighted(pool);
  }
  if (enemy.intent.name === enemy.lastMove) enemy.repeat++;
  else { enemy.lastMove = enemy.intent.name; enemy.repeat = 1; }
}

// End of player turn: hand is discarded. Enemy phase then runs stepwise so
// the UI can animate each enemy in turn.
export function beginEnemyPhase() {
  const c = G.combat;
  c.discard.push(...c.hand);
  c.hand = [];
  G.selectedCard = null;
  return [{ t: 'banner', text: 'ENEMY TURN' }, { t: 'sfx', name: 'turn' }];
}

function tickStatuses(target, fx) {
  const st = statusOf(target);
  const isPlayer = target === 'player';
  if (st.venom > 0) {
    const dmg = st.venom;
    st.venom -= 1;
    fx.push({ t: 'sfx', name: 'venom' });
    if (isPlayer) damagePlayer(dmg, fx, { kind: 'venom', ignoreBlock: true });
    else damageEnemy(target, dmg, fx, { kind: 'venom', ignoreBlock: true });
  }
  if ((isPlayer || !target.dead) && st.burn > 0) {
    const dmg = st.burn;
    st.burn = Math.floor(st.burn / 2);
    fx.push({ t: 'sfx', name: 'burn' });
    if (isPlayer) damagePlayer(dmg, fx, { kind: 'burn', ignoreBlock: true });
    else damageEnemy(target, dmg, fx, { kind: 'burn', ignoreBlock: true });
  }
  if ((isPlayer || !target.dead) && st.regen > 0) {
    const amount = st.regen;
    st.regen -= 1;
    if (isPlayer) healPlayer(amount, fx);
    else {
      target.hp = Math.min(target.maxHp, target.hp + amount);
      fx.push({ t: 'heal', who: idx(target), amount });
    }
  }
}

export function actEnemy(enemy) {
  const c = G.combat;
  const fx = [];
  if (enemy.dead || c.over) return fx;
  tickStatuses(enemy, fx);
  if (enemy.dead || c.over) return fx;

  const move = enemy.intent;
  fx.push({ t: 'act', who: idx(enemy), name: move.name });
  if (move.once) enemy.usedOnce.add(move.name);

  if (move.kind === 'charge') {
    enemy.charged = true;
    gainBlock(enemy, 6, fx);
    fx.push({ t: 'banner', text: `${enemy.name} is charging!` });
  } else if (move.kind === 'summon') {
    const aliveCount = c.enemies.filter((e) => !e.dead).length;
    let spawned = 0;
    for (let i = 0; i < (move.count || 1) && aliveCount + spawned < 4; i++) {
      const minion = spawnEnemy(move.summon, G.floor);
      c.enemies.push(minion);
      fx.push({ t: 'summon', who: idx(minion) });
      spawned++;
    }
    if (!spawned) { applyStatus(enemy, 'str', 2, fx); gainBlock(enemy, 8, fx); }
  } else {
    if (move.dmg) {
      const hits = move.hits || 1;
      for (let h = 0; h < hits; h++) {
        let dmg = move.dmg + enemy.status.str;
        if (enemy.status.weak > 0) dmg = Math.floor(dmg * 0.75);
        damagePlayer(Math.max(0, dmg), fx, { fromAttack: true });
        if (c.player.status.thorns > 0 && !enemy.dead) {
          damageEnemy(enemy, c.player.status.thorns, fx, { kind: 'thorns' });
        }
        if (c.powers.ashen_veil && !enemy.dead) {
          applyStatus(enemy, 'burn', c.powers.ashen_veil.burn, fx);
        }
        if (c.over) break;
      }
      enemy.charged = false;
    }
    if (!c.over) {
      if (move.block) gainBlock(enemy, move.block, fx);
      if (move.str) applyStatus(enemy, 'str', move.str, fx);
      if (move.regen) applyStatus(enemy, 'regen', move.regen, fx);
      if (move.thorns) applyStatus(enemy, 'thorns', move.thorns, fx);
      for (const key of ['weak', 'vuln', 'venom', 'burn']) {
        if (move[key]) applyStatus('player', key, move[key], fx);
      }
    }
  }
  if (!enemy.dead) chooseIntent(enemy);
  return fx;
}

function decayDurations(target) {
  const st = statusOf(target);
  const fresh = target === 'player' ? G.combat.player.fresh : target.fresh;
  for (const key of ['vuln', 'weak']) {
    if (st[key] > 0) {
      if (fresh[key]) fresh[key] = false;
      else st[key] -= 1;
    }
  }
}

// After every enemy has acted: decay debuffs, refresh the player.
export function finishEnemyPhase() {
  const c = G.combat;
  const fx = [];
  if (c.over) return fx;
  decayDurations('player');
  c.enemies.forEach((e) => { if (!e.dead) decayDurations(e); });

  c.turn++;
  G.stats.turns++;
  c.player.block = hasRelic('anchor_stone') ? Math.min(8, c.player.block) : 0;
  tickStatuses('player', fx);
  if (c.over) return fx;
  if (c.powers.furnace_heart) applyStatus('player', 'str', c.powers.furnace_heart.str, fx);
  if (c.powers.ember_avatar) applyStatus('player', 'str', c.powers.ember_avatar.str, fx);
  c.energy = c.maxEnergy;
  drawCards(5, fx);
  fx.push({ t: 'banner', text: `TURN ${c.turn}` });
  fx.push({ t: 'sfx', name: 'turn' });
  return fx;
}
