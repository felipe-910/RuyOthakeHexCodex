'use strict';
/* ==========================================================
   MINIJOGOS DOS QUADROS — estilo 8-bit top-down (tipo minigames de FNAF)
   Tela virtual 128x140 (12px de cabeçalho + arena 128x128), ampliada sem suavização.
   ========================================================== */
let MG = null;
const PW = 128, PH = 140, AY = 12; // largura, altura, início da arena
const pxc = document.createElement('canvas'); pxc.width = PW; pxc.height = PH;
const px = pxc.getContext('2d');
const dkc = document.createElement('canvas'); dkc.width = PW; dkc.height = PH;
const dk = dkc.getContext('2d');

function startMG(def, onEnd) {
  G.prevMode = G.mode; G.mode = 'mg'; setControls(false); hud(false); resetKnob();
  document.body.classList.add('mg');
  MG = Object.assign({ t: 0, onEnd, P: { x: 64, y: 100, moving: false, back: false } }, def);
  $('#mghud').className = ''; $('#mgBtn').className = '';
  A.music('ninar');
  G.fade = 1; G.fadeTarget = 0;
  MG.init && MG.init();
}
function endMG() {
  const m = MG; MG = null; $('#mghud').className = ''; $('#mgBtn').className = ''; A.musicStop();
  document.body.classList.remove('mg'); setControls(false);
  G.mode = 'explore'; G.fade = 1; G.fadeTarget = 0; hud(true);
  if (m && m.onEnd) m.onEnd(); else setControls(true);
}
function mgPlay(on) { setControls(on); if (!on) $('#mgBtn').className = ''; }
function mgBtn(label) { const b = $('#mgBtn'); if (label) { if (b.textContent !== label) b.textContent = label; b.className = 'show'; } else b.className = ''; }
$('#mgBtn').addEventListener('pointerdown', e => { e.preventDefault(); if (MG && MG.btn && !G.dialog && G.controls) MG.btn(); });
addEventListener('keydown', e => { if (G.mode === 'mg' && MG && !G.dialog && G.controls && (e.key === ' ' || e.key === 'Enter' || e.key.toLowerCase() === 'e') && $('#mgBtn').classList.contains('show')) { e.preventDefault(); MG.btn && MG.btn(); } });

/* ---------- fonte pixel 3x5 ---------- */
const FONT = {
  'A': '.#.#.#####.##.#',
  'B': '##.#.###.#.###.',
  'C': '.###..#..#...##',
  'D': '##.#.##.##.###.',
  'E': '####..##.#..###',
  'F': '####..##.#..#..',
  'G': '.###..#.##.#.##',
  'H': '#.##.#####.##.#',
  'I': '###.#..#..#.###',
  'J': '..#..#..##.#.#.',
  'K': '#.##.###.#.##.#',
  'L': '#..#..#..#..###',
  'M': '#.########.##.#',
  'N': '##.#.##.##.##.#',
  'O': '.#.#.##.##.#.#.',
  'P': '##.#.###.#..#..',
  'Q': '.#.#.##.###..##',
  'R': '##.#.###.#.##.#',
  'S': '.###...#...###.',
  'T': '###.#..#..#..#.',
  'U': '#.##.##.##.####',
  'V': '#.##.##.##.#.#.',
  'W': '#.##.########.#',
  'X': '#.##.#.#.#.##.#',
  'Y': '#.##.#.#..#..#.',
  'Z': '###..#.#.#..###',
  '0': '####.##.##.####',
  '1': '.#.##..#..#.###',
  '2': '##...#.#.#..###',
  '3': '##...#.#...###.',
  '4': '#.##.####..#..#',
  '5': '####..##...###.',
  '6': '.###..####.####',
  '7': '###..#.#..#..#.',
  '8': '####.#####.####',
  '9': '####.####..###.',
  '.': '.............#.',
  ',': '..........#.#..',
  '!': '.#..#..#.....#.',
  '?': '##...#.#.....#.',
  ':': '....#.....#....',
  '-': '......###......',
  '\'': '.#..#..........',
  '"': '#.##.#.........',
  '/': '..#..#.#.#..#..',
  '(': '.#.#..#..#...#.',
  ')': '.#...#..#..#.#.',
  ' ': '...............',
};
const plain = s => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toUpperCase();
function ptxt(s, x, y, col = '#fff', align = 'left', sc = 1) {
  s = plain(s); const w = s.length * 4 * sc - sc;
  if (align === 'center') x -= w / 2; else if (align === 'right') x -= w;
  x = Math.round(x); y = Math.round(y); px.fillStyle = col;
  for (let i = 0; i < s.length; i++) {
    const g = FONT[s[i]] || FONT['?'];
    for (let p = 0; p < 15; p++) if (g[p] === '#') px.fillRect(x + i * 4 * sc + (p % 3) * sc, y + ((p / 3) | 0) * sc, sc, sc);
  }
}
function pwrap(s, max) { const out = []; let l = ''; plain(s).split(' ').forEach(w => { if ((l + ' ' + w).trim().length > max) { out.push(l.trim()); l = w; } else l += ' ' + w; }); if (l.trim()) out.push(l.trim()); return out; }
function header(l1, l2, c1 = '#fff', c2 = '#e8c46a') {
  px.fillStyle = '#000'; px.fillRect(0, 0, PW, AY);
  if (l1) ptxt(l1, PW / 2, 0, c1, 'center');
  if (l2) ptxt(l2, PW / 2, 6, c2, 'center');
}

