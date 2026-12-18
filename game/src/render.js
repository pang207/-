// render.js — turns duel state into the table you see: portraits, life bars,
// both hands, the Resonance gems, the Warden's intent and the battle log.
// It owns no rules; main.js wires clicks back into engine.js.

import { cardById, SIGILS } from './cards.js';
import { wardenIntent } from './ai.js';
import { wardenPhase } from './engine.js';

const $ = (id) => document.getElementById(id);

export function showScreen(name) {
  for (const id of ['title-screen', 'table-screen', 'end-screen', 'help-screen']) {
    $(id).classList.toggle('hidden', id !== `${name}-screen`);
  }
}

export function cardElement(card, { playable = false, keyHint = null, faceDown = false } = {}) {
  const el = document.createElement('div');
  if (faceDown) {
    el.className = 'card face-down';
    el.innerHTML = '<div class="card-back-art">☾</div><div class="card-back-name">Moonpetal</div>';
    return el;
  }
  const sigil = SIGILS[card.sigil];
  el.className = `card sigil-${card.sigil}${playable ? ' playable' : ' unplayable'}`;
  el.title = `${card.name} — ${card.text}`;
  el.innerHTML = `
    <div class="card-cost">${card.cost}</div>
    <div class="card-sigil" style="color:${sigil.color}">${sigil.glyph}</div>
    <div class="card-name">${card.name}</div>
    <div class="card-art">${card.art}</div>
    <div class="card-kind">${sigil.label} · ${card.kind}</div>
    <div class="card-text">${card.text}</div>
    ${keyHint ? `<div class="card-key">${keyHint}</div>` : ''}`;
  return el;
}

function renderHand(state, onPlay) {
  const hand = $('player-hand');
  hand.innerHTML = '';
  state.player.hand.forEach((held, index) => {
    const card = cardById(held.id);
    const playable = state.turn === 'player' && !state.over && card.cost <= state.player.energy;
    const el = cardElement(card, { playable, keyHint: index + 1 });
    el.style.setProperty('--tilt', `${(index - (state.player.hand.length - 1) / 2) * 2.2}deg`);
    el.style.animationDelay = `${index * 60}ms`;
    el.classList.add('dealt');
    if (state.lastSigil === card.sigil && state.turn === 'player') el.classList.add('chain-ready');
    el.addEventListener('click', () => onPlay(index, el));
    hand.appendChild(el);
  });
  if (state.player.hand.length === 0) {
    hand.innerHTML = '<div class="empty-hand">Your hand is empty — end the turn to draw.</div>';
  }
}

function renderOpponentHand(state) {
  const hand = $('opp-hand');
  hand.innerHTML = '';
  state.warden.hand.forEach((held, index) => {
    const el = cardElement(cardById(held.id), { faceDown: true });
    el.style.setProperty('--tilt', `${(index - (state.warden.hand.length - 1) / 2) * -2}deg`);
    hand.appendChild(el);
  });
  const count = document.createElement('div');
  count.className = 'opp-hand-count';
  count.textContent = `${state.warden.hand.length} cards in hand`;
  hand.appendChild(count);
}

function lifeBar(fillId, who) {
  const fill = $(fillId);
  fill.style.width = `${Math.max(0, (who.life / who.maxLife) * 100)}%`;
  fill.classList.toggle('low', who.life <= who.maxLife * 0.3);
}

function shieldChip(id, who) {
  const chip = $(id);
  chip.classList.toggle('hidden', who.shield <= 0);
  chip.textContent = `🛡 ${who.shield}`;
}

