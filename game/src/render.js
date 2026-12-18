// All artwork is drawn with Canvas paths — no image assets.
// Logical stage: 1280 x 480 (also the screenshot size).
import { SUITS } from './config.js';

export const W = 1280, H = 480;
const SERIF = 'Georgia, "Times New Roman", serif';
const SANS = '"Segoe UI", system-ui, sans-serif';

// Deterministic starfield so screenshots are stable.
const STARS = Array.from({ length: 170 }, (_, i) => {
  const r = (n) => { const x = Math.sin(i * 127.1 + n * 311.7) * 43758.5453; return x - Math.floor(x); };
  return { x: r(1) * W, y: r(2) * H * 0.92, s: 0.6 + r(3) * 1.9, tw: r(4) * Math.PI * 2 };
});

export function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function txt(ctx, s, x, y, { font = `14px ${SANS}`, color = '#fff', align = 'left', alpha = 1, shadow = 0 } = {}) {
  ctx.save(); ctx.globalAlpha = alpha; ctx.font = font; ctx.fillStyle = color;
  ctx.textAlign = align; ctx.textBaseline = 'middle';
  if (shadow) { ctx.shadowColor = 'rgba(0,0,0,.65)'; ctx.shadowBlur = shadow; ctx.shadowOffsetY = 2; }
  ctx.fillText(s, x, y); ctx.restore();
}

