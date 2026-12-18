// render.js — paints the lantern-lit tide table: gradient sea, three lanes,
// big readable cards (cost orb, suit glyph by colour+shape, ATK/HP shields),
// both hearts, ember pips, the Keeper's face-up intent, log and banners.
import { SUITS, sigilLabel } from './cards.js';
import { keeperIntent } from './ai.js';

export const LANE_X = [430, 640, 850];
export const KEEPER_Y = 232, YOUR_Y = 420, CARD_W = 138, CARD_H = 176;
export const END_TURN = { x: 1010, y: 596, w: 220, h: 64 };
export function handRect(i, n) {
  const w = 112, gap = Math.min(122, 640 / Math.max(1, n));
  const x = 640 - (gap * (n - 1)) / 2 + i * gap;
  return { x: x - w / 2, y: 548, w, h: 156, cx: x };
}
export function laneRect(lane, row) {
  return { x: LANE_X[lane] - CARD_W / 2, y: (row ? YOUR_Y : KEEPER_Y) - CARD_H / 2, w: CARD_W, h: CARD_H };
}

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}
function text(ctx, s, x, y, size, color, align = 'center', weight = 700, font = 'Georgia,serif') {
  ctx.fillStyle = color; ctx.font = `${weight} ${size}px ${font}`;
  ctx.textAlign = align; ctx.textBaseline = 'middle'; ctx.fillText(s, x, y);
}
export function drawSuitGlyph(ctx, glyph, x, y, s, color) {
  ctx.save(); ctx.translate(x, y); ctx.fillStyle = color; ctx.strokeStyle = color;
  if (glyph === 'flame') {
    ctx.beginPath(); ctx.moveTo(0, -s);
    ctx.bezierCurveTo(s * .8, -s * .2, s * .55, s * .55, 0, s * .8);
    ctx.bezierCurveTo(-s * .55, s * .55, -s * .8, -s * .2, 0, -s); ctx.fill();
    ctx.fillStyle = 'rgba(180,60,10,.55)'; ctx.beginPath(); ctx.moveTo(0, -s * .25);
    ctx.bezierCurveTo(s * .42, s * .15, s * .3, s * .55, 0, s * .72);
    ctx.bezierCurveTo(-s * .3, s * .55, -s * .42, s * .15, 0, -s * .25); ctx.fill();
  } else if (glyph === 'wave') {
    ctx.lineWidth = s * .34; ctx.lineCap = 'round';
    for (const dy of [-.45, .25]) { ctx.beginPath();
      ctx.moveTo(-s, s * dy); ctx.quadraticCurveTo(-s * .4, s * (dy - .7), 0, s * dy);
      ctx.quadraticCurveTo(s * .4, s * (dy + .7), s, s * dy); ctx.stroke(); }
  } else if (glyph === 'leaf') {
    ctx.beginPath(); ctx.moveTo(0, -s);
    ctx.quadraticCurveTo(s, -s * .2, 0, s); ctx.quadraticCurveTo(-s, -s * .2, 0, -s); ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,.35)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(0, -s * .8); ctx.lineTo(0, s * .8); ctx.stroke();
  } else { // star
    ctx.beginPath();
    for (let i = 0; i < 10; i++) { const r = i % 2 ? s * .45 : s, a = -Math.PI / 2 + i * Math.PI / 5;
      ctx[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); }
    ctx.closePath(); ctx.fill();
  }
  ctx.restore();
}
function drawCard(ctx, card, x, y, w, h, opts = {}) {
  const suit = SUITS[card.suit];
  const shakeX = card.shake > 0 ? Math.sin(card.shake * 2.4) * 4 : 0;
  ctx.save(); ctx.translate(x + shakeX, y);
  if (opts.lift) ctx.translate(0, -18);
  ctx.shadowColor = 'rgba(0,0,0,.55)'; ctx.shadowBlur = 16; ctx.shadowOffsetY = 6;
  const grad = ctx.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, '#fff8e7'); grad.addColorStop(1, '#f3dfba');
  rr(ctx, 0, 0, w, h, 14); ctx.fillStyle = grad; ctx.fill();
  ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
  ctx.lineWidth = opts.selected ? 5 : 3;
  ctx.strokeStyle = opts.selected ? '#ffd166' : suit.deep; rr(ctx, 0, 0, w, h, 14); ctx.stroke();
  // art window
  const ag = ctx.createLinearGradient(0, 26, 0, h * .58);
  ag.addColorStop(0, suit.deep); ag.addColorStop(1, suit.color);
  rr(ctx, 8, 30, w - 16, h * .42, 10); ctx.fillStyle = ag; ctx.fill();
  drawSuitGlyph(ctx, suit.glyph, w / 2, 30 + h * .21, Math.min(30, w * .24), 'rgba(255,255,255,.92)');
  // name
  text(ctx, card.name, 36, 17, card.name.length > 12 ? 12 : 13.5, '#33241a', 'left');
  // cost orb
  ctx.beginPath(); ctx.arc(17, 17, 14, 0, 7); ctx.fillStyle = '#ff7a3c'; ctx.fill();
  ctx.lineWidth = 2; ctx.strokeStyle = '#7a2c0e'; ctx.stroke();
  text(ctx, String(card.cost), 17, 18, 17, '#fff');
  // sigil + rules text
  const sig = sigilLabel(card.sigil);
  if (sig) { rr(ctx, w / 2 - 34, h * .60, 68, 17, 8); ctx.fillStyle = suit.deep; ctx.fill();
             text(ctx, sig, w / 2, h * .60 + 9, 11, '#fff', 'center', 800, 'Arial'); }
  wrapText(ctx, card.text, w / 2, h * .60 + (sig ? 27 : 14), w - 26, 11.5, '#5a4030');
  if (card.combo) text(ctx, '✦ COMBO +2/+1', w / 2, h - 42, 10.5, '#b3541e', 'center', 800, 'Arial');
  // ATK sword badge + HP shield
  badge(ctx, 20, h - 20, '#c0392b', String(card.atk));
  badge(ctx, w - 20, h - 20, card.hp < card.maxHp ? '#e67e22' : '#277da1', String(card.hp));
  if (card.flash > 0) { rr(ctx, 0, 0, w, h, 14); ctx.fillStyle = 'rgba(255,60,40,.35)'; ctx.fill(); }
  if (opts.dim) { rr(ctx, 0, 0, w, h, 14); ctx.fillStyle = 'rgba(20,16,40,.45)'; ctx.fill(); }
  ctx.restore();
}
function badge(ctx, x, y, color, s) {
  ctx.beginPath(); ctx.arc(x, y, 16, 0, 7); ctx.fillStyle = color; ctx.fill();
  ctx.lineWidth = 2; ctx.strokeStyle = '#fff8e7'; ctx.stroke();
  text(ctx, s, x, y + 1, 17, '#fff', 'center', 800, 'Arial');
}
function wrapText(ctx, s, x, y, maxW, size, color) {
  ctx.font = `600 ${size}px Arial`; ctx.fillStyle = color; ctx.textAlign = 'center';
  const words = s.split(' '); let line = '', ly = y;
  for (const word of words) {
    if (ctx.measureText(line + word).width > maxW && line) { ctx.fillText(line, x, ly); ly += size + 3; line = ''; }
    line += word + ' ';
  }
  ctx.fillText(line.trim(), x, ly);
}
function wrapLeft(ctx, s, x, y, maxW, size, color) {
  ctx.font = `600 ${size}px Arial`; ctx.fillStyle = color; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  const words = s.split(' '); let line = '', ly = y;
  for (const word of words) {
    if (ctx.measureText(line + word).width > maxW && line) { ctx.fillText(line, x, ly); ly += size + 4; line = ''; }
    line += word + ' ';
  }
  ctx.fillText(line.trim(), x, ly);
}
function drawCardBack(ctx, x, y, w, h) {
  ctx.save(); ctx.translate(x, y);
  rr(ctx, 0, 0, w, h, 12); ctx.fillStyle = '#1d2a5e'; ctx.fill();
  ctx.lineWidth = 3; ctx.strokeStyle = '#f2c94c'; rr(ctx, 0, 0, w, h, 12); ctx.stroke();
  drawSuitGlyph(ctx, 'star', w / 2, h / 2 - 8, 20, '#f2c94c');
  text(ctx, 'EMBER', w / 2, h - 16, 9, '#cdd8ff', 'center', 800, 'Arial');
  ctx.restore();
}
function heart(ctx, x, y, hp, max, label, color) {
  ctx.save(); ctx.translate(x, y);
  ctx.beginPath(); ctx.moveTo(0, 26);
  ctx.bezierCurveTo(-44, -2, -30, -34, -12, -34); ctx.bezierCurveTo(-3, -34, 0, -26, 0, -20);
  ctx.bezierCurveTo(0, -26, 3, -34, 12, -34); ctx.bezierCurveTo(30, -34, 44, -2, 0, 26);
  ctx.fillStyle = color; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = '#fff3d6'; ctx.stroke();
  text(ctx, String(hp), 0, -8, 24, '#fff', 'center', 800, 'Arial');
  text(ctx, label, 0, 42, 13, '#ffe9c4', 'center', 800, 'Arial');
  rr(ctx, -52, 54, 104, 8, 4); ctx.fillStyle = 'rgba(255,255,255,.18)'; ctx.fill();
  rr(ctx, -52, 54, 104 * Math.max(0, hp / max), 8, 4); ctx.fillStyle = color; ctx.fill();
  ctx.restore();
}
function emberPips(ctx, x, y, ember, max) {
  for (let i = 0; i < max; i++) {
    drawSuitGlyph(ctx, 'flame', x + i * 26, y, 11, i < ember ? '#ffb347' : 'rgba(255,255,255,.22)');
  }
  text(ctx, `EMBER ${ember}/${max}`, x - 14, y, 14, '#ffd9a0', 'right', 800, 'Arial');
}