export function renderTable(state, onPlay) {
  $('round-banner').textContent =
    `Round ${state.round} · ${wardenPhase(state).name}${state.turn === 'warden' ? ' · Warden acts…' : ' · Your turn'}`;
  $('score').textContent = state.score;

  $('opp-life').textContent = state.warden.life;
  $('player-life').textContent = state.player.life;
  lifeBar('opp-life-fill', state.warden);
  lifeBar('player-life-fill', state.player);
  shieldChip('opp-shield', state.warden);
  shieldChip('player-shield', state.player);
  $('warden-portrait').classList.toggle('cracked', state.warden.life <= 15);
  $('warden-portrait').classList.toggle('enraged', state.warden.life <= 8 && !state.over);

  const intent = wardenIntent(state);
  $('intent-icon').textContent = intent.icon;
  $('intent-text').textContent = intent.text;
  $('intent-sub').textContent = intent.sub;
  $('intent-box').dataset.kind = intent.kind;

  $('opp-deck').textContent = state.warden.deck.length;
  $('player-deck').textContent = state.player.deck.length;
  $('player-discard').textContent = state.player.discard.length;

  const pips = $('energy-pips');
  pips.innerHTML = '';
  for (let i = 0; i < state.player.maxEnergy; i++) {
    const pip = document.createElement('span');
    pip.className = `pip${i < state.player.energy ? ' full' : ''}`;
    pip.textContent = '✦';
    pips.appendChild(pip);
  }
  $('energy-text').textContent = `${state.player.energy}/${state.player.maxEnergy}`;

  document.querySelectorAll('.res-gem').forEach((gem) => {
    gem.classList.toggle('lit', state.sigilsThisTurn.has(gem.dataset.sigil));
  });
  $('chain-label').textContent = state.chain >= 2
    ? `🌸 Petal Chain ×${state.chain}` : (state.lastSigil ? 'chain the same sigil for +2' : '');

  $('end-turn-btn').disabled = state.turn !== 'player' || !!state.over;
  $('turn-hint').textContent = state.over
    ? 'The duel is decided.'
    : state.turn === 'warden'
      ? 'The Warden plays its hand…'
      : 'Click a glowing card (or press its number), then End Turn.';

  renderOpponentHand(state);
  renderHand(state, onPlay);

  const logEl = $('log');
  logEl.innerHTML = state.log.slice(-6).map((line) => `<li>${line}</li>`).join('');
  logEl.scrollTop = logEl.scrollHeight;
}

// A card flies to the arena slot, holds a beat, then fades to the discard.
export function showPlayedCard(card, who) {
  const slot = $('played-slot');
  slot.innerHTML = '';
  const el = cardElement(card, { playable: true });
  el.classList.add('played-card', who === 'warden' ? 'from-warden' : 'from-player');
  slot.appendChild(el);
  setTimeout(() => el.classList.add('played-fade'), 1150);
  setTimeout(() => { if (slot.contains(el)) slot.removeChild(el); }, 1500);
}

export function showBanner(text, kind = '') {
  const banner = $('banner');
  banner.textContent = text;
  banner.className = `show ${kind}`;
  clearTimeout(showBanner.timer);
  showBanner.timer = setTimeout(() => { banner.className = 'hidden'; }, 1600);
}

// Floating damage / heal numbers over a portrait.
export function floatNumber(portraitId, text, kind) {
  const host = $(portraitId);
  const el = document.createElement('div');
  el.className = `float-number ${kind}`;
  el.textContent = text;
  el.style.left = `${38 + Math.random() * 24}%`;
  host.appendChild(el);
  setTimeout(() => el.remove(), 1300);
}

export function shake(portraitId) {
  const el = $(portraitId);
  el.classList.remove('shake');
  void el.offsetWidth; // restart the animation
  el.classList.add('shake');
}

export function renderEnd(state) {
  const win = state.over === 'win';
  $('end-icon').textContent = win ? '🌸' : '💔';
  $('end-title').textContent = win ? 'The Glass Breaks — You Win!' : 'Shattered — The Warden Wins';
  $('end-text').textContent = win
    ? 'Moonpetals rain over the garden. The Warden bows, cracked and glittering.'
    : 'Your petals scatter on cold glass. The garden keeps its secret — this time.';
  const s = state.stats;
  $('end-stats').innerHTML = `
    <div><b>${state.score}</b><small>petal score</small></div>
    <div><b>${state.round}</b><small>rounds</small></div>
    <div><b>${s.damageDealt}</b><small>damage dealt</small></div>
    <div><b>${s.resonances}</b><small>resonances ✦</small></div>
    <div><b>${s.biggestHit}</b><small>biggest hit</small></div>
    <div><b>${s.cardsPlayed}</b><small>cards played</small></div>`;
}
