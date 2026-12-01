/* CAIXAS DE SUPRIMENTOS do battle royale (2026-11-29, o Thiago: "você encontra uma caixa e aperta E pra abrir. Aí já vai
   selecionar a primeira coisa (arma, granada, munição; importante separar a munição da arma), rola com o scroll e aperta E pra
   pegar. É possível ligar o AutoColetar... evita quando uma mira incompatível tá perto de uma arma que você quer pegar").
   - No começo da partida, o saque que nascia solto (armas de brLoot, caixas de cura e placa, granadas, peças de arma e as vantagens
     das classes) é juntado em caixas: cada arma vira o centro de uma caixa e o resto vai para a caixa mais perto no mesmo piso (até
     4 m); o que sobra longe de tudo forma caixas próprias. A arma entra só com o pente; a munição dela é um item à parte
     ("Munição de fuzil · 60"). Tudo sai da semente do saque da partida, então todo mundo monta as mesmas caixas.
   - E perto da caixa abre a lista, já com o primeiro item escolhido; a roda do mouse (ou as setas) escolhe, E pega, Esc fecha, e
     ela fecha sozinha ao se afastar. No celular, toca-se no item.
   - Pegar: arma (até 2, sem repetir o tipo; com as duas, a da mão volta para a caixa), munição (vai para as armas do tipo; o que
     não couber fica guardado e entra na próxima arma daquele tipo), granada (até 3, do mesmo tipo), placa e cura (bolsa até 3),
     peça de arma (só na arma da mão, se servir) e vantagem (com duas, a mais antiga volta para a caixa).
   - AutoColetar (T com a caixa aberta, fica salvo): ao abrir, pega sozinho a munição das suas armas, placas, curas e granadas.
   - Robôs com pistola procuram caixa com arma e tiram de lá; também pegam placa e cura quando precisam.
   - Em rede, quem decide é o anfitrião (como nas mochilas): o convidado pede, o anfitrião tira o item e avisa todo mundo. */
const BR_CX = { lista: [], aberta: null, sel: 0, ui: null, pedido: 0, seq: 0, auto: false, geo: null, mats: null };
try { BR_CX.auto = localStorage.getItem('tiro_br_autocoletar') === '1'; } catch (_) { /* sem armazenamento: desligado */ }
const BR_CX_MUN = { ar: 'Munição de fuzil', smg: 'Munição de submetralhadora', shotgun: 'Cartuchos de escopeta', sniper: 'Munição de precisão', pistol: 'Munição de pistola' };
const BR_CX_CAT = { ar: 'Fuzil', smg: 'Submetralhadora', shotgun: 'Escopeta', sniper: 'Rifle de precisão', pistol: 'Pistola' };
const BR_CX_NADE = { frag: 'Granada de fragmentação', smoke: 'Granada de fumaça', flash: 'Granada atordoante' };
const brCxCat = (def) => { const c = (def && ((def.base && def.base.cat) || def.cat)) || 'ar'; return BR_CX_MUN[c] ? c : 'ar'; };