export function drawBackground(ctx, t, mood = 'battle') {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  if (mood === 'lose') { g.addColorStop(0, '#171021'); g.addColorStop(0.55, '#241433'); g.addColorStop(1, '#0d0817'); }
  else { g.addColorStop(0, '#101a3e'); g.addColorStop(0.5, '#1b2450'); g.addColorStop(1, '#0a0f28'); }
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);

  // Nebula washes
  for (const [x, y, r, c] of [[250, 90, 300, 'rgba(99,70,220,.30)'], [1040, 70, 320, 'rgba(219,64,140,.22)'],
                              [640, 430, 380, 'rgba(24,140,180,.20)'], [640, 60, 260, 'rgba(255,170,60,.12)']]) {
    const ng = ctx.createRadialGradient(x, y, 0, x, y, r);
    ng.addColorStop(0, c); ng.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = ng; ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }
  // Ringed planet, top centre-left
  ctx.save();
  const pg = ctx.createRadialGradient(378, 52, 6, 400, 72, 58);
  pg.addColorStop(0, '#c9d8ff'); pg.addColorStop(0.55, '#7d94d8'); pg.addColorStop(1, '#3d4f96');
  ctx.fillStyle = pg; ctx.beginPath(); ctx.arc(400, 72, 42, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(255,209,102,.55)'; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.ellipse(400, 80, 74, 16, -0.32, 0.15, Math.PI - 0.15); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,209,102,.28)'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.ellipse(400, 80, 88, 20, -0.32, 0.2, Math.PI - 0.2); ctx.stroke();
  ctx.restore();
  // Crescent moon, top right
  ctx.save(); ctx.fillStyle = '#f4ecd2';
  ctx.beginPath();
  ctx.arc(1186, 62, 30, -1.50, 0.47, true);   // outer rim, the long way round
  ctx.arc(1200, 54, 25, 1.03, 4.21, false);   // inner rim back to the top tip
  ctx.closePath(); ctx.fill();
  ctx.restore();

  for (const s of STARS) {
    ctx.globalAlpha = 0.35 + 0.6 * (0.5 + 0.5 * Math.sin(t * 1.6 + s.tw));
    ctx.fillStyle = '#eaf0ff';
    ctx.beginPath(); ctx.arc(s.x, s.y, s.s, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;

  // Dueling platform: layered stone ellipse + rotating rune ring
  ctx.save();
  ctx.translate(W / 2, 318);
  ctx.fillStyle = 'rgba(8,10,30,.55)';
  ctx.beginPath(); ctx.ellipse(0, 26, 470, 74, 0, 0, Math.PI * 2); ctx.fill();
  const fg = ctx.createLinearGradient(0, -70, 0, 80);
  fg.addColorStop(0, '#3a4478'); fg.addColorStop(0.6, '#27305c'); fg.addColorStop(1, '#171e40');
  ctx.fillStyle = fg;
  ctx.beginPath(); ctx.ellipse(0, 0, 470, 76, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(255,209,102,.5)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.ellipse(0, 0, 470, 76, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = 'rgba(140,180,255,.35)'; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.ellipse(0, 0, 392, 60, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath(); ctx.ellipse(0, 0, 250, 38, 0, 0, Math.PI * 2); ctx.stroke();
  // Runes around the ring
  ctx.font = `15px ${SERIF}`; ctx.fillStyle = 'rgba(255,220,150,.75)'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  const runes = '☀☾★◆✦☽☀★◆☾✦★';
  for (let i = 0; i < runes.length; i++) {
    const a = (i / runes.length) * Math.PI * 2 + t * 0.05;
    ctx.fillText(runes[i], Math.cos(a) * 430, Math.sin(a) * 68);
  }
  ctx.restore();
}

// Robed duelist figure. side: 'player' (teal/gold, faces right) or
// 'enemy' (violet/magenta, faces left). opts: hit flash, cast pose, fallen.
export function drawHero(ctx, side, x, y, scale, t, opts = {}) {
  const foe = side === 'enemy';
  const dir = foe ? -1 : 1;
  const bob = Math.sin(t * 2 + (foe ? 2 : 0)) * 4;
  const robe = foe ? ['#6d28a8', '#3b1163'] : ['#0e7d8c', '#084a5e'];
  const trim = foe ? '#f06ba8' : '#ffd166';
  ctx.save();
  ctx.translate(x, y + bob);
  ctx.scale(scale * dir, scale);
  if (opts.fallen) { ctx.rotate(1.25); ctx.globalAlpha = 0.75; }
  if (opts.gray) ctx.filter = 'grayscale(.85) brightness(.8)';

  // Aura
  const ag = ctx.createRadialGradient(0, -60, 8, 0, -60, 105);
  ag.addColorStop(0, foe ? 'rgba(217,70,160,.30)' : 'rgba(45,200,220,.28)');
  ag.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = ag; ctx.fillRect(-110, -170, 220, 220);
  // Ground shadow
  ctx.fillStyle = 'rgba(0,0,0,.4)';
  ctx.beginPath(); ctx.ellipse(0, 6, 52, 11, 0, 0, Math.PI * 2); ctx.fill();

  // Robe (flowing triangle with a wavy hem)
  const rg = ctx.createLinearGradient(0, -140, 0, 4);
  rg.addColorStop(0, robe[0]); rg.addColorStop(1, robe[1]);
  ctx.fillStyle = rg;
  ctx.beginPath();
  ctx.moveTo(0, -138);
  ctx.bezierCurveTo(30, -110, 40, -55, 50, 0);
  for (let i = 0; i < 5; i++) ctx.quadraticCurveTo(38 - i * 19, 9 + Math.sin(t * 3 + i) * 3, 28 - i * 19, 0);
  ctx.bezierCurveTo(-42, -55, -30, -110, 0, -138);
  ctx.fill();
  ctx.strokeStyle = trim; ctx.lineWidth = 2.5; ctx.globalAlpha = 0.85; ctx.stroke(); ctx.globalAlpha = 1;
  ctx.fillStyle = 'rgba(255,255,255,.5)'; ctx.font = `13px ${SERIF}`;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('✦', -20, -44); ctx.fillText('✦', 24, -30); ctx.fillText('✦', -6, -18);
  // Sash + chest emblem
  ctx.strokeStyle = trim; ctx.lineWidth = 6;
  ctx.beginPath(); ctx.moveTo(-24, -78); ctx.lineTo(26, -62); ctx.stroke();
  ctx.fillStyle = trim; ctx.font = `26px ${SERIF}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(foe ? '☾' : '★', 2, -104);
  // Sleeves / arms — casting arm raised when opts.cast > 0
  const cast = opts.cast ?? 0;
  ctx.strokeStyle = robe[0]; ctx.lineCap = 'round';
  ctx.lineWidth = 17;
  ctx.beginPath(); ctx.moveTo(-14, -116); ctx.quadraticCurveTo(-38, -88, -34, -58); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(14, -116);
  ctx.quadraticCurveTo(40, -104 - cast * 34, 48, -84 - cast * 52); ctx.stroke();
  // Hand + orbiting spell orb
  const hx = 48, hy = -84 - cast * 52;
  ctx.fillStyle = '#f2c9a0'; ctx.beginPath(); ctx.arc(hx, hy, 8, 0, Math.PI * 2); ctx.fill();
  const og = ctx.createRadialGradient(hx + 8, hy - 12, 1, hx + 8, hy - 12, 17);
  og.addColorStop(0, '#ffffff'); og.addColorStop(0.4, trim); og.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = og; ctx.beginPath(); ctx.arc(hx + 8, hy - 12, 17, 0, Math.PI * 2); ctx.fill();
  // Head, hood and hair
  ctx.fillStyle = '#f2c9a0'; ctx.beginPath(); ctx.arc(0, -150, 21, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = foe ? '#2a0a45' : '#5b3a1e';
  ctx.beginPath(); ctx.arc(-3, -158, 22, Math.PI * 0.95, Math.PI * 2.05); ctx.fill();
  ctx.beginPath(); // hood peak
  ctx.moveTo(-24, -146); ctx.quadraticCurveTo(-6, -196, 16, -178);
  ctx.quadraticCurveTo(26, -166, 22, -148); ctx.quadraticCurveTo(0, -162, -24, -146);
  ctx.fillStyle = robe[1]; ctx.fill();
  ctx.strokeStyle = trim; ctx.lineWidth = 2; ctx.stroke();
  // Eyes (glowing) + mouth
  ctx.fillStyle = foe ? '#ff5d8f' : '#20304d';
  ctx.beginPath(); ctx.arc(7, -150, 2.6, 0, Math.PI * 2); ctx.arc(16, -150, 2.6, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(90,50,30,.8)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(11, -140, 5, 0.15 * Math.PI, 0.75 * Math.PI); ctx.stroke();
  // Circlet gem
  ctx.fillStyle = trim; ctx.save(); ctx.translate(9, -166); ctx.rotate(Math.PI / 4);
  ctx.fillRect(-4.5, -4.5, 9, 9); ctx.restore();

  if (opts.hit > 0) {
    ctx.globalAlpha = Math.min(0.55, opts.hit);
    ctx.fillStyle = '#ff3b30';
    ctx.beginPath(); ctx.ellipse(0, -82, 52, 92, 0, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = 1;
  }
  ctx.restore();
}

function wrap(ctx, s, maxW) {
  const words = s.split(' '); const lines = []; let cur = '';
  for (const w of words) {
    const next = cur ? cur + ' ' + w : w;
    if (ctx.measureText(next).width > maxW && cur) { lines.push(cur); cur = w; } else cur = next;
  }
  if (cur) lines.push(cur);
  return lines;
}

// A face-up card centred on (cx, cy). opts: rot, hover, dim (unaffordable),
// keyHint (number badge), glow (resonance-ready), alpha.
export function drawCard(ctx, cx, cy, w, card, opts = {}) {
  const h = w * 1.32, suit = SUITS[card.suit];
  ctx.save();
  ctx.translate(cx, cy); ctx.rotate(opts.rot ?? 0);
  ctx.globalAlpha = opts.alpha ?? 1;
  ctx.shadowColor = opts.hover ? suit.glow : 'rgba(0,0,0,.55)';
  ctx.shadowBlur = opts.hover ? 26 : 12; ctx.shadowOffsetY = opts.hover ? 10 : 5;
  const g = ctx.createLinearGradient(-w / 2, -h / 2, w / 2, h / 2);
  g.addColorStop(0, suit.c1); g.addColorStop(1, suit.c2);
  rr(ctx, -w / 2, -h / 2, w, h, w * 0.09); ctx.fillStyle = g; ctx.fill();
  ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
  ctx.lineWidth = opts.hover ? 3 : 2;
  ctx.strokeStyle = opts.glow ? '#ffe066' : 'rgba(255,235,190,.85)'; ctx.stroke();
  rr(ctx, -w / 2 + 4, -h / 2 + 4, w - 8, h - 8, w * 0.07);
  ctx.strokeStyle = 'rgba(255,255,255,.28)'; ctx.lineWidth = 1; ctx.stroke();

  const u = w / 122; // unit scale (design width 122)
  // Cost orb
  ctx.beginPath(); ctx.arc(-w / 2 + 17 * u, -h / 2 + 17 * u, 14 * u, 0, Math.PI * 2);
  const cg = ctx.createRadialGradient(-w / 2 + 12 * u, -h / 2 + 11 * u, 2, -w / 2 + 17 * u, -h / 2 + 17 * u, 15 * u);
  cg.addColorStop(0, '#bfe9ff'); cg.addColorStop(0.55, '#2f9be8'); cg.addColorStop(1, '#155e9e');
  ctx.fillStyle = cg; ctx.fill();
  ctx.lineWidth = 2; ctx.strokeStyle = '#eaf7ff'; ctx.stroke();
  txt(ctx, String(card.cost), -w / 2 + 17 * u, -h / 2 + 18 * u,
    { font: `800 ${19 * u}px ${SANS}`, color: opts.dim ? '#ffb3ab' : '#fff', align: 'center', shadow: 3 });
  // Suit icon
  txt(ctx, suit.icon, w / 2 - 16 * u, -h / 2 + 17 * u,
    { font: `${21 * u}px ${SERIF}`, color: suit.glow, align: 'center', shadow: 4 });
  // Name
  ctx.font = `800 ${13.5 * u}px ${SANS}`;
  const nameLines = wrap(ctx, card.name, w - 52 * u).slice(0, 2);
  nameLines.forEach((ln, i) => txt(ctx, ln, 2 * u, -h / 2 + (nameLines.length > 1 ? 12 + i * 14 : 17) * u,
    { font: `800 ${13.5 * u}px ${SANS}`, color: suit.ink, align: 'center', shadow: 3 }));

  // Art window: suit glyph over rays / rings, motif per type
  const ay = -h / 2 + 34 * u, ah = 52 * u;
  rr(ctx, -w / 2 + 8 * u, ay, w - 16 * u, ah, 7 * u);
  const ag = ctx.createLinearGradient(0, ay, 0, ay + ah);
  ag.addColorStop(0, 'rgba(10,12,40,.55)'); ag.addColorStop(1, 'rgba(10,12,40,.25)');
  ctx.fillStyle = ag; ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,.35)'; ctx.lineWidth = 1; ctx.stroke();
  ctx.save(); rr(ctx, -w / 2 + 8 * u, ay, w - 16 * u, ah, 7 * u); ctx.clip();
  ctx.strokeStyle = suit.glow; ctx.globalAlpha = 0.5; ctx.lineWidth = 1.6 * u;
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * 13 * u, ay + ah / 2 + Math.sin(a) * 10 * u);
    ctx.lineTo(Math.cos(a) * 46 * u, ay + ah / 2 + Math.sin(a) * 34 * u);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  txt(ctx, suit.icon, 0, ay + ah / 2 + 1, { font: `${40 * u}px ${SERIF}`, color: suit.glow, align: 'center', shadow: 8 });
  const motif = card.type === 'Attack' ? '⚔' : card.type === 'Guard' ? '⬟' : '✦';
  txt(ctx, motif, w / 2 - 20 * u, ay + ah - 11 * u, { font: `${15 * u}px ${SANS}`, align: 'center', shadow: 3 });
  ctx.restore();

  // Type + suit line
  txt(ctx, `${card.type} · ${suit.name}`, 0, ay + ah + 11 * u,
    { font: `700 ${10.5 * u}px ${SANS}`, color: suit.glow, align: 'center', shadow: 2 });
  // Rules text on a parchment strip
  const ty = ay + ah + 20 * u;
  rr(ctx, -w / 2 + 8 * u, ty, w - 16 * u, h / 2 - ty - 8 * u, 6 * u);
  ctx.fillStyle = 'rgba(255,248,230,.94)'; ctx.fill();
  ctx.font = `600 ${11.5 * u}px ${SANS}`;
  wrap(ctx, card.text, w - 26 * u).slice(0, 3).forEach((ln, i) =>
    txt(ctx, ln, 0, ty + (13 + i * 14) * u, { font: `600 ${11.5 * u}px ${SANS}`, color: '#2c2440', align: 'center' }));
  // Value badge
  const val = card.dmg ? `ATK ${card.dmg}${card.hits ? '×' + card.hits : ''}`
    : card.shield ? `DEF ${card.shield}` : card.heal ? `HEAL ${card.heal}` : '✦ SKILL';
  ctx.font = `800 ${13 * u}px ${SANS}`;
  const vw = ctx.measureText(val).width + 14 * u;
  rr(ctx, w / 2 - vw - 6 * u, h / 2 - 24 * u, vw, 19 * u, 9 * u);
  ctx.fillStyle = 'rgba(16,18,48,.88)'; ctx.fill();
  ctx.strokeStyle = suit.glow; ctx.lineWidth = 1.2; ctx.stroke();
  txt(ctx, val, w / 2 - vw / 2 - 6 * u, h / 2 - 14 * u,
    { font: `800 ${13 * u}px ${SANS}`, color: '#fff', align: 'center' });
  // Key hint badge
  if (opts.keyHint) {
    ctx.beginPath(); ctx.arc(-w / 2 + 13 * u, h / 2 - 13 * u, 9.5 * u, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(16,18,48,.9)'; ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,.7)'; ctx.lineWidth = 1; ctx.stroke();
    txt(ctx, String(opts.keyHint), -w / 2 + 13 * u, h / 2 - 12.5 * u,
      { font: `800 ${11 * u}px ${SANS}`, color: '#fff', align: 'center' });
  }
  if (opts.dim) {
    rr(ctx, -w / 2, -h / 2, w, h, w * 0.09);
    ctx.fillStyle = 'rgba(8,8,24,.52)'; ctx.fill();
  }
  ctx.restore();
}

export function drawCardBack(ctx, cx, cy, w, rot = 0, alpha = 1) {
  const h = w * 1.32;
  ctx.save(); ctx.translate(cx, cy); ctx.rotate(rot); ctx.globalAlpha = alpha;
  ctx.shadowColor = 'rgba(0,0,0,.5)'; ctx.shadowBlur = 10; ctx.shadowOffsetY = 4;
  const g = ctx.createLinearGradient(-w / 2, -h / 2, w / 2, h / 2);
  g.addColorStop(0, '#3b2a7a'); g.addColorStop(0.55, '#241a52'); g.addColorStop(1, '#150f38');
  rr(ctx, -w / 2, -h / 2, w, h, w * 0.09); ctx.fillStyle = g; ctx.fill();
  ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
  ctx.lineWidth = 2; ctx.strokeStyle = 'rgba(255,209,102,.8)'; ctx.stroke();
  rr(ctx, -w / 2 + 5, -h / 2 + 5, w - 10, h - 10, w * 0.07);
  ctx.strokeStyle = 'rgba(160,170,255,.45)'; ctx.lineWidth = 1; ctx.stroke();
  // Concentric star medallion
  for (const [r, c] of [[0.34, 'rgba(255,209,102,.75)'], [0.26, 'rgba(140,180,255,.6)']]) {
    ctx.beginPath(); ctx.arc(0, 0, w * r, 0, Math.PI * 2);
    ctx.strokeStyle = c; ctx.lineWidth = 1.6; ctx.stroke();
  }
  txt(ctx, '★', 0, 1, { font: `${w * 0.42}px ${SERIF}`, color: '#ffd166', align: 'center', shadow: 6 });
  txt(ctx, '☀', 0, -h / 2 + w * 0.17, { font: `${w * 0.17}px ${SERIF}`, color: 'rgba(255,209,102,.8)', align: 'center' });
  txt(ctx, '☾', 0, h / 2 - w * 0.17, { font: `${w * 0.17}px ${SERIF}`, color: 'rgba(196,181,253,.8)', align: 'center' });
  ctx.restore();
}

export function panel(ctx, x, y, w, h, { fill = 'rgba(13,17,44,.82)', stroke = 'rgba(255,209,102,.45)', r = 14 } = {}) {
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,.45)'; ctx.shadowBlur = 14; ctx.shadowOffsetY = 4;
  rr(ctx, x, y, w, h, r); ctx.fillStyle = fill; ctx.fill();
  ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
  ctx.lineWidth = 1.6; ctx.strokeStyle = stroke; ctx.stroke();
  ctx.restore();
}

export function hpBar(ctx, x, y, w, hp, maxHp, foe) {
  const frac = Math.max(0, Math.min(1, hp / maxHp));
  rr(ctx, x, y, w, 17, 8); ctx.fillStyle = 'rgba(0,0,0,.55)'; ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,.35)'; ctx.lineWidth = 1; ctx.stroke();
  if (frac > 0) {
    const g = ctx.createLinearGradient(x, y, x + w, y);
    if (foe) { g.addColorStop(0, '#e5488c'); g.addColorStop(1, '#ff7a59'); }
    else { g.addColorStop(0, '#22c55e'); g.addColorStop(1, '#a3e635'); }
    if (frac < 0.3) { g.addColorStop(0, '#ef4444'); g.addColorStop(1, '#f97316'); }
    rr(ctx, x + 1.5, y + 1.5, Math.max(8, (w - 3) * frac), 14, 7); ctx.fillStyle = g; ctx.fill();
  }
  txt(ctx, `♥ ${Math.max(0, Math.ceil(hp))} / ${maxHp}`, x + w / 2, y + 9,
    { font: `800 12.5px ${SANS}`, color: '#fff', align: 'center', shadow: 3 });
}

export function energyPips(ctx, x, y, energy, maxEnergy, alignRight = false) {
  for (let i = 0; i < maxEnergy; i++) {
    const px = alignRight ? x - i * 17 : x + i * 17;
    ctx.beginPath(); ctx.arc(px, y, 7.5, 0, Math.PI * 2);
    if (i < energy) {
      const g = ctx.createRadialGradient(px - 3, y - 3, 1, px, y, 9);
      g.addColorStop(0, '#d9f4ff'); g.addColorStop(0.55, '#38bdf8'); g.addColorStop(1, '#0369a1');
      ctx.fillStyle = g; ctx.fill();
      ctx.strokeStyle = '#e0f2fe'; ctx.lineWidth = 1.4; ctx.stroke();
      txt(ctx, '✦', px, y + 0.5, { font: `10px ${SANS}`, color: '#083344', align: 'center' });
    } else {
      ctx.fillStyle = 'rgba(10,14,38,.7)'; ctx.fill();
      ctx.strokeStyle = 'rgba(148,197,255,.4)'; ctx.lineWidth = 1.2; ctx.stroke();
    }
  }
}

export function button(ctx, x, y, w, h, label, { primary = false, hover = false, disabled = false, sub = '' } = {}) {
  ctx.save();
  ctx.shadowColor = primary && !disabled ? 'rgba(255,170,40,.55)' : 'rgba(0,0,0,.5)';
  ctx.shadowBlur = hover ? 22 : 12; ctx.shadowOffsetY = 4;
  const g = ctx.createLinearGradient(x, y, x, y + h);
  if (disabled) { g.addColorStop(0, '#3a3f5c'); g.addColorStop(1, '#262a42'); }
  else if (primary) { g.addColorStop(0, hover ? '#ffc94d' : '#ffb02e'); g.addColorStop(1, '#e07b12'); }
  else { g.addColorStop(0, hover ? '#3d4a8a' : '#2c3768'); g.addColorStop(1, '#1a2148'); }
  rr(ctx, x, y, w, h, h / 2.6); ctx.fillStyle = g; ctx.fill();
  ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
  ctx.lineWidth = 2; ctx.strokeStyle = primary ? '#ffe9b0' : 'rgba(170,190,255,.65)'; ctx.stroke();
  txt(ctx, label, x + w / 2, y + h / 2 - (sub ? 8 : 0),
    { font: `800 ${Math.min(19, h * 0.4)}px ${SANS}`, color: disabled ? '#9aa3c7' : primary ? '#3d2200' : '#eef2ff', align: 'center', shadow: primary ? 0 : 2 });
  if (sub) txt(ctx, sub, x + w / 2, y + h / 2 + 13, { font: `600 11px ${SANS}`, color: primary ? '#6b3d00' : '#aebbe8', align: 'center' });
  ctx.restore();
}

export { txt, SERIF, SANS };