/* ---------- primitivas pixel ---------- */
function pr(c, x, y, w = 1, h = 1) { px.fillStyle = c; px.fillRect(Math.round(x), Math.round(y), w, h); }
function pcirc(c, x, y, r) { for (let j = -r; j <= r; j++) { const w = Math.round(Math.sqrt(r * r - j * j)); pr(c, x - w, y + j, w * 2 + 1, 1); } }
// boneco 7x13 (pés em x,y)
function guy(x, y, o = {}) {
  x = Math.round(x); y = Math.round(y);
  const sh = o.shirt || '#3a6ad0', sk = o.skin || '#f0c8a0', hr = o.hair || '#3a2410', pa = o.pants || '#22263a';
  const st = o.moving ? (Math.floor(G.t * 9) % 2) : 0, sm = o.small ? 1 : 0;
  if (o.alpha != null) px.globalAlpha = o.alpha;
  if (!o.float) pr('rgba(0,0,0,.35)', x - 3, y, 7, 1);
  const ly = o.float ? y - 2 : y;
  pr(pa, x - 2, ly - 3 + sm, 2, 3 - st - sm); pr(pa, x + 1, ly - 3 + sm, 2, 2 + st - sm);
  const by = y - 7 + sm * 2;
  pr(sh, x - 3, by, 7, 4 - sm);
  if (!o.noArms) { pr(o.sleeve || sk, x - 4, by + 1, 1, 3 - sm); pr(o.sleeve || sk, x + 4, by + 1, 1, 3 - sm); }
  if (o.apron) pr('#f2f2ee', x - 2, by + 1, 5, 4 - sm);
  const hy = by - 4;
  pr(sk, x - 2, hy, 5, 4);
  pr(hr, x - 2, hy - 1, 5, 2);
  if (o.long) { pr(hr, x - 3, hy, 1, 4); pr(hr, x + 3, hy, 1, 4); }
  if (o.cap) { pr(o.cap, x - 3, hy - 2, 7, 2); pr(o.cap, x - 2, hy - 3, 5, 1); }
  if (o.back) pr(hr, x - 2, hy, 5, 3);
  else if (!o.noface) {
    const e = o.eyes || '#111'; pr(e, x - 1, hy + 1); pr(e, x + 1, hy + 1);
    if (o.glasses) { pr('#111', x - 2, hy + 1, 5, 1); }
    if (o.stache) pr('#2a1a10', x - 1, hy + 3, 3, 1);
    if (o.smile) pr('#a04040', x, hy + 3);
    if (o.sad) pr('#4060a0', x - 1, hy + 2);
  }
  if (o.bow) pr('#f0d040', x + 2, hy - 2, 2, 2);
  if (o.carry === 'churro') { pr('#c88a3a', x + 4, by - 4, 1, 5); pr('#e0a850', x + 4, by - 5); }
  else if (o.carry === 'cafe') { pr('#eee', x + 4, by - 1, 2, 2); pr('#6a3a1a', x + 4, by - 1, 2, 1); }
  else if (o.carry === 'prato') { pr('#ddd', x + 3, by - 2, 4, 1); pr('#c84', x + 4, by - 3, 2, 1); }
  else if (o.carry === 'coberta') { pr('#5a7ac0', x + 3, by - 2, 4, 3); }
  px.globalAlpha = 1;
}
function solidHit(x, y, walls) { return x < 3 || x > PW - 3 || y < 4 || y > 127 || walls.some(w => x + 3 > w[0] && x - 3 < w[0] + w[2] && y > w[1] && y - 3 < w[1] + w[3]); }
function moveP(P, dt, walls, sp = 42) {
  keyAxis();
  let ix = clamp((input.jx || 0) + input.kx, -1, 1), iy = clamp((input.jy || 0) + input.ky, -1, 1);
  const m = Math.hypot(ix, iy); if (m < 0.18) { ix = iy = 0; } else if (m > 1) { ix /= m; iy /= m; }
  P.moving = !!(ix || iy);
  if (!G.controls) { P.moving = false; return; }
  if (iy < -0.3) P.back = true; else if (iy > 0.3 || Math.abs(ix) > 0.3) P.back = false;
  const nx = P.x + ix * sp * dt, ny = P.y + iy * sp * dt;
  if (!solidHit(nx, P.y, walls)) P.x = nx;
  if (!solidHit(P.x, ny, walls)) P.y = ny;
  if (P.moving) { P.st = (P.st || 0) + dt; if (P.st > 0.22) { P.st = 0; A.tone(90 + rnd(0, 20), 0.03, 0.05, 'square'); } }
}
const near = (P, x, y, d) => Math.hypot(P.x - x, P.y - y) < d;
const chip = (f, d = 0.08, v = 0.12) => A.tone(f, d, v, 'square');

