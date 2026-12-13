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
   Base simples: andar até a seta amarela -> diálogo começa sozinho
   ========================================================== */
function parrow(x, y) { const b = Math.floor(G.t * 4) % 2; x = Math.round(x); y = Math.round(y) - b; pr('#000', x - 3, y - 5, 7, 4); pr('#e8c46a', x - 2, y - 5, 5, 1); pr('#e8c46a', x - 1, y - 4, 3, 1); pr('#e8c46a', x, y - 3, 1, 1); }
function goTo(m, x, y, fn, r = 11) { m.goal = { x, y, fn, r }; mgPlay(true); }
function walkUpdate(m, dt, sp = 40) {
  moveP(m.P, dt, m.walls || [], sp);
  if (m.goal && near(m.P, m.goal.x, m.goal.y, m.goal.r)) { const f = m.goal.fn; m.goal = null; mgPlay(false); m.P.moving = false; f(); }
}
function drawGoal(m) { if (m.goal && G.controls) parrow(m.goal.ax ?? m.goal.x, m.goal.ay ?? (m.goal.y - 16)); }
function npcWalk(n, dt, sp = 26) { if (n.tx == null) return; const dx = n.tx - n.x, dy = n.ty - n.y, d = Math.hypot(dx, dy); if (d > 0.5) { n.x += dx / d * Math.min(d, sp * dt); n.y += dy / d * Math.min(d, sp * dt); n.mv = true; } else n.mv = false; }

/* ==========================================================
   QUADRO 1 — A FILHA
   ========================================================== */
