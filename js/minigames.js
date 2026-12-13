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
    await wait(1200);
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
   QUADRO 2 — O AMIGO (você é o Nathan, 1998)
   ========================================================== */
const MG_FRIEND = {
  init() {
    this.round = 0; this.P = { x: 100, y: 116 };
    this.walls = [[0, 54, 56, 6], [72, 54, 56, 6], [56, 60, 4, 22], [56, 100, 4, 28], [20, 18, 18, 8], [84, 14, 30, 8], [14, 90, 22, 8], [104, 66, 18, 6]];
    A.drone(0.3, 2); this.night();
  },
  async night() {
    const r = this.round; this.carry = ['cafe', 'prato', 'coberta'][r];
    this.nico = [[98, 30, 'desk'], [28, 30, 'chair'], [64, 22, 'mon']][r];
    this.P.x = 100; this.P.y = 116;
    await sayP([{ who: '', text: `1998. Noite ${r + 1}. Você é o Nathan.` }, { who: '', text: `Leve ${['o café', 'o jantar', 'um cobertor'][r]} para o Nicolau.` }]);
    goTo(this, this.nico[0], this.nico[1] + 6, () => this.talk(), 13);
  },
  async talk() {
    const r = this.round; this.carry = null;
    await sayP([
      [{ who: 'Nathan', text: 'Nico, trouxe café. Você tá aqui desde ontem.' }, { who: 'Nicolau', text: 'Valeu. Só mais uma hora. Tô perto, Nathan.' }],
      [{ who: '', text: 'O Nicolau está dormindo na cadeira de teste, com os eletrodos ainda na cabeça.' }, { who: 'Nathan', text: 'Nico... come alguma coisa. Por favor.' }],
      [{ who: 'Nathan', text: 'Nico, faz quatro dias que você não vai pra casa.' }, { who: 'Nicolau', text: 'Ela tá quase aqui, Nathan. Eu ouvi ela rindo hoje.' }, { who: 'Nathan', text: 'Eu também sinto falta dela. Mas isso não é a Clara.' }],
    ][r]);
    this.round++;
    if (this.round < 3) return this.night();
    await sayP([{ who: '', text: 'De volta ao escritório, o Nathan liga um gravador de bolso.' }, { who: 'Nathan', text: '"13 de outubro de 1998. Se ele não parar até sexta, eu desligo a máquina. Mesmo que ele me odeie."' }]);
    endMG();
  },
  update(dt) { walkUpdate(this, dt, 44); },
  draw() {
    const t = this.t;
    pr('#1a1c22', 0, 0, PW, 128);
    for (let y = 0; y < 54; y += 6) for (let x = 0; x < PW; x += 6) pr(((x + y) / 6) % 2 ? '#cfd2cc' : '#c2c6be', x, y, 6, 6);
    for (let y = 60; y < 128; y += 8) for (let x = 0; x < 56; x += 8) pr(((x + y) / 8) % 2 ? '#8a6a4a' : '#7a5a3c', x, y, 8, 8);
    for (let y = 60; y < 128; y += 8) for (let x = 60; x < PW; x += 8) pr(((x + y) / 8) % 2 ? '#2e3440' : '#2a2f3a', x, y, 8, 8);
    this.walls.slice(0, 4).forEach(w => pr('#5a5e66', w[0], w[1], w[2], w[3]));
    ptxt('LAB', 4, 2, '#888'); ptxt('COPA', 4, 62, '#e0c8a0');
    pr('#3a3a3a', 20, 18, 18, 8); pr('#8a1d1d', 22, 20, 14, 1);
    pr('#555', 84, 14, 30, 8); for (let i = 0; i < 3; i++) { pr('#123', 86 + i * 10, 15, 8, 5); if (Math.random() < 0.9) pr('#3a6a9a', 87 + i * 10, 16, 6, 3); }
    pr('#2a2a2a', 48, 2, 32, 8); pr('#1a3a5a', 50, 3, 28, 6);
    pr('#6a4a2a', 14, 90, 22, 8); pr('#ddd', 8, 66, 14, 6); pr('#111', 10, 67, 4, 4); pr('#4a5a6a', 104, 66, 18, 6);
    const [nx, ny, k] = this.nico || [98, 30, 'desk'];
    if (k === 'chair') { pr('#e8e8e8', nx - 5, ny - 4, 10, 4); pr('#f0c8a0', nx - 8, ny - 4, 3, 3); pr('#111', nx - 8, ny - 5, 3, 1); pr('#c33', nx - 7, ny - 6, 1, 1); if (Math.floor(t * 2) % 2) ptxt('Z', nx + 4, ny - 12, '#aaa'); }
    else guy(nx, ny, { shirt: '#e8e8e8', hair: '#111', glasses: 1, back: k !== 'mon' });
    if (k === 'mon' && Math.sin(t * 2) > 0.85) guy(nx - 14, ny, { small: 1, shirt: '#e8a0b0', bow: 1, alpha: 0.5, float: 1 });
    guy(this.P.x, this.P.y, { shirt: '#3a5a8a', hair: '#3a2a1a', moving: this.P.moving, back: this.P.back, carry: this.carry });
    darkness(0.35, [[64, 30, 60], [this.P.x, this.P.y - 6, 40], [20, 90, 30]]);
    if (this.goal) this.goal.ay = (this.nico[2] === 'chair' ? this.nico[1] - 12 : this.nico[1] - 16);
    drawGoal(this);
  },
  hud() { header(`O AMIGO - NOITE ${Math.min(3, this.round + 1)}`, G.controls ? 'LEVE PARA O NICOLAU' : ''); },
  render() { pxRender(this); },
};

