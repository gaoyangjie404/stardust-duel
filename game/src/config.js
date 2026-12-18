// Stardust Duel — card pool, suits and difficulty tuning.
// Four suits (Solar / Lunar / Star / Void). Playing a second card of the
// same suit in one turn triggers Resonance: +3 to its main effect.

export const SUITS = {
  solar: { icon: '☀', name: 'Solar', c1: '#ff9d3c', c2: '#c2410c', glow: '#ffd166', ink: '#fff7e6' },
  lunar: { icon: '☾', name: 'Lunar', c1: '#8b7cf6', c2: '#4c1d95', glow: '#c4b5fd', ink: '#f1efff' },
  star:  { icon: '★', name: 'Star',  c1: '#22c3d6', c2: '#155e75', glow: '#a5f3fc', ink: '#ecfeff' },
  void:  { icon: '◆', name: 'Void',  c1: '#e5488c', c2: '#701a3d', glow: '#f9a8d4', ink: '#fff0f6' },
};

// type: Attack | Guard | Skill.  Fields: cost, dmg (+hits), shield, heal,
// draw, energy, burn (damage-over-time on the foe), self (self damage).
export const CARDS = [
  // Solar — raw damage and burn
  { id: 'ember-jab',    suit: 'solar', type: 'Attack', name: 'Ember Jab',    cost: 1, dmg: 4,            text: 'Deal 4 damage.' },
  { id: 'sunblade',     suit: 'solar', type: 'Attack', name: 'Sunblade',     cost: 2, dmg: 7,            text: 'Deal 7 damage.' },
  { id: 'solar-flare',  suit: 'solar', type: 'Attack', name: 'Solar Flare',  cost: 3, dmg: 9, burn: 2,  text: 'Deal 9 damage. Burn 2.' },
  { id: 'dawn-shield',  suit: 'solar', type: 'Guard',  name: 'Dawn Shield',  cost: 1, shield: 6,         text: 'Gain 6 Shield.' },
  { id: 'radiant-mend', suit: 'solar', type: 'Skill',  name: 'Radiant Mend', cost: 2, heal: 6,           text: 'Heal 6 HP.' },
  { id: 'phoenix',      suit: 'solar', type: 'Skill',  name: 'Phoenix Dawn', cost: 4, heal: 10, draw: 1, text: 'Heal 10 HP. Draw 1.' },
  // Lunar — control, card draw, efficient guards
  { id: 'moon-dagger',  suit: 'lunar', type: 'Attack', name: 'Moon Dagger',  cost: 1, dmg: 5,            text: 'Deal 5 damage.' },
  { id: 'eclipse',      suit: 'lunar', type: 'Attack', name: 'Eclipse',      cost: 3, dmg: 8, draw: 1,  text: 'Deal 8 damage. Draw 1.' },
  { id: 'nightfall',    suit: 'lunar', type: 'Attack', name: 'Nightfall',    cost: 4, dmg: 12,           text: 'Deal 12 damage.' },
  { id: 'lunar-veil',   suit: 'lunar', type: 'Guard',  name: 'Lunar Veil',   cost: 2, shield: 9, draw: 1, text: 'Gain 9 Shield. Draw 1.' },
  { id: 'dream-ward',   suit: 'lunar', type: 'Guard',  name: 'Dream Ward',   cost: 2, shield: 5, heal: 3, text: 'Gain 5 Shield. Heal 3.' },
  { id: 'tide-recall',  suit: 'lunar', type: 'Skill',  name: 'Tide Recall',  cost: 1, draw: 2,           text: 'Draw 2 cards.' },
  // Star — tempo, energy, multi-hit
  { id: 'stardust',     suit: 'star',  type: 'Guard',  name: 'Stardust Charm', cost: 0, shield: 3,       text: 'Gain 3 Shield.' },
  { id: 'starbolt',     suit: 'star',  type: 'Attack', name: 'Starbolt',     cost: 2, dmg: 6, draw: 1,  text: 'Deal 6 damage. Draw 1.' },
  { id: 'meteor-rain',  suit: 'star',  type: 'Attack', name: 'Meteor Rain',  cost: 3, dmg: 5, hits: 2,  text: 'Deal 5 damage twice.' },
  { id: 'comet-crash',  suit: 'star',  type: 'Attack', name: 'Comet Crash',  cost: 4, dmg: 13,           text: 'Deal 13 damage.' },
  { id: 'astral-guard', suit: 'star',  type: 'Guard',  name: 'Astral Guard', cost: 2, shield: 8,         text: 'Gain 8 Shield.' },
  { id: 'nova-surge',   suit: 'star',  type: 'Skill',  name: 'Nova Surge',   cost: 1, energy: 2, draw: 1, text: 'Gain 2 Energy. Draw 1.' },
  // Void — high risk, high reward
  { id: 'void-spike',   suit: 'void',  type: 'Attack', name: 'Void Spike',   cost: 2, dmg: 8, self: 1,  text: 'Deal 8 damage. Take 1.' },
  { id: 'soul-drain',   suit: 'void',  type: 'Attack', name: 'Soul Drain',   cost: 3, dmg: 6, heal: 4,  text: 'Deal 6 damage. Heal 4.' },
  { id: 'abyss-nova',   suit: 'void',  type: 'Attack', name: 'Abyss Nova',   cost: 5, dmg: 16,           text: 'Deal 16 damage.' },
  { id: 'entropy',      suit: 'void',  type: 'Skill',  name: 'Entropy',      cost: 2, burn: 4,           text: 'Burn 4 (ticks each turn).' },
  { id: 'rift-armor',   suit: 'void',  type: 'Guard',  name: 'Rift Armor',   cost: 3, shield: 12,        text: 'Gain 12 Shield.' },
  { id: 'dark-pact',    suit: 'void',  type: 'Skill',  name: 'Dark Pact',    cost: 1, draw: 3, self: 2, text: 'Draw 3 cards. Take 2.' },
];

