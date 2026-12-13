'use strict';
/* ==========================================================
   RUY OTHAKE PROJECT IV: HEX CODEX — Capítulo 1
   Visão de cima (top down)
   ========================================================== */
const $ = s => document.querySelector(s);
const cv = $('#game');
let ctx = cv.getContext('2d');
const lc = document.createElement('canvas'), lx = lc.getContext('2d');
const T = 16;
let W = 0, H = 0, DPR = 1, S = 1, portrait = false;

function resize() {
  DPR = Math.min(2, window.devicePixelRatio || 1);
  W = innerWidth; H = innerHeight;
  cv.width = lc.width = Math.round(W * DPR);
  cv.height = lc.height = Math.round(H * DPR);
  cv.style.width = W + 'px'; cv.style.height = H + 'px';
  portrait = H > W * 1.05;
  S = portrait ? W / 128 : Math.max(H / 150, W / 270);
  document.body.classList.toggle('portrait', portrait);
}
addEventListener('resize', resize);
resize();

const rnd = (a, b) => a + Math.random() * (b - a);
const NT = i => noiseTiles[(((i | 0) % 4) + 4) % 4];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const wait = ms => new Promise(r => setTimeout(r, ms));

/* ---------- ruído ---------- */
const noiseTiles = [];
for (let n = 0; n < 4; n++) {
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const g = c.getContext('2d'), im = g.createImageData(128, 128);
  for (let i = 0; i < im.data.length; i += 4) {
    const v = Math.random() * 255 | 0;
    im.data[i] = im.data[i + 1] = im.data[i + 2] = v; im.data[i + 3] = 255;
  }
  g.putImageData(im, 0, 0); noiseTiles.push(c);
}

/* ---------- fotos (preto e branco + versão lavanda) ---------- */
function loadFace(src, eyes, alt) {
  const f = { img: new Image(), gray: null, alt: null, ok: false, eyes };
  f.img.onload = () => {
    const mk = () => { const c = document.createElement('canvas'); c.width = c.height = 400; return c; };
    const c = mk(), g = c.getContext('2d'); g.drawImage(f.img, 0, 0, 400, 400);
    try {
      const d = g.getImageData(0, 0, 400, 400), p = d.data;
      const a = alt ? g.createImageData(400, 400) : null;
      for (let i = 0; i < p.length; i += 4) {
        let v = p[i] * 0.3 + p[i + 1] * 0.59 + p[i + 2] * 0.11;
        v = clamp((v - 128) * 1.5 + 122, 0, 255);
        p[i] = p[i + 1] = p[i + 2] = v;
        if (a) {
          const n = (Math.random() - 0.5) * 40, on = v + n > 112;
          a.data[i] = on ? 168 : 12; a.data[i + 1] = on ? 160 : 10; a.data[i + 2] = on ? 214 : 20; a.data[i + 3] = 255;
        }
      }
      g.putImageData(d, 0, 0);
      if (a) { const c2 = mk(); c2.getContext('2d').putImageData(a, 0, 0); f.alt = c2; }
    } catch (e) {}
    f.gray = c; f.ok = true;
  };
  f.img.src = src;
  return f;
}
const face = loadFace('img/nicolau.jpg', [[113, 180], [245, 152]], true);
const nathan = loadFace('img/nathan.jpg', [], false);
const dist = ['img/nicolau_d1.jpg', 'img/nicolau_d2.jpg'].map(src => { const i = new Image(); i.src = src; return i; });

/* ==========================================================
   ÁUDIO
   ========================================================== */
const A = {
  ctx: null, master: null, on: true, voiceOn: true, paiBuf: null, paiEl: null, droneGain: null, hum: null,
  init() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    this.paiEl = new Audio('audio/pai.mp3'); this.paiEl.preload = 'auto';
    this.choroEl = new Audio('audio/choro.mp3'); this.choroEl.preload = 'auto';
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    this.master = this.ctx.createGain(); this.master.gain.value = this.on ? 1 : 0;
    this.master.connect(this.ctx.destination);
    fetch('audio/pai.mp3').then(r => r.arrayBuffer())
      .then(b => new Promise((ok, no) => this.ctx.decodeAudioData(b, ok, no)))
      .then(buf => { this.paiBuf = buf; }).catch(() => {});
    fetch('audio/choro.mp3').then(r => r.arrayBuffer())
      .then(b => new Promise((ok, no) => this.ctx.decodeAudioData(b, ok, no)))
      .then(buf => { this.choroBuf = buf; }).catch(() => {});
    this.startDrone();
  },
  noiseBuf(sec) {
    const b = this.ctx.createBuffer(1, this.ctx.sampleRate * sec, this.ctx.sampleRate);
    const d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    return b;
  },
  startDrone() {
    const c = this.ctx, g = c.createGain(); g.gain.value = 0; g.connect(this.master); this.droneGain = g;
    [41, 41.6, 82.3].forEach((f, i) => {
      const o = c.createOscillator(); o.type = i === 2 ? 'triangle' : 'sine'; o.frequency.value = f;
      const og = c.createGain(); og.gain.value = i === 2 ? 0.015 : 0.06; o.connect(og).connect(g); o.start();
    });
    const n = c.createBufferSource(); n.buffer = this.noiseBuf(3); n.loop = true;
    const bp = c.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 260; bp.Q.value = 0.8;
    const ng = c.createGain(); ng.gain.value = 0.05;
    const lfo = c.createOscillator(); lfo.frequency.value = 0.07;
    const lg = c.createGain(); lg.gain.value = 0.035; lfo.connect(lg).connect(ng.gain); lfo.start();
    n.connect(bp).connect(ng).connect(g); n.start();
    g.gain.linearRampToValueAtTime(1, c.currentTime + 4);
  },
  ramp(param, v, t) {
    const now = this.ctx.currentTime;
    param.cancelScheduledValues(now); param.setValueAtTime(param.value, now); param.linearRampToValueAtTime(v, now + t);
  },
  drone(v, t = 1.5) { if (this.ctx) this.ramp(this.droneGain.gain, v, t); },
  /* chiado de fita VHS */
  tapeHum(on) {
    if (!this.ctx) return;
    if (on && !this.hum) {
      const c = this.ctx, g = c.createGain(); g.gain.value = 0; g.connect(this.master);
      const n = c.createBufferSource(); n.buffer = this.noiseBuf(2); n.loop = true;
      const hp = c.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 3500;
      const ng = c.createGain(); ng.gain.value = 0.05; n.connect(hp).connect(ng).connect(g); n.start();
      const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.value = 60;
      const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 180;
      const og = c.createGain(); og.gain.value = 0.05; o.connect(lp).connect(og).connect(g); o.start();
      this.hum = { g, n, o, lp };
      this.ramp(g.gain, 1, 0.3);
    } else if (!on && this.hum) {
      const h = this.hum; this.hum = null; this.ramp(h.g.gain, 0, 0.4);
      setTimeout(() => { try { h.n.stop(); h.o.stop(); } catch (e) {} }, 600);
    }
  },
  set(v) { this.on = v; if (this.master) this.master.gain.value = v ? 1 : 0; if (this.paiEl) this.paiEl.muted = !v; },
  burst(dur, type, freq, vol, q = 1) {
    if (!this.ctx || !this.on) return;
    const c = this.ctx, s = c.createBufferSource(); s.buffer = this.noiseBuf(dur);
    const f = c.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q;
    const g = c.createGain(), t = c.currentTime;
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f).connect(g).connect(this.master); s.start();
  },
  tone(freq, dur, vol = 0.12, type = 'sine') {
    if (!this.ctx || !this.on) return;
    const c = this.ctx, o = c.createOscillator(), g = c.createGain(), t = c.currentTime;
    o.type = type; o.frequency.value = freq;
    g.gain.setValueAtTime(vol, t); g.gain.setValueAtTime(vol, t + dur - 0.02); g.gain.linearRampToValueAtTime(0, t + dur);
    o.connect(g).connect(this.master); o.start(); o.stop(t + dur + 0.05);
  },
  step() { this.burst(0.08, 'lowpass', rnd(380, 520), 0.18); },
  blip() {
    if (!this.ctx || !this.on) return;
    const c = this.ctx, o = c.createOscillator(), g = c.createGain(), t = c.currentTime;
    o.type = 'triangle'; o.frequency.value = rnd(180, 230);
    g.gain.setValueAtTime(0.025, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.04);
    o.connect(g).connect(this.master); o.start(); o.stop(t + 0.05);
  },
  thud() {
    if (!this.ctx || !this.on) return;
    const c = this.ctx, o = c.createOscillator(), g = c.createGain(), t = c.currentTime;
    o.frequency.setValueAtTime(90, t); o.frequency.exponentialRampToValueAtTime(28, t + 1.2);
    g.gain.setValueAtTime(0.6, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 1.6);
    o.connect(g).connect(this.master); o.start(); o.stop(t + 1.7);
    this.burst(0.5, 'lowpass', 200, 0.4);
  },
  static(dur = 0.6, vol = 0.12) { this.burst(dur, 'highpass', 1800, vol, 0.5); },
  /* grito distorcido */
  scream() {
    if (!this.ctx || !this.on) return;
    const c = this.ctx, t = c.currentTime, dur = 2.1;
    const out = c.createGain(); out.connect(this.master);
    out.gain.setValueAtTime(0, t); out.gain.linearRampToValueAtTime(0.75, t + 0.06);
    out.gain.setValueAtTime(0.75, t + dur - 0.5); out.gain.linearRampToValueAtTime(0, t + dur);
    const ws = c.createWaveShaper(), curve = new Float32Array(1024);
    for (let i = 0; i < 1024; i++) { const x = i / 512 - 1; curve[i] = Math.tanh(x * 6); }
    ws.curve = curve; ws.connect(out);
    const lfo = c.createOscillator(); lfo.frequency.value = 11;
    const lg = c.createGain(); lg.gain.value = 45; lfo.connect(lg); lfo.start(t); lfo.stop(t + dur);
    [430, 517, 690, 1010].forEach((f, i) => {
      const o = c.createOscillator(); o.type = i % 2 ? 'sawtooth' : 'square';
      o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f * 1.45, t + 0.5);
      o.frequency.exponentialRampToValueAtTime(f * 0.6, t + dur);
      lg.connect(o.frequency);
      const g = c.createGain(); g.gain.value = 0.12; o.connect(g).connect(ws); o.start(t); o.stop(t + dur);
    });
    const n = c.createBufferSource(); n.buffer = this.noiseBuf(dur);
    const bp = c.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 1400; bp.Q.value = 0.7;
    const ng = c.createGain(); ng.gain.value = 0.5; n.connect(bp).connect(ng).connect(ws); n.start(t);
  },
  choro() {
    if (!this.on) return;
    if (this.ctx && this.choroBuf) {
      const s = this.ctx.createBufferSource(); s.buffer = this.choroBuf;
      const g = this.ctx.createGain(); g.gain.value = 1.2; s.connect(g).connect(this.master); s.start(); this.choroSrc = s; return;
    }
    if (!this.choroEl) this.choroEl = new Audio('audio/choro.mp3');
    this.choroEl.currentTime = 0; this.choroEl.play().catch(() => {});
  },
  stopChoro() { try { this.choroSrc && this.choroSrc.stop(); } catch (e) {} this.choroSrc = null; if (this.choroEl) this.choroEl.pause(); },
  pai() {
    if (!this.on) return;
    if (this.ctx && this.paiBuf) {
      const s = this.ctx.createBufferSource(); s.buffer = this.paiBuf;
      const g = this.ctx.createGain(); g.gain.value = 1.4; s.connect(g).connect(this.master); s.start(); return;
    }
    if (this.paiEl) { this.paiEl.currentTime = 0; this.paiEl.play().catch(() => {}); }
  },
};

