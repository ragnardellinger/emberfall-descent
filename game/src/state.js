// state.js — the run itself: player, deck, relics, gold, and the branching
// map of the caldera (15 floors, boss at the bottom). One mutable G object
// holds everything; combat.js adds G.combat while a fight is running.

import { Rng } from './rng.js';
import { STARTER_DECK, makeCard } from './cards.js';

export const FLOORS = 15; // floor 15 is the boss
export const COLS = 7;

export let G = null;
export function setG(next) { G = next; }

export const NODE_TYPES = {
  battle: { label: 'Battle', icon: 'sword', color: '#e8eef4' },
  elite: { label: 'Elite', icon: 'skull', color: '#ff5d47' },
  rest: { label: 'Rest Site', icon: 'campfire', color: '#ffb02e' },
  shop: { label: 'Shop', icon: 'coin', color: '#ffd94d' },
  event: { label: 'Unknown', icon: 'question', color: '#b78bff' },
  treasure: { label: 'Treasure', icon: 'chest', color: '#4fe3c1' },
  boss: { label: 'Vexhal', icon: 'dragon', color: '#ff3b30' },
};

export function newRun(seedText) {
  const seed = seedText || String(Math.floor(Math.random() * 900000) + 100000);
  const rng = new Rng(seed);
  const run = {
    seed,
    rng,
    screen: 'title', // title | map | battle | reward | rest | shop | event | treasure | over | victory
    hp: 80,
    maxHp: 80,
    gold: 99,
    deck: STARTER_DECK.map((id) => makeCard(id)),
    relics: [],
    potions: [null, null, null],
    map: genMap(rng),
    pos: null, // current node id, null before floor 1 is chosen
    visited: new Set(),
    floor: 0,
    combat: null,
    reward: null,
    shop: null,
    event: null,
    overlay: null, // 'deck' | 'help' | 'remove' | 'upgrade' | null
    selectedCard: null,
    selectedPotion: null,
    message: '',
    stats: { slain: 0, cardsPlayed: 0, damageDealt: 0, damageTaken: 0, goldEarned: 0, elitesSlain: 0, turns: 0 },
    startedAt: Date.now(),
  };
  setG(run);
  return run;
}

// Build the map by walking several paths from floor 1 to the boss so every
// node shown is reachable and the road ahead always branches.
function genMap(rng) {
  const nodes = new Map(); // id -> {id, floor, col, type, next:[ids]}
  const id = (floor, col) => `${floor}:${col}`;
  const ensure = (floor, col) => {
    const key = id(floor, col);
    if (!nodes.has(key)) nodes.set(key, { id: key, floor, col, type: 'battle', next: [] });
    return nodes.get(key);
  };

  const PATHS = 6;
  for (let p = 0; p < PATHS; p++) {
    let col = rng.int(0, COLS - 1);
    for (let floor = 1; floor < FLOORS; floor++) {
      const node = ensure(floor, col);
      const nextCol = Math.max(0, Math.min(COLS - 1, col + rng.int(-1, 1)));
      if (floor + 1 < FLOORS) {
        const next = ensure(floor + 1, nextCol);
        if (!node.next.includes(next.id)) node.next.push(next.id);
      } else if (!node.next.includes('boss')) {
        node.next.push('boss');
      }
      col = nextCol;
    }
  }
  nodes.set('boss', { id: 'boss', floor: FLOORS, col: 3, type: 'boss', next: [] });

  // Assign node types with pacing rules: gentle start, treasure midway,
  // a rest before the boss, elites only once the deck can handle them.
  for (const node of nodes.values()) {
    if (node.type === 'boss') continue;
    const f = node.floor;
    if (f === 1) node.type = 'battle';
    else if (f === 8) node.type = 'treasure';
    else if (f === FLOORS - 1) node.type = 'rest';
    else {
      const roll = rng.next();
      if (f >= 6 && roll < 0.14) node.type = 'elite';
      else if (roll < 0.30) node.type = 'event';
      else if (roll < 0.42) node.type = 'rest';
      else if (roll < 0.52) node.type = 'shop';
      else node.type = 'battle';
    }
  }
  // Guarantee at least one shop and one elite on the way down.
  const mid = [...nodes.values()].filter((n) => n.floor >= 4 && n.floor <= 12);
  if (!mid.some((n) => n.type === 'shop')) rng.pick(mid).type = 'shop';
  if (!mid.some((n) => n.type === 'elite')) rng.pick(mid.filter((n) => n.floor >= 6)).type = 'elite';

  return { nodes, byFloor: groupByFloor(nodes) };
}

function groupByFloor(nodes) {
  const floors = Array.from({ length: FLOORS + 1 }, () => []);
  for (const n of nodes.values()) floors[n.floor].push(n);
  for (const list of floors) list.sort((a, b) => a.col - b.col);
  return floors;
}

// Nodes the player may move to right now.
export function reachable() {
  if (!G.pos) return G.map.byFloor[1].map((n) => n.id);
  const cur = G.map.nodes.get(G.pos);
  return cur ? cur.next.slice() : [];
}

export function hasRelic(id) { return G.relics.includes(id); }

export function gainGold(amount) {
  G.gold += amount;
  if (amount > 0) G.stats.goldEarned += amount;
}

export function heal(amount) {
  G.hp = Math.min(G.maxHp, G.hp + amount);
}

export function loseHp(amount) {
  G.hp -= amount;
  G.stats.damageTaken += amount;
}

export function addRelic(id) {
  if (!G.relics.includes(id)) G.relics.push(id);
}

export function addPotion(id) {
  const slot = G.potions.indexOf(null);
  if (slot === -1) return false;
  G.potions[slot] = id;
  return true;
}

export function score() {
  const s = G.stats;
  return Math.max(0,
    G.floor * 60 + s.slain * 15 + s.elitesSlain * 120 +
    G.deck.length * 5 + G.relics.length * 40 + G.gold +
    (G.screen === 'victory' ? 1000 + G.hp * 10 : 0));
}
