'use strict';
/* ==========================================================
   HISTÓRIA, ESTADO, CHURREIRO, INVENTÁRIO, FINAIS
   ========================================================== */
const G = {
  mode: 'menu', map: MAPS.house, t: 0, camX: 0, camY: 0, shake: 0, fade: 1, fadeTarget: 0, flash: 0,
  bulb: 1, bulbOffT: 0, tv: 1, tvOn: true, tvGlow: false, paused: false, vibe: true, controls: false, dialog: false, ui: false,
  near: null, visited: {}, props: [], npcs: [], objs: [], zones: [], open: [], inv: [], box: [], docs: [], mem: [],
  hp: 3, ext: 0, ch: 1, clock: '23:48', objText: '', flashlight: false, focus: 0, focusCD: 0, hidden: null,
  canela: 0, hurtFx: 0, invuln: 0, blackout: false, prevMode: null, still: 0,
};
let F = {};
const P = { x: 64, y: 72, vx: 0, vy: 0, dir: 'down', phase: 0, lastStep: 0, moving: false, look: {} };
const CH = { on: false, map: 'office', x: 0, y: 0, state: 'patrol', path: [], pathT: 0, wp: 0, stun: 0, bellT: 0, sqT: 0, lastSeen: null, searchT: 0, waitT: 0, dir: 'down', phase: 0, cart: true, boss: false, valves: 0 };

/* ---------- itens ---------- */
const ITEMS = {
  fita: { n: 'Fita virgem', d: 'Grava uma fita de ocorrência no videocassete de uma sala segura. Serve para salvar o jogo.', stack: 1 },
  cafe: { n: 'Café', d: 'Café ainda quente. Recupera um pouco a condição.', stack: 1, use() { heal(1); } },
  kit: { n: 'Kit de primeiros socorros', d: 'Recupera toda a condição.', use() { heal(3); } },
  extintor: { n: 'Extintor', d: 'Atordoa o Churreiro por alguns segundos. Use pelo botão "Extintor" quando ele estiver perto.' },
  chaveLanch: { n: 'Chave da Lanchonete', d: 'Uma chave com um chaveiro em forma de churros.' },
  fus1: { n: 'Fusível 1', d: 'Um fusível velho. Ainda parece funcionar.' },
  fus2: { n: 'Fusível 2', d: 'Estava dentro de uma marmita. Por quê?' },
  cartaoN1: { n: 'Cartão Nível 1', d: 'Cartão de acesso nível 1. Abre o arquivo da sala de segurança.' },
  chaveOlho: { n: 'Chave do Olho', d: 'Uma chave com um olho gravado. Estava pendurada no carrinho de churros.' },
  cartaoN2: { n: 'Cartão Nível 2', d: 'Cartão de acesso nível 2. Abre a sala de descanso.' },
  peca1: { n: 'Peça Hexagonal 1', d: 'Uma das três peças da porta do subsolo.' },
  peca2: { n: 'Peça Hexagonal 2', d: 'Uma das três peças da porta do subsolo.' },
  peca3: { n: 'Peça Hexagonal 3', d: 'Uma das três peças da porta do subsolo. Suja de óleo.' },
  moeda: { n: 'Moeda de 1998', d: 'Estava colada no caderno do tio com um bilhete: "pro churros".' },
  chaveEsp: { n: 'Chave do Espelho', d: 'Uma chave com um pequeno espelho no cabo.' },
  cartaoN3: { n: 'Cartão Nível 3', d: 'Cartão de acesso nível 3. Libera o elevador.' },
  fita02: { n: 'Fita 02', d: '"Para o vigia novo". Assista no videocassete da sala de segurança.' },
  fita03: { n: 'Fita 03', d: '"Segurança em primeiro lugar". Assista no videocassete.' },
  fita04: { n: 'Fita 04', d: '"Nossa família". Assista no videocassete.' },
  fita12: { n: 'Fita 12', d: '"Sujeito 01". Assista no videocassete da sala de segurança.' },
  fita00: { n: 'Fita 00', d: 'A gravação original do primeiro teste. Leve à cadeira da Sala 13.' },
  gravador: { n: 'Gravador do Nathan', d: 'Um gravador de bolso de 1998. Tem uma mensagem gravada pelo Nathan.' },
  saquinho: { n: 'Saquinho de churros', d: 'Vazio. Escrito à caneta: "por conta da casa". Estava grampeado no dossiê do Experimento 04.' },
};
const MEMS = { caneca: 'A caneca com o nome dele', festa: 'A fita da festa de 1997', bilhete: 'O bilhete para o Nathan', cracha: 'O crachá', foto: 'A foto original, sem rabisco' };
const invCount = () => G.inv.length;
function has(id) { return G.inv.some(i => i.id === id); }
function inBox(id) { return G.box.some(i => i.id === id); }
function give(id, n = 1, quiet) {
  const it = ITEMS[id]; let e = G.inv.find(i => i.id === id);
  if (it.stack && e) e.n += n;
  else if (G.inv.length < 8) G.inv.push({ id, n });
  else { const b = G.box.find(i => i.id === id); if (it.stack && b) b.n += n; else G.box.push({ id, n }); if (!quiet) toast(`${it.n}: inventário cheio, foi para o guarda-volumes`); A.pickup(); return; }
  if (!quiet) toast(`Pegou: ${it.n}${n > 1 ? ' x' + n : ''}`); A.pickup();
}
function take(id) { const e = G.inv.find(i => i.id === id); if (!e) return; e.n--; if (e.n <= 0) G.inv.splice(G.inv.indexOf(e), 1); }
function addDoc(id, title, body, img) { if (!G.docs.find(d => d.id === id)) G.docs.push({ id, title, body, img }); }
async function readDoc(id, title, body, img, cls) { addDoc(id, title, body, img); await showDoc(title, body, { img, cls: cls || 'paper' }); }
function addMem(id) { if (!G.mem.includes(id)) { G.mem.push(id); A.pickup(); toast(`Lembrança: ${MEMS[id]} (${G.mem.length}/5)`); } if (F.nathanTalk) memObjective(); }
function memObjective() { if (G.mem.length >= 5) objective('leve a Fita 00 à Sala 13, no subsolo'); else objective(`junte as lembranças do Nicolau (${G.mem.length}/5)`); }
function heal(n) { G.hp = Math.min(3, G.hp + n); toast('Condição: ' + condTxt()); A.pickup(); }
const condTxt = () => ['Morto', 'Perigo', 'Cuidado', 'Bem'][G.hp];

/* ---------- HUD ---------- */
function setControls(on) {
  G.controls = on;
  $('#controls').classList.toggle('show', on && !G.hidden);
  if (!on) { input.jx = input.jy = 0; P.vx = P.vy = 0; resetKnob(); }
}
function hud(on) { $('#hud').classList.toggle('show', on); }
function objective(txt) { G.objText = txt || ''; const o = $('#objective'); o.textContent = txt ? 'Objetivo: ' + txt : ''; o.classList.toggle('show', !!txt); }
function setClock(c) { G.clock = c; $('#clock').textContent = c; }
function hideAll() { document.querySelectorAll('.screen').forEach(e => e.classList.remove('show')); }
function show(id) { hideAll(); $(id).classList.add('show'); }
async function chapterCard(top, title, ms = 2600) {
  $('#cardTop').textContent = top; $('#cardTitle').textContent = title;
  $('#card').classList.add('show'); await wait(ms); $('#card').classList.remove('show');
}

/* ==========================================================
   MAPAS: móveis, NPCs, objetos
   ========================================================== */
const prop = (x, y, w, h, draw, o = {}) => Object.assign({ x, y, w, h, draw, solid: 1 }, o);
const obj = (x, y, act, o = {}) => Object.assign({ x, y, act }, o);

function buildHouse() {
  const props = [
    prop(20, 22, 30, 46, () => { rect('#2a1f1a', 20, 22, 30, 46); rect('#5a606b', 23, 25, 24, 10); rect('#26303d', 22, 36, 26, 30); rect('#1e2632', 22, 48, 26, 2); }),
    prop(124, 18, 48, 18, () => { rect('#2b211a', 124, 18, 48, 18); rect('#3a2c22', 124, 18, 48, 2); rect('#bdb6a2', 136, 24, 12, 9); rect('#8a1d1d', 138, 30, 5, 1); circ('#6b5a3a', 162, 25, 5); circ('#e6c98a', 162, 25, 2); }),
    prop(140, 40, 12, 10, () => { rect('#1d1712', 140, 40, 12, 10); rect('#2b211a', 140, 38, 12, 3); }),
    prop(150, 96, 24, 44, () => { rect('#2e231c', 150, 96, 24, 44); rect('#251c16', 152, 98, 9, 40); rect('#251c16', 163, 98, 9, 40); }),
    prop(70, 70, 50, 30, () => { rect('#2b2030', 70, 70, 50, 30); rect('#3a2a3a', 73, 73, 44, 24); }, { floor: 1, solid: 0 }),
    prop(20, 296, 18, 60, () => { rect('#3a2420', 20, 296, 18, 60); rect('#4a2e28', 24, 300, 12, 52); }),
    prop(156, 288, 18, 54, () => { rect('#241b14', 156, 288, 18, 54); for (let i = 0; i < 4; i++) { rect('#171210', 158, 291 + i * 13, 14, 10); rect(['#4a2a1a', '#2a3a2a', '#5a4a2a', '#3a2a4a'][i], 159, 292 + i * 13, 4, 8); } }),
    prop(50, 300, 92, 70, () => { rect('#2e1512', 50, 300, 92, 70); ctx.strokeStyle = '#4a221c'; ctx.lineWidth = 2; ctx.strokeRect(55, 305, 82, 60); }, { floor: 1, solid: 0 }),
    prop(74, 384, 44, 14, () => { rect('#141414', 74, 386, 44, 12); rect('#0d0d0d', 80, 378, 32, 12); if (G.tvOn) { ctx.save(); ctx.beginPath(); ctx.rect(82, 379, 28, 9); ctx.clip(); ctx.globalAlpha = .8; ctx.drawImage(NT(G.t * 20), rnd(-60, 0), rnd(-60, 0)); ctx.globalAlpha = .45; rect('#3c6fb0', 82, 379, 28, 9); ctx.restore(); } }),
    prop(82, 330, 28, 30, () => { rect('#3b2a22', 82, 340, 28, 20); rect('#4a3429', 80, 338, 5, 22); rect('#4a3429', 107, 338, 5, 22); rect('#121212', 87, 342, 18, 12); rect('#4a3429', 82, 333, 28, 8); circ('#0e0c0b', 96, 334, 7); circ('#1b1714', 96, 333, 6); }),
  ];
  const objs = [
    obj(142, 42, () => readDoc('contrato', 'Contrato de trabalho', 'HEX CODEX — Centro de Estudos sobre Comportamento, Memória e Percepção.\n\nCargo: vigia noturno. Turno: das 00h00 às 06h00.\n\nCláusula 13: o funcionário não deve, sob nenhuma circunstância, responder a chamados vindos do subsolo.').then(() => sayP([{ who: 'Reche', text: '...Quem escreve uma cláusula dessas num contrato?' }]))),
    obj(80, 24, () => say([{ who: 'Reche', text: 'Dá pra ver o prédio da Hex Codex daqui. Tem uma luz acesa no último andar.' }, { who: 'Reche', text: 'Estranho. O prédio deveria estar fechado.' }])),
    obj(72, 190, () => say([{ who: '', text: 'A porta do banheiro está trancada.' }, { who: '', text: 'Lá dentro, a torneira pinga. Uma gota a cada segundo.' }])),
    obj(120, 178, () => say([{ who: '', text: 'Uma foto antiga da família.' }, { who: '', text: 'Alguém rabiscou por cima de um dos rostos. Várias vezes.' }])),
    obj(120, 232, () => say([{ who: '', text: 'O relógio do corredor parou à meia-noite.' }])),
  ];
  const zones = [{ test: () => PO.y > 316, fn: fatherTalk }];
  return { props, npcs: [], objs, zones };
}

const hideProp = (x, y, w, h, col = '#3a3f46') => prop(x, y, w, h, () => { rect(col, x, y, w, h); rect('rgba(0,0,0,.25)', x + 2, y + 2, w - 4, h - 4); rect('#888', x + w / 2, y + h / 2 - 1, 1, 3); });
const hideObj = (x, y, name) => obj(x, y, () => hideIn(name), { label: 'Esconder', hide: 1 });

