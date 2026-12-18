// main.js — wires the table together: title → duel → win/loss, mouse and
// keyboard input, the Warden's animated turn, and the ?scene= preview states
// used to photograph the game (title / table / win / loss) exactly as played.

import {
  newDuel, playPlayerCard, playWardenCard, endPlayerTurn, endWardenTurn, log,
} from './engine.js';
import { planWardenTurn } from './ai.js';
import {
  showScreen, renderTable, renderEnd, showPlayedCard, showBanner,
  floatNumber, shake,
} from './render.js';
import { startPetals } from './petals.js';
import {
  playCardSound, resonanceSound, hurtSound, shieldSound,
  winSound, lossSound, clickSound, setMuted, isMuted,
} from './audio.js';

const $ = (id) => document.getElementById(id);
const petals = startPetals($('petals'));
let state = null;
let difficulty = 'adept';
let busy = false; // true while the Warden animates its turn

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function refresh() { if (state) renderTable(state, onPlayCard); }

function applyEventFloats(events) {
  for (const e of events) {
    const portrait = e.target === state.warden ? 'warden-portrait' : 'player-portrait';
    if (e.type === 'damage' && e.lost > 0) {
      floatNumber(portrait, `-${e.lost}`, 'damage');
      shake(portrait);
      if (e.target === state.player) hurtSound();
    } else if (e.type === 'damage') {
      floatNumber(portrait, 'blocked', 'blocked');
    } else if (e.type === 'heal' && e.amount > 0) {
      floatNumber(portrait, `+${e.amount} ♥`, 'heal');
    } else if (e.type === 'shield') {
      floatNumber(portrait, `🛡 ${e.amount}`, 'shield');
      shieldSound();
    } else if (e.type === 'resonance') {
      floatNumber('warden-portrait', `✦ -${e.amount}`, 'resonance');
    }
  }
}

async function finishIfOver() {
  if (!state.over) return false;
  await sleep(900);
  renderEnd(state);
  showScreen('end');
  if (state.over === 'win') { winSound(); petals.burst(90); } else lossSound();
  return true;
}

async function onPlayCard(index, el) {
  if (busy || !state) return;
  const result = playPlayerCard(state, index);
  if (!result.ok) {
    showBanner(result.why, 'warn');
    if (el) { el.classList.remove('denied'); void el.offsetWidth; el.classList.add('denied'); }
    return;
  }
  playCardSound(result.card.sigil, result.chained);
  showPlayedCard(result.card, 'player');
  applyEventFloats(result.events);
  if (result.resonance) {
    resonanceSound();
    petals.burst(55);
    showBanner('✦ RESONANCE ✦', 'resonance');
  } else if (result.chained) {
    showBanner('🌸 Petal Chain +2', 'chain');
  }
  refresh();
  await finishIfOver();
}

async function wardenTurn() {
  busy = true;
  refresh();
  await sleep(750);
  // Re-plan after each card: draws and energy can open new plays, and the
  // plan must always index the hand as it stands right now.
  for (let guard = 0; guard < 8 && !state.over; guard++) {
    const plan = planWardenTurn(state);
    if (plan.length === 0) break;
    const result = playWardenCard(state, plan[0]);
    if (!result.ok) break;
    playCardSound(result.card.sigil, false);
    showPlayedCard(result.card, 'warden');
    applyEventFloats(result.events);
    refresh();
    await sleep(950);
  }
  busy = false;
  if (await finishIfOver()) return;
  endWardenTurn(state);
  refresh();
}

async function onEndTurn() {
  if (busy || !state || state.turn !== 'player' || state.over) return;
  clickSound();
  endPlayerTurn(state);
  await wardenTurn();
}

function startDuel(seed) {
  state = newDuel({ difficulty, seed });
  busy = false;
  showScreen('table');
  refresh();
}

