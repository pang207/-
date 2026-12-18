// engine.js — the duel rules, with no DOM in sight. main.js renders the
// state this module mutates and forwards clicks back into it, which keeps
// every rule (energy, shield, Resonance, Petal Chain, Warden phases)
// testable on its own and readable in one sitting.

import { cardById, PLAYER_DECK, WARDEN_DECK } from './cards.js';

export const DIFFICULTY = {
  sprout: { label: 'Sprout', wardenLife: 36, wardenBonus: 0 },
  adept:  { label: 'Adept',  wardenLife: 46, wardenBonus: 1 },
  master: { label: 'Master', wardenLife: 56, wardenBonus: 2 },
};

// Small seeded RNG (mulberry32): a duel can be replayed from its seed, and
// the screenshot scenes pin one so the table always deals the same hand.
export function makeRng(seed) {
  let a = seed >>> 0;
  return function rng() {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffled(ids, rng) {
  const deck = ids.map((id, i) => ({ uid: `${id}#${i}`, id }));
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}

function makeDuelist(name, life, deckIds, rng) {
  return {
    name, life, maxLife: life, shield: 0,
    deck: shuffled(deckIds, rng), hand: [], discard: [],
    energy: 0, maxEnergy: 3, weaken: 0,
  };
}

export function newDuel({ difficulty = 'adept', seed = (Math.random() * 1e9) | 0 } = {}) {
  const rng = makeRng(seed);
  const diff = DIFFICULTY[difficulty] ?? DIFFICULTY.adept;
  const state = {
    difficulty, seed, rng, round: 1, turn: 'player', over: null,
    player: makeDuelist('You', 34, PLAYER_DECK, rng),
    warden: makeDuelist('The Glass Warden', diff.wardenLife, WARDEN_DECK, rng),
    wardenBonus: diff.wardenBonus,
    sigilsThisTurn: new Set(), lastSigil: null, chain: 0,
    resonanceDone: false, score: 0,
    stats: { damageDealt: 0, resonances: 0, cardsPlayed: 0, biggestHit: 0 },
    log: [],
  };
  drawCards(state, state.player, 5);
  drawCards(state, state.warden, 5);
  startTurn(state, state.player);
  log(state, 'The Warden raises its glass hand. Your move, Gardener.');
  return state;
}

export function log(state, text) {
  state.log.push(text);
  if (state.log.length > 40) state.log.shift();
}

export function drawCards(state, who, count) {
  const drawn = [];
  for (let n = 0; n < count; n++) {
    if (who.hand.length >= 8) break;
    if (who.deck.length === 0) {
      if (who.discard.length === 0) break;
      who.deck = shuffled(who.discard.map((c) => c.id), state.rng);
      who.discard = [];
      log(state, `${who.name} reshuffles the discard into a fresh deck.`);
    }
    const card = who.deck.pop();
    who.hand.push(card);
    drawn.push(card);
  }
  return drawn;
}

export function startTurn(state, who) {
  who.shield = 0; // shield fades when its owner's turn begins
  who.maxEnergy = Math.min(6, 2 + state.round);
  who.energy = who.maxEnergy;
  if (who === state.player) {
    state.sigilsThisTurn = new Set();
    state.lastSigil = null;
    state.chain = 0;
    state.resonanceDone = false;
  }
}

// Damage goes through shield first (unless it pierces). Returns life lost.
export function dealDamage(state, target, amount, { pierce = false } = {}) {
  let left = Math.max(0, amount);
  if (!pierce && target.shield > 0) {
    const absorbed = Math.min(target.shield, left);
    target.shield -= absorbed;
    left -= absorbed;
  }
  target.life = Math.max(0, target.life - left);
  checkEnd(state);
  return left;
}

function checkEnd(state) {
  if (state.over) return;
  if (state.warden.life <= 0) state.over = 'win';
  else if (state.player.life <= 0) state.over = 'loss';
}

export function wardenPhase(state) {
  if (state.warden.life <= 8) return { name: 'Enraged Glass', bonus: 2 };
  if (state.warden.life <= 15) return { name: 'Cracked Glass', bonus: 1 };
  return { name: 'Pristine Glass', bonus: 0 };
}

// Resolve one card's effects for `actor` against `foe`. `bloom` is the
// Petal Chain bonus (+2) applied to the card's main number.
function resolveCard(state, actor, foe, card, bloom) {
  const events = [];
  const hit = (amount, opts) => {
    const lost = dealDamage(state, foe, amount, opts);
    events.push({ type: 'damage', target: foe, amount, lost });
    if (actor === state.player) {
      state.stats.damageDealt += lost;
      state.stats.biggestHit = Math.max(state.stats.biggestHit, lost);
      state.score += lost * 10;
    }
    return lost;
  };
  if (card.dmg) {
    hit(card.dmg + bloom + (actor === state.warden ? state.wardenBonus + wardenPhase(state).bonus : 0),
      { pierce: card.pierce });
    if (card.echo && bloom > 0) hit(card.dmg, {});
  }
  if (card.drain) {
    const lost = hit(card.drain + bloom, {});
    actor.life = Math.min(actor.maxLife, actor.life + lost);
    events.push({ type: 'heal', target: actor, amount: lost });
  }
  if (card.shield) { actor.shield += card.shield + bloom; events.push({ type: 'shield', target: actor, amount: card.shield + bloom }); }
  if (card.heal) {
    const healed = Math.min(card.heal + bloom, actor.maxLife - actor.life);
    actor.life += healed;
    events.push({ type: 'heal', target: actor, amount: healed });
  }
  if (card.energy) { actor.energy += card.energy; events.push({ type: 'energy', target: actor, amount: card.energy }); }
  if (card.draw) { drawCards(state, actor, card.draw); events.push({ type: 'draw', target: actor, amount: card.draw }); }
  if (card.weaken) { foe.weaken += card.weaken; events.push({ type: 'weaken', target: foe, amount: card.weaken }); }
  return events;
}

// Play hand[index] for the player. Returns {ok, events, resonance, chained}
// or {ok:false, why} — the UI shakes the card and shows `why`.
export function playPlayerCard(state, index) {
  if (state.over || state.turn !== 'player') return { ok: false, why: 'Not your turn.' };
  const held = state.player.hand[index];
  if (!held) return { ok: false, why: 'No card there.' };
  const card = cardById(held.id);
  if (card.cost > state.player.energy) return { ok: false, why: `Needs ${card.cost} energy.` };

  state.player.energy -= card.cost;
  state.player.hand.splice(index, 1);
  state.player.discard.push(held);
  state.stats.cardsPlayed++;

  const chained = state.lastSigil === card.sigil;
  state.chain = chained ? state.chain + 1 : 1;
  const bloom = chained ? 2 : 0;
  state.lastSigil = card.sigil;
  state.sigilsThisTurn.add(card.sigil);

  const events = resolveCard(state, state.player, state.warden, card, bloom);
  log(state, `You play ${card.name}${chained ? ' — Petal Chain blooms +2!' : '.'}`);

  let resonance = false;
  if (!state.resonanceDone && state.sigilsThisTurn.size === 3 && !state.over) {
    state.resonanceDone = true;
    resonance = true;
    state.stats.resonances++;
    state.score += 150;
    const lost = dealDamage(state, state.warden, 4, { pierce: true });
    state.stats.damageDealt += lost;
    drawCards(state, state.player, 1);
    events.push({ type: 'resonance', amount: lost });
    log(state, '✦ RESONANCE! Sun, Moon and Star sing: 4 piercing damage, draw a card.');
  }
  return { ok: true, card, events, resonance, chained };
}

// One Warden card, chosen by ai.js. Weaken shaves its damage once, then clears.
export function playWardenCard(state, index) {
  const held = state.warden.hand[index];
  if (!held) return { ok: false };
  const card = cardById(held.id);
  if (card.cost > state.warden.energy) return { ok: false };
  state.warden.energy -= card.cost;
  state.warden.hand.splice(index, 1);
  state.warden.discard.push(held);

  const shaved = { ...card };
  if (shaved.dmg && state.warden.weaken > 0) {
    shaved.dmg = Math.max(0, shaved.dmg - state.warden.weaken);
    log(state, `Weaken dulls the blow by ${state.warden.weaken}.`);
    state.warden.weaken = 0;
  }
  const events = resolveCard(state, state.warden, state.player, shaved, 0);
  log(state, `The Warden plays ${card.name}.`);
  return { ok: true, card, events };
}

export function endPlayerTurn(state) {
  if (state.over) return;
  state.turn = 'warden';
  startTurn(state, state.warden);
  drawCards(state, state.warden, 1);
}

export function endWardenTurn(state) {
  if (state.over) return;
  state.round++;
  state.turn = 'player';
  startTurn(state, state.player);
  drawCards(state, state.player, 2);
  const phase = wardenPhase(state);
  log(state, `Round ${state.round}. The Warden is ${phase.name}.`);
}