function buildOffice() {
  const props = [
    // segurança
    prop(20, 18, 60, 16, () => {
      rect('#2a2d31', 20, 18, 60, 16); rect('#34383d', 20, 18, 60, 2);
      rect('#0d0d0d', 30, 16, 22, 16); rect('#1a1d22', 32, 18, 18, 11);
      if (G.mode === 'tape' || G.tvGlow) { ctx.globalAlpha = .7; ctx.drawImage(NT(G.t * 20), 0, 0, 18, 11, 32, 18, 18, 11); ctx.globalAlpha = 1; }
      rect('#111', 56, 26, 14, 6); rect('#c0392b', 66, 28, 2, 1);
      const sh = F.ring ? Math.sin(G.t * 40) : 0; rect('#222', 72 + sh, 22, 7, 6); rect('#444', 73 + sh, 21, 5, 2);
    }),
    prop(44, 42, 12, 10, () => { rect('#1d1f23', 44, 42, 12, 10); rect('#2a2d31', 44, 40, 12, 3); }),
    prop(92, 18, 14, 36, () => { rect('#1b1d20', 92, 18, 14, 36); for (let i = 0; i < 3; i++) { rect('#0a0c0e', 94, 21 + i * 11, 10, 8); ctx.globalAlpha = .35; ctx.drawImage(NT(i + (G.t * 12)), 0, 0, 10, 8, 94, 21 + i * 11, 10, 8); ctx.globalAlpha = 1; } }),
    prop(92, 60, 14, 24, () => { rect('#3a3f46', 92, 60, 14, 24); for (let i = 0; i < 3; i++) { rect(F.arqOpen && i === 1 ? '#1a1c20' : '#2c3036', 94, 62 + i * 7, 10, 5); rect('#999', 98, 64 + i * 7, 2, 1); } }),
    prop(F.pushed ? 52 : 20, 58, 16, 28, function () { const x = this.x; rect('#2b3036', x, 58, 16, 28); rect('#20242a', x + 2, 60, 12, 24); rect(F.tio ? '#555' : '#c0a040', x + 12, 70, 2, 3); }),
    prop(62, 80, 24, 12, () => { rect('#4a4f58', 62, 80, 24, 12); rect('#5a606a', 62, 80, 24, 2); txtW('GUARDA-VOLUMES', 74, 88, 3, '#bbb'); }),
    prop(56, 64, 12, 6, () => { if (F.stain) { ctx.fillStyle = 'rgba(30,20,5,.7)'; ctx.beginPath(); ctx.ellipse(62, 67, 6, 3, 0, 0, 7); ctx.fill(); } }, { floor: 1, solid: 0 }),
    // laboratório
    prop(160, 38, 14, 16, () => { rect('#2a2a2a', 160, 38, 14, 16); rect('#3a3a3a', 160, 36, 14, 4); rect('#8a1d1d', 162, 44, 10, 1); }),
    prop(200, 38, 14, 16, () => { rect('#2a2a2a', 200, 38, 14, 16); rect('#3a3a3a', 200, 36, 14, 4); rect('#8a1d1d', 202, 44, 10, 1); }),
    prop(150, 68, 22, 14, () => { rect('#3a3a3a', 150, 68, 22, 14); const a = G.t * 4; [[155, 73], [167, 73]].forEach(([x, y]) => { circ('#111', x, y, 4); ctx.strokeStyle = '#777'; ctx.lineWidth = 0.6; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(a) * 3.5, y + Math.sin(a) * 3.5); ctx.stroke(); }); }),
    prop(180, 72, 30, 12, () => { rect('#8a8e90', 180, 72, 30, 12); rect('#e8e0b0', 192, 75, 8, 6); }),
    hideProp(240, 64, 14, 26, '#7a7e80'),
    // descanso
    prop(292, 52, 14, 34, () => { rect('#3a2a3a', 292, 52, 14, 34); rect('#4a3a4a', 294, 54, 10, 30); }),
    prop(350, 18, 14, 18, () => { rect('#5a1a1a', 350, 18, 14, 18); rect('#222', 353, 26, 8, 6); rect('#f0c040', 352, 20, 10, 3); }),
    prop(312, 18, 22, 12, () => { rect('#111', 312, 18, 22, 12); rect('#1a2230', 314, 20, 12, 8); rect('#c0392b', 330, 24, 2, 1); }),
    prop(340, 80, 24, 12, () => { rect('#4a4f58', 340, 80, 24, 12); rect('#5a606a', 340, 80, 24, 2); txtW('GUARDA-VOLUMES', 352, 88, 3, '#bbb'); }),
    // corredor
    hideProp(118, 114, 14, 10, '#4a4f58'),
    prop(130, 124, 10, 6, () => { if (F.marmita && !F.fus2) { rect('#a0a8b0', 132, 126, 10, 6); rect('#c0392b', 132, 125, 10, 2); } }, { floor: 1, solid: 0 }),
    prop(246, 112, 8, 12, () => { if (F.ch >= 3 && !F.extGot) { rect('#c0392b', 248, 112, 5, 11); rect('#111', 247, 111, 7, 2); } }, { floor: 1, solid: 0 }),
    // recepção
    prop(64, 196, 96, 20, () => { rect('#2c2a28', 64, 196, 96, 20); rect('#3a3734', 64, 196, 96, 3); rect('#111', 120, 199, 14, 9); rect(F.email ? '#2a6a4a' : '#2a4a3a', 121, 200, 12, 6); if (!F.note) { rect('#d8d0b8', 88, 202, 9, 7); rect('#8a1d1d', 89, 204, 6, 1); } }),
    prop(140, 176, 14, 12, () => { rect('#4a4d52', 140, 176, 14, 12); circ('#999', 147, 182, 2.4); if (F.cofre1) rect('#111', 141, 177, 6, 10); }),
    prop(18, 232, 14, 44, () => { for (let i = 0; i < 3; i++) { rect('#1c2a33', 18, 232 + i * 15, 14, 12); rect('#243844', 18, 232 + i * 15, 3, 12); } if (F.paiGone && !has('cartaoN1') && !inBox('cartaoN1') && !F.n1Got) rect('#7fd0ff', 22, 252, 6, 4); }),
    prop(20, 166, 12, 12, () => { rect('#2a2420', 21, 170, 10, 8); circ('#1e3322', 26, 167, 7); circ('#284a2e', 24, 165, 4); }),
    prop(220, 166, 12, 12, () => { rect('#2a2420', 221, 170, 10, 8); circ('#1e3322', 226, 167, 7); circ('#284a2e', 228, 165, 4); }),
    hideProp(200, 260, 16, 26, '#3a3f46'),
    prop(222, 228, 14, 10, () => { rect('#4a3a2a', 222, 228, 14, 10); rect('#5a4a3a', 222, 228, 14, 2); if (!F.dossie) { rect('#8a1d1d', 224, 229, 9, 6); rect('#e8e0c8', 225, 230, 6, 1); } }),
    // lanchonete
    prop(276, 164, 72, 12, () => { rect('#7a5a3a', 276, 164, 72, 12); rect('#9a7a5a', 276, 164, 72, 2); rect('#333', 284, 166, 10, 6); }),
    prop(350, 162, 14, 14, () => { rect('#666', 350, 162, 14, 14); rect(F.power ? '#c86020' : '#3a2a1a', 352, 164, 10, 8); }),
    prop(290, 200, 16, 12, () => { rect('#5a4a3a', 290, 200, 16, 12); }),
    prop(326, 206, 16, 12, () => { rect('#5a4a3a', 326, 206, 16, 12); }),
    hideProp(352, 216, 14, 20, '#b8c0c8'),
    prop(280, 222, 8, 8, () => { if (F.boss) { circ(F.v1 ? '#444' : '#c0392b', 284, 226, 4); rect('#888', 283, 224, 2, 4); } }, { floor: 1, solid: 0 }),
    prop(330, 230, 8, 8, () => { if (F.boss) { circ(F.v2 ? '#444' : '#c0392b', 334, 232, 4); rect('#888', 333, 230, 2, 4); } }, { floor: 1, solid: 0 }),
    prop(296, 178, 8, 8, () => { if (F.boss) { circ(F.v3 ? '#444' : '#c0392b', 300, 182, 4); rect('#888', 299, 180, 2, 4); } }, { floor: 1, solid: 0 }),
    prop(300, 196, 20, 20, () => { if (F.cartLanch && !(CH.on && CH.cart)) drawCart(310, 214, G.t); }, { floor: 1, solid: 0 }),
    // calçada
    prop(36, 334, 6, 6, () => { circ('#111', 39, 337, 3); }),
    prop(290, 336, 20, 12, () => { if (!F.churOn) drawCart(300, 346, G.t); }, { floor: 0, solid: 0 }),
  ];
  const objs = [
    // segurança
    obj(41, 40, vcrAct, { label: 'Videocassete' }),
    obj(76, 38, phoneAct, { label: 'Telefone' }),
    obj(34, 22, () => { F.knows1013 = 1; return readDoc('papel1013', 'Atrás do quadro de chaves', 'Um papel colado com fita, atrás do quadro vazio:\n\n"cofre recepção — 1013"\n\n(regra 2: nunca anote senhas)'); }),
    obj(99, 86, arquivoAct, { label: 'Arquivo' }),
    obj(99, 50, monitorAct),
    obj(F.pushed ? 60 : 28, 90, armarioTioAct),
    obj(74, 96, () => openBox(), { label: 'Guarda-volumes' }),
    obj(62, 70, stainAct, { vis: () => F.stain && !F.peca3 }),
    // laboratório
    obj(161, 88, gravadorAct),
    obj(195, 86, () => say([{ who: '', text: 'Um bilhete na mesa: "velocidades do teste 3: devagar, depressa, normal".' }])),
    obj(222, 22, espelhoAct, { label: 'Espelho' }),
    obj(167, 58, () => say([{ who: '', text: 'Cadeiras de teste com tiras de couro nos braços. Uma delas ainda está morna.' }])),
    hideObj(247, 94, 'armário do laboratório'),
    // descanso
    obj(357, 40, cafeAct),
    obj(304, 22, cofre2Act, { label: 'Cofre' }),
    obj(323, 36, () => saveAct(), { label: 'Videocassete' }),
    obj(352, 96, () => openBox(), { label: 'Guarda-volumes' }),
    // corredor
    obj(26, 118, painelAct, { label: 'Painel' }),
    obj(136, 132, () => { F.fus2 = 1; give('fus2'); say([{ who: '', text: 'Uma marmita aberta, ainda quente. Dentro, no lugar da comida, um fusível.' }, { who: 'Reche', text: '...Pai?' }]); }, { vis: () => F.marmita && !F.fus2 }),
    obj(250, 122, () => { F.extGot = 1; give('extintor'); G.ext += 3; say([{ who: '', text: 'Um extintor de incêndio. Dá pra usar umas três vezes.' }, { who: '', text: 'Use o botão "Extintor" quando o Churreiro estiver perto para atordoá-lo.' }]); }, { vis: () => F.ch >= 3 && !F.extGot }),
    hideObj(125, 130, 'armário de limpeza'),
    obj(80, 128, () => quadroAct(3), { label: 'Quadro' }),
    obj(144, 128, () => quadroAct(4), { label: 'Quadro' }),
    obj(184, 118, () => doorAct('O'), { label: 'Porta' }),
    obj(312, 118, () => doorAct('N'), { label: 'Porta' }),
    obj(264, 118, elevatorAct, { label: 'Elevador' }),
    obj(364, 122, subDoorAct, { label: 'Porta' }),
    // recepção
    obj(92, 222, () => { F.note = 1; say([{ who: '', text: 'Um bilhete na recepção:' }, { who: '', text: '"Reche, seja bem-vindo à Hex Codex. Sua primeira missão: assistir à fita de treinamento na sala de segurança. — Coordenação"' }], () => { if (!F.f01) objective('assista à fita de treinamento na sala de segurança'); }); }, { vis: () => !F.note }),
    obj(127, 222, computerAct, { label: 'Computador' }),
    obj(147, 192, cofre1Act, { label: 'Cofre' }),
    obj(173, 176, () => quadroAct(1), { label: 'Quadro' }),
    obj(200, 176, () => quadroAct(2), { label: 'Quadro' }),
    obj(229, 244, dossieAct, { label: 'Pasta' }),
    obj(106, 166, fotosAct, { vis: () => F.nathanTalk && !G.mem.includes('foto') }),
    obj(30, 256, () => { F.n1Got = 1; give('cartaoN1'); say([{ who: '', text: 'Na cadeira onde o pai estava sentado, um cartão de acesso. Ainda morno.' }]); }, { vis: () => F.paiGone && !F.n1Got }),
    obj(112, 300, () => say([{ who: 'Reche', text: 'Não dá pra ir embora agora. Não sem entender o que está acontecendo.' }]), { vis: () => F.ch >= 2 }),
    hideObj(208, 290, 'armário de arquivo'),
    obj(296, 150, () => doorAct('L'), { label: 'Porta' }),
    // lanchonete
    obj(289, 180, () => { if (F.fus1) return say([{ who: '', text: 'A gaveta do caixa está vazia.' }]); F.fus1 = 1; give('fus1'); readDoc('rel04a', 'Relatório de incidente 04-A', 'O Experimento 04 continua montando o carrinho às 18h, mesmo com a lanchonete fechada. Funcionários relatam cheiro de canela no laboratório.\n\nAção: nenhuma.'); }, { label: 'Caixa' }),
    obj(303, 166, () => say([{ who: '', text: 'Um cartaz desbotado: "Churros do Senhor Versátil — todo dia na porta do Hex Codex! Desde 1994."' }])),
    obj(357, 180, canecaAct, { vis: () => F.nathanTalk && !G.mem.includes('caneca') }),
    hideObj(359, 240, 'freezer'),
    obj(284, 226, () => valveAct(1), { label: 'Registro', vis: () => F.boss && !F.v1 }),
    obj(334, 232, () => valveAct(2), { label: 'Registro', vis: () => F.boss && !F.v2 }),
    obj(300, 186, () => valveAct(3), { label: 'Registro', vis: () => F.boss && !F.v3 }),
    // calçada
    obj(300, 344, () => say([{ who: '', text: 'Um carrinho de churros parado na chuva. Aberto. Ainda está quente.' }, { who: 'Reche', text: 'Quem vende churros a essa hora?' }]), { vis: () => !F.churOn }),
    obj(0, 0, takeKeyFromCart, { label: 'Pegar chave', dyn: () => CH.on && CH.stun > 0 && F.email && !has('chaveOlho') && !inBox('chaveOlho') && !F.olhoOpen ? [CH.x, CH.y - 6] : null }),
  ];
  const zones = [
    { test: () => PO.y < 304 && G.ch === 1, fn() { if (!F.inside) { F.inside = 1; A.bell(0.08); if (!F.note) objective('procure instruções na recepção'); } } },
    { test: () => F.paiEco && Math.hypot(P.x - 26, P.y - 252) < 46, fn: paiVanish, again: 1 },
    { test: () => F.subChaseDone && !F.calledHome && inSafe(P.x, P.y) && PO.x < 120, fn: callHomeEvent, again: 1 },
    { test: () => F.ch === 6 && F.cutDone && !F.boss && !F.bossDone && PO.x > 272 && PO.y > 160 && PO.y < 240, fn: startBoss, again: 1 },
  ];
  return { props, npcs: [paiNPC()], objs, zones };
}
function buildOffice98() { const b = buildOffice(); return { props: b.props.filter(p => p.solid), npcs: [], objs: [], zones: [] }; }
function paiNPC() { return { x: 26, y: 254, vis: () => F.paiEco, draw() { drawPerson(26, 254, 'up', { sit: 1, shirt: '#3a3020', hair: '#1a1410', alpha: 0.85 }); } }; }

function buildSub() {
  const props = [
    prop(20, 18, 72, 12, () => { rect('#3a2e26', 20, 18, 72, 12); for (let i = 0; i < 9; i++) rect(['#5a4a3a', '#4a3a2a', '#6a5a4a'][i % 3], 22 + i * 8, 20, 6, 8); }),
    prop(20, 34, 12, 54, () => { rect('#3a2e26', 20, 34, 12, 54); for (let i = 0; i < 6; i++) rect('#5a4a3a', 22, 36 + i * 9, 8, 7); }),
    prop(62, 60, 24, 14, () => { rect('#4a4f58', 62, 60, 24, 14); for (let i = 0; i < 2; i++) rect('#3a3f46', 64, 62 + i * 6, 20, 4); }),
    prop(136, 36, 16, 16, () => { rect('#2a2a2a', 136, 36, 16, 16); rect('#3a3a3a', 136, 34, 16, 4); if (!F.tioRoom) { rect('#2b3036', 138, 40, 12, 10); } }),
    prop(150, 66, 16, 10, () => { rect('#5a4a3a', 150, 66, 16, 10); }),
    // sala 13: TVs em círculo
    prop(256, 48, 16, 16, () => {
      rect('#2a2a2a', 256, 48, 16, 16); rect('#3a3a3a', 256, 46, 16, 4); if (!F.n3) rect('#ffd84a', 260, 54, 6, 4);
      for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2 - Math.PI / 2, x = 264 + Math.cos(a) * 52, y = 56 + Math.sin(a) * 30; rect('#111', x - 7, y - 6, 14, 11); if (face.gray && (F.nicoScene || F.ch >= 4)) { ctx.globalAlpha = 0.6 + Math.random() * 0.3; ctx.drawImage(F.nicoScene && Math.random() < 0.1 && ready(dist[0]) ? dist[0] : face.gray, x - 6, y - 5, 12, 9); ctx.globalAlpha = 1; } else { ctx.drawImage(NT(i + G.t * 20), 0, 0, 12, 9, x - 6, y - 5, 12, 9); } }
    }, { solid: 1 }),
    // alojamento 17
    prop(18, 242, 24, 12, () => { rect('#4a4a4a', 18, 242, 24, 12); rect('#7a7a72', 20, 244, 20, 8); }),
    prop(54, 248, 16, 12, () => { ctx.fillStyle = F.covered ? '#bdb8ac' : '#a8a296'; ctx.beginPath(); ctx.ellipse(62, 254, 7, 6, 0, 0, 7); ctx.fill(); if (!F.covered) { circ('#2a1e16', 62, 246, 3.5); } else { circ('#bdb8ac', 62, 246, 4); } }),
    prop(76, 258, 8, 6, () => { rect('#e8e0c8', 78, 260, 6, 4); }, { floor: 1, solid: 0 }),
    // gravação
    prop(132, 162, 70, 14, () => { rect('#3a3a3a', 132, 162, 70, 14); for (let i = 0; i < 4; i++) { const x = 140 + i * 16, a = G.t * 3; circ('#111', x, 168, 4); ctx.strokeStyle = '#777'; ctx.lineWidth = .6; ctx.beginPath(); ctx.moveTo(x, 168); ctx.lineTo(x + Math.cos(a + i) * 3.5, 168 + Math.sin(a + i) * 3.5); ctx.stroke(); } rect('#c0392b', 196, 164, 3, 2); }),
  ];
  const objs = [
    obj(328, 246, () => { if (F.subChase && !F.subChaseDone) { F.subChase = 0; return goMap('office', 352, 124, 'left').then(afterSubChase); } goMap('office', 352, 124, 'left'); }, { label: 'Subir' }),
    obj(74, 80, arquivoMortoAct, { label: 'Gaveta' }),
    obj(56, 40, () => say([{ who: '', text: 'Prateleiras cheias de fitas VHS. Todas têm a mesma etiqueta: "lembra".' }])),
    obj(136, 116, () => doorAct('M'), { label: 'Porta' }),
    obj(144, 56, tioRoomAct),
    obj(264, 66, sala13Act, { label: 'Cadeira' }),
    obj(62, 252, helenaAct),
    obj(82, 262, helenaNoteAct, { label: 'Bilhete' }),
    obj(152, 150, () => doorAct('G'), { label: 'Porta' }),
    obj(167, 180, gravacaoAct, { label: 'Console' }),
    obj(200, 130, crachaAct, { vis: () => F.nathanTalk && !G.mem.includes('cracha') }),
  ];
  const npcs = [{ x: 200, y: 128, vis: () => F.nathanTalk && !G.mem.includes('cracha'), draw() { drawPerson(200, 128, 'down', { shirt: '#9aa0a8', hair: '#111', glasses: 1, alpha: 0.45 + Math.sin(G.t * 3) * 0.1 }); } }];
  return { props, npcs, objs, zones: [] };
}

