'use strict';
/* ==========================================================
   MINIJOGOS DOS QUADROS
   ========================================================== */
let MG = null;
function startMG(def, onEnd) {
  G.prevMode = G.mode; G.mode = 'mg'; setControls(false); hud(false); resetKnob();
  MG = Object.assign({ t: 0, onEnd }, def); MG.init && MG.init(); A.music('ninar');
  $('#mghud').className = 'show'; $('#mgHint').textContent = MG.hint || '';
  G.fade = 1; G.fadeTarget = 0;
}
function endMG() {
  const m = MG; MG = null; $('#mghud').className = ''; $('#mgBtn').className = ''; A.musicStop();
  G.mode = 'explore'; G.fade = 1; G.fadeTarget = 0; hud(true);
  if (m && m.onEnd) m.onEnd(); else setControls(true);
}
// área virtual centralizada
function mgView(vw, vh) {
  const s = Math.min(cv.width / vw, cv.height / vh), ox = (cv.width - vw * s) / 2, oy = (cv.height - vh * s) / 2;
  return { s, ox, oy, toV: (cx, cy) => [((cx * DPR) - ox) / s, ((cy * DPR) - oy) / s] };
}
cv.addEventListener('pointerdown', e => { if (G.mode === 'mg' && MG && MG.tap && !G.dialog && !G.ui) { MG.tap(e.clientX, e.clientY); } });
$('#mgBtn').addEventListener('pointerdown', e => { e.preventDefault(); if (MG && MG.btn && !G.dialog) MG.btn(); });