/* ---------- desenho na tela ---------- */
let scanPat = null;
function mgView() {
  const port = cv.height > cv.width;
  let s, ox, oy;
  if (port) { s = cv.width / PW; ox = 0; oy = Math.max(10 * DPR, Math.min((cv.height - PH * s) * 0.22, 90 * DPR)); }
  else { s = (cv.height - 8 * DPR) / PH; ox = (cv.width - PW * s) / 2; oy = 4 * DPR; }
  return { s, ox, oy };
}
function pxRender(m) {
  px.setTransform(1, 0, 0, 1, 0, 0); px.globalAlpha = 1; px.globalCompositeOperation = 'source-over';
  px.fillStyle = '#000'; px.fillRect(0, 0, PW, PH);
  px.save(); px.translate(0, AY); px.beginPath(); px.rect(0, 0, PW, 128); px.clip();
  m.draw();
  px.restore();
  m.hud && m.hud();
  const V = mgView();
  ctx.setTransform(1, 0, 0, 1, 0, 0); rect('#000', 0, 0, cv.width, cv.height);
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(pxc, V.ox, V.oy, PW * V.s, PH * V.s);
  // falha de imagem (glitch) de vez em quando
  if (Math.random() < 0.035 || (m.glitch || 0) > 0) {
    const n = 1 + (Math.random() * 3 | 0);
    for (let i = 0; i < n; i++) { const y = (Math.random() * PH) | 0, h = 1 + (Math.random() * 4 | 0), dx = (Math.random() - 0.5) * 10 * V.s; ctx.drawImage(pxc, 0, y, PW, h, V.ox + dx, V.oy + y * V.s, PW * V.s, h * V.s); }
  }
  ctx.imageSmoothingEnabled = true;
  if (!scanPat) { const sc = document.createElement('canvas'); sc.width = 1; sc.height = 3; const c2 = sc.getContext('2d'); c2.fillStyle = 'rgba(0,0,0,.28)'; c2.fillRect(0, 2, 1, 1); scanPat = ctx.createPattern(sc, 'repeat'); }
  ctx.fillStyle = scanPat; ctx.fillRect(V.ox, V.oy, PW * V.s, PH * V.s);
  const g = ctx.createRadialGradient(V.ox + PW * V.s / 2, V.oy + PH * V.s / 2, PW * V.s * 0.35, V.ox + PW * V.s / 2, V.oy + PH * V.s / 2, PW * V.s * 0.8);
  g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,.45)'); ctx.fillStyle = g; ctx.fillRect(V.ox, V.oy, PW * V.s, PH * V.s);
}
// escuridão com círculos de luz (na arena)
function darkness(a, lights) {
  dk.globalCompositeOperation = 'source-over'; dk.clearRect(0, 0, PW, PH);
  dk.fillStyle = `rgba(0,0,0,${a})`; dk.fillRect(0, 0, PW, PH);
  dk.globalCompositeOperation = 'destination-out';
  for (const [x, y, r] of lights) { const g = dk.createRadialGradient(x, y + AY, 0, x, y + AY, r); g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(0.6, 'rgba(0,0,0,.7)'); g.addColorStop(1, 'rgba(0,0,0,0)'); dk.fillStyle = g; dk.fillRect(x - r, y + AY - r, r * 2, r * 2); }
  px.save(); px.setTransform(1, 0, 0, 1, 0, 0); px.drawImage(dkc, 0, 0); px.restore();
}

/* ==========================================================
   QUADRO 1 — A FILHA (estrada + hospital)
   ========================================================== */