function buildTop() {
  const props = [
    prop(88, 56, 48, 16, () => { rect('#3a2a22', 88, 56, 48, 16); rect('#4a3a2a', 88, 56, 48, 2); rect('#e8e0c8', 96, 60, 10, 7); }),
    prop(180, 28, 16, 14, () => { rect('#4a4d52', 180, 28, 16, 14); circ('#999', 188, 35, 2.5); }),
    prop(20, 34, 24, 14, () => { rect('#2a2d31', 20, 34, 24, 14); rect('#111', 26, 30, 12, 8); rect('#2a6a4a', 27, 31, 10, 5); }),
    prop(150, 2, 46, 12, () => {}, { floor: 1, solid: 0 }),
  ];
  const npcs = [{ x: 112, y: 52, vis: () => !F.nathanGone, draw() { drawPerson(112, 52, 'up', { sit: 1, shirt: '#3a3a44', hair: '#8a8a8a', scale: 1.25 }); } }];
  const objs = [
    obj(112, 64, nathanAct, { label: 'Falar', vis: () => !F.nathanGone }),
    obj(188, 48, () => cofreTopAct(), { label: 'Cofre' }),
    obj(32, 56, computerTopAct, { label: 'Computador' }),
    obj(101, 72, () => readDoc('memo', 'Memorando do Nathan', 'O 04 não é uma cópia do Senhor Versátil. É o próprio Senhor Versátil, que entrou no prédio no dia 13.\n\nNão é para ninguém saber disso.\n\n— N.')),
    obj(104, 120, () => goMap('office', 264, 126, 'down'), { label: 'Elevador' }),
  ];
  const zones = [{ test: () => !F.nathanTalk && PO.y < 100, fn: nathanAct }];
  return { props, npcs, objs, zones };
}

const PO = { get x() { return G.map.ux(P.x); }, get y() { return G.map.uy(P.y); } }; // posição do jogador em coordenadas do roteiro
function loadMap(name, x, y, dir) {
  const m = MAPS[name]; G.map = m; P.x = m.wx(x); P.y = m.wy(y); G.visited[name] = 1; P.vx = P.vy = 0; P.dir = dir || 'down'; P.phase = 0; P.lastStep = 0; G.near = null;
  const b = name === 'house' ? buildHouse() : name === 'office' ? buildOffice() : name === 'sub' ? buildSub() : name === 'top' ? buildTop() : name === 'office98' ? buildOffice98() : { props: [], npcs: [], objs: [], zones: [] };
  G.props = b.props; G.npcs = b.npcs; G.objs = b.objs; G.zones = b.zones.map(z => Object.assign({ done: false }, z));
  $('#bA').classList.remove('show');
  updateCamera(true);
}
async function goMap(name, x, y, dir) {
  setControls(false); G.fadeTarget = 1; await wait(450);
  loadMap(name, x, y, dir); G.fadeTarget = 0; await wait(250);
  if (G.mode === 'explore') setControls(true);
}

/* ==========================================================
   AÇÕES
   ========================================================== */
async function doorAct(c) {
  const m = G.map, d = m.doors[c];
  if (!d || doorOpen(m, c)) return;
  if (c === 'G') {
    const v = await keypad('Sala de Gravação — senha', 4);
    if (v === '2208') { G.open.push('sub:G'); A.unlock(); toast('Sala de Gravação aberta'); } else if (v !== null) A.wrong();
    return;
  }
  if (has(d.key)) {
    G.open.push(m.name + ':' + c); A.unlock(); take(d.key);
    toast(`${d.name}: aberta. ${ITEMS[d.key].n} descartada.`);
    if (c === 'O') F.olhoOpen = 1;
    return;
  }
  A.locked();
  const need = ITEMS[d.key].n;
  say([{ who: '', text: `${d.name}. Trancada. O símbolo na fechadura pede: ${need}.` }].concat(inBox(d.key) ? [{ who: '', text: `(A ${need} está no guarda-volumes.)` }] : []));
}
async function subDoorAct() {
  if (doorOpen(G.map, 'S')) return goMap('sub', 316, 250, 'left');
  let put = 0;
  ['peca1', 'peca2', 'peca3'].forEach((p, i) => { if (has(p)) { take(p); F[p + 'In'] = 1; put++; } });
  const n = ['peca1', 'peca2', 'peca3'].filter(p => F[p + 'In']).length;
  if (put) { A.unlock(); toast(`Peças encaixadas: ${n}/3`); }
  if (n === 3) {
    G.open.push('office:S'); F.subOpen = 1;
    await sayP([{ who: '', text: 'A terceira peça encaixa. A porta abre com um chiado.' }, { who: '', text: 'O ar que sobe da escada cheira a canela.' }]);
    objective('explore o subsolo'); checkpoint();
    return;
  }
  if (!put) { A.locked(); say([{ who: '', text: 'Porta do subsolo. Três encaixes hexagonais, ' + n + ' preenchido(s).' }, { who: '', text: 'Na placa: "AS PORTAS DO SUBSOLO DEVEM PERMANECER FECHADAS."' }]); }
}
async function elevatorAct() {
  if (!F.elevOk) {
    if (!has('cartaoN3')) { A.locked(); return say([{ who: '', text: 'O elevador. Uma folha colada: "FORA DE SERVIÇO". O painel pede um cartão de nível 3.' }]); }
    const v = await keypad('Elevador — senha de 4 dígitos', 4);
    if (v !== '0703') { if (v !== null) A.wrong(); return; }
    F.elevOk = 1; take('cartaoN3'); A.unlock(); toast('Elevador liberado');
  }
  await sayP([{ who: '', text: 'O elevador sobe devagar. A música de espera é a mesma das fitas de treinamento.' }]);
  goMap('top', 104, 114, 'up');
}
async function vcrAct() {
  if (!F.f01) {
    await sayP([{ who: '', text: 'Uma TV antiga ligada a um videocassete. Tem uma fita dentro.' }, { who: '', text: 'Na etiqueta: "TREINAMENTO 01 — ASSISTIR ANTES DO PRIMEIRO TURNO".' }, { who: 'Reche', text: 'Vamos ver isso.' }]);
    F.f01 = 1; return startTape('f01', afterF01);
  }
  const tapes = ['fita02', 'fita03', 'fita04', 'fita12'].filter(has);
  const opts = tapes.map(t => 'Assistir: ' + ITEMS[t].n);
  if (has('fita')) opts.push('Gravar fita de ocorrência (salvar)');
  opts.push('Sair');
  const i = await ask('O videocassete da sala de segurança.', opts);
  if (i < tapes.length) { const t = tapes[i]; take(t); return startTape('f' + t.slice(4), () => afterTape(t)); }
  if (opts[i].startsWith('Gravar')) return doSave();
}
async function saveAct() {
  const opts = has('fita') ? ['Gravar fita de ocorrência (salvar)', 'Sair'] : ['Sair'];
  const i = await ask(has('fita') ? 'Um videocassete. Dá pra gravar uma fita de ocorrência.' : 'Um videocassete. Você precisa de uma fita virgem para gravar.', opts);
  if (opts[i].startsWith('Gravar')) doSave();
}
function doSave() { take('fita'); saveGame(); A.tone(880, 0.3, 0.06); say([{ who: '', text: 'Você grava uma fita de ocorrência. (Jogo salvo)' }]); }
async function phoneAct() {
  if (F.ring) { F.ring = 0; const fn = F.ringFn; F.ringFn = null; if (ringFns[fn]) ringFns[fn](); return; }
  if (F.paiGone && !F.calledHome1) {
    F.calledHome1 = 1;
    return say([{ who: '', text: 'Você liga para casa. Chama, chama...' }, { who: 'Pai', text: 'Alô? ...Reche? Que horas são, filho?' }, { who: 'Reche', text: 'Pai... você tá em casa?' }, { who: 'Pai', text: 'Claro que tô. Tava dormindo. Aconteceu alguma coisa?' }, { who: 'Reche', text: '...Não. Nada. Volta a dormir.' }]);
  }
  say([{ who: '', text: 'O telefone da sala de segurança. Só toca, nunca faz ligação.' }]);
}
function ringPhone(fn) { F.ring = 1; F.ringFn = fn; objective('atenda o telefone da sala de segurança'); }
async function monitorAct() {
  if (!CH.on) return say([{ who: '', text: 'Monitores das câmeras de segurança. Câmera 4, subsolo: só estática.' }]);
  const area = areaName(CH.map, CH.x, CH.y);
  say([{ who: '', text: `Monitores das câmeras. Numa das telas, o Churreiro está ${area}.` }]);
}
function areaName(map, x, y) {
  if (map === 'sub') return 'no subsolo';
  if (MAPS[map]) { x = MAPS[map].ux(x); y = MAPS[map].uy(y); }
  const tx = x / T, ty = y / T;
  if (ty < 6) return tx < 7 ? 'na sala de segurança' : tx < 16 ? 'no laboratório' : 'na sala de descanso';
  if (ty < 9) return 'no corredor';
  if (tx > 16) return 'na lanchonete';
  return 'na recepção';
}
async function arquivoAct() {
  if (F.arqOpen) return say([{ who: '', text: 'O arquivo está vazio agora.' }]);
  if (!has('cartaoN1')) { A.locked(); return say([{ who: '', text: 'Um arquivo de metal com leitor de cartão. Pede o Cartão Nível 1.' }]); }
  take('cartaoN1'); F.arqOpen = 1; A.unlock();
  give('fita02');
  await readDoc('exp04', 'Ficha — Experimento 04', 'Lembrança compartilhada por 31 de 31 voluntários.\n\nOrigem: vendedor ambulante na entrada do prédio.\n\nEstabilidade: muito alta. Agressividade: não observada.', 'img/churreiro.jpg');
  objective('assista à Fita 02 no videocassete');
}
async function armarioTioAct() {
  if (F.tio) { if (F.stain && !F.pushed) return stainAct(); return say([{ who: '', text: 'O armário do tio. Vazio.' }]); }
  const v = await keypad('Cadeado de 3 dígitos', 3);
  if (v !== '047') { if (v !== null) A.wrong(); return; }
  F.tio = 1; A.unlock();
  give('peca1'); give('moeda'); give('fita');
  await sayP([{ who: '', text: 'Dentro: uma jaqueta de vigia com o crachá "ADEMIR", uma lanterna melhor e um caderno de ocorrências.' }, { who: 'Reche', text: 'Ademir... É o tio. O pai nunca falou que ele trabalhou aqui.' }]);
  await readDoc('cadTio', 'Caderno do tio Ademir', 'Noite 1: o carrinho de churros na porta de novo. Ninguém vende churros de madrugada.\n\nNoite 9: ele não entra nas salas seguras. Fica na porta tocando o sino.\n\nÚltima página: "Escondi as outras duas peças onde ele não entra. Ele me chamou pelo nome. Com a voz do meu irmão. Eu fui ver."');
  setTimeout(() => ringPhone('coord3'), 1500);
}
async function stainAct() {
  if (F.peca3) return;
  if (!F.pushed) {
    const i = await ask('Uma mancha de óleo no teto, bem em cima deste ponto. Tem algo escondido no forro. Alto demais para alcançar.', ['Empurrar o armário até aqui', 'Deixar']);
    if (i === 0) { F.pushed = 1; A.burst(0.6, 'lowpass', 300, 0.4); const p = G.props.find(p => p.h === 28 && p.y === 58); if (p) p.x = 52; G.objs.find(o => o.act === armarioTioAct).x = 60; toast('Você empurrou o armário'); }
    return;
  }
  F.peca3 = 1; give('peca3');
  say([{ who: '', text: 'Você sobe no armário e abre o forro. Lá dentro, embrulhada num pano, a terceira peça.' }]);
}
async function gravadorAct() {
  if (F.knows047) return readDoc('voz047', 'Gravador de rolo', 'A voz do tio Ademir, no meio das outras: "zero... quatro... sete".');
  const sp = ['Devagar', 'Depressa', 'Normal'], seq = [];
  await sayP([{ who: '', text: 'Um gravador de rolo ainda ligado. Repete "lembra" na voz de várias pessoas.' }]);
  for (let k = 0; k < 3; k++) { const i = await ask(`Velocidade ${k + 1} de 3:`, sp); seq.push(i); A.static(0.2, 0.1); }
  if (seq.join() === '0,1,2') { F.knows047 = 1; A.tone(300, 0.4, 0.08); await readDoc('voz047', 'Gravador de rolo', 'Uma das vozes fica clara. É o tio Ademir:\n\n"Se for você, moleque... zero... quatro... sete."'); }
  else { A.wrong(); say([{ who: '', text: 'Só chiado. Talvez outra ordem.' }]); }
}
async function espelhoAct() {
  if (!F.n2Got) { F.n2Got = 1; give('cartaoN2'); return say([{ who: '', text: 'Quando você passa na frente, o reflexo demora meio segundo para acompanhar.' }, { who: '', text: 'Na gaveta embaixo do espelho, um cartão de acesso.' }]); }
  if (F.nathanTalk && !G.mem.includes('bilhete')) return say([{ who: '', text: 'Talvez, se você ficar parado na frente dele um tempo...' }]);
  say([{ who: '', text: 'Seu reflexo sorri um pouco depois de você.' }]);
}
async function cafeAct() {
  F.cafes = (F.cafes || 0);
  if (F.cafes >= 2) return say([{ who: '', text: 'A máquina de café está vazia.' }]);
  F.cafes++; give('cafe');
}
async function cofre2Act() {
  if (F.peca2) return say([{ who: '', text: 'O cofre está vazio.' }]);
  const v = await keypad('Cofre de parede — 4 dígitos', 4);
  if (v === '1994') { F.peca2 = 1; A.unlock(); give('peca2'); give('kit'); } else if (v !== null) A.wrong();
}
async function cofre1Act() {
  if (F.cofre1) return say([{ who: '', text: 'O cofre da recepção está vazio.' }]);
  const v = await keypad('Cofre da recepção — 4 dígitos', 4);
  if (v !== '1013') { if (v !== null) A.wrong(); return; }
  F.cofre1 = 1; A.unlock(); give('chaveLanch'); give('fita');
  setTimeout(paiRadio, 2500);
}
async function painelAct() {
  if (F.power) return say([{ who: '', text: 'O painel está funcionando.' }]);
  const n = (has('fus1') ? 1 : 0) + (has('fus2') ? 1 : 0);
  if (n < 2) return say([{ who: '', text: `Painel elétrico da ala leste. Faltam fusíveis (${n}/2).` }]);
  take('fus1'); take('fus2'); F.power = 1; A.unlock(); A.thud();
  await sayP([{ who: '', text: 'As luzes da ala leste acendem, uma por uma, até o fim do corredor.' }]);
  churIntro();
}
async function computerAct() {
  if (F.email) return readDoc('email', 'E-mail — 1998', 'De: Nathan\nPara: equipe\n\nA chave do laboratório fica com quem mais lembra das pessoas daqui.\n\nNão me perguntem quem.');
  if (F.ch < 3) return say([{ who: '', text: 'O computador da recepção pede uma senha de 6 letras.' }]);
  const v = await keypad('Computador — senha (6 letras)', 6, 'alpha');
  if (v !== 'LEMBRA') { if (v !== null) A.wrong(); return; }
  F.email = 1; A.unlock();
  await readDoc('email', 'E-mail — 1998', 'De: Nathan\nPara: equipe\n\nA chave do laboratório fica com quem mais lembra das pessoas daqui.\n\nNão me perguntem quem.');
  await sayP([{ who: 'Reche', text: 'Quem mais lembra das pessoas daqui... O cara dos churros. A chave tá no carrinho dele.' }]);
  objective('pegue a Chave do Olho no carrinho do Churreiro (atordoe ele com o extintor)');
}
async function takeKeyFromCart() { give('chaveOlho'); objective('abra o Laboratório de Percepção (porta do olho)'); }
async function fotosAct() {
  await sayP([{ who: '', text: 'Um quadro com quatro fotos da empresa, fora de ordem. Datas no verso: 1994, 1996, 1997 e 1998.' }]);
  const order = [];
  const left = ['1997', '1994', '1998', '1996'];
  while (left.length) { const i = await ask(`Qual vem ${['primeiro', 'em segundo', 'em terceiro', 'por último'][order.length]}?`, left.slice()); order.push(left.splice(i, 1)[0]); }
  if (order.join() === '1994,1996,1997,1998') { F.fotoOk = 1; addMem('foto'); say([{ who: '', text: 'Atrás da última foto, outra foto escondida: o Nicolau sorrindo, sem nenhum rabisco.' }]); }
  else { A.wrong(); say([{ who: '', text: 'Não parece certo.' }]); }
}
async function canecaAct() {
  if (!F.power) return say([{ who: '', text: 'A fritadeira está desligada.' }]);
  await sayP([{ who: '', text: 'Você abre a fritadeira fria. Dentro, uma caneca com o nome "NICOLAU".' }]);
  addMem('caneca'); A.bell(0.25); CH.lastSeen = { x: P.x, y: P.y }; CH.state = 'chase';
}
async function arquivoMortoAct() {
  if (F.esp) return say([{ who: '', text: 'A gaveta está vazia.' }]);
  F.esp = 1; give('chaveEsp');
  await readDoc('rel04f', 'Relatório de incidente 04-F', 'O 04 passou a reagir a vigias. Três vigias desligados desde março.\n\nRecomendação: manter as portas trancadas e não aceitar nada dele.');
  await readDoc('fichaReche', 'Ficha de voluntário', `31 fichas, todas marcadas "não localizado". A última:\n\nNome: RECHE\nData: hoje\nStatus: em andamento`);
}
async function tioRoomAct() {
  F.tioRoom = 1;
  await sayP([{ who: '', text: 'O tio Ademir está sentado de costas na cadeira de teste.' }, { who: '', text: 'Quando a lanterna o ilumina, não há ninguém. Só a jaqueta dele e um gravador de bolso.' }]);
  await readDoc('fitaTio', 'Gravação do tio', '"Moleque, se você achar isso... o Nathan usava o aniversário do Nicolau pra tudo. Senha do elevador, do cofre, de tudo. Sete de março. Zero sete, zero três."\n\n"E não aceita nada do homem dos churros."');
}
async function helenaAct() {
  if (F.covered) return say([{ who: '', text: 'Descansa, Helena.' }]);
  const i = await ask('A voluntária Helena está sentada no chão, encostada na parede, imóvel. Ao lado dela há um bilhete dobrado.', ['Cobrir o rosto dela com o lençol', 'Deixar']);
  if (i === 0) { F.covered = 1; say([{ who: 'Reche', text: 'Descansa, Helena.' }]); }
}
async function helenaNoteAct() {
  await readDoc('helena', 'Bilhete da Helena', 'Meu nome é Helena. Eu sou a voluntária 17. Eles disseram que era um estudo sobre memória e que eu voltaria para casa em duas semanas. Faz cinco meses.\n\nEu vi o que acontece com quem fica muito tempo na cadeira. Primeiro você esquece o seu endereço, depois o rosto da sua mãe. Depois alguém no corredor começa a usar o seu rosto.\n\nHoje à noite eu ouvi dois funcionários conversando na porta. Um reclamou que a sala de gravação tem senha nova e que ninguém consegue decorar. O outro riu e disse que é fácil, que é o dia e o mês do primeiro teste do doutor Nicolau: 2208.\n\nSe alguém ler isso: entra na sala de gravação e desliga tudo. Eu não tenho mais força. Eu quero ir embora sendo eu.');
}
async function gravacaoAct() {
  if (F.grav) return say([{ who: '', text: 'O console ainda roda fitas sem fim.' }]);
  F.grav = 1; give('fita12'); G.ext += 2; if (!has('extintor')) give('extintor'); else toast('Extintor recarregado (+2)');
  await readDoc('fichaHelena', 'Ficha — Voluntária 17', 'Helena. Status: desligada.\n\nA data é a mesma do bilhete.');
}
async function crachaAct() {
  if (!G.mem.includes('caneca')) return say([{ who: '', text: 'Um eco do Nicolau, mais jovem, parado no corredor. Ele olha para as suas mãos vazias, como se esperasse alguma coisa.' }]);
  await sayP([{ who: '', text: 'Você mostra a caneca. O eco sorri, tira o crachá do peito e entrega para você.' }, { who: 'Nicolau', text: 'Valeu. Eu tinha esquecido onde deixei.' }, { who: '', text: 'Ele se desfaz como fumaça.' }]);
  addMem('cracha');
}
async function cofreTopAct() {
  if (G.mem.includes('festa')) return say([{ who: '', text: 'O cofre está vazio.' }]);
  const v = await keypad('Cofre do escritório — 2 dígitos', 2);
  if (v === '13') { A.unlock(); addMem('festa'); say([{ who: '', text: 'Dentro do cofre, uma fita: "Festa de fim de ano — 1997". Na foto da capa, o Nicolau e o Nathan rindo juntos.' }]); }
  else if (v !== null) { A.wrong(); say([{ who: '', text: '(Dica: quantas pessoas havia na foto da Fita 04, contando o buraco?)' }]); }
}
async function computerTopAct() {
  if (F.clara) return readDoc('clara', 'Pasta: CLARA', 'Centenas de arquivos de áudio. Todos com o mesmo nome: "clara_teste_###".\n\nO último foi gravado em 13/10/1998, às 03:00. Dura 4 segundos. É uma menina rindo.');
  const v = await keypad('Computador do Nathan — senha (5 letras)', 5, 'alpha');
  if (v === 'CLARA') { F.clara = 1; A.unlock(); computerTopAct(); } else if (v !== null) A.wrong();
}
async function quadroAct(n) {
  const img = ['', 'img/quadro1.jpg', 'img/quadro2.jpg', 'img/quadro3.jpg', 'img/quadro4.jpg'][n];
  const titles = ['', 'Quadro: A filha', 'Quadro: Os dias seguintes', 'Quadro: A ideia', 'Quadro: O plano'];
  if (F['q' + n]) return showDoc(titles[n], 'Você já entrou nesse quadro.', { img, cls: 'pic' });
  setControls(false); A.static(0.25, 0.12); G.flash = 0.5;
  if (n === 1) startMG(MG_DRIVE, async () => { F.q1 = 1; addDoc('laco', 'Laço da Clara', 'Um laço amarelo de cabelo. Você saiu do quadro com ele na mão.\n\nO nome dela era Clara.'); toast('Arquivo: Laço da Clara'); await sayP([{ who: 'Reche', text: 'Clara... A filha dele.' }]); setControls(true); });
  if (n === 2) startMG(MG_LUTO, async () => { F.q2 = 1; await readDoc('geladeira', 'Lista na geladeira', 'Na letra do Nicolau, presa com um ímã de joaninha:\n\nCOISAS DA CLARA PRA NÃO ESQUECER\n— ri de boca fechada\n— laço amarelo, sempre do lado direito\n— pede a música do carro duas vezes\n— tem medo do escuro: deixar a luz do corredor acesa\n— a pergunta: "e se eu esquecer?"'); await sayP([{ who: 'Reche', text: 'Ele não tava louco. Ele tava com saudade.' }]); setControls(true); });
  if (n === 3) startMG(MG_IDEIA, async () => { F.q3 = 1; await readDoc('lembra', 'Projeto LEMBRA', 'Anotação do Nicolau:\n\n1. Gravar em fita tudo que eu lembro da Clara.\n2. 30 voluntários assistem às fitas todos os dias.\n3. A máquina junta as lembranças de todos.\n4. Quando todos lembrarem dela igual, ela volta.\n\nNinguém pode saber o nome dela. Nem o Nathan.'); await sayP([{ who: 'Reche', text: 'LEMBRA... É a palavra que eles repetem nas fitas.' }]); setControls(true); });
  if (n === 4) startMG(MG_PLANO, async () => { F.q4 = 1; give('gravador'); await readDoc('verso', 'Verso da foto', 'Turma 04 — primeiro dia — 22/08/1998\n\nUma lista de nomes escrita à mão. Um deles está circulado: "Helena (17)".'); await sayP([{ who: 'Reche', text: 'O Nathan tentou parar ele.' }]); setControls(true); });
}

