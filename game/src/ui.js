// ui.js — renders every screen as DOM from the run state in state.js, and
// plays the fx events combat.js returns (damage numbers, particles, screen
// shake, banners). It owns no game rules: clicks become data-action
// attributes that main.js interprets.

import { G, NODE_TYPES, FLOORS, reachable, hasRelic, score } from './state.js';
import { CARD_BY_ID, RARITY, cardCost, cardName, cardText } from './cards.js';
import { RELIC_BY_ID, POTION_BY_ID } from './relics.js';
import { icon, backdrop, creatureArt, playerArt } from './art.js';
import { intentDisplay, canPlay } from './combat.js';
import { sfx, soundOn } from './audio.js';

const stage = () => document.getElementById('stage');

export const STATUS_INFO = {
  str: ['Strength', 'sword', 'good', 'Attacks deal +N damage.'],
  dex: ['Dexterity', 'shield', 'good', 'Cards grant +N Block.'],
  vuln: ['Vulnerable', 'crack', 'bad', 'Takes 50% more attack damage.'],
  weak: ['Weak', 'debuff', 'bad', 'Attacks deal 25% less damage.'],
  venom: ['Venom', 'drop', 'dot', 'Takes N damage at turn start, then Venom drops by 1. Ignores Block.'],
  burn: ['Burn', 'flame', 'dot', 'Takes N damage at turn start, then Burn halves. Ignores Block.'],
  thorns: ['Thorns', 'thorn', 'good', 'Attackers take N damage.'],
  regen: ['Regen', 'sprout', 'good', 'Heals N HP at turn start, then Regen drops by 1.'],
};

function embersHTML() {
  let spans = '';
  for (let i = 0; i < 26; i++) {
    const left = (i * 37.7) % 100;
    const size = 0.5 + ((i * 13) % 10) / 9;
    const dur = 6 + ((i * 7) % 8);
    const delay = -((i * 1.37) % 9);
    spans += `<span class="ember" style="left:${left}%;width:${size}cqh;height:${size}cqh;` +
      `animation-duration:${dur}s;animation-delay:${delay}s"></span>`;
  }
  return `<div class="embers">${spans}</div>`;
}

function hudHTML() {
  const relics = G.relics.map((id) => {
    const r = RELIC_BY_ID[id];
    return `<span class="relic-chip" title="${r.name} — ${r.text}" style="color:hsl(${r.hue} 90% 72%)">${icon(r.icon, `hsl(${r.hue} 90% 72%)`, '2.2cqh')}</span>`;
  }).join('');
  const potions = G.potions.map((id, i) => {
    if (!id) return `<span class="potion-slot" title="Empty potion slot">${icon('flask', 'rgba(255,255,255,.25)', '2.4cqh')}</span>`;
    const p = POTION_BY_ID[id];
    const sel = G.selectedPotion === i ? ' selected' : '';
    return `<button class="potion-slot full${sel}" data-action="potion" data-slot="${i}" title="${p.name} — ${p.text} (click to use)">${icon(p.icon, `hsl(${p.hue} 90% 70%)`, '2.6cqh')}</button>`;
  }).join('');
  const floorLabel = G.floor > 0 ? `Floor ${G.floor}/${FLOORS}` : 'The Caldera';
  return `<div class="hud">
    <span class="hud-item" title="Health">${icon('heartFill', '#ff6a55', '2.6cqh')}<span class="hp-num">${G.hp}/${G.maxHp}</span></span>
    <span class="hud-item" title="Gold">${icon('coin', '#ffd94d', '2.6cqh')}<span class="gold-num">${G.gold}</span></span>
    <span class="hud-item">${icon('map', '#f6d9a8', '2.6cqh')}${floorLabel}</span>
    <span class="relic-row">${relics}</span>
    <span class="spacer"></span>
    <span class="potion-row">${potions}</span>
    <button class="hud-btn" data-action="deck-view" title="View your deck">${icon('cards', '#f6d9a8', '2.2cqh')} Deck ${G.deck.length}</button>
    <button class="hud-btn" data-action="how-to" title="How to play">?</button>
    <button class="hud-btn" data-action="sound-toggle" title="Toggle sound">${soundOn() ? '♪ On' : '♪ Off'}</button>
  </div>`;
}

