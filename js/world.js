'use strict';
/* ==========================================================
   MUNDO — mapas, desenho, colisão, luz, câmera
   ========================================================== */
let WARP = null; // ativo só durante extra(): converte coordenadas antigas -> mapa ampliado
function rect(c, x, y, w, h) { if (WARP) { x = WARP.wx(x); y = WARP.wy(y); } ctx.fillStyle = c; ctx.fillRect(x, y, w, h); }
function circ(c, x, y, r) { if (WARP) { x = WARP.wx(x); y = WARP.wy(y); } ctx.fillStyle = c; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill(); }
function picOnWall(img, x, y, w, h, frame = '#3a2a1c') {
  if (WARP) { const m = WARP; x = m.wx(x); y = m.wy(y); WARP = null; try { picOnWall(img, x, y, w, h, frame); } finally { WARP = m; } return; }
  rect(frame, x - 1.5, y - 1.5, w + 3, h + 3);
  if (ready(img)) { const ar = img.naturalWidth / img.naturalHeight; let sw = img.naturalWidth, sh = img.naturalHeight; if (w / h > ar) sh = sw * h / w; else sw = sh * w / h; ctx.drawImage(img, (img.naturalWidth - sw) / 2, (img.naturalHeight - sh) / 2, sw, sh, x, y, w, h); }
  else rect('#444', x, y, w, h);
  rect('rgba(255,240,200,.08)', x, y, w, 1);
}
function txtW(t, x, y, size, col, align = 'center') { if (WARP) { x = WARP.wx(x); y = WARP.wy(y); } ctx.font = `bold ${size}px Arial, sans-serif`; ctx.textAlign = align; ctx.fillStyle = col; ctx.fillText(t, x, y); ctx.textAlign = 'left'; }

/* ---------- pessoas ---------- */
function drawPerson(x, y, dir, o = {}) {
  const ph = o.phase || 0, mv = o.moving ? 1 : 0;
  ctx.save(); ctx.translate(x, y); ctx.scale(o.scale || 1.15, o.scale || 1.15);
  if (o.alpha != null) ctx.globalAlpha = o.alpha;
  const skin = o.skin || '#d9c7b0', hair = o.hair || '#16110d', shirt = o.shirt || '#2c3340', pants = o.pants || '#1c1f26';
  if (o.sit) {
    rect(shirt, -5, -13, 10, 9); circ(skin, 0, -17, 5);
    if (dir === 'up') circ(hair, 0, -17.5, 5.2); else { ctx.fillStyle = hair; ctx.beginPath(); ctx.arc(0, -18.5, 5.4, Math.PI, Math.PI * 2); ctx.fill(); }
    ctx.restore(); return;
  }
  const l = Math.sin(ph) * 2 * mv, bob = Math.abs(Math.sin(ph)) * 0.8 * mv;
  if (dir === 'left' || dir === 'right') { rect(pants, -3 + l, -6, 3, 6); rect(pants, 0 - l, -6, 3, 6); }
  else { rect(pants, -4, -6 - Math.max(0, l), 3, 6); rect(pants, 1, -6 - Math.max(0, -l), 3, 6); }
  ctx.translate(0, -bob);
  rect(shirt, -5, -15, 10, 10); rect('rgba(0,0,0,.15)', -5, -7, 10, 2);
  if (o.apron) { rect('#d8d2c4', -4, -14, 8, 9); rect('rgba(120,80,30,.35)', -2, -10, 3, 2); }
  if (dir === 'left' || dir === 'right') rect(shirt, -1.5 + (dir === 'left' ? -l : l) * 0.6, -14, 3, 8);
  else { rect(shirt, -7, -14 + l * 0.5, 2.5, 8); rect(shirt, 4.5, -14 - l * 0.5, 2.5, 8); }
  if (o.bag) {
    rect('#c9a66b', -5.5, -27, 11, 12); rect('#b8935a', -5.5, -27, 11, 2);
    if (dir !== 'up') { ctx.strokeStyle = '#3a2410'; ctx.lineWidth = 0.8; ctx.beginPath(); ctx.arc(0, -21, 3, 0.2, Math.PI - 0.2); ctx.stroke(); rect('#3a2410', -2.6, -24, 1.2, 1.2); rect('#3a2410', 1.4, -24, 1.2, 1.2); }
    rect('#f4f1ea', -6, -30, 12, 3); rect('#f4f1ea', -4, -32, 8, 2);
  } else {
    circ(skin, 0, -20, 5);
    if (dir === 'up') circ(hair, 0, -20.5, 5.2);
    else if (dir === 'down') {
      ctx.fillStyle = hair; ctx.beginPath(); ctx.arc(0, -21.5, 5.4, Math.PI, Math.PI * 2); ctx.fill(); rect(hair, -5.4, -22, 2, 4);
      if (!o.noFace) { rect('#111', -2.3, -19.5, 1.2, 1.4); rect('#111', 1.1, -19.5, 1.2, 1.4); }
      if (o.glasses) { ctx.strokeStyle = '#111'; ctx.lineWidth = 0.6; ctx.strokeRect(-3.2, -20.4, 2.6, 2.2); ctx.strokeRect(0.6, -20.4, 2.6, 2.2); }
    } else { const s = dir === 'left' ? -1 : 1; ctx.fillStyle = hair; ctx.beginPath(); ctx.arc(-s * 0.8, -21.5, 5.4, Math.PI, Math.PI * 2); ctx.fill(); circ(hair, -s * 3, -20, 3.5); if (!o.noFace) rect('#111', s * 2.5 - 0.6, -19.5, 1.2, 1.4); }
  }
  ctx.restore();
}
function drawCart(x, y, t) {
  ctx.save(); ctx.translate(x, y);
  rect('rgba(0,0,0,.35)', -9, 1, 20, 3);
  rect('#7a1e1e', -9, -12, 18, 12); rect('#f2e6c8', -9, -12, 18, 3); rect('#a32a2a', -9, -6, 18, 1);
  rect('#d9c38a', -7, -17, 14, 5); rect('#c9a66b', -6, -16, 2, 4); rect('#c9a66b', -2, -16, 2, 4); rect('#c9a66b', 2, -16, 2, 4);
  circ('#111', -6, 0, 2.2); circ('#111', 6, 0, 2.2); circ('#555', -6, 0, 0.8); circ('#555', 6, 0, 0.8);
  rect('#cfcfcf', 8, -14, 1, 6); circ('#e0c060', 8.5, -15, 1.4);
  ctx.restore();
}

