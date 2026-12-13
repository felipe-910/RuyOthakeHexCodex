'use strict';
/* ==========================================================
   RUY OTHAKE PROJECT IV: HEX CODEX — núcleo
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
  S = portrait ? W / 158 : Math.max(H / 182, W / 335);
  document.body.classList.toggle('portrait', portrait);
}
addEventListener('resize', resize);
resize();

const rnd = (a, b) => a + Math.random() * (b - a);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const wait = ms => new Promise(r => setTimeout(r, ms));
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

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
const NT = i => noiseTiles[(((i | 0) % 4) + 4) % 4];

/* ---------- imagens ---------- */
function loadImg(src) { const i = new Image(); i.src = src; return i; }
const ready = i => i && i.complete && i.naturalWidth > 0;
function loadFace(src, eyes, alt) {
  const f = { img: new Image(), gray: null, alt: null, ok: false, eyes };
  f.img.onload = () => {
    const mk = () => { const c = document.createElement('canvas'); c.width = c.height = 400; return c; };
    const c = mk(), g = c.getContext('2d'); g.drawImage(f.img, 0, 0, 400, 400);
    try {
      const d = g.getImageData(0, 0, 400, 400), p = d.data;
      for (let i = 0; i < p.length; i += 4) {
        let v = p[i] * 0.3 + p[i + 1] * 0.59 + p[i + 2] * 0.11;
        v = clamp((v - 128) * 1.5 + 122, 0, 255);
        p[i] = p[i + 1] = p[i + 2] = v;
      }
      g.putImageData(d, 0, 0);
    } catch (e) {}
    f.gray = c; f.ok = true;
  };
  f.img.src = src;
  return f;
}
const face = loadFace('img/nicolau.jpg', [[113, 180], [245, 152]]);
const nathan = loadFace('img/nathan.jpg', []);
const dist = ['img/nicolau_d1.jpg', 'img/nicolau_d2.jpg'].map(loadImg);
const IMG = {
  q1: loadImg('img/quadro1.jpg'), q2: loadImg('img/quadro2.jpg'), q3: loadImg('img/quadro3.jpg'),
  q4: loadImg('img/quadro4.jpg'), chur: loadImg('img/churreiro.jpg'),
};

/* ==========================================================
   ÁUDIO
   ========================================================== */
