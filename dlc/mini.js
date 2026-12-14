'use strict';
/* =====================================================================
   REQUIEM FOR CHURROS — minijogos dos quadros (8-bit, história da família)
   Usa o mesmo motor pixel do Hex Codex.
   ===================================================================== */
const PW = 128, PH = 140, AY = 12;
const pxc = document.createElement('canvas'); pxc.width = PW; pxc.height = PH; const px = pxc.getContext('2d');
const dkc = document.createElement('canvas'); dkc.width = PW; dkc.height = PH; const dk = dkc.getContext('2d');
const mcv = document.getElementById('mgc'), mctx = mcv.getContext('2d');
const A = { tone: (f, d, v, t) => AU.tone(f, d, v, t), static: (d, v) => AU.static(d, v), thud: () => AU.thud(), pickup: () => AU.pickup() };
let MG = null, mgDone = null;
function mgPlay(on) { G.controls = on; if (!on) resetStick(); }
function endMini() { const f = mgDone; mgDone = null; MG = null; G.controls = false; f && f(); }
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
  '&': '.#.#.#.#.#.#.##',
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
function pr(c, x, y, w = 1, h = 1) { px.fillStyle = c; px.fillRect(Math.round(x), Math.round(y), w, h); }
function pcirc(c, x, y, r) { for (let j = -r; j <= r; j++) { const w = Math.round(Math.sqrt(r * r - j * j)); pr(c, x - w, y + j, w * 2 + 1, 1); } }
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
function darkness(a, lights) {
  dk.globalCompositeOperation = 'source-over'; dk.clearRect(0, 0, PW, PH);
  dk.fillStyle = `rgba(0,0,0,${a})`; dk.fillRect(0, 0, PW, PH);
  dk.globalCompositeOperation = 'destination-out';
  for (const [x, y, r] of lights) { const g = dk.createRadialGradient(x, y + AY, 0, x, y + AY, r); g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(0.6, 'rgba(0,0,0,.7)'); g.addColorStop(1, 'rgba(0,0,0,0)'); dk.fillStyle = g; dk.fillRect(x - r, y + AY - r, r * 2, r * 2); }
  px.save(); px.setTransform(1, 0, 0, 1, 0, 0); px.drawImage(dkc, 0, 0); px.restore();
}
function parrow(x, y) { const b = Math.floor(G.t * 4) % 2; x = Math.round(x); y = Math.round(y) - b; pr('#000', x - 3, y - 5, 7, 4); pr('#e8c46a', x - 2, y - 5, 5, 1); pr('#e8c46a', x - 1, y - 4, 3, 1); pr('#e8c46a', x, y - 3, 1, 1); }
function goTo(m, x, y, fn, r = 11) { m.goal = { x, y, fn, r }; mgPlay(true); }
function walkUpdate(m, dt, sp = 40) {
  moveP(m.P, dt, m.walls || [], sp);
  if (m.goal && near(m.P, m.goal.x, m.goal.y, m.goal.r)) { const f = m.goal.fn; m.goal = null; mgPlay(false); m.P.moving = false; f(); }
}
function drawGoal(m) { if (m.goal && G.controls) parrow(m.goal.ax ?? m.goal.x, m.goal.ay ?? (m.goal.y - 16)); }
function npcWalk(n, dt, sp = 26) { if (n.tx == null) return; const dx = n.tx - n.x, dy = n.ty - n.y, d = Math.hypot(dx, dy); if (d > 0.5) { n.x += dx / d * Math.min(d, sp * dt); n.y += dy / d * Math.min(d, sp * dt); n.mv = true; } else n.mv = false; }
async function steps(m, list) { for (const [x, y, fn, r] of list) { await new Promise(ok => goTo(m, x, y, async () => { await fn(); ok(); }, r || 11)); } }
function room(x, y, w, h, a, b, sz = 8) { for (let j = y; j < y + h; j += sz) for (let i = x; i < x + w; i += sz) pr(((i - x) / sz + (j - y) / sz) % 2 ? a : b, i, j, Math.min(sz, x + w - i), Math.min(sz, y + h - j)); }
/* ---------- desenho ---------- */
let scanPat = null;
function pxRender(m) {
  px.setTransform(1, 0, 0, 1, 0, 0); px.globalAlpha = 1; px.globalCompositeOperation = 'source-over';
  px.fillStyle = '#000'; px.fillRect(0, 0, PW, PH);
  px.save(); px.translate(0, AY); px.beginPath(); px.rect(0, 0, PW, 128); px.clip(); m.draw(); px.restore();
  m.hud && m.hud();
  const port = mcv.height > mcv.width;
  let s, ox, oy;
  if (port) { s = mcv.width / PW; ox = 0; oy = Math.max(10 * DPR, Math.min((mcv.height - PH * s) * 0.22, 90 * DPR)); }
  else { s = (mcv.height - 8 * DPR) / PH; ox = (mcv.width - PW * s) / 2; oy = 4 * DPR; }
  mctx.setTransform(1, 0, 0, 1, 0, 0); mctx.fillStyle = '#000'; mctx.fillRect(0, 0, mcv.width, mcv.height);
  mctx.imageSmoothingEnabled = false; mctx.drawImage(pxc, ox, oy, PW * s, PH * s);
  if (Math.random() < 0.035 || (m.glitch || 0) > 0) { for (let i = 0; i < 2; i++) { const y = (Math.random() * PH) | 0, h = 1 + (Math.random() * 4 | 0), dx = (Math.random() - 0.5) * 10 * s; mctx.drawImage(pxc, 0, y, PW, h, ox + dx, oy + y * s, PW * s, h * s); } }
  const g = mctx.createRadialGradient(ox + PW * s / 2, oy + PH * s / 2, PW * s * 0.35, ox + PW * s / 2, oy + PH * s / 2, PW * s * 0.8);
  g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,.45)'); mctx.fillStyle = g; mctx.fillRect(ox, oy, PW * s, PH * s);
}