/* ---------- mapas ---------- */
const MAPS = {};
/* ampliação dos mapas: duplica colunas/linhas e converte coordenadas antigas (px) para o mapa novo */
function mkAxis(n, dup) {
  const span = new Array(n).fill(1); dup.forEach(i => span[i]++);
  const start = [], old = []; let k = 0;
  for (let i = 0; i < n; i++) { start[i] = k; for (let j = 0; j < span[i]; j++) old[k + j] = i; k += span[i]; }
  return { n, span, start, old, N: k };
}
function axW(a, v) { const t = Math.floor(v / T); if (t < 0) return v; if (t >= a.n) return v + (a.N - a.n) * T; return (a.start[t] + (v - t * T) / T * a.span[t]) * T; }
function axU(a, v) { const t = Math.floor(v / T); if (t < 0) return v; if (t >= a.N) return v - (a.N - a.n) * T; const o = a.old[t]; return (o + (v - a.start[o] * T) / (a.span[o] * T)) * T; }
function mapDef(name, rows, o) {
  const m = Object.assign({ name, rows, doors: {}, safe: [], dark: 0.6, grow: [[], []] }, o);
  const ax = mkAxis(rows[0].length, m.grow[0]), ay = mkAxis(rows.length, m.grow[1]);
  m.rows = []; rows.forEach((r, j) => { const nr = r.split('').map((c, i) => c.repeat(ax.span[i])).join(''); for (let k = 0; k < ay.span[j]; k++) m.rows.push(nr); });
  m.wx = v => axW(ax, v); m.wy = v => axW(ay, v); m.ux = v => axU(ax, v); m.uy = v => axU(ay, v);
  m.otx = t => ax.old[t] ?? t; m.oty = t => ay.old[t] ?? t;
  m.ls = (ax.N / ax.n + ay.N / ay.n) / 2;
  m.safe = m.safe.map(([a, b, c, d]) => [ax.start[a], ay.start[b], ax.start[c] + ax.span[c] - 1, ay.start[d] + ay.span[d] - 1]);
  MAPS[name] = m; return m;
}
const WX = x => G.map.wx(x), WY = y => G.map.wy(y);