// ---- title / end / help wiring -------------------------------------------
document.querySelectorAll('.diff-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    difficulty = btn.dataset.diff;
    document.querySelectorAll('.diff-btn').forEach((b) => b.classList.toggle('selected', b === btn));
    clickSound();
  });
});
$('start-btn').addEventListener('click', () => { clickSound(); startDuel(); });
$('again-btn').addEventListener('click', () => { clickSound(); startDuel(); });
$('title-btn').addEventListener('click', () => { clickSound(); showScreen('title'); });
$('restart-btn').addEventListener('click', () => { if (!busy) startDuel(); });
$('end-turn-btn').addEventListener('click', onEndTurn);

let helpReturn = 'title';
function openHelp() {
  helpReturn = state && !$('table-screen').classList.contains('hidden') ? 'table' : 'title';
  showScreen('help');
}
$('help-btn').addEventListener('click', openHelp);
$('help-close').addEventListener('click', () => showScreen(helpReturn));

function toggleSound() {
  setMuted(!isMuted());
  $('sound-btn').textContent = isMuted() ? '✕' : '♪';
  if (!isMuted()) clickSound();
}
$('sound-btn').addEventListener('click', toggleSound);

document.addEventListener('keydown', (event) => {
  const onTitle = !$('title-screen').classList.contains('hidden');
  const onEnd = !$('end-screen').classList.contains('hidden');
  const onHelp = !$('help-screen').classList.contains('hidden');
  if (event.key === 'h' || event.key === 'H') { onHelp ? showScreen(helpReturn) : openHelp(); return; }
  if (event.key === 'm' || event.key === 'M') { toggleSound(); return; }
  if (onHelp) return;
  if (onTitle && (event.key === 'Enter' || event.key === ' ')) { event.preventDefault(); startDuel(); return; }
  if (onEnd && (event.key === 'Enter' || event.key === 'r' || event.key === 'R')) { startDuel(); return; }
  if (!state || busy) return;
  if (event.key === ' ' || event.key === 'Enter') { event.preventDefault(); onEndTurn(); return; }
  const n = Number(event.key);
  if (n >= 1 && n <= 8) onPlayCard(n - 1, null);
});

// ---- preview scenes -------------------------------------------------------
// ?scene=table|title|win|loss deals a fixed, mid-duel position so the game's
// own screenshots can be taken of real renders. Normal play never uses it.
function previewScene(name) {
  if (name === 'title') { showScreen('title'); return; }
  startDuel(20261218);
  // A lively mid-duel: both hurt, a shield up, two Resonance gems lit.
  state.round = 4;
  // A hand that shows all three sigils and a real decision: chain Moon,
  // or spend the Star to complete the Resonance.
  state.player.hand = ['dawn-lance', 'petal-veil', 'comet-skip', 'moonwell', 'spark-seed', 'nova-bloom']
    .map((id, i) => ({ uid: `${id}#preview${i}`, id }));
  state.player.life = 27; state.player.shield = 6;
  state.player.energy = 3; state.player.maxEnergy = 5;
  state.warden.life = 23; state.warden.shield = 4;
  state.score = 640;
  state.sigilsThisTurn = new Set(['sun', 'moon']);
  state.lastSigil = 'moon'; state.chain = 1;
  state.stats = { damageDealt: 21, resonances: 1, cardsPlayed: 11, biggestHit: 9 };
  log(state, 'You play Petal Veil — shield 6.');
  log(state, '🌸 Petal Chain ready: another Moon blooms +2.');
  log(state, 'Play a Star to complete the Resonance!');
  refresh();
  if (name === 'win' || name === 'loss') {
    state.over = name;
    state.warden.life = name === 'win' ? 0 : 14;
    state.player.life = name === 'win' ? 19 : 0;
    state.score = name === 'win' ? 1480 : 720;
    if (name === 'loss') { state.round = 7; state.stats = { damageDealt: 31, resonances: 2, cardsPlayed: 19, biggestHit: 11 }; }
    renderEnd(state);
    showScreen('end');
    if (name === 'win') petals.burst(70);
  }
}

const scene = new URLSearchParams(location.search).get('scene');
if (scene) previewScene(scene);
else showScreen('title');
