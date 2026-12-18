// ai.js — the Glass Warden's brain and its telegraphed intent.
// The intent is computed from the same greedy plan the Warden will roughly
// follow, so what the player reads is what they must answer: shield a big
// Strike, race a Mend, or spend freely when it only Guards.

import { cardById } from './cards.js';
import { wardenPhase } from './engine.js';

function scoreCard(state, card) {
  const w = state.warden;
  const hurt = w.maxLife - w.life;
  let score = 0;
  if (card.dmg) score += card.dmg * 2 + (card.pierce ? 3 : 0);
  if (card.drain) score += card.drain * 2 + Math.min(card.drain, hurt);
  if (card.shield) score += card.shield * (state.player.hand.length >= 4 ? 1.1 : 0.7);
  if (card.heal) score += Math.min(card.heal, hurt) * 1.8;
  if (card.draw) score += card.draw * 2;
  if (card.energy) score += 3;
  if (card.weaken) score += 2;
  // Lethal is lethal: if a card can finish the Gardener, it jumps the queue.
  const reach = (card.dmg ?? 0) + (card.drain ?? 0);
  if (reach > 0 && reach >= state.player.life + state.player.shield) score += 100;
  // And a Warden near death mends before it grandstands.
  if (w.life <= 10 && (card.heal || card.shield)) score += 8;
  return score - card.cost * 0.6;
}

// The Warden's plan for its coming turn: indices into its hand, best first,
// spending the energy it will have (next round's refill, capped like yours).
export function planWardenTurn(state) {
  const energyCap = Math.min(6, 2 + state.round + (state.turn === 'player' ? 1 : 0));
  let energy = state.turn === 'warden' ? state.warden.energy : energyCap;
  const ranked = state.warden.hand
    .map((held, index) => ({ index, card: cardById(held.id) }))
    .sort((a, b) => scoreCard(state, b.card) - scoreCard(state, a.card));
  const plan = [];
  for (const { index, card } of ranked) {
    if (card.cost <= energy && scoreCard(state, card) > 0) {
      plan.push(index);
      energy -= card.cost;
      if (card.energy) energy += card.energy;
    }
  }
  return plan;
}

// What the player sees in the intent box: one readable verb and a number.
export function wardenIntent(state) {
  const plan = planWardenTurn(state).map((i) => cardById(state.warden.hand[i].id));
  const bonus = state.wardenBonus + wardenPhase(state).bonus;
  const strike = plan.reduce((sum, c) => sum + (c.dmg ?? 0) + (c.drain ?? 0), 0)
    + plan.filter((c) => c.dmg).length * bonus;
  const mend = plan.reduce((sum, c) => sum + (c.heal ?? 0) + (c.drain ?? 0), 0);
  const guard = plan.reduce((sum, c) => sum + (c.shield ?? 0), 0);

  if (strike >= state.player.life + state.player.shield && strike > 0) {
    return { icon: '☠', text: `LETHAL ${strike}`, sub: 'shield or finish it now!', kind: 'lethal' };
  }
  if (mend >= 5 && state.warden.life <= state.warden.maxLife - 6) {
    return { icon: '✿', text: `Mend ${mend}`, sub: 'it will heal — race it', kind: 'mend' };
  }
  if (strike >= 5) return { icon: '⚔', text: `Strike ${strike}`, sub: 'damage incoming', kind: 'strike' };
  if (guard >= 6 && strike < 5) return { icon: '🛡', text: `Guard ${guard}`, sub: 'it will shield up', kind: 'guard' };
  if (strike > 0) return { icon: '⚔', text: `Strike ${strike}`, sub: 'a light blow', kind: 'strike' };
  return { icon: '◐', text: 'Watching', sub: 'it gathers glass petals', kind: 'idle' };
}