mapDef('house', [
  '############', '#..........#', '#..........#', '#..........#', '#..........#', '#..........#', '#..........#', '#..........#', '#..........#',
  '#####..#####', '####....####', '####....####', '####....####', '####....####', '####....####', '####....####', '#####..#####',
  '#..........#', '#..........#', '#..........#', '#..........#', '#..........#', '#..........#', '#..........#', '#..........#', '############',
], {
  grow: [[2, 9], [4, 20, 22]],
  wall(x, y) { return y <= 9 ? '#262c38' : y <= 16 ? '#241f27' : '#2b221b'; },
  floor(x, y, px, py) {
    if (y <= 8) { rect('#271d16', px, py, T, T); rect('rgba(0,0,0,.25)', px, py + ((x % 2) ? 5 : 11), T, 1); }
    else if (y <= 16) { rect(((x + y) % 2) ? '#1e1b20' : '#19171b', px, py, T, T); }
    else { rect('#261b15', px, py, T, T); rect('rgba(0,0,0,.18)', px + ((y % 2) ? 4 : 12), py, 1, T); }
  },
  lights() { return [[84, 14, 60, 0.6], [162, 26, 55, 0.95], [96, 205, 75, 0.9 * G.bulb], [96, 384, 90, 0.85 * G.tv * (G.tvOn ? 1 : 0)], [42, 266, 40, 0.4]]; },
  tints() { return [[162, 26, 40, 'rgba(120,70,20,.22)'], [96, 205, 50, `rgba(110,90,50,${0.14 * G.bulb})`], [96, 384, 70, `rgba(30,60,120,${0.25 * G.tv * (G.tvOn ? 1 : 0)})`], [84, 14, 50, 'rgba(40,60,100,.12)']]; },
  extra() {
    rect('#0a0c10', 72, 1, 24, 14); rect('#16243c', 74, 3, 20, 10); circ('#cfd8e6', 89, 6, 2.5); rect('#0a0c10', 83, 3, 1, 10);
    rect('#3d1616', 104, 3, 10, 11);
    rect('#0a0c10', 32, 258, 20, 12); rect('#121a28', 34, 260, 16, 8); rect('#3a1a1a', 30, 256, 4, 16); rect('#3a1a1a', 50, 256, 4, 16);
    rect('#231c18', 59, 180, 5, 20); rect('#8a7a5a', 62, 189, 1, 2);
    rect('#2a2118', 128, 172, 5, 12); rect('#3b3a36', 129, 174, 3, 8);
    circ('#b9b09c', 130, 226, 3); rect('#111', 130, 224, .6, 2);
    circ(G.bulb > 0.5 ? '#f1e0b0' : '#3a352a', 96, 205, 2.5);
  },
});