export function cardHTML(inst, opts = {}) {
  const def = CARD_BY_ID[inst.id];
  const rarity = RARITY[def.rarity];
  const boost = opts.boost || 0;
  const classes = ['card', opts.selected ? 'selected' : '', opts.unplayable ? 'unplayable' : '',
    opts.cantAfford ? 'cant-afford' : ''].join(' ');
  const action = opts.action ? `data-action="${opts.action}" data-uid="${inst.uid}"` : '';
  const price = opts.price !== undefined ? `<span class="price-tag">${icon('coin', '#ffd94d', '2cqh')} ${opts.price}</span>` : '';
  const key = opts.keyHint ? `<span class="card-key">${opts.keyHint}</span>` : '';
  return `<div class="${classes}" ${action} role="button" tabindex="0"
    style="--hue:${def.hue};--rarity:${rarity.color};--rot:${opts.rot || 0}deg;--lift:${opts.lift || 0}cqh;${opts.margin !== undefined ? `margin:0 ${opts.margin}cqw;` : ''}"
    title="${cardName(inst)} — ${def.type}, ${rarity.label}">
    <span class="card-cost">${cardCost(inst)}</span>
    <div class="card-name">${cardName(inst)}</div>
    <div class="card-art">${icon(def.icon, '#fff6e0', '7.5cqh', 1.5)}</div>
    <div class="card-type">${def.type}</div>
    <div class="card-text"><span>${cardText(inst, boost)}</span></div>
    <div class="card-rarity">${rarity.label}</div>${key}${price}
  </div>`;
}

function statusRowHTML(status) {
  const chips = [];
  for (const [key, [label, ic, cls, desc]] of Object.entries(STATUS_INFO)) {
    const n = status[key];
    if (!n) continue;
    const shown = (key === 'str' || key === 'dex') && n > 0 ? `+${n}` : n;
    chips.push(`<span class="status-chip ${cls}" title="${label} ${n} — ${desc.replace('N', Math.abs(n))}">` +
      `${icon(ic, 'currentColor', '1.9cqh')} ${shown}</span>`);
  }
  return `<div class="status-row">${chips.join('')}</div>`;
}

function intentHTML(enemy) {
  const it = intentDisplay(enemy);
  let main = '';
  if (it.kind === 'charge') main = `${icon('flame', '#ffb02e', '2.8cqh')} Charging!`;
  else if (it.kind === 'summon') main = `${icon('star', '#ffd94d', '2.8cqh')} Summons`;
  else if (it.dmg !== undefined) {
    main = `${icon('sword', '#ff8a6a', '2.8cqh')} ${it.dmg}${it.hits > 1 ? `×${it.hits}` : ''}`;
    if (it.debuffs) main += ` ${icon('skull', '#b78bff', '2.4cqh')}`;
  } else if (it.kind === 'defend') main = `${icon('shield', '#7ec3ee', '2.8cqh')} ${it.block || ''}`;
  else if (it.kind === 'buff') main = `${icon('buff', '#a8e063', '2.8cqh')} ${it.str ? `+${it.str} Str` : ''}`;
  else if (it.kind === 'debuff') main = `${icon('skull', '#b78bff', '2.8cqh')} ${it.debuffs ? it.debuffs.join(', ') : ''}`;
  const cls = it.lethal ? 'attack lethal' : it.kind === 'attackDebuff' ? 'attack' : it.kind;
  const tip = it.lethal ? `${it.name} — LETHAL! Block or kill it now.` : `${enemy.name} intends: ${it.name}`;
  return `<div class="intent ${cls}" title="${tip}">${main}<span class="intent-name">${it.name}</span></div>`;
}

function combatantHTML(who, art, name, hp, maxHp, block, status, extra = '') {
  const pct = Math.max(0, Math.min(1, hp / maxHp));
  return `${extra}
    ${art}
    <div class="name-plate">${name}</div>
    <div class="hp-bar"><div class="hp-fill ${who === 'player' ? 'player' : ''}" style="transform:scaleX(${pct})"></div>
      <div class="hp-text">${hp} / ${maxHp}</div></div>
    ${block > 0 ? `<div class="block-chip" title="Block — absorbs attack damage">${block}</div>` : ''}
    ${statusRowHTML(status)}`;
}