/* ---------- a casa da família (pixel) ---------- */
const HW = [[60, 0, 4, 44], [60, 64, 4, 64], [0, 62, 40, 4], [2, 2, 34, 10], [14, 26, 22, 10], [6, 100, 16, 24], [70, 88, 30, 10], [100, 4, 24, 10]];
function drawHouse(o = {}) {
  const t = G.t;
  room(0, 0, 60, 62, '#9a9a8a', '#8a8a7c', 8); room(0, 66, 60, 62, '#4a5a6a', '#44525f', 8); room(64, 0, 64, 128, '#6a4a30', '#5e4228', 8);
  pr('#3a3430', 60, 0, 4, 44); pr('#3a3430', 60, 64, 4, 64); pr('#3a3430', 0, 62, 40, 4);
  // cozinha
  pr('#7a6a5a', 2, 2, 34, 10); pr('#ccc', 6, 4, 10, 6); pr('#e8d8a8', 8, 5, 6, 3); pr('#333', 24, 3, 10, 7); pr('#c33', 26, 5, 2, 2); pr('#c33', 30, 5, 2, 2);
  pr('#6a4a2a', 14, 26, 22, 10); pr('#4a3a2a', 10, 28, 3, 6); pr('#4a3a2a', 37, 28, 3, 6);
  if (o.plates) for (let i = 0; i < 3; i++) { pr('#eee', 16 + i * 7, 28, 4, 3); if (i === 2 && o.plates === 2) pr('#6a3a1a', 17 + i * 7, 29, 2, 1); }
  if (o.letter) pr('#f2ead8', 22, 29, 6, 4);
  // quarto do Júnior
  pr('#3a2412', 6, 100, 16, 24); pr('#c8c8d0', 8, 102, 12, 5); pr(o.bedEmpty ? '#5a6a8a' : '#3a4a7a', 7, 108, 14, 15);
  pr('#e8c46a', 40, 110, 4, 4); pr('#c0392b', 46, 114, 5, 3);
  // sala
  pr('#3a4a6a', 70, 88, 30, 10); pr('#2a3a5a', 70, 86, 30, 3);
  pr('#120c08', 100, 4, 24, 10); pr('#ddd', 102, 10, 20, 2);
  pr('#111', 110, 56, 14, 9); pr(o.tv ? (Math.random() < 0.5 ? '#7a8a9a' : '#5a6a7a') : '#1a2230', 111, 57, 12, 7);
  pr(o.night ? '#0a1020' : '#8ab0d0', 74, 0, 22, 3); if (o.rain && o.night) for (let i = 0; i < 4; i++) pr('#5a7a9a', 74 + (Math.random() * 22 | 0), 0, 1, 3);
  pr('#5a5a5a', 66, 8, 6, 4); pr('#222', 67, 6, 4, 2);
  pr(o.doorOpen ? '#000' : '#5a3a22', 96, 124, 16, 4);
  if (o.posters) for (let i = 0; i < o.posters; i++) { pr('#d6ccb2', 66 + i * 7, 16 + (i % 2) * 3, 5, 7); pr('#8a1d1d', 66 + i * 7, 16 + (i % 2) * 3, 5, 1); pr('#555', 67 + i * 7, 18 + (i % 2) * 3, 3, 3); }
  if (o.fatherPosters) for (let i = 0; i < 3; i++) { pr('#e8e0c8', 92 + i * 8, 70 + (i % 2) * 2, 6, 8); pr('#8a1d1d', 92 + i * 8, 70 + (i % 2) * 2, 6, 1); pr('#c0392b', 94 + i * 8, 73 + (i % 2) * 2, 2, 2); }
}
const PAI = { shirt: '#e8e2d4', apron: 1, cap: '#111', hair: '#222', stache: 1 };
const JR = { small: 1, shirt: '#3a6ad0', hair: '#2a1a10' };
const ROSA = { shirt: '#7a3a5a', hair: '#2a1a10', long: 1 };
const ECO = { shirt: '#e8e2d4', apron: 1, cap: '#111', hair: '#222', skin: '#d8c8b8', eyes: '#000', smile: 1 };
function person(n) { if (!n || n.gone) return; const o = Object.assign({}, n.look, { moving: n.mv, back: n.back }); if (n.flick && Math.random() < 0.25) return; guy(n.x, n.y, o); }
function dk2(m, a) { darkness(a, [[m.P.x, m.P.y - 6, 34]].concat(m.lights || [])); }