const OFFICE_ROWS = [
  '########################',
  '#......##.......##.....#',
  '#......##.......##.....#',
  '#......##.......##.....#',
  '#......##.......##.....#',
  '#......##.......##.....#',
  '###.#######O####E##N####',
  '#......................S',
  '#......................#',
  '#####..###########L#####',
  '#..............##......#',
  '#..............##......#',
  '#..............##......#',
  '#..............##......#',
  '#..............##......#',
  '#..............#########',
  '#..............#########',
  '#..............#########',
  '#..............#########',
  '######..################',
  'oooooooooooooooooooooooo',
  'oooooooooooooooooooooooo',
  'oooooooooooooooooooooooo',
];
const officeFloor = (x, y, px, py) => {
  if (y >= 20) { rect('#161616', px, py, T, T); if (y === 22) rect('#0f0f0f', px, py + 8, T, 8); rect('rgba(255,255,255,.03)', px, py, 1, T); }
  else if (y <= 5 && x <= 6) rect(((x + y) % 2) ? '#1b1f23' : '#181b1f', px, py, T, T);
  else if (y <= 5 && x <= 15) { rect('#c9ccc8', px, py, T, T); rect('rgba(0,0,0,.08)', px, py + 15, T, 1); rect('rgba(0,0,0,.08)', px + 15, py, 1, T); }
  else if (y <= 5) { rect('#2a2420', px, py, T, T); rect('rgba(0,0,0,.2)', px, py + ((x % 2) ? 6 : 12), T, 1); }
  else if (y <= 8) { rect('#17181b', px, py, T, T); rect('rgba(255,255,255,.025)', px, py + 15, T, 1); }
  else if (x >= 17) { rect(((x + y) % 2) ? '#3a2a22' : '#2d211b', px, py, T, T); }
  else { rect(((x + y) % 2) ? '#23262c' : '#202328', px, py, T, T); rect('rgba(255,255,255,.03)', px, py, T, 1); }
};
const OFFICE_GROW = [[2, 5, 10, 13, 20, 21], [2, 4, 8, 11, 13, 16]];
mapDef('office', OFFICE_ROWS, {
  grow: OFFICE_GROW,
  wall(x, y) { return y <= 6 && x >= 8 && x <= 15 ? '#5a5e60' : y <= 8 ? '#20262b' : '#252a31'; },
  floor: officeFloor,
  doors: {
    O: { name: 'Laboratório de Percepção', sym: 'olho', key: 'chaveOlho' },
    N: { name: 'Sala de descanso', sym: 'N2', key: 'cartaoN2' },
    L: { name: 'Lanchonete', sym: 'chave', key: 'chaveLanch' },
    E: { name: 'Elevador', sym: 'elev', special: true },
    S: { name: 'Porta do subsolo', sym: 'hex', special: true },
  },
  safe: [[1, 1, 6, 5], [18, 1, 22, 5]],
  dark: 0.6,
  lights() {
    const on = F.power;
    const L = [[39, 334, 80, 0.9], [112, 302, 50, 0.65], [127, 205, 44, 0.65], [56, 236, 80, 0.45], [170, 236, 80, 0.45], [112, 176, 70, 0.4],
      [50, 50, 70, 0.55], [88, 40, 34, 0.55], [26, 104, 30, 0.6 * (F.power ? 0 : 1)]];
    if (on) L.push([200, 54, 80, 0.7], [328, 54, 70, 0.7], [80, 122, 60, 0.6 * G.bulb], [200, 122, 60, 0.6], [320, 122, 60, 0.6], [320, 200, 70, 0.6]);
    else L.push([100, 122, 60, 0.6 * G.bulb]);
    if (G.mode === 'tape' || G.tvGlow) L.push([41, 26, 70, 0.8 * G.tv]);
    return L;
  },
  tints() {
    return [[39, 334, 55, 'rgba(140,110,50,.16)'], [112, 302, 30, 'rgba(20,140,60,.16)'], [100, 122, 40, `rgba(160,20,20,${0.2 * G.bulb * (F.power ? 0 : 1)})`],
      [320, 200, 60, F.power ? 'rgba(160,110,40,.12)' : 'rgba(0,0,0,0)'], [41, 26, 50, (G.mode === 'tape' || G.tvGlow) ? `rgba(40,70,140,${0.3 * G.tv})` : 'rgba(0,0,0,0)']];
  },
  extra() {
    // segurança: quadro de chaves vazio
    rect('#3a2c1e', 22, 2, 24, 12); rect('#2a2018', 24, 4, 20, 8); for (let i = 0; i < 5; i++) circ('#8a7a5a', 27 + i * 4, 6, 0.7);
    txtW('SEGURANÇA', 30, 92, 6, 'rgba(200,200,200,.45)');
    // laboratório: espelho
    rect('#8a9298', 206, 2, 30, 12); rect('#b7c0c6', 208, 4, 26, 8); rect('rgba(255,255,255,.3)', 210, 4, 4, 8);
    // descanso: cofre de parede e quadro 1
    rect('#4a4d52', 298, 3, 12, 10); circ('#999', 304, 8, 2);
    // corredor: painel elétrico
    picOnWall(IMG.q3, 72, 97, 15, 23); picOnWall(IMG.q4, 130, 97, 28, 22);
    rect('#3a3f46', 18, 98, 18, 12); rect(F.power ? '#2be070' : '#c0392b', 20, 100, 3, 2);
    // recepção: logo, quadro de fotos, quadro 4
    ctx.strokeStyle = 'rgba(160,30,30,.35)'; ctx.lineWidth = 2; ctx.beginPath();
    for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; ctx.lineTo(WARP.wx(112) + Math.cos(a) * 14, WARP.wy(253) + Math.sin(a) * 14); }
    ctx.closePath(); ctx.stroke();
    txtW('HEX CODEX', 52, 155, 7, 'rgba(190,40,40,.75)');
    for (let i = 0; i < 4; i++) { rect('#2a2118', 92 + i * 7, 147, 5, 7); rect(F.fotoOk ? '#7a7268' : '#4a4640', 93 + i * 7, 148, 3, 5); }
    picOnWall(IMG.q1, 166, 146, 15, 23); picOnWall(IMG.q2, 188, 146, 24, 22);
    // lanchonete: cartaz e quadro 3
    rect('#7a1e1e', 286, 146, 34, 11); txtW('CHURROS', 303, 154, 6, '#f2e6c8');
    // saída e portas de vidro
    rect('#0f3a1f', 104, 299, 16, 4); rect('#2be070', 106, 300, 12, 2);
    rect('rgba(120,160,190,.12)', 96, 304, 32, 16);
    rect('rgba(160,190,210,.35)', 96, 304, 32, 1); rect('rgba(160,190,210,.35)', 112, 304, 1, 16);
    circ(G.bulb > 0.5 && !F.power ? '#c0392b' : '#3a1210', 100, 122, 2);
  },
});
mapDef('office98', OFFICE_ROWS.map(r => r.replace(/[ONLES]/g, '.')), {
  grow: OFFICE_GROW,
  wall(x, y) { return y <= 6 && x >= 8 && x <= 15 ? '#8a8e90' : '#4a5560'; },
  floor: officeFloor, dark: 0.12,
  lights() { return [[200, 54, 120, 0.9], [80, 122, 120, 0.9], [300, 122, 120, 0.9], [120, 230, 160, 0.9], [320, 200, 90, 0.9], [50, 50, 90, 0.9], [328, 54, 90, 0.9]]; },
  tints() { return [[180, 200, 260, 'rgba(255,190,110,.10)']]; },
  extra() { MAPS.office.extra(); },
});