/* ---------- voz robótica (síntese de voz do aparelho) ---------- */
const Voice = {
  ok: 'speechSynthesis' in window, v: null, cur: null,
  pick() {
    if (!this.ok) return;
    const vs = speechSynthesis.getVoices();
    this.v = vs.find(v => /pt[-_]BR/i.test(v.lang)) || vs.find(v => /^pt/i.test(v.lang)) || null;
  },
  unlock() { if (!this.ok) return; try { const u = new SpeechSynthesisUtterance(' '); u.volume = 0; speechSynthesis.speak(u); } catch (e) {} },
  say(text, done) {
    if (!this.ok || !A.voiceOn || !A.on) { done && setTimeout(done, 200); return; }
    try {
      speechSynthesis.cancel();
      if (!this.v) this.pick();
      const u = new SpeechSynthesisUtterance(text);
      u.lang = 'pt-BR'; if (this.v) u.voice = this.v;
      u.pitch = 0.05; u.rate = 0.82; u.volume = 1;
      let fired = false; const fin = () => { if (!fired) { fired = true; done && done(); } };
      u.onend = fin; u.onerror = fin; this.cur = u;
      speechSynthesis.speak(u);
      setTimeout(fin, 900 + text.length * 95);
    } catch (e) { done && setTimeout(done, 200); }
  },
  stop() { if (this.ok) try { speechSynthesis.cancel(); } catch (e) {} },
};
if (Voice.ok) { Voice.pick(); speechSynthesis.onvoiceschanged = () => Voice.pick(); }

/* ==========================================================
   MAPAS
   ========================================================== */
const HOUSE = {
  name: 'house',
  rows: [
    '############',
    '#..........#',
    '#..........#',
    '#..........#',
    '#..........#',
    '#..........#',
    '#..........#',
    '#..........#',
    '#..........#',
    '#####..#####',
    '####....####',
    '####....####',
    '####....####',
    '####....####',
    '####....####',
    '####....####',
    '#####..#####',
    '#..........#',
    '#..........#',
    '#..........#',
    '#..........#',
    '#..........#',
    '#..........#',
    '#..........#',
    '#..........#',
    '############',
  ],
  wall(x, y) { return y <= 9 ? '#262c38' : y <= 16 ? '#241f27' : '#2b221b'; },
  floor(x, y, px, py) {
    if (y <= 8) { rect('#271d16', px, py, T, T); rect('rgba(0,0,0,.25)', px, py + ((x % 2) ? 5 : 11), T, 1); }
    else if (y <= 16) { rect(((x + y) % 2) ? '#1e1b20' : '#19171b', px, py, T, T); }
    else { rect('#261b15', px, py, T, T); rect('rgba(0,0,0,.18)', px + ((y % 2) ? 4 : 12), py, 1, T); }
  },
};

const OFFICE = {
  name: 'office',
  rows: [
    '##############',
    '#.....##.....#',
    '#.....##.....#',
    '#.....##.....#',
    '#.....##.....#',
    '#.....##.....#',
    '###.######L###',
    '#...........S#',
    '#............#',
    '######..######',
    '#............#',
    '#............#',
    '#............#',
    '#............#',
    '#............#',
    '#............#',
    '#............#',
    '#............#',
    '######..######',
    'oooooooooooooo',
    'oooooooooooooo',
    'oooooooooooooo',
  ],
  wall(x, y) { return y <= 8 ? '#20262b' : '#252a31'; },
  floor(x, y, px, py) {
    if (y >= 19) { rect('#161616', px, py, T, T); if (y === 21) rect('#0f0f0f', px, py + 8, T, 8); rect('rgba(255,255,255,.03)', px, py, 1, T); }
    else if (y <= 5) { rect(((x + y) % 2) ? '#1b1f23' : '#181b1f', px, py, T, T); }
    else if (y <= 9) { rect('#17181b', px, py, T, T); rect('rgba(255,255,255,.025)', px, py + 15, T, 1); }
    else { rect(((x + y) % 2) ? '#23262c' : '#202328', px, py, T, T); rect('rgba(255,255,255,.03)', px, py, T, 1); }
  },
};

/* ==========================================================
   ESTADO
   ========================================================== */
const G = {
  mode: 'menu', map: HOUSE, t: 0, camX: 0, camY: 0, shake: 0, fade: 1, fadeTarget: 0,
  bulb: 1, bulbOffT: 0, tv: 1, tvOn: true, paused: false, vibe: true,
  controls: false, dialog: false, near: null, lastCall: 0, calls: 0,
  flashlight: false, noteRead: false, inside: false,
};
const P = { x: 64, y: 72, vx: 0, vy: 0, dir: 'down', phase: 0, lastStep: 0, moving: false };
const input = { jx: 0, jy: 0, kx: 0, ky: 0, keys: {} };

/* móveis: {x,y,w,h,solid,draw} — y+h define a profundidade */
let props = [], objs = [], zones = [];

function rect(c, x, y, w, h) { ctx.fillStyle = c; ctx.fillRect(x, y, w, h); }
function circ(c, x, y, r) { ctx.fillStyle = c; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill(); }

function buildHouse() {
  props = [
    // cama
    { x: 20, y: 22, w: 30, h: 46, solid: 1, draw() {
      rect('#2a1f1a', 20, 22, 30, 46); rect('#5a606b', 23, 25, 24, 10); rect('#26303d', 22, 36, 26, 30); rect('#1e2632', 22, 48, 26, 2); } },
    // escrivaninha com luminária e contrato
    { x: 124, y: 18, w: 48, h: 18, solid: 1, draw() {
      rect('#2b211a', 124, 18, 48, 18); rect('#3a2c22', 124, 18, 48, 2);
      rect('#bdb6a2', 136, 24, 12, 9); rect('#8a1d1d', 138, 30, 5, 1);
      circ('#6b5a3a', 162, 25, 5); circ('#e6c98a', 162, 25, 2); } },
    // cadeira
    { x: 140, y: 40, w: 12, h: 10, solid: 1, draw() { rect('#1d1712', 140, 40, 12, 10); rect('#2b211a', 140, 38, 12, 3); } },
    // guarda-roupa
    { x: 150, y: 96, w: 24, h: 44, solid: 1, draw() {
      rect('#2e231c', 150, 96, 24, 44); rect('#251c16', 152, 98, 9, 40); rect('#251c16', 163, 98, 9, 40); rect('#8a7a5a', 160, 116, 1, 4); rect('#8a7a5a', 163, 116, 1, 4); } },
    // tapete do quarto
    { x: 70, y: 70, w: 50, h: 30, floor: 1, draw() { rect('#2b2030', 70, 70, 50, 30); rect('#3a2a3a', 73, 73, 44, 24); } },
    // sala: sofá
    { x: 20, y: 296, w: 18, h: 60, solid: 1, draw() { rect('#3a2420', 20, 296, 18, 60); rect('#4a2e28', 24, 300, 12, 52); } },
    // estante
    { x: 156, y: 288, w: 18, h: 54, solid: 1, draw() {
      rect('#241b14', 156, 288, 18, 54); for (let i = 0; i < 4; i++) { rect('#171210', 158, 291 + i * 13, 14, 10); rect(['#4a2a1a', '#2a3a2a', '#5a4a2a', '#3a2a4a'][i], 159, 292 + i * 13, 4, 8); } } },
    // tapete da sala
    { x: 50, y: 300, w: 92, h: 70, floor: 1, draw() { rect('#2e1512', 50, 300, 92, 70); ctx.strokeStyle = '#4a221c'; ctx.lineWidth = 2; ctx.strokeRect(55, 305, 82, 60); } },
    // TV
    { x: 74, y: 384, w: 44, h: 14, solid: 1, draw() {
      rect('#141414', 74, 386, 44, 12); rect('#0d0d0d', 80, 378, 32, 12);
      if (G.tvOn) { ctx.save(); ctx.beginPath(); ctx.rect(82, 379, 28, 9); ctx.clip(); ctx.globalAlpha = .8;
        ctx.drawImage(NT(G.t * 20 | 0), rnd(-60, 0), rnd(-60, 0)); ctx.globalAlpha = .45; rect('#3c6fb0', 82, 379, 28, 9); ctx.restore(); } } },
    // poltrona com o pai (de costas)
    { x: 82, y: 330, w: 28, h: 30, solid: 1, draw() {
      rect('#3b2a22', 82, 340, 28, 20); rect('#4a3429', 80, 338, 5, 22); rect('#4a3429', 107, 338, 5, 22);
      rect('#121212', 87, 342, 18, 12);
      rect('#4a3429', 82, 333, 28, 8);
      circ('#0e0c0b', 96, 334, 7); circ('#1b1714', 96, 333, 6); } },
  ];
  objs = [
    { x: 142, y: 42, lines: [
      { who: '', text: 'Contrato de trabalho — HEX CODEX, Centro de Estudos sobre Comportamento, Memória e Percepção.' },
      { who: '', text: 'Cargo: vigia noturno. Turno: das 00h00 às 06h00.' },
      { who: '', text: 'Cláusula 13: o funcionário não deve, sob nenhuma circunstância, responder a chamados vindos do subsolo.' },
      { who: 'Reche', text: '...Quem escreve uma cláusula dessas num contrato?' }] },
    { x: 80, y: 24, lines: [
      { who: 'Reche', text: 'Dá pra ver o prédio da Hex Codex daqui. Tem uma luz acesa no último andar.' },
      { who: 'Reche', text: 'Estranho. O prédio deveria estar fechado.' }] },
    { x: 72, y: 190, lines: [
      { who: '', text: 'A porta do banheiro está trancada.' },
      { who: '', text: 'Lá dentro, a torneira pinga. Uma gota a cada segundo.' }] },
    { x: 120, y: 178, lines: [
      { who: '', text: 'Uma foto antiga da família.' },
      { who: '', text: 'Alguém rabiscou por cima de um dos rostos. Várias vezes.' }] },
    { x: 120, y: 232, lines: [{ who: '', text: 'O relógio do corredor parou à meia-noite.' }] },
  ];
  zones = [{ y: 316, fn: fatherTalk }];
}