/* ---------- Quadro 1: a estrada ---------- */
const MG_DRIVE = {
  hint: 'Arraste o dedo para os lados para dirigir',
  init() { this.x = 0; this.vx = 0; this.scroll = 0; this.puddles = []; this.next = 1; this.skid = 0; this.cap = ''; this.done = false; A.drone(0.3, 2); this.caps = [
    [2, 'CLARA: Pai, foi a melhor festa do mundo!'], [6, 'NICOLAU: Foi sim, filha. Segura o balão, hein.'],
    [10, 'CLARA: Pai, quando eu crescer eu vou lembrar dessa festa?'], [14, 'NICOLAU: Vai sim. A gente vai lembrar de tudo.'],
    [18, 'CLARA: E se eu esquecer?'], [22, 'NICOLAU: Aí eu lembro por você.'], [26.5, '']]; },
  update(dt) {
    const t = this.t;
    const ix = clamp((input.jx || 0) + input.kx, -1, 1);
    this.vx += (ix * 70 - this.vx) * Math.min(1, dt * 6);
    this.x = clamp(this.x + (this.vx + this.skid) * dt, -38, 38); this.skid *= 0.9;
    if (t < 26) this.scroll += dt * 120;
    if (t > this.next && t < 25) { this.next = t + rnd(0.7, 1.4); this.puddles.push({ x: rnd(-38, 38), y: -20 }); }
    this.puddles.forEach(p => { p.y += dt * 120; if (!p.hit && Math.abs(p.y - 190) < 10 && Math.abs(p.x - this.x) < 14) { p.hit = 1; this.skid = (Math.random() < 0.5 ? -1 : 1) * 90; G.shake = 0.6; A.burst(0.3, 'lowpass', 500, 0.3); } });
    this.puddles = this.puddles.filter(p => p.y < 260);
    this.caps.forEach(c => { if (t >= c[0]) this.cap = c[1]; });
    if (t > 25.5 && !this.horn) { this.horn = 1; A.tone(220, 1.2, 0.15, 'sawtooth'); A.tone(277, 1.2, 0.12, 'sawtooth'); }
    if (t > 27.3 && !this.crash) { this.crash = 1; A.thud(); A.burst(1.2, 'lowpass', 900, 0.7); vibrate([400, 100, 300]); G.flash = 1; }
    if (t > 29.5 && !this.done) { this.done = true; G.flash = 0; G.fade = 1; G.fadeTarget = 1; setTimeout(() => this.after(), 600); }
  },
  async after() {
    $('#mghud').className = '';
    await sayP([{ who: '', text: 'Hospital Municipal. 23h40.' }, { who: '', text: 'O Nicolau está sentado sozinho no corredor, segurando um balão murcho.' }, { who: '', text: 'Ele sobreviveu. A Clara, não.' }]);
    await showDoc('Caderno do Nicolau', 'Se eu conseguir lembrar dela inteira, ela volta.\n\nO cabelo preso com o laço amarelo. O jeito que ela ria com a boca fechada. A pergunta no carro.\n\nEu prometi que lembraria por ela.', { cls: 'paper' });
    endMG();
  },
  render() {
    const V = mgView(120, 240), t = this.t;
    ctx.setTransform(1, 0, 0, 1, 0, 0); rect('#000', 0, 0, cv.width, cv.height);
    ctx.setTransform(V.s, 0, 0, V.s, V.ox, V.oy);
    rect('#0d1410', 0, 0, 120, 240); rect('#1a1a1c', 10, 0, 100, 240);
    for (let y = -40 + (this.scroll % 40); y < 240; y += 40) { rect('#c9b45a', 58, y, 4, 20); }
    rect('#ddd', 12, 0, 2, 240); rect('#ddd', 106, 0, 2, 240);
    this.puddles.forEach(p => { ctx.fillStyle = 'rgba(120,150,190,.45)'; ctx.beginPath(); ctx.ellipse(60 + p.x, p.y, 9, 4, 0, 0, 7); ctx.fill(); });
    const cx = 60 + this.x, cy = 190;
    ctx.save(); ctx.translate(cx, cy); ctx.rotate(this.vx / 900 + this.skid / 500);
    rect('rgba(0,0,0,.4)', -10, -16, 22, 36); rect('#6a2a2a', -11, -18, 22, 36); rect('#9ab0c4', -9, -14, 18, 8); rect('#9ab0c4', -9, 10, 18, 5);
    rect('#3a1a1a', -9, -5, 18, 14); circ('#e8d060', 5, 4, 3); ctx.strokeStyle = '#e8d060'; ctx.lineWidth = .5; ctx.beginPath(); ctx.moveTo(5, 7); ctx.lineTo(3, 12); ctx.stroke();
    rect('#fff8c0', -9, -19, 4, 2); rect('#fff8c0', 5, -19, 4, 2);
    ctx.restore();
    ctx.globalCompositeOperation = 'lighter'; const g = ctx.createRadialGradient(cx, cy - 50, 2, cx, cy - 50, 50); g.addColorStop(0, 'rgba(255,240,180,.25)'); g.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = g; ctx.fillRect(cx - 50, cy - 100, 100, 100); ctx.globalCompositeOperation = 'source-over';
    if (t > 24.5) { const k = clamp((t - 24.5) / 3, 0, 1); ctx.globalCompositeOperation = 'lighter'; [[40, 10], [80, 10]].forEach(([x, y]) => { const r = 10 + k * 90; const g2 = ctx.createRadialGradient(x, y + k * 60, 0, x, y + k * 60, r); g2.addColorStop(0, `rgba(255,255,230,${0.9 * k})`); g2.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = g2; ctx.fillRect(x - r, y + k * 60 - r, 2 * r, 2 * r); }); ctx.globalCompositeOperation = 'source-over'; }
    ctx.strokeStyle = 'rgba(180,200,230,.4)'; ctx.lineWidth = .5; ctx.beginPath(); for (let i = 0; i < 40; i++) { const x = rnd(0, 120), y = rnd(0, 240); ctx.moveTo(x, y); ctx.lineTo(x - 1, y + 4); } ctx.stroke();
    ctx.fillStyle = 'rgba(255,180,90,.08)'; ctx.fillRect(0, 0, 120, 240);
    if (this.cap) { rect('rgba(0,0,0,.7)', 0, 206, 120, 30); ctx.font = 'bold 6px Arial'; ctx.textAlign = 'center'; ctx.fillStyle = '#fff'; wrapText(this.cap, 112).slice(0, 3).forEach((l, i) => ctx.fillText(l, 60, 216 + i * 7)); ctx.textAlign = 'left'; }
    ctx.setTransform(1, 0, 0, 1, 0, 0);
  },
};

