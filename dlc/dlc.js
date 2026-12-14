'use strict';
/* =====================================================================
   REQUIEM FOR CHURROS — DLC de Ruy Othake Project IV: Hex Codex
   Motor 3D retrô próprio (raycaster texturizado, estilo Wolfenstein/PS1)
   ===================================================================== */
const $ = s => document.querySelector(s);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const rnd = (a, b) => a + Math.random() * (b - a);
const wait = ms => new Promise(r => setTimeout(r, ms));
const DPR = Math.min(window.devicePixelRatio || 1, 2);
const IS_TOUCH = matchMedia('(pointer:coarse)').matches || 'ontouchstart' in window;
if (IS_TOUCH) document.body.classList.add('touch');

/* ---------- estado ---------- */
const G = { t: 0, mode: 'title', controls: false, dialog: false, ui: false };
const P = { x: 10.5, y: 4.3, a: -Math.PI / 2, bob: 0, moving: false, inv: 0, f: 0 };
const S = { posters: new Set(), docs: new Set(), paints: new Set(), started: false, deaths: 0, open: false };

/* ---------- mapa da casa (22 x 16) ---------- */
const MAPS2 = [[
  '######################',
  '#.....#.......#......#',
  '#.....#.......#......#',
  '#.....#.......#......#',
  '#.....#.......#......#',
  '#.....#.......#......#',
  '###.######.#######.###',
  'U....................#',
  '#....................#',
  '####.#####.####.###.##',
  '#.......#...#....#...#',
  '#.......#...#....#...#',
  '#.......#...#....#...#',
  '#.......#...#....#...#',
  '#.......#...#....#...#',
  '##############D#######',
], [
  '######################',
  '#.....#......#.......#',
  '#.....#......#.......#',
  '#.....#......#.......#',
  '#.....#......#.......#',
  '###.#####.######.#####',
  'V....................#',
  '#....................#',
  '#####.######.#####.###',
  '#.......#.......#....#',
  '#.......#.......#....#',
  '#.......#.......#....#',
  '#.......#.......#....#',
  '######################',
]];
// casa um pouco maior: duplica colunas/linhas internas e converte todas as posições
const GROW = [{ c: [2, 8, 12, 17], r: [3, 12] }, { c: [2, 10, 18], r: [2, 10] }];
function mkAx(n, dup) { const span = new Array(n).fill(1); dup.forEach(i => span[i]++); const start = [], old = []; let k = 0; for (let i = 0; i < n; i++) { start[i] = k; for (let j = 0; j < span[i]; j++) old[k + j] = i; k += span[i]; } return { start, span, old }; }
const AXS = MAPS2.map((rows, f) => ({ x: mkAx(rows[0].length, GROW[f].c), y: mkAx(rows.length, GROW[f].r) }));
for (let f = 0; f < MAPS2.length; f++) { const a = AXS[f], out = []; MAPS2[f].forEach((r, j) => { const nr = r.split('').map((ch, i) => ch.repeat(a.x.span[i])).join(''); for (let k = 0; k < a.y.span[j]; k++) out.push(nr); }); MAPS2[f] = out; }
const NP = (f, x, y) => { const a = AXS[f], ix = Math.floor(x), iy = Math.floor(y); return [a.x.start[ix] + (x - ix) * a.x.span[ix], a.y.start[iy] + (y - iy) * a.y.span[iy]]; };
const NK = key => { const [f, r] = key.split(':'), [x, y, face] = r.split(','), a = AXS[+f], X = +x, Y = +y; const nx = face === 'E' ? a.x.start[X] + a.x.span[X] - 1 : a.x.start[X], ny = face === 'S' ? a.y.start[Y] + a.y.span[Y] - 1 : a.y.start[Y]; return `${f}:${nx},${ny},${face}`; };
const OX = x => { const o = AXS[P.f].x.old[x]; return o === undefined ? x : o; }, OY = y => { const o = AXS[P.f].y.old[y]; return o === undefined ? y : o; };
const SPAWN_P = NP(0, 10.5, 3.1), DOOR_KEY = NK('0:14,15,N'), DOOR_Y = AXS[0].y.start[15], GIANT0 = NK('0:9,0,S');
let MAP = MAPS2[0], MW = MAP[0].length, MH = MAP.length;
function setFloor(f) { P.f = f; MAP = MAPS2[f]; MW = MAP[0].length; MH = MAP.length; }
const cellAt = (x, y) => (x < 0 || y < 0 || x >= MW || y >= MH) ? '#' : MAP[y][x];
const solid = (x, y) => { const c = cellAt(x, y); return c === '#' || c === 'U' || c === 'V' || (c === 'D' && !S.open); };
const isStairs = (x, y) => { const c = cellAt(x, y); return c === 'U' || c === 'V'; };
function roomOf(x, y) {
  x = OX(x); y = OY(y);
  if (P.f === 1) {
    if (y >= 1 && y <= 4) return x <= 5 ? 'hosp' : x <= 12 ? 'cost' : 'brinq';
    if (y >= 6 && y <= 7) return 'corr2';
    if (y >= 9) return x <= 7 ? 'sotao' : x <= 15 ? 'ban2' : 'dep';
    return 'corr2';
  }
  if (y >= 1 && y <= 5) return x <= 5 ? 'junior' : x <= 13 ? 'sala' : 'pais';
  if (y >= 7 && y <= 8) return 'corr';
  if (y >= 10 && y <= 14) return x <= 7 ? 'coz' : x <= 11 ? 'ban' : x <= 16 ? 'hall' : 'esc';
  return 'hall';
}
const ROOM_NAME = { junior: 'quarto do Júnior', sala: 'sala', pais: 'quarto do casal', corr: 'corredor', coz: 'cozinha', ban: 'banheiro', hall: 'entrada', esc: 'escritório', hosp: 'quarto de hóspedes', cost: 'sala de costura', brinq: 'quarto de brinquedos', corr2: 'corredor de cima', sotao: 'sótão', ban2: 'banheiro de cima', dep: 'depósito' };