// indicador amarelo de onde ir: círculo pulsando no chão + seta grande em cima
function drawGoalBig(m) {
  if (!m.goal || !G.controls) return;
  const g = m.goal, t = G.t, r = 5 + Math.round((Math.sin(t * 6) + 1) * 1.5), cx = Math.round(g.x), cy = Math.round(g.y - 2);
  for (let a = 0; a < 24; a++) { const an = a / 24 * Math.PI * 2; pr(a % 2 ? '#e8c46a' : '#fff2b0', cx + Math.round(Math.cos(an) * r), cy + Math.round(Math.sin(an) * r * 0.6), 1, 1); }
  pr('rgba(232,196,106,.25)', cx - 3, cy - 1, 7, 3);
  const ax = Math.round(g.ax ?? g.x), ay = Math.round((g.ay ?? (g.y - 16)) - (Math.floor(t * 4) % 2));
  pr('#000', ax - 5, ay - 8, 11, 7);
  pr('#e8c46a', ax - 4, ay - 8, 9, 1); pr('#e8c46a', ax - 3, ay - 7, 7, 1); pr('#e8c46a', ax - 2, ay - 6, 5, 1); pr('#e8c46a', ax - 1, ay - 5, 3, 1); pr('#e8c46a', ax, ay - 4, 1, 1);
  pr('#e8c46a', ax - 1, ay - 12, 3, 4);
}
/* ---------- capítulos ---------- */
const CH = {};
CH.A = { // A família (1997) — você é o Senhor Versátil
  init() {
    this.P = { x: 30, y: 48 }; this.walls = HW; this.jr = { x: 32, y: 96, look: JR }; this.rosa = { x: 88, y: 110, look: ROSA }; this.pcap = '#111';
    this.run();
  },
  async run() {
    await sayP([{ who: '', text: '1997. A casa da família Versátil.' }, { who: '', text: 'Você é o Senhor Versátil. São quase dez da noite.' }]);
    await steps(this, [
      [18, 18, () => sayP([{ who: '', text: 'A massa de churros descansa na bacia. O cheiro de canela toma a casa inteira.' }, { who: 'Senhor Versátil', text: 'Hoje vai vender bem. Tem gente nova naquele prédio da esquina.' }])],
      [32, 104, async () => { await sayP([{ who: 'Júnior', text: 'Pai, me leva hoje?' }, { who: 'Senhor Versátil', text: 'Amanhã, filhão. Hoje eu volto tarde.' }, { who: 'Júnior', text: 'Você sempre fala amanhã.' }]); this.pcap = null; this.jr.look = Object.assign({}, JR, { cap: '#111' }); A.pickup(); await sayP([{ who: 'Senhor Versátil', text: 'Então toma. Segura meu boné até eu voltar.' }, { who: 'Senhor Versátil', text: 'Aí eu sou obrigado a voltar, né?' }]); }, 14],
      [88, 100, () => sayP([{ who: 'Rosa', text: 'Leva o casaco. E não dá churros de graça pra todo mundo, hein.' }, { who: 'Senhor Versátil', text: 'Só pra quem precisa, Rosa. Por conta da casa.' }]), 14],
      [104, 118, async () => { this.out = 1; A.thud(); await sayP([{ who: '', text: 'Toda noite ele saía às dez com o carrinho.' }, { who: '', text: 'E voltava antes do Júnior acordar.' }]); }],
    ]);
    endMini();
  },
  update(dt) { walkUpdate(this, dt, 40); },
  draw() { drawHouse({ night: 1, doorOpen: this.out }); person(this.jr); person(this.rosa); if (!this.out) guy(this.P.x, this.P.y, Object.assign({}, PAI, { cap: this.pcap, moving: this.P.moving, back: this.P.back })); dk2(this, 0.4); drawGoalBig(this); },
  hud() { header('A FAMILIA', '1997'); },
};
CH.B = { // A noite em que ele não voltou (13/10/1998) — você é o Júnior
  init() { this.P = { x: 30, y: 100 }; this.walls = HW; this.rosa = { x: 72, y: 24, look: ROSA }; this.run(); },
  async run() {
    await sayP([{ who: '', text: '13 de outubro de 1998. Seis da manhã.' }, { who: '', text: 'Você é o Júnior. Você dormiu de boné.' }]);
    await steps(this, [
      [25, 46, () => sayP([{ who: '', text: 'O lugar dele na mesa está arrumado. O café esfriou na xícara.' }])],
      [86, 14, () => sayP([{ who: '', text: 'Pela janela: a calçada vazia. O carrinho não está lá.' }, { who: 'Júnior', text: 'Ó PAI!' }, { who: '', text: 'Ninguém responde.' }]), 12],
      [74, 34, async () => { await sayP([{ who: 'Rosa', text: '...Ninguém viu ele sair do prédio? Como assim ninguém viu?' }, { who: 'Rosa', text: 'Ele entrou atrás de uma menina... Que menina? A gente não conhece menina nenhuma!' }]); this.rosa.tx = 96; this.rosa.ty = 84; this.fp = 1; }, 12],
      [98, 92, () => sayP([{ who: 'Rosa', text: 'Júnior, me ajuda a colar esses cartazes. Alguém vai ter visto ele.' }, { who: 'Júnior', text: 'Ele disse que ia voltar. Eu tô com o boné dele.' }, { who: 'Rosa', text: '...Então guarda bem esse boné.' }]), 14],
    ]);
    await sayP([{ who: '', text: 'Os cartazes ficaram na rua até desbotar.' }]);
    endMini();
  },
  update(dt) { walkUpdate(this, dt, 40); npcWalk(this.rosa, dt, 26); },
  draw() { drawHouse({ plates: 2, fatherPosters: this.fp }); person(this.rosa); guy(this.P.x, this.P.y, Object.assign({}, JR, { cap: '#111', moving: this.P.moving, back: this.P.back })); dk2(this, 0.15); drawGoalBig(this); },
  hud() { header('A NOITE EM QUE ELE NAO VOLTOU', '13/10/1998'); },
};
CH.C = { // A volta (1999) — você é o Júnior
  init() { this.P = { x: 30, y: 100 }; this.walls = HW; this.rosa = { x: 26, y: 50, look: ROSA }; this.run(); },
  async run() {
    await sayP([{ who: '', text: 'Uma noite de chuva. Um ano depois.' }]);
    await wait(500); AU.tone(880, 1.4, 0.12); AU.tone(1320, 1.6, 0.05);
    await sayP([{ who: '', text: 'Lá fora, um sino. O sino do carrinho.' }]);
    await steps(this, [[104, 116, async () => {
      this.open = 1; A.thud(); this.eco = { x: 104, y: 126, tx: 104, ty: 104, look: ECO };
      await wait(1400); this.glitch = 0.5; A.static(0.4, 0.2);
      await sayP([{ who: 'Senhor Versátil', text: 'Cheguei, filhão.' }, { who: 'Júnior', text: 'PAI!' }, { who: 'Senhor Versátil', text: 'Olha o churros... quentinho...' }, { who: 'Júnior', text: 'Pai, sou eu. O Júnior. Eu guardei seu boné.' }, { who: 'Senhor Versátil', text: 'Júnior...? Eu conheço esse nome?' }]);
      this.eco.tx = 100; this.eco.ty = 60; this.open = 0;
    }, 12]]);
    await steps(this, [[30, 58, () => sayP([{ who: 'Rosa', text: 'Júnior... ele não pisca.' }, { who: 'Rosa', text: 'Não come. Não dorme. Fica parado no corredor a noite inteira, sorrindo.' }, { who: 'Rosa', text: 'E chama nomes. Nomes de gente que a gente não conhece.' }]), 13]]);
    await steps(this, [[100, 70, async () => {
      this.glitch = 0.8; A.static(0.8, 0.3);
      await sayP([{ who: 'Senhor Versátil', text: 'Ó RECHEEE!' }, { who: 'Júnior', text: 'Quem é Reche, pai?' }, { who: 'Senhor Versátil', text: 'Lá no prédio, todo mundo chamava alguém.' }, { who: 'Senhor Versátil', text: 'Eu guardei as vozes. Pra ninguém ficar sozinho.' }]);
    }, 13]]);
    await sayP([{ who: '', text: 'Ele voltou. Mas voltou feito da lembrança dos outros.' }]);
    endMini();
  },
  update(dt) { walkUpdate(this, dt, 38); if (this.eco) npcWalk(this.eco, dt, 18); if (this.glitch > 0) this.glitch -= dt; },
  draw() { drawHouse({ night: 1, rain: 1, doorOpen: this.open }); person(this.rosa); if (this.eco) person(Object.assign({}, this.eco, { flick: 1 })); guy(this.P.x, this.P.y, Object.assign({}, JR, { small: 0, cap: '#111', moving: this.P.moving, back: this.P.back })); this.lights = this.eco ? [[this.eco.x, this.eco.y - 6, 16]] : []; dk2(this, 0.55); drawGoalBig(this); },
  hud() { header('O CHURREIRO', '1999'); },
};
CH.D = { // O réquiem (2000) — você é a Rosa
  init() { this.P = { x: 88, y: 108 }; this.walls = HW; this.run(); },
  async run() {
    await sayP([{ who: '', text: '2000. O Júnior sumiu numa terça-feira.' }, { who: '', text: 'Você é a Rosa.' }]);
    await steps(this, [
      [14, 92, () => sayP([{ who: '', text: 'A cama do Júnior está arrumada. Ninguém dormiu nela.' }, { who: 'Rosa', text: 'O boné sumiu também.' }]), 12],
      [82, 30, () => sayP([{ who: 'Rosa', text: 'Primeiro o vizinho. Depois a moça do 12. Depois o cachorro da rua.' }, { who: 'Rosa', text: 'Todo mundo que ouviu ele chamar... e respondeu.' }]), 13],
      [112, 22, async () => {
        this.eco = { x: 62, y: 54, look: ECO };
        await sayP([{ who: '', text: 'Você toca a música que ele cantava pro Júnior dormir.' }, { who: '', text: 'No corredor, ele para. E escuta.' }, { who: 'Rosa', text: 'Descansa. Por favor. Descansa.' }]);
        await wait(1200); this.glitch = 0.6; A.static(0.5, 0.25);
        await sayP([{ who: 'Senhor Versátil', text: '...Olha o churros.' }, { who: '', text: 'Ele não descansa.' }]);
        this.eco.gone = true;
      }, 13],
      [25, 46, async () => {
        this.letter = 1;
        await showDoc('Carta da Rosa', 'Se você entrou nesta casa:\n\nEle vai te chamar com a voz de alguém que você ama. Não responda.\n\nOs cartazes na parede são de quem respondeu. Leva eles com você. Alguém precisa lembrar deles.\n\nDepois sai pela porta da frente e não olha pra trás.\n\nEle era um homem bom. Dava churros de graça pra quem precisava. Não lembra disso. Mas eu lembro.\n\n— Rosa Versátil');
      }],
      [104, 118, async () => { this.out = 1; A.thud(); await sayP([{ who: '', text: 'Ela trancou a casa por fora e pregou tábuas na porta.' }, { who: '', text: 'Ele ainda está lá dentro.' }]); }],
    ]);
    endMini();
  },
  update(dt) { walkUpdate(this, dt, 38); if (this.glitch > 0) this.glitch -= dt; },
  draw() { drawHouse({ night: 1, posters: 5, bedEmpty: 1, letter: this.letter, doorOpen: this.out }); if (this.eco) person(Object.assign({}, this.eco, { flick: 1 })); if (!this.out) guy(this.P.x, this.P.y, Object.assign({}, ROSA, { moving: this.P.moving, back: this.P.back })); dk2(this, 0.5); drawGoalBig(this); },
  hud() { header('O REQUIEM', '2000'); },
};

