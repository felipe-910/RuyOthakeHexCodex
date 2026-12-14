'use strict';
/* =====================================================================
   REQUIEM DO CHURRO — DLC de Ruy Othake Project IV: Hex Codex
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
const P = { x: 10.5, y: 4.3, a: -Math.PI / 2, bob: 0, moving: false, inv: 0 };
const S = { posters: new Set(), paints: new Set(), started: false, deaths: 0, open: false };

/* ---------- mapa da casa (22 x 16) ---------- */
const MAP = [
  '######################',
  '#.....#.......#......#',
  '#.....#.......#......#',
  '#.....#.......#......#',
  '#.....#.......#......#',
  '#.....#.......#......#',
  '###.######.#######.###',
  '#....................#',
  '#....................#',
  '####.#####.####.###.##',
  '#.......#...#....#...#',
  '#.......#...#....#...#',
  '#.......#...#....#...#',
  '#.......#...#....#...#',
  '#.......#...#....#...#',
  '##############D#######',
];
const MW = MAP[0].length, MH = MAP.length;
const cellAt = (x, y) => (x < 0 || y < 0 || x >= MW || y >= MH) ? '#' : MAP[y][x];
const solid = (x, y) => { const c = cellAt(x, y); return c === '#' || (c === 'D' && !S.open); };
function roomOf(x, y) {
  if (y >= 1 && y <= 5) return x <= 5 ? 'junior' : x <= 13 ? 'sala' : 'pais';
  if (y >= 7 && y <= 8) return 'corr';
  if (y >= 10 && y <= 14) return x <= 7 ? 'coz' : x <= 11 ? 'ban' : x <= 16 ? 'hall' : 'esc';
  return 'hall';
}
const ROOM_NAME = { junior: 'quarto do Júnior', sala: 'sala', pais: 'quarto do casal', corr: 'corredor', coz: 'cozinha', ban: 'banheiro', hall: 'entrada', esc: 'escritório' };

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
  d1: 'img/nicolau.jpg', d2: 'img/nathan.jpg', d3: 'img/quadro3.jpg',
};
function loadAll() { return Promise.all(Object.entries(IMG_SRC).map(([k, s]) => new Promise(ok => { const i = new Image(); i.onload = () => { IMG[k] = i; ok(); }; i.onerror = () => { IMG[k] = null; ok(); }; i.src = s; }))); }

