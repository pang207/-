// cards.js — the Moonpetal card pool: three sigils, eighteen named cards.
// Every card is plain data; engine.js interprets the effect fields, so a new
// card is one line here and never new rules code.
//
// Fields: id, name, sigil (sun|moon|star), cost, kind (label on the card),
// art (a glyph drawn large), text (rules as the player reads them), and any
// of: dmg, shield, heal, draw, energy, drain, weaken, pierce, echo.

export const SIGILS = {
  sun:  { glyph: '☀', label: 'Sun',  color: '#ffb347' },
  moon: { glyph: '☾', label: 'Moon', color: '#c39bff' },
  star: { glyph: '✦', label: 'Star', color: '#4fe3c1' },
};

export const CARDS = [
  // ---- Sun: direct damage, honest and loud -------------------------------
  { id: 'dawn-lance',   name: 'Dawn Lance',   sigil: 'sun',  cost: 2, kind: 'Strike', art: '➶',
    text: 'Deal 7 damage.', dmg: 7 },
  { id: 'ember-flick',  name: 'Ember Flick',  sigil: 'sun',  cost: 0, kind: 'Strike', art: '✺',
    text: 'Deal 2 damage.', dmg: 2 },
  { id: 'solar-prism',  name: 'Solar Prism',  sigil: 'sun',  cost: 3, kind: 'Strike', art: '◆',
    text: 'Deal 11 damage. Pierces shield.', dmg: 11, pierce: true },
  { id: 'gilded-thorn', name: 'Gilded Thorn', sigil: 'sun',  cost: 1, kind: 'Strike', art: '♠',
    text: 'Deal 4. Weaken: Warden −2 next hit.', dmg: 4, weaken: 2 },
  { id: 'flare-rite',   name: 'Flare Rite',   sigil: 'sun',  cost: 2, kind: 'Rite',   art: '☀',
    text: 'Deal 5. Draw a card.', dmg: 5, draw: 1 },
  { id: 'cinder-waltz', name: 'Cinder Waltz', sigil: 'sun',  cost: 1, kind: 'Strike', art: '❋',
    text: 'Deal 3 twice if chained, else 3.', dmg: 3, echo: true },

  // ---- Moon: shield, healing, patience ------------------------------------
  { id: 'petal-veil',   name: 'Petal Veil',   sigil: 'moon', cost: 1, kind: 'Guard',  art: '❀',
    text: 'Gain 6 shield.', shield: 6 },
  { id: 'moonwell',     name: 'Moonwell',     sigil: 'moon', cost: 2, kind: 'Bloom',  art: '◐',
    text: 'Heal 5. Gain 3 shield.', heal: 5, shield: 3 },
  { id: 'silver-mist',  name: 'Silver Mist',  sigil: 'moon', cost: 1, kind: 'Guard',  art: '≋',
    text: 'Gain 4 shield. Draw a card.', shield: 4, draw: 1 },
  { id: 'night-garden', name: 'Night Garden', sigil: 'moon', cost: 3, kind: 'Bloom',  art: '✿',
    text: 'Gain 10 shield. Heal 3.', shield: 10, heal: 3 },
  { id: 'quiet-root',   name: 'Quiet Root',   sigil: 'moon', cost: 0, kind: 'Guard',  art: '♣',
    text: 'Gain 3 shield.', shield: 3 },
  { id: 'lunar-thorn',  name: 'Lunar Thorn',  sigil: 'moon', cost: 2, kind: 'Drain',  art: '☽',
    text: 'Drain 4: deal 4, heal 4.', drain: 4 },

  // ---- Star: draw, energy, tricks that bend a turn -------------------------
  { id: 'spark-seed',   name: 'Spark Seed',   sigil: 'star', cost: 0, kind: 'Spark',  art: '✦',
    text: 'Gain 1 energy.', energy: 1 },
  { id: 'star-chart',   name: 'Star Chart',   sigil: 'star', cost: 1, kind: 'Trick',  art: '✧',
    text: 'Draw 2 cards.', draw: 2 },
  { id: 'comet-skip',   name: 'Comet Skip',   sigil: 'star', cost: 1, kind: 'Strike', art: '☄',
    text: 'Deal 3. Gain 1 energy.', dmg: 3, energy: 1 },
  { id: 'orbit-dance',  name: 'Orbit Dance',  sigil: 'star', cost: 2, kind: 'Trick',  art: '◎',
    text: 'Draw 2. Gain 1 energy.', draw: 2, energy: 1 },
  { id: 'nova-bloom',   name: 'Nova Bloom',   sigil: 'star', cost: 3, kind: 'Strike', art: '✹',
    text: 'Deal 8. Draw a card.', dmg: 8, draw: 1 },
  { id: 'wish-petal',   name: 'Wish Petal',   sigil: 'star', cost: 1, kind: 'Bloom',  art: '❁',
    text: 'Heal 3. Draw a card.', heal: 3, draw: 1 },
];

export const cardById = (id) => CARDS.find((c) => c.id === id);

// The player's 24-card garden deck: two copies of the staples, one of the
// finishers, so most hands can chase a Resonance without guaranteeing it.
export const PLAYER_DECK = [
  'ember-flick', 'ember-flick', 'quiet-root', 'quiet-root',
  'spark-seed', 'spark-seed', 'dawn-lance', 'dawn-lance',
  'petal-veil', 'petal-veil', 'star-chart', 'star-chart',
  'gilded-thorn', 'silver-mist', 'comet-skip', 'cinder-waltz',
  'flare-rite', 'moonwell', 'lunar-thorn', 'orbit-dance',
  'wish-petal', 'solar-prism', 'night-garden', 'nova-bloom',
];

// The Warden's glass deck: heavier strikes, a little mending, no draw tricks
// (its intent must stay readable, so its hand changes slowly).
export const WARDEN_DECK = [
  'ember-flick', 'ember-flick', 'gilded-thorn', 'gilded-thorn',
  'dawn-lance', 'dawn-lance', 'dawn-lance', 'petal-veil',
  'petal-veil', 'quiet-root', 'moonwell', 'moonwell',
  'lunar-thorn', 'flare-rite', 'comet-skip', 'cinder-waltz',
  'solar-prism', 'night-garden', 'nova-bloom', 'wish-petal',
  'silver-mist', 'spark-seed', 'star-chart', 'orbit-dance',
];