/* ---------- texturas ---------- */
const TEX = {};
function mkCanvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
function toTex(c) { const d = c.getContext('2d').getImageData(0, 0, c.width, c.height); return { w: c.width, h: c.height, px: new Uint32Array(d.data.buffer.slice(0)) }; }
function noiseFill(g, w, h, n, col, a) { g.globalAlpha = a; g.fillStyle = col; for (let i = 0; i < n; i++) g.fillRect(Math.random() * w | 0, Math.random() * h | 0, 1 + (Math.random() * 2 | 0), 1 + (Math.random() * 2 | 0)); g.globalAlpha = 1; }
function stains(g, w, h, n, col) { for (let i = 0; i < n; i++) { const x = rnd(0, w), y = rnd(0, h), r = rnd(6, 26); const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, col); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2); } }
function wallpaper(base, line, dot) {
  const c = mkCanvas(128, 128), g = c.getContext('2d');
  g.fillStyle = base; g.fillRect(0, 0, 128, 128);
  for (let x = 0; x < 128; x += 16) { g.fillStyle = line; g.fillRect(x, 0, 3, 128); }
  for (let y = 8; y < 112; y += 16) for (let x = 8; x < 128; x += 16) { g.fillStyle = dot; g.beginPath(); g.ellipse(x, y + ((x / 16) % 2) * 8, 2.5, 3.5, 0, 0, 7); g.fill(); }
  stains(g, 128, 128, 5, 'rgba(60,40,10,.35)');
  g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(0, 0, 128, 6);
  const gr = g.createLinearGradient(0, 70, 0, 112); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(30,20,10,.5)'); g.fillStyle = gr; g.fillRect(0, 70, 128, 42);
  g.fillStyle = '#2a1a10'; g.fillRect(0, 112, 128, 16); g.fillStyle = '#3a2618'; g.fillRect(0, 112, 128, 3);
  // papel descascando
  g.fillStyle = 'rgba(180,170,150,.5)'; g.beginPath(); g.moveTo(rnd(10, 100), 20); g.lineTo(rnd(10, 110), 40); g.lineTo(rnd(10, 110), 34); g.fill();
  noiseFill(g, 128, 128, 700, '#000', 0.18);
  return c;
}
function woodPanel() {
  const c = mkCanvas(128, 128), g = c.getContext('2d');
  for (let x = 0; x < 128; x += 16) { const v = 70 + (Math.random() * 20 | 0); g.fillStyle = `rgb(${v},${v * 0.62 | 0},${v * 0.38 | 0})`; g.fillRect(x, 0, 16, 128); g.fillStyle = 'rgba(0,0,0,.45)'; g.fillRect(x, 0, 1, 128); }
  for (let i = 0; i < 40; i++) { g.fillStyle = 'rgba(30,15,5,.25)'; g.fillRect(rnd(0, 128), rnd(0, 128), 1, rnd(6, 30)); }
  g.fillStyle = '#c8b898'; g.fillRect(0, 0, 128, 40); g.fillStyle = 'rgba(0,0,0,.2)'; g.fillRect(0, 38, 128, 3);
  stains(g, 128, 40, 3, 'rgba(80,60,20,.4)');
  noiseFill(g, 128, 128, 600, '#000', 0.2);
  return c;
}
function tiles(a, b, sz) {
  const c = mkCanvas(128, 128), g = c.getContext('2d');
  for (let y = 0; y < 128; y += sz) for (let x = 0; x < 128; x += sz) { g.fillStyle = ((x + y) / sz) % 2 ? a : b; g.fillRect(x, y, sz, sz); g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(x, y, sz, 1); g.fillRect(x, y, 1, sz); }
  stains(g, 128, 128, 6, 'rgba(70,50,20,.4)');
  for (let i = 0; i < 4; i++) { g.strokeStyle = 'rgba(0,0,0,.4)'; g.beginPath(); let x = rnd(0, 128), y = rnd(0, 128); g.moveTo(x, y); for (let k = 0; k < 4; k++) { x += rnd(-10, 10); y += rnd(-10, 10); g.lineTo(x, y); } g.stroke(); }
  noiseFill(g, 128, 128, 500, '#000', 0.15);
  return c;
}
function brick() {
  const c = mkCanvas(128, 128), g = c.getContext('2d');
  g.fillStyle = '#3a2a24'; g.fillRect(0, 0, 128, 128);
  for (let y = 0; y < 128; y += 16) for (let x = -16; x < 128; x += 32) { const o = (y / 16) % 2 ? 16 : 0, v = 80 + (Math.random() * 30 | 0); g.fillStyle = `rgb(${v},${v * 0.45 | 0},${v * 0.35 | 0})`; g.fillRect(x + o + 1, y + 1, 30, 14); }
  stains(g, 128, 128, 6, 'rgba(0,0,0,.45)');
  noiseFill(g, 128, 128, 600, '#000', 0.2);
  return c;
}
function floorWood() {
  const c = mkCanvas(64, 64), g = c.getContext('2d');
  for (let y = 0; y < 64; y += 8) { const v = 60 + (Math.random() * 25 | 0); g.fillStyle = `rgb(${v},${v * 0.6 | 0},${v * 0.35 | 0})`; g.fillRect(0, y, 64, 8); g.fillStyle = 'rgba(0,0,0,.5)'; g.fillRect(0, y, 64, 1); g.fillRect(((y * 7) % 64), y, 1, 8); }
  stains(g, 64, 64, 3, 'rgba(0,0,0,.4)'); noiseFill(g, 64, 64, 300, '#000', 0.2);
  return c;
}
function ceiling() {
  const c = mkCanvas(64, 64), g = c.getContext('2d');
  g.fillStyle = '#4a4540'; g.fillRect(0, 0, 64, 64); stains(g, 64, 64, 5, 'rgba(60,45,20,.6)'); noiseFill(g, 64, 64, 400, '#000', 0.25);
  g.fillStyle = 'rgba(0,0,0,.3)'; g.fillRect(0, 0, 64, 1); g.fillRect(0, 0, 1, 64);
  return c;
}
function doorTex(open) {
  const c = mkCanvas(128, 128), g = c.getContext('2d');
  g.drawImage(woodPanel(), 0, 0);
  g.fillStyle = '#1a100a'; g.fillRect(30, 10, 68, 118);
  if (open) { g.fillStyle = '#000'; g.fillRect(34, 14, 60, 114); g.fillStyle = 'rgba(120,140,170,.25)'; g.fillRect(40, 30, 48, 98); }
  else {
    g.fillStyle = '#5a3a22'; g.fillRect(34, 14, 60, 114); g.fillStyle = '#4a2e1a'; g.fillRect(40, 22, 48, 40); g.fillRect(40, 72, 48, 48);
    g.fillStyle = '#c8a040'; g.beginPath(); g.arc(84, 74, 3, 0, 7); g.fill();
    g.strokeStyle = '#888'; g.lineWidth = 3; g.beginPath(); g.moveTo(30, 50); g.lineTo(98, 90); g.moveTo(98, 50); g.lineTo(30, 90); g.stroke(); // tábuas pregadas
    g.fillStyle = '#6a4a2a'; g.save(); g.translate(64, 70); g.rotate(0.5); g.fillRect(-44, -5, 88, 10); g.rotate(-1); g.fillRect(-44, -5, 88, 10); g.restore();
  }
  noiseFill(g, 128, 128, 400, '#000', 0.2);
  return c;
}
function stairsTex(up) {
  const c = mkCanvas(128, 128), g = c.getContext('2d');
  g.drawImage(woodPanel(), 0, 0); g.fillStyle = '#0a0705'; g.fillRect(14, 6, 100, 122);
  for (let i = 0; i < 9; i++) { const y = up ? 120 - i * 12 : 30 + i * 11, w = up ? 96 - i * 7 : 40 + i * 7, v = up ? 120 - i * 9 : 40 + i * 8;
    g.fillStyle = `rgb(${v},${v * 0.62 | 0},${v * 0.36 | 0})`; g.fillRect(64 - w / 2, y, w, up ? 8 : 7); g.fillStyle = 'rgba(0,0,0,.5)'; g.fillRect(64 - w / 2, y, w, 2); }
  g.fillStyle = '#3a2412'; g.fillRect(14, 6, 6, 122); g.fillRect(108, 6, 6, 122);
  g.fillStyle = '#e8c46a'; g.font = 'bold 13px monospace'; g.textAlign = 'center'; g.fillText(up ? 'SOBE' : 'DESCE', 64, up ? 20 : 120);
  noiseFill(g, 128, 128, 300, '#000', 0.2);
  return c;
}
// cola uma imagem (quadro ou cartaz) numa parede
function decal(base, img, rect, opt = {}) {
  const c = mkCanvas(opt.w || base.width, opt.h || base.height), g = c.getContext('2d');
  g.drawImage(base, 0, 0, c.width, c.height);
  const [x, y, w, h] = rect;
  if (opt.frame) { g.fillStyle = 'rgba(0,0,0,.5)'; g.fillRect(x - opt.frame + 3, y - opt.frame + 4, w + opt.frame * 2, h + opt.frame * 2); g.fillStyle = opt.frameCol || '#3a2412'; g.fillRect(x - opt.frame, y - opt.frame, w + opt.frame * 2, h + opt.frame * 2); g.fillStyle = 'rgba(255,220,150,.15)'; g.fillRect(x - opt.frame, y - opt.frame, w + opt.frame * 2, 2); }
  if (img) {
    if (opt.fit) { const r = Math.max(w / img.width, h / img.height), iw = img.width * r, ih = img.height * r; g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.drawImage(img, x + (w - iw) / 2, y + (h - ih) / 2, iw, ih); g.restore(); }
    else if (opt.src) g.drawImage(img, opt.src[0], opt.src[1], opt.src[2], opt.src[3], x, y, w, h);
    else g.drawImage(img, x, y, w, h);
    if (opt.old) { g.fillStyle = 'rgba(80,55,20,.25)'; g.fillRect(x, y, w, h); noiseFill(g, c.width, c.height, 300, '#000', 0.15); }
  }
  if (opt.torn) { g.fillStyle = '#d6ccb2'; for (const [tx, ty] of [[x, y], [x + w - 10, y], [x + 4, y + h - 8]]) { g.beginPath(); g.moveTo(tx, ty); g.lineTo(tx + 10, ty + 2); g.lineTo(tx + 3, ty + 9); g.fill(); } g.fillStyle = '#e6e0c0'; g.fillRect(x + 2, y - 2, 14, 5); g.fillRect(x + w - 16, y - 2, 14, 5); }
  return c;
}

/* ---------- imagens ---------- */
const IMG = {};
const IMG_SRC = {
  inimigo: 'dlc/img/inimigo.png', gigante: 'dlc/img/quadro_gigante.png',
  c1: 'dlc/img/cartaz1.png', c2: 'dlc/img/cartaz2.png', c3: 'dlc/img/cartaz3.png', c4: 'dlc/img/cartaz4.png', c5: 'dlc/img/cartaz5.png',
  pa: 'img/churreiro.jpg', pb: 'img/quadro4.jpg', pc: 'img/quadro1.jpg', pd: 'img/quadro2.jpg',
  m1: 'dlc/img/meme1.png', m2: 'dlc/img/meme2.png', m3: 'dlc/img/meme3.png', m4: 'dlc/img/meme4.png',
};
function loadAll() { return Promise.all(Object.entries(IMG_SRC).map(([k, s]) => new Promise(ok => { const i = new Image(); i.onload = () => { IMG[k] = i; ok(); }; i.onerror = () => { IMG[k] = null; ok(); }; i.src = s; }))); }

/* ---------- paredes especiais (face = célula,lado) ---------- */
// lados: W (face oeste da célula-parede, vista de quem está a oeste), E, N, S
const FACES = {};      // chave -> textura
const INTER = {};      // chave -> interação
const BASE = {};
const POSTERS = [
  { id: 1, key: '0:3,0,S', room: 'junior', f: 0 }, { id: 2, key: '1:3,0,S', room: 'hosp', f: 1 }, { id: 3, key: '0:0,12,E', room: 'coz', f: 0 },
  { id: 4, key: '1:21,10,W', room: 'dep', f: 1 }, { id: 5, key: '0:12,11,W', room: 'ban', f: 0 },
];
const PAINTS = [
  { id: 'C', key: '0:6,3,E', img: 'pa', room: 'sala', title: 'O Churreiro' },
];
const DECOS = [
  { key: '0:6,2,W', img: 'm2', room: 'junior', mini: 'F', title: 'O menino triste' },
  { key: '1:9,0,S', img: 'm3', room: 'cost', mini: 'G', title: 'Miss Word' },
  { key: '1:0,10,E', img: 'm4', room: 'sotao', mini: 'H', title: 'Kowalski' },
  { key: '1:17,0,S', img: 'm1', room: 'brinq', mini: 'E', title: 'O professor dos agentes' },
];
function bakeFaces() {
  BASE.junior = wallpaper('#5a6a7a', '#4a5a6a', '#7a8aa0'); BASE.sala = wallpaper('#4a5a3a', '#3e4e30', '#8a8a4a');
  BASE.pais = wallpaper('#6a3a3a', '#5a2e2e', '#a06a5a'); BASE.corr = woodPanel(); BASE.coz = tiles('#b8b8a8', '#9a9a8a', 16);
  BASE.ban = tiles('#c8d0d0', '#b0baba', 21); BASE.hall = woodPanel(); BASE.esc = brick();
  BASE.hosp = wallpaper('#7a6a4a', '#6a5a3c', '#a89a6a'); BASE.cost = wallpaper('#5a3a5a', '#4a2e4a', '#9a7a9a'); BASE.brinq = wallpaper('#6a8a9a', '#5a7a8a', '#e8c46a');
  BASE.corr2 = woodPanel(); BASE.sotao = woodPanel(); BASE.ban2 = tiles('#a8b0a0', '#98a090', 16); BASE.dep = brick();
  for (const k in BASE) TEX['w_' + k] = toTex(BASE[k]);
  TEX.floor = toTex(floorWood()); TEX.tileF = toTex(tiles('#5a5a50', '#4a4a42', 16)); TEX.ceil = toTex(ceiling());
  TEX.doorC = toTex(doorTex(false)); TEX.doorO = toTex(doorTex(true)); TEX.up = toTex(stairsTex(true)); TEX.down = toTex(stairsTex(false));
  // quadro gigante (3 células)
  const gi = IMG.gigante;
  for (let i = 0; i < 3; i++) {
    const [gf, gr] = GIANT0.split(':'), [gx, gy] = gr.split(',').map(Number), key = `0:${gx + i},${gy},S`, opt = { w: 256, h: 256, src: gi ? [i * 256, 0, 256, 256] : null, frameCol: '#2a1a0c' };
    const c = decal(BASE.sala, gi, [i === 0 ? 24 : 0, 30, i === 1 ? 256 : 232, 196], opt);
    const g = c.getContext('2d'); g.fillStyle = '#2a1a0c';
    g.fillRect(0, 22, 256, 8); g.fillRect(0, 226, 256, 8); if (i === 0) g.fillRect(16, 22, 8, 212); if (i === 2) g.fillRect(232, 22, 8, 212);
    if (i === 1) { g.fillStyle = '#b8964a'; g.fillRect(98, 238, 60, 12); g.fillStyle = '#2a1a0c'; g.font = 'bold 8px monospace'; g.textAlign = 'center'; g.fillText('O PRIMEIRO', 128, 247); }
    FACES[key] = toTex(c); INTER[key] = { t: 'giant' };
  }
  POSTERS.forEach(p => bakePoster(p));
  PAINTS.forEach(p => { FACES[p.key] = toTex(decal(BASE[p.room], IMG[p.img], [30, 20, 68, 78], { fit: 1, frame: 7, frameCol: '#6a4a1a', old: 1 })); INTER[p.key] = { t: 'paint', p }; });
  DECOS.forEach(d => { FACES[d.key] = toTex(decal(BASE[d.room], IMG[d.img], [30, 20, 68, 78], { fit: 1, frame: 7, frameCol: '#2a1a10', old: 1 })); INTER[d.key] = { t: 'deco', d }; });
  FACES[DOOR_KEY] = TEX.doorC; INTER[DOOR_KEY] = { t: 'door' };
  buildOverlays();
}
function bakePoster(p) {
  const got = S.posters.has(p.id), img = IMG['c' + p.id];
  FACES[p.key] = toTex(got ? decal(BASE[p.room], null, [40, 26, 48, 64], { torn: 1 }) : decal(BASE[p.room], img, [36, 16, 56, 75]));
  if (got) delete INTER[p.key]; else INTER[p.key] = { t: 'poster', p };
}