function buildOffice() {
  props = [
    // sala de segurança: mesa com TV e videocassete
    { x: 20, y: 18, w: 60, h: 18, solid: 1, draw() {
      rect('#2a2d31', 20, 18, 60, 18); rect('#34383d', 20, 18, 60, 2);
      rect('#0d0d0d', 30, 16, 22, 16); rect('#1a1d22', 32, 18, 18, 11);
      if (G.mode === 'tape') { ctx.globalAlpha = .7; ctx.drawImage(NT(G.t * 20 | 0), 0, 0, 18, 11, 32, 18, 18, 11); ctx.globalAlpha = 1; }
      rect('#111', 56, 26, 18, 6); rect('#c0392b', 70, 28, 2, 1); } },
    { x: 42, y: 46, w: 12, h: 10, solid: 1, draw() { rect('#1d1f23', 42, 46, 12, 10); rect('#2a2d31', 42, 44, 12, 3); } },
    // monitores das câmeras
    { x: 82, y: 40, w: 12, h: 40, solid: 1, draw() {
      rect('#1b1d20', 82, 40, 12, 40);
      for (let i = 0; i < 3; i++) { rect('#0a0c0e', 84, 43 + i * 12, 8, 9); ctx.globalAlpha = .35; ctx.drawImage(NT(i + (G.t * 12 | 0)), 0, 0, 8, 9, 84, 43 + i * 12, 8, 9); ctx.globalAlpha = 1; } } },
    // armário
    { x: 18, y: 66, w: 16, h: 26, solid: 1, draw() { rect('#2b3036', 18, 66, 16, 26); rect('#20242a', 20, 68, 12, 22); } },
    // recepção
    { x: 64, y: 196, w: 96, h: 20, solid: 1, draw() {
      rect('#2c2a28', 64, 196, 96, 20); rect('#3a3734', 64, 196, 96, 3);
      rect('#111', 120, 199, 14, 9); rect('#2a4a3a', 121, 200, 12, 6);
      if (!G.noteRead) { rect('#d8d0b8', 88, 202, 9, 7); rect('#8a1d1d', 89, 204, 6, 1); } } },
    // cadeiras de espera
    { x: 18, y: 232, w: 14, h: 44, solid: 1, draw() { for (let i = 0; i < 3; i++) { rect('#1c2a33', 18, 232 + i * 15, 14, 12); rect('#243844', 18, 232 + i * 15, 3, 12); } } },
    // plantas
    { x: 20, y: 166, w: 12, h: 12, solid: 1, draw() { rect('#2a2420', 21, 170, 10, 8); circ('#1e3322', 26, 167, 7); circ('#284a2e', 24, 165, 4); } },
    { x: 192, y: 166, w: 12, h: 12, solid: 1, draw() { rect('#2a2420', 193, 170, 10, 8); circ('#1e3322', 198, 167, 7); circ('#284a2e', 200, 165, 4); } },
    // logo no chão
    { x: 84, y: 238, w: 56, h: 30, floor: 1, draw() {
      ctx.strokeStyle = 'rgba(160,30,30,.35)'; ctx.lineWidth = 2; ctx.beginPath();
      for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; ctx.lineTo(112 + Math.cos(a) * 14, 253 + Math.sin(a) * 14); }
      ctx.closePath(); ctx.stroke(); } },
    // poste na calçada
    { x: 36, y: 318, w: 6, h: 6, solid: 1, draw() { circ('#111', 39, 321, 3); } },
  ];
  objs = [
    { x: 92, y: 220, id: 'note', lines: [
      { who: '', text: 'Um bilhete na recepção:' },
      { who: '', text: '"Reche, seja bem-vindo à Hex Codex. Sua primeira missão: assistir à fita de treinamento na sala de segurança."' },
      { who: '', text: '"Não pule nenhuma parte. — Coordenação"' }],
      after() { G.noteRead = true; objective('assista à fita de treinamento'); } },
    { x: 41, y: 40, id: 'tv', lines: [] },
    { x: 88, y: 60, lines: [
      { who: '', text: 'Monitores das câmeras de segurança.' },
      { who: '', text: 'Câmera 4, subsolo: só estática.' }] },
    { x: 168, y: 116, lines: [
      { who: '', text: 'LABORATÓRIO DE PERCEPÇÃO — ACESSO RESTRITO.' },
      { who: '', text: 'Lá dentro, uma voz gravada repete a mesma palavra. Sem parar.' }] },
    { x: 186, y: 124, lines: [
      { who: '', text: 'SUBSOLO.' },
      { who: '', text: 'A porta está trancada. Pelo lado de dentro.' }] },
    { x: 176, y: 160, lines: [{ who: '', text: 'Elevador. Uma folha colada: "FORA DE SERVIÇO".' }] },
  ];
  zones = [{ y: 286, up: 1, fn() { if (!G.inside) { G.inside = true; if (!G.noteRead) objective('procure instruções na recepção'); } } }];
}

/* ---------- colisão ---------- */
function solidTile(tx, ty) {
  const r = G.map.rows[ty]; if (!r) return true;
  const c = r[tx]; return c === undefined || c === '#' || c === 'L' || c === 'S';
}
function blocked(x, y) {
  const hw = 4, hh = 3;
  for (const [cx, cy] of [[x - hw, y - hh], [x + hw, y - hh], [x - hw, y], [x + hw, y]])
    if (solidTile(Math.floor(cx / T), Math.floor(cy / T))) return true;
  for (const p of props) if (p.solid && x + hw > p.x && x - hw < p.x + p.w && y > p.y && y - hh < p.y + p.h) return true;
  return false;
}

/* ==========================================================
   DESENHO DO MAPA
   ========================================================== */
function drawTiles(x0, y0, x1, y1) {
  const m = G.map, rows = m.rows;
  for (let ty = Math.max(0, y0); ty <= Math.min(rows.length - 1, y1); ty++) {
    for (let tx = Math.max(0, x0); tx <= Math.min(rows[ty].length - 1, x1); tx++) {
      const c = rows[ty][tx], px = tx * T, py = ty * T;
      if (c === '.' || c === 'o') {
        m.floor(tx, ty, px, py);
        const up = rows[ty - 1] && rows[ty - 1][tx];
        if (up && up !== '.' && up !== 'o') { const g = ctx.createLinearGradient(0, py, 0, py + 7); g.addColorStop(0, 'rgba(0,0,0,.55)'); g.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = g; ctx.fillRect(px, py, T, 7); }
        const lf = rows[ty][tx - 1];
        if (lf && lf !== '.' && lf !== 'o') { const g = ctx.createLinearGradient(px, 0, px + 4, 0); g.addColorStop(0, 'rgba(0,0,0,.4)'); g.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = g; ctx.fillRect(px, py, 4, T); }
        continue;
      }
      const below = rows[ty + 1] && rows[ty + 1][tx];
      const face = below === '.' || below === 'o';
      if (face || c === 'L' || c === 'S') {
        rect(m.wall(tx, ty), px, py, T, T);
        rect('rgba(0,0,0,.35)', px, py, T, 3);
        rect('rgba(0,0,0,.4)', px, py + T - 2, T, 2);
        rect('rgba(255,255,255,.03)', px, py + 3, 1, T - 5);
      } else rect('#060608', px, py, T, T);
      if (c === 'L') { rect('#3a3f46', px + 2, py + 2, 12, 14); rect('#8a1d1d', px + 4, py + 5, 8, 2); rect('#999', px + 11, py + 10, 1, 2); }
      if (c === 'S') { rect('#2c2a26', px + 2, py + 1, 12, 15); rect('#6b5a1a', px + 4, py + 3, 8, 2); rect('#111', px + 6, py + 8, 4, 4); }
    }
  }
  if (m === HOUSE) {
    // janela do quarto
    rect('#0a0c10', 72, 1, 24, 14); rect('#16243c', 74, 3, 20, 10); circ('#cfd8e6', 89, 6, 2.5); rect('#0a0c10', 83, 3, 1, 10);
    rect('#3d1616', 104, 3, 10, 11);                          // pôster
    rect('#0a0c10', 32, 258, 20, 12); rect('#121a28', 34, 260, 16, 8); // janela da sala
    rect('#3a1a1a', 30, 256, 4, 16); rect('#3a1a1a', 50, 256, 4, 16);
    // corredor: porta do banheiro (parede esquerda), foto e relógio (parede direita)
    rect('#231c18', 59, 180, 5, 20); rect('#8a7a5a', 62, 189, 1, 2);
    rect('#2a2118', 128, 172, 5, 12); rect('#3b3a36', 129, 174, 3, 8);
    circ('#b9b09c', 130, 226, 3); rect('#111', 130, 224, .6, 2);
  }
  if (m === OFFICE) {
    ctx.font = 'bold 7px monospace'; ctx.fillStyle = 'rgba(190,40,40,.75)'; ctx.fillText('HEX CODEX', 20, 155);
    rect('#2f3338', 160, 146, 26, 14); rect('#3d4248', 172, 146, 1, 14);     // elevador
    rect('#0f3a1f', 104, 283, 16, 4); rect('#2be070', 106, 284, 12, 2);     // saída
    // portas de vidro
    ctx.fillStyle = 'rgba(120,160,190,.12)'; ctx.fillRect(96, 288, 32, 16);
    rect('rgba(160,190,210,.35)', 96, 288, 32, 1); rect('rgba(160,190,210,.35)', 112, 288, 1, 16);
    ctx.font = '6px monospace'; ctx.fillStyle = 'rgba(200,200,200,.5)'; ctx.fillText('SEGURANÇA', 30, 92);
  }
}

function drawPlayer() {
  const { x, y, dir } = P, mv = P.moving ? 1 : 0, ph = P.phase;
  ctx.save(); ctx.translate(x, y); ctx.scale(1.15, 1.15);
  const l = Math.sin(ph) * 2 * mv, bob = Math.abs(Math.sin(ph)) * 0.8 * mv;
  if (dir === 'left' || dir === 'right') { rect('#1c1f26', -3 + l, -6, 3, 6); rect('#1c1f26', 0 - l, -6, 3, 6); }
  else { rect('#1c1f26', -4, -6 - Math.max(0, l), 3, 6); rect('#1c1f26', 1, -6 - Math.max(0, -l), 3, 6); }
  ctx.translate(0, -bob);
  rect('#2c3340', -5, -15, 10, 10); rect('#252b36', -5, -7, 10, 2);
  if (dir === 'left' || dir === 'right') rect('#232a35', -1.5 + (dir === 'left' ? -l : l) * 0.6, -14, 3, 8);
  else { rect('#232a35', -7, -14 + l * 0.5, 2.5, 8); rect('#232a35', 4.5, -14 - l * 0.5, 2.5, 8); }
  circ('#d9c7b0', 0, -20, 5);
  if (dir === 'up') circ('#16110d', 0, -20.5, 5.2);
  else if (dir === 'down') { ctx.fillStyle = '#16110d'; ctx.beginPath(); ctx.arc(0, -21.5, 5.4, Math.PI, Math.PI * 2); ctx.fill(); rect('#16110d', -5.4, -22, 2, 4); rect('#111', -2.3, -19.5, 1.2, 1.4); rect('#111', 1.1, -19.5, 1.2, 1.4); }
  else { const s = dir === 'left' ? -1 : 1; ctx.fillStyle = '#16110d'; ctx.beginPath(); ctx.arc(-s * 0.8, -21.5, 5.4, Math.PI, Math.PI * 2); ctx.fill(); circ('#16110d', -s * 3, -20, 3.5); rect('#111', s * 2.5 - 0.6, -19.5, 1.2, 1.4); }
  ctx.restore();
}

/* ==========================================================
   RENDER DO MUNDO
   ========================================================== */
function viewSize() { return [W / S, H / S]; }
function updateCamera(snap) {
  const [vw, vh] = viewSize(), mw = G.map.rows[0].length * T, mh = G.map.rows.length * T;
  let tx = P.x - vw / 2, ty = P.y - 12 - vh / 2;
  tx = vw >= mw ? (mw - vw) / 2 : clamp(tx, 0, mw - vw);
  ty = vh >= mh ? (mh - vh) / 2 : clamp(ty, 0, mh - vh);
  if (snap) { G.camX = tx; G.camY = ty; } else { G.camX += (tx - G.camX) * 0.12; G.camY += (ty - G.camY) * 0.12; }
}

function lightsFor() {
  const L = [];
  if (G.map === HOUSE) {
    L.push([84, 14, 60, 0.6], [162, 26, 55, 0.95], [96, 205, 75, 0.9 * G.bulb], [96, 384, 90, 0.85 * G.tv * (G.tvOn ? 1 : 0)], [42, 266, 40, 0.4]);
    L.push([P.x, P.y - 10, 70, 0.7]);
  } else {
    L.push([39, 318, 80, 0.9], [112, 286, 50, 0.65], [127, 205, 44, 0.65], [100, 122, 60, 0.6 * G.bulb], [88, 60, 34, 0.55],
      [56, 236, 80, 0.45], [170, 236, 80, 0.45], [50, 50, 70, 0.45], [160, 130, 60, 0.35], [112, 176, 70, 0.4]);
    if (G.mode === 'tape' || G.mode === 'after') L.push([41, 26, 70, 0.8 * G.tv]);
    L.push([P.x, P.y - 10, 62, 0.7]);
  }
  return L;
}