/* ---------- paredes especiais (face = célula,lado) ---------- */
// lados: W (face oeste da célula-parede, vista de quem está a oeste), E, N, S
const FACES = {};      // chave -> textura
const INTER = {};      // chave -> interação
const BASE = {};
const POSTERS = [
  { id: 1, key: '3,0,S', room: 'junior' }, { id: 2, key: '21,3,W', room: 'pais' }, { id: 3, key: '0,12,E', room: 'coz' },
  { id: 4, key: '19,15,N', room: 'esc' }, { id: 5, key: '12,11,W', room: 'ban' },
];
const PAINTS = [
  { id: 'A', key: '6,3,E', img: 'pa', room: 'sala', title: 'A família' },
  { id: 'B', key: '14,3,W', img: 'pb', room: 'sala', title: 'A noite em que ele não voltou' },
  { id: 'C', key: '13,6,S', img: 'pc', room: 'corr', title: 'A volta' },
  { id: 'D', key: '12,13,E', img: 'pd', room: 'hall', title: 'O réquiem' },
];
const DECOS = [
  { key: '6,2,W', img: 'd1', room: 'junior', text: 'Um retrato antigo. Alguém escreveu atrás, a lápis: "o moço do prédio, 1998".' },
  { key: '17,0,S', img: 'd2', room: 'pais', text: 'Um retrato. Os olhos foram riscados com caneta, com muita força.' },
  { key: '21,12,W', img: 'd3', room: 'esc', text: 'Um retrato torto na parede. Embaixo, um bilhete: "ele chamou esse também".' },
];
function bakeFaces() {
  BASE.junior = wallpaper('#5a6a7a', '#4a5a6a', '#7a8aa0'); BASE.sala = wallpaper('#4a5a3a', '#3e4e30', '#8a8a4a');
  BASE.pais = wallpaper('#6a3a3a', '#5a2e2e', '#a06a5a'); BASE.corr = woodPanel(); BASE.coz = tiles('#b8b8a8', '#9a9a8a', 16);
  BASE.ban = tiles('#c8d0d0', '#b0baba', 21); BASE.hall = woodPanel(); BASE.esc = brick();
  for (const k in BASE) TEX['w_' + k] = toTex(BASE[k]);
  TEX.floor = toTex(floorWood()); TEX.tileF = toTex(tiles('#5a5a50', '#4a4a42', 16)); TEX.ceil = toTex(ceiling());
  TEX.doorC = toTex(doorTex(false)); TEX.doorO = toTex(doorTex(true));
  // quadro gigante (3 células)
  const gi = IMG.gigante;
  for (let i = 0; i < 3; i++) {
    const key = `${9 + i},0,S`, opt = { w: 256, h: 256, src: gi ? [i * 256, 0, 256, 256] : null, frameCol: '#2a1a0c' };
    const c = decal(BASE.sala, gi, [i === 0 ? 24 : 0, 30, i === 1 ? 256 : 232, 196], opt);
    const g = c.getContext('2d'); g.fillStyle = '#2a1a0c';
    g.fillRect(0, 22, 256, 8); g.fillRect(0, 226, 256, 8); if (i === 0) g.fillRect(16, 22, 8, 212); if (i === 2) g.fillRect(232, 22, 8, 212);
    if (i === 1) { g.fillStyle = '#b8964a'; g.fillRect(98, 238, 60, 12); g.fillStyle = '#2a1a0c'; g.font = 'bold 8px monospace'; g.textAlign = 'center'; g.fillText('O PRIMEIRO', 128, 247); }
    FACES[key] = toTex(c); INTER[key] = { t: 'giant' };
  }
  POSTERS.forEach(p => bakePoster(p));
  PAINTS.forEach(p => { FACES[p.key] = toTex(decal(BASE[p.room], IMG[p.img], [30, 20, 68, 78], { fit: 1, frame: 7, frameCol: '#6a4a1a', old: 1 })); INTER[p.key] = { t: 'paint', p }; });
  DECOS.forEach(d => { FACES[d.key] = toTex(decal(BASE[d.room], IMG[d.img], [40, 26, 48, 56], { fit: 1, frame: 5, frameCol: '#2a1a10', old: 1 })); INTER[d.key] = { t: 'deco', d }; });
  FACES['14,15,N'] = TEX.doorC; INTER['14,15,N'] = { t: 'door' };
}
function bakePoster(p) {
  const got = S.posters.has(p.id), img = IMG['c' + p.id];
  FACES[p.key] = toTex(got ? decal(BASE[p.room], null, [40, 26, 48, 64], { torn: 1 }) : decal(BASE[p.room], img, [36, 16, 56, 75]));
  if (got) delete INTER[p.key]; else INTER[p.key] = { t: 'poster', p };
}