/* ---------- quadros em alta resolução ---------- */
const OVER = [];
function coverSrc(img, ru, rv) { const iw = img.naturalWidth, ih = img.naturalHeight, a = ru / rv; if (iw / ih > a) { const sw = ih * a; return [(iw - sw) / 2, 0, sw, ih]; } const sh = iw / a; return [0, (ih - sh) / 2, iw, sh]; }
function addOver(key, span, u0, u1, v0, v1, img, cover) {
  if (!img) return;
  const [f, rest] = key.split(':'), [cx, cy, face] = rest.split(','); const x = +cx, y = +cy;
  const src = cover ? coverSrc(img, (u1 - u0) * span, v1 - v0) : [0, 0, img.naturalWidth, img.naturalHeight];
  OVER.push({ f: +f, x, y, face, span, u0, u1, v0, v1, img, src });
}
function buildOverlays() {
  OVER.length = 0;
  addOver(GIANT0, 3, 24 / 768, 744 / 768, 30 / 256, 226 / 256, IMG.gigante, false);
  PAINTS.forEach(p => addOver(p.key, 1, 30 / 128, 98 / 128, 20 / 128, 98 / 128, IMG[p.img], true));
  DECOS.forEach(d => addOver(d.key, 1, 30 / 128, 98 / 128, 20 / 128, 98 / 128, IMG[d.img], true));
}
const darkCache = []; for (let i = 0; i <= 40; i++) darkCache.push(`rgba(0,0,0,${(i / 40).toFixed(3)})`);
function drawPaintings(dx, dy, plx, ply, bob) {
  const W = cv.width, sc = cv.height / RH, step = DPR >= 1.5 ? 2 : 1;
  ctx.imageSmoothingEnabled = true;
  for (const o of OVER) {
    if (o.f !== P.f) continue;
    let plane, alongX, side;
    if (o.face === 'S') { plane = o.y + 1; alongX = true; side = P.y > plane; }
    else if (o.face === 'N') { plane = o.y; alongX = true; side = P.y < plane; }
    else if (o.face === 'W') { plane = o.x; alongX = false; side = P.x < plane; }
    else { plane = o.x + 1; alongX = false; side = P.x > plane; }
    if (!side) continue;
    const cxw = alongX ? o.x + o.span / 2 : plane, cyw = alongX ? plane : o.y + 0.5;
    if (Math.hypot(cxw - P.x, cyw - P.y) > 11) continue;
    const [sx0, sy0, sw, sh] = o.src;
    for (let px = 0; px < W; px += step) {
      const camX = 2 * px / W - 1, rx = dx + plx * camX, ry = dy + ply * camX;
      const t = alongX ? (plane - P.y) / ry : (plane - P.x) / rx;
      if (!(t > 0.05)) continue;
      const hit = alongX ? P.x + t * rx : P.y + t * ry;
      let u;
      if (o.face === 'S') u = (hit - o.x) / o.span; else if (o.face === 'N') u = (o.x + o.span - hit) / o.span; else if (o.face === 'W') u = hit - o.y; else u = o.y + 1 - hit;
      if (u < o.u0 || u > o.u1) continue;
      const col = Math.min(RW - 1, (px / W * RW) | 0);
      if (t > zbuf[col] + 0.03 || t > sbuf[col]) continue;
      const lh = K / t, top = RH / 2 + (P.pitch || 0) - lh * 0.5;
      const y0 = (top + o.v0 * lh) * sc + bob, h = (o.v1 - o.v0) * lh * sc;
      const su = (u - o.u0) / (o.u1 - o.u0), srcX = Math.min(sx0 + sw - 1, sx0 + su * sw);
      ctx.drawImage(o.img, srcX, sy0, 1, sh, px, y0, step, h);
      const midRow = clamp(((y0 + h / 2 - bob) / sc) | 0, 0, RH - 1);
      const l = Math.min(1, (AMB + flashMap[midRow * RW + col] * 1.25 * flick) / (1 + t * t * 0.16));
      const k = Math.round((1 - l) * 40); if (k > 0) { ctx.fillStyle = darkCache[k]; ctx.fillRect(px, y0, step, h); }
    }
  }
  ctx.imageSmoothingEnabled = false;
}

/* ---------- documentos ---------- */
const DOCS = [
  { id: 1, f: 0, x: 11.55, y: 1.75, arrow: true, title: 'Bilhete na mesa da sala', body: 'Se você tá lendo isso, a porta da frente já trancou sozinha.\n\nEu tentei sair. Ela só abre quando você leva o que essa casa guarda:\n— os 5 cartazes de quem ele levou;\n— os 5 papéis que deixaram pra trás. Esse aqui é o primeiro.\n\nEle anda pela casa tocando um sino. Quando a música mudar, corre.\n\nE se ele chamar seu nome com a voz de alguém que você ama... não responde.\n\n— alguém que não respondeu a tempo' },
  { id: 2, f: 0, x: 19.0, y: 13.4, title: 'Relatório de avaliação — Agentes 1 e 2', body: 'Avaliação da casa da família Versátil, feita pelo Professor.\n\nAGENTE 1: "Estrutura: 4,0. Tema bem desenvolvido, mas o corredor é repetitivo."\nAGENTE 2: "Discordo do Agente 1. Nota 2,5. Faltou referência bibliográfica no papel de parede."\n\nPROFESSOR: Corrigi as duas avaliações com os dois agentes. Estou com dor nas costas.\n\nAGENTE 1: "Detectei um sino no andar de baixo. Não consta no enunciado."\nAGENTE 2: "Detectei passos. O Agente 1 está alucinando."\n\nPROFESSOR: Pedi pros dois agentes avaliarem o barulho. Estou com dor nas costas. Vou sentar nessa cadeira de balanço um pouco.\n\nAGENTE 1: "Professor, tem alguém atrás do senhor."\nAGENTE 2: "Concordo com o Agente 1."\n\nAGENTE 1 e AGENTE 2: "Nota final: ele chegou."\n\n(A última linha foi digitada sozinha. O notebook ainda está ligado.)' },
  { id: 3, f: 1, x: 11.3, y: 3.8, title: 'Bilhete do professor', body: 'Pro aluno que me desafiou a entrar aqui:\n\nEntrei. Tá vendo? Não tenho medo de casa abandonada. Não tenho medo de nada.\n\nVocê lembra o que eu te falei no corredor da escola? Que eu já fiquei com homem, com mulher e com japonês trans? Pois é. Quem já viveu tudo isso não vai se assustar com um vendedor de churros.\n\nEle tá me chamando lá de baixo agora. Com a voz da minha mãe. Boa tentativa.\n\n...Ele sabe a história do japonês. Como ele sabe?\n\nEle disse que quer ouvir de novo. Pessoalmente.\n\nSe eu não voltar, pode contar pra turma. Eu deixo.' },
  { id: 4, f: 1, x: 3.0, y: 9.6, title: 'Comunicado', body: 'COMUNICADO\n\nPor motivos maiores, a aula de hoje foi cancelada.\n\nPor motivos maiores, eu entrei nesta casa às 22h.\n\nPor motivos maiores, não posso explicar por que trouxe a pauta da turma junto.\n\nPor motivos maiores, a porta fechou.\n\nPor motivos maiores, tem um homem de boné preto parado no fim do corredor faz quarenta minutos. Ele sorri. Não pisca.\n\nPor motivos maiores, ele acabou de dizer meu nome. Com a voz do diretor.\n\nPor motivos maiores, eu respondi.\n\n— A Coordenação' },
  { id: 5, f: 0, x: 4.4, y: 2.0, title: 'Caderno do Júnior', body: 'CADERNO DO JÚNIOR — 3ª SÉRIE\n\nMinha família: meu pai vende churros, minha mãe costura, eu guardo o boné do meu pai.\n\nO meu pai voltou. A mãe diz que não é ele. Eu acho que é. Ele só esqueceu as coisas.\n\nHoje ele me chamou de Reche. Eu falei que meu nome é Júnior. Ele riu sem fazer barulho.\n\nDe noite ele fica no corredor falando o nome de todo mundo. Eu conto quantos nomes ele sabe. Já são 31.\n\nAmanhã eu vou responder quando ele chamar. Aí ele vai lembrar de mim.' },
];
function spriteDoc() { const c = mkCanvas(64, 64), g = c.getContext('2d'); g.fillStyle = '#3a2412'; g.fillRect(6, 30, 52, 8); g.fillRect(10, 38, 5, 26); g.fillRect(49, 38, 5, 26); g.fillStyle = '#2a1a0c'; g.fillRect(6, 36, 52, 2); g.save(); g.translate(32, 29); g.rotate(-0.12); g.fillStyle = '#efe6cc'; g.fillRect(-13, -5, 26, 7); g.fillStyle = '#8a7a60'; for (let i = 0; i < 3; i++) g.fillRect(-10, -3 + i * 2, 18 - i * 4, 1); g.restore(); return c; }
function spriteArrow() { const c = mkCanvas(32, 32), g = c.getContext('2d'); g.fillStyle = '#000'; g.beginPath(); g.moveTo(2, 4); g.lineTo(30, 4); g.lineTo(16, 30); g.fill(); g.fillStyle = '#e8c46a'; g.beginPath(); g.moveTo(6, 6); g.lineTo(26, 6); g.lineTo(16, 25); g.fill(); return c; }