function battleHTML() {
  const c = G.combat;
  const selectedDef = G.selectedCard
    ? CARD_BY_ID[c.hand.find((x) => x.uid === G.selectedCard)?.id] : null;
  const potionTargeting = G.selectedPotion !== null &&
    POTION_BY_ID[G.potions[G.selectedPotion]]?.target === 'enemy';
  const targeting = (selectedDef && selectedDef.target === 'enemy') || potionTargeting;

  const alive = c.enemies.filter((e) => !e.dead);
  const enemyHTML = c.enemies.map((enemy, i) => {
    const slot = alive.indexOf(enemy);
    const count = Math.max(1, alive.length);
    const centerX = count === 1 ? 71 : 56 + slot * (34 / Math.max(1, count - 1)) * (count > 2 ? 0.92 : 1);
    const width = 14.5 * enemy.def.scale;
    const cls = ['combatant', 'enemy', enemy.dead ? 'dead' : '',
      targeting && !enemy.dead ? 'targetable' : '', enemy.enraged ? 'enraged' : ''].join(' ');
    return `<div class="${cls}" data-combatant="${i}" data-action="enemy" data-idx="${i}"
      style="left:calc(${centerX}% - ${width / 2}cqw);width:${width}cqw;--i:${i}">
      ${combatantHTML(i, creatureArt(enemy.def.art, enemy.def.hue), enemy.name,
        enemy.hp, enemy.maxHp, enemy.block, enemy.status,
        enemy.dead ? '' : intentHTML(enemy))}
    </div>`;
  }).join('');

  const powers = c.powersInPlay.map((inst) => {
    const def = CARD_BY_ID[inst.id];
    return `<span class="power-chip" title="${cardName(inst)} — ${cardText(inst).replace(/<[^>]+>/g, '')}">` +
      `${icon(def.icon, `hsl(${def.hue} 90% 75%)`, '2.2cqh')} ${cardName(inst)}</span>`;
  }).join('');

  const n = c.hand.length;
  const overlap = n > 7 ? -2.25 : n > 5 ? -1.65 : -1.15;
  const hand = c.hand.map((inst, i) => {
    const off = i - (n - 1) / 2;
    return cardHTML(inst, {
      margin: overlap,
      action: 'hand-card',
      rot: off * 3.6,
      lift: Math.abs(off) * 1.15,
      selected: G.selectedCard === inst.uid,
      unplayable: !canPlay(inst),
      boost: c.player.status.str,
      keyHint: i < 9 ? String(i + 1) : '',
    });
  }).join('');

  const hint = targeting ? 'Choose a target…' :
    G.selectedCard ? 'Click again to play · Esc to cancel' : (G.message || '');

  return `<div class="screen" id="battle-screen">
    ${backdrop(c.kind === 'boss' ? 'boss' : 'battle')}<div class="dim"></div>
    ${hudHTML()}
    <div class="powers-row">${powers}</div>
    <div class="combatant player-side" data-combatant="player">
      ${combatantHTML('player', playerArt(), 'Ember Knight', G.hp, G.maxHp,
        c.player.block, c.player.status)}
    </div>
    ${enemyHTML}
    <div class="combat-log">${hint}</div>
    <div class="energy-orb" title="Energy — spend it to play cards. Refills each turn.">
      <div><div class="energy-num">${c.energy}/${c.maxEnergy}</div><div class="energy-label">ENERGY</div></div>
    </div>
    <div class="pile draw" title="Draw pile — cards you will draw from"><div>
      <div class="pile-count">${c.drawPile.length}</div><div class="pile-label">DRAW</div></div></div>
    <div class="pile exhaust" title="Exhaust pile — removed for this combat"><div>
      <div class="pile-count">${c.exhaustPile.length}</div><div class="pile-label">EXHAUST</div></div></div>
    <div class="pile discard" title="Discard pile — reshuffled when the draw pile empties"><div>
      <div class="pile-count">${c.discard.length}</div><div class="pile-label">DISCARD</div></div></div>
    <button class="end-turn" data-action="end-turn" ${G.busy || c.over ? 'disabled' : ''}>End Turn ▸</button>
    <div class="hand">${hand}</div>
  </div>`;
}