/* ---------- sprites (enfeites) ---------- */
function spriteCart() { const c = mkCanvas(64, 64), g = c.getContext('2d'); g.fillStyle = '#7a1a14'; g.fillRect(8, 22, 48, 30); for (let i = 0; i < 6; i++) { g.fillStyle = '#e8dcc0'; g.fillRect(10 + i * 8, 24, 4, 12); } g.fillStyle = '#c8a040'; g.fillRect(8, 38, 48, 3); g.fillStyle = '#111'; g.beginPath(); g.arc(18, 56, 6, 0, 7); g.arc(46, 56, 6, 0, 7); g.fill(); g.fillStyle = '#555'; g.fillRect(31, 2, 2, 20); g.fillStyle = '#8a2a20'; g.beginPath(); g.moveTo(10, 8); g.lineTo(54, 8); g.lineTo(32, 0); g.fill(); g.font = 'bold 7px monospace'; g.fillStyle = '#e8c46a'; g.textAlign = 'center'; g.fillText('CHURROS', 32, 50); return c; }
function spritePiano() { const c = mkCanvas(64, 64), g = c.getContext('2d'); g.fillStyle = '#120c08'; g.fillRect(4, 10, 56, 44); g.fillStyle = '#241a12'; g.fillRect(6, 12, 52, 14); g.fillStyle = '#ddd'; g.fillRect(6, 30, 52, 6); g.fillStyle = '#111'; for (let i = 0; i < 12; i++) g.fillRect(9 + i * 4, 30, 2, 4); g.fillStyle = '#120c08'; g.fillRect(8, 54, 4, 10); g.fillRect(52, 54, 4, 10); g.fillStyle = '#d8d0b8'; g.fillRect(22, 14, 18, 10); return c; }
function spriteChair() { const c = mkCanvas(64, 64), g = c.getContext('2d'); g.strokeStyle = '#3a2412'; g.lineWidth = 4; g.beginPath(); g.moveTo(16, 6); g.lineTo(18, 40); g.lineTo(46, 40); g.lineTo(44, 6); g.moveTo(18, 40); g.lineTo(14, 60); g.moveTo(46, 40); g.lineTo(50, 60); g.moveTo(10, 58); g.quadraticCurveTo(32, 66, 54, 58); g.stroke(); for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(20 + i * 8, 8); g.lineTo(21 + i * 8, 38); g.stroke(); } return c; }
function spriteBed() { const c = mkCanvas(64, 64), g = c.getContext('2d'); g.fillStyle = '#3a2412'; g.fillRect(2, 20, 6, 44); g.fillRect(56, 34, 6, 30); g.fillStyle = '#8a8a9a'; g.fillRect(4, 38, 56, 16); g.fillStyle = '#c8c8d0'; g.fillRect(8, 34, 16, 8); g.fillStyle = '#3a4a7a'; g.fillRect(24, 36, 36, 18); return c; }
const SPR = [];
function setupSprites() {
  TEX.cart = toTex(spriteCart()); TEX.piano = toTex(spritePiano()); TEX.chair = toTex(spriteChair()); TEX.bed = toTex(spriteBed());
  TEX.enemy = IMG.inimigo ? toTex((() => { const c = mkCanvas(IMG.inimigo.width, IMG.inimigo.height); c.getContext('2d').drawImage(IMG.inimigo, 0, 0); return c; })()) : null;
  SPR.length = 0;
  SPR.push({ x: 3.0, y: 11.6, tex: TEX.cart, h: 0.62, r: 0.35 }, { x: 7.6, y: 1.5, tex: TEX.piano, h: 0.7, r: 0.4 }, { x: 12.4, y: 1.8, tex: TEX.chair, h: 0.62, r: 0.3 },
    { x: 1.6, y: 4.5, tex: TEX.bed, h: 0.55, r: 0.4 }, { x: 19.8, y: 1.6, tex: TEX.bed, h: 0.55, r: 0.4 }, { x: 15.6, y: 13.4, tex: TEX.chair, h: 0.62, r: 0.3 });
}