/* ---------- sprites (enfeites) ---------- */
function spriteCart() { const c = mkCanvas(64, 64), g = c.getContext('2d'); g.fillStyle = '#7a1a14'; g.fillRect(8, 22, 48, 30); for (let i = 0; i < 6; i++) { g.fillStyle = '#e8dcc0'; g.fillRect(10 + i * 8, 24, 4, 12); } g.fillStyle = '#c8a040'; g.fillRect(8, 38, 48, 3); g.fillStyle = '#111'; g.beginPath(); g.arc(18, 56, 6, 0, 7); g.arc(46, 56, 6, 0, 7); g.fill(); g.fillStyle = '#555'; g.fillRect(31, 2, 2, 20); g.fillStyle = '#8a2a20'; g.beginPath(); g.moveTo(10, 8); g.lineTo(54, 8); g.lineTo(32, 0); g.fill(); g.font = 'bold 7px monospace'; g.fillStyle = '#e8c46a'; g.textAlign = 'center'; g.fillText('CHURROS', 32, 50); return c; }
function spritePiano() { const c = mkCanvas(64, 64), g = c.getContext('2d'); g.fillStyle = '#120c08'; g.fillRect(4, 10, 56, 44); g.fillStyle = '#241a12'; g.fillRect(6, 12, 52, 14); g.fillStyle = '#ddd'; g.fillRect(6, 30, 52, 6); g.fillStyle = '#111'; for (let i = 0; i < 12; i++) g.fillRect(9 + i * 4, 30, 2, 4); g.fillStyle = '#120c08'; g.fillRect(8, 54, 4, 10); g.fillRect(52, 54, 4, 10); g.fillStyle = '#d8d0b8'; g.fillRect(22, 14, 18, 10); return c; }
function spriteChair() { const c = mkCanvas(64, 64), g = c.getContext('2d'); g.strokeStyle = '#3a2412'; g.lineWidth = 4; g.beginPath(); g.moveTo(16, 6); g.lineTo(18, 40); g.lineTo(46, 40); g.lineTo(44, 6); g.moveTo(18, 40); g.lineTo(14, 60); g.moveTo(46, 40); g.lineTo(50, 60); g.moveTo(10, 58); g.quadraticCurveTo(32, 66, 54, 58); g.stroke(); for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(20 + i * 8, 8); g.lineTo(21 + i * 8, 38); g.stroke(); } return c; }
function spriteBed() { const c = mkCanvas(64, 64), g = c.getContext('2d'); g.fillStyle = '#3a2412'; g.fillRect(2, 20, 6, 44); g.fillRect(56, 34, 6, 30); g.fillStyle = '#8a8a9a'; g.fillRect(4, 38, 56, 16); g.fillStyle = '#c8c8d0'; g.fillRect(8, 34, 16, 8); g.fillStyle = '#3a4a7a'; g.fillRect(24, 36, 36, 18); return c; }
function spriteBoxes() { const c = mkCanvas(64, 64), g = c.getContext('2d'); [[4, 30, 30, 34, '#8a6a3a'], [30, 22, 30, 42, '#7a5a30'], [14, 6, 28, 24, '#9a7a4a']].forEach(([x, y, w, h, col]) => { g.fillStyle = col; g.fillRect(x, y, w, h); g.fillStyle = 'rgba(0,0,0,.3)'; g.fillRect(x, y, w, 3); g.fillStyle = '#c8b080'; g.fillRect(x + w / 2 - 2, y, 4, h); }); return c; }
const SPR = [];
function setupSprites() {
  TEX.cart = toTex(spriteCart()); TEX.piano = toTex(spritePiano()); TEX.chair = toTex(spriteChair()); TEX.bed = toTex(spriteBed());
  TEX.enemy = IMG.inimigo ? toTex((() => { const c = mkCanvas(IMG.inimigo.width, IMG.inimigo.height); c.getContext('2d').drawImage(IMG.inimigo, 0, 0); return c; })()) : null;
  SPR.length = 0;
  TEX.boxes = toTex(spriteBoxes());
  const growSpr = () => SPR.forEach(s => { [s.x, s.y] = NP(s.f, s.x, s.y); }); TEX.doc = toTex(spriteDoc()); TEX.arrow = toTex(spriteArrow());
  SPR.push({ x: 3.0, y: 11.6, tex: TEX.cart, h: 0.62, r: 0.35, f: 0 }, { x: 7.6, y: 1.5, tex: TEX.piano, h: 0.7, r: 0.4, f: 0 }, { x: 12.4, y: 1.8, tex: TEX.chair, h: 0.62, r: 0.3, f: 0 },
    { x: 1.6, y: 4.5, tex: TEX.bed, h: 0.55, r: 0.4, f: 0 }, { x: 19.8, y: 1.6, tex: TEX.bed, h: 0.55, r: 0.4, f: 0 }, { x: 15.6, y: 13.4, tex: TEX.chair, h: 0.62, r: 0.3, f: 0 },
    { x: 1.6, y: 3.6, tex: TEX.bed, h: 0.55, r: 0.4, f: 1 }, { x: 11.5, y: 1.7, tex: TEX.chair, h: 0.62, r: 0.3, f: 1 }, { x: 2.0, y: 11.8, tex: TEX.boxes, h: 0.55, r: 0.4, f: 1 }, { x: 19.6, y: 12.0, tex: TEX.boxes, h: 0.55, r: 0.4, f: 1 }, { x: 18.5, y: 3.5, tex: TEX.cart, h: 0.55, r: 0.35, f: 1 });
  growSpr();
}

/* ---------- renderizador ---------- */
const cv = $('#view'), ctx = cv.getContext('2d');
let RW = 320, RH = 200, off, octx, idata, buf, zbuf, sbuf, flashMap, K = 1, PLANE = 0.66;
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(v => (v - 7.5) * 1.6);
function resize() {
  const w = innerWidth, h = innerHeight;
  cv.width = Math.round(w * DPR); cv.height = Math.round(h * DPR);
  const asp = w / h;
  if (asp >= 1) { RH = 200; RW = Math.round(RH * asp); const vf = 62 * Math.PI / 180; K = (RH / 2) / Math.tan(vf / 2); PLANE = Math.tan(vf / 2) * asp; }
  else { RW = 150; RH = Math.round(RW / asp); const hf = 68 * Math.PI / 180; PLANE = Math.tan(hf / 2); K = (RW / 2) / PLANE; }
  RW = clamp(RW, 100, 440); RH = clamp(RH, 120, 340);
  off = mkCanvas(RW, RH); octx = off.getContext('2d'); idata = octx.createImageData(RW, RH); buf = new Uint32Array(idata.data.buffer); zbuf = new Float32Array(RW); sbuf = new Float32Array(RW);
  flashMap = new Float32Array(RW * RH);
  const cx = RW / 2, cy = RH / 2, R = Math.min(RW, RH) * 0.62;
  for (let y = 0; y < RH; y++) for (let x = 0; x < RW; x++) { const d = Math.hypot(x - cx, (y - cy) * 1.1) / R; flashMap[y * RW + x] = d < 1 ? (1 - d * d) * (d < 0.35 ? 1.15 : 1) : 0; }
  if (MINI && MINI.resize) MINI.resize();
}
addEventListener('resize', resize);

let flick = 1, staticAmt = 0;
function shade(c, l, i, x, y) {
  let r = c & 255, gg = (c >> 8) & 255, b = (c >> 16) & 255;
  const d = BAYER[(x & 3) + ((y & 3) << 2)];
  r = r * l + d; gg = gg * l + d; b = b * l + d;
  r = r < 0 ? 0 : r > 255 ? 255 : r; gg = gg < 0 ? 0 : gg > 255 ? 255 : gg; b = b < 0 ? 0 : b > 255 ? 255 : b;
  return 0xff000000 | ((b & 0xf8) << 16) | ((gg & 0xf8) << 8) | (r & 0xf8);
}
const AMB = 0.07;
function light(i, dist) { return (AMB + flashMap[i] * 1.25 * flick) / (1 + dist * dist * 0.16); }