const MG_DRIVE = {
  init() { this.ph = 'drive'; this.scroll = 0; this.trees = Array.from({ length: 10 }, (_, i) => ({ y: i * 14, s: Math.random() < 0.5 ? -1 : 1, o: rnd(0, 8) })); A.drone(0.3, 2); this.story(); },
  async story() {
    await wait(6200); // o carro anda uns segundos antes da conversa
    await sayP([
      { who: 'Clara', text: 'Pai, foi a melhor festa do mundo!' },
      { who: 'Nicolau', text: 'Foi sim, filha. Segura o balão, hein.' },
      { who: 'Clara', text: 'Pai... quando eu crescer, eu vou lembrar dessa festa?' },
      { who: 'Nicolau', text: 'Vai sim. A gente vai lembrar de tudo.' },
      { who: 'Clara', text: 'E se eu esquecer?' },
      { who: 'Nicolau', text: 'Aí eu lembro por você.' },
    ]);
    this.truckT = 0; A.tone(220, 1.6, 0.15, 'sawtooth'); A.tone(277, 1.6, 0.12, 'sawtooth');
    await wait(2600);
    this.ph = 'crash'; A.thud(); A.burst(1.2, 'lowpass', 900, 0.7); vibrate([400, 100, 300]); G.flash = 1; this.glitch = 1;
    await wait(2600);
    await sayP([{ who: '', text: 'Hospital Municipal. 23h40.' }]);
    this.ph = 'hosp'; this.P = { x: 64, y: 118 }; this.walls = [[0, 0, 44, 128], [84, 0, 44, 128]];
    goTo(this, 64, 40, () => this.ghost(), 14);
  },
  async ghost() {
    await sayP([{ who: 'Clara', text: 'Pai? Você prometeu que ia lembrar por mim.' }]);
    this.gone = 0.8; A.static(0.6, 0.25); this.glitch = 0.6; await wait(900);
    await sayP([{ who: 'Nicolau', text: 'Eu vou, filha. Nem que eu tenha que te trazer de volta.' }, { who: '', text: 'O corredor está vazio. Só sobrou um balão amarelo, murcho, no chão.' }, { who: '', text: 'Ele sobreviveu. A Clara, não.' }]);
    await showDoc('Caderno do Nicolau', 'Se eu conseguir lembrar dela inteira, ela volta.\n\nO cabelo preso com o laço amarelo. O jeito que ela ria com a boca fechada. A pergunta no carro.\n\nEu prometi que lembraria por ela.', { cls: 'paper' });
    endMG();
  },
  update(dt) {
    if (this.ph === 'drive') this.scroll += dt * 60;
    if (this.truckT != null && this.ph === 'drive') this.truckT += dt;
    if (this.ph === 'crash') this.glitch = Math.max(0, this.glitch - dt);
    if (this.ph === 'hosp') { walkUpdate(this, dt, 34); this.glitch = Math.max(0, (this.glitch || 0) - dt); if (this.gone > 0) this.gone -= dt; }
  },
  draw() {
    if (this.ph === 'drive' || this.ph === 'crash') {
      if (this.ph === 'crash') { pr('#000', 0, 0, PW, 128); ptxt('23:40', 64, 54, '#c33', 'center', 2); return; }
      pr('#0c1a10', 0, 0, PW, 128);
      for (const tr of this.trees) { const y = ((tr.y + this.scroll) % 140) - 10; const x = tr.s < 0 ? 10 + tr.o : 110 - tr.o; pcirc('#123a1c', x, y, 5); pr('#0a2412', x - 1, y + 4, 2, 3); }
      pr('#1c1c20', 34, 0, 60, 128); pr('#cfcfcf', 34, 0, 1, 128); pr('#cfcfcf', 93, 0, 1, 128);
      for (let y = -16 + (this.scroll % 16); y < 128; y += 16) pr('#c9b45a', 63, y, 2, 8);
      const cx = 72, cy = 96;
      for (let i = 0; i < 6; i++) pr(`rgba(255,240,170,${0.13 - i * 0.018})`, cx - 3 - i, cy - 14 - i * 5, 6 + i * 2, 5);
      pr('#000', cx - 5, cy - 7, 11, 17); pr('#9a2a2a', cx - 5, cy - 8, 10, 16); pr('#7fa6c4', cx - 4, cy - 6, 8, 3); pr('#5a1a1a', cx - 4, cy - 2, 8, 6); pr('#7fa6c4', cx - 4, cy + 5, 8, 2);
      pr('#f0d040', cx + 1, cy - 1, 2, 2); pr('#3a2410', cx - 3, cy - 1, 2, 2); pr('#fff8c0', cx - 4, cy - 9, 2, 1); pr('#fff8c0', cx + 2, cy - 9, 2, 1);
      pcirc('#f0d040', cx + 6, cy - 12, 2); pr('#ddd', cx + 5, cy - 10, 1, 4);
      if (this.truckT != null) { const k = clamp(this.truckT / 2.6, 0, 1), ty = -20 + k * 96; pr('#ddd', 58, ty - 16, 28, 16); pr('#fff', 60, ty, 6, 3); pr('#fff', 78, ty, 6, 3); for (let i = 0; i < 4; i++) pr(`rgba(255,255,220,${0.3 * k})`, 54 - i * 4, ty + 3 + i * 6, 36 + i * 8, 6); }
      for (let i = 0; i < 30; i++) pr('rgba(170,190,220,.5)', (Math.random() * PW) | 0, (Math.random() * 128) | 0, 1, 3);
    } else {
      pr('#0e1214', 0, 0, PW, 128);
      for (let y = 0; y < 128; y += 8) for (let x = 44; x < 84; x += 8) pr(((x + y) / 8) % 2 ? '#c8ccc4' : '#b4b8b0', x, y, 8, 8);
      pr('#7a8a84', 43, 0, 1, 128); pr('#7a8a84', 84, 0, 1, 128);
      for (let y = 20; y < 120; y += 24) { pr('#3a4a5a', 44, y, 4, 10); pr('#3a4a5a', 80, y + 10, 4, 10); }
      pr('#2a2e34', 58, 0, 12, 10); ptxt('UTI', 64, 2, '#c33', 'center');
      if (this.gone == null || (this.gone > 0 && Math.random() < 0.5)) guy(64, 30, { small: 1, shirt: '#e8a0b0', hair: '#3a2410', bow: 1, alpha: 0.85 });
      if (this.gone != null) { pcirc('#a09030', 66, 26, 2); pr('#888', 66, 28, 1, 3); }
      guy(this.P.x, this.P.y, { shirt: '#e8e8e8', hair: '#111', glasses: 1, moving: this.P.moving, back: this.P.back });
      darkness(0.55, [[64, 24, 34], [this.P.x, this.P.y - 6, 30]]);
      drawGoal(this);
    }
  },
  hud() { if (this.ph === 'drive') header('A FILHA', 'NOITE DE CHUVA, 1997'); else if (this.ph === 'hosp') header('HOSPITAL MUNICIPAL', G.controls ? 'SIGA A SETA' : ''); else header('', ''); },
  render() { pxRender(this); },
};