export function draw(ctx, g, t) {
  const W = 1280, H = 720;
  ctx.save();
  if (g.shake > 0) ctx.translate(Math.sin(t * 40) * g.shake * .6, Math.cos(t * 34) * g.shake * .4);
  const bg = ctx.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, '#141b45'); bg.addColorStop(.55, '#1d2a5e'); bg.addColorStop(1, '#0e3a4a');
  ctx.fillStyle = bg; ctx.fillRect(-20, -20, W + 40, H + 40);
  // moon, stars, tide waves, lanterns
  ctx.beginPath(); ctx.arc(1160, 84, 44, 0, 7); ctx.fillStyle = '#f7e7b8'; ctx.fill();
  ctx.beginPath(); ctx.arc(1142, 72, 40, 0, 7); ctx.fillStyle = '#141b45'; ctx.fill();
  for (let i = 0; i < 90; i++) {
    const x = (i * 173) % W, y = (i * 97) % 300;
    ctx.globalAlpha = .35 + .6 * Math.abs(Math.sin(t * 1.4 + i));
    ctx.fillStyle = '#fff'; ctx.fillRect(x, y, 2.4, 2.4);
  }
  ctx.globalAlpha = 1;
  for (let r = 0; r < 4; r++) {
    ctx.beginPath(); ctx.strokeStyle = `rgba(63,182,217,${.16 - r * .03})`; ctx.lineWidth = 3;
    for (let x = 0; x <= W; x += 16) ctx.lineTo(x, 512 + r * 46 + Math.sin(x / 90 + t * 1.6 + r) * 7);
    ctx.stroke();
  }
  for (const lx of [70, 1210]) for (let i = 0; i < 3; i++) {
    const ly = 150 + i * 150 + Math.sin(t * 1.8 + i + lx) * 6;
    const glow = ctx.createRadialGradient(lx, ly, 2, lx, ly, 56);
    glow.addColorStop(0, 'rgba(255,190,90,.85)'); glow.addColorStop(1, 'rgba(255,190,90,0)');
    ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(lx, ly, 56, 0, 7); ctx.fill();
    rr(ctx, lx - 15, ly - 22, 30, 44, 12); ctx.fillStyle = '#ffb347'; ctx.fill();
    ctx.strokeStyle = '#7a2c0e'; ctx.lineWidth = 2; rr(ctx, lx - 15, ly - 22, 30, 44, 12); ctx.stroke();
  }
  // lane slots
  for (let lane = 0; lane < 3; lane++) for (const row of [0, 1]) {
    const r = laneRect(lane, row);
    rr(ctx, r.x - 6, r.y - 6, r.w + 12, r.h + 12, 18);
    ctx.fillStyle = 'rgba(255,255,255,.07)'; ctx.fill();
    ctx.strokeStyle = g.selected >= 0 && row === 1 && !g.you.lanes[lane] ? '#ffd166' : 'rgba(255,233,196,.35)';
    ctx.lineWidth = g.selected >= 0 && row === 1 && !g.you.lanes[lane] ? 3.5 : 1.6;
    ctx.setLineDash([8, 7]); rr(ctx, r.x - 6, r.y - 6, r.w + 12, r.h + 12, 18); ctx.stroke(); ctx.setLineDash([]);
    if (!g[row ? 'you' : 'keeper'].lanes[lane])
      text(ctx, `LANE ${lane + 1}`, LANE_X[lane], row ? YOUR_Y : KEEPER_Y, 15, 'rgba(255,233,196,.5)', 'center', 800, 'Arial');
  }
  rr(ctx, 470, 314, 340, 24, 12); ctx.fillStyle = 'rgba(10,12,34,.78)'; ctx.fill();
  text(ctx, 'unopposed cards strike the heart', 640, 327, 13.5, '#cdd8ff', 'center', 700, 'Arial');
  // hearts + names
  heart(ctx, 640, 66, g.keeper.heart, g.keeper.maxHeart, 'KEEPER OF THE NINTH TIDE', '#8e44ad');
  heart(ctx, 180, 640, g.you.heart, g.you.maxHeart, 'YOUR LANTERN-HEART', '#c0392b');
  // keeper hand backs + intent
  g.keeper.hand.forEach((c, i) => drawCardBack(ctx, 330 + i * 44, 18, 58, 82));
  text(ctx, `Keeper hand ${g.keeper.hand.length} · deck ${g.keeper.deck.length}`, 330, 118, 13, '#cdd8ff', 'left', 700, 'Arial');
  const intent = keeperIntent(g);
  text(ctx, 'KEEPER INTENT', 1120, 150, 14, '#ffd9a0', 'center', 800, 'Arial');
  text(ctx, '(he shows his next card)', 1120, 170, 12, '#cdd8ff', 'center', 600, 'Arial');
  if (intent) drawCard(ctx, intent, 1062, 184, 116, 150, {});
  else text(ctx, '— none —', 1120, 250, 15, '#cdd8ff');
  emberPips(ctx, 1046, 372, g.keeper.ember, g.keeper.maxEmber);
  text(ctx, `TURN ${g.turn}`, 1120, 420, 22, '#ffe9c4', 'center', 800, 'Arial');
  text(ctx, `Your deck ${g.you.deck.length}`, 1120, 452, 14, '#cdd8ff', 'center', 700, 'Arial');
  // left panel: title, ember, log, help
  text(ctx, 'EMBERFALL DUEL', 180, 44, 27, '#ffe9c4');
  text(ctx, 'Lanterns of the Ninth Tide', 180, 72, 15, '#cdd8ff', 'center', 600);
  emberPips(ctx, 128, 116, g.you.ember, g.you.maxEmber);
  text(ctx, 'DUEL LOG', 34, 158, 14, '#ffd9a0', 'left', 800, 'Arial');
  g.log.forEach((line, i) => wrapLeft(ctx, line, 34, 186 + i * 44, 272, 13.5, i ? 'rgba(220,228,255,.75)' : '#ffffff'));
  text(ctx, 'Click a card, then a lane.', 180, 452, 14, '#ffe9c4', 'center', 700, 'Arial');
  text(ctx, 'Keys 1–7 select · Q W E lanes', 180, 476, 13, '#cdd8ff', 'center', 600, 'Arial');
  text(ctx, 'Enter = End Turn · R = restart', 180, 498, 13, '#cdd8ff', 'center', 600, 'Arial');
  text(ctx, '2nd card of a suit = COMBO +2/+1', 180, 526, 13.5, '#ffb347', 'center', 800, 'Arial');
  // board cards
  for (let lane = 0; lane < 3; lane++) {
    const b = g.keeper.lanes[lane], a = g.you.lanes[lane];
    if (b) { const r = laneRect(lane, 0); drawCard(ctx, b, r.x, r.y, r.w, r.h, {}); }
    if (a) { const r = laneRect(lane, 1); drawCard(ctx, a, r.x, r.y, r.w, r.h, {}); }
  }
  // your hand
  g.you.hand.forEach((card, i) => {
    const r = handRect(i, g.you.hand.length);
    drawCard(ctx, card, r.x, r.y, r.w, r.h, {
      selected: g.selected === i, lift: g.selected === i,
      dim: card.cost > g.you.ember || g.phase !== 'play' });
    text(ctx, String(i + 1), r.cx, 536, 13, '#ffd9a0', 'center', 800, 'Arial');
  });
  // end turn button
  const active = g.phase === 'play';
  rr(ctx, END_TURN.x, END_TURN.y, END_TURN.w, END_TURN.h, 16);
  ctx.fillStyle = active ? '#ff7a3c' : 'rgba(255,255,255,.16)'; ctx.fill();
  ctx.lineWidth = 3; ctx.strokeStyle = '#ffe9c4'; rr(ctx, END_TURN.x, END_TURN.y, END_TURN.w, END_TURN.h, 16); ctx.stroke();
  text(ctx, active ? 'END TURN  ⏎' : g.phase === 'keeper' ? 'KEEPER…' : 'COMBAT!', 1120, 629, 22, '#fff', 'center', 800, 'Arial');
  // particles + floaters + banner
  for (const p of g.particles) { ctx.globalAlpha = Math.min(1, p.life / 30);
    drawSuitGlyph(ctx, SUITS[p.suit].glyph, p.x, p.y, 7, SUITS[p.suit].color); }
  ctx.globalAlpha = 1;
  for (const f of g.floaters) text(ctx, f.text, f.x, f.y, 30, f.color, 'center', 800, 'Arial');
  if (g.bannerT > 0) {
    ctx.globalAlpha = Math.min(1, g.bannerT / 30);
    rr(ctx, 390, 300, 500, 66, 18); ctx.fillStyle = 'rgba(10,12,34,.82)'; ctx.fill();
    ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 2.5; rr(ctx, 390, 300, 500, 66, 18); ctx.stroke();
    text(ctx, g.banner, 640, 334, 30, '#ffe9c4', 'center', 800, 'Arial');
    ctx.globalAlpha = 1;
  }
  ctx.restore();
  if (g.phase === 'title') drawTitle(ctx, t);
  if (g.phase === 'win' || g.phase === 'loss') drawEnd(ctx, g, t);
}
function overlay(ctx) { ctx.fillStyle = 'rgba(8,10,30,.72)'; ctx.fillRect(0, 0, 1280, 720); }
function drawTitle(ctx, t) {
  overlay(ctx);
  for (let i = 0; i < 5; i++) drawSuitGlyph(ctx, ['flame','wave','leaf','star','flame'][i],
    440 + i * 100, 128 + Math.sin(t * 2 + i) * 8, 26, ['#ff7a3c','#3fb6d9','#63c96b','#f2c94c','#ff7a3c'][i]);
  text(ctx, 'EMBERFALL DUEL', 640, 212, 74, '#ffe9c4');
  text(ctx, 'Lanterns of the Ninth Tide', 640, 262, 30, '#cdd8ff', 'center', 600);
  const lines = [
    'Three lanes. Thirty heart. One Keeper who shows you his next card.',
    'Play lantern spirits with ember — a second card of the same suit',
    'in one turn lands as a COMBO SIGIL, +2/+1. Then both sides fight',
    'at once: unopposed cards strike the heart, Pierce spills through,',
    'Guard must be fought first, Ward refuses to die. Read his intent.',
    'Bait his guard. Chain your suits. Douse his lantern-heart to zero.',
  ];
  lines.forEach((l, i) => text(ctx, l, 640, 322 + i * 30, 20, '#e8ecff', 'center', 600, 'Arial'));
  const pulse = 1 + Math.sin(t * 3.4) * .04;
  ctx.save(); ctx.translate(640, 566); ctx.scale(pulse, pulse);
  rr(ctx, -170, -36, 340, 72, 18); ctx.fillStyle = '#ff7a3c'; ctx.fill();
  ctx.lineWidth = 3; ctx.strokeStyle = '#ffe9c4'; rr(ctx, -170, -36, 340, 72, 18); ctx.stroke();
  text(ctx, '▶  BEGIN THE DUEL', 0, 2, 27, '#fff', 'center', 800, 'Arial'); ctx.restore();
  text(ctx, 'Mouse or keys 1–7 + Q W E · Enter ends turn · 36 cards · 4 suits · 3 lanes', 640, 648, 16, '#cdd8ff', 'center', 600, 'Arial');
}
function drawEnd(ctx, g, t) {
  overlay(ctx);
  const win = g.phase === 'win';
  for (let i = 0; i < 7; i++) drawSuitGlyph(ctx, win ? 'star' : 'wave',
    340 + i * 100, 150 + Math.sin(t * 2.4 + i * 1.3) * 10, 24, win ? '#f2c94c' : '#3fb6d9');
  text(ctx, win ? '🏆  THE TIDE IS YOURS' : '🌊  THE LANTERNS GO DARK', 640, 238, 58, win ? '#ffe9a8' : '#bcd8ff');
  text(ctx, win ? `The Keeper's heart is doused on turn ${g.turn}. Your heart still burns at ${g.you.heart}.`
                : `Your lantern-heart sank on turn ${g.turn}. The Keeper keeps ${g.keeper.heart} heart.`,
       640, 298, 22, '#e8ecff', 'center', 600, 'Arial');
  text(ctx, win ? 'Combo sigils chained, intent read, guard baited — a duelist of the Ninth Tide.'
                : 'Read his intent card, save a Guard for his big lane, and chain suits for Combo Sigils.',
       640, 338, 19, '#cdd8ff', 'center', 600, 'Arial');
  heart(ctx, 520, 430, Math.max(0, g.you.heart), 30, 'YOUR HEART', '#c0392b');
  heart(ctx, 760, 430, Math.max(0, g.keeper.heart), 30, 'KEEPER HEART', '#8e44ad');
  rr(ctx, 470, 540, 340, 68, 18); ctx.fillStyle = '#ff7a3c'; ctx.fill();
  ctx.lineWidth = 3; ctx.strokeStyle = '#ffe9c4'; rr(ctx, 470, 540, 340, 68, 18); ctx.stroke();
  text(ctx, '↻  DUEL AGAIN (R)', 640, 575, 25, '#fff', 'center', 800, 'Arial');
}
