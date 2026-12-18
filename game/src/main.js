// Stardust Duel — a turn-based card battler against Nyx, the Void Archmage.
// Play cards for Energy, chain suits for Resonance, read Nyx's telegraphed
// intent, and burn her down before she does the same to you.
// ?shot=title|table|win|lose&seed=N stages a real moment for screenshots.
import { CARDS, CARD_BY_ID, DECK_RECIPE, ARCHMAGE_SWAPS, DIFFICULTIES, RULES, SUITS } from './config.js';
import { W, H, rr, txt, SERIF, SANS, drawBackground, drawHero, drawCard, drawCardBack, panel, hpBar, energyPips, button } from './render.js';
import { sfx, setMuted, isMuted } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');
const params = new URLSearchParams(location.search);
const SHOT = params.get('shot');
let seed = Number(params.get('seed') ?? 7) >>> 0 || 7;
function rand() { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; }
const pick = (a) => a[Math.floor(rand() * a.length)];

let uid = 1;
const S = {
  screen: 'title', diff: DIFFICULTIES[1], help: false, t: 0,
  round: 1, phase: 'player', player: null, enemy: null,
  log: '', banner: null, floaters: [], particles: [], flights: [],
  queue: [], hoverCard: -1, hoverBtn: null, buttons: [], handRects: [],
  mouse: { x: -99, y: -99 }, shake: 0, intent: null, stats: null,
  lastPlayed: null, endAt: 0, score: 0,
};

function makeHero(name, hp) {
  return { name, hp, maxHp: hp, shield: 0, burn: 0, energy: 0, maxEnergy: RULES.baseEnergy,
           deck: [], hand: [], discard: [], suitCount: {}, fatigue: 0, hitT: 0, castT: 0 };
}
function buildDeck(extra) {
  const recipe = { ...DECK_RECIPE };
  if (extra) for (const [id, n] of Object.entries(ARCHMAGE_SWAPS)) recipe[id] = (recipe[id] ?? 0) + n;
  const deck = [];
  for (const [id, n] of Object.entries(recipe))
    for (let i = 0; i < n; i++) deck.push({ ...CARD_BY_ID[id], uid: uid++ });
  for (let i = deck.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [deck[i], deck[j]] = [deck[j], deck[i]]; }
  return deck;
}
const energyForRound = (r) => Math.min(RULES.baseEnergy + r - 1, RULES.maxEnergyCap);
const foeOf = (h) => (h === S.player ? S.enemy : S.player);
const sideOf = (h) => (h === S.player ? 'player' : 'enemy');

function newGame(diff = S.diff) {
  S.diff = diff; S.screen = 'battle'; S.round = 1; S.phase = 'player';
  S.player = makeHero('You · Star Caller', RULES.playerHp);
  S.enemy = makeHero('Nyx · Void Archmage', diff.foeHp);
  S.enemy.shield = diff.foeShield;
  S.player.deck = buildDeck(false);
  S.enemy.deck = buildDeck(diff.id === 'archmage');
  S.stats = { dealt: 0, taken: 0, shielded: 0, healed: 0, cards: 0, resonance: 0, bestHit: 0 };
  S.floaters = []; S.particles = []; S.flights = []; S.queue = [];
  S.lastPlayed = null; S.score = 0; S.help = false;
  drawCards(S.player, RULES.startHand, true);
  drawCards(S.enemy, RULES.startHand, true);
  startTurn(S.player, true);
  S.log = `Duel vs Nyx (${diff.name}) — play cards, then End Turn. Chain a suit twice for Resonance +3!`;
  announce(`Duel started against Nyx on ${diff.name}. Your turn, round 1.`);
  computeIntent();
}

function announce(s) { if (statusEl) statusEl.textContent = s; }
function floater(x, y, s, color = '#fff', size = 22) {
  S.floaters.push({ x, y, s, color, size, t: 0, life: SHOT ? 999 : 1.25 });
}
function burst(x, y, color, n = 16, speed = 130) {
  for (let i = 0; i < n; i++) {
    const a = rand() * Math.PI * 2, v = speed * (0.35 + rand() * 0.9);
    S.particles.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 40, t: 0,
                       life: SHOT ? 999 : 0.55 + rand() * 0.6, color, r: 1.6 + rand() * 2.8 });
  }
}
const heroPos = (h) => (h === S.player ? { x: 168, y: 322 } : { x: 1112, y: 292 });

function drawCards(h, n, silent = false) {
  let drawn = 0;
  for (let i = 0; i < n; i++) {
    if (h.hand.length >= RULES.handLimit) break;
    if (!h.deck.length) {
      if (!h.discard.length) { // fatigue: escalating damage, guarantees an end
        h.fatigue++; damage(h, h.fatigue, null, 'Fatigue');
        continue;
      }
      h.deck = h.discard.splice(0);
      for (let k = h.deck.length - 1; k > 0; k--) { const j = Math.floor(rand() * (k + 1)); [h.deck[k], h.deck[j]] = [h.deck[j], h.deck[k]]; }
      if (h === S.player) S.log = 'Discard pile shuffled back into your deck.';
    }
    const c = h.deck.pop(); c.born = S.t; h.hand.push(c); drawn++;
  }
  if (drawn && !silent) sfx('draw');
  return drawn;
}