function renderWorld() {
  const sx = (Math.random() - 0.5) * G.shake * 8, sy = (Math.random() - 0.5) * G.shake * 6;
  const cam = [G.camX, G.camY];
  ctx.save();
  ctx.setTransform(DPR * S, 0, 0, DPR * S, (-cam[0] * S + sx) * DPR, (-cam[1] * S + sy) * DPR);
  const [vw, vh] = viewSize();
  drawTiles(Math.floor(cam[0] / T) - 1, Math.floor(cam[1] / T) - 1, Math.ceil((cam[0] + vw) / T) + 1, Math.ceil((cam[1] + vh) / T) + 1);
  props.filter(p => p.floor).forEach(p => p.draw());
  ctx.fillStyle = 'rgba(0,0,0,.32)';
  props.filter(p => p.solid).forEach(p => { ctx.beginPath(); ctx.roundRect ? ctx.roundRect(p.x + 2, p.y + 3, p.w, p.h, 3) : ctx.rect(p.x + 2, p.y + 3, p.w, p.h); ctx.fill(); });
  if (G.mode !== 'menu') { ctx.fillStyle = 'rgba(0,0,0,.4)'; ctx.beginPath(); ctx.ellipse(P.x + 1, P.y + 1, 7, 3, 0, 0, 7); ctx.fill(); }
  const list = props.filter(p => !p.floor).map(p => ({ y: p.y + p.h, d: () => p.draw() }));
  if (G.mode !== 'menu') list.push({ y: P.y, d: drawPlayer });
  list.sort((a, b) => a.y - b.y).forEach(o => o.d());
  // chuva lá fora
  if (G.map === OFFICE) {
    ctx.strokeStyle = 'rgba(170,190,220,.35)'; ctx.lineWidth = 0.6; ctx.beginPath();
    for (const d of rain) { d.y += 5; d.x -= 1; if (d.y > 352) { d.y = 304 + rnd(-30, 0); d.x = rnd(0, 240); }
      if (d.y > 304) { ctx.moveTo(d.x, d.y); ctx.lineTo(d.x - 1.2, d.y + 5); } }
    ctx.stroke();
    if (Math.random() < 0.3) { ctx.strokeStyle = 'rgba(170,190,220,.4)'; ctx.beginPath(); ctx.arc(rnd(0, 224), rnd(308, 350), rnd(1, 3), 0, 7); ctx.stroke(); }
  }
  // lâmpada / luz do teto
  if (G.map === HOUSE) circ(G.bulb > 0.5 ? '#f1e0b0' : '#3a352a', 96, 205, 2.5);
  else circ(G.bulb > 0.5 ? '#c0392b' : '#3a1210', 100, 122, 2);
  ctx.restore();

  /* escuridão + luzes */
  const toScr = (wx, wy) => [((wx - cam[0]) * S + sx) * DPR, ((wy - cam[1]) * S + sy) * DPR];
  lx.setTransform(1, 0, 0, 1, 0, 0); lx.globalCompositeOperation = 'source-over';
  lx.clearRect(0, 0, lc.width, lc.height);
  lx.fillStyle = 'rgba(0,0,0,0.58)'; lx.fillRect(0, 0, lc.width, lc.height);
  lx.globalCompositeOperation = 'destination-out';
  for (const [wx, wy, wr, a] of lightsFor()) {
    if (a <= 0.01) continue;
    const [x, y] = toScr(wx, wy), r = wr * S * DPR;
    const g = lx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, `rgba(0,0,0,${a})`); g.addColorStop(0.5, `rgba(0,0,0,${a * 0.5})`); g.addColorStop(1, 'rgba(0,0,0,0)');
    lx.fillStyle = g; lx.fillRect(x - r, y - r, r * 2, r * 2);
  }
  // lanterna
  if (G.flashlight) {
    const ang = { up: -Math.PI / 2, down: Math.PI / 2, left: Math.PI, right: 0 }[P.dir];
    const [x, y] = toScr(P.x, P.y - 10), r = 120 * S * DPR;
    const g = lx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, 'rgba(0,0,0,.95)'); g.addColorStop(0.7, 'rgba(0,0,0,.6)'); g.addColorStop(1, 'rgba(0,0,0,0)');
    lx.fillStyle = g; lx.beginPath(); lx.moveTo(x, y); lx.arc(x, y, r, ang - 0.42, ang + 0.42); lx.closePath(); lx.fill();
  }
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.drawImage(lc, 0, 0);

  ctx.globalCompositeOperation = 'lighter';
  const tint = (wx, wy, wr, col) => {
    const [x, y] = toScr(wx, wy), r = wr * S * DPR;
    const g = ctx.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, col); g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2);
  };
  if (G.map === HOUSE) {
    tint(162, 26, 40, 'rgba(120,70,20,.22)');
    if (G.bulb > 0.5) tint(96, 205, 50, 'rgba(110,90,50,.14)');
    if (G.tvOn) tint(96, 384, 70, `rgba(30,60,120,${0.25 * G.tv})`);
    tint(84, 14, 50, 'rgba(40,60,100,.12)');
  } else {
    tint(39, 318, 55, 'rgba(140,110,50,.16)');
    tint(112, 286, 30, 'rgba(20,140,60,.16)');
    if (G.bulb > 0.5) tint(100, 122, 40, 'rgba(160,20,20,.2)');
    if (G.mode === 'tape' || G.mode === 'after') tint(41, 26, 50, `rgba(40,70,140,${0.3 * G.tv})`);
  }
  // feixe de luar e poeira no ar
  ctx.save(); ctx.setTransform(DPR * S, 0, 0, DPR * S, (-cam[0] * S + sx) * DPR, (-cam[1] * S + sy) * DPR);
  if (G.map === HOUSE) {
    const g = ctx.createLinearGradient(0, 14, 0, 110); g.addColorStop(0, 'rgba(90,120,180,.22)'); g.addColorStop(1, 'rgba(90,120,180,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(74, 14); ctx.lineTo(94, 14); ctx.lineTo(118, 110); ctx.lineTo(70, 110); ctx.fill();
  }
  const LT = lightsFor();
  for (const m of motes) {
    m.x += Math.sin(G.t * 0.3 + m.p) * 0.05; m.y += Math.cos(G.t * 0.25 + m.p) * 0.04 - 0.01;
    const lt = LT[m.l % 3]; if (!lt) continue;
    const dx = m.x, dy = m.y, a = 0.5 * (0.5 + 0.5 * Math.sin(G.t * 1.3 + m.p));
    ctx.fillStyle = `rgba(255,235,200,${a * 0.5})`; ctx.fillRect(lt[0] + dx, lt[1] + dy, 0.8, 0.8);
  }
  ctx.restore();
  ctx.globalCompositeOperation = 'source-over';
}
const rain = Array.from({ length: 90 }, () => ({ x: rnd(0, 240), y: rnd(280, 352) }));
const motes = Array.from({ length: 36 }, (_, i) => ({ x: rnd(-30, 30), y: rnd(-25, 25), p: rnd(0, 7), l: i }));

function postFX() {
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.save(); ctx.globalAlpha = 0.035; ctx.translate(rnd(0, 128), rnd(0, 128));
  ctx.fillStyle = ctx.createPattern(NT(Math.random() * 4), 'repeat');
  ctx.fillRect(-128, -128, cv.width + 128, cv.height + 128); ctx.restore();
  const cx = cv.width / 2, cy = cv.height / 2;
  const vg = ctx.createRadialGradient(cx, cy, Math.min(cv.width, cv.height) * 0.45, cx, cy, Math.max(cv.width, cv.height) * 0.8);
  vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,.5)');
  ctx.fillStyle = vg; ctx.fillRect(0, 0, cv.width, cv.height);
  if (G.fade > 0.001) { ctx.fillStyle = `rgba(0,0,0,${G.fade})`; ctx.fillRect(0, 0, cv.width, cv.height); }
}

/* ==========================================================
   FITA DE TREINAMENTO (analog horror)
   ========================================================== */
const TAPE = [
  { k: 'bars', d: 3 },
  { k: 'psa', d: 4.2 },
  { k: 'logo', d: 4.5, say: 'Bem-vindo ao Hex Codex. Centro de Estudos sobre Comportamento, Memória e Percepção.' },
  { k: 'slide', n: 1, title: 'Olá, novo colaborador!', body: 'Esta fita vai prepará-lo para o seu primeiro turno como vigia noturno.', say: 'Olá, novo colaborador! Esta fita vai prepará-lo para o seu primeiro turno como vigia noturno.', d: 3.5 },
  { k: 'slide', n: 2, title: 'O que fazemos', body: 'Aqui estudamos como as pessoas se comportam, como se lembram e como percebem o mundo ao seu redor.', say: 'Aqui estudamos como as pessoas se comportam, como se lembram, e como percebem o mundo ao seu redor.', d: 4, icon: 'brain' },
  { k: 'slide', n: 3, title: 'Nossos fundadores', body: 'Fundado em 1994 por Nicolau e Nathan.', say: 'O Hex Codex foi fundado em mil novecentos e noventa e quatro por dois criadores. Nicolau. E Nathan.', d: 4.5, photos: 1 },
  { k: 'missing', d: 10.6 },
  { k: 'slide', n: 4, title: 'Regra nº 1', body: 'Faça uma ronda completa pelo prédio a cada hora.', say: 'Regra número um. Faça uma ronda completa pelo prédio a cada hora.', d: 3.2, icon: 'clock' },
  { k: 'slide', n: 5, title: 'Regra nº 2', body: 'As portas do subsolo devem permanecer fechadas.', say: 'Regra número dois. As portas do subsolo devem permanecer fechadas.', d: 3.2, icon: 'door' },
  { k: 'slide', n: 6, title: 'Regra nº 3', body: 'Se ouvir alguém digitando, não responda.', say: 'Regra número três. Se ouvir alguém digitando, não responda.', d: 3.2, icon: 'keys' },
  { k: 'slide', n: 7, title: 'Regra nº 4', body: 'Se encontrar alguém conhecido dentro do prédio, não converse com ele. Você está sozinho.', say: 'Regra número quatro. Se encontrar alguém conhecido dentro do prédio, não converse com ele. Você está sozinho.', d: 3.5, icon: 'eye' },
  { k: 'slide', n: 8, title: 'Regra nº 5', body: 'Não procure pelos fundadores.', say: 'Regra número cinco. Não procure pelos fundadores.', d: 3.2, icon: 'stop' },
  { k: 'slide', n: 9, title: 'Obrigado!', body: 'Tenha uma ótima noite.', say: 'Obrigado pela atenção. Tenha uma ótima noite.', d: 3.5 },
  { k: 'endcard', d: 2.5 },
  { k: 'static', d: 1.6 },
];
const TP = { i: 0, t: 0, spoke: false, said: false, clock: 0, fired: {} };
const TW = 320, TH = 240, TS = 1.5;
const tc = document.createElement('canvas'); tc.width = TW * TS; tc.height = TH * TS;
const tctx = tc.getContext('2d');
const blurC = document.createElement('canvas'); blurC.width = blurC.height = 48;

/* música de fita corporativa (com "wow" de VHS) */
const Music = {
  iv: null, step: 0,
  chords: [[261.6, 329.6, 392], [220, 261.6, 329.6], [174.6, 220, 261.6], [196, 246.9, 293.7]],
  mel: [523.3, 659.3, 784, 659.3, 587.3, 523.3, 587.3, 659.3, 698.5, 659.3, 587.3, 523.3, 493.9, 523.3, 587.3, 392],
  note(f, t0, dur, type, vol) {
    const c = A.ctx, o = c.createOscillator(), g = c.createGain();
    o.type = type; o.frequency.value = f; o.detune.value = rnd(-14, 14);
    const w = c.createOscillator(), wg = c.createGain(); w.frequency.value = 0.8; wg.gain.value = 9;
    w.connect(wg).connect(o.detune); w.start(t0); w.stop(t0 + dur + 0.1);
    g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(vol, t0 + 0.03);
    g.gain.setValueAtTime(vol, t0 + dur * 0.7); g.gain.linearRampToValueAtTime(0, t0 + dur);
    const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 2400;
    o.connect(lp).connect(g).connect(A.master); o.start(t0); o.stop(t0 + dur + 0.05);
  },
  bar() {
    if (!A.ctx || !A.on) return;
    const t = A.ctx.currentTime + 0.05, ch = this.chords[this.step % 4];
    ch.forEach(f => this.note(f, t, 1.9, 'triangle', 0.035));
    this.note(ch[0] / 2, t, 1.9, 'sine', 0.06);
    for (let i = 0; i < 4; i++) this.note(this.mel[(this.step * 4 + i) % 16], t + i * 0.48, 0.4, 'square', 0.018);
    this.step++;
  },
  start() { if (this.iv) return; this.step = 0; this.bar(); this.iv = setInterval(() => this.bar(), 1920); },
  stop() { clearInterval(this.iv); this.iv = null; },
};