const MG_DRIVE = {
  init() {
    this.ph = 'drive'; this.x = 0; this.vx = 0; this.scroll = 0; this.pud = []; this.next = 1; this.skid = 0; this.cap = ''; this.trees = Array.from({ length: 10 }, (_, i) => ({ y: i * 14, s: Math.random() < 0.5 ? -1 : 1, o: rnd(0, 8) }));
    this.caps = [[1, 'LEVE A CLARA PARA CASA'], [3, 'CLARA: PAI, FOI A MELHOR FESTA DO MUNDO!'], [7, 'NICOLAU: FOI SIM, FILHA. SEGURA O BALAO.'],
      [11, 'CLARA: QUANDO EU CRESCER EU VOU LEMBRAR DESSA FESTA?'], [15, 'NICOLAU: VAI SIM. A GENTE VAI LEMBRAR DE TUDO.'],
      [19, 'CLARA: E SE EU ESQUECER?'], [23, 'NICOLAU: AI EU LEMBRO POR VOCE.'], [26.5, '']];
    A.drone(0.3, 2); mgPlay(true);
  },
  update(dt) {
    const t = this.t;
    if (this.ph === 'drive') {
      keyAxis(); const ix = clamp((input.jx || 0) + input.kx, -1, 1);
      this.vx += (ix * 34 - this.vx) * Math.min(1, dt * 6);
      this.x = clamp(this.x + (this.vx + this.skid) * dt, -22, 22); this.skid *= 0.9;
      if (t < 26.5) this.scroll += dt * 60;
      if (t > this.next && t < 24) { this.next = t + rnd(0.8, 1.6); this.pud.push({ x: rnd(-20, 20), y: -8 }); }
      this.pud.forEach(p => { p.y += dt * 60; if (!p.hit && Math.abs(p.y - 100) < 6 && Math.abs(p.x - this.x) < 8) { p.hit = 1; this.skid = (Math.random() < 0.5 ? -1 : 1) * 46; G.shake = 0.4; A.burst(0.3, 'lowpass', 500, 0.3); chip(70, 0.2); } });
      this.pud = this.pud.filter(p => p.y < 140);
      this.caps.forEach(c => { if (t >= c[0]) this.cap = c[1]; });
      if (t > 24.5 && !this.horn) { this.horn = 1; A.tone(220, 1.4, 0.15, 'sawtooth'); A.tone(277, 1.4, 0.12, 'sawtooth'); }
      if (t > 27.3) { this.ph = 'crash'; this.ct = 0; mgPlay(false); A.thud(); A.burst(1.2, 'lowpass', 900, 0.7); vibrate([400, 100, 300]); G.flash = 1; this.glitch = 1; }
    } else if (this.ph === 'crash') {
      this.ct += dt; this.glitch = Math.max(0, 1 - this.ct);
      if (this.ct > 3 && !this.hospStarted) { this.hospStarted = 1; this.hosp(); }
    } else if (this.ph === 'hosp') {
      moveP(this.P, dt, this.walls, 34);
      if (!this.ghostGone && near(this.P, 64, 30, 26)) { this.ghostGone = 1; this.gt = 0.6; A.static(0.5, 0.25); this.glitch = 0.5; }
      if (this.gt > 0) this.gt -= dt; this.glitch = Math.max(0, (this.glitch || 0) - dt);
      if (this.P.y < 16 && !this.done) { this.done = 1; this.end(); }
    }
  },
  async hosp() {
    await sayP([{ who: '', text: 'Hospital Municipal. 23h40.' }]);
    this.ph = 'hosp'; this.P = { x: 64, y: 118 };
    this.walls = [[0, 0, 44, 128], [84, 0, 44, 128], [44, 0, 14, 10], [70, 0, 14, 10]];
    mgPlay(true);
  },
  async end() {
    mgPlay(false);
    await sayP([{ who: '', text: 'O Nicolau está sentado sozinho no fim do corredor, segurando um balão murcho.' }, { who: '', text: 'Ele sobreviveu. A Clara, não.' }]);
    await showDoc('Caderno do Nicolau', 'Se eu conseguir lembrar dela inteira, ela volta.\n\nO cabelo preso com o laço amarelo. O jeito que ela ria com a boca fechada. A pergunta no carro.\n\nEu prometi que lembraria por ela.', { cls: 'paper' });
    endMG();
  },
  draw() {
    const t = this.t;
    if (this.ph === 'drive' || this.ph === 'crash') {
      if (this.ph === 'crash' && this.ct > 0.4) { pr('#000', 0, 0, PW, 128); if (this.ct > 1.2) { ptxt('23:40', 64, 54, '#c33', 'center', 2); } return; }
      pr('#0c1a10', 0, 0, PW, 128);
      for (const tr of this.trees) { const y = ((tr.y + this.scroll) % 140) - 10; const x = tr.s < 0 ? 10 + tr.o : 110 - tr.o; pcirc('#123a1c', x, y, 5); pr('#0a2412', x - 1, y + 4, 2, 3); }
      pr('#1c1c20', 34, 0, 60, 128); pr('#cfcfcf', 34, 0, 1, 128); pr('#cfcfcf', 93, 0, 1, 128);
      for (let y = -16 + (this.scroll % 16); y < 128; y += 16) pr('#c9b45a', 63, y, 2, 8);
      this.pud.forEach(p => { pr('#2c4a6a', 64 + p.x - 5, p.y - 1, 10, 3); pr('#3c6a8a', 64 + p.x - 3, p.y, 6, 1); });
      // carro (vista de cima)
      const cx = Math.round(64 + this.x), cy = 100;
      for (let i = 0; i < 6; i++) pr(`rgba(255,240,170,${0.13 - i * 0.018})`, cx - 3 - i, cy - 14 - i * 5, 6 + i * 2, 5);
      pr('#000', cx - 5, cy - 7, 11, 17);
      pr('#9a2a2a', cx - 5, cy - 8, 10, 16); pr('#7fa6c4', cx - 4, cy - 6, 8, 3); pr('#5a1a1a', cx - 4, cy - 2, 8, 6); pr('#7fa6c4', cx - 4, cy + 5, 8, 2);
      pr('#f0d040', cx + 1, cy - 1, 2, 2); pr('#3a2410', cx - 3, cy - 1, 2, 2); // Clara (laço) e Nicolau
      pr('#fff8c0', cx - 4, cy - 9, 2, 1); pr('#fff8c0', cx + 2, cy - 9, 2, 1);
      pcirc('#f0d040', cx + 6, cy - 12, 2); pr('#ddd', cx + 5, cy - 10, 1, 4);
      // caminhão
      if (t > 24.5) { const k = clamp((t - 24.5) / 2.8, 0, 1), ty = -20 + k * 100; pr('#ddd', 50, ty - 16, 28, 16); pr('#fff', 52, ty, 6, 3); pr('#fff', 70, ty, 6, 3); for (let i = 0; i < 4; i++) pr(`rgba(255,255,220,${0.25 * k})`, 46 - i * 4, ty + 3 + i * 6, 36 + i * 8, 6); }
      // chuva
      for (let i = 0; i < 30; i++) pr('rgba(170,190,220,.5)', (Math.random() * PW) | 0, (Math.random() * 128) | 0, 1, 3);
    } else {
      // hospital
      pr('#0e1214', 0, 0, PW, 128);
      for (let y = 0; y < 128; y += 8) for (let x = 44; x < 84; x += 8) pr(((x + y) / 8) % 2 ? '#c8ccc4' : '#b4b8b0', x, y, 8, 8);
      pr('#7a8a84', 43, 0, 1, 128); pr('#7a8a84', 84, 0, 1, 128);
      for (let y = 20; y < 120; y += 24) { pr('#3a4a5a', 44, y, 4, 10); pr('#3a4a5a', 80, y + 10, 4, 10); }
      pr('#2a2e34', 58, 0, 12, 10); ptxt('UTI', 64, 2, '#c33', 'center');
      pr('#5a6a7a', 46, 60, 6, 3); pr('#5a6a7a', 76, 90, 6, 3); // bancos
      if (!this.ghostGone || this.gt > 0) { if (!(this.gt > 0 && Math.random() < 0.5)) guy(64, 30, { small: 1, shirt: '#e8a0b0', hair: '#3a2410', bow: 1, alpha: 0.85 }); }
      if (this.ghostGone) { pcirc('#a09030', 66, 22, 2); pr('#888', 66, 24, 1, 3); }
      guy(this.P.x, this.P.y, { shirt: '#e8e8e8', hair: '#111', glasses: 1, moving: this.P.moving, back: this.P.back });
      darkness(0.55, [[64, 20, 34], [this.P.x, this.P.y - 6, 30]]);
    }
  },
  hud() {
    if (this.ph === 'drive') { const l = pwrap(this.cap, 31); header(l[0] || '', l[1] || '', this.cap.startsWith('CLARA') ? '#f0d040' : '#fff', this.cap.startsWith('CLARA') ? '#f0d040' : '#fff'); }
    else if (this.ph === 'hosp') header('HOSPITAL MUNICIPAL', 'VA ATE O FIM DO CORREDOR');
    else header('', '');
  },
  render() { pxRender(this); },
};

/* ==========================================================
   QUADRO 2 — O AMIGO (você é o Nathan, 1998)
   ========================================================== */