function damage(target, amount, source, label = '') {
  if (amount <= 0 || target.hp <= 0) return 0;
  const blocked = Math.min(target.shield, amount);
  target.shield -= blocked;
  const dealt = amount - blocked;
  target.hp -= dealt;
  target.hitT = 0.55;
  const p = heroPos(target);
  burst(p.x, p.y - 110, blocked && !dealt ? '#7dd3fc' : '#ffb02e', dealt >= 10 ? 30 : 16, dealt >= 10 ? 190 : 130);
  floater(p.x, p.y - 196, blocked && !dealt ? `DEF Blocked ${blocked}` : `-${dealt}${blocked ? ` (DEF ${blocked})` : ''}`,
          dealt >= 10 ? '#ff5d5d' : '#ffd166', dealt >= 10 ? 34 : 25);
  if (label) floater(p.x, p.y - 228, label, '#f9a8d4', 17);
  if (source === S.player) { S.stats.dealt += dealt; S.stats.bestHit = Math.max(S.stats.bestHit, dealt); }
  if (target === S.player) S.stats.taken += dealt;
  if (dealt >= 9) S.shake = Math.max(S.shake, 7);
  sfx(dealt >= 10 ? 'bigHit' : 'hit');
  updateScore();
  checkEnd();
  return dealt;
}

function heal(h, amount) {
  const real = Math.min(amount, h.maxHp - h.hp);
  if (real <= 0) { floater(heroPos(h).x, heroPos(h).y - 196, 'Full HP', '#a7f3d0', 17); return; }
  h.hp += real;
  const p = heroPos(h);
  floater(p.x, p.y - 196, `+${real} HP`, '#6ee7a0', 24);
  burst(p.x, p.y - 100, '#6ee7a0', 14, 80);
  if (h === S.player) S.stats.healed += real;
  sfx('heal');
}

function gainShield(h, amount) {
  h.shield += amount;
  const p = heroPos(h);
  floater(p.x, p.y - 196, `+${amount} DEF`, '#7dd3fc', 24);
  burst(p.x, p.y - 105, '#7dd3fc', 14, 85);
  if (h === S.player) S.stats.shielded += amount;
  sfx('shield'); updateScore();
}

function updateScore() {
  if (!S.stats) return;
  S.score = Math.round((S.stats.dealt * 10 + S.stats.shielded * 2 + S.stats.healed * 3 +
    S.stats.resonance * 50 + S.stats.cards * 5) * S.diff.scoreMul);
}
function finalScore(won) {
  updateScore();
  if (won) S.score += Math.round((S.player.hp * 20 + Math.max(0, 13 - S.round) * 100) * S.diff.scoreMul);
  return S.score;
}
function rankFor(won) {
  if (!won) return '—';
  const s = S.score;
  return s >= 3400 ? 'S' : s >= 2700 ? 'A' : s >= 2000 ? 'B' : 'C';
}

function checkEnd() {
  if (S.screen !== 'battle' || S.endAt) return;
  if (S.enemy.hp <= 0 || S.player.hp <= 0) {
    S.endAt = S.t + 1.15; S.phase = 'over';
    S.queue = [];
  }
}
function finishGame() {
  const won = S.enemy.hp <= 0 && S.player.hp > 0;
  finalScore(won);
  S.screen = won ? 'win' : 'lose';
  S.endAt = 0;
  sfx(won ? 'win' : 'lose');
  if (won) for (let i = 0; i < 5; i++) burst(240 + i * 200, 130 + (i % 2) * 70, pick(['#ffd166', '#7dd3fc', '#f9a8d4', '#6ee7a0']), 26, 170);
  announce(won ? `Victory over Nyx in round ${S.round}. Score ${S.score}, rank ${rankFor(true)}.` :
                 `Defeat in round ${S.round}. Score ${S.score}.`);
}

// Apply a card's effect. Returns a log fragment.
function applyCard(h, card, resonance) {
  const foe = foeOf(h), bonus = resonance ? RULES.resonanceBonus : 0;
  const parts = [];
  if (card.dmg) {
    const hits = card.hits ?? 1;
    for (let i = 0; i < hits; i++) damage(foe, card.dmg + (i === 0 ? bonus : 0), h);
    parts.push(`${card.dmg + bonus}${hits > 1 ? '×' + hits : ''} damage`);
  }
  if (card.shield) { gainShield(h, card.shield + bonus); parts.push(`+${card.shield + bonus} Shield`); }
  if (card.heal) { heal(h, card.heal + (card.dmg || card.shield ? 0 : bonus)); parts.push(`heal ${card.heal}`); }
  if (card.burn) {
    foe.burn += card.burn + (card.dmg ? 0 : bonus);
    const p = heroPos(foe);
    floater(p.x, p.y - 228, `🔥 Burn ${foe.burn}`, '#fb923c', 19);
    burst(p.x, p.y - 110, '#fb923c', 16, 100); sfx('burn');
    parts.push(`Burn ${card.burn}`);
  }
  if (card.energy) { h.energy += card.energy; floater(heroPos(h).x, heroPos(h).y - 228, `+${card.energy} ✦ Energy`, '#7dd3fc', 19); sfx('energy'); parts.push(`+${card.energy} Energy`); }
  if (card.draw) { const d = drawCards(h, card.draw); parts.push(`draw ${d}`); }
  if (card.self) { damage(h, card.self, foe, ''); parts.push(`take ${card.self}`); }
  return parts.join(', ');
}

