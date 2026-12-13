'use strict';
/* ==========================================================
   FITAS DE TREINAMENTO (analog horror)
   ========================================================== */
const RULES = [
  ['Regra nº 1', 'Todas as portas do prédio devem ficar trancadas. As chaves ficam no quadro da sala de segurança.', 'Regra número um. Todas as portas do prédio devem ficar trancadas. As chaves ficam no quadro da sala de segurança.', 'door'],
  ['Regra nº 2', 'Nunca anote senhas.', 'Regra número dois. Nunca anote senhas.', 'keys'],
  ['Regra nº 3', 'A lanchonete fecha às 18h. Não aceite churros depois desse horário.', 'Regra número três. A lanchonete fecha às dezoito horas. Não aceite... churros... depois desse horário.', 'clock'],
  ['Regra nº 4', 'Se ouvir um sino, volte para a sala de segurança.', 'Regra número quatro. Se ouvir um sino, volte para a sala de segurança.', 'eye'],
  ['Regra nº 5', 'Não procure pelos fundadores.', 'Regra número cinco. Não procure pelos fundadores.', 'stop'],
];
const TAPESETS = {
  f01: [
    { k: 'bars', d: 3 },
    { k: 'psa', d: 4.2 },
    { k: 'logo', d: 4.5, say: 'Bem-vindo ao Hex Codex. Centro de Estudos sobre Comportamento, Memória e Percepção.' },
    { k: 'slide', title: 'Olá, novo colaborador!', body: 'Esta fita vai prepará-lo para o seu primeiro turno como vigia noturno.', say: 'Olá, novo colaborador! Esta fita vai prepará-lo para o seu primeiro turno como vigia noturno.', d: 3.5 },
    { k: 'slide', title: 'O que fazemos', body: 'Aqui estudamos como as pessoas se comportam, como se lembram e como percebem o mundo ao seu redor.', say: 'Aqui estudamos como as pessoas se comportam, como se lembram, e como percebem o mundo ao seu redor.', d: 4, icon: 'brain' },
    { k: 'slide', title: 'Nossos fundadores', body: 'Fundado em 1994 por Nicolau e Nathan.', say: 'O Hex Codex foi fundado em mil novecentos e noventa e quatro por dois criadores. Nicolau. E Nathan.', d: 4.5, photos: 1 },
    { k: 'missing', d: 7.3 },
    ...RULES.map(r => ({ k: 'slide', title: r[0], body: r[1], say: r[2], d: 3.2, icon: r[3] })),
    { k: 'slide', title: 'Obrigado!', body: 'Tenha uma ótima noite.', say: 'Obrigado pela atenção. Tenha uma ótima noite.', d: 3.5 },
    { k: 'endcard', d: 2.5 },
    { k: 'static', d: 1.6 },
  ],
  f02: [
    { k: 'bars', d: 2 },
    { k: 'logo', d: 3.5, say: 'Fita de treinamento número dois. Conhecendo o laboratório.' },
    { k: 'slide', title: 'Conhecendo o Laboratório', body: 'No Laboratório de Percepção estudamos como as lembranças ganham forma.', say: 'No Laboratório de Percepção, estudamos como as lembranças ganham forma.', d: 3.5, icon: 'brain' },
    { k: 'slide', title: 'Uma curiosidade!', body: 'Às vezes a memória fica com saudade e sai para passear.', say: 'Às vezes, a memória fica com saudade, e sai para passear.', d: 3.5, icon: 'eye' },
    { k: 'scene02', d: 10 },
    { k: 'slide', title: 'Lembre-se', body: 'O que você vê no prédio é só uma lembrança. Lembranças não machucam. Lembranças só querem conversar.', say: 'Lembre-se. O que você vê no prédio é só uma lembrança. Lembranças não machucam. Lembranças só querem conversar.', d: 4, crooked: 1, cart: 1 },
    { k: 'static', d: 1.4 },
  ],
  f03: [
    { k: 'bars', d: 1.5 },
    { k: 'slide', title: 'Segurança em primeiro lugar', body: 'A porta do subsolo tem três fechaduras especiais, para a sua segurança.', say: 'A porta do subsolo tem três fechaduras especiais. Para a sua... segurança.', d: 4, icon: 'door', worn: 1 },
    { k: 'zeca', d: 6, say: 'Nossa lanchonete! Churros do Senhor Versátil. Desde mil novecentos e noventa e quatro.' },
    { k: 'slide', title: 'Regra nº 2', body: 'Nunca anote senhas.', say: 'Nunca anote senhas. Nunca anote senhas. Nunca...', d: 3.5, icon: 'keys', worn: 1, crooked: 1 },
    { k: 'static', d: 1.4 },
  ],
  f04: [
    { k: 'bars', d: 1.5 },
    { k: 'logo', d: 3, say: 'Fita de treinamento número quatro. Nossa família.' },
    { k: 'photo04', d: 6.5, say: 'Somos uma grande família. Festa de fim de ano. Mil novecentos e noventa e sete.' },
    { k: 'slide', title: 'Obrigado!', body: 'Obrigado por fazer parte da nossa família. Para sempre.', say: 'Obrigado por fazer parte da nossa família. Para sempre.', d: 4, eyeless: 1 },
    { k: 'static', d: 1.4 },
  ],
  f12: [
    { k: 'subj01', d: 9 },
    { k: 'static', d: 1.4 },
  ],
  f13: [
    { k: 'bars', d: 1.5 },
    { k: 'logo', d: 3, say: 'Fita de treinamento número um. Revisão dois.' },
    { k: 'slide', title: 'Bem-vindo de volta!', body: 'Bem-vindo, Nathan.', say: 'Bem-vindo, Nathan.', d: 4.5 },
    { k: 'endcard', d: 2.5 },
    { k: 'static', d: 1.4 },
  ],
};
let TAPE = TAPESETS.f01, tapeEnd = null, tapeId = 'f01';
const TP = { i: 0, t: 0, spoke: false, said: true, clock: 0, fired: {}, waiting: false };
const TW = 320, TH = 240, TS = 1.5;
const tc = document.createElement('canvas'); tc.width = TW * TS; tc.height = TH * TS;
const tctx = tc.getContext('2d');