/* ---------- Quadro 3: o último churros ---------- */
const MG_CHURROS = {
  hint: 'Toque em "Tirar" quando a marca estiver no dourado',
  init() { this.cust = 0; this.total = 8; this.m = 0; this.dir = 1; this.speed = 0.9; this.res = ''; this.resT = 0; this.score = 0; this.phase = 'fry'; $('#mgBtn').className = 'show'; $('#mgBtn').textContent = 'Tirar'; A.drone(0.2, 2); },
  btn() {
    if (this.phase !== 'fry') return;
    const z = Math.abs(this.m - 0.62);
    this.res = z < 0.08 ? 'Dourado!' : this.m < 0.62 ? 'Cru...' : 'Queimado!';
    if (z < 0.08) { this.score++; A.pickup(); } else A.wrong();
    this.resT = 1; this.cust++; this.speed += 0.12;
    if (this.cust >= this.total) { this.phase = 'girl'; $('#mgBtn').className = ''; setTimeout(() => this.girl(), 1200); }
  },
  async girl() {
    this.showGirl = true;
    await sayP([{ who: '', text: 'A fila acaba. Uma menina pequena aparece sozinha na frente do carrinho, com um balão amarelo amarrado no pulso.' },
      { who: 'Clara', text: 'Moço... me dá um churros? Eu não tenho dinheiro.' },
      { who: 'Senhor Versátil', text: 'Esse é por conta da casa, princesa. Cadê seu pai?' },
      { who: 'Clara', text: 'Lá dentro. Ele não me deixa ir embora.' }]);
    this.phase = 'flick'; this.ft = 0; A.static(1.5, 0.3); A.thud();
    setTimeout(async () => { this.showGirl = false; this.phase = 'walk'; await sayP([{ who: '', text: 'As luzes do prédio piscam todas de uma vez. A menina some.' }, { who: 'Senhor Versátil', text: 'Princesa? ...Vou achar seu pai.' }, { who: '', text: 'O Senhor Versátil entra no prédio empurrando o carrinho. A porta de vidro fecha atrás dele.' }]); this.phase = 'dark'; setTimeout(() => endMG(), 1500); }, 2200);
  },
  update(dt) {
    if (this.phase === 'fry') { this.m += this.dir * dt * this.speed; if (this.m > 1) { this.m = 1; this.dir = -1; } if (this.m < 0) { this.m = 0; this.dir = 1; } }
    this.resT = Math.max(0, this.resT - dt);
  },
  render() {
    // em pé: cena ampliada ocupando a tela toda (céu e calçada se estendem)
    const port = cv.height > cv.width * 1.2, t = this.t;
    let V; if (port) { const sc = cv.width / 150; V = { s: sc, ox: (cv.width - 200 * sc) / 2, oy: (cv.height - 160 * sc) / 2 - 10 * sc }; } else V = mgView(200, 160);
    ctx.setTransform(1, 0, 0, 1, 0, 0); rect('#000', 0, 0, cv.width, cv.height);
    ctx.setTransform(V.s, 0, 0, V.s, V.ox, V.oy);
    const dark = this.phase === 'dark' || this.phase === 'walk';
    const sky = ctx.createLinearGradient(0, -60, 0, 90); sky.addColorStop(0, dark ? '#05060c' : '#b8603a'); sky.addColorStop(0.4, dark ? '#0b0d16' : '#e08a4a'); sky.addColorStop(1, dark ? '#141220' : '#f2c27a');
    ctx.fillStyle = sky; ctx.fillRect(-100, -400, 400, 490);
    rect('#3a3f4a', 20, 10, 160, 80); for (let r = 0; r < 4; r++) for (let c = 0; c < 8; c++) { const on = this.phase === 'flick' ? Math.random() < 0.5 : !dark; rect(on ? '#f4d68a' : '#1a1c22', 28 + c * 19, 16 + r * 16, 11, 9); }
    rect('#1a2a3a', 88, 62, 24, 28); rect('rgba(160,200,230,.35)', 90, 64, 20, 26);
    txtW('HEX CODEX', 100, 58, 6, '#c33');
    rect('#8a8a8a', -100, 90, 400, 400); rect('#6a6a6a', -100, 90, 400, 3); rect('#5e5e5e', -100, 172, 400, 2); rect('#4a4a4a', -100, 174, 400, 300);
    ctx.save(); ctx.translate(140, 140); ctx.scale(3, 3); drawCart(0, 0, t); ctx.restore();
    if (!dark) drawPerson(158, 140, 'left', { scale: 2.2, apron: 1, shirt: '#e8e2d4', hair: '#222' });
    if (!dark && ready(IMG.chur)) { const bx = port ? 28 : 2, by = port ? -24 : 2; rect('#111', bx, by, 34, 44); ctx.drawImage(IMG.chur, bx + 1, by + 1, 32, 42); rect('rgba(0,0,0,.6)', bx, by + 44, 34, 14); txtW('SENHOR', bx + 17, by + 50, 4.2, '#fff'); txtW('VERSÁTIL', bx + 17, by + 55.5, 4.2, '#fff'); }
    if (this.phase === 'fry') {
      for (let i = 0; i < Math.min(4, this.total - this.cust); i++) drawPerson(100 - i * 18, 140, 'right', { scale: 2, shirt: ['#2a3a5a', '#5a2a2a', '#2a5a3a', '#4a4a4a'][(i + this.cust) % 4], hair: '#2a1a10' });
      rect('rgba(0,0,0,.6)', 40, 96, 120, 20); rect('#5a3a1a', 46, 103, 108, 6); rect('#e8b040', 46 + 0.54 * 108, 103, 0.16 * 108, 6);
      rect('#fff', 46 + this.m * 108 - 1, 100, 2, 12);
      txtW(`Cliente ${Math.min(this.cust + 1, this.total)}/${this.total}`, 100, 124, 6, '#fff');
      if (this.resT > 0) txtW(this.res, 100, 80, 10, this.res === 'Dourado!' ? '#ffe070' : '#ff7070');
    }
    if (this.showGirl) { drawPerson(110, 140, 'right', { scale: 2, shirt: '#e8a0b0', hair: '#2a1a10' }); ctx.strokeStyle = '#ddd'; ctx.lineWidth = .4; ctx.beginPath(); ctx.moveTo(112, 118); ctx.lineTo(116, 96); ctx.stroke(); circ('#f0d040', 116, 92, 5); }
    if (dark) { ctx.fillStyle = 'rgba(0,0,0,.55)'; ctx.fillRect(-100, -400, 400, 900); }
    ctx.fillStyle = 'rgba(255,190,110,.06)'; ctx.fillRect(-100, -400, 400, 900);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
  },
};