function playCard(h, idx, fromPos) {
  const card = h.hand[idx];
  if (!card || h.energy < card.cost || S.screen !== 'battle') return false;
  h.hand.splice(idx, 1);
  h.energy -= card.cost;
  h.castT = 0.7;
  const resonance = (h.suitCount[card.suit] ?? 0) >= 1;
  h.suitCount[card.suit] = (h.suitCount[card.suit] ?? 0) + 1;
  if (h === S.player) { S.stats.cards++; if (resonance) S.stats.resonance++; }
  const target = { x: h === S.player ? 596 : 684, y: 190 };
  S.flights.push({ card, x0: fromPos?.x ?? heroPos(h).x, y0: fromPos?.y ?? heroPos(h).y - 90,
                   x1: target.x, y1: target.y, t: 0, dur: 0.38, side: sideOf(h) });
  S.lastPlayed = { card, side: sideOf(h), t: S.t, resonance };
  sfx('play');
  if (resonance) {
    floater(target.x, target.y - 108, `✦ RESONANCE +${RULES.resonanceBonus}`, '#ffe066', 21);
    burst(target.x, target.y - 40, SUITS[card.suit].glow, 22, 150);
    sfx('resonance');
  }
  const frag = applyCard(h, card, resonance);
  h.discard.push(card);
  S.log = `${h === S.player ? 'You play' : 'Nyx plays'} ${SUITS[card.suit].icon} ${card.name} (${card.cost}✦)${resonance ? ' · Resonance!' : ''} — ${frag}.`;
  updateScore();
  if (h === S.enemy) computeIntent();
  return true;
}

function startTurn(h, first = false) {
  h.suitCount = {};
  if (!first) {
    if (h.burn > 0 && h.hp > 0) {
      const b = h.burn; h.burn = Math.max(0, h.burn - 1);
      S.log = `🔥 Burn sears ${h === S.player ? 'you' : 'Nyx'} for ${b}.`;
      damage(h, b, foeOf(h), 'Burn');
      if (S.screen !== 'battle') return;
    }
    h.shield = Math.floor(h.shield / 2); // shields fade between turns
    drawCards(h, RULES.drawPerTurn);
  }
  h.maxEnergy = energyForRound(S.round);
  h.energy = h.maxEnergy;
}

function endPlayerTurn() {
  if (S.screen !== 'battle' || S.phase !== 'player' || S.endAt) return;
  S.phase = 'enemy';
  S.banner = { s: 'NYX\'S TURN', t: 0, color: '#f9a8d4' };
  sfx('turn');
  S.queue.push({ at: S.t + 0.85, fn: () => { startTurn(S.enemy); aiPlay(); } });
}

function cardValue(h, card) {
  const foe = foeOf(h);
  const resonance = (h.suitCount[card.suit] ?? 0) >= 1 ? RULES.resonanceBonus : 0;
  let v = 0;
  if (card.dmg) {
    const total = card.dmg * (card.hits ?? 1) + resonance;
    v += total * 1.15;
    if (total > foe.shield && total - foe.shield >= foe.hp) v += 100; // lethal
    if (foe.shield >= total) v -= total * 0.35;
  }
  if (card.shield) v += (card.shield + resonance) * (h.hp < h.maxHp * 0.55 ? 0.85 : 0.5);
  if (card.heal) v += Math.min(card.heal, h.maxHp - h.hp) * (h.hp < h.maxHp * 0.6 ? 1.25 : 0.35);
  if (card.burn) v += card.burn * 1.5;
  if (card.draw) v += card.draw * 2.2;
  if (card.energy) v += 2.6;
  if (card.self) v -= card.self * (h.hp <= 6 ? 2.2 : 0.7);
  if (resonance && (card.dmg || card.shield)) v += 1.5; // prefer chaining
  return v - card.cost * 0.55;
}

function aiPlay() {
  if (S.screen !== 'battle' || S.endAt) return;
  const h = S.enemy;
  const affordable = h.hand.map((c, i) => ({ c, i })).filter(({ c }) => c.cost <= h.energy);
  if (!affordable.length) return aiFinish();
  affordable.sort((a, b) => cardValue(h, b.c) - cardValue(h, a.c));
  let choice = affordable[0];
  if (rand() > S.diff.smart && affordable.length > 1) choice = pick(affordable.slice(0, 3));
  if (cardValue(h, choice.c) < 0.4 && h.energy > 0 && affordable.length > 1) return aiFinish();
  playCard(h, choice.i, { x: 640 + (choice.i - h.hand.length / 2) * 46, y: 52 });
  if (S.endAt) return;
  S.queue.push({ at: S.t + 0.95, fn: aiPlay });
}
function aiFinish() {
  if (S.screen !== 'battle' || S.endAt) return;
  S.round++;
  S.phase = 'player';
  S.banner = { s: `ROUND ${S.round} — YOUR TURN`, t: 0, color: '#a5f3fc' };
  sfx('turn');
  startTurn(S.player);
  computeIntent();
  announce(`Round ${S.round}. You ${Math.max(0, S.player.hp)} HP, Nyx ${Math.max(0, S.enemy.hp)} HP. Your turn.`);
}

// Telegraph what Nyx's current hand threatens next turn (greedy simulation).
function computeIntent() {
  if (!S.enemy) { S.intent = null; return; }
  const h = S.enemy;
  let energy = energyForRound(S.round);
  const hand = [...h.hand], suits = {};
  let dmg = 0, shield = 0, healAmt = 0, burn = 0, guard = 0;
  for (;;) {
    const opts = hand.filter((c) => c.cost <= energy)
      .sort((a, b) => cardValue(h, b) - cardValue(h, a));
    if (!opts.length) break;
    const c = opts[0];
    hand.splice(hand.indexOf(c), 1); energy -= c.cost;
    const res = (suits[c.suit] ?? 0) >= 1 ? RULES.resonanceBonus : 0;
    suits[c.suit] = (suits[c.suit] ?? 0) + 1;
    if (c.dmg) dmg += c.dmg * (c.hits ?? 1) + res;
    if (c.shield) shield += c.shield + res;
    if (c.heal) healAmt += c.heal;
    if (c.burn) burn += c.burn;
    guard++;
    if (guard > 12) break;
  }
  S.intent = { dmg, shield, heal: healAmt, burn };
}