/* ---------- renderizador ---------- */
const cv = $('#view'), ctx = cv.getContext('2d');
let RW = 320, RH = 200, off, octx, idata, buf, zbuf, flashMap, K = 1, PLANE = 0.66;
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(v => (v - 7.5) * 1.6);
function resize() {
  const w = innerWidth, h = innerHeight;
  cv.width = Math.round(w * DPR); cv.height = Math.round(h * DPR);
  const asp = w / h;
  if (asp >= 1) { RH = 200; RW = Math.round(RH * asp); const vf = 62 * Math.PI / 180; K = (RH / 2) / Math.tan(vf / 2); PLANE = Math.tan(vf / 2) * asp; }
  else { RW = 150; RH = Math.round(RW / asp); const hf = 68 * Math.PI / 180; PLANE = Math.tan(hf / 2); K = (RW / 2) / PLANE; }
  RW = clamp(RW, 100, 440); RH = clamp(RH, 120, 340);
  off = mkCanvas(RW, RH); octx = off.getContext('2d'); idata = octx.createImageData(RW, RH); buf = new Uint32Array(idata.data.buffer); zbuf = new Float32Array(RW);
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
  const hr = RH / 2 | 0;
  // chão e teto
  const r0x = dx - plx, r0y = dy - ply, r1x = dx + plx, r1y = dy + ply;
  for (let y = hr + 1; y < RH; y++) {
    const rowD = (0.5 * K) / (y - RH / 2);
    const sx = rowD * (r1x - r0x) / RW, sy = rowD * (r1y - r0y) / RW;
    let fx = P.x + rowD * r0x, fy = P.y + rowD * r0y;
    const yc = RH - 1 - y, rowF = y * RW, rowC = yc * RW;
    for (let x = 0; x < RW; x++) {
      const cx = fx | 0, cy = fy | 0;
      const rm = (cy >= 10 && cx <= 11 && cx >= 1 && cy <= 14 && (cx <= 7 || cx >= 9)) ? TEX.tileF : TEX.floor;
      const tx = ((fx - cx) * rm.w) & (rm.w - 1), ty = ((fy - cy) * rm.h) & (rm.h - 1);
      const tcx = ((fx - cx) * 64) & 63, tcy = ((fy - cy) * 64) & 63;
      fx += sx; fy += sy;
      const iF = rowF + x, iC = rowC + x;
      buf[iF] = shade(rm.px[ty * rm.w + tx], light(iF, rowD), iF, x, y);
      buf[iC] = shade(TEX.ceil.px[tcy * 64 + tcx], light(iC, rowD) * 0.8, iC, x, yc);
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
    const key = mx + ',' + my + ',' + face;
    let tex = FACES[key];
    if (!tex) { const ax = face === 'W' ? mx - 1 : face === 'E' ? mx + 1 : mx, ay = face === 'N' ? my - 1 : face === 'S' ? my + 1 : my; tex = TEX['w_' + roomOf(ax, ay)]; }
    if (cellAt(mx, my) === 'D' && face === 'N') tex = S.open ? TEX.doorO : TEX.doorC;
    const lh = K / perp, top = RH / 2 - lh * 0.5, y0 = Math.max(0, top | 0), y1 = Math.min(RH, (RH / 2 + lh * 0.5) | 0);
    const tx = Math.min(tex.w - 1, (u * tex.w) | 0), sideDim = side === 1 ? 0.82 : 1;
    for (let y = y0; y < y1; y++) {
      const ty = Math.min(tex.h - 1, ((y - top) / lh * tex.h) | 0), i = y * RW + x;
      buf[i] = shade(tex.px[ty * tex.w + tx], light(i, perp) * sideDim, i, x, y);
    }
  }
  // sprites
  const list = SPR.map(s => s);
  if (E.on && TEX.enemy && !E.hidden) list.push({ x: E.x, y: E.y, tex: TEX.enemy, h: 0.92, z: 0.05 + Math.sin(G.t * 9) * 0.015, enemy: 1 });
  const invDet = 1 / (plx * dy - dx * ply);
  list.forEach(s => { const rx = s.x - P.x, ry = s.y - P.y; s.d = rx * dx + ry * dy; s.cx = (rx * plx + ry * ply) / (PLANE * PLANE); });
  list.sort((a, b) => b.d - a.d);
  for (const s of list) {
    if (s.d < 0.12) continue;
    const t = s.tex, z = s.z || 0, scrX = (s.cx / s.d + 1) / 2 * RW;
    const hpx = K * s.h / s.d, wpx = hpx * t.w / t.h;
    const top = RH / 2 - K * (s.h + z - 0.5) / s.d, left = scrX - wpx / 2;
    const x0 = Math.max(0, left | 0), x1 = Math.min(RW, (left + wpx) | 0), y0 = Math.max(0, top | 0), y1 = Math.min(RH, (top + hpx) | 0);
    const jit = s.enemy ? (Math.random() - 0.5) * 1.5 : 0;
    for (let x = x0; x < x1; x++) {
      if (s.d >= zbuf[x]) continue;
      const tx = clamp(((x - left + jit) / wpx * t.w) | 0, 0, t.w - 1);
      for (let y = y0; y < y1; y++) {
        const ty = ((y - top) / hpx * t.h) | 0, c = t.px[ty * t.w + tx];
        if ((c >>> 24) < 140) continue;
        const i = y * RW + x; let l = light(i, s.d); if (s.enemy) l = Math.max(l, 0.16) * 1.1;
        buf[i] = shade(c, l, i, x, y);
      }
    }
  }
  // estática
  if (staticAmt > 0.02) { const n = (RW * RH * staticAmt * 0.25) | 0; for (let k = 0; k < n; k++) { const i = (Math.random() * RW * RH) | 0, v = (Math.random() * 200) | 0; buf[i] = 0xff000000 | (v << 16) | (v << 8) | v; } }
  octx.putImageData(idata, 0, 0);
  ctx.imageSmoothingEnabled = false;
  const bob = Math.sin(P.bob) * 1.6 * cv.height / RH;
  ctx.fillStyle = '#000'; ctx.fillRect(0, 0, cv.width, cv.height);
  ctx.drawImage(off, 0, bob, cv.width, cv.height);
  if (staticAmt > 0.3) { ctx.fillStyle = `rgba(120,0,0,${(staticAmt - 0.3) * 0.25})`; ctx.fillRect(0, 0, cv.width, cv.height); }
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
  return { key: mx + ',' + my + ',' + face, d: perp };
}

/* ---------- áudio ---------- */
const AU = {
  ctx: null, master: null, bufs: {},
  init() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    const C = window.AudioContext || window.webkitAudioContext; if (!C) return;
    this.ctx = new C(); this.master = this.ctx.createGain(); this.master.gain.value = 0.9; this.master.connect(this.ctx.destination);
    const nb = this.ctx.createBuffer(1, this.ctx.sampleRate * 2, this.ctx.sampleRate), d = nb.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; this.noise = nb;
    fetch('dlc/audio/jumpscare.mp3').then(r => r.arrayBuffer()).then(b => this.ctx.decodeAudioData(b)).then(b => { this.bufs.jump = b; }).catch(() => {});
    // perto: elemento de mídia (arquivo longo) com volume controlado
    this.near = new Audio('dlc/audio/perto.mp3'); this.near.loop = true; this.near.crossOrigin = 'anonymous';
    try { const src = this.ctx.createMediaElementSource(this.near); this.nearG = this.ctx.createGain(); this.nearG.gain.value = 0; src.connect(this.nearG).connect(this.master); } catch (e) { this.nearG = null; }
    this.lull = new Audio('audio/ninar.mp3'); this.lull.loop = true;
    try { const src = this.ctx.createMediaElementSource(this.lull); this.lullG = this.ctx.createGain(); this.lullG.gain.value = 0; src.connect(this.lullG).connect(this.master); } catch (e) { this.lullG = null; }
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
  jump() { const c = this.ctx; if (!c) return; if (this.bufs.jump) { const s = c.createBufferSource(); s.buffer = this.bufs.jump; const g = c.createGain(); g.gain.value = 1.6; s.connect(g).connect(c.destination); s.start(); } this.burst(1.6, 'lowpass', 3000, 0.9); this.tone(80, 1.2, 0.8, 'sawtooth'); },
  setNear(v) { if (!this.ctx) return; if (this.nearG) { this.nearG.gain.setTargetAtTime(v, this.ctx.currentTime, 0.25); } else this.near.volume = clamp(v, 0, 1); if (v > 0.01 && this.near.paused) this.near.play().catch(() => {}); },
  lullaby(on) { if (!this.lull) return; if (on) { this.lull.currentTime = 0; this.lull.play().catch(() => {}); if (this.lullG) this.lullG.gain.setTargetAtTime(0.5, this.ctx.currentTime, 0.4); } else if (this.lullG) { this.lullG.gain.setTargetAtTime(0, this.ctx.currentTime, 0.4); setTimeout(() => this.lull.pause(), 1500); } else this.lull.pause(); },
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
  if (e.target.closest('button,a,.card,#dlg')) return;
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
  else if (e.pointerId === lookId && G.mode === 'play' && !document.pointerLockElement) { const dx = e.clientX - lastLook[0]; lastLook = [e.clientX, e.clientY]; if (G.controls) P.a += dx * (e.pointerType === 'mouse' ? 0.006 : 0.0075); }
});
const endPtr = e => { if (e.pointerId === stickId) resetStick(); if (e.pointerId === lookId) lookId = null; };
addEventListener('pointerup', endPtr); addEventListener('pointercancel', endPtr);
function tryLock() { if (IS_TOUCH || document.pointerLockElement) return; try { const r = cv.requestPointerLock && cv.requestPointerLock(); if (r && r.catch) r.catch(() => {}); } catch (e) {} }
addEventListener('mousemove', e => { if (document.pointerLockElement === cv && G.mode === 'play' && G.controls) P.a += e.movementX * 0.0026; });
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
const E = { on: false, x: 19.5, y: 12.5, path: [], pt: 0, hidden: false, spd: 1.5 };
const SPAWNS = [[19.5, 12.5], [3, 3], [18, 3], [4, 12], [10.5, 12], [2, 8]];
function los(ax, ay, bx, by) { const d = Math.hypot(bx - ax, by - ay), n = Math.ceil(d / 0.15); for (let i = 1; i < n; i++) { const t = i / n; if (solid((ax + (bx - ax) * t) | 0, (ay + (by - ay) * t) | 0)) return false; } return true; }
function bfs(sx, sy, tx, ty) {
  const W = MW, prev = new Int32Array(MW * MH).fill(-1), q = [sy * W + sx]; prev[sy * W + sx] = sy * W + sx;
  while (q.length) { const c = q.shift(); if (c === ty * W + tx) break; const cx = c % W, cy = (c / W) | 0; for (const [ax, ay] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = cx + ax, ny = cy + ay; if (solid(nx, ny) || cellAt(nx, ny) === 'D') continue; const ni = ny * W + nx; if (prev[ni] !== -1) continue; prev[ni] = c; q.push(ni); } }
  if (prev[ty * W + tx] === -1) return [];
  const path = []; let c = ty * W + tx; while (c !== sy * W + sx) { path.unshift([c % W + 0.5, ((c / W) | 0) + 0.5]); c = prev[c]; } return path;
}
function spawnEnemyFar() {
  let best = SPAWNS[0], bd = -1;
  for (const s of SPAWNS) { const d = Math.hypot(s[0] - P.x, s[1] - P.y); if (d > bd) { bd = d; best = s; } }
  E.x = best[0]; E.y = best[1]; E.path = []; E.pt = 0;
}
function updateEnemy(dt) {
  if (!E.on) { AU.setNear(0); staticAmt = Math.max(0, staticAmt - dt); flick = 1; return; }
  E.spd = Math.min(2.25, 1.45 + S.posters.size * 0.17);
  const d = Math.hypot(P.x - E.x, P.y - E.y), see = los(E.x, E.y, P.x, P.y);
  let tx, ty;
  if (see) { tx = P.x; ty = P.y; E.path = []; }
  else { E.pt -= dt; if (E.pt <= 0 || !E.path.length) { E.pt = 0.35; E.path = bfs(E.x | 0, E.y | 0, P.x | 0, P.y | 0); } if (E.path.length) { [tx, ty] = E.path[0]; if (Math.hypot(tx - E.x, ty - E.y) < 0.15) { E.path.shift(); if (E.path.length) [tx, ty] = E.path[0]; } } }
  if (tx != null) { const ang = Math.atan2(ty - E.y, tx - E.x), sp = E.spd * dt; const nx = E.x + Math.cos(ang) * sp, ny = E.y + Math.sin(ang) * sp; if (!solid(nx | 0, E.y | 0)) E.x = nx; if (!solid(E.x | 0, ny | 0)) E.y = ny; }
  // áudio e tensão
  const near = clamp(1 - (d - 1) / 8, 0, 1);
  AU.setNear(Math.pow(near, 1.3) * 1.1);
  staticAmt += ((see && d < 7 ? clamp(1 - d / 7, 0, 1) * 0.9 : near * 0.25) - staticAmt) * Math.min(1, dt * 3);
  flick = see && d < 5 ? (Math.random() < 0.15 ? 0.35 : 1) : 1;
  if (d < 0.5 && P.inv <= 0) jumpscare();
}