/* ==========================================================
   HISTÓRIA
   ========================================================== */
async function startGame() {
  hideAll(); A.init(); Voice.unlock();
  try { if (document.fonts) ['VT323', 'Oswald'].forEach(f => document.fonts.load(`20px '${f}'`)); } catch (e) {}
  F = { ch: 1 }; G.ch = 1; G.inv = []; G.box = []; G.docs = []; G.mem = []; G.open = []; G.hp = 3; G.ext = 0; G.hidden = null;
  CH.on = false; G.mode = 'intro'; G.fade = 1; G.fadeTarget = 1; G.tvOn = true; G.flashlight = false; P.look = {};
  loadMap('house', 62, 84, 'down'); objective(''); setClock('22:00');
  A.drone(0.6, 2);
  A.music('ninar', 0.45);
  await chapterCard('Ruy Othake Project IV', 'Capítulo 1 — A Vaga');
  hud(true); G.fadeTarget = 0; A.drone(1, 3);
  await wait(1500);
  say([
    { who: 'Reche', text: '...Não consigo dormir.' },
    { who: 'Reche', text: 'Hoje eu começo na Hex Codex. Meu primeiro emprego de verdade.' },
    { who: 'Reche', text: 'Vigia noturno. Seis horas sozinho num centro de pesquisa.' },
    { who: 'Reche', text: 'Comportamento, memória, percepção... Nem sei direito o que eles estudam lá.' },
  ], async () => {
    await wait(1300); callFather(true); await wait(2600); P.dir = 'down';
    say([{ who: 'Reche', text: '...Pai?' }], () => { G.mode = 'explore'; G.lastCall = G.t; setControls(true); objective('vá até a sala'); });
  });
}
function callFather(big) {
  G.lastCall = G.t; G.calls = (G.calls || 0) + 1; A.play('pai', 1.4);
  if (big) { A.thud(); G.shake = 1; vibrate([80, 60, 200]); } else G.shake = 0.35;
  const s = $('#shout'); s.textContent = big ? 'Ó RECHEEEEE!' : 'Ó RECHEEE!';
  s.style.fontSize = big ? '' : 'clamp(24px,7vw,48px)';
  s.classList.remove('show'); void s.offsetWidth; s.classList.add('show');
}
function fatherTalk() {
  G.mode = 'talk'; setControls(false); objective(''); P.dir = 'down';
  say([
    { who: 'Pai', text: 'Então é hoje, né? Primeiro dia na Hex Codex.' },
    { who: 'Reche', text: 'É. Começo à meia-noite.' },
    { who: 'Pai', text: 'Boa sorte, filho. Tô orgulhoso de você.' },
    { who: 'Pai', text: 'Vai lá. E se cuida.' },
  ], goToWork);
}
async function goToWork() {
  G.mode = 'transit'; hud(false);
  G.fadeTarget = 1; A.drone(0.4, 2); A.musicStop(1.5);
  await wait(1600);
  loadMap('office', 112, 350, 'up'); G.flashlight = true; G.tvOn = false; setClock('23:48');
  await chapterCard('23:48', 'Hex Codex', 2400);
  hud(true); G.fadeTarget = 0; A.drone(1, 3);
  await wait(1400);
  G.mode = 'explore';
  say([{ who: 'Reche', text: 'Então é aqui.' }, { who: 'Reche', text: 'Todas as luzes apagadas. Ainda bem que trouxe a lanterna.' }], () => objective('entre no prédio'));
}
async function afterF01() {
  hud(true); G.fade = 1; G.fadeTarget = 0; G.tvGlow = true;
  await wait(1000);
  await sayP([{ who: 'Reche', text: '...' }, { who: 'Reche', text: 'Que diabos foi aquilo?' }, { who: 'Reche', text: 'Nicolau... Ele era um dos donos? E aquela mulher chorando?' }]);
  G.tvGlow = false;
  await chapterCard('00:00', 'Capítulo 2 — O Primeiro Turno', 2200);
  F.ch = 2; G.ch = 2; setClock('00:00'); checkpoint();
  A.ring(); ringPhone('coord1');
}
const ringFns = {
  async coord1() {
    await sayP([
      { who: 'Coordenação', text: 'Boa noite, Reche. Que bom que você assistiu à fita inteira. A maioria não assiste.' },
      { who: 'Coordenação', text: 'O prédio está sem energia na ala leste. O quadro de chaves está... vazio, eu sei. Os outros vigias tinham mania de levar as chaves. Você vai encontrá-las.' },
      { who: 'Reche', text: 'Isso é normal?' },
      { who: 'Coordenação', text: 'Aqui é.' },
    ]);
    objective('religue a energia da ala leste (painel no corredor)');
  },
  async coord3() {
    await sayP([
      { who: 'Coordenação', text: 'Você não deveria ter aberto aquele armário, Reche.' },
      { who: 'Coordenação', text: 'Mas tudo bem. Agora a gente começa a parte importante. Tem uma fita nova no videocassete.' },
    ]);
    F.ch = 4; G.ch = 4; setClock('03:00'); give('fita03'); objective('assista à Fita 03 no videocassete');
    await chapterCard('03:00', 'Capítulo 4 — O Subsolo', 2000); checkpoint();
  },
};
async function paiRadio() {
  if (F.paiCalled) return; F.paiCalled = 1;
  setClock('00:40');
  await sayP([{ who: '', text: 'O rádio da cintura chia.' }, { who: 'Pai', text: 'Reche? Vim te trazer a marmita. Deixei ali no corredor pra você. Tô aqui na recepção.' }, { who: 'Reche', text: '...Pai? Como você entrou aqui?' }]);
  F.paiEco = 1; F.marmita = 1;
  objective('pegue os fusíveis (lanchonete e corredor) e religue o painel');
}
async function paiVanish() {
  if (!F.paiEco) return;
  F.paiEco = 0; F.paiGone = 1; A.static(0.6, 0.2);
  await sayP([{ who: 'Reche', text: 'Pai?' }, { who: '', text: 'A cadeira está vazia. Só sobrou o calor no assento e um cheiro de canela.' }]);
}
async function churIntro() {
  setClock('01:10'); setControls(false);
  CH.on = true; CH.map = 'office'; chPut(21.5 * T, 7.8 * T); CH.state = 'intro'; CH.cart = true; CH.stun = 0; CH.waitT = 0;
  F.churOn = 1; A.bell(0.3); await wait(600);
  P.dir = 'right';
  await sayP([{ who: '', text: 'Um rangido de rodas. No fim do corredor, parado embaixo da luz...' }, { who: 'Churreiro', text: 'Olha o churros! Quentinho!' }]);
  objective('volte para a sala de segurança!'); CH.state = 'chase'; setControls(true);
}
async function afterTape(t) {
  hud(true);
  if (t === 'fita02' && F.ch < 3) {
    F.ch = 3; G.ch = 3; setClock('01:30');
    await chapterCard('01:30', 'Capítulo 3 — Ecos', 2000); checkpoint();
    await sayP([{ who: 'Reche', text: '"Lembra, lembra, lembra"... A voluntária repetia isso.' }]);
    objective('descubra a senha do computador da recepção');
  } else if (t === 'fita03') {
    F.stain = 1;
    await sayP([{ who: 'Reche', text: 'Três fechaduras... "Escondi as outras duas peças onde ele não entra".' }, { who: 'Reche', text: 'Onde ele não entra: as salas seguras.' }]);
    objective('encontre as três Peças Hexagonais (onde ele não entra)');
  } else if (t === 'fita04') {
    await sayP([{ who: 'Reche', text: 'Todos com o Nicolau recortado. Até na foto da festa.' }]);
    objective('suba ao último andar (elevador no corredor)');
  } else if (t === 'fita12') {
    await sayP([{ who: 'Reche', text: 'Ele sumiu da cadeira. Bem na frente da câmera.' }]);
  }
  setControls(true);
}
async function sala13Act() {
  if (!F.n3) {
    F.n3 = 1; F.nicoScene = 1; give('cartaoN3');
    await sayP([
      { who: '', text: 'Os televisores em volta da cadeira mostram o rosto do Nicolau. Todos falam ao mesmo tempo.' },
      { who: 'Nicolau', text: 'Eu me lembrei de mim mesmo com tanta força que fiquei aqui. O Nathan desligou a máquina com o meu corpo do lado de fora.' },
      { who: 'Nicolau', text: 'Ele continua trazendo vigias porque a máquina precisa de alguém lembrando. Quando você lembra de alguém aqui embaixo, essa pessoa acorda.' },
      { who: 'Nicolau', text: 'O homem dos churros foi o primeiro que todo mundo lembrou. Ele não sabe que morreu. Ele só quer que alguém compre um churros.' },
    ]);
    A.play('choro', 0.8); A.bell(0.4); G.shake = 0.6;
    await sayP([{ who: '', text: 'O sino. Lá no corredor. Ele desceu.' }]);
    A.stop('choro');
    CH.on = true; CH.map = 'sub'; chPut(4.5 * T, 11 * T); CH.state = 'chase'; CH.cart = false; CH.stun = 0; CH.waitT = 0;
    F.subChase = 1; objective('fuja! volte para a escada (sala do canto)');
    return;
  }
  if (F.ch >= 5 && has('fita00')) {
    if (G.mem.length < 5) { const i = await ask(`Você tem ${G.mem.length} de 5 lembranças. Começar a Fita 00 mesmo assim?`, ['Começar', 'Ainda não']); if (i) return; }
    return startFinal();
  }
  if (F.cutDone && F.bossDone) return resumeFinal();
  say([{ who: '', text: 'A cadeira de teste no meio dos televisores.' }]);
}
async function afterSubChase() {
  F.subChaseDone = 1; CH.map = 'office'; chPut(40, 280); CH.state = 'patrol'; CH.cart = false; F.cartLanch = 1;
  await sayP([{ who: '', text: 'Você bate a porta do subsolo. Do outro lado, o sino toca até parar.' }]);
  objective('volte para a sala de segurança');
}
async function callHomeEvent() {
  if (F.calledHome) return; F.calledHome = 1; setControls(false);
  await sayP([
    { who: '', text: 'De volta à sala de segurança, você liga para casa. O telefone toca até cair.' },
    { who: '', text: 'Na terceira tentativa, a secretária eletrônica atende com a voz do pai:' },
    { who: 'Pai', text: '"Fui trabalhar mais cedo."', slow: 1 },
    { who: 'Reche', text: 'O pai não trabalha há três anos.' },
  ]);
  F.ch = 5; G.ch = 5; setClock('04:00'); give('fita04');
  await chapterCard('04:00', 'Capítulo 5 — Nathan', 2000); checkpoint();
  objective('assista à Fita 04 e depois suba ao último andar (elevador)'); setControls(true);
}
async function nathanAct() {
  if (!F.nathanTalk) {
    F.nathanTalk = 1; setControls(false);
    await sayP([
      { who: 'Nathan', text: 'Boa noite, Reche. Você foi o primeiro a descer e voltar.' },
      { who: 'Reche', text: 'Era você no telefone esse tempo todo.' },
      { who: 'Nathan', text: 'Alguém precisava cuidar do prédio. O Nicolau não pode sair, e eu não posso entrar. A máquina só desliga se alguém lembrar dele inteiro, do jeito que ele era. Eu tentei por vinte e oito anos. Eu só consigo lembrar do acidente.' },
      { who: 'Reche', text: 'Cadê meu pai?' },
      { who: 'Nathan', text: 'Você lembrou dele agora há pouco, lá embaixo. Com força. Agora ele também está no subsolo. O que está na sua casa vendo TV é o que sobrou.' },
      { who: 'Nathan', text: 'Esta é a Fita 00. O primeiro teste. Assista na cadeira da Sala 13 e lembre dele como ele era. Não como ficou.' },
      { who: 'Nathan', text: 'Se você fizer isso, todos que a máquina guardou voltam. O seu pai. O seu tio. O Nicolau. Se der errado, você fica lá com eles.' },
    ]);
    give('fita00');
    await sayP([{ who: 'Nathan', text: 'Cinco lembranças dele estão espalhadas pelo prédio. Uma caneca, uma fita, um bilhete, o crachá e uma foto. Junte o que conseguir.' }, { who: 'Nathan', text: 'E cuidado. Agora ele não vai mais só andar.' }]);
    CH.on = true; if (CH.map !== 'office') { CH.map = 'office'; chPut(40, 280); } CH.state = 'patrol';
    memObjective(); setControls(true); checkpoint(); return;
  }
  if (has('gravador') && !F.truth) {
    F.truth = 1; take('gravador');
    return say([{ who: '', text: 'Você aperta o play. A voz do Nathan jovem: "Se ele não parar até sexta, eu desligo a máquina. Mesmo que ele me odeie."' },
      { who: 'Nathan', text: '...Eu desliguei. No dia 13. Ele estava na cadeira. Eu achei que ele ia acordar bravo comigo.' }, { who: 'Nathan', text: 'Ele nunca mais acordou. E o Senhor Versátil tinha acabado de entrar procurando a Clara.' }]);
  }
  say([{ who: 'Nathan', text: G.mem.length >= 5 ? 'Você conseguiu. Vá até a Sala 13.' : `Você tem ${G.mem.length} de 5. O resto está no prédio.` }]);
}