/* ---------- cenários novos ---------- */
const SCHOOL_W = [[20, 0, 88, 12], [50, 24, 28, 8], [14, 54, 16, 8], [44, 54, 16, 8], [74, 54, 16, 8], [104, 54, 16, 8], [14, 80, 16, 8], [44, 80, 16, 8], [74, 80, 16, 8], [104, 80, 16, 8]];
function drawSchool(o = {}) {
  room(0, 0, 128, 128, o.lab ? '#9aa0a8' : '#a8a090', o.lab ? '#8c929a' : '#9a9282', 8);
  pr('#2a2a2a', 0, 0, 128, 3); pr('#1e4a34', 20, 2, 88, 10); if (o.board) ptxt(o.board, 64, 4, '#dde', 'center');
  pr('#6a4a2a', 50, 24, 28, 8);
  if (o.lab) { pr('#222', 52, 20, 9, 6); pr(Math.random() < 0.93 ? '#3a7ad0' : '#fff', 53, 21, 7, 4); pr('#222', 66, 20, 9, 6); pr(Math.random() < 0.93 ? '#3ac07a' : '#fff', 67, 21, 7, 4); }
  for (const [x, y] of [[14, 54], [44, 54], [74, 54], [104, 54], [14, 80], [44, 80], [74, 80], [104, 80]]) { pr('#7a5a3a', x, y, 16, 8); if (o.pcs) { pr('#222', x + 4, y - 5, 8, 6); pr(o.dark ? '#123' : '#2a5a8a', x + 5, y - 4, 6, 4); } }
  pr('#5a5a5a', 108, 18, 14, 8); pr('#ddd', 110, 16, 10, 3); // impressora
  pr('#4a3a2a', 122, 100, 6, 20); pr('#7aa0c0', 0, 30, 2, 30);
  if (o.bench) { pr('#6a4a2a', 26, 112, 30, 5); pr('#4a3a2a', 28, 117, 3, 5); pr('#4a3a2a', 51, 117, 3, 5); }
}
function drawStreet(o = {}) {
  pr('#0a0c14', 0, 0, 128, 128);
  pr('#2a2420', 8, 4, 112, 44); pr('#1a1410', 8, 4, 112, 4);
  pr(o.lit ? '#f4d68a' : '#14161c', 20, 16, 14, 10); pr('#14161c', 94, 16, 14, 10); pr(o.lit ? '#f4d68a' : '#14161c', 60, 14, 8, 8);
  pr('#3a2412', 56, 30, 16, 18); pr(o.open ? '#000' : '#5a3a22', 58, 32, 12, 16);
  room(0, 48, 128, 52, '#5a5a58', '#525250', 8); pr('#1c1c20', 0, 100, 128, 28); for (let x = 4; x < 128; x += 16) pr('#c9b45a', x, 113, 8, 1);
  pr('#333', 104, 56, 2, 30); pr('#f4d68a', 101, 54, 8, 3);
  pr('#7a1a14', 20, 70, 16, 10); pr('#e8dcc0', 22, 72, 12, 3); pr('#111', 22, 80, 3, 2); pr('#111', 31, 80, 3, 2);
}
const STREET_W = [[8, 4, 112, 44]];
const PROF = { shirt: '#7a2a3a', hair: '#222', stache: 1 };
const ALUNO = { shirt: '#2a2a2a', hair: '#3a2410' };