/* ---------- jogador ---------- */
function blockedAt(x, y) { const r = 0.22; if (solid((x - r) | 0, (y - r) | 0) || solid((x + r) | 0, (y - r) | 0) || solid((x - r) | 0, (y + r) | 0) || solid((x + r) | 0, (y + r) | 0)) return true; return SPR.some(s => s.r && Math.hypot(s.x - x, s.y - y) < s.r + 0.18); }
let stepT = 0;
function updatePlayer(dt) {
  keyAxis();
  const k = input.keys;
  if (k.arrowleft && !MINI_ON()) P.a -= 2.4 * dt; if (k.arrowright && !MINI_ON()) P.a += 2.4 * dt;
  let mf = -(input.jy || 0) - input.ky, ms = (input.jx || 0) + ((k.d ? 1 : 0) - (k.a ? 1 : 0));
  const m = Math.hypot(mf, ms); if (m > 1) { mf /= m; ms /= m; }
  P.moving = m > 0.12;
  if (!P.moving) return;
  const sp = 2.35 * dt, dx = Math.cos(P.a), dy = Math.sin(P.a);
  const vx = (dx * mf - dy * ms) * sp, vy = (dy * mf + dx * ms) * sp;
  if (!blockedAt(P.x + vx, P.y)) P.x += vx; if (!blockedAt(P.x, P.y + vy)) P.y += vy;
  P.bob += dt * 9 * Math.min(1, m); stepT -= dt * Math.min(1, m); if (stepT <= 0) { stepT = 0.42; AU.step(); }
  if (S.open && P.y > 15.05) win();
}