/* ---------- Fita 00, chefe e finais ---------- */
const F00_A = [
  { k: 'nico', text: 'NICOLAU: Teste um. Se isso funcionar, ninguém mais vai esquecer de ninguém. Nathan, para de rir, tá gravando.', d: 5 },
  { k: 'prompt', want: 'caneca', text: 'NICOLAU: Cadê minha caneca? Não começo nada sem café...' },
  { k: 'nico', text: 'NICOLAU: Vou pensar em mim mesmo. Na minha mãe me chamando pra jantar.', d: 4 },
  { k: 'prompt', want: 'festa', text: 'NICOLAU: A festa do ano passado... todo mundo junto...' },
  { k: 'prompt', want: 'bilhete', text: 'NICOLAU: Deixei um bilhete pro Nathan, caso eu demore...' },
  { k: 'cut' },
];
const F00_B = [
  { k: 'nico', text: 'NICOLAU: ...onde eu tava? Ah. Meu nome.', d: 3 },
  { k: 'prompt', want: 'cracha', text: 'NICOLAU: Meu nome. Tá escrito em algum lugar...' },
  { k: 'prompt', want: 'foto', text: 'NICOLAU: Como é o meu rosto? Eu esqueço...' },
  { k: 'nico', text: 'NICOLAU: E o Senhor Versátil lá fora gritando "olha o churros". Pronto. Tô aqui.', d: 5 },
  { k: 'static', d: 1.5 },
];
async function startFinal() {
  F.ch = 6; G.ch = 6; setClock('05:00'); take('fita00'); F.f00ok = 0; CH.on = false;
  await chapterCard('05:00', 'Capítulo 6 — A Fita 00', 2000); checkpoint();
  await sayP([{ who: '', text: 'Você senta na cadeira de teste e coloca a Fita 00 no videocassete. Os televisores mostram todos a mesma coisa.' }]);
  startTape(F00_A.map(s => Object.assign({}, s)), null); tapeId = 'f00';
}
function onTapePrompt(st) {
  TP.promptAt = TP.clock;
  const o = $('#lemb'); o.className = 'ov show';
  $('#lembTxt').textContent = st.text;
  const list = $('#lembList');
  list.innerHTML = G.mem.map(m => `<button data-m="${m}">${MEMS[m]}</button>`).join('') + '<button data-m="">Não lembro</button>';
  list.onclick = e => {
    const b = e.target.closest('button'); if (!b) return;
    o.className = 'ov';
    if (b.dataset.m === st.want) { F.f00ok++; A.pickup(); TP.promptAt = TP.clock + 99; setTimeout(tapeResolve, 400); }
    else { A.wrong(); A.static(0.8, 0.3); setTimeout(tapeResolve, 1600); }
  };
}
async function onTapeCut() {
  A.thud(); A.tapeHum(false); Voice.stop();
  G.mode = 'explore'; hud(true); G.blackout = true; F.cutDone = 1;
  if (!G.open.includes('office:L')) G.open.push('office:L'); // nunca travar o final
  await sayP([{ who: '', text: 'A energia cai. Os televisores apagam. A fita para no meio.' }, { who: '', text: 'Lá em cima, o sino. Muito alto.' }]);
  objective('religue a energia: vá até a lanchonete'); setControls(true); checkpoint();
}
async function startBoss() {
  F.boss = 1; setControls(false); A.bell(0.4);
  CH.on = true; CH.map = 'office'; chPut(312, 176); CH.boss = true; CH.state = 'chase'; CH.cart = false; CH.valves = 0; CH.stun = 0;
  if (!G.open.includes('office:L')) G.open.push('office:L');
  await sayP([{ who: '', text: 'A lanchonete está iluminada como em 1998. A fritadeira ferve. A porta range atrás de você.' }, { who: 'Churreiro', text: 'Olha o churros! Quentinho! Ninguém compra mais...' }, { who: '', text: 'Atordoe ele e feche os três registros de gás.' }]);
  objective('feche os 3 registros de gás (0/3)'); setControls(true);
}
async function valveAct(n) {
  if (F['v' + n]) return;
  setControls(false); toast('Fechando o registro...');
  await wait(1500);
  if (G.hp <= 0 || G.mode !== 'explore') return;
  F['v' + n] = 1; CH.valves++; A.unlock(); A.burst(0.6, 'highpass', 2000, 0.2);
  objective(`feche os 3 registros de gás (${CH.valves}/3)`); setControls(true);
  if (CH.valves >= 3) bossDown();
}
async function bossDown() {
  CH.state = 'down'; CH.stun = 999; setControls(false); G.blackout = false;
  await sayP([{ who: '', text: 'A fritadeira apaga. A luz volta ao normal. O Churreiro cai de joelhos.' }]);
  const opts = []; if (has('moeda')) opts.push('Comprar um churros (moeda)'); if (has('saquinho')) opts.push('Entregar o saquinho de churros'); opts.push('Deixar ele no escuro');
  const i = await ask('O que você faz?', opts);
  const pick = opts[i];
  if (pick.startsWith('Deixar')) { F.kind = 0; await sayP([{ who: '', text: 'Você sai da lanchonete. Atrás de você, o sino toca uma última vez.' }]); }
  else {
    F.kind = 1;
    if (pick.startsWith('Comprar')) { take('moeda'); await sayP([{ who: 'Reche', text: 'Me vê um churros, Senhor Versátil.' }]); }
    else { take('saquinho'); await sayP([{ who: 'Reche', text: 'Isso aqui é seu.' }]); }
    await showDoc('', 'O saco de papel cai. Por baixo, o rosto de um senhor simpático.', { img: 'img/churreiro.jpg', cls: 'pic' });
    await sayP([{ who: 'Senhor Versátil', text: pick.startsWith('Comprar') ? 'Quentinho, filho. ...Brigado.' : 'Achei o pai dela?' }, { who: '', text: 'Ele some, sorrindo.' }]);
  }
  CH.on = false; CH.boss = false; F.bossDone = 1; F.boss = 0; G.open.push('office:L');
  objective('volte à Sala 13 e termine a Fita 00'); setControls(true); checkpoint();
}
async function resumeFinal() {
  await sayP([{ who: '', text: 'A energia voltou. Você aperta o play.' }]);
  startTape(F00_B.map(s => Object.assign({}, s)), ending); tapeId = 'f00';
}
async function ending() {
  G.mode = 'end'; hud(false); setControls(false); G.fade = 1; G.fadeTarget = 1;
  const ok = F.f00ok >= 5;
  const kind = ok ? (F.kind ? 'C' : 'B') : 'A';
  await wait(800);
  const lines = {
    A: [{ who: '', text: 'A imagem do Nicolau se desfaz. As TVs se viram para você.' }, { who: '', text: 'Você tenta se levantar. A cadeira não deixa.' }, { who: '', text: 'Semanas depois, um vigia novo assiste à Fita 01. No slide dos fundadores, entre o Nicolau e o Nathan, há um terceiro rosto.' }, { who: '', text: 'O seu.' }],
    B: [{ who: '', text: 'O Nicolau termina a fita e sai da tela. A máquina desliga.' }, { who: '', text: 'De manhã, você volta pra casa. O pai está na cozinha, de frente pra você, fazendo café.' }, { who: 'Pai', text: 'Bom dia, filho. Como foi o primeiro dia?' }, { who: '', text: 'Pela janela, um carrinho de churros está parado na frente de casa. O sino toca uma vez.' }],
    C: [{ who: '', text: 'O Nicolau termina a Fita 00 sorrindo e sai da tela. A máquina desliga. Todos voltam.' }, { who: '', text: 'O Senhor Versátil descansa. O Nathan começa a desmontar o prédio no mesmo dia.' }, { who: '', text: 'De manhã, você e o pai tomam café, de frente um para o outro. Na mesa, um saquinho de churros ainda quente.' }, { who: 'Pai', text: 'Como foi o primeiro dia, filho?' }, { who: 'Reche', text: '...Longo. Depois eu te conto.' }],
  }[kind];
  await sayP(lines);
  if (kind === 'C') { try { localStorage.setItem('hexcodex_fimC', '1'); } catch (e) {} }
  $('#endTitle').textContent = { A: 'Fim A — Vigia', B: 'Fim B — O Sino', C: 'Fim C — Lembrado' }[kind];
  $('#endSub').textContent = `Lembranças: ${F.f00ok}/5`;
  $('#end').classList.add('show');
}

/* ==========================================================
   QUADRO 2: NATHAN EM 1998 (usa o prédio)
   ========================================================== */