function titleHTML() {
  return `<div class="screen title-screen">
    ${backdrop('boss')}<div class="dim"></div>
    <div class="title-knight">${playerArt()}</div>
    <div class="title-dragon">${creatureArt('dragon', 6)}</div>
    <div class="game-logo">Emberfall<br>Descent</div>
    <div class="game-subtitle">A Roguelike Deckbuilder</div>
    <p class="title-blurb">Descend fifteen floors into a burning caldera. Draft a deck of ember
      and venom, read every enemy's intent, and slay <b>Vexhal, Heart of the Caldera</b> —
      or become part of the ash.</p>
    <button class="big-btn" data-action="start-run">Begin the Descent</button>
    <button class="ghost-btn" data-action="how-to">How to Play</button>
    <div class="seed-line">SEED ${G.seed} · same seed, same caldera</div>
  </div>`;
}

function mapHTML() {
  const reach = new Set(reachable());
  const posOf = (node) => ({
    x: 9 + node.col * (82 / 6),
    y: 94 - (node.floor - 1) * (82 / (FLOORS - 1)),
  });
  let edges = '';
  for (const node of G.map.nodes.values()) {
    const a = posOf(node);
    for (const nextId of node.next) {
      const b = posOf(G.map.nodes.get(nextId));
      const hot = G.pos === node.id && reach.has(nextId);
      const walked = G.visited.has(node.id) && G.visited.has(nextId);
      edges += `<line x1="${a.x}%" y1="${a.y}%" x2="${b.x}%" y2="${b.y}%" ` +
        `stroke="${hot ? '#ffd94d' : walked ? '#ff8a5c' : 'rgba(246,217,168,.34)'}" ` +
        `stroke-width="${hot ? 5 : 3}" stroke-dasharray="${hot ? '0' : '7 7'}" stroke-linecap="round"/>`;
    }
  }
  const nodes = [...G.map.nodes.values()].map((node) => {
    const p = posOf(node);
    const type = NODE_TYPES[node.type];
    const cls = ['map-node', node.type === 'boss' ? 'boss-node' : '',
      G.visited.has(node.id) && G.pos !== node.id ? 'visited' : '',
      G.pos === node.id ? 'current' : '', reach.has(node.id) ? 'reachable' : ''].join(' ');
    const label = reach.has(node.id) || node.type === 'boss'
      ? `<span class="node-label">${type.label}</span>` : '';
    return `<button class="${cls}" data-action="map-node" data-id="${node.id}"
      style="left:${p.x}%;top:${p.y}%;--node-color:${type.color}"
      title="Floor ${node.floor} — ${type.label}">${icon(type.icon, type.color, node.type === 'boss' ? '6cqh' : '3.6cqh')}${label}</button>`;
  }).join('');
  const legend = Object.values(NODE_TYPES).map((t) =>
    `<div><span class="legend-dot" style="border-color:${t.color};color:${t.color}">${icon(t.icon, t.color, '2.2cqh')}</span>${t.label}</div>`).join('');
  const prompt = !G.pos ? 'Choose your first step down. Every road ends at Vexhal.'
    : 'The road ahead glows. Pick your next room — rest before the boss if you can.';
  return `<div class="screen map-screen">
    ${backdrop('battle')}<div class="dim"></div>${hudHTML()}
    <div class="map-side">
      <h1>The Caldera</h1>
      <p class="map-sub">${prompt}</p>
      <div class="legend">${legend}</div>
      <p class="map-sub" style="margin-top:2.6cqh">Floor ${Math.max(1, G.floor)} of ${FLOORS} · Seed ${G.seed}</p>
    </div>
    <div class="map-area">
      <svg class="map-svg">${edges}</svg>${nodes}
    </div>
  </div>`;
}

function lootChipsHTML(reward) {
  const chips = [];
  if (reward.gold) chips.push(`<span class="loot-chip">${icon('coin', '#ffd94d', '2.6cqh')} +${reward.gold} gold</span>`);
  if (reward.relic) {
    const r = RELIC_BY_ID[reward.relic];
    chips.push(`<span class="loot-chip" title="${r.text}">${icon(r.icon, `hsl(${r.hue} 90% 72%)`, '2.6cqh')} ${r.name}</span>`);
  }
  if (reward.potion) {
    const p = POTION_BY_ID[reward.potion];
    chips.push(`<span class="loot-chip" title="${p.text}">${icon(p.icon, `hsl(${p.hue} 90% 70%)`, '2.6cqh')} ${p.name}</span>`);
  }
  if (reward.healed) chips.push(`<span class="loot-chip">${icon('heartFill', '#ff6a55', '2.6cqh')} +${reward.healed} HP</span>`);
  return chips.length ? `<div class="reward-loot">${chips.join('')}</div>` : '';
}