/* ---------- montagem ---------- */
function brCxMalha(x, y, z, giro) {
  if (!BR_CX.geo) {
    BR_CX.geo = { corpo: new THREE.BoxGeometry(0.95, 0.46, 0.6), tampa: new THREE.BoxGeometry(0.99, 0.08, 0.64), faixa: new THREE.BoxGeometry(0.97, 0.06, 0.62), alca: new THREE.BoxGeometry(0.06, 0.05, 0.18) };
    BR_CX.mats = { corpo: new THREE.MeshStandardMaterial({ color: 0x4c5a32, roughness: 0.75, metalness: 0.1 }), tampa: new THREE.MeshStandardMaterial({ color: 0x3e4a28, roughness: 0.7, metalness: 0.15 }),
      faixa: new THREE.MeshStandardMaterial({ color: 0xe0b030, roughness: 0.6, emissive: 0xe0b030, emissiveIntensity: 0.18 }), metal: new THREE.MeshStandardMaterial({ color: 0x2a2c2e, roughness: 0.4, metalness: 0.7 }) };
  }
  const G = BR_CX.geo, M = BR_CX.mats, g = new THREE.Group();
  const corpo = new THREE.Mesh(G.corpo, M.corpo); corpo.position.y = 0.23; corpo.castShadow = true; g.add(corpo);
  const faixa = new THREE.Mesh(G.faixa, M.faixa); faixa.position.y = 0.3; g.add(faixa);
  const tampa = new THREE.Mesh(G.tampa, M.tampa); tampa.position.y = 0.5; tampa.castShadow = true; g.add(tampa);
  for (const sx of [-1, 1]) { const a = new THREE.Mesh(G.alca, M.metal); a.position.set(sx * 0.5, 0.33, 0); g.add(a); }
  g.position.set(x, y, z); g.rotation.y = giro; scene.add(g);
  return { g, tampa };
}
function brCxMontar() {
  brCxLimpar();
  const armas = DROP.list.map((d) => ({ def: d.def, mag: d.mag, reserve: d.reserve, x: d.obj.position.x, y: d.obj.position.y - 0.5, z: d.obj.position.z }));
  for (const d of DROP.list.slice()) removeDrop(d);
  const soltos = [];
  for (const c of BR.caixas || []) { scene.remove(c.m); soltos.push(c); }
  BR.caixas = [];
  if (typeof TC_BR !== 'undefined') for (const it of TC_BR.itens.slice()) { soltos.push({ tipo: 'vantagem', perk: it.perk, x: it.x, y: it.y, z: it.z }); tcBrRemove(it); }
  const caixas = [];
  for (const a of armas) {
    const id = (a.def.base && a.def.base.id) || a.def.id, cat = brCxCat(a.def);
    caixas.push({ x: a.x, y: a.y, z: a.z, itens: [
      { tipo: 'arma', id, att: [...(a.def.att || [])], camo: a.def.camo || null, mag: a.def.mag, reserve: 0 },
      { tipo: 'municao', cat, qtd: Math.max(1, a.mag + a.reserve - a.def.mag) },
    ] });
  }
  for (const s of soltos) {
    let alvo = null, bd = 4;
    for (const c of caixas) { const d = hyp(c.x - s.x, c.z - s.z); if (d < bd && Math.abs(c.y - s.y) < 1.5) { bd = d; alvo = c; } }
    if (!alvo) { alvo = { x: s.x, y: s.y, z: s.z, itens: [] }; caixas.push(alvo); }
    if (s.tipo === 'peca') alvo.itens.push({ tipo: 'peca', att: s.att });
    else if (s.tipo === 'granada') alvo.itens.push({ tipo: 'granada', ntipo: s.ntipo });
    else if (s.tipo === 'cura' || s.tipo === 'colete') alvo.itens.push({ tipo: s.tipo });
    else if (s.tipo === 'vantagem') alvo.itens.push({ tipo: 'vantagem', perk: s.perk });
  }
  caixas.forEach((c, n) => {
    const y = groundHeight(c.x, c.z, c.y + 1, 0.3), giro = ((n * 2.399) % TAU);
    const { g, tampa } = brCxMalha(c.x, y, c.z, giro);
    c.y = y; c.id = 'cx' + n; c.g = g; c.tampa = tampa;
    c.itens.forEach((it, i) => { it.k = c.id + ':' + i; });
    BR_CX.lista.push(c);
  });
}
function brCxLimpar() { for (const c of BR_CX.lista) scene.remove(c.g); BR_CX.lista = []; BR_CX.aberta = null; BR_CX.seq = 0; if (BR_CX.ui) BR_CX.ui.style.display = 'none'; }
function brCxPorId(id) { return BR_CX.lista.find((c) => c.id === id); }