let mg2 = null;
function startMG2() {
  mg2 = { back: { map: G.map.name, x: PO.x, y: PO.y }, round: 0, chOn: CH.on };
  CH.on = false; G.flashlight = false;
  G.mode = 'mg2'; $('#mghud').className = 'show'; hud(false); A.music('ninar');
  P.look = { shirt: '#3a5a8a', hair: '#3a2a1a' };
  mg2Round();
}
async function mg2Round() {
  const r = mg2.round, carry = ['um café', 'um prato de comida', 'um cobertor'][r];
  loadMap('office98', 120, 280, 'up'); G.fade = 1; G.fadeTarget = 0;
  mg2.t = 35; mg2.nico = [[184, 82], [207, 58], [167, 58]][r];
  G.npcs.push({ x: mg2.nico[0], y: mg2.nico[1], draw() { const s = mg2.round; if (s === 1) drawPerson(mg2.nico[0], mg2.nico[1], 'down', { sit: 1, shirt: '#e8e8e8', hair: '#111' }); else drawPerson(mg2.nico[0], mg2.nico[1], s === 2 ? 'left' : 'up', { shirt: '#e8e8e8', hair: '#111', glasses: 1 }); if (s === 2 && Math.sin(G.t * 2) > 0.85) drawPerson(150, 58, 'right', { sit: 1, shirt: '#e8a0b0', hair: '#2a1a10', alpha: 0.6, scale: 0.9 }); } });
  if (r === 2) G.props.push(prop(144, 50, 12, 12, () => { rect('#2a2a2a', 144, 50, 12, 12); }));
  await sayP([{ who: '', text: `1998. Noite ${r + 1}. Você é o Nathan.` }, { who: '', text: `Leve ${carry} para o Nicolau antes que esfrie. Ele está em algum lugar do prédio.` }]);
  mg2.active = true; setControls(true);
}
async function mg2Reach() {
  mg2.active = false; setControls(false);
  const r = mg2.round;
  const L = [
    [{ who: 'Nathan', text: 'Nico, trouxe café. Você tá aqui desde ontem.' }, { who: 'Nicolau', text: 'Valeu. Só mais uma hora. Tô perto, Nathan.' }],
    [{ who: '', text: 'O Nicolau está dormindo na cadeira de teste, com os eletrodos ainda na cabeça.' }, { who: 'Nathan', text: 'Nico... come alguma coisa. Por favor.' }],
    [{ who: 'Nathan', text: 'Nico, faz quatro dias que você não vai pra casa.' }, { who: 'Nicolau', text: 'Ela tá quase aqui, Nathan. Eu ouvi ela rindo hoje.' }, { who: 'Nathan', text: 'Eu também sinto falta dela. Mas isso não é a Clara.' }],
  ][r];
  if (mg2.t <= 0) L.unshift({ who: '', text: mg2.round === 0 ? 'O café já esfriou. O Nicolau nem percebe.' : mg2.round === 1 ? 'A comida esfriou.' : 'Você chegou tarde.' });
  await sayP(L);
  mg2.round++;
  if (mg2.round < 3) return mg2Round();
  await sayP([{ who: '', text: 'De volta ao escritório, o Nathan liga um gravador de bolso.' }, { who: 'Nathan', text: '"13 de outubro de 1998. Se ele não parar até sexta, eu desligo a máquina. Mesmo que ele me odeie."' }]);
  $('#mghud').className = ''; hud(true); A.musicStop();
  P.look = {}; G.flashlight = true; CH.on = mg2.chOn; G.mode = 'explore';
  loadMap(mg2.back.map, mg2.back.x, mg2.back.y, 'down'); G.fade = 1; G.fadeTarget = 0;
  F.q2 = 1; give('gravador'); mg2 = null;
  await sayP([{ who: 'Reche', text: 'O Nathan tentou salvar ele.' }]); setControls(true);
}

/* ==========================================================
   CHURREIRO
   ========================================================== */
const WPS = [[4, 8], [12, 7], [20, 8], [19, 11], [21, 13], [12, 12], [5, 13], [3, 17], [11, 17], [6, 10]];
function chPut(x, y) { const m = MAPS[CH.map]; CH.x = m.wx(x); CH.y = m.wy(y); }
function chBlocked(tx, ty) {
  const m = MAPS[CH.map];
  if (solidTile(tx, ty, m)) return true;
  const otx = m.otx(tx), oty = m.oty(ty);
  if (CH.map === 'office' && oty >= 19) return true;
  if (m.safe.some(([a, b, c, d]) => tx >= a && tx <= c && ty >= b && ty <= d)) return true;
  if (CH.boss && !(otx >= 17 && otx <= 22 && oty >= 10 && oty <= 14)) return true;
  return false;
}
function bfs(sx, sy, tx, ty) {
  const m = MAPS[CH.map], Wd = m.rows[0].length, Hd = m.rows.length;
  if (chBlocked(tx, ty)) {
    let best = null, bd = 1e9;
    for (let y = ty - 3; y <= ty + 3; y++) for (let x = tx - 3; x <= tx + 3; x++) if (x >= 0 && y >= 0 && x < Wd && y < Hd && !chBlocked(x, y)) { const d = Math.abs(x - tx) + Math.abs(y - ty); if (d < bd) { bd = d; best = [x, y]; } }
    if (!best) return []; [tx, ty] = best;
  }
  const key = (x, y) => y * Wd + x, prev = new Map([[key(sx, sy), -1]]), q = [[sx, sy]];
  while (q.length) {
    const [x, y] = q.shift(); if (x === tx && y === ty) break;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + dx, ny = y + dy, k = key(nx, ny);
      if (nx < 0 || ny < 0 || nx >= Wd || ny >= Hd || prev.has(k) || chBlocked(nx, ny)) continue;
      prev.set(k, key(x, y)); q.push([nx, ny]);
    }
    if (prev.size > 900) break;
  }
  if (!prev.has(key(tx, ty))) return [];
  const path = []; let k = key(tx, ty);
  while (k !== -1 && k !== key(sx, sy)) { path.unshift([k % Wd, Math.floor(k / Wd)]); k = prev.get(k); }
  return path;
}
function los(ax, ay, bx, by) {
  const d = Math.hypot(bx - ax, by - ay), n = Math.ceil(d / 6);
  for (let i = 1; i < n; i++) { const x = ax + (bx - ax) * i / n, y = ay + (by - ay) * i / n; if (solidTile(Math.floor(x / T), Math.floor(y / T), MAPS[CH.map])) return false; }
  return true;
}
function chSpeed() {
  if (CH.boss) return 56 + CH.valves * 9;
  if (CH.state === 'patrol' || CH.state === 'search') return 30;
  if (CH.state === 'intro') return 30;
  if (F.nathanTalk) return 72;
  if (F.subOpen) return 66;
  return 36;
}
function updateChurreiro(dt) {
  G.canela = Math.max(0, G.canela - dt);
  if (!CH.on || CH.map !== G.map.name || G.mode !== 'explore' || G.dialog || G.ui) return;
  const d = Math.hypot(P.x - CH.x, P.y - CH.y);
  G.canela = Math.max(G.canela, clamp(1 - d / 150, 0, 1));
  if (CH.state === 'down') return;
  if (CH.stun > 0) { CH.stun -= dt; return; }
  const moving = CH.waitT <= 0;
  CH.bellT -= dt; CH.sqT -= dt;
  const vol = clamp(1 - d / 260, 0, 1);
  if (CH.bellT <= 0 && vol > 0) { CH.bellT = CH.state === 'chase' ? 1.1 : 2.6; A.bell(0.05 + vol * 0.2); }
  if (CH.cart && moving && CH.sqT <= 0 && vol > 0) { CH.sqT = 0.35; A.squeak(vol); }
  if (CH.waitT > 0) { CH.waitT -= dt; if (CH.waitT <= 0 && CH.state === 'wait') { CH.state = 'patrol'; CH.path = []; } return; }
  const pSafe = inSafe(P.x, P.y);
  const sees = !G.hidden && !pSafe && d < (CH.boss ? 999 : 130) && los(CH.x, CH.y - 8, P.x, P.y - 8);
  const hears = F.nathanTalk && P.moving && d < 160 && !G.hidden && !pSafe;
  if ((sees || hears) && CH.state !== 'intro') { CH.state = 'chase'; CH.lastSeen = { x: P.x, y: P.y }; }
  if (CH.state === 'intro' || CH.state === 'chase') {
    if (CH.state === 'intro') CH.lastSeen = { x: P.x, y: P.y };
    if (pSafe || G.hidden) {
      if (pSafe && d < 40 || G.hidden && d < 50) { CH.state = 'wait'; CH.waitT = 3.2; A.bell(0.3); setTimeout(() => A.bell(0.25), 700); setTimeout(() => A.bell(0.2), 1400); if (F.churOn && !F.introDone) { F.introDone = 1; setTimeout(() => objective(F.n1Got ? 'abra o arquivo da sala de segurança (Cartão Nível 1)' : 'procure o Cartão Nível 1 (recepção)'), 3500); } return; }
      if (!CH.lastSeen) { CH.state = 'patrol'; }
    }
  }
  CH.pathT -= dt;
  let target;
  if (CH.state === 'chase' || CH.state === 'intro') target = CH.lastSeen || { x: P.x, y: P.y };
  else if (CH.state === 'search') { CH.searchT -= dt; if (CH.searchT <= 0) { CH.state = 'patrol'; CH.path = []; } target = CH.lastSeen; }
  if (CH.state === 'patrol') {
    const wp = WPS[CH.wp % WPS.length], wm = MAPS[CH.map]; target = { x: wm.wx(wp[0] * T + 8), y: wm.wy(wp[1] * T + 8) };
    if (CH.map !== 'office') target = { x: P.x, y: P.y };
    if (Math.hypot(target.x - CH.x, target.y - CH.y) < 10) { CH.wp = (CH.wp + 1) % WPS.length; CH.path = []; }
  }
  if (!target) return;
  if (CH.pathT <= 0 || !CH.path.length) { CH.pathT = 0.4; CH.path = bfs(Math.floor(CH.x / T), Math.floor((CH.y - 2) / T), Math.floor(target.x / T), Math.floor((target.y - 2) / T)); }
  let nx, ny;
  if (CH.path.length) { const [tx, ty] = CH.path[0]; nx = tx * T + 8; ny = ty * T + 11; if (Math.hypot(nx - CH.x, ny - CH.y) < 3) { CH.path.shift(); } }
  else if (Math.hypot(target.x - CH.x, target.y - CH.y) > 24 && !(CH.state === 'chase' && d < 40)) { if (CH.state === 'patrol') CH.wp = (CH.wp + 1) % WPS.length; else if (CH.state === 'search' || CH.state === 'chase') { CH.state = 'patrol'; } return; }
  else { nx = target.x; ny = target.y; }
  if ((CH.state === 'chase') && sees && d < 40) { nx = P.x; ny = P.y; }
  const dx = nx - CH.x, dy = ny - CH.y, m = Math.hypot(dx, dy);
  if (m > 0.5) {
    const sp = chSpeed() * dt; CH.x += dx / m * Math.min(sp, m); CH.y += dy / m * Math.min(sp, m);
    CH.dir = Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 'left' : 'right') : (dy < 0 ? 'up' : 'down'); CH.phase += dt * 9;
  }
  if (CH.state === 'chase' && !sees && !hears && CH.lastSeen && Math.hypot(CH.lastSeen.x - CH.x, CH.lastSeen.y - CH.y) < 12) { CH.state = 'search'; CH.searchT = 3; }
  if (d < 12 && G.invuln <= 0 && !G.hidden && !pSafe) hitPlayer();
}
function hitPlayer() {
  G.hp--; G.invuln = 2; G.hurtFx = 1; G.shake = 1; A.hurt(); vibrate([200, 80, 200]);
  CH.waitT = 1.4; CH.state = 'chase';
  const dx = P.x - CH.x, dy = P.y - CH.y, m = Math.hypot(dx, dy) || 1;
  for (let i = 0; i < 6; i++) { const nx = P.x + dx / m * 4, ny = P.y + dy / m * 4; if (!blocked(nx, ny)) { P.x = nx; P.y = ny; } }
  if (G.hp <= 0) return gameOver();
  toast('Condição: ' + condTxt());
}
function drawChurreiro() {
  const stun = CH.stun > 0 && CH.state !== 'down';
  if (CH.cart) { const ox = { left: -12, right: 12, up: 0, down: 0 }[CH.dir], oy = { up: -6, down: 8, left: 0, right: 0 }[CH.dir]; drawCart(CH.x + ox, CH.y + oy, G.t); }
  if (CH.state === 'down') { drawPerson(CH.x, CH.y, 'down', { sit: 1, shirt: '#e8e2d4', hair: '#222', scale: 1.4 }); return; }
  drawPerson(CH.x + (stun ? Math.sin(G.t * 30) : 0), CH.y, CH.dir, { phase: CH.phase, moving: CH.waitT <= 0 && !stun, shirt: '#e8e2d4', pants: '#2a2a2a', apron: 1, bag: 1, scale: 1.45 });
  if (stun) { for (let i = 0; i < 6; i++) circ('rgba(230,240,255,.6)', CH.x + Math.sin(G.t * 3 + i) * 8, CH.y - 30 + Math.cos(G.t * 2 + i) * 6, 3); }
}
function useExt() {
  if (G.ext <= 0 || !CH.on || CH.map !== G.map.name) return;
  const d = Math.hypot(P.x - CH.x, P.y - CH.y);
  A.burst(0.8, 'highpass', 1200, 0.35);
  G.ext--; if (G.ext <= 0) take('extintor');
  if (d < 72) { CH.stun = 4; CH.state = 'chase'; CH.lastSeen = { x: P.x, y: P.y }; toast('Atordoado!'); }
  else toast('Errou! Longe demais.');
}
function useFoco() {
  if (G.focusCD > 0) return toast(`Lanterna recarregando (${Math.ceil(G.focusCD)}s)`);
  G.focus = 1.4; G.focusCD = 12; A.tone(1800, 0.15, 0.05, 'square'); G.focusHit = false;
}
function hideIn(name) {
  G.hidden = name; setControls(false); $('#bSair').classList.add('show'); $('#controls').classList.remove('show');
  toast('Escondido no ' + name);
}
function unhide() { G.hidden = null; $('#bSair').classList.remove('show'); setControls(true); }

/* ==========================================================
   GAME OVER, SALVAR, CARREGAR
   ========================================================== */
function gameOver() {
  $('#toast').classList.remove('show');
  G.mode = 'over'; setControls(false); hud(false); CH.waitT = 99; A.scream(); G.fade = 0.6; G.fadeTarget = 0.85;
  setTimeout(() => $('#over').classList.add('show'), 900);
}
function snapshot() {
  return JSON.stringify({ F, ch: G.ch, clock: G.clock, map: G.map.name, x: G.map.ux(P.x), y: G.map.uy(P.y), inv: G.inv, box: G.box, docs: G.docs, mem: G.mem, hp: G.hp, ext: G.ext, open: G.open, obj: G.objText,
    CH: { on: CH.on, map: CH.map, x: MAPS[CH.map || 'office'].ux(CH.x), y: MAPS[CH.map || 'office'].uy(CH.y), cart: CH.cart } });
}
function saveGame() { try { localStorage.setItem(SAVE_KEY, snapshot()); } catch (e) {} }
function checkpoint() { saveGame(); }
function loadGame() {
  let s; try { s = JSON.parse(localStorage.getItem(SAVE_KEY)); } catch (e) { s = null; }
  if (!s) return false;
  hideAll(); A.init(); Voice.unlock();
  F = s.F || {}; G.ch = s.ch; G.inv = s.inv; G.box = s.box; G.docs = s.docs; G.mem = s.mem; G.hp = Math.max(1, s.hp); G.ext = s.ext; G.open = s.open;
  Object.assign(CH, s.CH, { state: 'patrol', path: [], stun: 0, waitT: 2, boss: false, valves: 0 }); if (CH.map && MAPS[CH.map]) chPut(s.CH.x, s.CH.y);
  if (F.boss) { F.boss = 0; F.v1 = F.v2 = F.v3 = 0; }
  if (F.cutDone && !G.open.includes('office:L')) G.open.push('office:L');
  G.blackout = !!(F.cutDone && !F.bossDone); G.hidden = null; G.invuln = 2; P.look = {};
  G.flashlight = s.map !== 'house'; G.tvOn = false; setClock(s.clock);
  loadMap(s.map, s.x, s.y, 'down');
  G.mode = 'explore'; G.fade = 1; G.fadeTarget = 0; hud(true); objective(s.obj); setControls(true); A.drone(1, 2);
  return true;
}

/* ==========================================================
   INVENTÁRIO E GUARDA-VOLUMES
   ========================================================== */