function rewardHTML() {
  const r = G.reward;
  const title = r.kind === 'elite' ? 'Elite Slain!' : 'Victory!';
  return `<div class="screen">${backdrop('battle')}<div class="dim"></div>${hudHTML()}
    <div class="panel">
      <h1>${title}</h1>
      <h2>The ash settles. Claim your spoils and choose a card for your deck.</h2>
      ${lootChipsHTML(r)}
      <div class="card-grid">${r.choices.map((inst) => cardHTML(inst, { action: 'reward-card' })).join('')}</div>
      <button class="skip-btn" data-action="reward-skip">Skip card reward ▸</button>
    </div></div>`;
}

function restHTML() {
  const healAmt = Math.round(G.maxHp * 0.3) + (hasRelic('phoenix_feather') ? 15 : 0);
  const upgradable = G.deck.some((c) => !c.up);
  return `<div class="screen">${backdrop('rest')}<div class="dim"></div>${hudHTML()}
    <div class="panel">
      <h1>Rest Site</h1>
      <p class="flavor">A sheltered ledge above the lava river. The fire is small,
        the tea is mostly ash, and for once nothing is trying to kill you.</p>
      <div class="choice-row">
        <button class="choice-btn" data-action="rest-heal">
          <span class="choice-icon">${icon('campfire', '#ffb02e', '6cqh')}</span>
          <span class="choice-title">Rest</span>
          <div class="choice-hint">Heal ${healAmt} HP (30% of max${hasRelic('phoenix_feather') ? ' + Phoenix Feather' : ''})</div>
        </button>
        <button class="choice-btn" data-action="rest-upgrade" ${upgradable ? '' : 'disabled'}>
          <span class="choice-icon">${icon('maul', '#7ec3ee', '6cqh')}</span>
          <span class="choice-title">Smith</span>
          <div class="choice-hint">Upgrade a card in your deck, permanently</div>
        </button>
      </div>
      <button class="skip-btn" data-action="leave-node">Move on without resting ▸</button>
    </div></div>`;
}

function shopHTML() {
  const s = G.shop;
  const cards = s.cards.map((offer, i) => offer.sold
    ? `<div class="shop-item"><div class="sold">SOLD</div></div>`
    : `<div class="shop-item">${cardHTML(offer.inst, { cantAfford: G.gold < offer.price })}
       <button class="buy-btn" data-action="shop-buy-card" data-i="${i}" ${G.gold < offer.price ? 'disabled' : ''}>
       ${icon('coin', '#2b1404', '2cqh')} ${offer.price}</button></div>`).join('');
  const relics = s.relics.map((offer, i) => {
    const r = RELIC_BY_ID[offer.id];
    return offer.sold
      ? `<div class="shop-item"><div class="relic-offer"><div class="sold">SOLD</div></div></div>`
      : `<div class="shop-item"><div class="relic-offer">
          <div class="relic-icon">${icon(r.icon, `hsl(${r.hue} 90% 72%)`, '6cqh')}</div>
          <div class="relic-name">${r.name}</div><div class="relic-text">${r.text}</div></div>
        <button class="buy-btn" data-action="shop-buy-relic" data-i="${i}" ${G.gold < offer.price ? 'disabled' : ''}>
        ${icon('coin', '#2b1404', '2cqh')} ${offer.price}</button></div>`;
  }).join('');
  const potion = s.potion.sold
    ? `<div class="shop-item"><div class="relic-offer"><div class="sold">SOLD</div></div></div>`
    : `<div class="shop-item"><div class="relic-offer">
        <div class="relic-icon">${icon(POTION_BY_ID[s.potion.id].icon, `hsl(${POTION_BY_ID[s.potion.id].hue} 90% 70%)`, '6cqh')}</div>
        <div class="relic-name">${POTION_BY_ID[s.potion.id].name}</div>
        <div class="relic-text">${POTION_BY_ID[s.potion.id].text}</div></div>
      <button class="buy-btn" data-action="shop-buy-potion" ${G.gold < s.potion.price ? 'disabled' : ''}>
      ${icon('coin', '#2b1404', '2cqh')} ${s.potion.price}</button></div>`;
  const remove = `<div class="shop-item"><div class="relic-offer">
      <div class="relic-icon">${icon('crack', '#ff9a8a', '6cqh')}</div>
      <div class="relic-name">Card Removal</div>
      <div class="relic-text">The merchant burns one card from your deck. A thinner deck is a sharper deck.</div></div>
    <button class="buy-btn" data-action="shop-remove" ${G.gold < s.removePrice ? 'disabled' : ''}>
    ${icon('coin', '#2b1404', '2cqh')} ${s.removePrice}</button></div>`;
  return `<div class="screen">${backdrop('rest')}<div class="dim"></div>${hudHTML()}
    <div class="panel" style="width:92cqw">
      <h1>The Ash Merchant</h1>
      <h2>"Everything must go. Especially you, eventually." &nbsp;·&nbsp; You have ${G.gold} gold.</h2>
      <div class="shop-shelves">
        <div class="shop-row"><div class="card-grid small">${cards}</div></div>
        <div class="shop-row">${relics}${potion}${remove}</div>
      </div>
      <button class="skip-btn" data-action="leave-node">Leave the shop ▸</button>
    </div></div>`;
}