mapDef('sub', [
  '######################',
  '#.....#....#.........#',
  '#.....#....#.........#',
  '#.....#....#.........#',
  '#.....#....#.........#',
  '#.....#....#.........#',
  '###.####M#####.#######',
  '#....................#',
  '#....................#',
  '####.####G######.#####',
  '###...##.....###.....#',
  '###...##.....###.....#',
  '###...##.....###.....#',
  '###...##.....###.....#',
  '###.####.....###.....#',
  '#.....##.....###....U#',
  '#.....################',
  '######################',
], {
  grow: [[2, 10, 18], [3, 8, 12]],
  wall() { return '#2a2626'; },
  floor(x, y, px, py) {
    if (x === 20 && y === 15) { for (let i = 0; i < 4; i++) rect(i % 2 ? '#3a3636' : '#2a2626', px, py + i * 4, T, 4); return; }
    rect(((x * 7 + y * 3) % 5) ? '#1a1818' : '#1e1b1b', px, py, T, T); rect('rgba(0,0,0,.25)', px, py + 15, T, 1);
    if ((x * 13 + y * 7) % 11 === 0) rect('rgba(70,20,20,.25)', px + 4, py + 6, 6, 3);
  },
  doors: { M: { name: 'Sala do tio', sym: 'espelho', key: 'chaveEsp' }, G: { name: 'Sala de Gravação', sym: 'senha', special: true } },
  dark: 0.72,
  lights() {
    const L = [[56, 120, 50, 0.6 * G.bulb], [176, 128, 50, 0.6], [300, 128, 50, 0.55], [328, 248, 40, 0.6], [72, 192, 40, 0.5], [168, 200, 50, 0.5], [56, 256, 34, 0.45]];
    L.push([264, 56, 90, 0.7 * G.tv]); return L;
  },
  tints() { return [[176, 128, 120, 'rgba(160,10,10,.14)'], [264, 56, 80, `rgba(60,80,140,${0.25 * G.tv})`], [56, 120, 60, 'rgba(160,10,10,.12)']]; },
  extra() {},
});
mapDef('top', [
  '##############', '#............#', '#............#', '#............#', '#............#', '#............#', '#............#', '#............#', '##############',
], {
  grow: [[4, 9], [3, 5]],
  wall() { return '#2b2f36'; },
  floor(x, y, px, py) { rect(((x + y) % 2) ? '#2a2026' : '#241b20', px, py, T, T); },
  dark: 0.45,
  lights() { return [[112, 20, 140, 0.8 * G.tv], [104, 120, 40, 0.5], [176, 30, 40, 0.5]]; },
  tints() { return [[112, 20, 120, `rgba(60,90,150,${0.22 * G.tv})`]]; },
  extra() {
    for (let i = 0; i < 7; i++) { rect('#0d0d0d', 20 + i * 26, 2, 22, 12); ctx.globalAlpha = .55; ctx.drawImage(NT(i + (G.t * 10 | 0)), 0, 0, 20, 10, WARP.wx(21 + i * 26), WARP.wy(3), 20, 10); ctx.globalAlpha = 1; rect('rgba(80,120,200,.25)', 21 + i * 26, 3, 20, 10); }
    rect('#0a0c10', 96, 128, 16, 16); rect('#3d4248', 98, 128, 6, 14); rect('#3d4248', 105, 128, 6, 14);
  },
});

/* ---------- colisão ---------- */
function propOff(p) { const m = G.map, cx = p.x + p.w / 2, cy = p.y + p.h / 2; return [m.wx(cx) - cx, m.wy(cy) - cy]; }
function drawOff(dx, dy, f) { ctx.save(); ctx.translate(dx, dy); try { f(); } finally { ctx.restore(); } }
const isFloorCh = c => c === '.' || c === 'o';
function doorOpen(map, c) { return G.open.includes(map.name + ':' + c); }
function solidTile(tx, ty, map = G.map) {
  const r = map.rows[ty]; if (!r) return true;
  const c = r[tx]; if (c === undefined) return true;
  if (isFloorCh(c) || c === 'U') return false;
  if (map.doors[c]) return !doorOpen(map, c) || c === 'E';
  return true;
}
function blocked(x, y) {
  const hw = 4, hh = 3;
  for (const [cx, cy] of [[x - hw, y - hh], [x + hw, y - hh], [x - hw, y], [x + hw, y]])
    if (solidTile(Math.floor(cx / T), Math.floor(cy / T))) return true;
  for (const p of G.props) if (p.solid) { const [dx, dy] = propOff(p); if (x + hw > p.x + dx && x - hw < p.x + p.w + dx && y > p.y + dy && y - hh < p.y + p.h + dy) return true; }
  return false;
}
function inSafe(x, y, map = G.map) { const tx = Math.floor(x / T), ty = Math.floor(y / T); return map.safe.some(([a, b, c, d]) => tx >= a && tx <= c && ty >= b && ty <= d); }