let invTab = 'itens';
function openInv() {
  if (G.mode !== 'explore' || G.dialog) return;
  G.ui = true; setControls(false); $('#inv').className = 'ov show'; drawInv();
}
function closeInv() { $('#inv').className = 'ov'; G.ui = false; if (G.mode === 'explore' && !G.hidden) setControls(true); }
function drawInv(sel) {
  document.querySelectorAll('#invTabs button').forEach(b => b.classList.toggle('on', b.dataset.t === invTab));
  const body = $('#invBody'); const cond = condTxt();
  $('#invCond').innerHTML = `Condição: <b class="c${G.hp}">${cond}</b>`;
  if (invTab === 'itens') {
    const slots = [];
    for (let i = 0; i < 8; i++) { const it = G.inv[i]; slots.push(it ? `<button class="slot${sel === i ? ' sel' : ''}" data-i="${i}"><b>${esc(ITEMS[it.id].n)}</b>${it.id === 'extintor' ? `<i>${G.ext} usos</i>` : it.n > 1 ? `<i>x${it.n}</i>` : ''}</button>` : '<div class="slot empty"></div>'); }
    let det = '';
    if (sel != null && G.inv[sel]) { const it = ITEMS[G.inv[sel].id]; det = `<div class="det"><p>${esc(it.d)}</p>${it.use ? `<button data-use="${sel}">Usar</button>` : ''}</div>`; }
    body.innerHTML = `<div class="grid">${slots.join('')}</div>${det || '<p class="hint2">Toque num item para ver.</p>'}`;
  } else if (invTab === 'arquivos') {
    body.innerHTML = G.docs.length ? `<div class="list">${G.docs.map((d, i) => `<button data-d="${i}">${esc(d.title)}</button>`).join('')}</div>` : '<p class="hint2">Nenhum arquivo ainda.</p>';
  } else {
    body.innerHTML = `<div class="list">${Object.keys(MEMS).map(k => `<div class="mem${G.mem.includes(k) ? ' got' : ''}">${G.mem.includes(k) ? esc(MEMS[k]) : '???'}</div>`).join('')}</div><p class="hint2">${G.mem.length}/5 lembranças do Nicolau</p>`;
  }
}
$('#invTabs').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; A.blip(); invTab = b.dataset.t; drawInv(); });
$('#invBody').addEventListener('click', async e => {
  const b = e.target.closest('button'); if (!b) return; A.blip();
  if (b.dataset.i != null) drawInv(+b.dataset.i);
  if (b.dataset.use != null) { const it = G.inv[+b.dataset.use]; const def = ITEMS[it.id]; take(it.id); def.use(); drawInv(); }
  if (b.dataset.d != null) { const d = G.docs[+b.dataset.d]; $('#inv').className = 'ov'; await showDoc(d.title, d.body, { img: d.img, cls: 'paper' }); G.ui = true; setControls(false); $('#inv').className = 'ov show'; }
});
$('#invClose').addEventListener('click', () => { A.blip(); closeInv(); });
function openBox() { G.ui = true; setControls(false); $('#box').className = 'ov show'; drawBox(); }
function drawBox() {
  $('#boxInv').innerHTML = G.inv.map((it, i) => `<button data-from="inv" data-i="${i}">${esc(ITEMS[it.id].n)}${it.n > 1 ? ' x' + it.n : ''} →</button>`).join('') || '<p class="hint2">Vazio</p>';
  $('#boxBox').innerHTML = G.box.map((it, i) => `<button data-from="box" data-i="${i}">← ${esc(ITEMS[it.id].n)}${it.n > 1 ? ' x' + it.n : ''}</button>`).join('') || '<p class="hint2">Vazio</p>';
  $('#boxCount').textContent = `${G.inv.length}/8`;
}
$('#box').addEventListener('click', e => {
  const b = e.target.closest('button[data-from]'); if (!b) return; A.blip();
  const i = +b.dataset.i;
  if (b.dataset.from === 'inv') { const it = G.inv.splice(i, 1)[0]; const ex = G.box.find(x => x.id === it.id && ITEMS[it.id].stack); if (ex) ex.n += it.n; else G.box.push(it); }
  else { if (G.inv.length >= 8) { toast('Inventário cheio (8/8)'); return; } const it = G.box.splice(i, 1)[0]; const ex = G.inv.find(x => x.id === it.id && ITEMS[it.id].stack); if (ex) ex.n += it.n; else G.inv.push(it); }
  drawBox();
});
$('#boxClose').addEventListener('click', () => { A.blip(); $('#box').className = 'ov'; G.ui = false; if (G.mode === 'explore') setControls(true); });

/* ==========================================================
   UPDATE
   ========================================================== */
function update(dt) {
  G.t += dt;
  if (G.bulbOffT > 0) { G.bulbOffT -= dt; G.bulb = G.bulbOffT > 0 ? 0.05 : 1; }
  else if (Math.random() < dt * 0.6) { G.bulbOffT = rnd(0.05, 0.35); if (Math.random() < 0.3) A.burst(0.05, 'highpass', 3000, 0.03); }
  G.tv = 0.75 + Math.random() * 0.25;
  G.shake = Math.max(0, G.shake - dt * 1.5); G.hurtFx = Math.max(0, G.hurtFx - dt * 0.8); G.flash = Math.max(0, G.flash - dt * 1.5);
  G.invuln = Math.max(0, G.invuln - dt); G.focusCD = Math.max(0, G.focusCD - dt);
  G.fade += (G.fadeTarget - G.fade) * Math.min(1, dt * 2.2);
  if (G.mode === 'tape') { updateTape(dt); return; }
  if (G.mode === 'mg') { if (MG && !G.dialog && !G.ui) { MG.t += dt; MG.update(dt); } return; }
  if (G.mode === 'menu') { P.x = WX(96 + Math.sin(G.t * 0.07) * 30); P.y = WY(210 + Math.sin(G.t * 0.045) * 150); updateCamera(false); return; }

  P.moving = false;
  if (!isFinite(P.x) || !isFinite(P.y)) { P.x = P.lx || 96; P.y = P.ly || 100; P.vx = P.vy = 0; }
  const active = (G.mode === 'explore' || G.mode === 'mg2') && G.controls && !G.dialog && !G.paused && !G.ui && !G.hidden;
  if (active) {
    let mx = (input.jx || 0) + input.kx, my = (input.jy || 0) + input.ky;
    if (!isFinite(mx) || !isFinite(my)) { mx = my = 0; input.jx = input.jy = 0; }
    let m = Math.hypot(mx, my);
    if (m < 0.12) { mx = my = 0; m = 0; } else if (m > 1) { mx /= m; my /= m; m = 1; }
    const SPEED = 92, acc = Math.min(1, dt * (m ? 14 : 18));
    P.vx += (mx * SPEED - P.vx) * acc; P.vy += (my * SPEED - P.vy) * acc;
    const sp = Math.hypot(P.vx, P.vy);
    if (sp > 2) {
      const stuck = blocked(P.x, P.y);
      const nx = P.x + P.vx * dt, ny = P.y + P.vy * dt;
      if (stuck || !blocked(nx, P.y)) P.x = nx; else P.vx = 0;
      if (stuck || !blocked(P.x, ny)) P.y = ny; else P.vy = 0;
      if (m) P.dir = Math.abs(mx) > Math.abs(my) ? (mx < 0 ? 'left' : 'right') : (my < 0 ? 'up' : 'down');
      P.moving = true; P.phase += dt * 15 * Math.min(1, sp / SPEED);
      if (P.phase - P.lastStep > Math.PI) { P.lastStep = P.phase; A.step(); }
      P.lx = P.x; P.ly = P.y;
    }
    // objetos próximos
    let near = null, best = 22;
    for (const o of G.objs) {
      if (o.vis && !o.vis()) continue;
      let ox = WX(o.x), oy = WY(o.y); if (o.dyn) { const p = o.dyn(); if (!p) continue; [ox, oy] = p; }
      const dd = Math.hypot(ox - P.x, oy - (P.y - 8)); if (dd < best) { best = dd; near = o; }
    }
    if (near !== G.near) { G.near = near; $('#bA').classList.toggle('show', !!near); $('#bA').textContent = near ? (near.label || 'Examinar') : 'Examinar'; }
    for (const z of G.zones) if ((!z.done || z.again) && z.test()) { z.done = true; z.fn(); }
    if (G.map.name === 'house' && G.t - G.lastCall > 22 && G.calls < 3) callFather(false);
    // espelho: ficar parado
    if (G.map.name === 'office' && F.nathanTalk && !G.mem.includes('bilhete') && Math.hypot(PO.x - 222, PO.y - 30) < 18 && !P.moving) { G.still += dt; if (G.still > 3) { G.still = 0; setControls(false); sayP([{ who: '', text: 'Você fica parado. O reflexo continua se mexendo... e aponta para trás do espelho.' }, { who: '', text: 'Atrás do espelho, preso na moldura: um bilhete do Nicolau para o Nathan.' }]).then(() => { addMem('bilhete'); setControls(true); }); } } else G.still = 0;
    // fuga do subsolo
    if (F.subChase && !F.subChaseDone && G.map.name === 'sub' && Math.hypot(PO.x - 328, PO.y - 248) < 18) { F.subChase = 0; goMap('office', 352, 124, 'left').then(afterSubChase); }
  }
  if (G.mode === 'mg2' && mg2 && mg2.active) {
    mg2.t -= dt; $('#mgHint').textContent = mg2.t > 0 ? `Encontre o Nicolau — ${Math.ceil(mg2.t)}s` : 'Esfriou... mas encontre ele mesmo assim';
    if (Math.hypot(PO.x - mg2.nico[0], PO.y - mg2.nico[1]) < 22) mg2Reach();
  }
  // foco da lanterna
  if (G.focus > 0) {
    G.focus -= dt;
    if (CH.on && CH.map === G.map.name && !G.focusHit) {
      const ang = { up: -Math.PI / 2, down: Math.PI / 2, left: Math.PI, right: 0 }[P.dir], a2 = Math.atan2(CH.y - P.y, CH.x - P.x);
      let da = Math.abs(a2 - ang); if (da > Math.PI) da = 2 * Math.PI - da;
      if (da < 0.35 && Math.hypot(CH.x - P.x, CH.y - P.y) < 110 && los(P.x, P.y - 8, CH.x, CH.y - 8)) { G.focusHit = true; CH.stun = 2.5; toast('A luz cegou ele!'); A.static(0.3, 0.1); }
    }
  }
  updateChurreiro(dt);
  const showAct = CH.on && CH.map === G.map.name && G.mode === 'explore' && !G.hidden;
  $('#bExt').classList.toggle('show', showAct && G.ext > 0); $('#bExt').textContent = `Extintor (${G.ext})`;
  $('#bFoco').classList.toggle('show', showAct); $('#bFoco').textContent = G.focusCD > 0 ? `Foco ${Math.ceil(G.focusCD)}s` : 'Foco';
  updateCamera(false);
}

/* ==========================================================
   MENU E BOTÕES
   ========================================================== */
function toMenu() {
  hideAll(); dlg.classList.remove('show'); G.dialog = false; dq = []; dDone = null;
  if (typing) { clearInterval(typing); typing = null; }
  A.tapeHum(false); Voice.stop(); A.stop('choro'); A.musicStop(0.3); document.querySelectorAll('.ov').forEach(o => o.className = 'ov'); G.ui = false;
  setControls(false); hud(false); objective(''); $('#mghud').className = ''; MG = null; mg2 = null;
  G.mode = 'menu'; G.paused = false; G.tvOn = true; G.fadeTarget = 0; G.fade = 1; CH.on = false; G.hidden = null; $('#bSair').classList.remove('show');
  loadMap('house', 96, 205, 'down');
  A.drone(1, 2); show('#menu'); $('#contBtn').style.display = hasSave() ? '' : 'none';
}
document.addEventListener('click', async e => {
  const b = e.target.closest('[data-act]'); if (!b) return;
  A.init(); A.blip();
  switch (b.dataset.act) {
    case 'dlc': location.href = 'dlc.html'; break;
    case 'new': askFull(startGame); break;
    case 'cont': askFull(loadGame); break;
    case 'fsyes': goFull(); $('#fsAsk').className = 'ov'; { const f = fsNext; fsNext = null; f && f(); } break;
    case 'fsno': $('#fsAsk').className = 'ov'; { const f = fsNext; fsNext = null; f && f(); } break;
    case 'opts': show('#opts'); break;
    case 'cred': show('#cred'); break;
    case 'extras': show('#extras'); break;
    case 'code': {
      const v = await keypad('Código secreto', 8, 'alpha');
      let fimC = false; try { fimC = localStorage.getItem('hexcodex_fimC') === '1'; } catch (err) {}
      if (v === 'ESPELHO') { if (fimC) { hideAll(); G.prevMode = 'menu'; startTape('f13', () => toMenu()); } else { $('#codeMsg').textContent = 'Código certo. Termine o jogo com o Fim C para assistir.'; } }
      else if (v !== null) { A.wrong(); $('#codeMsg').textContent = 'Código errado.'; }
      break;
    }
    case 'back': show('#menu'); break;
    case 'sound': A.set(!A.on); b.querySelector('b').textContent = A.on ? 'Ligado' : 'Desligado'; break;
    case 'voice': A.voiceOn = !A.voiceOn; b.querySelector('b').textContent = A.voiceOn ? 'Ligada' : 'Desligada'; break;
    case 'vibe': G.vibe = !G.vibe; b.querySelector('b').textContent = G.vibe ? 'Ligada' : 'Desligada'; break;
    case 'full': { const d = document.documentElement; if (!document.fullscreenElement) { try { const r = (d.requestFullscreen || d.webkitRequestFullscreen || (() => {})).call(d); r && r.catch && r.catch(() => {}); } catch (err) {} } else if (document.exitFullscreen) document.exitFullscreen().catch(() => {}); break; }
    case 'resume': G.paused = false; $('#pause').classList.remove('show'); if (G.mode === 'tape' && Voice.ok) try { speechSynthesis.resume(); } catch (err) {} break;
    case 'tomenu': toMenu(); break;
    case 'load': $('#over').classList.remove('show'); if (!loadGame()) toMenu(); break;
  }
});
$('#pauseBtn').addEventListener('click', () => { G.paused = true; input.jx = input.jy = 0; P.vx = P.vy = 0; resetKnob(); if (G.mode === 'tape' && Voice.ok) try { speechSynthesis.pause(); } catch (e) {} $('#pause').classList.add('show'); });
$('#invBtn').addEventListener('click', () => { A.blip(); openInv(); });
$('#bA').addEventListener('pointerdown', e => { e.preventDefault(); if (G.near && G.controls && !G.dialog && !G.ui && G.mode === 'explore') G.near.act(); });
$('#bExt').addEventListener('pointerdown', e => { e.preventDefault(); useExt(); });
$('#bFoco').addEventListener('pointerdown', e => { e.preventDefault(); useFoco(); });
$('#bSair').addEventListener('pointerdown', e => { e.preventDefault(); A.blip(); unhide(); });
addEventListener('keydown', e => {
  const k = e.key.toLowerCase(); input.keys[k] = true; keyAxis();
  if (k === ' ' || k === 'enter' || k === 'e') { if (G.dialog) nextLine(); else if (G.hidden) unhide(); else if (G.near && G.controls && !G.ui && G.mode === 'explore') G.near.act(); }
  if (k === 'i' && G.mode === 'explore') { if (G.ui) closeInv(); else openInv(); }
  if (k === 'f') useExt(); if (k === 'q') useFoco();
});
addEventListener('keyup', e => { input.keys[e.key.toLowerCase()] = false; keyAxis(); });
document.addEventListener('visibilitychange', () => { resetKnob(); if (A.ctx) { if (document.hidden) A.ctx.suspend(); else A.ctx.resume(); } });
document.addEventListener('contextmenu', e => e.preventDefault());

/* ==========================================================
   LOOP
   ========================================================== */
loadMap('house', 96, 205, 'down');
$('#contBtn').style.display = hasSave() ? '' : 'none';
let last = performance.now();
function loop(now) {
  requestAnimationFrame(loop);
  const dt = clamp((now - last) / 1000, 0, 0.05) || 0; last = now;
  try { frame(dt); } catch (err) { console.error(err); }
}
function frame(dt) {
  if (!G.paused) update(dt);
  if (G.mode === 'tape') renderTape();
  else if (G.mode === 'mg' && MG) { MG.render(); postFX(); }
  else { renderWorld(); postFX(); }
}
requestAnimationFrame(loop);

/* ==========================================================
   ALVOS DO OBJETIVO — setas no mundo e marcadores no mapa
   ========================================================== */