function eventHTML() {
  const ev = G.event;
  const choices = ev.choices.map((choice, i) => {
    const disabled = choice.needsGold && G.gold < choice.needsGold;
    return `<button class="choice-btn" data-action="event-choice" data-i="${i}" ${disabled ? 'disabled' : ''}>
      <span class="choice-title">${choice.label}</span>
      <div class="choice-hint">${choice.hint}${disabled ? ` (needs ${choice.needsGold} gold)` : ''}</div>
    </button>`;
  }).join('');
  return `<div class="screen">${backdrop('battle')}<div class="dim"></div>${hudHTML()}
    <div class="panel">
      <div style="font-size:7cqh">${icon('question', '#b78bff', '9cqh')}</div>
      <h1>${ev.title}</h1>
      <p class="flavor">${ev.body}</p>
      <div class="choice-row">${choices}</div>
    </div></div>`;
}

function treasureHTML() {
  const r = RELIC_BY_ID[G.reward.relic];
  return `<div class="screen">${backdrop('rest')}<div class="dim"></div>${hudHTML()}
    <div class="panel">
      <div style="font-size:8cqh">${icon('chest', '#4fe3c1', '11cqh')}</div>
      <h1>Treasure!</h1>
      <p class="flavor">An iron chest, miraculously un-melted. Inside, wrapped in
        fireproof silk, something that hums with old power.</p>
      ${lootChipsHTML(G.reward)}
      <p class="flavor"><b>${r.name}</b> — ${r.text}</p>
      <button class="big-btn" data-action="treasure-claim">Claim and continue ▸</button>
    </div></div>`;
}

function endHTML(won) {
  const s = G.stats;
  const mins = Math.max(1, Math.round((Date.now() - G.startedAt) / 60000));
  const stat = (num, label) => `<div><div class="stat-num">${num}</div><div class="stat-label">${label}</div></div>`;
  return `<div class="screen end-screen">${backdrop(won ? 'rest' : 'boss')}<div class="dim"></div>
    <div class="end-title ${won ? 'win' : 'lose'}">${won ? 'The Caldera Cools' : 'You Are Ash'}</div>
    <p class="title-blurb">${won
      ? 'Vexhal\'s heart cracks, and for the first time in a century the mountain sleeps. The Ember Knight climbs toward a grey, quiet dawn.'
      : `The descent claims another knight on floor ${G.floor}. The embers keep your name, for a while.`}</p>
    <div class="summary-grid">
      ${stat(G.floor, 'Floors descended')}${stat(s.slain, 'Enemies slain')}
      ${stat(s.elitesSlain, 'Elites slain')}${stat(s.cardsPlayed, 'Cards played')}
      ${stat(s.damageDealt, 'Damage dealt')}${stat(s.damageTaken, 'Damage taken')}
      ${stat(G.deck.length, 'Deck size')}${stat(`${mins}m`, 'Run time')}
    </div>
    <div class="score-line">SCORE ${score()} · SEED ${G.seed}</div>
    <button class="big-btn" data-action="new-run">Descend Again</button>
  </div>`;
}