/* ==========================================================
   Cenas com várias etapas: [x, y, alvoSeta?, async fn]
   ========================================================== */
async function steps(m, list) { for (const [x, y, fn, r] of list) { await new Promise(ok => goTo(m, x, y, async () => { await fn(); ok(); }, r || 11)); } }
function room(x, y, w, h, a, b, sz = 8) { for (let j = y; j < y + h; j += sz) for (let i = x; i < x + w; i += sz) pr(((i - x) / sz + (j - y) / sz) % 2 ? a : b, i, j, Math.min(sz, x + w - i), Math.min(sz, y + h - j)); }

/* ==========================================================
   QUADRO 2 — OS DIAS SEGUINTES (o luto do Nicolau)
   ========================================================== */
const MG_LUTO = {
  init() {
    this.day = 1; this.P = { x: 34, y: 118 };
    this.walls = [[0, 0, PW, 8], [70, 8, 4, 40], [70, 64, 4, 64], [10, 30, 24, 10], [88, 14, 26, 12], [8, 92, 10, 8]];
    A.drone(0.25, 2); this.run();
  },
  async run() {
    this.label = 'DIA 1 - DEPOIS DO ENTERRO'; this.mess = 0; this.dark = 0.25;
    await sayP([{ who: '', text: 'Três dias depois do acidente. Você é o Nicolau.' }, { who: '', text: 'A casa está em silêncio. Ninguém tirou os enfeites da festa.' }]);
    await steps(this, [
      [96, 34, () => sayP([{ who: '', text: 'O quarto da Clara. A cama está desfeita do jeito que ela deixou.' }, { who: 'Nicolau', text: 'Eu não consigo arrumar.' }, { who: 'Nicolau', text: 'Se eu arrumar... é porque ela não volta.' }])],
      [114, 50, () => sayP([{ who: '', text: 'O balão amarelo da festa, murcho, amarrado no pé da cama.' }, { who: 'Nicolau', text: 'Ainda tá com o nó que ela deu. Ela não deixava ninguém ajudar.' }])],
    ]);
    G.fade = 1; this.day = 9; this.label = 'DIA 9'; this.mess = 1; this.dark = 0.45; this.P.x = 40; this.P.y = 70; await wait(500);
    await sayP([{ who: '', text: 'Nove dias depois. As cortinas não abrem mais.' }]);
    this.ring = 1; A.ring && A.ring();
    await steps(this, [
      [14, 88, async () => { this.ring = 0; await sayP([{ who: '', text: 'A secretária eletrônica. Uma mensagem antiga.' }, { who: 'Clara (gravação)', text: 'Oi! Aqui é a Clara! Meu pai não pode atender, deixa recado depois do piiii!' }]); chip(1200, 0.3, 0.06); await sayP([{ who: 'Nicolau', text: '...De novo.' }, { who: '', text: 'Ele aperta o botão de novo. E de novo.' }]); }],
    ]);
    this.nathan = { x: 36, y: 140, tx: 36, ty: 120 }; chip(200, 0.08); chip(200, 0.08);
    await sayP([{ who: '', text: 'Batidas na porta.' }]);
    await steps(this, [[36, 112, () => sayP([{ who: 'Nathan', text: 'Nico, você não aparece no laboratório faz uma semana. Eu trouxe comida.' }, { who: 'Nicolau', text: 'Eu tô esquecendo a voz dela, Nathan.' }, { who: 'Nicolau', text: 'Só sobrou essa gravação. E ela tá gastando.' }, { who: 'Nathan', text: '...Eu deixo aqui na porta, tá? Come alguma coisa.' }]), 14]]);
    this.nathan.ty = 150;
    G.fade = 1; this.day = 23; this.label = 'DIA 23'; this.mess = 2; this.dark = 0.65; this.P.x = 40; this.P.y = 90; await wait(500);
    await sayP([{ who: '', text: 'Vinte e três dias depois. Três da manhã.' }]);
    await steps(this, [[22, 44, () => sayP([{ who: '', text: 'A mesa está coberta de fotos da Clara. Ele espalhou todas no chão também.' }, { who: 'Nicolau', text: 'Hoje eu não lembrei a cor do laço. Tive que olhar a foto.' }, { who: 'Nicolau', text: 'Eu tô perdendo ela de novo. Um pedaço por dia.' }, { who: 'Nicolau', text: 'Eu prometi que ia lembrar por ela.' }])]]);
    await sayP([{ who: '', text: 'Naquela noite, ele voltou pro laboratório. E não saiu mais.' }]);
    endMG();
  },
  update(dt) { walkUpdate(this, dt, 38); if (this.nathan) npcWalk(this.nathan, dt, 26); },
  draw() {
    const t = this.t;
    room(0, 8, 70, 120, '#4a3a2c', '#42332a'); room(74, 8, 54, 120, '#c89aa8', '#bf8f9e');
    pr('#2a2420', 0, 0, PW, 8); pr('#2a2420', 70, 8, 4, 40); pr('#2a2420', 70, 64, 4, 64);
    // sala: mesa, sofá, telefone, porta
    pr('#5a3a22', 10, 30, 24, 10); pr('#3a4a6a', 40, 92, 22, 10); pr('#2a3a5a', 40, 90, 22, 3);
    pr('#6a5a4a', 8, 92, 10, 8); pr('#222', 10, 88, 6, 4); if (this.ring && Math.floor(t * 8) % 2) pr('#e33', 14, 86, 2, 1);
    pr('#1a1410', 28, 126, 16, 2);
    for (let i = 0; i < 6; i++) pr(['#e8c46a', '#e8a0b0', '#7fd0ff'][i % 3], 6 + i * 10, 2 + (i % 2), 6, 2); // bandeirinhas da festa
    // quarto da Clara
    pr('#f2e6f0', 88, 14, 26, 12); pr('#e8a0b0', 88, 20, 26, 6); pr('#fff', 90, 15, 6, 4);
    pcirc('#a09030', 116, 40, 3); pr('#888', 116, 43, 1, 6);
    pr('#7a5a3a', 80, 100, 14, 8); pr('#f0d040', 84, 102, 4, 2); // caixa de brinquedos
    pr('#f2e6c8', 104, 96, 10, 8); pr('#e33', 106, 98, 2, 2); pr('#3a6ad0', 109, 100, 3, 2); // desenho
    // bagunça com o passar dos dias
    if (this.mess >= 1) { pr('#c8a060', 50, 60, 8, 8); pr('#a07a40', 52, 62, 4, 4); pr('#ddd', 20, 70, 5, 2); pr('#ddd', 60, 110, 5, 2); }
    if (this.mess >= 2) for (let i = 0; i < 10; i++) pr('#e8e0d0', 8 + (i * 37) % 56, 34 + (i * 23) % 70, 4, 3);
    if (this.nathan) guy(this.nathan.x, this.nathan.y, { shirt: '#3a5a8a', hair: '#3a2a1a', moving: this.nathan.mv, back: true });
    guy(this.P.x, this.P.y, { shirt: this.day === 1 ? '#1a1a1a' : '#d8d8d0', hair: '#111', glasses: 1, moving: this.P.moving, back: this.P.back, sad: 1 });
    darkness(this.dark, [[this.P.x, this.P.y - 6, 34], [96, 30, 22], [14, 86, this.ring ? 16 : 0]]);
    drawGoal(this);
  },
  hud() { header('OS DIAS SEGUINTES', this.label || ''); },
  render() { pxRender(this); },
};