/* ---------- Quadro 4: quem não é da turma? ---------- */
const FACES = [[430, 75], [538, 80], [667, 92], [760, 92], [413, 165], [548, 158], [752, 165], [876, 165], [355, 200], [640, 190], [300, 290], [420, 270], [525, 280], [912, 240], [130, 330], [290, 370], [675, 305], [935, 350], [490, 410], [668, 475], [812, 475], [950, 470]].map(([x, y]) => [x * 0.8, y * 0.8]);
const HELENA = 12;
const MG_PHOTO = {
  hint: 'Toque nas pessoas que NÃO são da turma (deite o celular)',
  init() { this.round = 0; this.setup(); A.drone(0.4, 2); },
  setup() {
    this.r = this.round; this.timer = this.r === 2 ? 99 : 12; this.found = []; this.flashT = 0; this.blur = 0; this.msg = this.r === 2 ? '' : `Foto ${this.r + 1} de 3`;
    const pool = FACES.map((_, i) => i).filter(i => i !== HELENA).sort(() => Math.random() - 0.5);
    const kinds = ['noface', 'back', 'eyes', 'hand'];
    this.ecos = this.r === 0 ? [{ i: pool[0], k: 'noface' }] : this.r === 1 ? pool.slice(0, 3).map((i, n) => ({ i, k: kinds[n] })) : [];
    this.moveT = 2.5;
    if (this.r === 2) { this.lightOff = 0.6; A.static(0.5, 0.2); setTimeout(() => { this.msg = 'Eu sou a 17. Me tira daqui.'; }, 1500); }
  },
  tap(cx, cy) {
    if (this.flashT > 0 || this.lightOff > 0) return;
    if (!this.M) return; const pt = this.M.inverse().transformPoint(new DOMPoint(cx * DPR, cy * DPR)); const vx = pt.x, vy = pt.y;
    const ix = (vx - 20) / this.k, iy = (vy - 20) / this.k;
    let hit = -1, best = 34;
    FACES.forEach(([x, y], i) => { const d = Math.hypot(x - ix, y - iy); if (d < best) { best = d; hit = i; } });
    if (this.r === 2) { if (hit === HELENA) { this.flashT = 1; A.tone(2000, 0.05, 0.2, 'square'); A.burst(0.3, 'highpass', 4000, 0.3); G.flash = 1; setTimeout(() => this.finish(), 1400); } return; }
    if (hit < 0) return;
    const e = this.ecos.find(e => e.i === hit && !this.found.includes(e));
    if (e) { this.found.push(e); A.pickup(); if (this.found.length === this.ecos.length) this.shoot(true); }
    else { A.wrong(); this.timer -= 2; }
  },
  shoot(ok) {
    this.flashT = 1; G.flash = 0.8; A.tone(2000, 0.05, 0.2, 'square'); A.burst(0.3, 'highpass', 4000, 0.3);
    setTimeout(() => { if (ok) { this.round++; this.setup(); } else { this.msg = 'A foto saiu borrada. De novo.'; this.setup(); this.msg = 'A foto saiu borrada. De novo.'; } }, 900);
  },
  async finish() {
    $('#mghud').className = '';
    await sayP([{ who: '', text: 'O flash apaga tudo.' }]);
    endMG();
  },
  update(dt) {
    this.flashT = Math.max(0, this.flashT - dt);
    if (this.lightOff > 0) this.lightOff -= dt;
    if (this.r < 2 && this.flashT <= 0) { this.timer -= dt; if (this.timer <= 0) this.shoot(false); }
    if (this.r === 1) { this.moveT -= dt; if (this.moveT <= 0) { this.moveT = 3; const e = this.ecos.find(e => !this.found.includes(e)); if (e) { const free = FACES.map((_, i) => i).filter(i => i !== HELENA && !this.ecos.some(x => x.i === i)); e.i = free[(Math.random() * free.length) | 0]; } } }
  },
  render() {
    const rot = cv.height > cv.width * 1.1;
    ctx.setTransform(1, 0, 0, 1, 0, 0); rect('#000', 0, 0, cv.width, cv.height);
    const fw = rot ? cv.height : cv.width, fh = rot ? cv.width : cv.height, sc = Math.min(fw / 744, fh / 603);
    ctx.translate(cv.width / 2, cv.height / 2); if (rot) ctx.rotate(Math.PI / 2); ctx.scale(sc, sc); ctx.translate(-372, -301.5);
    this.M = ctx.getTransform(); this.V = { s: sc };
    rect('#111', 0, 0, 744, 603);
    if (ready(IMG.q4)) { const jit = rnd(-0.6, 0.6); ctx.drawImage(IMG.q4, 20 + jit, 20, 704, 563); }
    const k = 704 / 880; this.k = k;
    const F2 = ([x, y]) => [20 + x * k, 20 + y * k * (563 / 563)];
    ctx.save(); ctx.beginPath(); ctx.rect(20, 20, 704, 563); ctx.clip();
    if (this.r < 2) this.ecos.forEach(e => {
      if (this.found.includes(e)) return;
      const [x, y] = F2(FACES[e.i]), r = 19;
      if (e.k === 'noface') { const g = ctx.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, '#b89a86'); g.addColorStop(1, 'rgba(184,154,134,0)'); ctx.fillStyle = g; ctx.fillRect(x - r, y - r, 2 * r, 2 * r); }
      else if (e.k === 'back') { ctx.fillStyle = '#1a120c'; ctx.beginPath(); ctx.ellipse(x, y - 2, r * 0.8, r, 0, 0, 7); ctx.fill(); }
      else if (e.k === 'eyes') { circ('#000', x - 5, y - 3, 4); circ('#000', x + 5, y - 3, 4); }
      else { ctx.strokeStyle = '#c9a080'; ctx.lineWidth = 3; for (let f = 0; f < 7; f++) { ctx.beginPath(); ctx.moveTo(x + 16, y + 26); ctx.lineTo(x + 6 + f * 4, y + 4); ctx.stroke(); } }
    });
    if (this.r === 2) {
      FACES.forEach(([fx, fy], i) => { if (i === HELENA) return; const [x, y] = F2([fx, fy]); ctx.fillStyle = '#140e0a'; ctx.beginPath(); ctx.ellipse(x, y - 2, 14, 17, 0, 0, 7); ctx.fill(); });
      const [hx, hy] = F2(FACES[HELENA]); const g = ctx.createRadialGradient(hx, hy, 10, hx, hy, 300); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,.75)'); ctx.fillStyle = g; ctx.fillRect(0, 0, 744, 603);
    }
    ctx.restore();
    if (this.lightOff > 0) rect('#000', 0, 0, 744, 603);
    ctx.globalAlpha = 0.12; ctx.drawImage(NT(this.t * 30), 0, 0, 744, 603); ctx.globalAlpha = 1;
    ctx.strokeStyle = 'rgba(255,255,255,.7)'; ctx.lineWidth = 3;
    [[30, 30, 1, 1], [714, 30, -1, 1], [30, 573, 1, -1], [714, 573, -1, -1]].forEach(([x, y, a, b]) => { ctx.beginPath(); ctx.moveTo(x, y + b * 40); ctx.lineTo(x, y); ctx.lineTo(x + a * 40, y); ctx.stroke(); });
    ctx.font = "30px 'VT323', monospace"; ctx.fillStyle = '#fff';
    if (this.r < 2) { ctx.fillText(`● REC   ${Math.max(0, Math.ceil(this.timer))}s`, 50, 70); ctx.textAlign = 'right'; ctx.fillText(`${this.found.length}/${this.ecos.length}`, 694, 70); ctx.textAlign = 'left'; }
    if (this.msg) { rect('rgba(0,0,0,.65)', 0, 540, 744, 50); ctx.font = "bold 22px Arial"; ctx.textAlign = 'center'; ctx.fillStyle = this.r === 2 ? '#ffb0b0' : '#fff'; ctx.fillText(this.msg, 372, 572); ctx.textAlign = 'left'; }
    ctx.setTransform(1, 0, 0, 1, 0, 0);
  },
};