function overlayHTML() {
  if (!G.overlay) return '';
  if (G.overlay === 'help') {
    return `<div class="overlay"><div class="panel">
      <h1>How to Play</h1>
      <div class="help-cols">
        <div><h3>The Descent</h3>
          <p>Pick a glowing room on the map and fight your way down <b>15 floors</b> to
          <b>Vexhal</b>. Elites guard relics, rest sites heal or upgrade, shops sell cards,
          and <b>?</b> rooms hold strange choices. Death ends the run.</p>
          <h3 style="margin-top:2cqh">Combat</h3>
          <p>Each turn you draw <b>5 cards</b> and refill <b>Energy</b>. Click a card, then
          click its target (or press <b>1–9</b>, then click). <b>Space / E</b> ends the turn.
          Unplayed cards are discarded; the discard pile reshuffles when the draw pile empties.</p></div>
        <div><h3>Read the Intent</h3>
          <p>The bubble above each enemy shows its next move: <b>sword + number</b> is incoming
          damage (red = lethal!), shield means it will block, skull means a debuff, flame means
          it is charging something huge. Plan your Block around it.</p>
          <h3 style="margin-top:2cqh">Statuses</h3>
          <p><b>Strength</b> adds attack damage · <b>Dexterity</b> adds Block ·
          <b>Vulnerable</b> takes +50% attack damage · <b>Weak</b> deals −25% ·
          <b>Venom</b> and <b>Burn</b> tick through Block at turn start ·
          <b>Thorns</b> punish attackers · <b>Regen</b> heals each turn.
          Hover any chip, relic, or potion for details.</p></div>
      </div>
      <button class="skip-btn" data-action="close-overlay">Back ▸</button>
    </div></div>`;
  }
  const mode = G.overlay; // deck | upgrade | remove
  const title = mode === 'deck' ? `Your Deck (${G.deck.length})`
    : mode === 'upgrade' ? 'Choose a card to upgrade' : 'Choose a card to remove';
  const sorted = G.deck.slice().sort((a, b) =>
    CARD_BY_ID[a.id].name.localeCompare(CARD_BY_ID[b.id].name));
  const cards = sorted.map((inst) => {
    const actionable = mode === 'upgrade' ? !inst.up : mode === 'remove';
    return cardHTML(inst, {
      action: actionable ? `${mode}-card` : '',
      unplayable: mode === 'upgrade' && inst.up,
    });
  }).join('');
  return `<div class="overlay"><div class="panel">
    <h1>${title}</h1>
    <div class="deck-grid card-grid small">${cards}</div>
    <button class="skip-btn" data-action="close-overlay">${mode === 'deck' ? 'Close' : 'Cancel'} ▸</button>
  </div></div>`;
}

const SCREENS = {
  title: titleHTML, map: mapHTML, battle: battleHTML, reward: rewardHTML,
  rest: restHTML, shop: shopHTML, event: eventHTML, treasure: treasureHTML,
  over: () => endHTML(false), victory: () => endHTML(true),
};

export function render() {
  const el = stage();
  const fxLayer = el.querySelector('.fx-layer');
  const embers = el.querySelector('.embers');
  el.innerHTML = (SCREENS[G.screen] || titleHTML)() + overlayHTML();
  const screen = el.querySelector('.screen');
  if (screen) {
    screen.appendChild(embers || (() => {
      const d = document.createElement('div'); d.innerHTML = embersHTML(); return d.firstChild;
    })());
    const layer = fxLayer || Object.assign(document.createElement('div'), { className: 'fx-layer' });
    screen.appendChild(layer);
  }
  const status = document.getElementById('status');
  if (status) status.textContent = `${G.screen}, HP ${G.hp} of ${G.maxHp}, floor ${G.floor}`;
}

// ---- fx playback -------------------------------------------------------

function anchorPoint(who) {
  const el = stage();
  const target = el.querySelector(`[data-combatant="${who}"]`);
  const stageRect = el.getBoundingClientRect();
  if (!target) return { x: 50, y: 40 };
  const r = target.getBoundingClientRect();
  return {
    x: ((r.left + r.width / 2 - stageRect.left) / stageRect.width) * 100,
    y: ((r.top + r.height * 0.32 - stageRect.top) / stageRect.height) * 100,
  };
}