/* ==========================================================
   QUADRO 3 — A IDEIA (o laboratório, semanas depois)
   ========================================================== */
const MG_IDEIA = {
  init() {
    this.P = { x: 64, y: 116 };
    this.walls = [[0, 0, PW, 14], [12, 40, 18, 8], [96, 30, 22, 14], [40, 70, 48, 8]];
    A.drone(0.3, 2); this.run();
  },
  async run() {
    await sayP([{ who: '', text: 'Hex Codex, 1998. Dois meses depois.' }, { who: '', text: 'O Nicolau dorme no laboratório. As fitas com o nome da Clara se acumulam na mesa.' }]);
    await steps(this, [
      [64, 22, () => sayP([{ who: '', text: 'O quadro branco está cheio de setas e datas.' }, { who: 'Nicolau', text: 'A memória de uma pessoa só apaga. Eu sei disso melhor que ninguém.' }, { who: 'Nicolau', text: 'Mas e se não fosse só a minha?' }])],
      [106, 50, () => sayP([{ who: '', text: 'Relatório do Experimento 02.' }, { who: '', text: '"12 voluntários ouviram a descrição de uma pessoa que não existe. 9 sonharam com ela. 3 disseram que a viram no corredor."' }, { who: 'Nicolau', text: 'Eles viram. Uma lembrança dividida por muita gente... ganha forma.' }])],
    ]);
    this.nathan = { x: 64, y: 140, tx: 64, ty: 104 };
    await wait(1200);
    await steps(this, [[64, 96, () => sayP([{ who: 'Nathan', text: 'Nico, você leu o fim do relatório? Dois voluntários do 02 não querem mais voltar pra casa.' }, { who: 'Nicolau', text: 'Nathan, imagina trinta pessoas lembrando da Clara ao mesmo tempo. Com detalhe. Todo dia.' }, { who: 'Nathan', text: 'Eu imagino. E se der certo? É isso que me dá medo.' }]), 14]]);
    this.nathan.ty = 150;
    await steps(this, [[21, 56, () => sayP([{ who: '', text: 'A cadeira de teste. Os eletrodos ainda estão mornos.' }, { who: 'Nicolau', text: 'Eu gravo tudo que eu lembro dela. Eles assistem. A máquina junta tudo.' }, { who: 'Nicolau', text: 'Quando todo mundo lembrar dela igual... ela não vai depender só de mim.' }])]]);
    await sayP([{ who: '', text: 'Ele escreveu o nome do projeto no topo do quadro: LEMBRA.' }]);
    endMG();
  },
  update(dt) { walkUpdate(this, dt, 40); if (this.nathan) npcWalk(this.nathan, dt, 28); },
  draw() {
    room(0, 14, PW, 114, '#cfd2cc', '#c2c6be', 6);
    pr('#5a5e66', 0, 0, PW, 14); pr('#f2f2ee', 34, 2, 60, 10);
    for (let i = 0; i < 9; i++) pr(['#c33', '#36c', '#222'][i % 3], 38 + i * 6, 4 + (i % 3) * 2, 4, 1);
    ptxt('?', 88, 5, '#c33');
    pr('#3a3a3a', 12, 40, 18, 8); pr('#8a1d1d', 14, 42, 14, 1); for (let i = 0; i < 3; i++) pr('#888', 14 + i * 5, 37, 1, 3); // cadeira
    pr('#4a4f58', 96, 30, 22, 14); pr('#3a3f46', 98, 32, 8, 3); pr('#3a3f46', 98, 37, 8, 3); pr('#f2f2ee', 108, 33, 6, 4); // arquivo
    pr('#555', 40, 70, 48, 8); for (let i = 0; i < 8; i++) pr(i % 2 ? '#222' : '#333', 42 + i * 5, 71, 4, 3); ptxt('CLARA', 64, 74, '#e8c46a', 'center'); // mesa com fitas
    if (this.nathan) guy(this.nathan.x, this.nathan.y, { shirt: '#3a5a8a', hair: '#3a2a1a', moving: this.nathan.mv, back: true });
    guy(this.P.x, this.P.y, { shirt: '#e8e8e8', hair: '#111', glasses: 1, moving: this.P.moving, back: this.P.back });
    darkness(0.4, [[64, 30, 50], [this.P.x, this.P.y - 6, 40], [21, 44, 20]]);
    drawGoal(this);
  },
  hud() { header('A IDEIA', 'HEX CODEX - 1998'); },
  render() { pxRender(this); },
};