function startTape(id, onEnd) {
  TAPE = Array.isArray(id) ? id : TAPESETS[id]; tapeId = id; tapeEnd = onEnd;
  G.prevMode = G.mode; G.mode = 'tape'; setControls(false); hud(false);
  A.drone(0, 1); A.tone(1000, 0.08, 0.05);
  TP.i = 0; TP.t = 0; TP.spoke = false; TP.said = true; TP.clock = 0; TP.fired = {}; TP.waiting = false;
  G.fade = 1; G.fadeTarget = 0;
  setTimeout(() => A.tapeHum(true), 400);
}
function tapeNext() {
  const prev = TAPE[TP.i];
  TP.i++; TP.t = 0; TP.spoke = false; TP.said = true; TP.fired = {};
  if (prev && prev.k === 'missing') { A.stop('choro'); if (A.hum) A.ramp(A.hum.og.gain, 0.05, 0.3); }
  if (!TAPE[TP.i]) finishTape();
}
function finishTape() {
  A.tapeHum(false); Voice.stop(); A.stop('choro');
  G.mode = G.prevMode && G.prevMode !== 'tape' ? G.prevMode : 'explore'; G.fade = 1; G.fadeTarget = 0;
  const f = tapeEnd; tapeEnd = null; if (f) f();
}
function at(name, time, fn) { if (TP.t >= time && !TP.fired[name]) { TP.fired[name] = 1; fn(); } }