/* ---------- textos e ícones ---------- */
const BR_CX_SVG = {
  municao: '<path d="M5 9h3v11H5zM10.5 6h3v14h-3zM16 9h3v11h-3zM5 9l1.5-4L8 9zM10.5 6 12 2l1.5 4zM16 9l1.5-4L19 9z"/>',
  granada: '<path d="M10 3h4v3h-4zM12 6a7 7 0 1 1 0 14 7 7 0 0 1 0-14zm4-4 3 2-2 2z"/>',
  colete: '<path d="M5 4h14l-1 11c-.3 3-3 5-6 6-3-1-5.7-3-6-6z"/>',
  cura: '<path d="M9 3h6v6h6v6h-6v6H9v-6H3V9h6z"/>',
};
function brCxNome(it) {
  if (it.tipo === 'arma') { const d = WEAPONS[it.id]; return [d ? d.name : it.id, (BR_CX_CAT[brCxCat(d)] || 'Arma') + (it.att && it.att.length ? ' · ' + it.att.length + ' acessório' + (it.att.length > 1 ? 's' : '') : '') + ' · ' + it.mag + ' no pente']; }
  if (it.tipo === 'municao') return [BR_CX_MUN[it.cat], it.qtd + ' balas'];
  if (it.tipo === 'granada') return [BR_CX_NADE[it.ntipo] || 'Granada', 'Granada'];
  if (it.tipo === 'colete') return ['Placa de colete', '+50 de colete'];
  if (it.tipo === 'cura') return ['Seringa de cura', '+50 de vida'];
  if (it.tipo === 'peca') return [ATT[it.att] ? ATT[it.att].name : it.att, 'Acessório'];
  if (it.tipo === 'vantagem') { const v = TIRO_CLASSES_CONFIG.vantagens[it.perk]; return [v ? v.nome : it.perk, 'Vantagem']; }
  return ['?', ''];
}
function brCxIcone(it) {
  if (it.tipo === 'arma') { const u = typeof BRH_SIL !== 'undefined' && BRH_SIL.img[it.id]; return u ? `<img src="${u}" alt="">` : `<svg viewBox="0 0 64 20"><path fill="#fff" d="${BRH_ARMA[brCxCat(WEAPONS[it.id])] || BRH_ARMA.ar}"/></svg>`; }
  if (it.tipo === 'peca') { const u = (BR_AC.fotos && BR_AC.fotos[it.att]) || brAcIlustra(it.att); return `<img src="${u}" alt="" class="foto">`; }
  if (it.tipo === 'vantagem') return `<svg viewBox="0 0 24 24" style="color:#8affb4">${TC_ICONES[it.perk] || ''}</svg>`;
  const cor = { municao: '#e8c45a', granada: '#9fb07a', colete: '#4aa3ff', cura: '#5fd38a' }[it.tipo] || '#fff';
  return `<svg viewBox="0 0 24 24" style="fill:${cor}">${BR_CX_SVG[it.tipo] || ''}</svg>`;
}