/* ---------- desenho dos tiles ---------- */
function drawDoorTile(m, c, px, py) {
  const d = m.doors[c], open = doorOpen(m, c) && c !== 'E';
  if (open) { rect('#0d0d10', px, py, T, T); rect('#2a221c', px, py, 2, T); rect('#2a221c', px + T - 2, py, 2, T); return; }
  if (c === 'E') { rect('#3d4248', px + 1, py + 1, 6, 15); rect('#3d4248', px + 9, py + 1, 6, 15); rect('#222', px + 7, py + 1, 2, 15); rect(F.elevOk ? '#2be070' : '#c0392b', px + 7, py - 1, 2, 2); return; }
  rect('#3a3f46', px + 1, py + 1, 14, 15); rect('#2c3036', px + 3, py + 3, 10, 11);
  const s = d.sym;
  if (s === 'olho') { ctx.strokeStyle = '#d8c070'; ctx.lineWidth = 1; ctx.beginPath(); ctx.ellipse(px + 8, py + 8, 4, 2.4, 0, 0, 7); ctx.stroke(); circ('#d8c070', px + 8, py + 8, 1.2); }
  else if (s === 'hex') { ctx.strokeStyle = '#c84040'; ctx.lineWidth = 1; for (let i = 0; i < 3; i++) { ctx.beginPath(); for (let k = 0; k < 6; k++) { const a = k / 6 * Math.PI * 2; ctx.lineTo(px + 4 + i * 4 + Math.cos(a) * 1.8, py + 8 + Math.sin(a) * 1.8); } ctx.closePath(); ctx.stroke(); if (G.inv && F['peca' + (i + 1) + 'In']) { ctx.fillStyle = '#c84040'; ctx.fill(); } } }
  else if (s === 'espelho') { rect('#b7c0c6', px + 5, py + 5, 6, 6); }
  else if (s === 'N2') { txtW('N2', px + 8, py + 11, 6, '#7fd0ff'); }
  else if (s === 'senha') { for (let i = 0; i < 4; i++) rect('#9aa', px + 5 + (i % 2) * 4, py + 5 + (i >> 1) * 4, 2, 2); }
  else { rect('#d8c070', px + 7, py + 7, 2, 3); }
  rect('#999', px + 11, py + 9, 1, 2);
}
function drawTiles(x0, y0, x1, y1) {
  const m = G.map, rows = m.rows;
  for (let ty = Math.max(0, y0); ty <= Math.min(rows.length - 1, y1); ty++) {
    for (let tx = Math.max(0, x0); tx <= Math.min(rows[ty].length - 1, x1); tx++) {
      const c = rows[ty][tx], px = tx * T, py = ty * T;
      if (isFloorCh(c) || c === 'U') {
        m.floor(m.otx(tx), m.oty(ty), px, py);
        const up = rows[ty - 1] && rows[ty - 1][tx];
        if (up && !isFloorCh(up) && up !== 'U' && !(m.doors[up] && doorOpen(m, up))) { const g = ctx.createLinearGradient(0, py, 0, py + 7); g.addColorStop(0, 'rgba(0,0,0,.5)'); g.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = g; ctx.fillRect(px, py, T, 7); }
        const lf = rows[ty][tx - 1];
        if (lf && !isFloorCh(lf) && lf !== 'U') { const g = ctx.createLinearGradient(px, 0, px + 4, 0); g.addColorStop(0, 'rgba(0,0,0,.4)'); g.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = g; ctx.fillRect(px, py, 4, T); }
        continue;
      }
      const below = rows[ty + 1] && rows[ty + 1][tx];
      const face = isFloorCh(below) || below === 'U';
      if (face || m.doors[c]) {
        rect(m.wall(m.otx(tx), m.oty(ty)), px, py, T, T);
        rect('rgba(0,0,0,.35)', px, py, T, 3); rect('rgba(0,0,0,.4)', px, py + T - 2, T, 2); rect('rgba(255,255,255,.03)', px, py + 3, 1, T - 5);
      } else rect('#060608', px, py, T, T);
      if (m.doors[c]) drawDoorTile(m, c, px, py);
    }
  }
  if (m.extra) { WARP = m; try { m.extra(); } finally { WARP = null; } }
}

/* ---------- câmera ---------- */
function viewSize() { return [W / S, H / S]; }
function updateCamera(snap) {
  const [vw, vh] = viewSize(), mw = G.map.rows[0].length * T, mh = G.map.rows.length * T;
  const hd = document.getElementById('hud'), hp = G.mode === 'explore' && hd ? hd.offsetHeight / S : 0; // não esconder o topo das salas atrás do HUD
  let tx = P.x - vw / 2, ty = P.y - 12 - (vh + hp) / 2;
  tx = vw >= mw ? (mw - vw) / 2 : clamp(tx, 0, mw - vw);
  ty = vh - hp >= mh ? (mh - vh - hp) / 2 : clamp(ty, -hp, mh - vh);
  if (snap) { G.camX = tx; G.camY = ty; } else { G.camX += (tx - G.camX) * 0.12; G.camY += (ty - G.camY) * 0.12; }
}