const MG_FRIEND = {
  init() {
    this.round = 0; this.P = { x: 100, y: 116 };
    this.walls = [[0, 54, 56, 6], [72, 54, 56, 6], [56, 60, 4, 22], [56, 100, 4, 28], [20, 18, 18, 8], [84, 14, 30, 8], [14, 90, 22, 8], [104, 66, 18, 6]];
    A.drone(0.3, 2); this.start();
  },
  async start() {
    const r = this.round; this.carry = null; this.late = false; this.timer = 30; this.live = false;
    this.item = [['cafe', 18, 72, 'O CAFE'], ['prato', 26, 102, 'A COMIDA'], ['coberta', 112, 78, 'O COBERTOR']][r];
    this.nico = [[98, 30, 'desk'], [28, 30, 'chair'], [64, 22, 'mon']][r];
    this.P.x = 100; this.P.y = 116;
    await sayP([{ who: '', text: `1998. Noite ${r + 1}. Você é o Nathan.` }, { who: '', text: `Leve ${['um café', 'um prato de comida', 'um cobertor'][r]} para o Nicolau antes que esfrie.` }]);
    this.live = true; mgPlay(true);
  },
  btn() { if (!this.carry && near(this.P, this.item[1], this.item[2], 12)) { this.carry = this.item[0]; A.pickup(); } },
  update(dt) {
    if (!this.live) return;
    moveP(this.P, dt, this.walls, 44);
    this.timer -= dt; if (this.timer <= 0 && !this.late) { this.late = true; A.wrong(); }
    mgBtn(!this.carry && near(this.P, this.item[1], this.item[2], 12) ? 'Pegar' : '');
    if (this.carry && near(this.P, this.nico[0], this.nico[1] + 4, 13)) this.reach();
  },
  async reach() {
    this.live = false; mgPlay(false);
    const r = this.round;
    const L = [
      [{ who: 'Nathan', text: 'Nico, trouxe café. Você tá aqui desde ontem.' }, { who: 'Nicolau', text: 'Valeu. Só mais uma hora. Tô perto, Nathan.' }],
      [{ who: '', text: 'O Nicolau está dormindo na cadeira de teste, com os eletrodos ainda na cabeça.' }, { who: 'Nathan', text: 'Nico... come alguma coisa. Por favor.' }],
      [{ who: 'Nathan', text: 'Nico, faz quatro dias que você não vai pra casa.' }, { who: 'Nicolau', text: 'Ela tá quase aqui, Nathan. Eu ouvi ela rindo hoje.' }, { who: 'Nathan', text: 'Eu também sinto falta dela. Mas isso não é a Clara.' }],
    ][r];
    if (this.late) L.unshift({ who: '', text: r === 0 ? 'O café já esfriou. O Nicolau nem percebe.' : r === 1 ? 'A comida esfriou.' : 'Você chegou tarde.' });
    this.carry = null; await sayP(L);
    this.round++;
    if (this.round < 3) return this.start();
    await sayP([{ who: '', text: 'De volta ao escritório, o Nathan liga um gravador de bolso.' }, { who: 'Nathan', text: '"13 de outubro de 1998. Se ele não parar até sexta, eu desligo a máquina. Mesmo que ele me odeie."' }]);
    endMG();
  },
  draw() {
    const t = this.t;
    pr('#1a1c22', 0, 0, PW, 128);
    for (let y = 0; y < 54; y += 6) for (let x = 0; x < PW; x += 6) pr(((x + y) / 6) % 2 ? '#cfd2cc' : '#c2c6be', x, y, 6, 6); // laboratório
    for (let y = 60; y < 128; y += 8) for (let x = 0; x < 56; x += 8) pr(((x + y) / 8) % 2 ? '#8a6a4a' : '#7a5a3c', x, y, 8, 8); // copa
    for (let y = 60; y < 128; y += 8) for (let x = 60; x < PW; x += 8) pr(((x + y) / 8) % 2 ? '#2e3440' : '#2a2f3a', x, y, 8, 8); // corredor
    this.walls.slice(0, 4).forEach(w => pr('#5a5e66', w[0], w[1], w[2], w[3]));
    ptxt('LAB', 4, 2, '#888'); ptxt('COPA', 4, 62, '#e0c8a0');
    // móveis
    pr('#3a3a3a', 20, 18, 18, 8); pr('#8a1d1d', 22, 20, 14, 1); // cadeira de teste
    pr('#555', 84, 14, 30, 8); pr('#123', 86, 15, 8, 5); pr('#123', 96, 15, 8, 5); pr('#123', 106, 15, 6, 5); // mesa com monitores
    for (let i = 0; i < 3; i++) if (Math.random() < 0.9) pr('#3a6a9a', 87 + i * 10, 16, 6, 3);
    pr('#2a2a2a', 48, 2, 32, 8); pr('#1a3a5a', 50, 3, 28, 6); // monitor grande
    pr('#6a4a2a', 14, 90, 22, 8); pr('#ddd', 8, 66, 14, 6); pr('#111', 10, 67, 4, 4); // mesa e cafeteira
    pr('#4a5a6a', 104, 66, 18, 6); // prateleira
    // item atual
    if (!this.carry && this.live) { const [k, x, y] = this.item; const bob = Math.sin(t * 6) > 0 ? 0 : 1; if (k === 'cafe') { pr('#eee', x - 1, y - 3 + bob, 3, 3); pr('#6a3a1a', x - 1, y - 3 + bob, 3, 1); } else if (k === 'prato') { pr('#ddd', x - 2, y - 2 + bob, 5, 2); pr('#c84', x - 1, y - 3 + bob, 3, 1); } else { pr('#5a7ac0', x - 3, y - 4 + bob, 6, 4); } pr('#e8c46a', x, y - 9 + bob, 1, 2); }
    // Nicolau
    const [nx, ny, k] = this.nico;
    if (k === 'chair') { pr('#e8e8e8', nx - 5, ny - 4, 10, 4); pr('#f0c8a0', nx - 8, ny - 4, 3, 3); pr('#111', nx - 8, ny - 5, 3, 1); pr('#c33', nx - 7, ny - 6, 1, 1); if (Math.floor(t * 2) % 2) ptxt('Z', nx + 4, ny - 12, '#aaa'); }
    else guy(nx, ny, { shirt: '#e8e8e8', hair: '#111', glasses: 1, back: k !== 'mon' ? true : false });
    if (k === 'mon' && Math.sin(t * 2) > 0.85) guy(nx - 14, ny, { small: 1, shirt: '#e8a0b0', bow: 1, alpha: 0.5, float: 1 });
    guy(this.P.x, this.P.y, { shirt: '#3a5a8a', hair: '#3a2a1a', moving: this.P.moving, back: this.P.back, carry: this.carry });
    darkness(0.35, [[64, 30, 60], [this.P.x, this.P.y - 6, 40], [20, 90, 30]]);
  },
  hud() {
    const s = Math.max(0, Math.ceil(this.timer));
    header(`NOITE ${this.round + 1}   0:${String(s).padStart(2, '0')}`, this.carry ? 'LEVE AO NICOLAU' : `PEGUE ${(this.item || [])[3] || ''}`, this.late ? '#c33' : '#fff');
  },
  render() { pxRender(this); },
};