const A = {
  ctx: null, master: null, on: true, voiceOn: true, bufs: {}, els: {}, droneGain: null, hum: null, src: {},
  init() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    ['pai', 'choro'].forEach(n => { const e = new Audio(`audio/${n}.mp3`); e.preload = 'auto'; this.els[n] = e; });
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    this.master = this.ctx.createGain(); this.master.gain.value = this.on ? 1 : 0;
    this.master.connect(this.ctx.destination);
    ['pai', 'choro', 'ninar'].forEach(n => fetch(`audio/${n}.mp3`).then(r => r.arrayBuffer())
      .then(b => new Promise((ok, no) => this.ctx.decodeAudioData(b, ok, no)))
      .then(buf => { this.bufs[n] = buf; }).catch(() => {}));
    this.startDrone();
  },
  noiseBuf(sec) {
    const b = this.ctx.createBuffer(1, Math.max(1, this.ctx.sampleRate * sec | 0), this.ctx.sampleRate);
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
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    param.cancelScheduledValues(now); param.setValueAtTime(param.value, now); param.linearRampToValueAtTime(v, now + t);
  },
  drone(v, t = 1.5) { if (this.ctx) this.ramp(this.droneGain.gain, v, t); },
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
      this.hum = { g, n, o, og };
      this.ramp(g.gain, 1, 0.3);
    } else if (!on && this.hum) {
      const h = this.hum; this.hum = null; this.ramp(h.g.gain, 0, 0.4);
      setTimeout(() => { try { h.n.stop(); h.o.stop(); } catch (e) {} }, 600);
    }
  },
  set(v) { this.on = v; if (this.master) this.master.gain.value = v ? 1 : 0; Object.values(this.els).forEach(e => e.muted = !v); },
  burst(dur, type, freq, vol, q = 1) {
    if (!this.ctx || !this.on) return;
    const c = this.ctx, s = c.createBufferSource(); s.buffer = this.noiseBuf(dur);
    const f = c.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q;
    const g = c.createGain(), t = c.currentTime;
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f).connect(g).connect(this.master); s.start();
  },
  tone(freq, dur, vol = 0.12, type = 'sine', delay = 0) {
    if (!this.ctx || !this.on) return;
    const c = this.ctx, o = c.createOscillator(), g = c.createGain(), t = c.currentTime + delay;
    o.type = type; o.frequency.value = freq;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.01);
    g.gain.setValueAtTime(vol, t + Math.max(0.02, dur - 0.03)); g.gain.linearRampToValueAtTime(0, t + dur);
    o.connect(g).connect(this.master); o.start(t); o.stop(t + dur + 0.05);
  },
  step() { this.burst(0.08, 'lowpass', rnd(380, 520), 0.16); },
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
  bell(vol = 0.18) { [1320, 1980, 2640].forEach((f, i) => this.tone(f * rnd(0.995, 1.005), 0.9, vol / (i + 1.5), 'sine')); this.tone(660, 0.25, vol * 0.3, 'triangle'); },
  squeak(vol) { if (vol > 0.01) { this.tone(rnd(900, 1300), 0.07, vol * 0.08, 'sawtooth'); } },
  unlock() { this.tone(520, 0.06, 0.08, 'square'); this.tone(780, 0.1, 0.08, 'square', 0.07); this.burst(0.15, 'bandpass', 2500, 0.15, 3); },
  locked() { this.burst(0.12, 'lowpass', 300, 0.35); this.tone(110, 0.15, 0.1, 'square'); },
  pickup() { this.tone(660, 0.08, 0.07, 'triangle'); this.tone(990, 0.14, 0.07, 'triangle', 0.08); },
  key() { this.tone(1200, 0.04, 0.05, 'square'); },
  wrong() { this.tone(180, 0.25, 0.1, 'square'); this.tone(150, 0.3, 0.1, 'square', 0.12); },
  hurt() { this.burst(0.35, 'lowpass', 600, 0.5); this.tone(70, 0.4, 0.3, 'sawtooth'); },
  ring() { for (let i = 0; i < 2; i++) { this.tone(440, 0.35, 0.07, 'square', i * 0.45); this.tone(480, 0.35, 0.07, 'square', i * 0.45); } },
  scream() {
    if (!this.ctx || !this.on) return;
    const c = this.ctx, t = c.currentTime, dur = 1.6;
    const out = c.createGain(); out.connect(this.master);
    out.gain.setValueAtTime(0, t); out.gain.linearRampToValueAtTime(0.6, t + 0.05);
    out.gain.setValueAtTime(0.6, t + dur - 0.4); out.gain.linearRampToValueAtTime(0, t + dur);
    const ws = c.createWaveShaper(), curve = new Float32Array(1024);
    for (let i = 0; i < 1024; i++) { const x = i / 512 - 1; curve[i] = Math.tanh(x * 6); }
    ws.curve = curve; ws.connect(out);
    [430, 517, 690].forEach((f, i) => {
      const o = c.createOscillator(); o.type = i % 2 ? 'sawtooth' : 'square';
      o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f * 1.4, t + 0.4); o.frequency.exponentialRampToValueAtTime(f * 0.6, t + dur);
      const g = c.createGain(); g.gain.value = 0.12; o.connect(g).connect(ws); o.start(t); o.stop(t + dur);
    });
  },
  play(name, vol = 1.3) {
    if (!this.on) return;
    if (this.ctx && this.bufs[name]) {
      const s = this.ctx.createBufferSource(); s.buffer = this.bufs[name];
      const g = this.ctx.createGain(); g.gain.value = vol; s.connect(g).connect(this.master); s.start(); this.src[name] = s; return;
    }
    const e = this.els[name]; if (e) { e.currentTime = 0; e.play().catch(() => {}); }
  },
  // música em loop com fade (canção de ninar dos quadros e da casa)
  music(name, vol = 0.55) {
    if (this.mus && this.mus.name === name) return;
    this.musicStop(0.4);
    const c = this.ctx; if (!c) return;
    const go = () => {
      if (!this.bufs[name]) { this.musWait = setTimeout(go, 300); return; }
      const s = c.createBufferSource(); s.buffer = this.bufs[name]; s.loop = true;
      const g = c.createGain(); g.gain.setValueAtTime(0, c.currentTime); g.gain.linearRampToValueAtTime(vol, c.currentTime + 1.5);
      s.connect(g).connect(this.master); s.start(); this.mus = { name, s, g };
    };
    this.mus = { name }; go();
  },
  musicStop(fade = 1.2) {
    clearTimeout(this.musWait); const m = this.mus; this.mus = null;
    if (!m || !m.s || !this.ctx) return;
    const t = this.ctx.currentTime; try { m.g.gain.cancelScheduledValues(t); m.g.gain.setValueAtTime(m.g.gain.value, t); m.g.gain.linearRampToValueAtTime(0, t + fade); m.s.stop(t + fade + 0.05); } catch (e) {}
  },
  stop(name) { try { this.src[name] && this.src[name].stop(); } catch (e) {} this.src[name] = null; if (this.els[name]) this.els[name].pause(); },
};