/* ---------- render do mundo ---------- */
const rain = Array.from({ length: 90 }, () => ({ x: rnd(0, 380), y: rnd(300, 368) }));
const motes = Array.from({ length: 36 }, (_, i) => ({ x: rnd(-30, 30), y: rnd(-25, 25), p: rnd(0, 7), l: i }));
function renderWorld() {
  const sx = (Math.random() - 0.5) * G.shake * 8, sy = (Math.random() - 0.5) * G.shake * 6;
  const cam = [G.camX, G.camY], m = G.map;
  ctx.setTransform(1, 0, 0, 1, 0, 0); rect('#000', 0, 0, cv.width, cv.height);
  ctx.save();
  ctx.setTransform(DPR * S, 0, 0, DPR * S, (-cam[0] * S + sx) * DPR, (-cam[1] * S + sy) * DPR);
  const [vw, vh] = viewSize();
  drawTiles(Math.floor(cam[0] / T) - 1, Math.floor(cam[1] / T) - 1, Math.ceil((cam[0] + vw) / T) + 1, Math.ceil((cam[1] + vh) / T) + 1);
  G.props.filter(p => p.floor && (!p.vis || p.vis())).forEach(p => { const [dx, dy] = propOff(p); drawOff(dx, dy, () => p.draw()); });
  ctx.fillStyle = 'rgba(0,0,0,.3)';
  G.props.filter(p => p.solid && !p.noShadow && (!p.vis || p.vis())).forEach(p => { const [dx, dy] = propOff(p); ctx.beginPath(); ctx.rect(p.x + 2 + dx, p.y + 3 + dy, p.w, p.h); ctx.fill(); });
  const list = G.props.filter(p => !p.floor && (!p.vis || p.vis())).map(p => { const [dx, dy] = propOff(p); return { y: p.y + p.h + dy, d: () => drawOff(dx, dy, () => p.draw()) }; });
  G.npcs.forEach(n => { if (!n.vis || n.vis()) { const dx = m.wx(n.x) - n.x, dy = m.wy(n.y) - n.y; list.push({ y: n.y + dy, d: () => drawOff(dx, dy, () => n.draw()) }); } });
  if (CH.on && CH.map === m.name) list.push({ y: CH.y, d: drawChurreiro });
  if (G.mode !== 'menu' && !G.hidden) list.push({ y: P.y, d: () => { ctx.fillStyle = 'rgba(0,0,0,.4)'; ctx.beginPath(); ctx.ellipse(P.x, P.y + 1, 6, 2.5, 0, 0, 7); ctx.fill(); drawPerson(P.x, P.y, P.dir, Object.assign({ phase: P.phase, moving: P.moving }, P.look)); } });
  list.sort((a, b) => a.y - b.y).forEach(o => o.d());
  if (m.name === 'office') {
    ctx.strokeStyle = 'rgba(170,190,220,.35)'; ctx.lineWidth = 0.6; ctx.beginPath();
    for (const d of rain) { d.y += 5; d.x -= 1; if (d.y > 368) { d.y = 320 + rnd(-30, 0); d.x = rnd(0, 390); } if (d.y > 320) { const rx = m.wx(d.x), ry = m.wy(d.y); ctx.moveTo(rx, ry); ctx.lineTo(rx - 1.2, ry + 5); } }
    ctx.stroke();
  }
  ctx.restore();

  /* escuridão + luzes */
  const toScr = (wx, wy) => [((wx - cam[0]) * S + sx) * DPR, ((wy - cam[1]) * S + sy) * DPR];
  lx.setTransform(1, 0, 0, 1, 0, 0); lx.globalCompositeOperation = 'source-over';
  lx.clearRect(0, 0, lc.width, lc.height);
  lx.fillStyle = `rgba(0,0,0,${m.dark + (G.blackout ? 0.3 : 0)})`; lx.fillRect(0, 0, lc.width, lc.height);
  lx.globalCompositeOperation = 'destination-out';
  const LT = m.lights().map(([x, y, r, a]) => [m.wx(x), m.wy(y), r * m.ls, a]).concat([[P.x, P.y - 10, m.name === 'house' ? 70 : 62, 0.7]]);
  for (const [wx, wy, wr, a] of LT) {
    if (a <= 0.01) continue;
    const [x, y] = toScr(wx, wy), r = wr * S * DPR;
    const g = lx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, `rgba(0,0,0,${a})`); g.addColorStop(0.5, `rgba(0,0,0,${a * 0.5})`); g.addColorStop(1, 'rgba(0,0,0,0)');
    lx.fillStyle = g; lx.fillRect(x - r, y - r, r * 2, r * 2);
  }
  if (G.flashlight && G.mode !== 'menu') {
    const ang = { up: -Math.PI / 2, down: Math.PI / 2, left: Math.PI, right: 0 }[P.dir];
    const [x, y] = toScr(P.x, P.y - 10), r = (G.focus > 0 ? 150 : 120) * S * DPR, wdt = G.focus > 0 ? 0.24 : 0.42;
    const g = lx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, 'rgba(0,0,0,.95)'); g.addColorStop(0.7, 'rgba(0,0,0,.6)'); g.addColorStop(1, 'rgba(0,0,0,0)');
    lx.fillStyle = g; lx.beginPath(); lx.moveTo(x, y); lx.arc(x, y, r, ang - wdt, ang + wdt); lx.closePath(); lx.fill();
  }
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.drawImage(lc, 0, 0);
  ctx.globalCompositeOperation = 'lighter';
  for (const [wx, wy, wr, col] of m.tints()) {
    const [x, y] = toScr(m.wx(wx), m.wy(wy)), r = wr * m.ls * S * DPR;
    const g = ctx.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, col); g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }
  if (G.focus > 0) { const [x, y] = toScr(P.x, P.y - 10); const r = 40 * S * DPR; const g = ctx.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, 'rgba(255,250,220,.15)'); g.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = g; ctx.fillRect(x - r, y - r, 2 * r, 2 * r); }
  ctx.setTransform(DPR * S, 0, 0, DPR * S, (-cam[0] * S + sx) * DPR, (-cam[1] * S + sy) * DPR);
  for (const mo of motes) {
    mo.x += Math.sin(G.t * 0.3 + mo.p) * 0.05; mo.y += Math.cos(G.t * 0.25 + mo.p) * 0.04 - 0.01;
    const lt = LT[mo.l % Math.max(1, LT.length - 1)]; if (!lt) continue;
    ctx.fillStyle = `rgba(255,235,200,${0.25 * (0.5 + 0.5 * Math.sin(G.t * 1.3 + mo.p))})`; ctx.fillRect(lt[0] + mo.x, lt[1] + mo.y, 0.8, 0.8);
  }
  ctx.globalCompositeOperation = 'source-over';
  if (G.mode !== 'menu') drawMarkers(cam, sx, sy);
  ctx.setTransform(1, 0, 0, 1, 0, 0);
}