/* ---------- regras de pegar (só lê; quem muda é brCxAplicar) ---------- */
function brCxBolsaMun(e) { return e.brMun || (e.brMun = {}); }
// '' se pode pegar; senão, o motivo
function brCxPode(e, it) {
  const A = e.arms;
  if (it.tipo === 'arma') return '';
  if (it.tipo === 'municao') return '';
  if (it.tipo === 'granada') return PL.nades >= BR_GRANADA.max ? 'Granadas cheias' : PL.nades > 0 && PL.nadeType !== it.ntipo ? 'Você carrega outro tipo de granada' : '';
  if (it.tipo === 'colete' || it.tipo === 'cura') return ((e.brBolsa && e.brBolsa[it.tipo]) || 0) >= BR_BOLSA_MAX ? (it.tipo === 'colete' ? 'Bolsa de placas cheia' : 'Bolsa de curas cheia') : '';
  if (it.tipo === 'peca') { if (brPecaArma(e, it.att) >= 0) return ''; const w = A && A.slots[A.cur], base = w && (w.def.base || w.def); return base && !attFits(base, it.att) ? 'Não serve na ' + base.name : 'Sem encaixe livre na arma da mão'; }
  if (it.tipo === 'vantagem') return TC_JOGO.vantagens.includes(it.perk) ? 'Você já tem esta vantagem' : '';
  return 'Item desconhecido';
}
// o que o AutoColetar pega sozinho
function brCxAutoQuer(e, it) {
  if (it.tipo === 'municao') return (e.arms.slots || []).some((s) => brCxCat(s.def) === it.cat) && !brCxPode(e, it);
  return (it.tipo === 'colete' || it.tipo === 'cura' || it.tipo === 'granada') && !brCxPode(e, it);
}
// dá o item ao jogador local; devolve o item que volta para a caixa (arma ou vantagem trocada), ou null
function brCxDar(it) {
  const P = PL.ent, A = P.arms;
  if (it.tipo === 'arma') {
    const def = weaponDef(it.id, it.att || [], it.camo || null) || WEAPONS[it.id]; if (!def) return null;
    const bolsa = brCxBolsaMun(P), cat = brCxCat(def), tira = Math.min(bolsa[cat] || 0, Math.max(0, Math.round(def.reserve * 1.5) - it.reserve));
    bolsa[cat] = (bolsa[cat] || 0) - tira;
    const novo = { def, mag: it.mag, reserve: it.reserve + tira };
    PL.knifeOut = false; P.busy = false;
    if (A.slots.length < 2 && !A.slots.some((s) => brCxCat(s.def) === cat)) { A.slots.push(novo); ctlSwitch(P, A.slots.length - 1); sfxMech('pickup'); return null; }
    let i = A.slots.findIndex((s) => brCxCat(s.def) === cat); if (i < 0) i = A.cur;
    const velho = A.slots[i];
    // a munição é do tipo de arma: trocando por outra do mesmo tipo, a reserva passa para a nova
    if (brCxCat(velho.def) === cat) { const passa = Math.min(velho.reserve, Math.max(0, Math.round(def.reserve * 1.5) - novo.reserve)); novo.reserve += passa; velho.reserve -= passa; }
    A.slots[i] = novo;
    if (i === A.cur) { A.reload = null; A.boltT = 0; A.switching = 0.52; A.switchTo = i; VM.action = null; VM.lowerTarget = 1; } else ctlSwitch(P, i);
    sfxMech('pickup');
    const vb = velho.def.base || velho.def;
    return { tipo: 'arma', id: vb.id, att: [...(velho.def.att || [])], camo: velho.def.camo || null, mag: velho.mag, reserve: velho.reserve };
  }
  if (it.tipo === 'municao') {
    let resto = it.qtd;
    for (const s of A.slots) { if (brCxCat(s.def) !== it.cat || resto <= 0) continue; const cabe = Math.max(0, Math.round(s.def.reserve * 1.5) - s.reserve), v = Math.min(cabe, resto); s.reserve += v; resto -= v; }
    if (resto > 0) { const b = brCxBolsaMun(P); b[it.cat] = (b[it.cat] || 0) + resto; }
    sfxMech('pickup'); hudMsg(BR_CX_MUN[it.cat] + ' +' + it.qtd, 'xp', 1.4); return null;
  }
  if (it.tipo === 'granada') { if (PL.nades <= 0) PL.nadeType = it.ntipo; PL.nades++; sfxMech('pickup'); hudMsg(`Granada (${PL.nades})`, 'xp', 1.4); return null; }
  if (it.tipo === 'colete' || it.tipo === 'cura') { const b = P.brBolsa || (P.brBolsa = { cura: 0, colete: 0 }); b[it.tipo]++; sfxMech('pickup'); hudMsg(it.tipo === 'cura' ? 'Cura guardada' : 'Placa guardada', 'xp', 1.4); return null; }
  if (it.tipo === 'peca') { brPecaPor(P, it.att); sfxMech('pickup'); return null; }
  if (it.tipo === 'vantagem') {
    const max = TIRO_CLASSES_CONFIG.battleRoyale.maxVantagens; let volta = null;
    if (TC_JOGO.vantagens.length >= max) { volta = { tipo: 'vantagem', perk: TC_JOGO.vantagens[0] }; TC_JOGO.vantagens = TC_JOGO.vantagens.slice(1); }
    TC_JOGO.vantagens.push(it.perk); sfxMech('pickup'); hudMsg(TIRO_CLASSES_CONFIG.vantagens[it.perk].nome + ' equipada', 'xp', 1.8);
    return volta;
  }
  return null;
}