function updateTape(dt) {
  const st = TAPE[TP.i]; if (!st) return;
  if (TP.waiting) { TP.clock += dt; return; }
  TP.t += dt; TP.clock += dt;
  if (st.k === 'bars') at('tone', 0, () => A.tone(1000, st.d - 0.4, 0.05));
  if (st.k === 'psa') at('eas', 0.2, () => { A.tone(853, 1.6, 0.06, 'square'); A.tone(960, 1.6, 0.06, 'square'); });
  if (st.say && !TP.spoke && TP.t > 0.4) { TP.spoke = true; TP.said = false; Voice.say(st.say, () => { TP.said = true; }); }
  if (st.k === 'missing') {
    at('st', 0.0, () => { Voice.stop(); if (A.hum) A.ramp(A.hum.og.gain, 0, 0.05); A.static(0.4, 0.25); });
    at('choro', 0.3, () => A.play('choro', 1.2));
    at('i2', 2.3, () => { A.static(0.15, 0.2); vibrate(80); });
    at('i3', 4.3, () => { A.static(0.15, 0.25); vibrate(150); });
    at('cut', 6.5, () => { A.stop('choro'); A.static(1.0, 0.35); });
  }
  if (st.k === 'scene02') { at('s', 7.2, () => A.static(0.6, 0.25)); }
  if (st.k === 'subj01') { at('g', 4.2, () => { A.static(0.8, 0.3); A.thud(); }); }
  if (st.k === 'nico' && !TP.fired.v) { TP.fired.v = 1; }
  if (st.k === 'prompt' && !TP.fired.p) { TP.fired.p = 1; TP.waiting = true; onTapePrompt(st); return; }
  if (st.k === 'cut' && !TP.fired.c) { TP.fired.c = 1; TP.waiting = true; onTapeCut(); return; }
  if (TP.t >= st.d && TP.said) tapeNext();
}
function tapeResolve() { TP.waiting = false; tapeNext(); }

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
const SANS = "Arial, Helvetica, sans-serif", VCR = "'VT323', 'Courier New', monospace", BLACK = "'Arial Black', Arial, sans-serif", SERIF = "'Times New Roman', Times, serif";
function hexPath(x, y, r, rot = 0) { ctx.beginPath(); for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2 + rot; ctx.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); } ctx.closePath(); }
function txt(t, x, y, size, col, weight = 'bold', align = 'center', fam = SANS) { ctx.font = `${weight} ${size}px ${fam}`; ctx.textAlign = align; ctx.fillStyle = col; ctx.fillText(t, x, y); }
function fitFont(t, maxW, size, fam, weight = 'normal') { let f = size; ctx.font = `${weight} ${f}px ${fam}`; while (ctx.measureText(t).width > maxW && f > 6) { f--; ctx.font = `${weight} ${f}px ${fam}`; } return f; }

function drawHexo(x, y, s, t, o = {}) {
  const bob = Math.sin(t * 3) * 2;
  ctx.save(); ctx.translate(x, y + bob); ctx.scale(s, s); if (o.crooked) ctx.rotate(0.12);
  ctx.fillStyle = 'rgba(0,0,0,.18)'; ctx.beginPath(); ctx.ellipse(0, 30 - bob, 18, 4, 0, 0, 7); ctx.fill();
  ctx.strokeStyle = '#7a3a12'; ctx.lineWidth = 3; ctx.lineCap = 'round';
  const wv = Math.sin(t * 7) * 0.5;
  ctx.beginPath(); ctx.moveTo(-20, 4); ctx.lineTo(-30, 14); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(20, 2); ctx.lineTo(30 + Math.cos(-1 + wv) * 4, -10 + Math.sin(-1 + wv) * 6); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-7, 20); ctx.lineTo(-8, 29); ctx.moveTo(7, 20); ctx.lineTo(8, 29); ctx.stroke();
  hexPath(0, 0, 23, Math.PI / 6); ctx.fillStyle = '#f08a3c'; ctx.fill(); ctx.strokeStyle = '#a24d17'; ctx.lineWidth = 2; ctx.stroke();
  hexPath(0, 0, 18, Math.PI / 6); ctx.fillStyle = '#f7a660'; ctx.fill();
  if (o.eyeless) { circ('#000', -7, -4, 5); circ('#000', 7, -4, 5); }
  else {
    const blink = (t % 3.5) > 3.35;
    [-7, 7].forEach(ex => { circ('#fff', ex, -4, 5); if (!blink) circ('#1b2a4a', ex + 1, -3.5, 2.4); else rect('#1b2a4a', ex - 4, -4, 8, 1.5); });
  }
  ctx.strokeStyle = '#5a2208'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(0, 4, 7, 0.2, Math.PI - 0.2 - (o.crooked ? 0.6 : 0)); ctx.stroke();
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
function drawDist(img, x, y, w, h, k) {
  if (!ready(img)) { rect('#111', x, y, w, h); return; }
  const strips = 60, sh = img.naturalHeight / strips;
  for (let i = 0; i < strips; i++) {
    let off = Math.sin(i * 0.45 + TP.clock * 7) * k * w * 0.05;
    if (Math.random() < 0.05 * k) off += rnd(-1, 1) * w * 0.25 * k;
    const st = 1 + Math.sin(i / strips * Math.PI) * k * 0.15, sw = img.naturalWidth / st;
    ctx.drawImage(img, (img.naturalWidth - sw) / 2, i * sh, sw, sh, x + off, y + i * h / strips, w, h / strips + 0.6);
  }
}
function slideBg(clk, worn) {
  rect(worn ? '#e3d6b0' : '#efe4c2', 0, 0, TW, TH);
  ctx.save(); ctx.globalAlpha = 0.18; ctx.strokeStyle = '#d8c48e'; ctx.lineWidth = 8;
  for (let x = -TH + ((clk * 10) % 24); x < TW; x += 24) { ctx.beginPath(); ctx.moveTo(x, TH); ctx.lineTo(x + TH, 0); ctx.stroke(); }
  ctx.restore();
}
function slideHeader(title, clk) {
  rect('#2a7f87', 0, 28, TW, 38); rect('#f08a3c', 0, 66, TW, 5); rect('#1d5c63', 0, 71, TW, 2);
  hexPath(26, 47, 11, clk * 0.5); ctx.strokeStyle = '#fff'; ctx.lineWidth = 2.5; ctx.stroke();
  const tt = title.toUpperCase(); txt(tt, 46, 54, fitFont(tt, 250, 18, BLACK, '900'), '#fff', '900', 'left', BLACK);
}