/* ==========================================================
   QUADRO 3 — O ÚLTIMO CHURROS (tipo "leve o bolo às crianças")
   ========================================================== */
const SPOTS = [[96, 64], [112, 88], [88, 100], [104, 112]];
const MG_CHURROS = {
  init() {
    this.ph = 'serve'; this.P = { x: 34, y: 84 }; this.carry = false; this.done = 0; this.total = 8; this.cust = []; this.spawnT = 0.5; this.spawned = 0;
    this.walls = [[0, 0, PW, 40], [14, 66, 16, 12]];
    A.drone(0.2, 2); mgPlay(true);
  },
  btn() { if (this.ph === 'serve' && !this.carry && near(this.P, 22, 80, 16)) { this.carry = true; chip(660); chip(880, 0.06); } },
  update(dt) {
    const t = this.t;
    if (this.ph === 'serve') {
      moveP(this.P, dt, this.walls, 46);
      this.spawnT -= dt;
      if (this.spawnT <= 0 && this.spawned < this.total && this.cust.filter(c => !c.out).length < 4) {
        const free = SPOTS.findIndex((s, i) => !this.cust.some(c => !c.out && c.spot === i));
        if (free >= 0) { this.cust.push({ spot: free, x: SPOTS[free][0], y: 132, tx: SPOTS[free][0], ty: SPOTS[free][1], pat: 14, max: 14, sh: ['#2a3a8a', '#8a2a2a', '#2a7a3a', '#7a6a2a', '#5a2a7a'][this.spawned % 5], kid: Math.random() < 0.5 }); this.spawned++; this.spawnT = rnd(1.2, 2.4); }
      }
      for (const c of this.cust) {
        const dx = c.tx - c.x, dy = c.ty - c.y, d = Math.hypot(dx, dy);
        if (d > 0.5) { c.x += dx / d * Math.min(d, 30 * dt); c.y += dy / d * Math.min(d, 30 * dt); c.mv = true; } else c.mv = false;
        if (c.out) continue;
        if (d < 1) c.pat -= dt;
        if (this.carry && near(this.P, c.x, c.y, 10)) { this.carry = false; c.out = 'happy'; c.ty = 140; c.tx = c.x + 10; this.done++; A.pickup(); }
        else if (c.pat <= 0) { c.out = 'sad'; c.ty = 140; this.done++; A.tone(140, 0.3, 0.1, 'square'); }
      }
      this.cust = this.cust.filter(c => c.y < 136);
      mgBtn(!this.carry && near(this.P, 22, 80, 16) ? 'Pegar' : '');
      if (this.done >= this.total && !this.cust.length) { this.ph = 'girl'; mgPlay(false); this.girl(); }
    } else if (this.ph === 'flick') {
      this.glitch = 0.6;
    } else if (this.ph === 'walk') {
      moveP(this.P, dt, this.walls.slice(1), 36);
      if (this.P.y < 46 && Math.abs(this.P.x - 64) < 8) { this.ph = 'enter'; mgPlay(false); this.enter(); }
    } else if (this.ph === 'enter') {
      this.P.y = Math.max(34, this.P.y - dt * 14); this.et = (this.et || 0) + dt;
    }
    if (this.glitch > 0 && this.ph !== 'flick') this.glitch -= dt;
  },
  async girl() {
    this.showGirl = true;
    await sayP([{ who: '', text: 'A fila acaba. Uma menina pequena aparece sozinha na porta do prédio, com um balão amarelo amarrado no pulso.' },
      { who: 'Clara', text: 'Moço... me dá um churros? Eu não tenho dinheiro.' },
      { who: 'Senhor Versátil', text: 'Esse é por conta da casa, princesa. Cadê seu pai?' },
      { who: 'Clara', text: 'Lá dentro. Ele não me deixa ir embora.' }]);
    this.ph = 'flick'; A.static(1.5, 0.3); A.thud();
    await wait(2200);
    this.showGirl = false; this.glitch = 0; this.ph = 'night';
    await sayP([{ who: '', text: 'As luzes do prédio piscam todas de uma vez. A menina some.' }, { who: 'Senhor Versátil', text: 'Princesa? ...Vou achar seu pai.' }]);
    this.ph = 'walk'; mgPlay(true);
  },
  async enter() {
    A.tone(110, 0.6, 0.12, 'square');
    await wait(1600); this.closed = true; A.thud();
    await sayP([{ who: '', text: 'O Senhor Versátil entra no prédio empurrando o carrinho. A porta de vidro fecha atrás dele.' }]);
    this.black = true; await wait(1800); endMG();
  },
  draw() {
    const t = this.t, night = this.ph === 'night' || this.ph === 'walk' || this.ph === 'enter' || this.ph === 'flick';
    // prédio
    pr(night ? '#14161c' : '#3a3f4a', 0, 0, PW, 40);
    for (let r = 0; r < 3; r++) for (let c = 0; c < 9; c++) { const on = this.ph === 'flick' ? Math.random() < 0.5 : !night; pr(on ? '#f4d68a' : '#0c0e14', 6 + c * 13, 4 + r * 10, 7, 6); }
    pr('#0a0c10', 56, 30, 16, 10); if (!this.closed) pr(night ? '#000' : '#4a6a8a', 57, 31, 14, 9); else pr('#3a5a7a', 57, 31, 14, 9);
    ptxt('HEX CODEX', 64, 24, '#c33', 'center');
    // calçada e rua
    for (let y = 40; y < 112; y += 8) for (let x = 0; x < PW; x += 8) pr(((x + y) / 8) % 2 ? '#8a8a88' : '#7e7e7c', x, y, 8, 8);
    pr('#2a2a2e', 0, 114, PW, 14); for (let x = 4; x < PW; x += 16) pr('#c9b45a', x, 120, 8, 1);
    // carrinho
    if (this.ph !== 'enter' || this.et < 0.3) {
      const cx = this.ph === 'walk' || this.ph === 'enter' ? this.P.x - 10 : 14, cy = this.ph === 'walk' || this.ph === 'enter' ? this.P.y - 12 : 66;
      pr('#000', cx, cy + 12, 16, 1); pr('#c0392b', cx, cy, 16, 12); for (let i = 0; i < 4; i++) pr('#f2e6c8', cx + 1 + i * 4, cy + 1, 2, 4); pr('#7a1e1e', cx, cy + 7, 16, 1); pr('#e8c46a', cx + 5, cy + 9, 6, 2);
      pr('#222', cx + 2, cy + 12, 3, 2); pr('#222', cx + 11, cy + 12, 3, 2);
      if (this.ph === 'serve') { pr('#e8c46a', cx + 6, cy - 4 + (Math.sin(t * 6) > 0 ? 0 : 1), 3, 2); }
    }
    // clientes
    for (const c of this.cust) {
      guy(c.x, c.y, { small: c.kid, shirt: c.out === 'sad' ? '#555' : c.sh, hair: '#2a1a10', moving: c.mv, smile: c.out === 'happy', sad: c.out === 'sad', back: !!c.out });
      if (!c.out && Math.hypot(c.tx - c.x, c.ty - c.y) < 1) { const k = c.pat / c.max; pr('#000', c.x - 4, c.y - 17, 9, 3); pr(k > 0.5 ? '#3c3' : k > 0.25 ? '#ec3' : (Math.floor(t * 8) % 2 ? '#e33' : '#700'), c.x - 3, c.y - 16, Math.max(1, Math.round(7 * k)), 1); }
    }
    // menina
    if (this.showGirl && !(this.ph === 'flick' && Math.random() < 0.45)) { guy(64, 48, { small: 1, shirt: '#e8a0b0', hair: '#3a2410', bow: 1 }); pr('#ddd', 67, 36, 1, 8); pcirc('#f0d040', 67, 33, 3); }
    // Senhor Versátil
    if (!(this.ph === 'enter' && this.closed)) guy(this.P.x, this.P.y, { shirt: '#e8e2d4', apron: 1, cap: '#c0392b', hair: '#222', stache: 1, moving: this.P.moving, back: this.P.back, carry: this.carry ? 'churro' : null });
    if (night) darkness(this.ph === 'flick' ? 0.3 : 0.7, [[64, 36, 26], [this.P.x, this.P.y - 6, 26]]);
    if (this.black) pr('#000', 0, 0, PW, 128);
  },
  hud() {
    if (this.black) { header('', ''); ptxt('ELE NUNCA MAIS SAIU.', 64, 70, '#c33', 'center'); return; }
    if (this.ph === 'serve') header('CHURROS DO SENHOR VERSATIL', `ATENDIDOS ${this.done}/${this.total}`, '#f2e6c8');
    else if (this.ph === 'walk') header('ENTRE NO PREDIO', 'ACHE O PAI DELA', '#fff', '#c33');
    else header('', '');
  },
  render() { pxRender(this); },
};