function render() {
  const dx = Math.cos(P.a), dy = Math.sin(P.a), plx = -dy * PLANE, ply = dx * PLANE;
  const HZ = RH / 2 + (P.pitch || 0); // horizonte (olhar para cima/baixo)
  // chão e teto
  const r0x = dx - plx, r0y = dy - ply, r1x = dx + plx, r1y = dy + ply;
  for (let y = 0; y < RH; y++) {
    const dyh = y + 0.5 - HZ, row = y * RW;
    if (Math.abs(dyh) < 0.6) { for (let x = 0; x < RW; x++) buf[row + x] = 0xff000000; continue; }
    const isFloor = dyh > 0, rowD = (0.5 * K) / Math.abs(dyh);
    const sx = rowD * (r1x - r0x) / RW, sy = rowD * (r1y - r0y) / RW;
    let fx = P.x + rowD * r0x, fy = P.y + rowD * r0y;
    for (let x = 0; x < RW; x++) {
      const cx = fx | 0, cy = fy | 0, i = row + x;
      if (isFloor) {
        const ox = OX(cx), oy = OY(cy), rm = (P.f === 0 ? (oy >= 10 && ox <= 11 && ox >= 1 && oy <= 14 && (ox <= 7 || ox >= 9)) : (oy >= 9 && ox >= 9 && ox <= 15)) ? TEX.tileF : TEX.floor;
        const tx = ((fx - cx) * rm.w) & (rm.w - 1), ty = ((fy - cy) * rm.h) & (rm.h - 1);
        buf[i] = shade(rm.px[ty * rm.w + tx], light(i, rowD), i, x, y);
      } else {
        const tcx = ((fx - cx) * 64) & 63, tcy = ((fy - cy) * 64) & 63;
        buf[i] = shade(TEX.ceil.px[tcy * 64 + tcx], light(i, rowD) * 0.8, i, x, y);
      }
      fx += sx; fy += sy;
    }
  }
  // paredes
  for (let x = 0; x < RW; x++) {
    const camX = 2 * x / RW - 1, rdx = dx + plx * camX, rdy = dy + ply * camX;
    let mx = P.x | 0, my = P.y | 0;
    const ddx = Math.abs(1 / rdx), ddy = Math.abs(1 / rdy);
    const stx = rdx < 0 ? -1 : 1, sty = rdy < 0 ? -1 : 1;
    let sdx = rdx < 0 ? (P.x - mx) * ddx : (mx + 1 - P.x) * ddx, sdy = rdy < 0 ? (P.y - my) * ddy : (my + 1 - P.y) * ddy;
    let side = 0, n = 0;
    while (n++ < 64) { if (sdx < sdy) { sdx += ddx; mx += stx; side = 0; } else { sdy += ddy; my += sty; side = 1; } if (solid(mx, my)) break; }
    const perp = Math.max(0.0001, side === 0 ? sdx - ddx : sdy - ddy);
    zbuf[x] = perp;
    let u, face;
    if (side === 0) { const wy = P.y + perp * rdy, f = wy - Math.floor(wy); if (stx > 0) { face = 'W'; u = f; } else { face = 'E'; u = 1 - f; } }
    else { const wx = P.x + perp * rdx, f = wx - Math.floor(wx); if (sty > 0) { face = 'N'; u = 1 - f; } else { face = 'S'; u = f; } }
    const key = P.f + ':' + mx + ',' + my + ',' + face;
    let tex = FACES[key];
    if (!tex) { const ax = face === 'W' ? mx - 1 : face === 'E' ? mx + 1 : mx, ay = face === 'N' ? my - 1 : face === 'S' ? my + 1 : my; tex = TEX['w_' + roomOf(ax, ay)]; }
    const cc = cellAt(mx, my); if (cc === 'D' && face === 'N') tex = S.open ? TEX.doorO : TEX.doorC; else if (cc === 'U') tex = TEX.up; else if (cc === 'V') tex = TEX.down;
    const lh = K / perp, top = HZ - lh * 0.5, y0 = Math.max(0, top | 0), y1 = Math.min(RH, (HZ + lh * 0.5) | 0);
    const tx = Math.min(tex.w - 1, (u * tex.w) | 0), sideDim = side === 1 ? 0.82 : 1;
    for (let y = y0; y < y1; y++) {
      const ty = Math.min(tex.h - 1, ((y - top) / lh * tex.h) | 0), i = y * RW + x;
      buf[i] = shade(tex.px[ty * tex.w + tx], light(i, perp) * sideDim, i, x, y);
    }
  }
  // sprites
  sbuf.fill(1e9);
  const list = SPR.filter(s => s.f === P.f);
  for (const d of DOCS) if (d.f === P.f && !S.docs.has(d.id)) { list.push({ x: d.x, y: d.y, tex: TEX.doc, h: 0.5, minL: 0.32 }); if (d.arrow) list.push({ x: d.x, y: d.y, tex: TEX.arrow, h: 0.14, z: 0.62 + Math.sin(G.t * 5) * 0.04, glow: 1 }); }
  if (E.on && TEX.enemy && !E.hidden && E.f === P.f) list.push({ x: E.x, y: E.y, tex: TEX.enemy, h: 0.92, z: 0.05 + Math.sin(G.t * 9) * 0.015, enemy: 1 });
  const invDet = 1 / (plx * dy - dx * ply);
  list.forEach(s => { const rx = s.x - P.x, ry = s.y - P.y; s.d = rx * dx + ry * dy; s.cx = (rx * plx + ry * ply) / (PLANE * PLANE); });
  list.sort((a, b) => b.d - a.d);
  for (const s of list) {
    if (s.d < 0.12) continue;
    const t = s.tex, z = s.z || 0, scrX = (s.cx / s.d + 1) / 2 * RW;
    const hpx = K * s.h / s.d, wpx = hpx * t.w / t.h;
    const top = HZ - K * (s.h + z - 0.5) / s.d, left = scrX - wpx / 2;
    const x0 = Math.max(0, left | 0), x1 = Math.min(RW, (left + wpx) | 0), y0 = Math.max(0, top | 0), y1 = Math.min(RH, (top + hpx) | 0);
    const jit = s.enemy ? (Math.random() - 0.5) * 1.5 : 0;
    for (let x = x0; x < x1; x++) {
      if (s.d >= zbuf[x]) continue;
      const tx = clamp(((x - left + jit) / wpx * t.w) | 0, 0, t.w - 1);
      for (let y = y0; y < y1; y++) {
        const ty = ((y - top) / hpx * t.h) | 0, c = t.px[ty * t.w + tx];
        if ((c >>> 24) < 140) continue;
        const i = y * RW + x; if (s.d < sbuf[x]) sbuf[x] = s.d; let l = s.glow ? 1.05 : light(i, s.d); if (s.minL && l < s.minL) l = s.minL; if (s.enemy) l = Math.max(l, 0.16) * 1.1;
        buf[i] = shade(c, l, i, x, y);
      }
    }
  }
  // estática
  if (staticAmt > 0.02) { const n = (RW * RH * staticAmt * 0.04) | 0; for (let k = 0; k < n; k++) { const i = (Math.random() * RW * RH) | 0, v = (Math.random() * 110) | 0; buf[i] = 0xff000000 | (v << 16) | (v << 8) | v; } }
  octx.putImageData(idata, 0, 0);
  ctx.imageSmoothingEnabled = false;
  const bob = Math.sin(P.bob) * 1.6 * cv.height / RH;
  ctx.fillStyle = '#000'; ctx.fillRect(0, 0, cv.width, cv.height);
  ctx.drawImage(off, 0, bob, cv.width, cv.height);
  drawPaintings(dx, dy, plx, ply, bob);
  if (staticAmt > 0.12) { ctx.fillStyle = `rgba(120,0,0,${(staticAmt - 0.12) * 0.35})`; ctx.fillRect(0, 0, cv.width, cv.height); }
  return { key: null };
}
// o que está na mira
function aimFace() {
  const dx = Math.cos(P.a), dy = Math.sin(P.a);
  let mx = P.x | 0, my = P.y | 0;
  const ddx = Math.abs(1 / dx), ddy = Math.abs(1 / dy), stx = dx < 0 ? -1 : 1, sty = dy < 0 ? -1 : 1;
  let sdx = dx < 0 ? (P.x - mx) * ddx : (mx + 1 - P.x) * ddx, sdy = dy < 0 ? (P.y - my) * ddy : (my + 1 - P.y) * ddy, side = 0;
  for (let n = 0; n < 8; n++) { if (sdx < sdy) { sdx += ddx; mx += stx; side = 0; } else { sdy += ddy; my += sty; side = 1; } if (solid(mx, my)) break; }
  const perp = side === 0 ? sdx - ddx : sdy - ddy;
  const face = side === 0 ? (stx > 0 ? 'W' : 'E') : (sty > 0 ? 'N' : 'S');
  return { key: P.f + ':' + mx + ',' + my + ',' + face, d: perp };
}