// ---------- layout helpers shared by render + input ----------
function handLayout() {
  const n = S.player.hand.length, w = 118;
  const spacing = n <= 1 ? 0 : Math.min(112, 580 / (n - 1));
  const total = spacing * (n - 1);
  return S.player.hand.map((card, i) => {
    const hover = i === S.hoverCard && S.phase === 'player';
    return { card, i, x: 672 - total / 2 + i * spacing, y: 390 - (hover ? 20 : 0) + Math.abs(i - (n - 1) / 2) * 3,
             w: hover ? 130 : w, rot: (i - (n - 1) / 2) * 0.028 };
  });
}

// ---------- screens ----------
function drawHeroPanel(h, x, y, foe) {
  panel(ctx, x, y, 292, 76, { stroke: foe ? 'rgba(240,107,168,.55)' : 'rgba(94,234,212,.5)' });
  txt(ctx, h.name, x + 14, y + 16, { font: `800 15px ${SANS}`, color: foe ? '#fbcfe8' : '#ccfbf1', shadow: 2 });
  txt(ctx, foe ? `${S.diff.name} · hand ×${h.hand.length}` : `Score ${S.score}`, x + 278, y + 16,
    { font: `700 12px ${SANS}`, color: '#aebbe8', align: 'right' });
  hpBar(ctx, x + 14, y + 27, 196, h.hp, h.maxHp, foe);
  // Shield / burn badges
  let bx = x + 218;
  if (h.shield > 0) {
    rr(ctx, bx, y + 27, 60, 17, 8); ctx.fillStyle = 'rgba(14,90,140,.9)'; ctx.fill();
    ctx.strokeStyle = '#7dd3fc'; ctx.lineWidth = 1; ctx.stroke();
    txt(ctx, `DEF ${h.shield}`, bx + 30, y + 36, { font: `800 12px ${SANS}`, color: '#e0f2fe', align: 'center' });
  }
  if (h.burn > 0) {
    rr(ctx, bx, y + 48, 60, 17, 8); ctx.fillStyle = 'rgba(120,45,5,.92)'; ctx.fill();
    ctx.strokeStyle = '#fb923c'; ctx.lineWidth = 1; ctx.stroke();
    txt(ctx, `🔥 ${h.burn}`, bx + 30, y + 57, { font: `800 12px ${SANS}`, color: '#ffedd5', align: 'center' });
  }
  txt(ctx, `Energy ${h.energy}/${h.maxEnergy}`, x + 14, y + 58, { font: `800 12px ${SANS}`, color: '#93c5fd' });
  energyPips(ctx, x + 96, y + 58, h.energy, h.maxEnergy);
}

function drawDeckPile(x, y, count, label, faceUpCard = null) {
  if (faceUpCard) drawCard(ctx, x, y, 46, faceUpCard, { alpha: 0.95 });
  else drawCardBack(ctx, x, y, 46);
  txt(ctx, `${label} ${count}`, x, y + 44, { font: `700 11px ${SANS}`, color: '#c7d2fe', align: 'center', shadow: 2 });
}