function startTape() {
  G.mode = 'tape'; setControls(false); objective(''); $('#hud').classList.remove('show');
  A.drone(0, 1); A.tone(1000, 0.08, 0.05);
  TP.i = 0; TP.t = 0; TP.spoke = false; TP.said = true; TP.clock = 0; TP.fired = {};
  G.fade = 1; G.fadeTarget = 0;
  setTimeout(() => A.tapeHum(true), 400);
}
function tapeNext() {
  TP.i++; TP.t = 0; TP.spoke = false; TP.said = true; TP.fired = {};
  const st = TAPE[TP.i];
  if (!st) { endTape(); return; }
  if (st.k === 'logo') Music.start();
  if (st.k === 'missing') Music.stop();
  if (TAPE[TP.i - 1] && TAPE[TP.i - 1].k === 'missing') { A.stopChoro(); Music.start(); }
  if (st.k === 'static') Music.stop();
}
function at(name, time, fn) { if (TP.t >= time && !TP.fired[name]) { TP.fired[name] = 1; fn(); } }

function updateTape(dt) {
  const st = TAPE[TP.i]; if (!st) return;
  TP.t += dt; TP.clock += dt;
  if (st.k === 'bars') at('tone', 0, () => A.tone(1000, st.d - 0.4, 0.05));
  if (st.say && !TP.spoke && TP.t > 0.4) { TP.spoke = true; TP.said = false; Voice.say(st.say, () => { TP.said = true; }); }
  if (st.k === 'psa') { at('eas', 0.2, () => { A.tone(853, 1.6, 0.06, 'square'); A.tone(960, 1.6, 0.06, 'square'); }); }
  if (st.k === 'missing') {
    at('st', 0.3, () => { A.static(0.5, 0.25); Voice.say('Ni. Nico. Nicolau.', () => {}); });
    at('choro', 3.0, () => { Voice.stop(); A.static(0.3, 0.2); A.choro(); A.tone(48, 6, 0.07, 'sawtooth'); });
    at('flash', 5.0, () => { A.thud(); vibrate([200, 60, 200]); });
    at('cut', 9.0, () => { A.stopChoro(); A.static(1.4, 0.35); vibrate(300); });
  }
  if (TP.t >= st.d && TP.said) tapeNext();
}

function wrapText(text, maxW) {
  const out = [];
  for (const para of text.split('\n')) {
    let line = '';
    for (const w of para.split(' ')) {
      const test = line ? line + ' ' + w : w;
      if (ctx.measureText(test).width > maxW && line) { out.push(line); line = w; } else line = test;
    }
    out.push(line);
  }
  return out;
}

/* ---- desenhos da fita (coordenadas 320x240) ---- */
const SANS = "Arial, Helvetica, sans-serif", VCR = "'VT323', 'Courier New', monospace", BLACK = "'Arial Black', Arial, sans-serif", SERIF = "'Times New Roman', Times, serif";
function hexPath(x, y, r, rot = 0) { ctx.beginPath(); for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2 + rot; ctx.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); } ctx.closePath(); }
function txt(t, x, y, size, col, weight = 'bold', align = 'center', fam = SANS) { ctx.font = `${weight} ${size}px ${fam}`; ctx.textAlign = align; ctx.fillStyle = col; ctx.fillText(t, x, y); }
function fitFont(t, maxW, size, fam, weight = 'normal') { let f = size; ctx.font = `${weight} ${f}px ${fam}`; while (ctx.measureText(t).width > maxW && f > 6) { f--; ctx.font = `${weight} ${f}px ${fam}`; } return f; }

/* mascote: Hexo */
function drawHexo(x, y, s, t) {
  const bob = Math.sin(t * 3) * 2;
  ctx.save(); ctx.translate(x, y + bob); ctx.scale(s, s);
  ctx.fillStyle = 'rgba(0,0,0,.18)'; ctx.beginPath(); ctx.ellipse(0, 30 - bob, 18, 4, 0, 0, 7); ctx.fill();
  ctx.strokeStyle = '#7a3a12'; ctx.lineWidth = 3; ctx.lineCap = 'round';
  const wv = Math.sin(t * 7) * 0.5;
  ctx.beginPath(); ctx.moveTo(-20, 4); ctx.lineTo(-30, 14); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(20, 2); ctx.lineTo(30 + Math.cos(-1 + wv) * 4, -10 + Math.sin(-1 + wv) * 6); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-7, 20); ctx.lineTo(-8, 29); ctx.moveTo(7, 20); ctx.lineTo(8, 29); ctx.stroke();
  hexPath(0, 0, 23, Math.PI / 6); ctx.fillStyle = '#f08a3c'; ctx.fill(); ctx.strokeStyle = '#a24d17'; ctx.lineWidth = 2; ctx.stroke();
  hexPath(0, 0, 18, Math.PI / 6); ctx.fillStyle = '#f7a660'; ctx.fill();
  const blink = (t % 3.5) > 3.35;
  [-7, 7].forEach(ex => { circ('#fff', ex, -4, 5); if (!blink) circ('#1b2a4a', ex + 1, -3.5, 2.4); else rect('#1b2a4a', ex - 4, -4, 8, 1.5); });
  ctx.strokeStyle = '#5a2208'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(0, 4, 7, 0.2, Math.PI - 0.2); ctx.stroke();
  ctx.restore();
}

function drawIcon(kind, x, y, t) {
  ctx.save(); ctx.translate(x, y); ctx.strokeStyle = '#1d3a6b'; ctx.fillStyle = '#1d3a6b'; ctx.lineWidth = 3; ctx.lineCap = 'round';
  if (kind === 'clock') { ctx.beginPath(); ctx.arc(0, 0, 16, 0, 7); ctx.stroke(); ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -10); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(t) * 8, Math.sin(t) * 8); ctx.stroke(); }
  else if (kind === 'door') { ctx.strokeRect(-11, -17, 22, 34); circ('#1d3a6b', 6, 2, 2.2); ctx.beginPath(); ctx.moveTo(-16, 20); ctx.lineTo(16, 20); ctx.stroke(); }
  else if (kind === 'keys') { for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) ctx.strokeRect(-20 + c * 10 + r * 2, -12 + r * 10, 7, 7); }
  else if (kind === 'eye') { ctx.beginPath(); ctx.ellipse(0, 0, 18, 10, 0, 0, 7); ctx.stroke(); circ('#1d3a6b', 0, 0, 5); }
  else if (kind === 'stop') { hexPath(0, 0, 17, Math.PI / 8); ctx.fillStyle = '#c0392b'; ctx.fill(); txt('PARE', 0, 3, 9, '#fff'); }
  else if (kind === 'brain') { ctx.beginPath(); ctx.arc(-6, -2, 10, Math.PI * 0.6, Math.PI * 1.9); ctx.arc(6, -2, 10, Math.PI * 1.1, Math.PI * 0.4); ctx.closePath(); ctx.stroke(); ctx.beginPath(); ctx.moveTo(0, -12); ctx.lineTo(0, 8); ctx.stroke(); }
  ctx.restore();
}

function drawTapeFrame() {
  const st = TAPE[TP.i] || TAPE[TAPE.length - 1], t = TP.t, clk = TP.clock;
  if (st.k === 'bars') {
    const cols = ['#bfbfbf', '#bfbf00', '#00bfbf', '#00bf00', '#bf00bf', '#bf0000', '#0000bf'];
    cols.forEach((c, i) => rect(c, i * TW / 7, 0, TW / 7 + 1, TH * 0.67));
    ['#0000bf', '#131313', '#bf00bf', '#131313', '#00bfbf', '#131313', '#bfbfbf'].forEach((c, i) => rect(c, i * TW / 7, TH * 0.67, TW / 7 + 1, TH * 0.08));
    rect('#0b1d3a', 0, TH * 0.75, TW, TH * 0.25); rect('#fff', 0, TH * 0.75, TW * 0.18, TH * 0.25); rect('#1a1a1a', TW * 0.18, TH * 0.75, TW * 0.2, TH * 0.25);
    txt('HEX CODEX', TW * 0.69, TH * 0.85, 13, '#fff', 'bold', 'center', SANS);
    txt('MATERIAL DE TREINAMENTO · FITA 01', TW * 0.69, TH * 0.93, 8, '#9fb3d1', 'bold', 'center', SANS);
  } else if (st.k === 'psa') {
    rect('#0b1f9e', 0, 0, TW, TH);
    ctx.globalAlpha = 0.08; for (let y = 0; y < TH; y += 4) rect('#fff', 0, y, TW, 1); ctx.globalAlpha = 1;
    txt('AVISO', TW / 2, 58, 30, '#fff', 'bold', 'center', SANS);
    rect('#fff', 70, 68, TW - 140, 2);
    const L = ['O MATERIAL A SEGUIR É DE USO', 'EXCLUSIVO DOS FUNCIONÁRIOS DO', 'HEX CODEX.', '', 'NÃO COPIE. NÃO EMPRESTE.', 'NÃO ASSISTA SOZINHO.'];
    L.forEach((l, i) => txt(l, TW / 2, 96 + i * 16, 13, i >= 4 && Math.floor(TP.clock * 2) % 2 ? '#ffd84a' : '#fff', 'bold', 'center', SANS));
  } else if (st.k === 'logo' || st.k === 'endcard') {
    const g = ctx.createLinearGradient(0, 0, 0, TH); g.addColorStop(0, '#2f8f8a'); g.addColorStop(1, '#e9d9a6');
    ctx.fillStyle = g; ctx.fillRect(0, 0, TW, TH);
    ctx.save(); ctx.globalAlpha = 0.12; ctx.translate(TW / 2, TH * 0.42); ctx.rotate(clk * 0.05);
    for (let i = 0; i < 16; i++) { ctx.rotate(Math.PI / 8); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(260, -26); ctx.lineTo(260, 26); ctx.fill(); }
    ctx.restore();
    const sc = Math.min(1, t * 1.6);
    hexPath(TW / 2, TH * 0.36, 34 * sc, clk * 0.4); ctx.fillStyle = '#f08a3c'; ctx.fill(); ctx.strokeStyle = '#fff'; ctx.lineWidth = 3; ctx.stroke();
    hexPath(TW / 2, TH * 0.36, 20 * sc, -clk * 0.6); ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.stroke();
    txt('HEX CODEX', TW / 2 + 2, TH * 0.66 + 2, 32, 'rgba(0,0,0,.25)', '900', 'center', BLACK);
    txt('HEX CODEX', TW / 2, TH * 0.66, 32, '#fff', '900', 'center', BLACK);
    if (st.k === 'logo') {
      txt('Centro de Estudos sobre', TW / 2, TH * 0.76, 12, '#1d3a6b', 'italic bold', 'center', SERIF);
      txt('Comportamento, Memória e Percepção', TW / 2, TH * 0.825, 12, '#1d3a6b', 'italic bold', 'center', SERIF);
    } else txt('Fim da fita de treinamento', TW / 2, TH * 0.78, 12, '#1d3a6b');
  } else if (st.k === 'slide') {
    // estilo fita corporativa dos anos 90
    rect('#efe4c2', 0, 0, TW, TH);
    ctx.save(); ctx.globalAlpha = 0.18; ctx.strokeStyle = '#d8c48e'; ctx.lineWidth = 8;
    for (let x = -TH + ((clk * 10) % 24); x < TW; x += 24) { ctx.beginPath(); ctx.moveTo(x, TH); ctx.lineTo(x + TH, 0); ctx.stroke(); }
    ctx.restore();
    rect('#2a7f87', 0, 28, TW, 38); rect('#f08a3c', 0, 66, TW, 5); rect('#1d5c63', 0, 71, TW, 2);
    hexPath(26, 47, 11, clk * 0.5); ctx.strokeStyle = '#fff'; ctx.lineWidth = 2.5; ctx.stroke();
    txt(st.title.toUpperCase(), 46, 54, fitFont(st.title.toUpperCase(), 250, 18, BLACK, '900'), '#fff', '900', 'left', BLACK);
    ctx.font = `bold 15px ${SANS}`; const lines = wrapText(st.body, st.photos ? 280 : 200);
    const shown = Math.floor(t / 0.035); let n = 0;
    lines.forEach((ln, i) => { const vis = ln.slice(0, Math.max(0, shown - n)); n += ln.length; txt(vis, 18, 96 + i * 19, 15, '#3b2a1a', 'bold', 'left', SANS); });
    if (st.photos) {
      [[face, 'NICOLAU', 34], [nathan, 'NATHAN', 116]].forEach(([f, name, x]) => {
        const y = 134, s2 = 60;
        rect('#fff', x - 4, y - 4, s2 + 8, s2 + 22); rect('rgba(0,0,0,.15)', x - 1, y + s2 + 20, s2 + 8, 3);
        if (f.gray) ctx.drawImage(f.gray, x, y, s2, s2); else rect('#555', x, y, s2, s2);
        txt(name, x + s2 / 2, y + s2 + 13, 9, '#3b2a1a', 'bold', 'center', SANS);
      });
    }
    if (st.icon) drawIcon(st.icon, 200, 180, clk);
    drawHexo(272, 168, 1, clk);
    rect('#2a7f87', 0, TH - 8, TW, 8);
  } else if (st.k === 'missing') {
    drawMissing(t);
  } else {
    ctx.drawImage(NT(clk * 30 | 0), 0, 0, TW, TH);
  }
}