/* ---------- áudio ---------- */
const AU = {
  ctx: null, master: null, bufs: {},
  init() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    const C = window.AudioContext || window.webkitAudioContext; if (!C) return;
    this.ctx = new C(); this.master = this.ctx.createGain(); this.master.gain.value = 0.9; this.master.connect(this.ctx.destination);
    const nb = this.ctx.createBuffer(1, this.ctx.sampleRate * 2, this.ctx.sampleRate), d = nb.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; this.noise = nb;
    fetch('dlc/audio/moura.mp3').then(r => r.arrayBuffer()).then(b => this.ctx.decodeAudioData(b)).then(b => { this.bufs.moura = b; }).catch(() => {});
    fetch('dlc/audio/jumpscare.mp3').then(r => r.arrayBuffer()).then(b => this.ctx.decodeAudioData(b)).then(b => { this.bufs.jump = b; }).catch(() => {});
    // perto: elemento de mídia (arquivo longo) com volume controlado
    this.near = new Audio('dlc/audio/perto.mp3'); this.near.loop = true; this.near.crossOrigin = 'anonymous';
    try { const src = this.ctx.createMediaElementSource(this.near); this.nearG = this.ctx.createGain(); this.nearG.gain.value = 0; src.connect(this.nearG).connect(this.master); } catch (e) { this.nearG = null; }
    this.bg = new Audio('dlc/audio/fundo.mp3'); this.bg.loop = true;
    try { const src = this.ctx.createMediaElementSource(this.bg); this.bgG = this.ctx.createGain(); this.bgG.gain.value = 0; src.connect(this.bgG).connect(this.master); } catch (e) { this.bgG = null; }
    this.lull = new Audio('audio/ninar.mp3'); this.lull.loop = true;
    try { const src = this.ctx.createMediaElementSource(this.lull); this.lullG = this.ctx.createGain(); this.lullG.gain.value = 0; src.connect(this.lullG).connect(this.master); } catch (e) { this.lullG = null; }
    // desbloqueia os áudios no primeiro toque (celular bloqueia play() fora de toque)
    this.lull.preload = 'auto'; this.moEl = new Audio('dlc/audio/moura.mp3'); this.moEl.preload = 'auto';
    [this.bg, this.near].forEach(a => a.play().catch(() => {}));
    [this.lull, this.moEl].forEach(a => { a.muted = true; a.play().then(() => { a.pause(); a.currentTime = 0; a.muted = false; }).catch(() => { a.muted = false; }); });
    this.drone();
  },
  tone(f, d = 0.1, v = 0.1, type = 'sine') { const c = this.ctx; if (!c) return; const o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.value = f; g.gain.setValueAtTime(v, c.currentTime); g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + d); o.connect(g).connect(this.master); o.start(); o.stop(c.currentTime + d + 0.02); },
  burst(d = 0.3, type = 'lowpass', f = 800, v = 0.3) { const c = this.ctx; if (!c) return; const s = c.createBufferSource(); s.buffer = this.noise; const fl = c.createBiquadFilter(); fl.type = type; fl.frequency.value = f; const g = c.createGain(); g.gain.setValueAtTime(v, c.currentTime); g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + d); s.connect(fl).connect(g).connect(this.master); s.start(); s.stop(c.currentTime + d + 0.05); },
  step() { this.burst(0.07, 'lowpass', 260 + Math.random() * 120, 0.22); this.tone(60 + Math.random() * 20, 0.06, 0.08); },
  thud() { this.tone(50, 0.5, 0.5); this.burst(0.4, 'lowpass', 300, 0.5); },
  static(d = 0.4, v = 0.2) { this.burst(d, 'highpass', 2500, v); },
  pickup() { this.tone(520, 0.1, 0.12, 'square'); setTimeout(() => this.tone(780, 0.14, 0.1, 'square'), 90); this.burst(0.15, 'highpass', 3000, 0.15); },
  locked() { this.tone(110, 0.15, 0.2, 'square'); this.burst(0.12, 'bandpass', 900, 0.3); },
  drone() { const c = this.ctx; if (!c || this.dr) return; const g = c.createGain(); g.gain.value = 0.05; const fl = c.createBiquadFilter(); fl.type = 'lowpass'; fl.frequency.value = 220; [41, 55.2, 61.7].forEach(f => { const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f; o.connect(fl); o.start(); }); fl.connect(g).connect(this.master); this.dr = g; },
  moura() { const c = this.ctx; if (c && c.state !== 'running') c.resume(); if (!c || !this.bufs.moura) { if (this.moEl) { this.moEl.currentTime = 0; this.moEl.volume = 1; this.moEl.play().catch(() => {}); } return; } const s = c.createBufferSource(); s.buffer = this.bufs.moura; const g = c.createGain(); g.gain.value = 1.9; s.connect(g).connect(c.destination); s.start(); },
  jump() { const c = this.ctx; if (!c) return; if (this.bufs.jump) { const s = c.createBufferSource(); s.buffer = this.bufs.jump; const g = c.createGain(); g.gain.value = 1.6; s.connect(g).connect(c.destination); s.start(); } this.burst(1.6, 'lowpass', 3000, 0.9); this.tone(80, 1.2, 0.8, 'sawtooth'); },
  // música de fundo <-> música do monstro (k = 0: fundo, k = 1: monstro)
  mix(k, base = 0.5) {
    if (!this.ctx) return; const t = this.ctx.currentTime;
    const nv = k * 1.05, bv = (1 - k) * base;
    if (this.nearG) this.nearG.gain.setTargetAtTime(nv, t, 0.35); else this.near.volume = clamp(nv, 0, 1);
    if (this.bgG) this.bgG.gain.setTargetAtTime(bv, t, 0.5); else if (this.bg) this.bg.volume = clamp(bv, 0, 1);
    if (nv > 0.01 && this.near.paused) this.near.play().catch(() => {});
    if (bv > 0.01 && this.bg && this.bg.paused) this.bg.play().catch(() => {});
  },
  setNear(v) { if (!this.ctx) return; if (this.nearG) { this.nearG.gain.setTargetAtTime(v, this.ctx.currentTime, 0.25); } else this.near.volume = clamp(v, 0, 1); if (v > 0.01 && this.near.paused) this.near.play().catch(() => {}); },
  lullaby(on) { if (!this.lull) return; clearTimeout(this.lullT); if (on) { if (this.ctx.state !== 'running') this.ctx.resume(); this.lull.currentTime = 0; this.lull.play().catch(() => {}); if (this.lullG) { this.lullG.gain.cancelScheduledValues(this.ctx.currentTime); this.lullG.gain.setValueAtTime(0.55, this.ctx.currentTime); } } else if (this.lullG) { this.lullG.gain.setTargetAtTime(0, this.ctx.currentTime, 0.4); clearTimeout(this.lullT); this.lullT = setTimeout(() => this.lull.pause(), 1500); } else this.lull.pause(); },
};

/* ---------- diálogo ---------- */
let DQ = null;
function sayP(lines) {
  return new Promise(ok => {
    G.dialog = true; DQ = { lines: lines.slice(), ok, i: -1 };
    $('#dlg').classList.add('show'); nextLine();
  });
}
function nextLine() {
  if (!DQ) return;
  if (DQ.typing) { DQ.typing = false; $('#dtext').textContent = DQ.cur; return; }
  DQ.i++;
  if (DQ.i >= DQ.lines.length) { const ok = DQ.ok; DQ = null; G.dialog = false; $('#dlg').classList.remove('show'); ok(); return; }
  const L = DQ.lines[DQ.i]; $('#dname').textContent = L.who || ''; DQ.cur = L.text; DQ.typing = true; let n = 0;
  const step = () => { if (!DQ || !DQ.typing) return; n += 2; $('#dtext').textContent = DQ.cur.slice(0, n); if (n % 6 === 0) AU.tone(300 + Math.random() * 60, 0.02, 0.02, 'square'); if (n >= DQ.cur.length) DQ.typing = false; else setTimeout(step, 22); };
  step();
}
$('#dlg').addEventListener('pointerdown', e => { e.stopPropagation(); nextLine(); });
function showDoc(title, body, img) {
  return new Promise(ok => {
    G.ui = true; $('#docT').textContent = title; $('#docB').textContent = body || '';
    const im = $('#docI'); if (img) { im.src = img; im.className = 'on'; } else im.className = '';
    $('#doc').classList.add('show');
    $('#docX').onclick = () => { $('#doc').classList.remove('show'); G.ui = false; ok(); };
  });
}

/* ---------- controles ---------- */
const input = { jx: 0, jy: 0, kx: 0, ky: 0, keys: {}, look: 0 };
function keyAxis() { const k = input.keys; input.kx = (k.d || k.arrowright && MINI_ON() ? 1 : 0) - (k.a || k.arrowleft && MINI_ON() ? 1 : 0); input.ky = (k.s || k.arrowdown ? 1 : 0) - (k.w || k.arrowup ? 1 : 0); }
const MINI_ON = () => G.mode === 'mini';
let stickId = null, lookId = null, stickO = null, lastLook = null;
const stick = $('#stick'), knob = $('#knob');
function resetStick() { stickId = null; input.jx = input.jy = 0; stick.classList.remove('on'); knob.style.transform = ''; }
addEventListener('pointerdown', e => {
  if (e.target.closest && e.target.closest('button,a,.card,#dlg')) return;
  AU.init();
  if (G.mode !== 'play' && G.mode !== 'mini') return;
  if (e.pointerType === 'mouse' && G.mode === 'play') { tryLock(); lookId = e.pointerId; lastLook = [e.clientX, e.clientY]; return; }
  if (e.clientX < innerWidth * 0.45 || G.mode === 'mini') {
    if (stickId !== null) return;
    stickId = e.pointerId; stickO = [e.clientX, e.clientY]; stick.style.left = e.clientX + 'px'; stick.style.top = e.clientY + 'px'; stick.classList.add('on');
  } else if (lookId === null) { lookId = e.pointerId; lastLook = [e.clientX, e.clientY]; document.body.classList.remove('hint'); }
});
addEventListener('pointermove', e => {
  if (e.pointerId === stickId) { let dx = e.clientX - stickO[0], dy = e.clientY - stickO[1]; const m = Math.hypot(dx, dy), R = 52; if (m > R) { dx *= R / m; dy *= R / m; } input.jx = dx / R; input.jy = dy / R; knob.style.transform = `translate(${dx}px,${dy}px)`; }
  else if (e.pointerId === lookId && G.mode === 'play' && !document.pointerLockElement) { const dx = e.clientX - lastLook[0], dy = e.clientY - lastLook[1]; lastLook = [e.clientX, e.clientY]; if (G.controls) { P.a += dx * (e.pointerType === 'mouse' ? 0.006 : 0.0075); lookPitch(dy * (e.pointerType === 'mouse' ? 0.5 : 0.6)); } }
});
const endPtr = e => { if (e.pointerId === stickId) resetStick(); if (e.pointerId === lookId) lookId = null; };
addEventListener('pointerup', endPtr); addEventListener('pointercancel', endPtr);
function tryLock() { if (IS_TOUCH || document.pointerLockElement) return; try { const r = cv.requestPointerLock && cv.requestPointerLock(); if (r && r.catch) r.catch(() => {}); } catch (e) {} }
addEventListener('mousemove', e => { if (document.pointerLockElement === cv && G.mode === 'play' && G.controls) { P.a += e.movementX * 0.0026; lookPitch(e.movementY * 0.22); } });
function lookPitch(d) { const lim = RH * 0.42; P.pitch = clamp((P.pitch || 0) - d * RH / 200, -lim, lim); }
addEventListener('keydown', e => {
  const k = e.key.toLowerCase(); input.keys[k] = true; AU.init();
  if (k === 'escape' && G.mode === 'play') pause(true);
  if ((k === ' ' || k === 'enter' || k === 'e')) { if (G.dialog) { nextLine(); e.preventDefault(); return; } if (G.mode === 'play' && G.controls && !G.ui) { interact(); e.preventDefault(); } }
});
addEventListener('keyup', e => { input.keys[e.key.toLowerCase()] = false; });
$('#actB').addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); AU.init(); if (G.mode === 'play' && G.controls && !G.dialog && !G.ui) interact(); });
$('#pauseB').addEventListener('click', () => pause(true));
addEventListener('blur', () => { if (G.mode === 'play' && G.controls) pause(true); });
document.addEventListener('visibilitychange', () => { if (document.hidden && G.mode === 'play' && G.controls) pause(true); });
function pause(on) {
  if (on) { G.paused = true; $('#pause').classList.add('show'); resetStick(); if (document.pointerLockElement) document.exitPointerLock(); if (AU.ctx) AU.ctx.suspend(); }
  else { G.paused = false; $('#pause').classList.remove('show'); if (AU.ctx) AU.ctx.resume(); }
}