/* ---------- voz robótica ---------- */
const Voice = {
  ok: 'speechSynthesis' in window, v: null,
  pick() { if (!this.ok) return; const vs = speechSynthesis.getVoices(); this.v = vs.find(v => /pt[-_]BR/i.test(v.lang)) || vs.find(v => /^pt/i.test(v.lang)) || null; },
  unlock() { if (!this.ok) return; try { const u = new SpeechSynthesisUtterance(' '); u.volume = 0; speechSynthesis.speak(u); } catch (e) {} },
  say(text, done) {
    if (!this.ok || !A.voiceOn || !A.on) { done && setTimeout(done, 300 + text.length * 40); return; }
    try {
      speechSynthesis.cancel(); if (!this.v) this.pick();
      const u = new SpeechSynthesisUtterance(text);
      u.lang = 'pt-BR'; if (this.v) u.voice = this.v; u.pitch = 0.05; u.rate = 0.82; u.volume = 1;
      let fired = false; const fin = () => { if (!fired) { fired = true; done && done(); } };
      u.onend = fin; u.onerror = fin; this.cur = u; speechSynthesis.speak(u);
      setTimeout(fin, 900 + text.length * 95);
    } catch (e) { done && setTimeout(done, 300); }
  },
  stop() { if (this.ok) try { speechSynthesis.cancel(); } catch (e) {} },
};
if (Voice.ok) { Voice.pick(); speechSynthesis.onvoiceschanged = () => Voice.pick(); }
function vibrate(p) { if (G.vibe && navigator.vibrate) try { navigator.vibrate(p); } catch (e) {} }

/* ==========================================================
   ENTRADA (joystick + teclado)
   ========================================================== */
const input = { jx: 0, jy: 0, kx: 0, ky: 0, keys: {} };
const stick = $('#stick'), knob = $('#knob');
const joy = { id: null, cx: 0, cy: 0 };
function placeStick(x, y) {
  if (x == null) { stick.style.left = ''; stick.style.top = ''; stick.style.bottom = ''; return; }
  const r = stick.offsetWidth / 2 || 80;
  stick.style.left = (x - r) + 'px'; stick.style.top = (y - r) + 'px'; stick.style.bottom = 'auto';
}
function resetKnob() { joy.id = null; input.jx = input.jy = 0; knob.style.transform = ''; stick.classList.remove('on'); placeStick(null); }
function moveJoy(e) {
  let dx = e.clientX - joy.cx, dy = e.clientY - joy.cy;
  const max = 56, m = Math.hypot(dx, dy);
  if (m > max) { dx = dx / m * max; dy = dy / m * max; }
  knob.style.transform = `translate(${dx}px,${dy}px)`;
  input.jx = dx / max; input.jy = dy / max;
  if (!isFinite(input.jx) || !isFinite(input.jy)) input.jx = input.jy = 0;
}
addEventListener('pointerdown', e => {
  if (!G.controls || G.dialog || G.paused || joy.id !== null || G.hidden) return;
  if (e.target.closest('button, #dialog, .screen, .ov')) return;
  if (e.clientX > innerWidth * 0.62) return;
  e.preventDefault(); A.init();
  joy.id = e.pointerId; joy.cx = e.clientX; joy.cy = e.clientY;
  placeStick(joy.cx, joy.cy); stick.classList.add('on'); moveJoy(e);
}, { passive: false });
addEventListener('pointermove', e => { if (e.pointerId === joy.id) { e.preventDefault(); moveJoy(e); } }, { passive: false });
['pointerup', 'pointercancel'].forEach(ev => addEventListener(ev, e => { if (e.pointerId === joy.id) resetKnob(); }));
addEventListener('blur', resetKnob);
document.addEventListener('touchmove', e => { if (joy.id !== null) e.preventDefault(); }, { passive: false });
function keyAxis() {
  const k = input.keys;
  input.kx = (k.arrowright || k.d ? 1 : 0) - (k.arrowleft || k.a ? 1 : 0);
  input.ky = (k.arrowdown || k.s ? 1 : 0) - (k.arrowup || k.w ? 1 : 0);
}

/* ==========================================================
   DIÁLOGO (com escolhas)
   ========================================================== */
