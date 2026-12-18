// Fully synthesized WebAudio SFX — no audio assets, no network.
let ctx = null;
let muted = false;

export function setMuted(m) { muted = m; }
export function isMuted() { return muted; }

function ac() {
  if (!ctx) {
    try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { return null; }
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, dur, { type = 'sine', gain = 0.16, slide = 0, delay = 0 } = {}) {
  const a = ac(); if (!a || muted) return;
  const t0 = a.currentTime + delay;
  const osc = a.createOscillator(), g = a.createGain();
  osc.type = type; osc.frequency.setValueAtTime(freq, t0);
  if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t0 + dur);
  g.gain.setValueAtTime(0, t0);
  g.gain.linearRampToValueAtTime(gain, t0 + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(g).connect(a.destination);
  osc.start(t0); osc.stop(t0 + dur + 0.05);
}

function noise(dur, { gain = 0.12, freq = 900, delay = 0 } = {}) {
  const a = ac(); if (!a || muted) return;
  const t0 = a.currentTime + delay;
  const len = Math.floor(a.sampleRate * dur);
  const buf = a.createBuffer(1, len, a.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = a.createBufferSource(); src.buffer = buf;
  const f = a.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = 0.8;
  const g = a.createGain(); g.gain.value = gain;
  src.connect(f).connect(g).connect(a.destination);
  src.start(t0);
}

export function sfx(name) {
  if (muted) return;
  switch (name) {
    case 'click': tone(660, 0.07, { type: 'triangle', gain: 0.1 }); break;
    case 'draw': noise(0.12, { gain: 0.06, freq: 2400 }); break;
    case 'play': noise(0.16, { gain: 0.1, freq: 1400 }); tone(440, 0.14, { type: 'triangle', slide: 220, gain: 0.08 }); break;
    case 'hit': noise(0.18, { gain: 0.2, freq: 500 }); tone(140, 0.22, { type: 'sawtooth', slide: -70, gain: 0.12 }); break;
    case 'bigHit': noise(0.32, { gain: 0.26, freq: 380 }); tone(90, 0.4, { type: 'sawtooth', slide: -40, gain: 0.16 }); break;
    case 'shield': tone(520, 0.18, { type: 'sine', slide: 260, gain: 0.1 }); tone(780, 0.22, { delay: 0.05, gain: 0.07 }); break;
    case 'heal': [523, 659, 784].forEach((f, i) => tone(f, 0.22, { type: 'sine', delay: i * 0.07, gain: 0.09 })); break;
    case 'burn': noise(0.3, { gain: 0.1, freq: 700 }); tone(220, 0.3, { type: 'triangle', slide: -90, gain: 0.07 }); break;
    case 'resonance': [880, 1175, 1568].forEach((f, i) => tone(f, 0.26, { type: 'triangle', delay: i * 0.05, gain: 0.08 })); break;
    case 'energy': tone(740, 0.16, { type: 'triangle', slide: 420, gain: 0.09 }); break;
    case 'turn': tone(392, 0.14, { type: 'triangle', gain: 0.09 }); tone(587, 0.18, { type: 'triangle', delay: 0.09, gain: 0.09 }); break;
    case 'win': [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, 0.42, { type: 'triangle', delay: i * 0.11, gain: 0.12 })); break;
    case 'lose': [392, 330, 262, 196].forEach((f, i) => tone(f, 0.5, { type: 'sine', delay: i * 0.16, gain: 0.12 })); break;
  }
}