/* ---------- inimigo ---------- */
const E = { on: false, x: 19.5, y: 12.5, path: [], pt: 0, hidden: false, spd: 1.5, f: 0, chaseT: 0 };
const SPAWNS = [[[19.5, 12.5], [3, 3], [18, 3], [4, 12], [10.5, 12], [2, 8]], [[3, 2.5], [10, 2.5], [17, 2.5], [4, 11], [12, 11], [19, 11]]];
const ARRIVE = [[1.5, 7.5, 0], [1.5, 6.5, 0]];
function los(ax, ay, bx, by) { const d = Math.hypot(bx - ax, by - ay), n = Math.ceil(d / 0.15); for (let i = 1; i < n; i++) { const t = i / n; if (solid((ax + (bx - ax) * t) | 0, (ay + (by - ay) * t) | 0)) return false; } return true; }
function bfs(sx, sy, tx, ty) {
  const W = MW, prev = new Int32Array(MW * MH).fill(-1), q = [sy * W + sx]; prev[sy * W + sx] = sy * W + sx;
  while (q.length) { const c = q.shift(); if (c === ty * W + tx) break; const cx = c % W, cy = (c / W) | 0; for (const [ax, ay] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = cx + ax, ny = cy + ay; if (solid(nx, ny) || cellAt(nx, ny) === 'D') continue; const ni = ny * W + nx; if (prev[ni] !== -1) continue; prev[ni] = c; q.push(ni); } }
  if (prev[ty * W + tx] === -1) return [];
  const path = []; let c = ty * W + tx; while (c !== sy * W + sx) { path.unshift([c % W + 0.5, ((c / W) | 0) + 0.5]); c = prev[c]; } return path;
}
function spawnEnemyFar() {
  let best = SPAWNS[P.f][0], bd = -1; E.f = P.f;
  for (const s of SPAWNS[P.f]) { const d = Math.hypot(s[0] - P.x, s[1] - P.y); if (d > bd) { bd = d; best = s; } }
  E.x = best[0]; E.y = best[1]; E.path = []; E.pt = 0;
}
function updateEnemy(dt) {
  if (!E.on) { AU.mix(0); staticAmt = Math.max(0, staticAmt - dt); flick = 1; return; }
  E.spd = Math.min(2.0, 1.3 + S.posters.size * 0.15);
  if (E.f !== P.f) {
    E.chaseT -= dt; AU.mix(0); staticAmt = Math.max(0, staticAmt - dt); flick = 1;
    if (E.chaseT <= 0) { const [ax, ay] = ARRIVE[P.f]; if (Math.hypot(P.x - ax, P.y - ay) < 3) E.chaseT = 1.5; else { E.f = P.f; E.x = ax; E.y = ay; E.path = []; AU.thud(); } }
    return;
  }
  const d = Math.hypot(P.x - E.x, P.y - E.y), see = los(E.x, E.y, P.x, P.y);
  let tx, ty;
  if (see) { tx = P.x; ty = P.y; E.path = []; }
  else { E.pt -= dt; if (E.pt <= 0 || !E.path.length) { E.pt = 0.35; E.path = bfs(E.x | 0, E.y | 0, P.x | 0, P.y | 0); } if (E.path.length) { [tx, ty] = E.path[0]; if (Math.hypot(tx - E.x, ty - E.y) < 0.15) { E.path.shift(); if (E.path.length) [tx, ty] = E.path[0]; } } }
  if (tx != null) { const ang = Math.atan2(ty - E.y, tx - E.x), sp = E.spd * dt; const nx = E.x + Math.cos(ang) * sp, ny = E.y + Math.sin(ang) * sp; if (!solid(nx | 0, E.y | 0)) E.x = nx; if (!solid(E.x | 0, ny | 0)) E.y = ny; }
  // áudio e tensão
  const near = clamp(1 - (d - 1) / 8, 0, 1);
  AU.mix(clamp((8 - d) / 4, 0, 1));
  staticAmt += ((see && d < 7 ? clamp(1 - d / 7, 0, 1) * 0.22 : near * 0.05) - staticAmt) * Math.min(1, dt * 3);
  flick = see && d < 5 ? (Math.random() < 0.15 ? 0.35 : 1) : 1;
  if (d < 0.5 && P.inv <= 0) jumpscare();
}

/* ---------- jogador ---------- */
function blockedAt(x, y) { const r = 0.22; if (solid((x - r) | 0, (y - r) | 0) || solid((x + r) | 0, (y - r) | 0) || solid((x - r) | 0, (y + r) | 0) || solid((x + r) | 0, (y + r) | 0)) return true; return SPR.some(s => s.f === P.f && s.r && Math.hypot(s.x - x, s.y - y) < s.r + 0.18) || DOCS.some(d => d.f === P.f && !S.docs.has(d.id) && Math.hypot(d.x - x, d.y - y) < 0.42); }
let stepT = 0;
function updatePlayer(dt) {
  keyAxis();
  const k = input.keys;
  if (k.arrowleft && !MINI_ON()) P.a -= 2.4 * dt; if (k.arrowright && !MINI_ON()) P.a += 2.4 * dt;
  if (k.r || k.pageup) lookPitch(-160 * dt); if (k.f || k.pagedown) lookPitch(160 * dt);
  let mf = -(input.jy || 0) - input.ky, ms = (input.jx || 0) + ((k.d ? 1 : 0) - (k.a ? 1 : 0));
  const m = Math.hypot(mf, ms); if (m > 1) { mf /= m; ms /= m; }
  P.moving = m > 0.12;
  if (!P.moving) return;
  const sp = 2.35 * dt, dx = Math.cos(P.a), dy = Math.sin(P.a);
  const vx = (dx * mf - dy * ms) * sp, vy = (dy * mf + dx * ms) * sp;
  const vl = Math.hypot(vx, vy) || 1, sx = (P.x + vx / vl * 0.45) | 0, sy = (P.y + vy / vl * 0.45) | 0; if (isStairs(sx, sy) && !G.changing) { changeFloor(cellAt(sx, sy) === 'U' ? 1 : 0); return; }
  if (!blockedAt(P.x + vx, P.y)) P.x += vx; if (!blockedAt(P.x, P.y + vy)) P.y += vy;
  P.bob += dt * 9 * Math.min(1, m); stepT -= dt * Math.min(1, m); if (stepT <= 0) { stepT = 0.42; AU.step(); }
  if (S.open && P.f === 0 && P.y > DOOR_Y + 0.05) win();
}

async function checkOpen() {
  if (S.open || S.posters.size < 5 || S.docs.size < 5) return;
  S.open = true; hudUpdate(); AU.thud();
  await sayP([{ who: '', text: 'Lá na entrada, a porta da frente range e se abre sozinha.' }, { who: '???', text: 'Ó RECHEEE... não vai embora, não...' }]);
}

/* ---------- escada ---------- */
async function changeFloor(to) {
  G.changing = true; G.controls = false; resetStick();
  for (let i = 0; i < 5; i++) { AU.step(); await wait(110); }
  const fl = $('#flash'); fl.style.transition = 'none'; fl.style.background = '#000'; fl.style.opacity = 1; await wait(250);
  setFloor(to); const [ax, ay] = ARRIVE[to]; P.x = ax; P.y = ay; P.a = 0;
  if (E.on && E.f !== to) E.chaseT = 7 + Math.random() * 3;
  hudUpdate(); await wait(150); fl.style.transition = ''; fl.style.opacity = 0; setTimeout(() => { fl.style.background = '#fff'; }, 450);
  G.changing = false; if (G.mode === 'play' && !G.dialog && !G.ui) G.controls = true;
}

