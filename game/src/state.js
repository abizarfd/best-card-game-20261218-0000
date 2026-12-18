// state.js — Emberfall Duel rules: three lanes, growing ember, combo sigils,
// simultaneous lane combat, pierce spill, ward saves. Pure logic, no drawing.
import { buildDeck } from './cards.js';

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function newSide(rng) {
  return { heart: 30, maxHeart: 30, ember: 1, maxEmber: 1, deck: buildDeck(rng),
           hand: [], lanes: [null, null, null], playedSuits: [], fatigue: 0 };
}
export function newGame(seed = 7) {
  const rng = mulberry32(seed);
  const g = { rng, turn: 1, phase: 'title', // title | play | keeper | combat | win | loss
              you: newSide(rng), keeper: newSide(rng), log: [], selected: -1,
              banner: '', bannerT: 0, particles: [], floaters: [], shake: 0, winner: null };
  for (let i = 0; i < 4; i++) { drawCard(g, g.you); drawCard(g, g.keeper); }
  drawCard(g, g.you);
  return g;
}
export function drawCard(g, side) {
  if (side.hand.length >= 7) { log(g, 'Hand full — a card burns away.'); side.deck.pop(); return null; }
  const c = side.deck.pop();
  if (!c) { side.fatigue++; side.heart -= side.fatigue; log(g, `Deck empty! Fatigue ${side.fatigue}.`); return null; }
  side.hand.push(c); return c;
}
export function log(g, msg) { g.log.unshift(msg); g.log = g.log.slice(0, 5); }
export function banner(g, text) { g.banner = text; g.bannerT = 90; }

export function canPlay(side, card) {
  return card.cost <= side.ember && side.lanes.some(l => !l);
}
// Play hand[index] into lane. Returns true if it happened. Combo Sigil: the
// second card of a suit in one turn arrives +2/+1 — chaining suits is the skill.
export function playCard(g, side, index, lane, foe) {
  const card = side.hand[index];
  if (!card || side.lanes[lane] || card.cost > side.ember) return false;
  side.hand.splice(index, 1);
  side.ember -= card.cost;
  const combo = side.playedSuits.includes(card.suit);
  side.playedSuits.push(card.suit);
  if (combo) { card.atk += 2; card.hp += 1; card.maxHp += 1; card.combo = true;
               log(g, `Combo Sigil! ${card.name} arrives +2/+1.`); }
  side.lanes[lane] = card;
  if (card.sigil === 'surge') { drawCard(g, side); log(g, `${card.name}: Surge draws a card.`); }
  if (card.sigil === 'mend') { side.heart = Math.min(side.maxHeart, side.heart + 3);
                               log(g, `${card.name}: Mend heals the heart 3.`); }
  if (card.sigil === 'echo') {
    const best = Math.max(0, ...side.lanes.filter(c => c && c !== card).map(c => c.atk));
    if (best > card.atk) { card.atk = best; log(g, `${card.name}: Echo copies ATK ${best}.`); }
  }
  spawnBurst(g, lane, side === g.you ? 1 : 0, card.suit);
  return true;
}
export function spawnBurst(g, lane, row, suit) {
  const x = 430 + lane * 210, y = row ? 430 : 235;
  for (let i = 0; i < 18; i++) g.particles.push({
    x, y, vx: (g.rng() - .5) * 5, vy: (g.rng() - .7) * 5, life: 34 + g.rng() * 20, suit });
}
export function floater(g, x, y, text, color) {
  g.floaters.push({ x, y, text, color, life: 70 });
}

// Simultaneous combat: each lane pair trades damage; an unopposed card hits the
// heart; pierce spills excess; ward survives once at 1 health.
export function resolveCombat(g) {
  const events = [];
  for (let lane = 0; lane < 3; lane++) {
    const a = g.you.lanes[lane], b = g.keeper.lanes[lane];
    if (a && b) {
      hurt(g, b, a.atk, lane, 0, events); hurt(g, a, b.atk, lane, 1, events);
      if (a.sigil === 'pierce' && b.hp <= 0 && !b.warded) spill(g, g.keeper, a, b, events);
      if (b.sigil === 'pierce' && a.hp <= 0 && !a.warded) spill(g, g.you, b, a, events);
    } else if (a) { g.keeper.heart -= a.atk; events.push(`${a.name} strikes the Keeper's heart for ${a.atk}!`);
                    floater(g, 640, 92, `-${a.atk}`, '#ff8a5c'); g.shake = 8; }
    else if (b) { g.you.heart -= b.atk; events.push(`${b.name} strikes your heart for ${b.atk}!`);
                  floater(g, 640, 648, `-${b.atk}`, '#ff8a5c'); g.shake = 8; }
  }
  for (const side of [g.you, g.keeper]) for (let l = 0; l < 3; l++) {
    const c = side.lanes[l];
    if (c && c.hp <= 0) {
      if (c.warded) { c.hp = 1; c.warded = false; events.push(`${c.name}'s Ward flares — it survives at 1!`); }
      else { events.push(`${c.name} shatters into embers.`); side.lanes[l] = null; }
    }
  }
  events.forEach(e => log(g, e));
  checkEnd(g);
  return events;
}
function hurt(g, card, dmg, lane, row, events) {
  card.hp -= dmg; card.shake = 10; card.flash = 12;
  floater(g, 430 + lane * 210, row ? 400 : 205, `-${dmg}`, '#ffd166');
}
function spill(g, heartSide, attacker, dead, events) {
  const excess = attacker.atk + dead.hp; // dead.hp <= 0
  if (excess > 0) { heartSide.heart -= excess;
    events.push(`Pierce! ${excess} spills into the heart.`); }
}
export function checkEnd(g) {
  if (g.keeper.heart <= 0 && g.you.heart > 0) { g.phase = 'win'; g.winner = 'you'; }
  else if (g.you.heart <= 0) { g.phase = 'loss'; g.winner = 'keeper'; }
}
export function startTurn(g, side) {
  side.maxEmber = Math.min(8, side.maxEmber + 1);
  side.ember = side.maxEmber;
  side.playedSuits = [];
  drawCard(g, side);
}