const ROUTE = { office: { sub: [364, 122], top: [264, 118] }, sub: { office: [328, 246], top: [328, 246] }, top: { office: [104, 120], sub: [104, 120] } };
const MEM_AT = { caneca: ['office', 357, 180], foto: ['office', 106, 166], bilhete: ['office', 222, 26], cracha: ['sub', 200, 130], festa: ['top', 188, 48] };
function objTargets() {
  const t = G.objText || '', L = [], add = (m, x, y) => L.push([m, x, y]);
  if (!t) return L;
  const has2 = id => has(id) || inBox(id);
  if (t.startsWith('vá até a sala')) add('house', 96, 330);
  else if (t.startsWith('entre no prédio')) add('office', 112, 296);
  else if (t.startsWith('procure instruções')) add('office', 92, 222);
  else if (t.includes('telefone')) add('office', 76, 38);
  else if (t.includes('fita de treinamento')) add('office', 41, 40);
  else if (t.includes('Fita 04 e depois')) { if (has2('fita04')) add('office', 41, 40); else if (!F.nathanTalk) add('top', 112, 64); }
  else if (/assista à Fita 0[23]/.test(t)) add('office', 41, 40);
  else if (t.includes('painel no corredor')) add('office', 26, 118);
  else if (t.includes('fusíveis')) {
    if (!F.fus1) { if (!doorOpen(MAPS.office, 'L') && !has2('chaveLanch')) add('office', 147, 192); else add('office', 289, 180); }
    if (!F.fus2 && F.marmita) add('office', 136, 132);
    if (!L.length) add('office', 26, 118);
  }
  else if (t.includes('sala de segurança')) add('office', 48, 56);
  else if (t.includes('Chave do Olho')) { if (CH.on) L.push([CH.map, CH.x, CH.y, 1]); }
  else if (t.includes('porta do olho')) add('office', 184, 118);
  else if (t.includes('computador da recepção')) add('office', 127, 222);
  else if (t.includes('Peças Hexagonais')) {
    if (!F.tio) add('office', F.pushed ? 60 : 28, 90);
    if (!F.peca2) add('office', 304, 22);
    if (F.tio && !F.peca3 && F.stain) add('office', 62, 70);
  }
  else if (t.includes('último andar')) { if (!F.nathanTalk) add('top', 112, 64); }
  else if (t.includes('explore o subsolo')) {
    if (!F.esp) add('sub', 74, 80); else if (!F.tioRoom) add('sub', 144, 56);
    else if (!G.docs.find(d => d.id === 'helena')) add('sub', 82, 262); else if (!F.grav) add('sub', 167, 180); else add('sub', 264, 66);
  }
  else if (t.includes('volte para a escada')) add('sub', 328, 246);
  else if (t.includes('lembranças')) { for (const k in MEM_AT) if (!G.mem.includes(k)) add(...MEM_AT[k]); }
  else if (t.includes('Sala 13')) add('sub', 264, 66);
  else if (t.includes('vá até a lanchonete')) add('office', 320, 200);
  else if (t.includes('registros de gás')) { if (!F.v1) add('office', 284, 226); if (!F.v2) add('office', 334, 232); if (!F.v3) add('office', 300, 186); }
  return L;
}
// alvos no mapa atual, em coordenadas do mundo (se o alvo está em outro andar, aponta para a passagem)
function curTargets() {
  const here = G.map.name, all = objTargets();
  const conv = ([m, x, y, raw]) => raw ? [x, y] : [MAPS[m].wx(x), MAPS[m].wy(y)];
  const on = all.filter(t => t[0] === here);
  if (on.length) return on.map(conv);
  const other = all.find(t => ROUTE[here] && ROUTE[here][t[0]]);
  if (other) { const [x, y] = ROUTE[here][other[0]]; return [[G.map.wx(x), G.map.wy(y)]]; }
  return [];
}
function arrowAt(x, y, s, col) {
  ctx.beginPath(); ctx.moveTo(x - 4 * s, y - 5 * s); ctx.lineTo(x + 4 * s, y - 5 * s); ctx.lineTo(x, y); ctx.closePath();
  ctx.lineWidth = 1.4; ctx.strokeStyle = 'rgba(0,0,0,.85)'; ctx.stroke(); ctx.fillStyle = col; ctx.fill();
}
function drawMarkers(cam, sx, sy) {
  if (G.mode !== 'explore' || G.hidden || G.map.name === 'office98') return;
  const b = Math.sin(G.t * 5) * 2;
  const tg = curTargets();
  const [vw, vh] = viewSize();
  ctx.setTransform(DPR * S, 0, 0, DPR * S, (-cam[0] * S + sx) * DPR, (-cam[1] * S + sy) * DPR);
  drawWorldMarks();
  const nearPos = G.near ? (G.near.dyn ? G.near.dyn() : [WX(G.near.x), WY(G.near.y)]) : null;
  const off = [];
  for (const [x, y] of tg) {
    const inView = x > cam[0] + 4 && x < cam[0] + vw - 4 && y > cam[1] + 10 && y < cam[1] + vh - 4;
    if (!inView) { off.push([x, y]); continue; }
    ctx.save(); ctx.shadowColor = 'rgba(232,196,106,.9)'; ctx.shadowBlur = 6; arrowAt(x, y - 15 + b, 1.15, '#e8c46a'); ctx.restore();
  }
  if (nearPos && !tg.some(([x, y]) => Math.hypot(x - nearPos[0], y - nearPos[1]) < 6)) arrowAt(nearPos[0], nearPos[1] - 13 + b * 0.6, 0.8, 'rgba(240,235,225,.92)');
  // alvo fora da tela: seta na borda apontando para ele
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  if (off.length) {
    let best = null, bd = 1e9; for (const p of off) { const d = Math.hypot(p[0] - P.x, p[1] - P.y); if (d < bd) { bd = d; best = p; } }
    const px = (P.x - cam[0]) * S * DPR, py = (P.y - 10 - cam[1]) * S * DPR;
    const tx = (best[0] - cam[0]) * S * DPR, ty = (best[1] - cam[1]) * S * DPR;
    const a = Math.atan2(ty - py, tx - px), mg = 46 * DPR;
    const hw = cv.width / 2 - mg, hh = cv.height / 2 - mg - 30 * DPR, cx = cv.width / 2, cy = cv.height / 2 + 10 * DPR;
    const k = Math.min(hw / Math.abs(Math.cos(a) || 1e-6), hh / Math.abs(Math.sin(a) || 1e-6));
    const ex = cx + Math.cos(a) * k, ey = cy + Math.sin(a) * k, r = 11 * DPR * (1 + 0.08 * Math.sin(G.t * 5));
    ctx.save(); ctx.translate(ex, ey); ctx.rotate(a); ctx.globalAlpha = 0.85;
    ctx.beginPath(); ctx.moveTo(r, 0); ctx.lineTo(-r * 0.7, -r * 0.75); ctx.lineTo(-r * 0.35, 0); ctx.lineTo(-r * 0.7, r * 0.75); ctx.closePath();
    ctx.lineWidth = 2 * DPR; ctx.strokeStyle = 'rgba(0,0,0,.8)'; ctx.stroke(); ctx.fillStyle = '#e8c46a'; ctx.fill(); ctx.restore();
  }
}

/* ---------- mapa ---------- */
const MAP_NAMES = { house: 'Casa', office: 'Térreo', sub: 'Subsolo', top: 'Último andar' };
const ROOMS = {
  house: [['Quarto', 96, 72], ['Corredor', 96, 205], ['Sala', 96, 330]],
  office: [['Segurança', 56, 34], ['Laboratório', 184, 34], ['Descanso', 324, 34], ['Corredor', 150, 124], ['Recepção', 110, 250], ['Lanchonete', 320, 196], ['Rua', 190, 340]],
  sub: [['Arquivo', 56, 50], ['Sala do tio', 144, 50], ['Sala 13', 264, 50], ['Corredor', 230, 124], ['Alojamento 17', 64, 214], ['Gravação', 168, 214], ['Escada', 296, 214]],
  top: [['Escritório do Nathan', 112, 70]],
};
let mapTab = 'office';
function openMap() {
  if (G.mode !== 'explore' || G.dialog || G.ui) return;
  G.ui = true; setControls(false); A.blip();
  mapTab = G.map.name === 'office98' ? 'office' : G.map.name;
  $('#mapov').className = 'ov show'; drawMapOv();
}
function closeMap() { $('#mapov').className = 'ov'; G.ui = false; if (G.mode === 'explore' && !G.hidden) setControls(true); }
function drawMapOv() {
  const floors = ['house', 'office', 'sub', 'top'].filter(n => G.visited[n] || n === mapTab);
  const tabs = $('#mapTabs'); tabs.innerHTML = floors.length > 1 ? floors.map(n => `<button data-m="${n}" class="${n === mapTab ? 'on' : ''}">${MAP_NAMES[n]}${objTargets().some(t => t[0] === n) ? ' •' : ''}</button>`).join('') : '';
  const m = MAPS[mapTab], rows = m.rows, cols = rows[0].length, nr = rows.length;
  const c = $('#mapCv'), land = innerHeight < 520;
  const cssW = land ? Math.min(innerWidth * 0.62, (innerHeight * 0.94 - 30) * cols / nr) : Math.min(innerWidth - 72, 520);
  const ts = Math.floor(cssW / cols * DPR), pad = 6 * DPR;
  c.width = cols * ts + pad * 2; c.height = nr * ts + pad * 2;
  if (land) { c.style.height = (c.height / DPR) + 'px'; c.style.width = (c.width / DPR) + 'px'; } else { c.style.width = ''; c.style.height = ''; }
  const x = c.getContext('2d');
  x.fillStyle = '#070707'; x.fillRect(0, 0, c.width, c.height);
  const safe = (tx, ty) => m.safe.some(([a, b, cc, d]) => tx >= a && tx <= cc && ty >= b && ty <= d);
  for (let ty = 0; ty < nr; ty++) for (let tx = 0; tx < cols; tx++) {
    const ch = rows[ty][tx], X = pad + tx * ts, Y = pad + ty * ts;
    let col = null;
    if (ch === '.') col = safe(tx, ty) ? '#2c4a36' : '#3a3f47';
    else if (ch === 'o') col = '#22252a';
    else if (ch === 'U') col = '#c9b064';
    else if (m.doors[ch]) col = ch === 'E' ? (F.elevOk ? '#4f8a5f' : '#7a6a3a') : doorOpen(m, ch) ? '#4f8a5f' : '#b03a2e';
    if (col) { x.fillStyle = col; x.fillRect(X, Y, ts, ts); }
  }
  // contorno das paredes
  x.fillStyle = '#9a948a';
  for (let ty = 0; ty < nr; ty++) for (let tx = 0; tx < cols; tx++) {
    const ch = rows[ty][tx]; if (ch !== '#') continue;
    const fl = (a, b) => { const r = rows[b]; const q = r && r[a]; return q && q !== '#'; };
    const X = pad + tx * ts, Y = pad + ty * ts, w = Math.max(1, Math.round(ts * 0.18));
    if (fl(tx, ty + 1)) x.fillRect(X, Y + ts - w, ts, w); if (fl(tx, ty - 1)) x.fillRect(X, Y, ts, w);
    if (fl(tx + 1, ty)) x.fillRect(X + ts - w, Y, w, ts); if (fl(tx - 1, ty)) x.fillRect(X, Y, w, ts);
  }
  // nomes das salas
  x.textAlign = 'center'; x.textBaseline = 'middle';
  const fs = Math.max(10 * DPR, ts * 0.62);
  x.font = `500 ${fs}px Oswald, 'Arial Narrow', sans-serif`;
  for (const [n, ox, oy] of ROOMS[mapTab] || []) { x.fillStyle = 'rgba(0,0,0,.55)'; const w = x.measureText(n.toUpperCase()).width; x.fillRect(pad + m.wx(ox) / T * ts - w / 2 - 3, pad + m.wy(oy) / T * ts - fs * 0.6, w + 6, fs * 1.2); x.fillStyle = '#d8d1c4'; x.fillText(n.toUpperCase(), pad + m.wx(ox) / T * ts, pad + m.wy(oy) / T * ts); }
  // objetivos
  const toM = (wx, wy) => [pad + wx / T * ts, pad + wy / T * ts];
  for (const [mm, ox, oy, raw] of objTargets()) {
    if (mm !== mapTab) continue;
    const [px, py] = raw ? toM(ox, oy) : toM(m.wx(ox), m.wy(oy));
    x.strokeStyle = 'rgba(232,196,106,.5)'; x.lineWidth = 2 * DPR; x.beginPath(); x.arc(px, py, ts * 1.1, 0, 7); x.stroke();
    x.fillStyle = '#e8c46a'; x.beginPath(); x.arc(px, py, ts * 0.45, 0, 7); x.fill();
  }
  // jogador
  if (mapTab === G.map.name || (mapTab === 'office' && G.map.name === 'office98')) {
    const [px, py] = toM(P.x, P.y - 6);
    const ang = { up: -Math.PI / 2, down: Math.PI / 2, left: Math.PI, right: 0 }[P.dir];
    x.save(); x.translate(px, py); x.rotate(ang); x.fillStyle = '#fff'; x.strokeStyle = '#000'; x.lineWidth = 1.5 * DPR;
    x.beginPath(); x.moveTo(ts * 0.85, 0); x.lineTo(-ts * 0.5, -ts * 0.55); x.lineTo(-ts * 0.5, ts * 0.55); x.closePath(); x.stroke(); x.fill(); x.restore();
  }
  const away = objTargets().filter(t => t[0] !== mapTab).map(t => MAP_NAMES[t[0]]);
  $('#mapObj').textContent = G.objText ? 'Objetivo: ' + G.objText + (away.length && !objTargets().some(t => t[0] === mapTab) ? ` — ${[...new Set(away)].join(', ')}` : '') : 'Sem objetivo no momento.';
}
$('#mapBtn').addEventListener('click', () => openMap());
$('#mapClose').addEventListener('click', () => { A.blip(); closeMap(); });
$('#mapTabs').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; A.blip(); mapTab = b.dataset.m; drawMapOv(); });
addEventListener('keydown', e => { if (e.key.toLowerCase() === 'm' && G.mode === 'explore') { if ($('#mapov').classList.contains('show')) closeMap(); else openMap(); } });

/* ---------- tela cheia ao começar ---------- */
let fsNext = null;
function goFull() { const d = document.documentElement; try { const r = (d.requestFullscreen || d.webkitRequestFullscreen).call(d); r && r.catch && r.catch(() => {}); } catch (e) {} }
function askFull(next) {
  const d = document.documentElement, can = !!(d.requestFullscreen || d.webkitRequestFullscreen) && document.fullscreenEnabled !== false;
  if (!can || document.fullscreenElement || document.webkitFullscreenElement) return next();
  fsNext = next; $('#fsAsk').className = 'ov show';
}

/* ---------- dossiê do Churreiro ---------- */
async function dossieAct() {
  const body = 'Nome verdadeiro: desconhecido. Todo mundo chamava ele de Senhor Versátil.\n\nVendia churros na porta da Hex Codex desde 1994. Dava churros de graça para crianças e voluntários: "por conta da casa".\n\n13/10/1998, 03:00 — câmera da entrada: uma menina de balão amarelo pede um churros e aponta para dentro do prédio. Ele entra empurrando o carrinho, procurando o pai dela. A porta de vidro fecha.\n\nEle nunca saiu. Nenhuma câmera mostra ele lá dentro.\n\n14/10/1998 — os 31 voluntários da Turma 04 descrevem o mesmo homem de avental, com os mesmos detalhes, sem nunca terem conversado entre si. Ele virou a primeira lembrança compartilhada do prédio: o Experimento 04.\n\nDesde então, o 04 anda pelos corredores tocando um sino. Ele não sabe que morreu. Só quer vender um churros.\n\nGrampeado na última folha: um saquinho de papel de churros, vazio. Escrito à caneta: "por conta da casa".';
  await readDoc('dossie04', 'Dossiê — Experimento 04 (o Churreiro)', body);
  if (!F.dossie) { F.dossie = 1; give('saquinho'); }
}
const MARKS = [[1, 173, 143], [2, 200, 143], [3, 79, 94], [4, 144, 94], ['d', 229, 224]];
function drawWorldMarks() {
  if (G.map.name !== 'office') return;
  const b = Math.sin(G.t * 5) * 1.5;
  for (const [k, x, y] of MARKS) { if (k === 'd' ? F.dossie : F['q' + k]) continue; arrowAt(WX(x), WY(y) + b, 0.75, '#e8c46a'); }
}