/* ---------- interação ---------- */
let AIM = null;
function updateAim() {
  const a = aimFace(); AIM = null;
  const it = INTER[a.key];
  if (it && a.d < 1.7) AIM = { ...it, key: a.key };
  let bd = 1.35;
  for (const d of DOCS) { if (d.f !== P.f || S.docs.has(d.id)) continue; const dist = Math.hypot(d.x - P.x, d.y - P.y); if (dist > bd) continue; let da = Math.atan2(d.y - P.y, d.x - P.x) - P.a; da = Math.atan2(Math.sin(da), Math.cos(da)); if (Math.abs(da) < 0.6 && (!AIM || dist < a.d)) { AIM = { t: 'doc', d }; bd = dist; } }
  const label = !AIM ? '' : AIM.t === 'doc' ? 'Pegar documento' : AIM.t === 'poster' ? 'Pegar cartaz' : (AIM.t === 'paint' || AIM.t === 'deco' || AIM.t === 'giant') ? 'Examinar quadro' : AIM.t === 'door' ? (S.open ? 'Sair' : 'Porta') : 'Examinar';
  const pr = $('#prompt'), ab = $('#actB');
  if (label && G.controls) { if (IS_TOUCH) { ab.textContent = label.split(' ')[0]; ab.classList.add('show'); pr.classList.remove('show'); } else { pr.textContent = '[E] ' + label; pr.classList.add('show'); } }
  else { ab.classList.remove('show'); pr.classList.remove('show'); }
}
async function interact() {
  if (!AIM) return;
  const it = AIM; G.controls = false; resetStick(); $('#actB').classList.remove('show');
  if (it.t === 'doc') {
    S.docs.add(it.d.id); AU.moura(); hudUpdate();
    G.reading = true; AU.lullaby(true);
    await showDoc(`${it.d.title}  (${S.docs.size}/5)`, it.d.body);
    G.reading = false; AU.lullaby(false);
    await checkOpen();
  } else if (it.t === 'poster') {
    S.posters.add(it.p.id); bakePoster(it.p); AU.pickup(); AU.burst(0.3, 'highpass', 1800, 0.25);
    hudUpdate();
    await showDoc(`Cartaz ${S.posters.size} de 5`, S.posters.size === 1 ? 'Você arranca o cartaz da parede.\n\nEm algum lugar da casa, um sino toca.' : 'Você arranca o cartaz da parede.', IMG_SRC['c' + it.p.id]);
    if (!E.on) { E.on = true; spawnEnemyFar(); AU.tone(880, 1.2, 0.12); AU.tone(1320, 1.4, 0.06); await sayP([{ who: '', text: 'Um sino. Bem baixinho. Vindo de dentro da casa.' }, { who: '???', text: 'Olha o churros...' }]); }
    await checkOpen();
  } else if (it.t === 'giant') {
    if (S.paints.has('I')) await showDoc('O primeiro', 'Na plaquinha dourada: "O PRIMEIRO QUE RESPONDEU QUANDO ELE CHAMOU".', IMG_SRC.gigante);
    else { await enterPainting({ id: 'I', img: 'gigante' }); return; }
  } else if (it.t === 'deco') {
    if (S.paints.has(it.d.mini)) await showDoc(it.d.title, 'Você já entrou nesse quadro.', IMG_SRC[it.d.img]);
    else { await enterPainting({ id: it.d.mini, img: it.d.img }); return; }
  } else if (it.t === 'door') {
    if (S.open) { G.controls = true; return; }
    const fc = 5 - S.posters.size, fd = 5 - S.docs.size, parts = []; if (fc) parts.push(`${fc} cartaz${fc === 1 ? '' : 'es'}`); if (fd) parts.push(`${fd} documento${fd === 1 ? '' : 's'}`);
    AU.locked(); await sayP([{ who: '', text: `A porta da frente está trancada e pregada com tábuas. Faltam ${parts.join(' e ')}.` }]);
  } else if (it.t === 'paint') {
    if (S.paints.has(it.p.id)) await showDoc(it.p.title, 'Você já entrou nesse quadro.', IMG_SRC[it.p.img]);
    else { await enterPainting(it.p); return; }
  }
  G.controls = true;
}
async function enterPainting(p) {
  AU.static(0.5, 0.3); $('#flash').style.opacity = 0.7; setTimeout(() => $('#flash').style.opacity = 0, 120);
  const saveOn = E.on; E.hidden = true; AU.mix(0, 0);
  G.mode = 'mini'; document.body.classList.add('mg'); resetStick(); AU.lullaby(true);
  await MINI.run(p.id);
  AU.lullaby(false); document.body.classList.remove('mg'); G.mode = 'play'; resetStick();
  S.paints.add(p.id); E.hidden = false;
  // o inimigo não aparece colado em você ao sair do quadro
  if (saveOn && Math.hypot(E.x - P.x, E.y - P.y) < 5) spawnEnemyFar();
  P.inv = 2; hudUpdate(); G.controls = true;
}

/* ---------- HUD / fluxo ---------- */
function hudUpdate() {
  $('#cnt').textContent = `CARTAZES ${S.posters.size}/5 · DOCUMENTOS ${S.docs.size}/5`;
  const rem = POSTERS.filter(p => !S.posters.has(p.id)).concat(DOCS.filter(d => !S.docs.has(d.id))), up = rem.filter(p => p.f === 1).length, down = rem.length - up;
  $('#obj').textContent = S.open ? (P.f === 1 ? 'Desça e saia pela porta da frente!' : 'Saia pela porta da frente!') : (S.posters.size + S.docs.size) === 0 ? 'Leia o bilhete na mesa' : (P.f === 0 && !down) ? 'O que falta está lá em cima' : (P.f === 1 && !up) ? 'O que falta está lá embaixo' : 'Encontre os cartazes e os documentos (a casa tem dois andares)';
}
async function jumpscare() {
  if (G.mode !== 'play') return;
  G.mode = 'dead'; G.controls = false; resetStick(); AU.mix(0, 0); S.deaths++;
  if (document.pointerLockElement) document.exitPointerLock();
  $('#jump').classList.add('show'); AU.jump(); if (navigator.vibrate) navigator.vibrate([300, 60, 400, 60, 300]);
  await wait(1700);
  $('#jump').classList.remove('show');
  $('#overP').textContent = `Cartazes: ${S.posters.size}/5 · Documentos: ${S.docs.size}/5. Você mantém o que já pegou.`;
  $('#over').classList.add('show'); document.body.classList.remove('play');
}
function respawn() {
  $('#over').classList.remove('show'); document.body.classList.add('play');
  setFloor(0); [P.x, P.y] = SPAWN_P; P.a = -Math.PI / 2; P.inv = 4; P.pitch = 0; spawnEnemyFar(); staticAmt = 0;
  G.mode = 'play'; G.controls = true; hudUpdate();
}
function win() {
  if (G.mode !== 'play') return;
  G.mode = 'won'; G.controls = false; AU.mix(0, 0); resetStick(); if (document.pointerLockElement) document.exitPointerLock();
  document.body.classList.remove('play');
  (async () => {
    const it = $('#intro'), t = $('#introT'); it.classList.add('show');
    for (const line of ['Você sai pela porta da frente com os cartazes e os papéis.', 'Lá de dentro, alguém grita seu nome.\nCom a voz do seu pai.', 'Você não responde.']) { t.style.opacity = 0; await wait(500); t.textContent = line; t.style.opacity = 1; await wait(2600); }
    it.classList.remove('show');
    $('#winT').textContent = 'Você saiu.';
    $('#winP').textContent = `Histórias descobertas nos quadros: ${S.paints.size}/6.` + (S.paints.size === 6 ? '\nAgora você sabe quem ele era.' : '\nOs quadros guardam o que aconteceu nesta casa.') + (S.deaths ? `\nVezes que ele te pegou: ${S.deaths}.` : '');
    $('#win').classList.add('show'); try { localStorage.setItem('requiem_fim', '1'); } catch (e) {}
  })();
}
async function startGame() {
  $('#title').classList.remove('show');
  const it = $('#intro'), t = $('#introT'); it.classList.add('show');
  AU.init();
  for (const line of ['2026. Rua de trás da Hex Codex.', 'A casa da família Versátil.\nAbandonada desde 2000.', 'Dizem que, de noite, alguém lá dentro\nchama as pessoas pelo nome.', 'Pegue os 5 cartazes e os 5 documentos.\nSaia pela porta da frente.\nE se ouvir seu nome… não responda.']) { t.style.opacity = 0; await wait(450); t.textContent = line; t.style.opacity = 1; await wait(line.length > 60 ? 3400 : 2400); }
  it.classList.remove('show');
  S.posters.clear(); S.docs.clear(); S.paints.clear(); S.open = false; S.deaths = 0; E.on = false; E.hidden = false;
  bakeFaces();
  setFloor(0); [P.x, P.y] = SPAWN_P; P.a = -Math.PI / 2; P.inv = 0; P.pitch = 0;
  G.mode = 'play'; document.body.classList.add('play'); if (IS_TOUCH) document.body.classList.add('hint'); hudUpdate();
  await sayP([{ who: 'Reche', text: 'Que quadro é esse...' }, { who: 'Reche', text: 'Tem um bilhete ali na mesa.' }]);
  G.controls = true;
  setTimeout(() => { if (!E.on && G.mode === 'play') { E.on = true; spawnEnemyFar(); AU.tone(880, 1.2, 0.1); } }, 60000);
}

/* ---------- menu ---------- */
let fsNext = null;
document.addEventListener('click', e => {
  const b = e.target.closest('[data-a]'); if (!b) return; AU.init(); AU.tone(500, 0.05, 0.05, 'square');
  const a = b.dataset.a;
  if (a === 'play') { const d = document.documentElement, can = !!(d.requestFullscreen || d.webkitRequestFullscreen) && document.fullscreenEnabled !== false; if (can && !document.fullscreenElement) { $('#fsAsk').classList.add('show'); fsNext = startGame; } else startGame(); }
  if (a === 'fsY') { const d = document.documentElement; try { const r = (d.requestFullscreen || d.webkitRequestFullscreen).call(d); r && r.catch && r.catch(() => {}); } catch (er) {} $('#fsAsk').classList.remove('show'); fsNext && fsNext(); }
  if (a === 'fsN') { $('#fsAsk').classList.remove('show'); fsNext && fsNext(); }
  if (a === 'how') $('#how').classList.add('show');
  if (a === 'howX') $('#how').classList.remove('show');
  if (a === 'resume') pause(false);
  if (a === 'retry') respawn();
  if (a === 'again') { $('#win').classList.remove('show'); startGame(); }
});

/* ---------- loop ---------- */
let last = performance.now(), MINI = null;
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  try {
    if (G.paused) return;
    G.t += dt;
    if (G.mode === 'play') {
      if (G.controls && !G.dialog && !G.ui) updatePlayer(dt);
      if (P.inv > 0) P.inv -= dt;
      if (!G.dialog && !G.ui) updateEnemy(dt); else if (G.reading) AU.mix(0, 0); else if (!E.on || E.f !== P.f) AU.mix(0);
      updateAim(); render();
    } else if (G.mode === 'mini') { MINI && MINI.frame(dt); }
    else if (G.mode === 'dead' || G.mode === 'title') { /* nada */ }
  } catch (err) { console.error(err); }
}
function applyGrow() {
  POSTERS.forEach(p => { p.key = NK(p.key); }); PAINTS.forEach(p => { p.key = NK(p.key); }); DECOS.forEach(d => { d.key = NK(d.key); });
  DOCS.forEach(d => { [d.x, d.y] = NP(d.f, d.x, d.y); });
  SPAWNS.forEach((list, f) => list.forEach(sp => { const [x, y] = NP(f, sp[0], sp[1]); sp[0] = x; sp[1] = y; }));
  ARRIVE.forEach((a, f) => { const [x, y] = NP(f, a[0], a[1]); a[0] = x; a[1] = y; });
}
(async () => { applyGrow(); resize(); await loadAll(); bakeFaces(); setupSprites(); requestAnimationFrame(frame); })();