/* ---------- rede: o anfitrião decide ---------- */
function brCxHost() { return !MATCH.online || brMotoHost(); }
// tira o item k da caixa, põe o item que volta (se houver) e avisa; para: 'local', id de rede de um jogador, ou 'bot'
function brCxConceder(cid, k, volta, para) {
  const c = brCxPorId(cid); if (!c) return false;
  const i = c.itens.findIndex((it) => it.k === k); if (i < 0) return false;
  const it = c.itens[i]; c.itens.splice(i, 1);
  if (volta) { volta.k = cid + ':v' + (++BR_CX.seq); c.itens.splice(i, 0, volta); }
  if (MATCH.online) netEvent({ k: 'cxTira', c: cid, item: k, v: volta || null, to: para }, PL.ent);
  brCxMudou(c);
  return it;
}
function brCxMudou(c) { c.tampa.position.y = c.itens.length ? 0.5 : 0.62; c.tampa.rotation.z = c.itens.length ? 0 : 0.5; if (BR_CX.aberta === c) brCxDesenha(); }
function brCxPegar(c, it) {
  const motivo = brCxPode(PL.ent, it); if (motivo) { hudMsg(motivo, 'neutral', 1.6); return; }
  if (brCxHost()) { const volta = brCxDar(it); brCxConceder(c.id, it.k, volta, MATCH.online ? NET.me : 'local'); return; }
  if (BR_CX.pedido && MATCH.time < BR_CX.pedido) return;
  BR_CX.pedido = MATCH.time + 1.5;
  // a arma ou a vantagem que voltaria para a caixa vai junto no pedido; o anfitrião só confirma
  const sim = brCxSimulaVolta(it);
  netEvent({ k: 'cxPede', c: c.id, item: it.k, v: sim }, PL.ent);
}
function brCxSimulaVolta(it) {
  const P = PL.ent, A = P.arms;
  if (it.tipo === 'arma') { const def = WEAPONS[it.id], cat = brCxCat(def); if (A.slots.length < 2 && !A.slots.some((s) => brCxCat(s.def) === cat)) return null; let i = A.slots.findIndex((s) => brCxCat(s.def) === cat); if (i < 0) i = A.cur; const v = A.slots[i], vb = v.def.base || v.def; let reserve = v.reserve; if (brCxCat(v.def) === cat) { const bolsa = brCxBolsaMun(P), tira = Math.min(bolsa[cat] || 0, Math.max(0, Math.round(def.reserve * 1.5) - it.reserve)); reserve -= Math.min(reserve, Math.max(0, Math.round(def.reserve * 1.5) - it.reserve - tira)); } return { tipo: 'arma', id: vb.id, att: [...(v.def.att || [])], camo: v.def.camo || null, mag: v.mag, reserve }; }
  if (it.tipo === 'vantagem' && TC_JOGO.vantagens.length >= TIRO_CLASSES_CONFIG.battleRoyale.maxVantagens) return { tipo: 'vantagem', perk: TC_JOGO.vantagens[0] };
  return null;
}
function brCxValida(v) { // o item que um convidado diz que volta para a caixa
  if (!v || typeof v !== 'object') return null;
  if (v.tipo === 'arma' && typeof v.id === 'string' && WEAPONS[v.id]) return { tipo: 'arma', id: v.id, att: Array.isArray(v.att) ? v.att.filter((a) => typeof a === 'string' && ATT[a]).slice(0, 6) : [], camo: typeof v.camo === 'string' ? v.camo : null, mag: clamp(v.mag | 0, 0, 300), reserve: clamp(v.reserve | 0, 0, 999) };
  if (v.tipo === 'vantagem' && typeof v.perk === 'string' && TIRO_CLASSES_CONFIG.vantagens[v.perk]) return { tipo: 'vantagem', perk: v.perk };
  return null;
}
function brCxRecebe(e, ev) {
  if (ev.k === 'cxPede') { // anfitrião
    if (!brCxHost() || typeof ev.c !== 'string' || typeof ev.item !== 'string' || !e) return;
    const c = brCxPorId(ev.c); if (!c || hyp(e.pos.x - c.x, e.pos.z - c.z) > 3.5) return;
    brCxConceder(ev.c, ev.item, brCxValida(ev.v), netIdOf(e));
    return;
  }
  if (ev.k === 'cxTira') { // todos, vindo do anfitrião
    if (brCxHost() || !e || netIdOf(e) !== NET.hostId) return;
    const c = brCxPorId(ev.c); if (!c) return;
    const i = c.itens.findIndex((it) => it.k === ev.item); if (i < 0) return;
    const it = c.itens[i]; c.itens.splice(i, 1);
    const v = brCxValida(ev.v); if (v) { v.k = ev.c + ':' + (typeof ev.v.k === 'string' ? ev.v.k.split(':')[1] : 'v' + (++BR_CX.seq)); c.itens.splice(i, 0, v); }
    if (ev.to === NET.me) { BR_CX.pedido = 0; brCxDar(it); }
    brCxMudou(c);
  }
}