/* ---- sequência perturbadora ---- */
function jaggedEllipse(x, y, rx, ry, amt) {
  ctx.beginPath();
  for (let i = 0; i <= 36; i++) {
    const a = i / 36 * Math.PI * 2, j = 1 + rnd(-amt, amt);
    ctx.lineTo(x + Math.cos(a) * rx * j, y + Math.sin(a) * ry * j);
  }
  ctx.closePath();
}

function drawPoster(t) {
  rect('#0c0c0c', 0, 0, TW, TH);
  const pw = 168, px = (TW - pw) / 2, py = 5, ph = TH - 10;
  rect('#e6e3db', px, py, pw, ph);
  ctx.globalAlpha = 0.22; ctx.drawImage(noiseTiles[2], px, py, pw, ph); ctx.globalAlpha = 1;
  ctx.fillStyle = 'rgba(0,0,0,.08)'; ctx.fillRect(px, py + ph * 0.48, pw, 1);
  const f1 = fitFont('MISSING', pw - 16, 40, BLACK);
  txt('MISSING', TW / 2, py + f1 * 0.95, f1, '#111', 'normal', 'center', BLACK);
  txt('HAVE YOU SEEN THIS MAN?', TW / 2, py + f1 * 0.95 + 11, 8, '#111', 'bold');
  const fs = 104, fx = TW / 2 - fs / 2, fy = py + f1 * 0.95 + 17;
  rect('#111', fx - 2, fy - 2, fs + 4, fs + 4);
  if (face.gray) ctx.drawImage(face.gray, fx, fy, fs, fs);
  const f2 = fitFont('NICOLAU', pw - 30, 22, BLACK);
  txt('NICOLAU', TW / 2, fy + fs + f2 + 2, f2, '#111', 'normal', 'center', BLACK);
  ['Co-founder of the Hex Codex Center.', 'Last seen on October 13, 1998,', "at the center's facilities.", 'Any information: call ext. 13.']
    .forEach((l, i) => txt(l, TW / 2, fy + fs + f2 + 14 + i * 9, 7.5, '#222', 'normal'));
}

function drawAltCard(t) {
  rect('#050407', 0, 0, TW, TH);
  const k = clamp((t - 4.8) / 1.3, 0, 1);
  const w = 118, h = 140, x = (TW - w) / 2, y = 14;
  if (face.alt) {
    // retrato lavanda, olhos e boca deformando
    const src = face.alt, strips = 70;
    for (let i = 0; i < strips; i++) {
      const sy = i / strips * 400, off = Math.sin(i * 0.5 + TP.clock * 6) * k * 3 + (Math.random() < 0.02 ? rnd(-8, 8) : 0);
      ctx.drawImage(src, 30, sy, 340, 400 / strips, x + off, y + i * h / strips, w, h / strips + 0.6);
    }
    const sx = w / 340, syy = h / 400;
    const map = (px, py) => [x + (px - 30) * sx, y + py * syy];
    face.eyes.forEach(([ex, ey]) => {
      const sc = 1 + k * 1.6, rw = 56, rh = 40;
      const [dx, dy] = map(ex, ey + k * 20);
      ctx.drawImage(src, ex - rw / 2, ey - rh / 2, rw, rh, dx - rw * sx * sc / 2, dy - rh * syy * sc / 2, rw * sx * sc, rh * syy * sc);
      if (k > 0.4) { circ('#050407', dx, dy, 3 + k * 4); }
    });
    // boca escorrendo
    const [mx, my] = map(200, 288);
    ctx.drawImage(src, 140, 260, 120, 60, mx - 60 * sx, my - 30 * syy, 120 * sx, (60 + k * 120) * syy);
    ctx.strokeStyle = '#a9a3d8'; ctx.lineWidth = 2; ctx.strokeRect(x, y, w, h);
  }
  // opções
  const sel = t >= 4.8 ? 1 : 0, blink = Math.floor(TP.clock * 4) % 2 === 0;
  ctx.font = `24px ${VCR}`; ctx.textAlign = 'left';
  [['NORMAL', 74], ['NOT NORMAL', 168]].forEach(([s, xx], i) => {
    ctx.fillStyle = '#b9c4ff'; ctx.fillText((i === sel && blink) ? '▶' : ' ', xx - 14, 186);
    ctx.fillStyle = i === sel ? '#e6e8ff' : '#7d84b8'; ctx.fillText(s, xx, 186);
  });
  if (t >= 4.8) txt('ALTERNATE DETECTED', TW / 2, 214, 18, Math.floor(TP.clock * 6) % 2 ? '#d13030' : '#6b1010', 'normal', 'center', VCR);
}

function drawHorror(t) {
  rect('#000', 0, 0, TW, TH);
  if (!face.gray) return;
  const k = clamp((t - 6.2) / 0.5, 0, 1), z = 1 + (t - 6.2) * 0.08;
  const fs = 280 * z, fx = TW * 0.56 - fs * 0.52 + rnd(-1.5, 1.5) * k, fy = -82 * z + rnd(-1, 1) * k;
  const fh = fs * 1.18;
  // rosto borrado e esticado
  const bc = blurC.getContext('2d'); bc.clearRect(0, 0, 48, 48); bc.drawImage(face.gray, 0, 0, 48, 48);
  ctx.imageSmoothingEnabled = true;
  ctx.globalAlpha = 1; ctx.drawImage(blurC, fx, fy, fs, fh);
  ctx.globalAlpha = 0.35; ctx.drawImage(face.gray, fx, fy, fs, fh); ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = 'multiply'; ctx.fillStyle = '#c9a3ab'; ctx.fillRect(0, 0, TW, TH);
  ctx.globalCompositeOperation = 'source-over';
  const P2 = (px, py) => [fx + px / 400 * fs, fy + py / 400 * fh];
  // olhos ocos com borda brilhante
  face.eyes.forEach(([ex, ey], i) => {
    const [x, y] = P2(ex, ey + 8), rx = fs * 0.045, ry = fs * (0.06 + 0.04 * k);
    const g = ctx.createRadialGradient(x, y, 0, x, y, rx * 3);
    g.addColorStop(0, 'rgba(0,0,0,.85)'); g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g; ctx.fillRect(x - rx * 3, y - rx * 3, rx * 6, rx * 6);
    jaggedEllipse(x, y, rx, ry, 0.06);
    ctx.fillStyle = '#030303'; ctx.fill();
    ctx.shadowColor = 'rgba(255,240,250,.9)'; ctx.shadowBlur = 5; ctx.strokeStyle = 'rgba(235,225,235,.85)'; ctx.lineWidth = 1.2; ctx.stroke();
    ctx.shadowBlur = 0;
    // sangue
    const bl = clamp((t - 6.5) / 2, 0, 1);
    for (let s = 0; s < 3; s++) {
      const sx = x + (s - 1) * rx * 0.6, sy = y + ry * 0.8, len = fs * bl * (0.18 + s * 0.08 + i * 0.05);
      ctx.strokeStyle = '#4a0000'; ctx.lineWidth = 2.2 - s * 0.4; ctx.beginPath(); ctx.moveTo(sx, sy);
      for (let j = 1; j <= 6; j++) ctx.lineTo(sx + Math.sin(j + s) * 1.2, sy + len * j / 6);
      ctx.stroke();
    }
  });
  // boca enorme com dentes
  const [mx, my] = P2(205, 300), mw = fs * 0.2, mh = fs * (0.05 + 0.13 * k);
  const g2 = ctx.createRadialGradient(mx, my, 0, mx, my, mw * 1.6);
  g2.addColorStop(0, 'rgba(60,0,0,.6)'); g2.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g2; ctx.fillRect(mx - mw * 2, my - mw * 2, mw * 4, mw * 4);
  jaggedEllipse(mx, my, mw, mh, 0.08); ctx.fillStyle = '#060202'; ctx.fill();
  ctx.strokeStyle = '#5a0b0b'; ctx.lineWidth = 3; ctx.stroke();
  const teeth = (row, dir) => {
    for (let i = 0; i < 9; i++) {
      const u = (i + 0.5) / 9, a = Math.PI + u * Math.PI;
      const tx = mx + Math.cos(a) * mw * 0.85 * (dir < 0 ? 1 : -1), ty = my + (dir < 0 ? -1 : 1) * Math.abs(Math.sin(a)) * mh * 0.78;
      const th = mh * 0.32 * (0.7 + ((i * 7) % 5) / 8), tw = mw * 0.12;
      for (let c = 0; c < 3; c++) {
        ctx.fillStyle = c ? 'rgba(200,190,150,.25)' : '#c9bf9c';
        ctx.beginPath(); ctx.moveTo(tx - tw / 2 + c * 2, ty); ctx.lineTo(tx + c * 2 + rnd(-0.6, 0.6), ty - dir * th); ctx.lineTo(tx + tw / 2 + c * 2, ty); ctx.fill();
      }
    }
  };
  teeth(0, -1); teeth(1, 1);
  // borrões horizontais (rasgos)
  const cw = tc.width, chh = tc.height;
  for (let i = 0; i < 6; i++) {
    const yy = rnd(0, chh), hh = rnd(2, 10) * TS;
    ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 0.8;
    ctx.drawImage(tc, 0, yy, cw, hh, rnd(-30, 30) * TS, yy, cw, hh); ctx.restore();
  }
  // faixas de ruído em cima e embaixo
  ctx.fillStyle = 'rgba(255,255,255,.7)';
  for (let i = 0; i < 70; i++) {
    const band = i % 2 ? rnd(0, 26) : rnd(196, TH);
    ctx.fillRect(rnd(-20, TW), band, rnd(4, 40), 0.6);
  }
  const vg = ctx.createRadialGradient(TW * 0.6, TH * 0.45, 40, TW * 0.6, TH * 0.45, 230);
  vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,.85)');
  ctx.fillStyle = vg; ctx.fillRect(0, 0, TW, TH);
}