/* ==========================================================
   QUADRO 4 — A TURMA 04 (quem não é da turma?)
   ========================================================== */
const SEATS = (() => { const s = []; for (let r = 0; r < 4; r++) for (let c = 0; c < 6; c++) { if (s.length >= 22) break; s.push([20 + c * 17 + (r % 2 ? 8 : 0), 36 + r * 16]); } return s; })();
const HELENA = 13;
const MG_PHOTO = {
  init() {
    this.round = 0; this.P = { x: 64, y: 112 };
    this.look = SEATS.map((_, i) => ({ sh: ['#5a6a8a', '#8a5a5a', '#5a8a6a', '#8a7a5a', '#6a5a8a', '#4a6a6a'][i % 6], hr: ['#2a1a10', '#111', '#5a3a1a', '#3a2a1a'][i % 4], long: i % 3 === 0 }));
    A.drone(0.4, 2); this.setup(); mgPlay(true);
  },
  setup() {
    const r = this.round; this.timer = r === 2 ? 99 : 22; this.found = []; this.msg = r === 2 ? '' : `FOTO ${r + 1} DE 3`; this.msgT = 2; this.ready = false;
    const pool = SEATS.map((_, i) => i).filter(i => i !== HELENA).sort(() => Math.random() - 0.5);
    const kinds = ['noface', 'back', 'eyes', 'float'];
    this.ecos = r === 0 ? [{ i: pool[0], k: 'noface' }] : r === 1 ? pool.slice(0, 3).map((i, n) => ({ i, k: kinds[n + 1] })) : [];
    this.moveT = 3; this.P.x = 64; this.P.y = 112;
    if (r === 2) { this.off = 0.8; A.static(0.5, 0.2); setTimeout(() => { this.msg = 'EU SOU A 17. ME TIRA DAQUI.'; this.msgT = 99; }, 1500); }
  },
  nearest() { let b = -1, bd = 11; SEATS.forEach(([x, y], i) => { const d = Math.hypot(this.P.x - x, this.P.y - (y + 6)); if (d < bd) { bd = d; b = i; } }); return b; },
  btn() {
    if (this.flashT > 0) return;
    if (this.round === 2) { if (this.nearest() === HELENA) this.shoot(true, true); return; }
    if (this.ready) { if (near(this.P, 64, 120, 12)) this.shoot(true); return; }
    const i = this.nearest(); if (i < 0) return;
    const e = this.ecos.find(e => e.i === i && !this.found.includes(e));
    if (e) { this.found.push(e); A.pickup(); this.poof = [SEATS[i][0], SEATS[i][1], 0.4]; if (this.found.length === this.ecos.length) { this.ready = true; this.msg = 'VOLTE PARA A CAMERA'; this.msgT = 99; } }
    else { A.wrong(); this.timer -= 3; this.msg = 'ESSA PESSOA E DA TURMA'; this.msgT = 1.2; }
  },
  shoot(ok, last) {
    this.flashT = 1; G.flash = 0.8; A.tone(2000, 0.05, 0.2, 'square'); A.burst(0.3, 'highpass', 4000, 0.3); mgPlay(false);
    if (last) { setTimeout(() => this.finish(), 1200); return; }
    setTimeout(() => { if (ok) this.round++; this.setup(); if (!ok) { this.msg = 'A FOTO SAIU BORRADA. DE NOVO.'; this.msgT = 2.2; } mgPlay(true); }, 900);
  },
  async finish() { await sayP([{ who: '', text: 'O flash apaga tudo.' }]); endMG(); },
  update(dt) {
    this.flashT = Math.max(0, (this.flashT || 0) - dt); this.msgT -= dt; if (this.msgT <= 0 && this.round < 2 && !this.ready) this.msg = '';
    if (this.off > 0) this.off -= dt;
    if (this.poof) { this.poof[2] -= dt; if (this.poof[2] <= 0) this.poof = null; }
    if (!G.controls) return;
    moveP(this.P, dt, [[10, 26, 108, 2]], 44);
    if (this.round < 2) { this.timer -= dt; if (this.timer <= 0) { this.shoot(false); return; } }
    if (this.round === 1 && !this.ready) { this.moveT -= dt; if (this.moveT <= 0) { this.moveT = 3; const e = this.ecos.find(e => !this.found.includes(e)); if (e) { const free = SEATS.map((_, i) => i).filter(i => i !== HELENA && !this.ecos.some(x => x.i === i)); e.i = free[(Math.random() * free.length) | 0]; A.static(0.15, 0.1); } } }
    const i = this.nearest();
    mgBtn(this.round === 2 ? (i === HELENA ? 'Tirar foto' : '') : this.ready ? (near(this.P, 64, 120, 12) ? 'Tirar foto' : '') : (i >= 0 ? 'Apontar' : ''));
  },
  draw() {
    const t = this.t, r = this.round;
    pr('#3a2c22', 0, 0, PW, 26); pr('#2a1e16', 0, 24, PW, 2);
    pr('#e8e0c8', 30, 6, 68, 12); ptxt('TURMA 04 - 1998', 64, 9, '#8a1d1d', 'center');
    for (let y = 26; y < 128; y += 6) for (let x = 0; x < PW; x += 12) pr(((x / 12 + y / 6) | 0) % 2 ? '#6a4a30' : '#5e4228', x + ((y / 6) % 2 ? 6 : 0), y, 12, 6);
    // pessoas (de trás pra frente)
    SEATS.forEach(([x, y], i) => {
      if (this.found.some(e => e.i === i) && r < 2) return;
      const e = r < 2 ? this.ecos.find(e => e.i === i && !this.found.includes(e)) : null, L = this.look[i];
      if (r === 2) { if (i === HELENA) guy(x, y + 6, { shirt: '#d8d4c8', hair: '#111', eyes: '#111' }); else guy(x, y + 6, { shirt: '#000', skin: '#000', hair: '#000', pants: '#000', eyes: '#ddd', noArms: 0 }); return; }
      if (!e) { guy(x, y + 6, { shirt: i === HELENA ? '#d8d4c8' : L.sh, hair: i === HELENA ? '#111' : L.hr, long: L.long && i !== HELENA }); return; }
      if (e.k === 'noface') guy(x, y + 6, { shirt: L.sh, hair: L.hr, skin: '#d8c8b8', noface: 1 });
      else if (e.k === 'back') guy(x, y + 6, { shirt: L.sh, hair: L.hr, back: 1 });
      else if (e.k === 'eyes') guy(x, y + 6, { shirt: L.sh, hair: L.hr, eyes: Math.floor(t * 3) % 2 ? '#c00' : '#000' });
      else guy(x, y + 6, { shirt: L.sh, hair: L.hr, float: 1, alpha: 0.55 + 0.3 * Math.sin(t * 9) });
    });
    if (this.poof) { const [x, y, k] = this.poof; for (let i = 0; i < 6; i++) pr('#bbb', x + Math.cos(i) * (1 - k / 0.4) * 9, y + Math.sin(i * 1.7) * (1 - k / 0.4) * 7, 1, 1); }
    // câmera no tripé
    pr('#222', 60, 114, 8, 6); pr('#444', 62, 115, 4, 3); pr('#111', 61, 120, 1, 6); pr('#111', 66, 120, 1, 6); pr('#111', 63, 120, 2, 7); if (Math.floor(t * 2) % 2) pr('#e33', 66, 114);
    guy(this.P.x, this.P.y, { shirt: '#3a3f4a', hair: '#1a1410', moving: this.P.moving, back: this.P.back });
    if (r === 2) darkness(0.9, [[this.P.x, this.P.y - 6, 22], [SEATS[HELENA][0], SEATS[HELENA][1], 14]]);
    if (this.off > 0) pr('#000', 0, 0, PW, 128);
  },
  hud() {
    const r = this.round;
    if (r < 2) header(`REC ${Math.max(0, Math.ceil(this.timer))}S   ACHE ${this.found.length}/${this.ecos.length}`, this.msg || 'QUEM NAO E DA TURMA?', '#fff', this.msg ? '#e8c46a' : '#c33');
    else header('', this.msg, '#fff', '#ffb0b0');
  },
  render() { pxRender(this); },
};