/* ---------- a lista na tela ---------- */
function brCxUI() {
  if (BR_CX.ui) return BR_CX.ui;
  const s = document.createElement('style'); s.textContent = `
#brCaixa{position:fixed;left:calc(50% + 70px);top:50%;transform:translateY(-50%);z-index:42;width:min(380px,44vw);display:none;color:#fff;font:13px/1.25 var(--hud,system-ui);
  background:linear-gradient(90deg,#101317f4,#101317e0);border:1px solid #ffffff22;border-left:3px solid #ffc43d;border-radius:3px;box-shadow:0 10px 30px #000a;pointer-events:auto}
#brCaixa header{display:flex;justify-content:space-between;align-items:center;padding:9px 12px 7px;font:800 13px/1 var(--hud,system-ui);letter-spacing:.06em;text-transform:uppercase;border-bottom:1px solid #ffffff1a}
#brCaixa header button{background:none;border:0;color:#fff;font:700 16px system-ui;cursor:pointer;padding:0 4px}
#brCaixa ul{list-style:none;margin:0;padding:5px;max-height:min(52vh,420px);overflow:auto}
#brCaixa li{display:grid;grid-template-columns:78px 1fr;align-items:center;gap:10px;padding:6px 8px;border-radius:2px;border-left:3px solid transparent;cursor:pointer}
#brCaixa li:hover{background:#ffffff10}
#brCaixa li.sel{background:#ffc43d24;border-left-color:#ffc43d}
#brCaixa li.nao b{color:#ffffff99}
#brCaixa li .ic{display:grid;place-items:center;height:30px}
#brCaixa li .ic img{max-width:76px;max-height:30px;object-fit:contain}
#brCaixa li .ic img.foto{border-radius:3px;filter:brightness(1.6)}
#brCaixa li .ic svg{width:26px;height:26px}
#brCaixa li .ic svg[viewBox="0 0 64 20"]{width:72px;height:24px}
#brCaixa li b{display:block;font:700 14px/1.15 var(--hud,system-ui)}
#brCaixa li small{display:block;color:#ffffffa6;font-size:11px;text-transform:uppercase;letter-spacing:.03em}
#brCaixa li em{display:block;font-style:normal;color:#ff8a7a;font-size:11px}
#brCaixa .vazia{padding:14px 12px;color:#ffffffa6}
#brCaixa footer{display:flex;flex-wrap:wrap;gap:4px 12px;padding:7px 12px 9px;border-top:1px solid #ffffff1a;font:600 11px/1.2 var(--hud,system-ui);color:#ffffffc0}
#brCaixa footer kbd{display:inline-grid;place-items:center;min-width:16px;height:16px;padding:0 3px;margin-right:4px;background:#fff;color:#111;border-radius:2px;font:800 10px/1 system-ui}
#brCaixa footer .on{color:#8affb4}
@media (max-width:760px){#brCaixa{left:50%;top:auto;bottom:12px;transform:translateX(-50%);width:min(420px,94vw)}}`;
  document.head.appendChild(s);
  const el = document.createElement('div'); el.id = 'brCaixa'; document.body.appendChild(el);
  el.addEventListener('click', (ev) => {
    if (ev.target.closest('[data-fechar]')) { brCxFechar(); return; }
    if (ev.target.closest('[data-auto]')) { brCxAutoTroca(); return; }
    const li = ev.target.closest('li[data-i]'); if (!li || !BR_CX.aberta) return;
    const i = +li.dataset.i; if (BR_CX.sel === i || inputMode() === 'touch') { const it = BR_CX.aberta.itens[i]; if (it) brCxPegar(BR_CX.aberta, it); } else { BR_CX.sel = i; brCxDesenha(); }
  });
  return BR_CX.ui = el;
}
function brCxDesenha() {
  const el = brCxUI(), c = BR_CX.aberta; if (!c) { el.style.display = 'none'; return; }
  BR_CX.sel = clamp(BR_CX.sel, 0, Math.max(0, c.itens.length - 1));
  const toque = inputMode() === 'touch', g = actGlyph('use');
  const linhas = c.itens.map((it, i) => { const [n, sub] = brCxNome(it), motivo = brCxPode(PL.ent, it);
    return `<li data-i="${i}" class="${i === BR_CX.sel ? 'sel' : ''}${motivo ? ' nao' : ''}"><span class="ic">${brCxIcone(it)}</span><span><b>${esc(n)}</b><small>${esc(sub)}</small>${motivo ? `<em>${esc(motivo)}</em>` : ''}</span></li>`; }).join('');
  el.innerHTML = `<header><span>Caixa de suprimentos · ${c.itens.length}</span><button type="button" data-fechar aria-label="Fechar">✕</button></header>`
    + (c.itens.length ? `<ul>${linhas}</ul>` : '<div class="vazia">Caixa vazia.</div>')
    + `<footer>${toque ? '<span>Toque no item para pegar</span>' : `<span><kbd>⇅</kbd>Roda: escolher</span><span>${g || '<kbd>E</kbd>'} Pegar</span><span><kbd>Esc</kbd>Fechar</span>`}<span data-auto style="cursor:pointer" class="${BR_CX.auto ? 'on' : ''}">${toque ? '' : '<kbd>T</kbd>'}AutoColetar: ${BR_CX.auto ? 'ligado' : 'desligado'}</span></footer>`;
  el.style.display = 'block';
  const sel = el.querySelector('li.sel'); if (sel && sel.scrollIntoView) sel.scrollIntoView({ block: 'nearest' });
}
function brCxAbrir(c) {
  BR_CX.aberta = c; BR_CX.sel = 0; sfxMech('pickup');
  if (BR_CX.auto) brCxAutoColetar(c);
  brCxDesenha();
}
function brCxFechar() { BR_CX.aberta = null; if (BR_CX.ui) BR_CX.ui.style.display = 'none'; }
function brCxAutoTroca() {
  BR_CX.auto = !BR_CX.auto; try { localStorage.setItem('tiro_br_autocoletar', BR_CX.auto ? '1' : '0'); } catch (_) { /* fica só nesta partida */ }
  hudMsg('AutoColetar ' + (BR_CX.auto ? 'ligado' : 'desligado'), 'neutral', 1.4);
  if (BR_CX.auto && BR_CX.aberta) brCxAutoColetar(BR_CX.aberta);
  brCxDesenha();
}
function brCxAutoColetar(c) {
  // em rede, um pedido por vez: o resto vai nas próximas aberturas/toques (o anfitrião responde rápido)
  for (const it of c.itens.slice()) { if (!brCxAutoQuer(PL.ent, it)) continue; brCxPegar(c, it); if (!brCxHost()) break; }
}
function brCxPerto() {
  const e = PL.ent; if (!BR.on || MATCH.state !== 'playing' || !e || !e.alive || e.brCaido || e.brQueda || e.brAviao || (typeof BR_MOTO !== 'undefined' && BR_MOTO.meu)) return null;
  let melhor = null, bd = 1.9;
  for (const c of BR_CX.lista) { const d = hyp(e.pos.x - c.x, e.pos.z - c.z); if (d < bd && Math.abs(e.pos.y - c.y) < 1.5) { bd = d; melhor = c; } }
  return melhor;
}

