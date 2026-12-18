// main.js — Emberfall Duel entrypoint: input (mouse + keyboard), the turn
// flow (you play → Keeper answers card by card → simultaneous combat), and
// deterministic ?shot= states so screenshots show title, table, win and loss.
import { newGame, playCard, resolveCombat, startTurn, banner, log, checkEnd } from './state.js';
import { keeperStep } from './ai.js';
import { draw, handRect, laneRect, END_TURN } from './render.js';
import { initAudio, sfx } from './audio.js';
import { makeCard, CARD_POOL } from './cards.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
let g = newGame(Number(params.get('seed') || 7));
let keeperTimer = 0, combatTimer = 0;

function byId(id) { return makeCard(CARD_POOL.find(c => c.id === id)); }
function setupShot(kind) {
  if (kind === 'title') { g.phase = 'title'; return; }
  g.phase = 'play'; g.turn = 5;
  g.you.heart = 24; g.keeper.heart = 19;
  g.you.ember = 4; g.you.maxEmber = 5; g.keeper.ember = 5; g.keeper.maxEmber = 5;
  g.you.lanes = [byId('ash-fox'), byId('reef-knight'), null];
  g.you.lanes[0].combo = true; g.you.lanes[0].atk += 2; g.you.lanes[0].hp += 1;
  g.keeper.lanes = [byId('kiln-golem'), null, byId('comet-moth')];
  g.keeper.lanes[0].hp = 4;
  g.you.hand = [byId('ember-queen'), byId('briar-dancer'), byId('mist-singer'), byId('ward-lantern'), byId('cinder-imp')];
  g.keeper.hand = [byId('astra-serpent'), byId('tide-sprite'), byId('sun-badger'), byId('moss-pup')];
  g.selected = 1;
  log(g, 'Combo Sigil! Ash Fox arrived +2/+1.');
  log(g, 'Keeper intent: Astra Serpent is coming.');
  log(g, 'Your Reef Knight guards lane 2.');
  if (kind === 'win') { g.keeper.heart = 0; g.you.heart = 17; g.phase = 'win'; }
  if (kind === 'loss') { g.you.heart = 0; g.keeper.heart = 12; g.phase = 'loss'; }
}
if (params.get('shot')) setupShot(params.get('shot'));

function beginDuel() {
  initAudio(); sfx.combo();
  const seed = params.get('seed') ? Number(params.get('seed')) : (Date.now() % 100000);
  g = newGame(seed); g.phase = 'play';
  banner(g, 'YOUR MOVE — CHAIN A SUIT!');
  log(g, 'The Keeper shows his intent card. Read it.');
}
function endTurn() {
  if (g.phase !== 'play') return;
  initAudio(); sfx.click();
  g.selected = -1; g.phase = 'keeper'; keeperTimer = 42;
  banner(g, "KEEPER'S MOVE");
  startTurn(g, g.keeper);
}
function afterKeeper() {
  g.phase = 'combat'; combatTimer = 46;
  banner(g, '⚔  LANES CLASH!');
  sfx.hit();
}
function afterCombat() {
  if (g.phase === 'win') { sfx.win(); return; }
  if (g.phase === 'loss') { sfx.lose(); return; }
  g.turn++; g.phase = 'play';
  startTurn(g, g.you);
  banner(g, `TURN ${g.turn} — YOUR MOVE`);
  sfx.draw();
}
function tryPlayLane(lane) {
  if (g.phase !== 'play' || g.selected < 0) return;
  const card = g.you.hand[g.selected];
  const wasCombo = card && g.you.playedSuits.includes(card.suit);
  if (playCard(g, g.you, g.selected, lane, g.keeper)) {
    if (wasCombo) { sfx.combo(); banner(g, '✦ COMBO SIGIL +2/+1 ✦'); } else sfx.play();
    g.selected = -1; checkEnd(g);
  } else sfx.click();
}
function hit(r, x, y) { return x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h; }
canvas.addEventListener('pointerdown', e => {
  initAudio();
  const rect = canvas.getBoundingClientRect();
  const x = (e.clientX - rect.left) * 1280 / rect.width;
  const y = (e.clientY - rect.top) * 720 / rect.height;
  if (g.phase === 'title') { beginDuel(); return; }
  if (g.phase === 'win' || g.phase === 'loss') { beginDuel(); return; }
  if (g.phase !== 'play') return;
  if (hit(END_TURN, x, y)) { endTurn(); return; }
  for (let i = 0; i < g.you.hand.length; i++)
    if (hit(handRect(i, g.you.hand.length), x, y)) {
      g.selected = g.selected === i ? -1 : i; sfx.click(); return;
    }
  for (let lane = 0; lane < 3; lane++)
    if (hit(laneRect(lane, 1), x, y)) { tryPlayLane(lane); return; }
});
window.addEventListener('keydown', e => {
  initAudio();
  const k = e.key.toLowerCase();
  if (g.phase === 'title' && (k === 'enter' || k === ' ')) { beginDuel(); return; }
  if ((g.phase === 'win' || g.phase === 'loss') && (k === 'r' || k === 'enter')) { beginDuel(); return; }
  if (k === 'r' && g.phase === 'play') { beginDuel(); return; }
  if (g.phase !== 'play') return;
  if (k >= '1' && k <= '7') { const i = Number(k) - 1;
    if (i < g.you.hand.length) { g.selected = i; sfx.click(); } }
  else if (k === 'q') tryPlayLane(0);
  else if (k === 'w') tryPlayLane(1);
  else if (k === 'e') tryPlayLane(2);
  else if (k === 'enter') endTurn();
  else if (k === 'escape') g.selected = -1;
});

let last = performance.now();
function frame(now) {
  const t = now / 1000;
  if (g.bannerT > 0) g.bannerT--;
  if (g.shake > 0) g.shake--;
  for (const side of [g.you, g.keeper]) {
    for (const c of [...side.lanes, ...side.hand]) if (c) {
      if (c.shake > 0) c.shake--; if (c.flash > 0) c.flash--;
    }
  }
  g.particles = g.particles.filter(p => --p.life > 0);
  for (const p of g.particles) { p.x += p.vx; p.y += p.vy; p.vy += .12; }
  g.floaters = g.floaters.filter(f => --f.life > 0);
  for (const f of g.floaters) f.y -= .7;
  if (g.phase === 'keeper' && --keeperTimer <= 0) {
    if (keeperStep(g)) { sfx.play(); keeperTimer = 52; checkEnd(g); }
    else afterKeeper();
  }
  if (g.phase === 'combat' && --combatTimer <= 0) {
    resolveCombat(g);
    if (g.phase === 'combat') { g.phase = 'play'; afterCombat(); }
    else if (g.phase === 'win') sfx.win(); else if (g.phase === 'loss') sfx.lose();
  }
  draw(ctx, g, t);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
