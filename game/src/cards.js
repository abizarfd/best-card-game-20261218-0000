// cards.js — the 36-card Emberfall deck: 18 original lantern spirits, two copies
// each, in four suits told apart by colour AND shape (flame, wave, leaf, star).
// Every card has an ember cost, attack, health and one readable sigil ability.

export const SUITS = {
  flame: { name: 'Flame', color: '#ff7a3c', deep: '#8f2d12', glyph: 'flame' },
  wave:  { name: 'Wave',  color: '#3fb6d9', deep: '#14506e', glyph: 'wave' },
  leaf:  { name: 'Leaf',  color: '#63c96b', deep: '#1e5c2a', glyph: 'leaf' },
  star:  { name: 'Star',  color: '#f2c94c', deep: '#7a5510', glyph: 'star' },
};

// sigil: guard = must be fought first in its lane; surge = draw a card on play;
// mend = heal your lantern-heart; pierce = excess damage spills to the heart;
// echo = copy the attack of your strongest ally; ward = survives first death at 1.
export const CARD_POOL = [
  { id:'cinder-imp',   name:'Cinder Imp',      suit:'flame', cost:1, atk:2, hp:1, sigil:'none',   text:'A spark, with opinions.' },
  { id:'ash-fox',      name:'Ash Fox',         suit:'flame', cost:2, atk:3, hp:2, sigil:'pierce', text:'Pierce: spill hits heart.' },
  { id:'kiln-golem',   name:'Kiln Golem',      suit:'flame', cost:4, atk:4, hp:6, sigil:'guard',  text:'Guard: fought first.' },
  { id:'ember-queen',  name:'Ember Queen',     suit:'flame', cost:6, atk:7, hp:6, sigil:'pierce', text:'Pierce: spill hits heart.' },
  { id:'tide-sprite',  name:'Tide Sprite',     suit:'wave',  cost:1, atk:1, hp:2, sigil:'surge',  text:'Surge: draw a card.' },
  { id:'reef-knight',  name:'Reef Knight',     suit:'wave',  cost:3, atk:3, hp:4, sigil:'guard',  text:'Guard: fought first.' },
  { id:'mist-singer',  name:'Mist Singer',     suit:'wave',  cost:3, atk:2, hp:3, sigil:'mend',   text:'Mend: heal heart 3.' },
  { id:'ninth-tide',   name:'Ninth Tide',      suit:'wave',  cost:6, atk:6, hp:8, sigil:'guard',  text:'Guard: fought first.' },
  { id:'moss-pup',     name:'Moss Pup',        suit:'leaf',  cost:1, atk:1, hp:3, sigil:'mend',   text:'Mend: heal heart 3.' },
  { id:'briar-dancer', name:'Briar Dancer',    suit:'leaf',  cost:2, atk:2, hp:3, sigil:'echo',   text:'Echo: copy best ATK.' },
  { id:'old-oak',      name:'Old Oak Keeper',  suit:'leaf',  cost:5, atk:3, hp:9, sigil:'guard',  text:'Guard: fought first.' },
  { id:'fern-witch',   name:'Fern Witch',      suit:'leaf',  cost:4, atk:4, hp:4, sigil:'surge',  text:'Surge: draw a card.' },
  { id:'comet-moth',   name:'Comet Moth',      suit:'star',  cost:2, atk:2, hp:2, sigil:'surge',  text:'Surge: draw a card.' },
  { id:'gilded-owl',   name:'Gilded Owl',      suit:'star',  cost:3, atk:3, hp:3, sigil:'echo',   text:'Echo: copy best ATK.' },
  { id:'ward-lantern', name:'Ward Lantern',    suit:'star',  cost:3, atk:2, hp:5, sigil:'ward',   text:'Ward: survives at 1.' },
  { id:'astra-serpent',name:'Astra Serpent',   suit:'star',  cost:5, atk:6, hp:5, sigil:'pierce', text:'Pierce: spill hits heart.' },
  { id:'paper-crane',  name:'Paper Crane',     suit:'wave',  cost:2, atk:2, hp:2, sigil:'echo',   text:'Echo: copy best ATK.' },
  { id:'sun-badger',   name:'Sun Badger',      suit:'flame', cost:3, atk:4, hp:3, sigil:'ward',   text:'Ward: survives at 1.' },
];

let uid = 1;
export function makeCard(def) {
  return { ...def, uid: uid++, maxHp: def.hp, warded: def.sigil === 'ward', fresh: true, shake: 0, flash: 0 };
}
export function buildDeck(rng) {
  const deck = [];
  for (const def of CARD_POOL) { deck.push(makeCard(def)); deck.push(makeCard(def)); }
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck; // 36 cards
}
export function sigilLabel(sigil) {
  return { none:'', guard:'GUARD', surge:'SURGE', mend:'MEND', pierce:'PIERCE', echo:'ECHO', ward:'WARD' }[sigil] || '';
}