/* ---------- robôs ---------- */
function brCxRobos(dt) {
  if (!brCxHost()) return;
  BR_CX.botT = (BR_CX.botT || 0) - dt; if (BR_CX.botT > 0) return; BR_CX.botT = 0.3;
  for (const b of entities) {
    if (b.isPlayer || b.isRemote || b.off || !b.alive || b.brCaido) continue;
    if (MATCH.online && !b.netBot) continue;
    for (const c of BR_CX.lista) {
      if (!c.itens.length || Math.abs(b.pos.y - c.y) > 1.5 || hyp(b.pos.x - c.x, b.pos.z - c.z) > 2.2) continue;
      for (const it of c.itens.slice()) {
        if (it.tipo === 'arma' && b.weapon && b.weapon.cat === 'pistol' && WEAPONS[it.id] && WEAPONS[it.id].cat !== 'pistol') {
          if (!b.brArma) b.brArma = b.weapon;
          const def = WEAPONS[it.id]; b.weapon = def; b.arms = makeArms([def.id], 60);
          if (b.model && b.model.gunKey !== def.key) setSoldierGun(b.model, def.key);
          brCxConceder(c.id, it.k, null, 'bot');
        } else if (it.tipo === 'colete' && (b.brColete || 0) < BR_CAIXAS.colete.max) { b.brColete = Math.min(BR_CAIXAS.colete.max, (b.brColete || 0) + BR_CAIXAS.colete.ganho); brCxConceder(c.id, it.k, null, 'bot'); }
        else if (it.tipo === 'cura' && b.health < BR_CAIXAS.cura.max) { b.health = Math.min(BR_CAIXAS.cura.max, b.health + BR_CAIXAS.cura.ganho); brCxConceder(c.id, it.k, null, 'bot'); }
      }
    }
  }
}