/* ==========================================================
   QUADRO 4 — O PLANO (Turma 04 e a Sala 13)
   ========================================================== */
const MG_PLANO = {
  init() {
    this.sc = 'rec'; this.P = { x: 64, y: 116 }; this.walls = [[0, 0, PW, 26]];
    const sh = ['#5a6a8a', '#8a5a5a', '#5a8a6a', '#8a7a5a', '#6a5a8a', '#4a6a6a', '#7a4a6a', '#4a5a3a', '#8a6a3a', '#3a5a6a'];
    this.crowd = sh.map((c, i) => ({ x: 22 + (i % 5) * 21, y: 50 + Math.floor(i / 5) * 18, sh: c, hr: ['#2a1a10', '#111', '#5a3a1a', '#3a2a1a'][i % 4], long: i % 3 === 0 }));
    this.helena = { x: 64, y: 86 };
    A.drone(0.3, 2); this.run();
  },
  async run() {
    await sayP([{ who: '', text: '22 de agosto de 1998. A Turma 04 chega para o primeiro dia.' }, { who: '', text: 'Trinta voluntários. Nenhum deles sabe quem é a Clara.' }]);
    await steps(this, [[64, 100, () => sayP([{ who: 'Nicolau', text: 'Bem-vindos à Turma 04. É um estudo sobre memória. Duas semanas, e vocês voltam pra casa.' }, { who: 'Helena', text: 'O que a gente vai ter que lembrar?' }, { who: 'Nicolau', text: '...Uma menina. Vocês vão conhecer ela pelas fitas.' }]), 14]]);
    G.fade = 1; this.sc = 's13'; this.P.x = 64; this.P.y = 118; this.walls = [[0, 0, PW, 10], [56, 52, 16, 14]]; await wait(600);
    await sayP([{ who: '', text: 'Sala 13. Semanas depois.' }, { who: '', text: 'Os voluntários repetem a mesma palavra há horas: "lembra".' }]);
    await steps(this, [
      [100, 104, () => sayP([{ who: '', text: 'O console da máquina. Uma fita sem etiqueta: FITA 00.' }, { who: 'Nicolau', text: 'Mais forte. Lembrem dela mais forte.' }, { who: '', text: 'Nas televisões, o rosto da Clara aparece por meio segundo. Depois, estática.' }])],
      [64, 72, async () => { this.sit = 1; await sayP([{ who: 'Nicolau', text: 'Eles não conseguem sozinhos. Eu lembro dela melhor que todo mundo.' }, { who: 'Nicolau', text: 'Fita 00. Sessão final. Se eu lembrar com força suficiente... ela vai ter que voltar.' }]); }],
    ]);
    this.glitch = 2; A.static(2, 0.35); A.thud(); G.flash = 1; this.faces = 1; await wait(2200);
    this.black = 1; await wait(800);
    await sayP([{ who: '', text: '13 de outubro de 1998.' }, { who: '', text: 'Na sala ao lado, o Nathan liga um gravador de bolso.' }, { who: 'Nathan', text: '"Ele sentou na cadeira de novo. Ninguém mais sabe se ele tá dormindo ou lembrando."' }, { who: 'Nathan', text: '"Se ele não parar até sexta, eu desligo a máquina. Mesmo que ele me odeie."' }]);
    endMG();
  },
  update(dt) { walkUpdate(this, dt, 40); if (this.glitch > 0) this.glitch -= dt; },
  draw() {
    const t = this.t;
    if (this.sc === 'rec') {
      pr('#3a2c22', 0, 0, PW, 26); pr('#e8e0c8', 30, 6, 68, 12); ptxt('TURMA 04 - 1998', 64, 9, '#8a1d1d', 'center');
      room(0, 26, PW, 102, '#6a4a30', '#5e4228', 6);
      for (const n of this.crowd) guy(n.x, n.y, { shirt: n.sh, hair: n.hr, long: n.long });
      guy(this.helena.x, this.helena.y, { shirt: '#d8d4c8', hair: '#111' });
      guy(this.P.x, this.P.y, { shirt: '#e8e8e8', hair: '#111', glasses: 1, moving: this.P.moving, back: this.P.back });
      if (this.goal) { this.goal.ax = 64; this.goal.ay = 70; }
      drawGoal(this);
      return;
    }
    if (this.black) { pr('#000', 0, 0, PW, 128); return; }
    room(0, 10, PW, 118, '#1a1818', '#1e1b1b');
    pr('#2a2626', 0, 0, PW, 10);
    // televisões em volta da cadeira
    const tvs = [[30, 30], [52, 22], [76, 22], [98, 30], [26, 56], [102, 56]];
    for (const [x, y] of tvs) { pr('#0d0d0d', x - 6, y - 5, 12, 10); if (this.faces && Math.random() < 0.8) { pr('#c8b8a8', x - 4, y - 3, 8, 6); pr('#111', x - 2, y - 1); pr('#111', x + 1, y - 1); pr('#111', x - 1, y + 1, 3, 1); } else if (Math.random() < 0.06) { pr('#f0c8a0', x - 3, y - 3, 6, 6); pr('#f0d040', x + 1, y - 4, 2, 2); } else { for (let k = 0; k < 6; k++) pr(Math.random() < 0.5 ? '#555' : '#222', x - 4 + (Math.random() * 8 | 0), y - 3 + (Math.random() * 6 | 0), 2, 1); } }
    pr('#3a3a3a', 56, 52, 16, 14); pr('#8a1d1d', 58, 54, 12, 1); // cadeira
    for (let i = 0; i < 8; i++) { const x = 14 + i * 14, y = 100 + (i % 2) * 8; if (x > 86 && y > 96) continue; guy(x, y, { shirt: '#3a3a3a', hair: '#222', back: 1, alpha: 0.85 }); }
    pr('#4a4f58', 94, 100, 14, 8); pr('#2be070', 96, 102, 2, 1); pr('#c33', 100, 102, 2, 1); // console
    if (this.sit) guy(64, 64, { shirt: '#e8e8e8', hair: '#111', glasses: 1 }); else guy(this.P.x, this.P.y, { shirt: '#e8e8e8', hair: '#111', glasses: 1, moving: this.P.moving, back: this.P.back });
    if (Math.floor(t * 1.5) % 2 && !this.faces) ptxt('LEMBRA', 64, 118, 'rgba(200,60,60,.7)', 'center');
    darkness(0.6, [[64, 40, 46], [this.P.x, this.P.y - 6, 26], [100, 100, 16]]);
    drawGoal(this);
  },
  hud() { header('O PLANO', this.sc === 'rec' ? 'TURMA 04 - 22/08/1998' : 'SALA 13'); },
  render() { pxRender(this); },
};