function drawTapeFrame() {
  const st = TAPE[TP.i] || TAPE[TAPE.length - 1], t = TP.t, clk = TP.clock;
  if (st.k === 'bars') {
    ['#bfbfbf', '#bfbf00', '#00bfbf', '#00bf00', '#bf00bf', '#bf0000', '#0000bf'].forEach((c, i) => rect(c, i * TW / 7, 0, TW / 7 + 1, TH * 0.67));
    ['#0000bf', '#131313', '#bf00bf', '#131313', '#00bfbf', '#131313', '#bfbfbf'].forEach((c, i) => rect(c, i * TW / 7, TH * 0.67, TW / 7 + 1, TH * 0.08));
    rect('#0b1d3a', 0, TH * 0.75, TW, TH * 0.25); rect('#fff', 0, TH * 0.75, TW * 0.18, TH * 0.25); rect('#1a1a1a', TW * 0.18, TH * 0.75, TW * 0.2, TH * 0.25);
    txt('HEX CODEX', TW * 0.69, TH * 0.85, 13, '#fff', 'bold', 'center', SANS);
    txt('MATERIAL DE TREINAMENTO · ' + (String(tapeId).startsWith('f') ? 'FITA ' + String(tapeId).slice(1) : 'FITA'), TW * 0.69, TH * 0.93, 8, '#9fb3d1', 'bold', 'center', SANS);
  } else if (st.k === 'psa') {
    rect('#0b1f9e', 0, 0, TW, TH);
    ctx.globalAlpha = 0.08; for (let y = 0; y < TH; y += 4) rect('#fff', 0, y, TW, 1); ctx.globalAlpha = 1;
    txt('AVISO', TW / 2, 58, 30, '#fff', 'bold', 'center', SANS); rect('#fff', 70, 68, TW - 140, 2);
    ['O MATERIAL A SEGUIR É DE USO', 'EXCLUSIVO DOS FUNCIONÁRIOS DO', 'HEX CODEX.', '', 'NÃO COPIE. NÃO EMPRESTE.', 'NÃO ASSISTA SOZINHO.']
      .forEach((l, i) => txt(l, TW / 2, 96 + i * 16, 13, i >= 4 && Math.floor(clk * 2) % 2 ? '#ffd84a' : '#fff', 'bold', 'center', SANS));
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
    slideBg(clk, st.worn); slideHeader(st.title, clk);
    ctx.font = `bold 15px ${SANS}`; const lines = wrapText(st.body, st.photos ? 280 : 200);
    const shown = Math.floor(t / 0.035); let n = 0;
    lines.forEach((ln, i) => { const vis = ln.slice(0, Math.max(0, shown - n)); n += ln.length; txt(vis, 18, 96 + i * 19, 15, '#3b2a1a', 'bold', 'left', SANS); });
    if (st.photos) [[face, 'NICOLAU', 34], [nathan, 'NATHAN', 116]].forEach(([f, name, x]) => {
      const y = 134, s2 = 60;
      rect('#fff', x - 4, y - 4, s2 + 8, s2 + 22); rect('rgba(0,0,0,.15)', x - 1, y + s2 + 20, s2 + 8, 3);
      if (f.gray) ctx.drawImage(f.gray, x, y, s2, s2); else rect('#555', x, y, s2, s2);
      txt(name, x + s2 / 2, y + s2 + 13, 9, '#3b2a1a', 'bold', 'center', SANS);
    });
    if (st.icon) drawIcon(st.icon, 200, 180, clk);
    drawHexo(272, 168, 1, clk, { crooked: st.crooked, eyeless: st.eyeless });
    rect('#2a7f87', 0, TH - 8, TW, 8);
    if (st.cart && t > st.d - 0.25) { ctx.save(); ctx.translate(150, 190); ctx.scale(2.4, 2.4); drawCart(0, 0, clk); ctx.restore(); }
  } else if (st.k === 'scene02') {
    rect('#d8dcd8', 0, 0, TW, TH); rect('#bfc4c0', 0, 150, TW, 90);
    rect('#2a2a2a', 140, 112, 40, 8); rect('#2a2a2a', 146, 120, 4, 40); rect('#2a2a2a', 170, 120, 4, 40); rect('#3a3a3a', 140, 80, 6, 40);
    ctx.save(); ctx.translate(160, 140); ctx.scale(3, 3); drawPerson(0, 0, 'down', { sit: 1, shirt: '#8a9aa8', hair: '#4a3020' }); ctx.restore();
    rect('#111', 147, 85, 26, 5);
    const a = clamp((t - 2) / 4, 0, 0.85);
    ctx.save(); ctx.globalAlpha = a; ctx.translate(205, 150); ctx.scale(3.2, 3.2); drawPerson(0, 0, 'down', { shirt: '#5a4a6a', hair: '#2a2020', noFace: t > 6 }); ctx.restore();
    txt('SESSÃO 03 — 22/08/1998', 14, 22, 11, '#222', 'normal', 'left', VCR);
    const cap = t < 2.5 ? 'VOLUNTÁRIA: ela tem cabelo curto...' : t < 5 ? 'VOLUNTÁRIA: ...cheiro de café de manhã...' : 'VOLUNTÁRIA: ...LEMBRA. LEMBRA. LEMBRA.';
    rect('rgba(0,0,0,.7)', 0, 200, TW, 24); txt(cap, TW / 2, 216, 11, '#fff', 'bold', 'center', SANS);
    if (t > 7.2) { ctx.drawImage(NT(clk * 30), 0, 0, TW, TH); }
  } else if (st.k === 'zeca') {
    slideBg(clk, 1); slideHeader('Nossa lanchonete', clk);
    rect('#87b6c8', 20, 84, 180, 120); rect('#6a5a4a', 20, 170, 180, 34);
    ctx.save(); ctx.translate(110, 186); ctx.scale(3, 3); drawCart(0, 0, clk); ctx.restore();
    if (ready(IMG.chur)) { ctx.save(); ctx.filter = 'blur(6px)'; ctx.drawImage(IMG.chur, 76, 90, 70, 94); ctx.restore(); ctx.fillStyle = 'rgba(180,160,140,.4)'; ctx.fillRect(80, 100, 60, 50); }
    txt('Churros do', 262, 102, 12, '#7a1e1e', 'bold'); txt('Senhor Versátil', 262, 118, 12, '#7a1e1e', 'bold'); txt('desde 1994', 262, 136, 12, '#7a1e1e', 'bold');
    drawHexo(268, 172, 0.8, clk, { crooked: 1 });
  } else if (st.k === 'photo04') {
    rect('#1a1612', 0, 0, TW, TH);
    if (ready(IMG.q4)) { ctx.save(); ctx.translate(TW / 2, 112); ctx.rotate(-0.03); rect('#f4efe2', -128, -86, 256, 196); ctx.drawImage(IMG.q4, -120, -78, 240, 172); circ('#0a0806', -120 + 525 * 0.218, -78 + 280 * 0.195, 9); ctx.restore(); }
    txt('Festa de fim de ano — 1997', TW / 2, 226, 13, '#e8dcc0', 'bold');
  } else if (st.k === 'subj01') {
    rect('#c9ccc8', 0, 0, TW, TH); rect('#aeb2ae', 0, 150, TW, 90);
    rect('#2a2a2a', 130, 122, 60, 8); rect('#2a2a2a', 138, 130, 4, 44); rect('#2a2a2a', 178, 130, 4, 44); rect('#3a3a3a', 130, 70, 8, 60);
    if (t < 4.2 && face.gray) { ctx.save(); ctx.globalAlpha = t > 3.6 ? 0.5 + Math.random() * 0.5 : 1; ctx.drawImage(face.gray, 128, 46, 64, 64); rect('#2c3340', 132, 108, 56, 24); ctx.restore(); }
    txt('SESSÃO 01 — 22/08/1998 — SUJEITO 01', 10, 20, 11, '#222', 'normal', 'left', VCR);
    if (t > 4.2 && t < 5) ctx.drawImage(NT(clk * 30), 0, 0, TW, TH);
    if (t > 5) { rect('rgba(0,0,0,.65)', 0, 196, TW, 26); txt('SUJEITO 01 — NÃO LOCALIZADO', TW / 2, 214, 12, '#ff6060', 'bold', 'center', SANS); }
  } else if (st.k === 'missing') {
    drawMissing(t);
  } else if (st.k === 'nico' || st.k === 'prompt' || st.k === 'cut') {
    drawFita00(st, t, clk);
  } else {
    ctx.drawImage(NT(clk * 30), 0, 0, TW, TH);
  }
}
function drawMissing(t) {
  const clk = TP.clock;
  if (t < 0.3 || t >= 6.5) { rect('#000', 0, 0, TW, TH); ctx.globalAlpha = 0.85; ctx.drawImage(NT(clk * 30), 0, 0, TW, TH); ctx.globalAlpha = 1; return; }
  rect('#000', 0, 0, TW, TH);
  const stage = t < 2.3 ? 0 : t < 4.3 ? 1 : 2, h = 214, cy = TH / 2;
  if (stage === 0) { if (face.gray) ctx.drawImage(face.gray, TW / 2 - h / 2, cy - h / 2, h, h); }
  else { const img = dist[stage - 1], w = h * 0.8; drawDist(img, TW / 2 - w / 2, cy - h / 2, w, h, stage === 1 ? 0.15 : 0.3); }
  const since = stage === 0 ? t - 0.3 : stage === 1 ? t - 2.3 : t - 4.3;
  if (since < 0.18) for (let i = 0; i < 6; i++) ctx.drawImage(NT(i), 0, 0, 128, 6, rnd(-40, 0), rnd(0, TH), TW + 40, rnd(2, 14));
  const vg = ctx.createRadialGradient(TW / 2, TH / 2, 70, TW / 2, TH / 2, 210);
  vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,.85)'); ctx.fillStyle = vg; ctx.fillRect(0, 0, TW, TH);
}
function drawFita00(st, t, clk) {
  rect('#e8e2d0', 0, 0, TW, TH); rect('#d4ccb6', 0, 160, TW, 80);
  rect('#8a6a4a', 210, 40, 70, 50); rect('#a8c8e0', 214, 44, 62, 42);
  const bad = st.k === 'prompt' ? clamp((TP.clock - (TP.promptAt || TP.clock)) / 8, 0, 1) : 0;
  if (st.k === 'prompt' && bad > 0.05) drawDist(dist[bad > 0.6 ? 1 : 0], 100, 40, 120, 150, bad);
  else if (face.gray) { ctx.drawImage(face.gray, 100, 40, 120, 120); rect('#3a4250', 106, 156, 108, 40); }
  txt('TESTE 01 — 22/08/1998', 10, 20, 11, '#333', 'normal', 'left', VCR);
  if (st.text) { rect('rgba(0,0,0,.65)', 0, 200, TW, 30); ctx.font = `bold 10px ${SANS}`; wrapText(st.text, TW - 20).slice(0, 2).forEach((l, i) => txt(l, TW / 2, 212 + i * 12, 10, '#fff', 'bold', 'center', SANS)); }
}