/* ==========================================================
   QUADRO 3 — O ÚLTIMO CHURROS
   ========================================================== */
const MG_CHURROS = {
  init() {
    this.ph = 'day'; this.P = { x: 34, y: 86 }; this.walls = [[0, 0, PW, 40], [14, 66, 16, 12]];
    this.cust = [
      { x: 70, y: 70, sh: '#2a7a3a', kid: 1, lines: [{ who: 'Menino', text: 'Um de doce de leite! Brigado, Senhor Versátil!' }] },
      { x: 100, y: 88, sh: '#e8e8e8', lines: [{ who: 'Moça de jaleco', text: 'O de sempre. O pessoal lá dentro não sai nem pra comer.' }, { who: 'Senhor Versátil', text: 'Que lugar é esse, hein? Tô aqui na porta desde 94 e nunca entrei.' }] },
      { x: 80, y: 108, sh: '#3a5a8a', lines: [{ who: 'Nathan', text: 'Me vê dois. Um é pro Nico, ele não come desde ontem.' }, { who: 'Senhor Versátil', text: 'Leva três. O terceiro é por conta da casa.' }] },
    ];
    this.i = 0; A.drone(0.2, 2); this.intro();
  },
  async intro() {
    await sayP([{ who: '', text: '1998. Você é o Senhor Versátil, o vendedor de churros da porta da Hex Codex.' }]);
    this.next();
  },
  next() {
    const c = this.cust[this.i];
    if (!c) return this.girl();
    goTo(this, c.x, c.y + 2, async () => { c.served = 1; A.pickup(); await sayP(c.lines); c.tx = c.x + 10; c.ty = 140; this.i++; this.next(); }, 12);
  },
  async girl() {
    await wait(600); this.showGirl = true; A.tone(880, 0.1, 0.06, 'square');
    await sayP([{ who: '', text: 'Uma menina pequena aparece sozinha na porta do prédio, com um balão amarelo no pulso.' }]);
    goTo(this, 64, 54, async () => {
      await sayP([{ who: 'Clara', text: 'Moço... me dá um churros? Eu não tenho dinheiro.' }, { who: 'Senhor Versátil', text: 'Esse é por conta da casa, princesa. Cadê seu pai?' }, { who: 'Clara', text: 'Lá dentro. Ele não me deixa ir embora.' }]);
      this.ph = 'flick'; A.static(1.5, 0.3); A.thud(); await wait(2000);
      this.showGirl = false; this.ph = 'night';
      await sayP([{ who: '', text: 'As luzes do prédio piscam todas de uma vez. A menina some.' }, { who: 'Senhor Versátil', text: 'Princesa? ...Vou achar seu pai.' }]);
      goTo(this, 64, 44, () => this.enter(), 8);
    }, 12);
  },
  async enter() {
    this.ph = 'enter'; A.tone(110, 0.6, 0.12, 'square'); await wait(1400); this.closed = true; A.thud();
    await sayP([{ who: '', text: 'Ele entra no prédio empurrando o carrinho. A porta de vidro fecha atrás dele.' }]);
    this.black = true; await wait(2000); endMG();
  },
  update(dt) {
    walkUpdate(this, dt, this.ph === 'night' ? 34 : 44);
    this.cust.forEach(c => npcWalk(c, dt, 30));
    if (this.ph === 'enter') this.P.y = Math.max(34, this.P.y - dt * 14);
    this.glitch = this.ph === 'flick' ? 0.6 : 0;
  },
  draw() {
    const night = this.ph !== 'day';
    pr(night ? '#14161c' : '#3a3f4a', 0, 0, PW, 40);
    for (let r = 0; r < 3; r++) for (let c = 0; c < 9; c++) { const on = this.ph === 'flick' ? Math.random() < 0.5 : !night; pr(on ? '#f4d68a' : '#0c0e14', 6 + c * 13, 4 + r * 10, 7, 6); }
    pr('#0a0c10', 56, 30, 16, 10); pr(this.closed ? '#3a5a7a' : night ? '#000' : '#4a6a8a', 57, 31, 14, 9);
    ptxt('HEX CODEX', 64, 24, '#c33', 'center');
    for (let y = 40; y < 112; y += 8) for (let x = 0; x < PW; x += 8) pr(((x + y) / 8) % 2 ? '#8a8a88' : '#7e7e7c', x, y, 8, 8);
    pr('#2a2a2e', 0, 114, PW, 14); for (let x = 4; x < PW; x += 16) pr('#c9b45a', x, 120, 8, 1);
    const withP = this.ph === 'night' || this.ph === 'enter';
    if (!(this.ph === 'enter' && this.closed)) {
      const cx = withP ? this.P.x - 10 : 14, cy = withP ? this.P.y - 12 : 66;
      pr('#000', cx, cy + 12, 16, 1); pr('#c0392b', cx, cy, 16, 12); for (let i = 0; i < 4; i++) pr('#f2e6c8', cx + 1 + i * 4, cy + 1, 2, 4); pr('#7a1e1e', cx, cy + 7, 16, 1); pr('#e8c46a', cx + 5, cy + 9, 6, 2);
      pr('#222', cx + 2, cy + 12, 3, 2); pr('#222', cx + 11, cy + 12, 3, 2);
    }
    for (const c of this.cust) if (c.y < 136) guy(c.x, c.y, { small: c.kid, shirt: c.sh, hair: '#2a1a10', moving: c.mv, smile: c.served, back: c.tx != null, glasses: c.sh === '#3a5a8a' });
    if (this.showGirl && !(this.ph === 'flick' && Math.random() < 0.45)) { guy(64, 48, { small: 1, shirt: '#e8a0b0', hair: '#3a2410', bow: 1 }); pr('#ddd', 67, 36, 1, 8); pcirc('#f0d040', 67, 33, 3); }
    if (!(this.ph === 'enter' && this.closed)) guy(this.P.x, this.P.y, { shirt: '#e8e2d4', apron: 1, cap: '#c0392b', hair: '#222', stache: 1, moving: this.P.moving, back: this.P.back, carry: this.ph === 'day' ? 'churro' : null });
    if (night) darkness(this.ph === 'flick' ? 0.3 : 0.7, [[64, 36, 26], [this.P.x, this.P.y - 6, 26]]);
    drawGoal(this);
    if (this.black) pr('#000', 0, 0, PW, 128);
  },
  hud() {
    if (this.black) { header('', ''); ptxt('ELE NUNCA MAIS SAIU.', 64, 70, '#c33', 'center'); return; }
    header('O ULTIMO CHURROS', G.controls ? (this.ph === 'night' ? 'ENTRE NO PREDIO' : 'SIGA A SETA') : '', '#f2e6c8', this.ph === 'night' ? '#c33' : '#e8c46a');
  },
  render() { pxRender(this); },
};