export const CARD_BY_ID = Object.fromEntries(CARDS.map((c) => [c.id, c]));

// 30-card deck recipe (id -> copies). Both duelists draw from the same pool;
// the Archmage swaps in heavier cards.
export const DECK_RECIPE = {
  'ember-jab': 2, 'sunblade': 2, 'solar-flare': 1, 'dawn-shield': 2,
  'radiant-mend': 1, 'moon-dagger': 2, 'eclipse': 1, 'lunar-veil': 2,
  'dream-ward': 1, 'tide-recall': 1, 'stardust': 2, 'starbolt': 2,
  'meteor-rain': 1, 'astral-guard': 2, 'nova-surge': 1, 'void-spike': 2,
  'soul-drain': 1, 'entropy': 1, 'rift-armor': 1, 'dark-pact': 1,
  'nightfall': 1,
};
export const ARCHMAGE_SWAPS = { 'phoenix': 1, 'comet-crash': 1, 'abyss-nova': 1 };

export const DIFFICULTIES = [
  { id: 'novice',   name: 'Novice',   foeHp: 34, foeShield: 0, smart: 0.55, scoreMul: 1,   blurb: 'Nyx holds back · 34 HP' },
  { id: 'adept',    name: 'Adept',    foeHp: 42, foeShield: 0, smart: 0.92, scoreMul: 1.5, blurb: 'A fair duel · 42 HP' },
  { id: 'archmage', name: 'Archmage', foeHp: 50, foeShield: 5, smart: 1,    scoreMul: 2.5, blurb: 'Nyx unleashed · 50 HP + Shield' },
];

export const RULES = {
  playerHp: 40,
  startHand: 5,
  drawPerTurn: 2,
  handLimit: 8,
  baseEnergy: 3,      // round 1; +1 each round…
  maxEnergyCap: 8,    // …up to 8
  resonanceBonus: 3,  // 2nd+ card of a suit in a turn: +3 to its main effect
};