function renderTape() {
  const st = TAPE[TP.i] || TAPE[TAPE.length - 1];
  const w = cv.width, h = cv.height, clk = TP.clock;
  const main = ctx; ctx = tctx;
  ctx.setTransform(TS, 0, 0, TS, 0, 0); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; ctx.imageSmoothingEnabled = true;
  try { drawTapeFrame(); } catch (e) { console.error(e); }
  ctx.setTransform(TS, 0, 0, TS, 0, 0); ctx.globalAlpha = 1;
  ctx.fillStyle = 'rgba(255,236,210,.06)'; ctx.fillRect(0, 0, TW, TH);
  ctx = main;
  ctx.setTransform(1, 0, 0, 1, 0, 0); rect('#000', 0, 0, w, h);
  let sw = w, sh = w * 0.75; if (sh > h) { sh = h; sw = h / 0.75; }
  const ox = (w - sw) / 2, oy = Math.max(0, (h - sh) / 2 - (h > w ? h * 0.06 : 0)), k = sw / TW;
  ctx.imageSmoothingEnabled = true;
  const strips = 60, sH = tc.height / strips, wob = st.k === 'missing' || st.k === 'prompt' ? 2.4 : 0.6;
  for (let i = 0; i < strips; i++) {
    const off = Math.sin(i * 0.4 + clk * 2.3) * wob + (Math.random() < 0.008 ? rnd(-6, 6) : 0);
    ctx.drawImage(tc, 0, i * sH, tc.width, sH, ox + off * k, oy + i * sh / strips, sw, sh / strips + 1);
  }
  ctx.globalCompositeOperation = 'screen'; ctx.globalAlpha = 0.2; ctx.drawImage(tc, ox + 2 * k, oy, sw, sh);
  ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
  ctx.save(); ctx.beginPath(); ctx.rect(ox, oy, sw, sh); ctx.clip();
  ctx.globalAlpha = st.k === 'static' ? 0.9 : 0.06;
  ctx.drawImage(NT(clk * 30), ox + rnd(-50, 0), oy + rnd(-50, 0), sw + 100, sh + 100);
  ctx.globalAlpha = 1;
  const by = ((clk * 0.17) % 1.3 - 0.15) * sh;
  ctx.globalAlpha = 0.25; ctx.drawImage(NT(clk * 40), 0, 0, 128, 6, ox, oy + by, sw, 4 * k); ctx.globalAlpha = 1;
  ctx.globalAlpha = 0.1; ctx.fillStyle = '#000'; for (let y = oy; y < oy + sh; y += 2 * k) ctx.fillRect(ox, y, sw, k * 0.8); ctx.globalAlpha = 1;
  ctx.font = `${16 * k}px ${VCR}`; ctx.fillStyle = '#f2f2f2'; ctx.textAlign = 'left';
  ctx.shadowColor = 'rgba(0,0,0,.8)'; ctx.shadowOffsetX = k; ctx.shadowOffsetY = k;
  if (TP.waiting) ctx.fillText('PAUSE ❚❚', ox + 12 * k, oy + 20 * k);
  else if (clk < 4 || Math.floor(clk * 1.4) % 2 === 0) ctx.fillText('PLAY ▶', ox + 12 * k, oy + 20 * k);
  const s = Math.floor(clk);
  ctx.fillText(`SP 0:${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`, ox + 12 * k, oy + sh - 9 * k);
  ctx.textAlign = 'right'; ctx.fillText(tapeId === 'f00' ? 'AUG.22 1998' : 'OCT.13 1998', ox + sw - 12 * k, oy + sh - 9 * k);
  ctx.shadowOffsetX = ctx.shadowOffsetY = 0; ctx.restore(); ctx.textAlign = 'left';
  const vg = ctx.createRadialGradient(w / 2, oy + sh / 2, Math.min(sw, sh) * 0.45, w / 2, oy + sh / 2, Math.max(sw, sh) * 0.75);
  vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,.55)'); ctx.fillStyle = vg; ctx.fillRect(ox, oy, sw, sh);
  if (G.fade > 0.001) { ctx.fillStyle = `rgba(0,0,0,${G.fade})`; ctx.fillRect(0, 0, w, h); }
}