/* ---------- interação ---------- */
let AIM = null;
function updateAim() {
  const a = aimFace(); AIM = null;
  const it = INTER[a.key];
  if (it && a.d < 1.7) AIM = { ...it, key: a.key };
  const label = !AIM ? '' : AIM.t === 'poster' ? 'Pegar cartaz' : AIM.t === 'paint' ? 'Examinar quadro' : AIM.t === 'door' ? (S.open ? 'Sair' : 'Porta') : 'Examinar';
  const pr = $('#prompt'), ab = $('#actB');
  if (label && G.controls) { if (IS_TOUCH) { ab.textContent = label.split(' ')[0]; ab.classList.add('show'); pr.classList.remove('show'); } else { pr.textContent = '[E] ' + label; pr.classList.add('show'); } }
  else { ab.classList.remove('show'); pr.classList.remove('show'); }
}
async function interact() {
  if (!AIM) return;
  const it = AIM; G.controls = false; resetStick(); $('#actB').classList.remove('show');
  if (it.t === 'poster') {
    S.posters.add(it.p.id); bakePoster(it.p); AU.pickup(); AU.burst(0.3, 'highpass', 1800, 0.25);
    hudUpdate();
    await showDoc(`Cartaz ${S.posters.size} de 5`, S.posters.size === 1 ? 'Você arranca o cartaz da parede.\n\nEm algum lugar da casa, um sino toca.' : 'Você arranca o cartaz da parede.', IMG_SRC['c' + it.p.id]);
    if (!E.on) { E.on = true; spawnEnemyFar(); AU.tone(880, 1.2, 0.12); AU.tone(1320, 1.4, 0.06); await sayP([{ who: '', text: 'Um sino. Bem baixinho. Vindo de dentro da casa.' }, { who: '???', text: 'Olha o churros...' }]); }
    if (S.posters.size === 5) { S.open = true; hudUpdate(); AU.thud(); await sayP([{ who: '', text: 'Lá na entrada, a porta da frente range e se abre sozinha.' }, { who: '???', text: 'Ó RECHEEE... não vai embora, não...' }]); }
  } else if (it.t === 'giant') {
    await showDoc('O primeiro', 'Um quadro enorme, ocupando a parede inteira.\n\nNa plaquinha dourada: "O PRIMEIRO QUE RESPONDEU QUANDO ELE CHAMOU".', IMG_SRC.gigante);
  } else if (it.t === 'deco') {
    await showDoc('Retrato', it.d.text, IMG_SRC[it.d.img]);
  } else if (it.t === 'door') {
    if (S.open) { G.controls = true; return; }
    AU.locked(); await sayP([{ who: '', text: `A porta da frente está trancada e pregada com tábuas. Faltam ${5 - S.posters.size} cartaz${5 - S.posters.size === 1 ? '' : 'es'}.` }]);
  } else if (it.t === 'paint') {
    if (S.paints.has(it.p.id)) await showDoc(it.p.title, 'Você já entrou nesse quadro.', IMG_SRC[it.p.img]);
    else { await enterPainting(it.p); return; }
  }
  G.controls = true;
}
async function enterPainting(p) {
  AU.static(0.5, 0.3); $('#flash').style.opacity = 0.7; setTimeout(() => $('#flash').style.opacity = 0, 120);
  const saveOn = E.on; E.hidden = true; AU.setNear(0);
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
  $('#cnt').textContent = `CARTAZES ${S.posters.size}/5`;
  $('#obj').textContent = S.open ? 'Saia pela porta da frente!' : S.posters.size === 0 ? 'Encontre os cartazes de desaparecido' : 'Encontre os outros cartazes';
}
async function jumpscare() {
  if (G.mode !== 'play') return;
  G.mode = 'dead'; G.controls = false; resetStick(); AU.setNear(0); S.deaths++;
  if (document.pointerLockElement) document.exitPointerLock();
  $('#jump').classList.add('show'); AU.jump(); if (navigator.vibrate) navigator.vibrate([300, 60, 400, 60, 300]);
  await wait(1700);
  $('#jump').classList.remove('show');
  $('#overP').textContent = `Cartazes: ${S.posters.size}/5. Você mantém os que já pegou.`;
  $('#over').classList.add('show'); document.body.classList.remove('play');
}
function respawn() {
  $('#over').classList.remove('show'); document.body.classList.add('play');
  P.x = 10.5; P.y = 3.1; P.a = -Math.PI / 2; P.inv = 4; spawnEnemyFar(); staticAmt = 0;
  G.mode = 'play'; G.controls = true; hudUpdate();
}
function win() {
  if (G.mode !== 'play') return;
  G.mode = 'won'; G.controls = false; AU.setNear(0); resetStick(); if (document.pointerLockElement) document.exitPointerLock();
  document.body.classList.remove('play');
  (async () => {
    const it = $('#intro'), t = $('#introT'); it.classList.add('show');
    for (const line of ['Você sai pela porta da frente com os cinco cartazes.', 'Lá de dentro, alguém grita seu nome.\nCom a voz do seu pai.', 'Você não responde.']) { t.style.opacity = 0; await wait(500); t.textContent = line; t.style.opacity = 1; await wait(2600); }
    it.classList.remove('show');
    $('#winT').textContent = 'Você saiu.';
    $('#winP').textContent = `Histórias descobertas nos quadros: ${S.paints.size}/4.` + (S.paints.size === 4 ? '\nAgora você sabe quem ele era.' : '\nOs quadros guardam o que aconteceu nesta casa.') + (S.deaths ? `\nVezes que ele te pegou: ${S.deaths}.` : '');
    $('#win').classList.add('show'); try { localStorage.setItem('requiem_fim', '1'); } catch (e) {}
  })();
}
async function startGame() {
  $('#title').classList.remove('show');
  const it = $('#intro'), t = $('#introT'); it.classList.add('show');
  AU.init();
  for (const line of ['2026. Rua de trás da Hex Codex.', 'A casa da família Versátil.\nAbandonada desde 2000.', 'Dizem que, de noite, alguém lá dentro\nchama as pessoas pelo nome.', 'Pegue os 5 cartazes.\nSaia pela porta da frente.\nE se ouvir seu nome… não responda.']) { t.style.opacity = 0; await wait(450); t.textContent = line; t.style.opacity = 1; await wait(line.length > 60 ? 3400 : 2400); }
  it.classList.remove('show');
  S.posters.clear(); S.paints.clear(); S.open = false; S.deaths = 0; E.on = false; E.hidden = false;
  bakeFaces();
  P.x = 10.5; P.y = 3.1; P.a = -Math.PI / 2; P.inv = 0;
  G.mode = 'play'; document.body.classList.add('play'); if (IS_TOUCH) document.body.classList.add('hint'); hudUpdate();
  await sayP([{ who: 'Reche', text: 'Que quadro é esse...' }, { who: 'Reche', text: 'Os cartazes de desaparecido. Se eu levar eles, alguém vai lembrar dessas pessoas.' }]);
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
      if (!G.dialog && !G.ui) updateEnemy(dt); else AU.setNear(0.15);
      updateAim(); render();
    } else if (G.mode === 'mini') { MINI && MINI.frame(dt); }
    else if (G.mode === 'dead' || G.mode === 'title') { /* nada */ }
  } catch (err) { console.error(err); }
}
(async () => { resize(); await loadAll(); bakeFaces(); setupSprites(); requestAnimationFrame(frame); })();