/* ==========================================================
   QUADRO 4 — A TURMA 04 (você é a Helena, primeiro dia)
   ========================================================== */
const MG_PHOTO = {
  init() {
    this.ph = 'room'; this.P = { x: 64, y: 118 }; this.walls = [[0, 0, PW, 26]];
    const sh = ['#5a6a8a', '#8a5a5a', '#5a8a6a', '#8a7a5a', '#6a5a8a', '#4a6a6a', '#7a4a6a', '#4a5a3a'];
    // figurantes
    this.crowd = [[16, 44], [40, 40], [92, 38], [112, 46], [20, 92], [108, 70], [46, 104], [86, 86]].map(([x, y], i) => ({ x, y, sh: sh[i], hr: ['#2a1a10', '#111', '#5a3a1a', '#3a2a1a'][i % 4], long: i % 3 === 0 }));
    // quem fala
    this.talkers = [
      { x: 30, y: 66, sh: '#8a6a3a', hr: '#111', lines: [{ who: 'Voluntário', text: 'Disseram que é só um estudo de memória. Duas semanas e a gente volta pra casa com dinheiro no bolso.' }, { who: 'Helena', text: 'Duas semanas. Minha mãe nem acreditou quando eu contei.' }] },
      { x: 98, y: 60, sh: '#7a3a5a', hr: '#5a3a1a', long: 1, lines: [{ who: 'Voluntária', text: 'Você viu o carrinho de churros lá fora? O moço me deu um de graça.' }, { who: 'Voluntária', text: 'Disse que todo mundo que entra aqui merece um doce antes.' }, { who: 'Helena', text: 'Antes do quê?' }] },
      { x: 64, y: 46, sh: '#e8e8e8', hr: '#111', glasses: 1, lines: [{ who: 'Nicolau', text: 'Bem-vinda, Helena. Número 17, né?' }, { who: 'Nicolau', text: 'Aqui ninguém esquece de ninguém. Eu prometo.' }, { who: 'Helena', text: 'Isso é uma coisa boa?' }, { who: 'Nicolau', text: '...É o que eu mais quero no mundo.' }] },
      { x: 110, y: 100, sh: '#4a6a4a', hr: '#2a1a10', lines: [{ who: 'Voluntário', text: 'Aquela porta ali tem um 13 pintado.' }, { who: 'Voluntário', text: 'Perguntei o que tinha lá dentro e o moço de jaleco mudou de assunto.' }] },
    ];
    this.i = 0; A.drone(0.3, 2); this.intro();
  },
  async intro() {
    await sayP([{ who: '', text: '22 de agosto de 1998. Primeiro dia da Turma 04.' }, { who: '', text: 'Você é a Helena, voluntária número 17.' }]);
    this.next();
  },
  next() {
    const n = this.talkers[this.i];
    if (!n) return this.photo();
    goTo(this, n.x, n.y + 8, async () => { n.done = 1; await sayP(n.lines); this.i++; this.next(); }, 12);
  },
  async photo() {
    this.nathan = { x: 64, y: 140, tx: 64, ty: 116 }; await wait(1200);
    await sayP([{ who: 'Nathan', text: 'Turma 04! Todo mundo junto pra foto do primeiro dia!' }]);
    // todos vão para as fileiras
    const all = this.crowd.concat(this.talkers.filter(t => t.glasses == null));
    all.forEach((p, k) => { p.tx = 22 + (k % 6) * 17 + (Math.floor(k / 6) % 2 ? 8 : 0); p.ty = 50 + Math.floor(k / 6) * 12; });
    const nic = this.talkers[2]; nic.tx = 112; nic.ty = 112;
    this.spot = 1; goTo(this, 64, 84, async () => { this.P.back = false; this.spot = 0; this.ph = 'pose'; await sayP([{ who: 'Nathan', text: 'Todo mundo sorrindo! Três... dois... um...' }]); this.flash(); }, 7);
  },
  async flash() {
    G.flash = 1; A.tone(2000, 0.05, 0.2, 'square'); A.burst(0.3, 'highpass', 4000, 0.3);
    await wait(900); this.ph = 'after'; this.fadeK = 0; A.static(0.8, 0.2);
    await wait(2600);
    await sayP([{ who: 'Helena', text: '...Pessoal?' }, { who: '', text: 'Um por um, os rostos da foto vão sumindo. Só o dela continua lá.' }]);
    this.ph = 'end'; await wait(600);
    await sayP([{ who: '', text: 'Ninguém da Turma 04 voltou pra casa em duas semanas.' }]);
    endMG();
  },
  update(dt) {
    walkUpdate(this, dt, 40);
    this.crowd.concat(this.talkers).forEach(n => npcWalk(n, dt, 28)); if (this.nathan) npcWalk(this.nathan, dt, 28);
    if (this.ph === 'after') { this.fadeK = Math.min(1, this.fadeK + dt * 0.45); this.glitch = 0.15; }
  },
  draw() {
    const t = this.t;
    pr('#3a2c22', 0, 0, PW, 26); pr('#2a1e16', 0, 24, PW, 2);
    pr('#e8e0c8', 30, 6, 68, 12); ptxt('TURMA 04 - 1998', 64, 9, '#8a1d1d', 'center');
    pr('#1a1410', 118, 4, 8, 20); ptxt('13', 122, 8, '#c33', 'center');
    for (let y = 26; y < 128; y += 6) for (let x = 0; x < PW; x += 12) pr(((x / 12 + y / 6) | 0) % 2 ? '#6a4a30' : '#5e4228', x + ((y / 6) % 2 ? 6 : 0), y, 12, 6);
    if (this.spot) { pr('#e8c46a', 61, 84, 7, 1); pr('#e8c46a', 64, 81, 1, 7); }
    const ppl = this.crowd.concat(this.talkers).slice().sort((a, b) => a.y - b.y);
    for (const n of ppl) {
      const ghost = this.ph === 'after' || this.ph === 'end';
      if (ghost && n.glasses) continue;
      const o = { shirt: n.sh, hair: n.hr, long: n.long, glasses: n.glasses, moving: n.mv };
      if (ghost) { o.noface = 1; o.alpha = 1 - this.fadeK * 0.85; o.skin = '#cfc2b4'; }
      guy(n.x, n.y, o);
      if (!ghost && this.goal && this.talkers[this.i] === n) { this.goal.ax = n.x; this.goal.ay = n.y - 15; }
    }
    if (this.nathan && this.ph !== 'after' && this.ph !== 'end') { const nt = this.nathan; guy(nt.x, nt.y, { shirt: '#3a5a8a', hair: '#3a2a1a', moving: nt.mv, back: true }); pr('#222', nt.x - 3, nt.y - 14, 7, 4); if (Math.floor(t * 2) % 2) pr('#e33', nt.x + 2, nt.y - 14); }
    guy(this.P.x, this.P.y, { shirt: '#d8d4c8', hair: '#111', moving: this.P.moving, back: this.P.back });
    if (this.ph === 'after' || this.ph === 'end') darkness(0.3 + this.fadeK * 0.4, [[this.P.x, this.P.y - 6, 40]]);
    if (this.goal && this.ph === 'room') drawGoal(this); else if (this.spot && G.controls) parrow(64, 74);
  },
  hud() {
    if (this.ph === 'after' || this.ph === 'end') header('', 'EU SOU A 17.', '#fff', '#ffb0b0');
    else header('A TURMA 04', G.controls ? (this.spot ? 'VA PARA A FOTO' : `CONVERSE COM A TURMA ${this.i}/4`) : '');
  },
  render() { pxRender(this); },
};