function floatNum(who, text, cls, dx = 0) {
  const layer = stage().querySelector('.fx-layer');
  if (!layer) return;
  const p = anchorPoint(who);
  const span = document.createElement('span');
  span.className = `float-num ${cls}`;
  span.textContent = text;
  span.style.left = `${p.x + dx}%`;
  span.style.top = `${p.y}%`;
  layer.appendChild(span);
  setTimeout(() => span.remove(), 1100);
}

function particles(who, color, count = 12, spread = 9) {
  const layer = stage().querySelector('.fx-layer');
  if (!layer) return;
  const p = anchorPoint(who);
  for (let i = 0; i < count; i++) {
    const dot = document.createElement('span');
    dot.className = 'particle';
    const size = 0.5 + Math.random() * 0.9;
    dot.style.cssText = `left:${p.x}%;top:${p.y}%;width:${size}cqh;height:${size}cqh;background:${color};` +
      `--dx:${(Math.random() - 0.5) * spread}cqw;--dy:${(Math.random() - 0.7) * spread}cqh`;
    layer.appendChild(dot);
    setTimeout(() => dot.remove(), 750);
  }
}

function banner(text) {
  const layer = stage().querySelector('.fx-layer');
  if (!layer) return;
  layer.querySelectorAll('.turn-banner').forEach((b) => b.remove());
  const el = document.createElement('div');
  el.className = 'turn-banner';
  el.textContent = text;
  layer.appendChild(el);
  setTimeout(() => el.remove(), 1550);
}

// Play a list of combat fx; resolves after a beat so callers can sequence
// enemy actions one at a time.
export function playFx(fxList, beatMs = 620) {
  const screen = stage().querySelector('.screen');
  let delay = 0;
  for (const fx of fxList) {
    const at = delay;
    const run = () => {
      switch (fx.t) {
        case 'sfx': sfx(fx.name); break;
        case 'banner': banner(fx.text); break;
        case 'shake':
          if (screen) {
            screen.classList.remove('shake', 'shake-big');
            void screen.offsetWidth;
            screen.classList.add(fx.big ? 'shake-big' : 'shake');
          }
          break;
        case 'dmg': {
          if (fx.amount > 0) {
            const cls = fx.kind === 'burn' ? 'burn' : fx.kind === 'venom' ? 'venom'
              : fx.amount >= 18 ? 'dmg big' : 'dmg';
            floatNum(fx.who, `-${fx.amount}`, cls, (Math.random() - 0.5) * 3);
            particles(fx.who, fx.kind === 'venom' ? '#b6e34d' : fx.kind === 'burn' ? '#ff9a3c' : '#ffb02e',
              fx.amount >= 18 ? 20 : 11);
            const el = stage().querySelector(`[data-combatant="${fx.who}"]`);
            if (el) { el.classList.add('hit-flash'); setTimeout(() => el.classList.remove('hit-flash'), 400); }
          }
          if (fx.blocked > 0) floatNum(fx.who, `Blocked ${fx.blocked}`, 'blocked', 3.4);
          break;
        }
        case 'block': floatNum(fx.who, `+${fx.amount} Block`, 'blocked'); break;
        case 'heal': floatNum(fx.who, `+${fx.amount} HP`, 'heal'); particles(fx.who, '#a8e063', 10, 6); break;
        case 'status':
          if (fx.amount > 0 && STATUS_INFO[fx.key]) {
            floatNum(fx.who, `+${fx.amount} ${STATUS_INFO[fx.key][0]}`, 'status', (Math.random() - 0.5) * 4);
          }
          break;
        case 'death': particles(fx.who, '#ff8a5c', 30, 14); break;
        case 'summon': particles(fx.who, '#b78bff', 16, 10); break;
        case 'enrage': particles(fx.who, '#ff3b30', 34, 16); break;
        case 'act': {
          const el = stage().querySelector(`[data-combatant="${fx.who}"]`);
          if (el) { el.classList.add('acting'); setTimeout(() => el.classList.remove('acting'), 480); }
          if (fx.name) floatNum(fx.who, fx.name, 'status');
          break;
        }
        default: break;
      }
    };
    if (at === 0) run(); else setTimeout(run, at);
    if (fx.t === 'dmg' && fx.amount > 0) delay += 150;
    if (fx.t === 'banner') delay += 260;
  }
  const wait = fxList.length ? Math.max(beatMs, delay + 260) : 60;
  return new Promise((resolve) => setTimeout(resolve, wait));
}