function drawDist(img, x, y, w, h, k) {
  if (!img.complete || !img.naturalWidth) { rect('#111', x, y, w, h); return; }
  const strips = 60, sh = img.naturalHeight / strips;
  for (let i = 0; i < strips; i++) {
    let off = Math.sin(i * 0.45 + TP.clock * 7) * k * w * 0.05;
    if (Math.random() < 0.05 * k) off += rnd(-1, 1) * w * 0.25 * k;
    const st = 1 + Math.sin(i / strips * Math.PI) * k * 0.15, sw = img.naturalWidth / st;
    ctx.drawImage(img, (img.naturalWidth - sw) / 2, i * sh, sw, sh, x + off, y + i * h / strips, w, h / strips + 0.6);
  }
}
function drawMissing(t) {
  const clk = TP.clock;
  if (t < 0.3) { ctx.drawImage(NT(clk * 30 | 0), 0, 0, TW, TH); return; }
  if (t < 3.0) { drawPoster(t); return; }
  if (t < 5.0) {
    // a foto do cartaz começa a se deformar
    const k = (t - 3) / 2;
    drawPoster(t);
    const fs = 104, f1 = 40 * 0.95, fx = TW / 2 - fs / 2, fy = 5 + 38 + 17;
    ctx.globalAlpha = Math.min(1, k * 1.6); drawDist(dist[0], fx, fy - 4, fs, fs * 1.25 * 0.85, k * 0.6); ctx.globalAlpha = 1;
    if (Math.random() < k * 0.25) drawDist(dist[1], fx, fy - 4, fs, fs * 1.06, k);
    ctx.fillStyle = `rgba(0,0,0,${k * 0.5})`; ctx.fillRect(0, 0, TW, TH);
    if (Math.random() < 0.15) for (let i = 0; i < 4; i++) ctx.drawImage(NT(i), 0, 0, 128, 6, rnd(-40, 0), rnd(0, TH), TW + 40, rnd(2, 10));
    return;
  }
  if (t < 9.0) {
    // close: as duas imagens alternando, cada vez mais rápido
    const k = clamp((t - 5) / 4, 0, 1);
    rect('#000', 0, 0, TW, TH);
    const rate = 1.5 + k * 14, which = Math.floor(t * rate) % 2 === 1 && Math.random() < 0.35 + k * 0.5 ? 1 : 0;
    const z = 1 + k * 0.35, w = 210 * z, h = w * 1.25, x = TW / 2 - w / 2 + rnd(-2, 2) * k, y = TH / 2 - h * 0.42 + rnd(-2, 2) * k;
    drawDist(dist[which], x, y, w, h, 0.25 + k * 0.75);
    if (which === 0 && k > 0.3) { ctx.globalCompositeOperation = 'difference'; ctx.globalAlpha = 0.25 * k; drawDist(dist[1], x + 3, y, w, h, k); ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1; }
    // rasgos horizontais
    for (let i = 0; i < 3 + k * 8; i++) {
      const yy = rnd(0, tc.height), hh = rnd(2, 12) * TS;
      ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(tc, 0, yy, tc.width, hh, rnd(-40, 40) * TS * k, yy, tc.width, hh); ctx.restore();
    }
    ctx.fillStyle = 'rgba(255,255,255,.75)';
    for (let i = 0; i < 60; i++) ctx.fillRect(rnd(-20, TW), i % 2 ? rnd(0, 24) : rnd(212, TH), rnd(4, 40), 0.6);
    if (Math.random() < k * 0.12) { rect(Math.random() < 0.5 ? '#fff' : '#000', 0, 0, TW, TH); }
    const vg = ctx.createRadialGradient(TW / 2, TH / 2, 50, TW / 2, TH / 2, 220);
    vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,.9)');
    ctx.fillStyle = vg; ctx.fillRect(0, 0, TW, TH);
    return;
  }
  rect('#000', 0, 0, TW, TH); ctx.globalAlpha = t < 9.8 ? 0.9 : 0.4; ctx.drawImage(NT(clk * 30 | 0), 0, 0, TW, TH); ctx.globalAlpha = 1;
}

function renderTape() {
  const st = TAPE[TP.i] || TAPE[TAPE.length - 1];
  const w = cv.width, h = cv.height, clk = TP.clock;
  const main = ctx; ctx = tctx;
  ctx.setTransform(TS, 0, 0, TS, 0, 0); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; ctx.imageSmoothingEnabled = true;
  drawTapeFrame();
  ctx.setTransform(TS, 0, 0, TS, 0, 0);
  ctx.fillStyle = 'rgba(255,236,210,.06)'; ctx.fillRect(0, 0, TW, TH);
  ctx = main;

  ctx.setTransform(1, 0, 0, 1, 0, 0); rect('#000', 0, 0, w, h);
  let sw = w, sh = w * 0.75; if (sh > h) { sh = h; sw = h / 0.75; }
  const ox = (w - sw) / 2, oy = Math.max(0, (h - sh) / 2 - (h > w ? h * 0.06 : 0)), k = sw / TW;
  ctx.imageSmoothingEnabled = true;
  const strips = 60, sH = tc.height / strips, wob = st.k === 'missing' ? 2.4 : 0.6;
  for (let i = 0; i < strips; i++) {
    const off = Math.sin(i * 0.4 + clk * 2.3) * wob + (Math.random() < 0.008 ? rnd(-6, 6) : 0);
    ctx.drawImage(tc, 0, i * sH, tc.width, sH, ox + off * k, oy + i * sh / strips, sw, sh / strips + 1);
  }
  ctx.globalCompositeOperation = 'screen'; ctx.globalAlpha = 0.2;
  ctx.drawImage(tc, ox + 2 * k, oy, sw, sh);
  ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
  ctx.save(); ctx.beginPath(); ctx.rect(ox, oy, sw, sh); ctx.clip();
  ctx.globalAlpha = st.k === 'static' ? 0.9 : 0.06;
  ctx.drawImage(NT(clk * 30 | 0), ox + rnd(-50, 0), oy + rnd(-50, 0), sw + 100, sh + 100);
  ctx.globalAlpha = 1;
  const by = ((clk * 0.17) % 1.3 - 0.15) * sh;
  ctx.globalAlpha = 0.25; ctx.drawImage(NT(clk * 40 | 0), 0, 0, 128, 6, ox, oy + by, sw, 4 * k); ctx.globalAlpha = 1;
  ctx.globalAlpha = 0.1; ctx.fillStyle = '#000';
  for (let y = oy; y < oy + sh; y += 2 * k) ctx.fillRect(ox, y, sw, k * 0.8);
  ctx.globalAlpha = 1;
  // OSD do videocassete (fonte VCR)
  ctx.font = `${16 * k}px ${VCR}`; ctx.fillStyle = '#f2f2f2'; ctx.textAlign = 'left';
  ctx.shadowColor = 'rgba(0,0,0,.8)'; ctx.shadowOffsetX = k; ctx.shadowOffsetY = k;
  if (clk < 4 || Math.floor(clk * 1.4) % 2 === 0) ctx.fillText('PLAY ▶', ox + 12 * k, oy + 20 * k);
  const s = Math.floor(clk);
  ctx.fillText(`SP 0:${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`, ox + 12 * k, oy + sh - 9 * k);
  ctx.textAlign = 'right'; ctx.fillText('OCT.13 1998', ox + sw - 12 * k, oy + sh - 9 * k);
  ctx.shadowOffsetX = ctx.shadowOffsetY = 0;
  ctx.restore();
  ctx.textAlign = 'left';
  const vg = ctx.createRadialGradient(w / 2, oy + sh / 2, Math.min(sw, sh) * 0.45, w / 2, oy + sh / 2, Math.max(sw, sh) * 0.75);
  vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,.55)');
  ctx.fillStyle = vg; ctx.fillRect(ox, oy, sw, sh);
  if (G.fade > 0.001) { ctx.fillStyle = `rgba(0,0,0,${G.fade})`; ctx.fillRect(0, 0, w, h); }
}

async function endTape() {
  A.tapeHum(false); Voice.stop(); Music.stop(); A.stopChoro();
  G.mode = 'after'; G.fade = 1; G.fadeTarget = 0;
  $('#hud').classList.add('show');
  await wait(1200);
  say([
    { who: 'Reche', text: '...' },
    { who: 'Reche', text: 'Que diabos foi aquilo?' },
    { who: 'Reche', text: 'Nicolau... Ele era um dos donos? E por que a fita parou de falar do Nathan?' },
    { who: '', text: 'Em algum lugar do prédio, alguém começa a digitar.', fx: () => typing_sfx() },
  ], endChapter);
}
function typing_sfx() { let n = 0; const iv = setInterval(() => { A.burst(0.03, 'highpass', 2500, 0.08); if (++n > 18) clearInterval(iv); }, rnd(70, 140)); }

/* ==========================================================
   UPDATE
   ========================================================== */
function update(dt) {
  G.t += dt;
  if (G.bulbOffT > 0) { G.bulbOffT -= dt; G.bulb = G.bulbOffT > 0 ? 0.05 : 1; }
  else if (Math.random() < dt * 0.6) { G.bulbOffT = rnd(0.05, 0.35); if (Math.random() < 0.3) A.burst(0.05, 'highpass', 3000, 0.03); }
  G.tv = 0.75 + Math.random() * 0.25;
  G.shake = Math.max(0, G.shake - dt * 1.5);
  G.fade += (G.fadeTarget - G.fade) * Math.min(1, dt * 2.2);

  if (G.mode === 'tape') { updateTape(dt); return; }
  if (G.mode === 'menu') { P.x = 96 + Math.sin(G.t * 0.07) * 30; P.y = 210 + Math.sin(G.t * 0.045) * 150; }

  P.moving = false;
  if (!isFinite(P.x) || !isFinite(P.y)) { P.x = P.lx || 96; P.y = P.ly || 100; P.vx = P.vy = 0; }
  if (G.mode === 'explore' && G.controls && !G.dialog && !G.paused) {
    let mx = (input.jx || 0) + input.kx, my = (input.jy || 0) + input.ky;
    if (!isFinite(mx) || !isFinite(my)) { mx = my = 0; input.jx = input.jy = 0; }
    let m = Math.hypot(mx, my);
    if (m < 0.12) { mx = my = 0; m = 0; } else if (m > 1) { mx /= m; my /= m; m = 1; }
    const SPEED = 92, acc = Math.min(1, dt * (m ? 14 : 18));
    P.vx += (mx * SPEED - P.vx) * acc; P.vy += (my * SPEED - P.vy) * acc;
    const sp = Math.hypot(P.vx, P.vy);
    if (sp > 2) {
      const stuck = blocked(P.x, P.y);
      const nx = P.x + P.vx * dt, ny = P.y + P.vy * dt;
      if (stuck || !blocked(nx, P.y)) P.x = nx; else P.vx = 0;
      if (stuck || !blocked(P.x, ny)) P.y = ny; else P.vy = 0;
      if (m) P.dir = Math.abs(mx) > Math.abs(my) ? (mx < 0 ? 'left' : 'right') : (my < 0 ? 'up' : 'down');
      P.moving = true; P.phase += dt * 15 * Math.min(1, sp / SPEED);
      if (P.phase - P.lastStep > Math.PI) { P.lastStep = P.phase; A.step(); }
      P.lx = P.x; P.ly = P.y;
    }
    let near = null, best = 22;
    for (const o of objs) { const d = Math.hypot(o.x - P.x, o.y - (P.y - 8)); if (d < best) { best = d; near = o; } }
    if (near !== G.near) { G.near = near; $('#bA').classList.toggle('show', !!near); }
    for (const z of zones) if (!z.done && (z.up ? P.y < z.y : P.y > z.y)) { z.done = true; z.fn(); }
    if (G.map === HOUSE && G.t - G.lastCall > 22 && G.calls < 3) callFather(false);
  }
  updateCamera(false);
}

/* ==========================================================
   DIÁLOGO
   ========================================================== */
const dlg = $('#dialog'), dName = $('#dname'), dText = $('#dtext');
let dq = [], dDone = null, typing = null, full = '', lockUntil = 0;
function say(lines, done) {
  G.dialog = true; dq = lines.slice(); dDone = done;
  setControls(false); dlg.classList.add('show'); nextLine();
}
function nextLine() {
  if (performance.now() < lockUntil) return;
  if (typing) { clearInterval(typing); typing = null; dText.textContent = full; return; }
  const L = dq.shift();
  if (!L) {
    dlg.classList.remove('show'); G.dialog = false;
    const f = dDone; dDone = null;
    if (G.mode === 'explore') setControls(true);
    if (f) f(); return;
  }
  if (L.fx) L.fx();
  if (L.lock) lockUntil = performance.now() + L.lock;
  dName.textContent = L.who || '';
  dName.className = L.who === 'Pai' ? 'pai' : L.who ? 'reche' : 'narr';
  full = L.text; let i = 0; dText.textContent = '';
  dText.style.fontStyle = L.who ? 'normal' : 'italic';
  typing = setInterval(() => {
    i++; dText.textContent = full.slice(0, i);
    if (i % 3 === 0 && full[i - 1] !== ' ') A.blip();
    if (i >= full.length) { clearInterval(typing); typing = null; }
  }, L.slow ? 70 : 30);
}
dlg.addEventListener('pointerdown', e => { e.preventDefault(); if (!G.paused) nextLine(); });