const dlg = $('#dialog'), dName = $('#dname'), dText = $('#dtext'), dChoices = $('#dchoices');
let dq = [], dDone = null, typing = null, full = '', lockUntil = 0, curLine = null;
function say(lines, done) {
  G.dialog = true; dq = (Array.isArray(lines) ? lines : [lines]).slice(); dDone = done;
  setControls(false); dlg.classList.add('show'); nextLine();
}
function sayP(lines) { return new Promise(r => say(lines, r)); }
function showChoices(L) {
  dChoices.innerHTML = '';
  L.choices.filter(c => !c.if || c.if()).forEach(c => {
    const b = document.createElement('button'); b.textContent = c.t;
    b.addEventListener('click', ev => { ev.stopPropagation(); A.blip(); dChoices.innerHTML = ''; curLine = null; if (c.fn) c.fn(); if (!c.stay) nextLine(true); });
    dChoices.appendChild(b);
  });
  dlg.classList.add('choosing');
}
function nextLine(force) {
  if (!force && performance.now() < lockUntil) return;
  if (curLine && curLine.choices && !force) { if (typing) { clearInterval(typing); typing = null; dText.textContent = full; showChoices(curLine); } return; }
  if (typing) { clearInterval(typing); typing = null; dText.textContent = full; if (curLine && curLine.choices) showChoices(curLine); return; }
  dlg.classList.remove('choosing');
  const L = dq.shift(); curLine = L || null;
  if (!L) {
    dlg.classList.remove('show'); G.dialog = false;
    const f = dDone; dDone = null;
    if (G.mode === 'explore' || G.mode === 'mg2') setControls(true);
    if (f) f(); return;
  }
  if (typeof L === 'string') { dq.unshift({ who: '', text: L }); return nextLine(true); }
  if (L.fx) L.fx();
  if (L.lock) lockUntil = performance.now() + L.lock;
  dName.textContent = L.who || '';
  dName.className = { Pai: 'pai', 'Coordenação': 'coord', Nathan: 'coord', Churreiro: 'pai', Nicolau: 'nico', Helena: 'nico', Clara: 'nico' }[L.who] || (L.who ? 'reche' : 'narr');
  full = L.text; let i = 0; dText.textContent = '';
  dText.style.fontStyle = L.who ? 'normal' : 'italic';
  typing = setInterval(() => {
    i++; dText.textContent = full.slice(0, i);
    if (i % 3 === 0 && full[i - 1] !== ' ') A.blip();
    if (i >= full.length) { clearInterval(typing); typing = null; if (L.choices) showChoices(L); }
  }, L.slow ? 65 : 26);
}
dlg.addEventListener('pointerdown', e => { if (e.target.closest('button')) return; e.preventDefault(); if (!G.paused) nextLine(); });
function ask(text, choices, who = '') { return new Promise(res => say([{ who, text, choices: choices.map((c, i) => ({ t: c, fn: () => res(i) })) }])); }

/* ---------- avisos curtos ---------- */
let toastT = null;
function toast(msg) {
  const t = $('#toast'); t.textContent = msg; t.classList.add('show');
  clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('show'), 2200);
}

/* ---------- documento ---------- */
function showDoc(title, body, opts = {}) {
  return new Promise(res => {
    const o = $('#doc'); o.className = 'ov show' + (opts.cls ? ' ' + opts.cls : '');
    $('#docTitle').textContent = title;
    $('#docBody').innerHTML = (opts.img ? `<img src="${opts.img}" alt="">` : '') + body.split('\n\n').map(p => `<p>${esc(p).replace(/\n/g, '<br>')}</p>`).join('');
    G.ui = true; setControls(false);
    $('#docClose').onclick = () => { A.blip(); o.className = 'ov'; G.ui = false; if (G.mode === 'explore') setControls(true); res(); };
  });
}

/* ---------- teclado de senha ---------- */
function keypad(title, len, type = 'num') {
  return new Promise(res => {
    const o = $('#keypad'); o.className = 'ov show'; G.ui = true; setControls(false);
    $('#kpTitle').textContent = title;
    let v = '';
    const disp = $('#kpDisp'), grid = $('#kpKeys');
    const draw = () => { disp.textContent = (v + '_'.repeat(Math.max(0, len - v.length))).split('').join(' '); };
    const keys = type === 'num' ? '123456789'.split('').concat(['CLR', '0', '←']) : 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('').concat(['CLR', '←']);
    grid.className = type === 'num' ? 'num' : 'alpha';
    grid.innerHTML = keys.map(k => `<button data-k="${k}">${k === 'CLR' ? 'Limpar' : k}</button>`).join('') + '<button data-k="ok" class="ok">OK</button>';
    draw();
    const close = r => { o.className = 'ov'; G.ui = false; grid.onclick = null; $('#kpCancel').onclick = null; if (G.mode === 'explore') setControls(true); res(r); };
    grid.onclick = e => {
      const b = e.target.closest('button'); if (!b) return; const k = b.dataset.k; A.key();
      if (k === 'CLR') v = ''; else if (k === '←') v = v.slice(0, -1);
      else if (k === 'ok') { close(v); return; }
      else if (v.length < len) v += k;
      draw();
    };
    $('#kpCancel').onclick = () => { A.blip(); close(null); };
  });
}

/* ---------- salvar ---------- */
const SAVE_KEY = 'hexcodex_save_v2';
function hasSave() { try { return !!localStorage.getItem(SAVE_KEY); } catch (e) { return false; } }