CH.F = { // O menino triste
  init() { this.P = { x: 100, y: 110 }; this.walls = SCHOOL_W; this.boy = { x: 40, y: 114, look: { small: 1, shirt: '#3a5aa0', hair: '#2a1a10', sad: 1 } }; this.run(); },
  async run() {
    await sayP([{ who: '', text: 'Intervalo. A sala está quase vazia.' }, { who: '', text: 'Um aluno está sentado sozinho no banco, de cabeça baixa.' }]);
    await steps(this, [[52, 112, async () => {
      await sayP([{ who: 'Professor', text: 'Por que você tá triste?' }, { who: 'Menino', text: 'Só estou cansado, professor.' }, { who: 'Professor', text: 'Não fica triste. Você terminou seu namoro? Não se preocupa.' }, { who: 'Professor', text: 'Eu já fiquei com homem, mulher, japonês trans.' }]);
      this.shock = 1; A.thud();
      await sayP([{ who: 'Menino', text: 'Que porra é essa?' }]);
    }, 12]]);
    endMini();
  },
  update(dt) { walkUpdate(this, dt, 40); },
  draw() { drawSchool({ bench: 1, board: 'PROVA SEXTA' }); person(this.boy); if (this.shock) ptxt('!', 40, 92, '#e33', 'center', 2); guy(this.P.x, this.P.y, Object.assign({}, PROF, { moving: this.P.moving, back: this.P.back })); dk2(this, 0.1); drawGoalBig(this); },
  hud() { header('O MENINO TRISTE', 'INTERVALO'); },
};
CH.H = { // Kowalski
  init() { this.P = { x: 20, y: 110 }; this.walls = SCHOOL_W; this.kow = { x: 96, y: 112, look: { shirt: '#2a4a6a', hair: '#111' } }; this.run(); },
  async run() {
    await sayP([{ who: '', text: 'Corredor da escola. O professor chama um cara no canto.' }, { who: '', text: 'Ele tem algo muito sério pra dizer.' }]);
    await steps(this, [[84, 112, async () => {
      await sayP([{ who: 'Professor', text: 'Se for o Churreiro... desses churros você não prova mais.' }, { who: 'Professor', text: 'Se for o Mandrake... eu te amava, mas você me largou por causa das suas migs.' }]);
      this.end = 1; A.static(0.4, 0.2); await wait(1800);
    }, 12]]);
    endMini();
  },
  update(dt) { walkUpdate(this, dt, 40); },
  draw() { drawSchool({ board: 'MIGS?' }); person(this.kow); guy(this.P.x, this.P.y, Object.assign({}, PROF, { moving: this.P.moving, back: this.P.back })); dk2(this, 0.15); drawGoalBig(this); if (this.end) { pr('#000', 0, 0, 128, 128); ptxt('KOWALSKI', 64, 56, '#e8c46a', 'center', 2); } },
  hud() { header('KOWALSKI', ''); },
};
CH.G = { // Miss Word
  init() { this.P = { x: 64, y: 118 }; this.walls = SCHOOL_W; this.miss = { x: 64, y: 22, look: { shirt: '#9a3a7a', hair: '#5a3a1a', long: 1, glasses: 1 } }; this.run(); },
  async run() {
    await sayP([{ who: '', text: 'Laboratório de informática. Aula da Miss Word.' }, { who: '', text: 'Você é um aluno. A atividade de hoje, como sempre, está no Word.' }]);
    await steps(this, [
      [64, 40, () => sayP([{ who: 'Miss Word', text: 'Bom dia, turma. A atividade tá no Word. Prazo: hoje.' }, { who: 'Aluno', text: 'Professora, quem fez essa atividade?' }, { who: 'Miss Word', text: 'Eu fiz. Com o chat. Eu só mandei ele fazer o arquivo.' }]), 12],
      [52, 70, async () => { this.open = 1; await sayP([{ who: '', text: 'Você abre o arquivo: atividade_FINAL_v3_agora_vai.docx' }, { who: '', text: 'A primeira linha: "Claro! Aqui está uma atividade sobre o tema solicitado:"' }, { who: 'Aluno', text: 'Professora... tá escrito "Claro! Aqui está" no começo.' }]); }, 12],
      [64, 40, () => sayP([{ who: 'Miss Word', text: 'Isso faz parte da atividade.' }, { who: 'Aluno', text: 'E esse "Se quiser, posso fazer outra versão!" no final?' }, { who: 'Miss Word', text: 'Também faz parte.' }]), 12],
    ]);
    this.print = 1; A.tone(300, 0.6, 0.06, 'square'); await sayP([{ who: '', text: 'A impressora liga sozinha.' }]);
    await steps(this, [[112, 34, async () => {
      this.dark = 1; this.glitch = 0.6; A.static(0.6, 0.25);
      await sayP([{ who: '', text: 'Na folha impressa: "Claro! Aqui está o Churreiro solicitado."' }, { who: 'Miss Word', text: '...Eu não pedi isso pro chat.' }, { who: '', text: 'Lá fora, um sino.' }]);
      await sayP([{ who: '', text: 'Desde esse dia, todo arquivo que ela manda termina do mesmo jeito: "Ó RECHEEE".' }]);
    }, 12]]);
    endMini();
  },
  update(dt) { walkUpdate(this, dt, 40); if (this.glitch > 0) this.glitch -= dt; },
  draw() { drawSchool({ lab: 1, pcs: 1, dark: this.dark, board: 'WORD' }); person(this.miss); if (this.print) pr('#fff', 110, 12, 10, 5); if (this.open) { pr('#fff', 49, 44, 8, 6); pr('#36c', 49, 44, 8, 1); } guy(this.P.x, this.P.y, Object.assign({}, ALUNO, { moving: this.P.moving, back: this.P.back })); dk2(this, this.dark ? 0.6 : 0.1); drawGoalBig(this); },
  hud() { header('MISS WORD', 'LABORATORIO'); },
};
CH.E = { // O professor dos agentes
  init() { this.P = { x: 20, y: 110 }; this.walls = SCHOOL_W; this.prof = { x: 64, y: 22, look: { shirt: '#4a5a7a', hair: '#888', glasses: 1 } }; this.run(); },
  async run() {
    await sayP([{ who: '', text: 'Laboratório. Aula do professor dos agentes.' }, { who: '', text: 'Você terminou o trabalho. Agora vem a parte difícil: a correção.' }]);
    await steps(this, [
      [22, 70, () => sayP([{ who: '', text: 'Seu código compila. Na primeira tentativa. Isso nunca acontece.' }]), 12],
      [64, 40, async () => {
        await sayP([{ who: 'Professor', text: 'Me entrega. Vou jogar no Agente 1.' }, { who: 'Agente 1', text: 'Nota 8,5. Código limpo e bem comentado.' }, { who: 'Professor', text: 'Agora no Agente 2.' }, { who: 'Agente 2', text: 'Nota 3. O Agente 1 está sendo bonzinho.' }, { who: 'Professor', text: 'Média: 5,75. Estou com dor nas costas.' }]);
        await sayP([{ who: 'Aluno', text: 'Professor, e se o senhor mesmo olhasse o código?' }, { who: 'Professor', text: 'Vou jogar sua pergunta no Agente 1.' }]);
      }, 12],
    ]);
    this.eco = { x: 122, y: 112, tx: 104, ty: 112, look: ECO }; A.tone(880, 1.2, 0.08);
    await wait(900);
    await sayP([{ who: 'Agente 1', text: 'Detectei uma pessoa no laboratório que não está na chamada.' }, { who: 'Agente 2', text: 'Ela está com um carrinho de churros. Discordo do Agente 1: ela está na chamada. Desde 1998.' }]);
    await steps(this, [[64, 40, async () => {
      this.glitch = 0.8; A.static(0.8, 0.25);
      await sayP([{ who: 'Professor', text: 'Joga ele no Agente 1 pra ver a nota dele.' }, { who: 'Agente 1 e Agente 2', text: 'Nota final: Ó RECHEEE.' }, { who: 'Professor', text: '...Estou com dor nas costas.' }]);
    }, 12]]);
    await sayP([{ who: '', text: 'No dia seguinte, todos os trabalhos da turma tinham a mesma nota.' }]);
    endMini();
  },
  update(dt) { walkUpdate(this, dt, 40); if (this.eco) npcWalk(this.eco, dt, 14); if (this.glitch > 0) this.glitch -= dt; },
  draw() { drawSchool({ lab: 1, pcs: 1, board: 'IA' }); person(this.prof); if (this.eco) person(Object.assign({}, this.eco, { flick: 1 })); guy(this.P.x, this.P.y, Object.assign({}, ALUNO, { moving: this.P.moving, back: this.P.back })); this.lights = this.eco ? [[this.eco.x, this.eco.y - 6, 14]] : []; dk2(this, this.eco ? 0.45 : 0.1); drawGoalBig(this); },
  hud() { header('O PROFESSOR DOS AGENTES', 'LABORATORIO'); },
};
/* ---------- quarto do professor (quadro gigante) ---------- */
const QUARTO_W = [[0, 0, 128, 15], [96, 15, 28, 11], [6, 90, 26, 34], [112, 58, 14, 26]];
function drawQuarto(o = {}) {
  const t = G.t;
  room(0, 15, 128, 113, '#4a3a2c', '#453628', 8);
  pr('#7a2a3a', 44, 56, 40, 26); pr('#8a3a4a', 46, 58, 36, 22); // tapete
  pr('#2e2840', 0, 0, 128, 15); for (let x = 2; x < 128; x += 8) pr('#3a3450', x, 0, 2, 15); pr('#1a1622', 0, 13, 128, 2);
  // janela: a casa dos Versátil do outro lado da rua
  pr('#14101a', 42, 1, 44, 12); pr('#0a0c18', 44, 2, 40, 10);
  pr('#2a2420', 54, 5, 20, 7); pr('#1a1410', 52, 4, 24, 2); pr(o.lit ? '#f4d68a' : '#14161c', 57, 7, 4, 3); pr('#3a2412', 66, 7, 4, 5);
  pr('#333', 80, 4, 1, 8); pr('#f4d68a', 79, 3, 3, 1); pr('#7a1a14', 45, 9, 5, 3);
  if (o.lit) { pr('#e8e2d4', 48, 7, 2, 4); pr('#111', 48, 6, 2, 1); if (Math.random() < 0.1) pr('#fff', 48, 7, 1, 1); }
  pr('#5a4a3a', 42, 6, 44, 1); pr('#5a4a3a', 63, 1, 1, 12);
  // escrivaninha com o celular
  pr('#5a3a22', 96, 15, 28, 11); pr('#3a2412', 96, 24, 28, 2); pr('#2a2a2a', 100, 17, 8, 6); pr('#3a6a9a', 101, 18, 6, 4);
  const buzz = o.buzz && Math.floor(t * 10) % 2;
  pr('#111', 112 + (buzz ? 1 : 0), 17, 5, 8); pr(o.phoneOn ? (o.red ? '#c0392b' : '#e86a8a') : '#1a2a3a', 113 + (buzz ? 1 : 0), 18, 3, 5);
  // cama
  pr('#3a2412', 6, 90, 26, 34); pr('#d8d0c0', 9, 92, 20, 7); pr('#3a5a8a', 8, 100, 22, 22); pr('#2e4a74', 8, 100, 22, 2);
  if (o.lie) { pr('#f0c8a0', 15, 93, 7, 5); pr('#222', 15, 92, 7, 2); pr('#7a2a3a', 13, 99, 11, 12); pr('#7a2a3a', 13, 99, 11, 2); pr('#c8c0b0', 21, 105, 4, 3); }
  // guarda-roupa
  pr('#2e1c10', 112, 58, 14, 26); pr('#4a2e1a', 113, 60, 12, 22); pr('#c8a040', 118, 70, 1, 2);
}
function drawPhone(m) {
  if (!m.phone) return;
  px.globalAlpha = 0.75; pr('#000', 0, 0, 128, 128); px.globalAlpha = 1;
  const x = 30, y = 4, w = 68, h = 120;
  pr('#0a0a0a', x - 2, y - 2, w + 4, h + 4); pr('#1c1c1c', x, y, w, h);
  pr('#555', x + 28, y + 2, 12, 1);
  const sw = w - 10, sx = x + 5;
  if (m.phone === 1 || m.phone === 3) {
    const by = y + 12;
    for (let i = 0; i < 21; i++) { const k = i / 20, r = Math.round(232 + 10 * k), g = Math.round(64 + 80 * k), b = Math.round(140 - 110 * k); pr(m.phone === 3 ? `rgb(${120 + i * 3},10,10)` : `rgb(${r},${g},${b})`, sx, by + i, sw, 1); }
    ptxt('ME MANDE', sx + sw / 2, by + 2, '#fff', 'center'); ptxt('MENSAGENS', sx + sw / 2, by + 8, '#fff', 'center'); ptxt('ANONIMAS!', sx + sw / 2, by + 14, '#fff', 'center');
    pr('#f4f4f4', sx, by + 21, sw, 24);
    const q = m.phone === 3 ? pwrap('voce me respondeu. :)', 14) : pwrap('voce e do tipo que nao me responde', 14);
    q.forEach((l, i) => ptxt(l, sx + sw / 2, by + 25 + i * 6, m.phone === 3 ? '#8a0a0a' : '#111', 'center'));
    if (m.phone === 3 && Math.floor(G.t * 3) % 2) ptxt('O CHURREIRO', sx + sw / 2, by + 48, '#c0392b', 'center');
    ptxt('NGL', sx + sw / 2, by + 56, '#fff', 'center'); ptxt('ANONYMOUS Q&A', sx + sw / 2, by + 62, '#888', 'center');
  } else if (m.phone === 2) {
    const by = y + 8;
    pr('#e86a8a', sx + 2, by, sw - 4, 4); pr('#f4f4f4', sx + 2, by + 4, sw - 4, 8); ptxt('NAO RESPONDE', sx + sw / 2, by + 6, '#111', 'center');
    const L = ['EITA!', 'KOWALSKI!!!!!', 'EX PEGUETE:', 'NO LIMBO!!!!', 'CHURREIRO:', 'TE AMEI...', 'MANDRAKE: MIGS', 'JEFF: PASSADO', 'E PASSADO'];
    L.forEach((l, i) => { pr('#000', sx + 1, by + 15 + i * 6, sw - 2, 6); ptxt(l, sx + sw / 2, by + 15.5 + i * 6, i === 1 ? '#e8c46a' : '#fff', 'center'); });
  }
}
CH.I = { // O primeiro (quadro gigante) — a caixinha de perguntas
  init() { this.P = { x: 64, y: 78 }; this.walls = QUARTO_W; this.run(); },
  async run() {
    await sayP([{ who: '', text: 'Madrugada. O professor não consegue dormir.' }, { who: '', text: 'Ele abriu uma caixinha nos stories: "me mande mensagens anônimas!"' }]);
    this.buzz = 1; this.phoneOn = 1; A.tone(1046, 0.08, 0.08, 'square'); setTimeout(() => A.tone(1318, 0.1, 0.08, 'square'), 120);
    await steps(this, [[108, 36, async () => {
      this.buzz = 0; this.phone = 1; A.pickup();
      await sayP([{ who: '', text: 'Uma mensagem anônima.' }, { who: 'Anônimo', text: 'você é do tipo que não me responde' }]);
      await sayP([
        { who: 'Professor', text: 'Eita! Que essa resposta tem uns 10 anos no túnel do tempo!!!!' },
        { who: 'Professor', text: 'KOWALSKI!!!!!' },
        { who: 'Professor', text: 'Se for vc, para de me mandar msg. Lugar de ex peguete é no limbo!!!!' },
        { who: 'Professor', text: '4 anos nessa lenga lenga! Volta pro seu boy!!! 🤭😜😝😠🤐' },
        { who: 'Professor', text: 'Se for o Churreiro: te amei, mas desse churros vc não prova mais...' },
        { who: 'Professor', text: 'E se for o Mandrake: pohaaa, eu te amava e vc fez burrada por causa de suas migs.' },
        { who: 'Professor', text: '(te amodoro beijos... Sharpay 😘)' },
        { who: 'Professor', text: 'Se for o Jeff: cara, vc sabe que com vc eu iria até pro inferno.' },
        { who: 'Professor', text: 'Tu foi burro né, mas sempre amarei vc. Porém, passado é passado 😘' },
      ]);
      this.phone = 2; A.tone(660, 0.1, 0.08, 'square'); setTimeout(() => A.tone(990, 0.15, 0.08, 'square'), 110);
      await sayP([{ who: '', text: 'Publicado. Ele respondeu todo mundo.' }, { who: '', text: 'Até o Churreiro.' }]);
      this.phone = 0;
    }, 12]]);
    await wait(1200);
    this.buzz = 1; this.red = 1; A.tone(880, 1.4, 0.12); A.tone(1320, 1.6, 0.05);
    await sayP([{ who: '', text: 'Lá fora, um sino. O celular vibra de novo.' }]);
    await steps(this, [[108, 36, async () => {
      this.buzz = 0; this.phone = 3; this.glitch = 0.5; A.static(0.4, 0.2);
      await sayP([{ who: 'Anônimo', text: 'você me respondeu.' }, { who: 'Anônimo', text: '"Se for o Churreiro: te amei." Eu li, professor.' }, { who: 'Anônimo', text: 'Ó RECHEEE...' }]);
      this.phone = 0; this.lit = 1;
    }, 12]]);
    await steps(this, [[64, 30, async () => {
      await sayP([{ who: '', text: 'Na casa da frente, a dos Versátil, uma luz acende.' }, { who: '', text: 'Tem um homem de avental parado do lado do carrinho de churros. Olhando pra cá.' }, { who: 'Professor', text: '...Kowalski?' }]);
      this.glitch = 0.6; A.static(0.5, 0.25);
      await sayP([{ who: '???', text: 'Deita um pouquinho, professor. Descansa.' }]);
    }, 12]]);
    await steps(this, [[40, 106, async () => {
      this.lie = 1; this.glitch = 0.8; A.static(0.8, 0.3); await wait(900);
      await sayP([{ who: '', text: 'Ele foi o primeiro a responder o Churreiro. Na frente de todo mundo.' }, { who: '', text: 'De manhã, acharam ele deitado, com o celular na mão.' }, { who: '', text: 'Na tela, a última frase do story: "passado é passado".' }]);
    }, 12]]);
    endMini();
  },
  update(dt) { walkUpdate(this, dt, 40); if (this.glitch > 0) this.glitch -= dt; },
  draw() {
    drawQuarto({ lit: this.lit, buzz: this.buzz, phoneOn: this.phoneOn, red: this.red, lie: this.lie });
    if (!this.lie) guy(this.P.x, this.P.y, Object.assign({}, PROF, { moving: this.P.moving, back: this.P.back }));
    this.lights = [[114, 22, this.phoneOn ? 16 : 6], [64, 8, this.lit ? 22 : 12]]; dk2(this, this.red ? 0.62 : 0.45);
    drawGoalBig(this); drawPhone(this);
  },
  hud() { header('O PRIMEIRO', 'STORIES - 16H'); },
};

MINI = {
  resize() { mcv.width = Math.round(innerWidth * DPR); mcv.height = Math.round(innerHeight * DPR); },
  run(id) { return new Promise(ok => { this.resize(); mgDone = ok; MG = Object.assign({ t: 0, P: { x: 64, y: 100 } }, CH[id]); MG.init(); }); },
  frame(dt) { if (!MG) return; if (!G.dialog && !G.ui) { MG.t += dt; MG.update(dt); } pxRender(MG); },
};
MINI.resize();
