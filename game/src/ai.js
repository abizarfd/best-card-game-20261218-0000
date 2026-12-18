// ai.js — the Keeper of the Ninth Tide: a readable opponent. His next card is
// always face-up (the "intent" lantern), he favours combo suits, guards the
// lane you threaten most, and never plays a card he cannot afford. You can
// read him, bait him, and counter him — that is the duel.
import { playCard, log } from './state.js';

export function keeperIntent(g) {
  const k = g.keeper;
  const affordable = k.hand.map((c, i) => ({ c, i })).filter(x => x.c.cost <= k.ember + 1);
  if (!affordable.length) return null;
  affordable.sort((a, b) => score(g, b.c) - score(g, a.c));
  return affordable[0].c;
}
function score(g, card) {
  let s = card.atk * 2 + card.hp - card.cost;
  if (g.keeper.playedSuits.includes(card.suit)) s += 5;      // chase Combo Sigil
  if (card.sigil === 'guard' && g.you.lanes.some(c => c && c.atk >= 4)) s += 4;
  if (card.sigil === 'mend' && g.keeper.heart <= 14) s += 5;
  if (card.sigil === 'surge' && g.keeper.hand.length <= 3) s += 3;
  return s;
}
function bestLane(g, card) {
  let best = -1, bestScore = -1e9;
  for (let lane = 0; lane < 3; lane++) {
    if (g.keeper.lanes[lane]) continue;
    const foe = g.you.lanes[lane];
    let s = g.rng() * 0.5;
    if (!foe) s += 6 + card.atk;                              // open lane = heart damage
    else if (card.atk >= foe.hp && foe.atk < card.hp) s += 9; // clean trade
    else if (card.sigil === 'guard' && foe.atk >= 4) s += 7;  // wall the threat
    else if (foe.atk >= card.hp) s -= 4;                      // avoid feeding
    if (s > bestScore) { bestScore = s; best = lane; }
  }
  return best;
}
// One Keeper action per call so main.js can animate him thinking, card by card.
export function keeperStep(g) {
  const k = g.keeper;
  const options = k.hand.map((c, i) => ({ c, i })).filter(x => x.c.cost <= k.ember);
  if (!options.length || k.lanes.every(l => l)) return false;
  options.sort((a, b) => score(g, b.c) - score(g, a.c));
  const pick = options[0];
  const lane = bestLane(g, pick.c);
  if (lane < 0) return false;
  log(g, `Keeper plays ${pick.c.name} in lane ${lane + 1}.`);
  return playCard(g, k, pick.i, lane, g.you);
}