function drawBattle() {
  const t = S.t, p = S.player, e = S.enemy;
  drawBackground(ctx, t);

  // Heroes on the platform
  drawHero(ctx, 'player', 168, 322, 1.02, t, { hit: p.hitT, cast: p.castT });
  drawHero(ctx, 'enemy', 1112, 292, 1.06, t, { hit: e.hitT, cast: e.castT, fallen: e.hp <= 0 });
  txt(ctx, 'STAR CALLER', 168, 338, { font: `800 12px ${SANS}`, color: '#99f6e4', align: 'center', shadow: 3 });
  txt(ctx, 'NYX', 1112, 308, { font: `800 12px ${SANS}`, color: '#f9a8d4', align: 'center', shadow: 3 });

  // Top-left: round / score / foe deck+discard
  panel(ctx, 14, 12, 196, 52);
  txt(ctx, `⚔ ROUND ${S.round}`, 28, 29, { font: `800 16px ${SANS}`, color: '#ffe9b0' });
  txt(ctx, S.phase === 'player' ? '● Your turn' : S.phase === 'enemy' ? '● Nyx is playing…' : '● Duel over',
    28, 50, { font: `700 12.5px ${SANS}`, color: S.phase === 'player' ? '#6ee7a0' : '#f9a8d4' });
  txt(ctx, S.diff.name, 196, 29, { font: `800 13px ${SANS}`, color: '#dbeafe', align: 'right' });
  drawDeckPile(246, 44, e.deck.length, 'Deck');
  drawDeckPile(306, 44, e.discard.length, 'discard', e.discard[e.discard.length - 1]);

  // Nyx's hand (card backs, fanned across the top)
  const en = e.hand.length;
  e.hand.forEach((c, i) => {
    const x = 640 + (i - (en - 1) / 2) * 52;
    drawCardBack(ctx, x, 50 + Math.abs(i - (en - 1) / 2) * 3, 58, (i - (en - 1) / 2) * 0.05);
  });
  if (en) txt(ctx, `Nyx's hand ×${en}`, 640, 104, { font: `700 11.5px ${SANS}`, color: '#fbcfe8', align: 'center', shadow: 3 });

  // Enemy panel top-right, player panel bottom-left
  drawHeroPanel(e, 974, 12, true);
  drawHeroPanel(p, 14, 392, false);

  // Intent telegraph
  if (S.intent && S.phase === 'player') {
    const it = S.intent;
    panel(ctx, 822, 100, 220, 66, { fill: 'rgba(60,12,36,.85)', stroke: 'rgba(240,107,168,.7)' });
    txt(ctx, '⚠ NYX INTENT — next turn', 932, 114, { font: `800 12px ${SANS}`, color: '#fda4af', align: 'center' });
    const atk = [it.dmg && `⚔ ~${it.dmg} damage`, it.burn && `🔥 Burn ${it.burn}`].filter(Boolean).join(' · ');
    const def = [it.shield && `DEF +${it.shield} Shield`, it.heal && `✚ heal ${it.heal}`].filter(Boolean).join(' · ');
    txt(ctx, atk || def || 'Recharging…', 932, 134, { font: `800 14.5px ${SANS}`, color: '#fff1f2', align: 'center', shadow: 2 });
    txt(ctx, atk && def ? def : 'forecast from her current hand', 932, 153,
      { font: `700 11.5px ${SANS}`, color: '#f9a8d4', align: 'center' });
  }

  // Suit-chain tracker (resonance progress this turn)
  if (S.phase === 'player') {
    panel(ctx, 14, 76, 196, 40, { fill: 'rgba(13,17,44,.7)' });
    txt(ctx, 'Resonance', 26, 96, { font: `700 11.5px ${SANS}`, color: '#ffe9b0' });
    Object.entries(SUITS).forEach(([id, s], i) => {
      const n = p.suitCount[id] ?? 0;
      txt(ctx, `${s.icon}${n ? '×' + n : ''}`, 118 + i * 34, 96,
        { font: `${n ? '800' : '600'} 15px ${SERIF}`, color: n ? '#ffe066' : 'rgba(200,210,240,.45)', align: 'center', shadow: n ? 4 : 0 });
    });
  }

  // Last played card, centre stage
  if (S.lastPlayed && S.t - S.lastPlayed.t < 2.6) {
    const lp = S.lastPlayed;
    const age = S.t - lp.t;
    const alpha = SHOT ? 1 : Math.min(1, (2.6 - age) / 0.5);
    drawCard(ctx, lp.side === 'player' ? 596 : 684, 190, 104, lp.card,
      { rot: lp.side === 'player' ? -0.05 : 0.05, alpha, glow: lp.resonance });
  }

  // Card flights
  for (const f of S.flights) {
    const k = Math.min(1, f.t / f.dur), ease = 1 - Math.pow(1 - k, 3);
    const x = f.x0 + (f.x1 - f.x0) * ease;
    const y = f.y0 + (f.y1 - f.y0) * ease - Math.sin(k * Math.PI) * 46;
    drawCard(ctx, x, y, 70 + 34 * ease, f.card, { rot: (1 - k) * (f.side === 'player' ? -0.3 : 0.3), alpha: 0.96 });
  }

  // Log line
  panel(ctx, 340, 266, 600, 26, { fill: 'rgba(10,13,36,.78)', r: 13 });
  txt(ctx, S.log, 640, 279, { font: `600 13px ${SANS}`, color: '#e6ebff', align: 'center' });

  // Player deck / discard flanking the log line
  drawDeckPile(300, 302, p.deck.length, 'Deck');
  drawDeckPile(1046, 302, p.discard.length, 'Discard', p.discard[p.discard.length - 1]);

  // Player hand
  S.handRects = handLayout();
  const order = [...S.handRects].sort((a, b) => (a.i === S.hoverCard ? 1 : 0) - (b.i === S.hoverCard ? 1 : 0));
  for (const r of order) {
    const affordable = r.card.cost <= p.energy && S.phase === 'player';
    const chainReady = (p.suitCount[r.card.suit] ?? 0) >= 1;
    const pop = SHOT ? 1 : Math.min(1, (S.t - (r.card.born ?? 0)) / 0.25);
    drawCard(ctx, r.x, r.y + (1 - pop) * 26, r.w, r.card, {
      rot: r.rot, hover: r.i === S.hoverCard && S.phase === 'player',
      dim: !affordable, glow: chainReady && affordable, keyHint: r.i + 1, alpha: 0.35 + 0.65 * pop,
    });
    if (chainReady && affordable)
      txt(ctx, '✦ +3', r.x + r.w / 2 - 4, r.y - r.w * 0.66 - 2,
        { font: `800 13px ${SANS}`, color: '#ffe066', align: 'right', shadow: 4 });
  }
  if (!p.hand.length)
    txt(ctx, 'Hand empty — End Turn to draw 2', 672, 390, { font: `700 15px ${SANS}`, color: '#aebbe8', align: 'center', shadow: 3 });

  // End Turn + help buttons (bottom right)
  const canEnd = S.phase === 'player' && !S.endAt;
  addButton('end', 1086, 386, 180, 58, canEnd ? 'END TURN ▸' : 'NYX…',
    { primary: canEnd, disabled: !canEnd, sub: canEnd ? 'Space / Enter' : 'she is playing' });
  addButton('help', 1086, 330, 84, 40, '? Help', {});
  addButton('mute', 1182, 330, 84, 40, isMuted() ? '♪ Off' : '♪ On', {});

  drawFx();
  if (S.banner && S.banner.t < 1.5) {
    const a = SHOT ? 1 : Math.min(1, (1.5 - S.banner.t) / 0.4, S.banner.t / 0.18 + 0.2);
    txt(ctx, S.banner.s, 640, 150, { font: `800 34px ${SERIF}`, color: S.banner.color, align: 'center', alpha: a, shadow: 10 });
  }
  if (S.help) drawHelp();
}