function postFX() {
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.save(); ctx.globalAlpha = 0.035; ctx.translate(rnd(0, 128), rnd(0, 128));
  ctx.fillStyle = ctx.createPattern(NT(Math.random() * 4), 'repeat');
  ctx.fillRect(-128, -128, cv.width + 128, cv.height + 128); ctx.restore();
  const cx = cv.width / 2, cy = cv.height / 2;
  const vg = ctx.createRadialGradient(cx, cy, Math.min(cv.width, cv.height) * 0.45, cx, cy, Math.max(cv.width, cv.height) * 0.8);
  vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,.5)');
  ctx.fillStyle = vg; ctx.fillRect(0, 0, cv.width, cv.height);
  if (G.canela > 0.01) { ctx.fillStyle = `rgba(150,100,20,${G.canela * 0.18})`; ctx.fillRect(0, 0, cv.width, cv.height); }
  if (G.hurtFx > 0.01) { const g = ctx.createRadialGradient(cx, cy, Math.min(cv.width, cv.height) * 0.2, cx, cy, Math.max(cv.width, cv.height) * 0.7); g.addColorStop(0, 'rgba(120,0,0,0)'); g.addColorStop(1, `rgba(140,0,0,${G.hurtFx * 0.8})`); ctx.fillStyle = g; ctx.fillRect(0, 0, cv.width, cv.height); }
  if (G.hp === 1 && G.mode === 'explore') { const a = 0.18 + 0.12 * Math.sin(G.t * 4); const g = ctx.createRadialGradient(cx, cy, Math.min(cv.width, cv.height) * 0.35, cx, cy, Math.max(cv.width, cv.height) * 0.75); g.addColorStop(0, 'rgba(120,0,0,0)'); g.addColorStop(1, `rgba(120,0,0,${a})`); ctx.fillStyle = g; ctx.fillRect(0, 0, cv.width, cv.height); }
  if (G.flash > 0.01) { ctx.fillStyle = `rgba(255,255,255,${G.flash})`; ctx.fillRect(0, 0, cv.width, cv.height); }
  if (G.fade > 0.001) { ctx.fillStyle = `rgba(0,0,0,${G.fade})`; ctx.fillRect(0, 0, cv.width, cv.height); }
}