/* ---------- ligações ---------- */
{
  const inicio0 = brInicio;
  brInicio = function (...a) { const r = inicio0(...a); try { brCxMontar(); } catch (err) { if (typeof gpuLog === 'function') gpuLog('caixas do BR: ' + (err && err.message)); } return r; };
  const limpa0 = brLimpa;
  brLimpa = function () { brCxLimpar(); return limpa0(); };
  const passo0 = brUpdate;
  brUpdate = function (dt) {
    const r = passo0(dt);
    if (BR.on && MATCH.state === 'playing') {
      brCxRobos(dt);
      const c = BR_CX.aberta;
      if (c && (!PL.ent.alive || hyp(PL.ent.pos.x - c.x, PL.ent.pos.z - c.z) > 2.6 || Math.abs(PL.ent.pos.y - c.y) > 1.8)) brCxFechar();
    } else if (BR_CX.aberta) brCxFechar();
    return r;
  };
  // os robôs com pistola vão atrás de caixa com arma (antes: arma solta no chão)
  const meta0 = pickGoal;
  pickGoal = function (b, now) {
    if (BR.on && BR.z && b.weapon && b.weapon.cat === 'pistol' && Math.random() < 0.75) {
      let best = null, bd = 45;
      for (const c of BR_CX.lista) {
        if (!c.itens.some((it) => it.tipo === 'arma' && WEAPONS[it.id] && WEAPONS[it.id].cat !== 'pistol')) continue;
        const d = hyp(c.x - b.pos.x, c.z - b.pos.z); if (d < bd && brDentroZ(BR.z.alvo, c.x, c.z, 0.9)) { bd = d; best = c; }
      }
      if (best) return new V3(best.x, best.y, best.z);
    }
    return meta0(b, now);
  };
  const usar0 = mechaUse;
  mechaUse = function () {
    if (BR_CX.aberta) { const it = BR_CX.aberta.itens[BR_CX.sel]; if (it) brCxPegar(BR_CX.aberta, it); else brCxFechar(); return true; }
    const c = brCxPerto(); if (c && !brCaidoPerto()) { brCxAbrir(c); return true; }
    return usar0();
  };
  const perto0 = mechaNear;
  mechaNear = function () { return perto0() || (BR.on && !BR_CX.aberta && brCxPerto()) || null; };
  const aviso0 = mechaPrompt;
  mechaPrompt = function () {
    if (BR.on && !BR_CX.aberta) { const c = brCxPerto(); if (c && !brCaidoPerto()) { const g = actGlyph('use'); return (g ? g + ' ' : '') + (c.itens.length ? `Abrir caixa (${c.itens.length})` : 'Caixa vazia'); } }
    return aviso0();
  };
  // no celular, o botão de ação aparece perto da caixa
  const toque0 = touchTick;
  touchTick = function () { toque0(); if (typeof TC !== 'undefined' && TC.root && !TC.edit && BR.on && MATCH.state === 'playing' && (BR_CX.aberta || brCxPerto())) { TC.el.pick.classList.remove('gone'); touchPickIcon(false); TC.el.pick.setAttribute('aria-label', BR_CX.aberta ? 'Pegar item' : 'Abrir caixa'); } };
  const rede0 = netEventIn;
  netEventIn = function (e, ev) { if (BR.on && ev && (ev.k === 'cxPede' || ev.k === 'cxTira')) { brCxRecebe(e, ev); return; } return rede0(e, ev); };
  // roda do mouse e teclas com a caixa aberta (antes do jogo: a roda trocaria de arma)
  addEventListener('wheel', (ev) => {
    if (!BR_CX.aberta) return;
    ev.preventDefault(); ev.stopImmediatePropagation();
    const n = BR_CX.aberta.itens.length; if (!n) return;
    BR_CX.sel = (BR_CX.sel + (ev.deltaY > 0 ? 1 : -1) + n) % n; brCxDesenha();
  }, { capture: true, passive: false });
  addEventListener('keydown', (ev) => {
    if (!BR_CX.aberta || (typeof CHAT !== 'undefined' && CHAT.open)) return;
    const n = BR_CX.aberta.itens.length;
    if (ev.code === 'Escape') { brCxFechar(); ev.preventDefault(); ev.stopImmediatePropagation(); return; }
    if (ev.code === 'KeyT' && !ev.repeat) { brCxAutoTroca(); ev.preventDefault(); ev.stopImmediatePropagation(); return; }
    if ((ev.code === 'ArrowDown' || ev.code === 'ArrowUp') && n) { BR_CX.sel = (BR_CX.sel + (ev.code === 'ArrowDown' ? 1 : -1) + n) % n; brCxDesenha(); ev.preventDefault(); ev.stopImmediatePropagation(); }
  }, true);
}