function drawFx() {
  for (const pt of S.particles) {
    ctx.globalAlpha = SHOT ? 0.9 : Math.max(0, 1 - pt.t / pt.life);
    ctx.fillStyle = pt.color;
    ctx.beginPath(); ctx.arc(pt.x, pt.y, pt.r, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
  for (const f of S.floaters) {
    const a = SHOT ? 1 : Math.max(0, 1 - Math.pow(f.t / f.life, 2));
    txt(ctx, f.s, f.x, f.y - (SHOT ? 0 : f.t * 44),
      { font: `800 ${f.size}px ${SANS}`, color: f.color, align: 'center', alpha: a, shadow: 6 });
  }
}

function drawHelp() {
  ctx.fillStyle = 'rgba(5,7,22,.72)'; ctx.fillRect(0, 0, W, H);
  panel(ctx, 300, 42, 680, 396, { fill: 'rgba(15,19,50,.96)' });
  txt(ctx, 'HOW TO DUEL', 640, 74, { font: `800 27px ${SERIF}`, color: '#ffe9b0', align: 'center', shadow: 4 });
  const lines = [
    ['Goal', 'Reduce Nyx from ' + S.enemy.maxHp + ' HP to 0 before she does the same to you.'],
    ['Energy ✦', 'Refills each turn: 3 in round 1, +1 per round, up to 8. Cards cost 0–5.'],
    ['Play', 'Click a card (or press 1–8). Play as many as your Energy allows.'],
    ['Resonance ✦', 'Your 2nd+ card of the same suit (☀ ☾ ★ ◆) in a turn gets +3 effect.'],
    ['Shield (DEF)', 'Absorbs damage first, then halves at the start of your next turn.'],
    ['Burn 🔥', 'Ticks for its value at the start of the victim\'s turn, then drops by 1.'],
    ['Intent ⚠', 'The pink panel forecasts Nyx\'s next turn from her current hand — guard up!'],
    ['Draw', 'Start with 5 cards, draw 2 each turn, hand limit 8. Discard reshuffles.'],
    ['Keys', '1–8 play · Space end turn · H help · M mute · R restart · Esc title'],
  ];
  lines.forEach(([k, v], i) => {
    txt(ctx, k, 336, 112 + i * 33, { font: `800 14.5px ${SANS}`, color: '#7dd3fc' });
    txt(ctx, v, 452, 112 + i * 33, { font: `600 14px ${SANS}`, color: '#e6ebff' });
  });
  addButton('closeHelp', 560, 388, 160, 42, 'Close (H)', { primary: true });
}

function drawTitle() {
  const t = S.t;
  drawBackground(ctx, t);
  drawHero(ctx, 'player', 150, 356, 1.18, t, { cast: 0.55 + Math.sin(t * 1.7) * 0.25 });
  drawHero(ctx, 'enemy', 1130, 356, 1.18, t, { cast: 0.55 + Math.cos(t * 1.5) * 0.25 });

  txt(ctx, '✦  A TURN-BASED CARD DUEL  ✦', 640, 44, { font: `700 14px ${SANS}`, color: '#a5b4fc', align: 'center', shadow: 3 });
  const g = ctx.createLinearGradient(0, 58, 0, 128);
  g.addColorStop(0, '#fff3c4'); g.addColorStop(0.55, '#ffd166'); g.addColorStop(1, '#e07b12');
  ctx.save(); ctx.font = `800 76px ${SERIF}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.shadowColor = 'rgba(255,150,40,.65)'; ctx.shadowBlur = 26;
  ctx.fillStyle = g; ctx.fillText('STARDUST DUEL', 640, 96); ctx.restore();
  txt(ctx, 'Outplay Nyx, the Void Archmage — chain suits for Resonance, read her intent, burn her down.',
    640, 142, { font: `600 15.5px ${SANS}`, color: '#dbeafe', align: 'center', shadow: 3 });

  // Sample fan of real cards
  const fan = ['solar-flare', 'lunar-veil', 'comet-crash', 'soul-drain', 'nova-surge'];
  fan.forEach((id, i) => {
    const x = 640 + (i - 2) * 108, y = 242 + Math.abs(i - 2) * 9 + Math.sin(t * 1.8 + i) * 3;
    drawCard(ctx, x, y, 104, CARD_BY_ID[id], { rot: (i - 2) * 0.09 });
  });

  // Difficulty select
  txt(ctx, 'CHOOSE YOUR DUEL', 640, 340, { font: `800 12.5px ${SANS}`, color: '#a5b4fc', align: 'center' });
  DIFFICULTIES.forEach((d, i) => {
    const x = 640 - 330 + i * 224;
    addButton('diff:' + d.id, x, 350, 212, 44, d.name,
      { primary: S.diff.id === d.id, sub: d.blurb });
  });
  addButton('start', 520, 402, 240, 44, '⚔  START DUEL', { primary: true, sub: 'Enter' });
  txt(ctx, 'Click / 1–8 play cards · Space end turn · H help · M mute', 640, 462,
    { font: `600 12px ${SANS}`, color: '#8fa0d8', align: 'center' });
  drawFx();
  if (S.help) drawHelp();
}

function drawEnd(won) {
  const t = S.t;
  drawBackground(ctx, t, won ? 'battle' : 'lose');
  drawHero(ctx, 'player', 150, 356, 1.15, t, { cast: won ? 0.9 : 0, fallen: !won, gray: !won });
  drawHero(ctx, 'enemy', 1130, 356, 1.15, t, { cast: won ? 0 : 0.9, fallen: won, gray: won });
  drawFx();

  panel(ctx, 340, 36, 600, 392, { fill: won ? 'rgba(24,20,54,.92)' : 'rgba(26,12,34,.94)',
                                   stroke: won ? 'rgba(255,209,102,.8)' : 'rgba(240,107,168,.6)' });
  txt(ctx, won ? '🏆 VICTORY' : '☾ DEFEAT', 640, 86,
    { font: `800 56px ${SERIF}`, color: won ? '#ffd166' : '#f9a8d4', align: 'center', shadow: 12 });
  txt(ctx, won ? `Nyx's star fades. You win the duel on ${S.diff.name} in round ${S.round}!`
               : `Nyx claims the stardust this time (${S.diff.name}, round ${S.round}). Shuffle up and retry!`,
    640, 126, { font: `600 15px ${SANS}`, color: '#e6ebff', align: 'center' });

  if (won) { // rank medallion
    ctx.beginPath(); ctx.arc(640, 182, 34, 0, Math.PI * 2);
    const g = ctx.createRadialGradient(628, 168, 4, 640, 182, 36);
    g.addColorStop(0, '#fff3c4'); g.addColorStop(1, '#e07b12');
    ctx.fillStyle = g; ctx.fill();
    ctx.lineWidth = 3; ctx.strokeStyle = '#ffe9b0'; ctx.stroke();
    txt(ctx, rankFor(true), 640, 183, { font: `800 40px ${SERIF}`, color: '#5c3400', align: 'center' });
    txt(ctx, 'RANK', 640, 228, { font: `800 11px ${SANS}`, color: '#a5b4fc', align: 'center' });
  }
  const st = S.stats;
  const rows = [
    ['Final score', String(S.score)], ['Damage dealt', String(st.dealt)],
    ['Biggest hit', String(st.bestHit)], ['Cards played', String(st.cards)],
    ['Resonances', String(st.resonance)], ['Shield gained', String(st.shielded)],
    ['HP remaining', `${Math.max(0, S.player.hp)} / ${S.player.maxHp}`],
    ['Nyx HP', `${Math.max(0, S.enemy.hp)} / ${S.enemy.maxHp}`],
  ];
  const top = won ? 248 : 196;
  rows.forEach(([k, v], i) => {
    const col = i % 2, row = Math.floor(i / 2);
    const x = 392 + col * 300, y = top + row * 30;
    txt(ctx, k, x, y, { font: `600 13.5px ${SANS}`, color: '#aebbe8' });
    txt(ctx, v, x + 238, y, { font: `800 15px ${SANS}`, color: '#fff', align: 'right' });
  });
  if (!won) txt(ctx, 'Tip: guard when her intent shows big damage, and chain suits for Resonance +3.',
    640, 336, { font: `600 13.5px ${SANS}`, color: '#fbcfe8', align: 'center' });
  addButton('rematch', 440, 374, 190, 44, '↻ Rematch', { primary: true, sub: 'Enter / R' });
  addButton('title', 650, 374, 190, 44, 'Title Screen', { sub: 'Esc' });
}

// ---------- input ----------
function addButton(id, x, y, w, h, label, opts) {
  const hover = S.mouse.x >= x && S.mouse.x <= x + w && S.mouse.y >= y && S.mouse.y <= y + h;
  S.buttons.push({ id, x, y, w, h, disabled: !!opts.disabled });
  button(ctx, x, y, w, h, label, { ...opts, hover: hover && !opts.disabled });
}
function toLogical(ev) {
  const r = canvas.getBoundingClientRect();
  return { x: (ev.clientX - r.left) * W / r.width, y: (ev.clientY - r.top) * H / r.height };
}
canvas.addEventListener('pointermove', (ev) => {
  S.mouse = toLogical(ev);
  S.hoverCard = -1;
  if (S.screen === 'battle' && S.phase === 'player') {
    // topmost card wins: check from last drawn (hover raises it, so scan all)
    for (const r of S.handRects) {
      if (Math.abs(S.mouse.x - r.x) <= r.w / 2 && Math.abs(S.mouse.y - r.y) <= r.w * 0.66)
        S.hoverCard = r.i;
    }
  }
});
canvas.addEventListener('pointerdown', (ev) => {
  S.mouse = toLogical(ev);
  const b = [...S.buttons].reverse().find((b) => !b.disabled &&
    S.mouse.x >= b.x && S.mouse.x <= b.x + b.w && S.mouse.y >= b.y && S.mouse.y <= b.y + b.h);
  if (b) { handleButton(b.id); return; }
  if (S.screen === 'battle' && S.phase === 'player' && !S.help && S.hoverCard >= 0) {
    const r = S.handRects[S.hoverCard];
    if (r && !playCard(S.player, S.hoverCard, { x: r.x, y: r.y })) deny(r);
    S.hoverCard = -1;
  }
});
function deny(r) {
  sfx('click');
  floater(r.x, r.y - 96, 'Not enough ✦ Energy', '#fda4af', 16);
  S.log = `${r.card.name} costs ${r.card.cost}✦ — you have ${S.player.energy}✦. End turn or play a cheaper card.`;
}
function handleButton(id) {
  sfx('click');
  if (id === 'start') newGame();
  else if (id.startsWith('diff:')) { S.diff = DIFFICULTIES.find((d) => d.id === id.slice(5)); }
  else if (id === 'end') endPlayerTurn();
  else if (id === 'help') S.help = true;
  else if (id === 'closeHelp') S.help = false;
  else if (id === 'mute') setMuted(!isMuted());
  else if (id === 'rematch') newGame();
  else if (id === 'title') { S.screen = 'title'; S.help = false; }
}
window.addEventListener('keydown', (ev) => {
  const k = ev.key.toLowerCase();
  if (k === 'm') { setMuted(!isMuted()); return; }
  if (k === 'h') { S.help = !S.help; return; }
  if (S.help) { if (k === 'escape') S.help = false; return; }
  if (S.screen === 'title') {
    if (k === 'enter' || k === ' ') { ev.preventDefault(); newGame(); }
    if (k >= '1' && k <= '3') S.diff = DIFFICULTIES[Number(k) - 1];
    return;
  }
  if (S.screen === 'win' || S.screen === 'lose') {
    if (k === 'enter' || k === 'r' || k === ' ') { ev.preventDefault(); newGame(); }
    if (k === 'escape') S.screen = 'title';
    return;
  }
  // battle
  if (k === 'escape') { S.screen = 'title'; return; }
  if (k === 'r') { newGame(); return; }
  if (S.phase !== 'player') return;
  if (k === ' ' || k === 'enter') { ev.preventDefault(); endPlayerTurn(); return; }
  const n = Number(k);
  if (n >= 1 && n <= 8 && S.player.hand[n - 1]) {
    const r = S.handRects[n - 1];
    if (!playCard(S.player, n - 1, r ? { x: r.x, y: r.y } : null) && r) deny(r);
  }
});

// ---------- shot staging (real states, frozen FX) ----------
function stageShot(kind) {
  newGame(DIFFICULTIES[1]);
  const give = (h, ids) => { h.hand = ids.map((id) => ({ ...CARD_BY_ID[id], uid: uid++, born: 0 })); };
  if (kind === 'title') { S.screen = 'title'; return; }
  if (kind === 'table') {
    S.round = 4; S.phase = 'player';
    Object.assign(S.player, { hp: 21, shield: 6, energy: 4, maxEnergy: 6, burn: 0 });
    Object.assign(S.enemy, { hp: 17, shield: 4, energy: 0, maxEnergy: 6, burn: 2 });
    give(S.player, ['sunblade', 'lunar-veil', 'meteor-rain', 'soul-drain', 'nova-surge', 'dawn-shield']);
    give(S.enemy, ['eclipse', 'void-spike', 'rift-armor', 'starbolt', 'entropy']);
    S.player.suitCount = { solar: 1 };
    S.player.discard = [{ ...CARD_BY_ID['ember-jab'], uid: uid++ }, { ...CARD_BY_ID['stardust'], uid: uid++ }];
    S.enemy.discard = [{ ...CARD_BY_ID['moon-dagger'], uid: uid++ }];
    S.stats = { dealt: 29, taken: 19, shielded: 14, healed: 0, cards: 7, resonance: 2, bestHit: 10 };
    S.lastPlayed = { card: { ...CARD_BY_ID['solar-flare'] }, side: 'player', t: S.t, resonance: true };
    S.log = 'You play ☀ Solar Flare (3✦) · Resonance! — 12 damage, Burn 2.';
    S.hoverCard = 2;
    updateScore(); computeIntent();
    floater(1124, 112, '-12 (DEF 4)', '#ff5d5d', 29);
    floater(452, 150, '✦ RESONANCE +3', '#ffe066', 20);
    burst(1112, 182, '#ffb02e', 26, 160);
    burst(596, 160, '#ffd166', 18, 130);
    return;
  }
  // win / lose
  const won = kind === 'win';
  S.round = won ? 8 : 10;
  Object.assign(S.player, { hp: won ? 14 : 0, shield: won ? 5 : 0 });
  Object.assign(S.enemy, { hp: won ? 0 : 6, shield: won ? 0 : 3 });
  S.stats = won
    ? { dealt: 48, taken: 26, shielded: 31, healed: 10, cards: 22, resonance: 6, bestHit: 15 }
    : { dealt: 36, taken: 46, shielded: 22, healed: 6, cards: 24, resonance: 4, bestHit: 12 };
  finalScore(won);
  S.screen = won ? 'win' : 'lose';
  if (won) { burst(300, 120, '#ffd166', 24, 150); burst(980, 110, '#7dd3fc', 24, 150); burst(640, 70, '#f9a8d4', 24, 150); }
}

// ---------- main loop ----------
let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  if (!SHOT) S.t += dt; else S.t = 2.4; // frozen, photogenic moment
  S.buttons = [];
  if (!SHOT) {
    for (const f of S.floaters) f.t += dt;
    S.floaters = S.floaters.filter((f) => f.t < f.life);
    for (const p of S.particles) { p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 260 * dt; }
    S.particles = S.particles.filter((p) => p.t < p.life);
    for (const f of S.flights) f.t += dt;
    S.flights = S.flights.filter((f) => f.t < f.dur);
    if (S.banner) S.banner.t += dt;
    for (const h of [S.player, S.enemy]) if (h) { h.hitT = Math.max(0, h.hitT - dt); h.castT = Math.max(0, h.castT - dt); }
    S.shake = Math.max(0, S.shake - dt * 26);
    const due = S.queue.filter((q) => q.at <= S.t);
    S.queue = S.queue.filter((q) => q.at > S.t);
    due.forEach((q) => q.fn());
    if (S.endAt && S.t >= S.endAt) finishGame();
  }
  ctx.save();
  if (S.shake > 0) ctx.translate((rand() - 0.5) * S.shake, (rand() - 0.5) * S.shake);
  if (S.screen === 'title') drawTitle();
  else if (S.screen === 'battle') drawBattle();
  else drawEnd(S.screen === 'win');
  ctx.restore();
  requestAnimationFrame(frame);
}

if (SHOT) stageShot(SHOT);
else { S.player = makeHero('You · Star Caller', RULES.playerHp); S.enemy = makeHero('Nyx · Void Archmage', S.diff.foeHp); }
window.__duel = { S, newGame, playCard, endPlayerTurn, CARDS };
requestAnimationFrame(frame);