/* ==========================================================
   HISTÓRIA
   ========================================================== */
function setControls(on) {
  G.controls = on;
  $('#controls').classList.toggle('show', on);
  if (!on) { input.jx = input.jy = 0; P.vx = P.vy = 0; resetKnob(); }
}
function objective(txt) { const o = $('#objective'); o.textContent = txt ? 'Objetivo: ' + txt : ''; o.classList.toggle('show', !!txt); }
function vibrate(p) { if (G.vibe && navigator.vibrate) try { navigator.vibrate(p); } catch (e) {} }
function hideAll() { document.querySelectorAll('.screen').forEach(e => e.classList.remove('show')); }
function show(id) { hideAll(); $(id).classList.add('show'); }
async function chapterCard(top, title, ms = 2600) {
  $('#cardTop').textContent = top; $('#cardTitle').textContent = title;
  $('#card').classList.add('show'); await wait(ms); $('#card').classList.remove('show');
}

function callFather(big) {
  G.lastCall = G.t; G.calls++;
  A.pai();
  if (big) { A.thud(); G.shake = 1; vibrate([80, 60, 200]); } else G.shake = 0.35;
  const s = $('#shout'); s.textContent = big ? 'Ó RECHEEEEE!' : 'Ó RECHEEE!';
  s.style.fontSize = big ? '' : 'clamp(24px,7vw,48px)';
  s.classList.remove('show'); void s.offsetWidth; s.classList.add('show');
}

function loadMap(map, x, y, dir) {
  G.map = map; P.x = x; P.y = y; P.vx = P.vy = 0; P.dir = dir; P.phase = 0; P.lastStep = 0; G.near = null;
  $('#bA').classList.remove('show');
  if (map === HOUSE) buildHouse(); else buildOffice();
  updateCamera(true);
}

async function startGame() {
  hideAll(); A.init(); Voice.unlock();
  try { if (document.fonts) ['VT323', 'Oswald'].forEach(f => document.fonts.load(`20px '${f}'`)); } catch (e) {}
  G.mode = 'intro'; G.fade = 1; G.fadeTarget = 1; G.calls = 0; G.tvOn = true;
  G.flashlight = false; G.noteRead = false; G.inside = false;
  loadMap(HOUSE, 62, 84, 'down');
  objective('');
  A.drone(0.6, 2);
  await chapterCard('Ruy Othake Project IV', 'Capítulo 1 — A Vaga');
  $('#hud').classList.add('show');
  G.fadeTarget = 0; A.drone(1, 3);
  await wait(1500);
  say([
    { who: 'Reche', text: '...Não consigo dormir.' },
    { who: 'Reche', text: 'Hoje eu começo na Hex Codex. Meu primeiro emprego de verdade.' },
    { who: 'Reche', text: 'Vigia noturno. Seis horas sozinho num centro de pesquisa.' },
    { who: 'Reche', text: 'Comportamento, memória, percepção... Nem sei direito o que eles estudam lá.' },
    { who: 'Reche', text: 'Pelo menos o salário é bom. Bom até demais.' },
  ], async () => {
    await wait(1300);
    callFather(true);
    await wait(2600);
    P.dir = 'down';
    say([{ who: 'Reche', text: '...Pai?' }], () => {
      G.mode = 'explore'; G.lastCall = G.t; setControls(true);
      objective('vá até a sala');
    });
  });
}

function fatherTalk() {
  G.mode = 'talk'; setControls(false); objective(''); P.dir = 'down';
  say([
    { who: 'Pai', text: 'Então é hoje, né? Primeiro dia na Hex Codex.' },
    { who: 'Reche', text: 'É. Começo à meia-noite.' },
    { who: 'Pai', text: 'Boa sorte, filho. Tô orgulhoso de você.' },
    { who: 'Pai', text: 'Vai lá. E se cuida.' },
  ], goToWork);
}

async function goToWork() {
  G.mode = 'transit'; $('#hud').classList.remove('show');
  G.fadeTarget = 1; A.drone(0.4, 2);
  await wait(1600);
  loadMap(OFFICE, 112, 332, 'up');
  G.flashlight = true; G.tvOn = false;
  await chapterCard('23:48', 'Hex Codex', 2400);
  $('#hud').classList.add('show');
  G.fadeTarget = 0; A.drone(1, 3);
  await wait(1400);
  G.mode = 'explore';
  say([
    { who: 'Reche', text: 'Então é aqui.' },
    { who: 'Reche', text: 'Todas as luzes apagadas. Ainda bem que trouxe a lanterna.' },
  ], () => objective('entre no prédio'));
}

function interact(o) {
  if (o.id === 'tv') {
    say([
      { who: '', text: 'Uma TV antiga ligada a um videocassete. Tem uma fita dentro.' },
      { who: '', text: 'Na etiqueta: "TREINAMENTO 01 — ASSISTIR ANTES DO PRIMEIRO TURNO".' },
      { who: 'Reche', text: 'Vamos ver isso.' },
    ], startTape);
    return;
  }
  say(o.lines, o.after);
}

async function endChapter() {
  G.mode = 'end'; $('#hud').classList.remove('show');
  await wait(600);
  G.fadeTarget = 1; A.drone(0, 3);
  await wait(2200);
  $('#end').classList.add('show');
}

function toMenu() {
  hideAll(); dlg.classList.remove('show'); G.dialog = false; dq = []; dDone = null;
  if (typing) { clearInterval(typing); typing = null; }
  A.tapeHum(false); Voice.stop(); Music.stop();
  setControls(false); $('#hud').classList.remove('show'); objective('');
  G.mode = 'menu'; G.paused = false; G.tvOn = true; G.fadeTarget = 0; G.fade = 1;
  loadMap(HOUSE, 96, 205, 'down');
  A.drone(1, 2); show('#menu');
}

/* ==========================================================
   ENTRADA
   ========================================================== */
document.addEventListener('click', e => {
  const b = e.target.closest('[data-act]'); if (!b) return;
  A.init(); A.blip();
  switch (b.dataset.act) {
    case 'new': startGame(); break;
    case 'opts': show('#opts'); break;
    case 'cred': show('#cred'); break;
    case 'back': show('#menu'); break;
    case 'sound': A.set(!A.on); b.querySelector('b').textContent = A.on ? 'Ligado' : 'Desligado'; break;
    case 'voice': A.voiceOn = !A.voiceOn; b.querySelector('b').textContent = A.voiceOn ? 'Ligada' : 'Desligada'; break;
    case 'vibe': G.vibe = !G.vibe; b.querySelector('b').textContent = G.vibe ? 'Ligada' : 'Desligada'; break;
    case 'full': {
      const d = document.documentElement;
      if (!document.fullscreenElement) { try { const r = (d.requestFullscreen || d.webkitRequestFullscreen || (() => {})).call(d); r && r.catch && r.catch(() => {}); } catch (err) {} }
      else if (document.exitFullscreen) document.exitFullscreen().catch(() => {});
      break;
    }
    case 'resume': G.paused = false; $('#pause').classList.remove('show');
      if (G.mode === 'tape') { const k = (TAPE[TP.i] || {}).k; if (k === 'slide' || k === 'logo' || k === 'endcard') Music.start(); if (Voice.ok) try { speechSynthesis.resume(); } catch (err) {} }
      break;
    case 'tomenu': toMenu(); break;
  }
});
$('#pauseBtn').addEventListener('click', () => {
  G.paused = true; input.jx = input.jy = 0; P.vx = P.vy = 0; resetKnob();
  if (G.mode === 'tape') { Music.stop(); A.stopChoro(); if (Voice.ok) try { speechSynthesis.pause(); } catch (e) {} }
  $('#pause').classList.add('show');
});

/* joystick: aparece onde o dedo encosta (lado esquerdo da tela) */
const stick = $('#stick'), knob = $('#knob');
const joy = { id: null, cx: 0, cy: 0 };
function placeStick(x, y) {
  if (x == null) { stick.style.left = ''; stick.style.top = ''; stick.style.bottom = ''; return; }
  const r = stick.offsetWidth / 2 || 80;
  stick.style.left = (x - r) + 'px'; stick.style.top = (y - r) + 'px'; stick.style.bottom = 'auto';
}
function resetKnob() {
  joy.id = null; input.jx = input.jy = 0;
  knob.style.transform = ''; stick.classList.remove('on'); placeStick(null);
}
function moveJoy(e) {
  let dx = e.clientX - joy.cx, dy = e.clientY - joy.cy;
  const max = 56, m = Math.hypot(dx, dy);
  if (m > max) { dx = dx / m * max; dy = dy / m * max; }
  knob.style.transform = `translate(${dx}px,${dy}px)`;
  input.jx = dx / max; input.jy = dy / max;
  if (!isFinite(input.jx) || !isFinite(input.jy)) input.jx = input.jy = 0;
}
addEventListener('pointerdown', e => {
  if (!G.controls || G.dialog || G.paused || joy.id !== null) return;
  if (e.target.closest('button, #dialog, .screen')) return;
  if (e.clientX > innerWidth * 0.62) return;
  e.preventDefault(); A.init();
  joy.id = e.pointerId; joy.cx = e.clientX; joy.cy = e.clientY;
  placeStick(joy.cx, joy.cy); stick.classList.add('on'); moveJoy(e);
}, { passive: false });
addEventListener('pointermove', e => { if (e.pointerId === joy.id) { e.preventDefault(); moveJoy(e); } }, { passive: false });
['pointerup', 'pointercancel'].forEach(ev => addEventListener(ev, e => { if (e.pointerId === joy.id) resetKnob(); }));
addEventListener('blur', resetKnob);
document.addEventListener('touchmove', e => { if (joy.id !== null) e.preventDefault(); }, { passive: false });

$('#bA').addEventListener('pointerdown', e => { e.preventDefault(); if (G.near && G.controls && !G.dialog) interact(G.near); });

function keyAxis() {
  const k = input.keys;
  input.kx = (k.arrowright || k.d ? 1 : 0) - (k.arrowleft || k.a ? 1 : 0);
  input.ky = (k.arrowdown || k.s ? 1 : 0) - (k.arrowup || k.w ? 1 : 0);
}
addEventListener('keydown', e => {
  const k = e.key.toLowerCase(); input.keys[k] = true; keyAxis();
  if (k === ' ' || k === 'enter' || k === 'e') { if (G.dialog) nextLine(); else if (G.near && G.controls) interact(G.near); }
});
addEventListener('keyup', e => { input.keys[e.key.toLowerCase()] = false; keyAxis(); });
document.addEventListener('visibilitychange', () => { resetKnob(); if (A.ctx) { if (document.hidden) A.ctx.suspend(); else A.ctx.resume(); } });
document.addEventListener('contextmenu', e => e.preventDefault());

/* ==========================================================
   LOOP
   ========================================================== */
buildHouse(); loadMap(HOUSE, 96, 205, 'down');
let last = performance.now();
function loop(now) {
  requestAnimationFrame(loop);
  const dt = clamp((now - last) / 1000, 0, 0.05) || 0; last = now;
  try { frame(dt); } catch (err) { console.error(err); }
}
function frame(dt) {
  if (!G.paused) update(dt);
  if (G.mode === 'tape') renderTape();
  else {
    ctx.setTransform(1, 0, 0, 1, 0, 0); rect('#000', 0, 0, cv.width, cv.height);
    renderWorld(); postFX();
  }
}
requestAnimationFrame(loop);
