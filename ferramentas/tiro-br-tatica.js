/* Tática do Battle royale: marcações da dupla, mochila de espólios, áreas com mais
   suprimentos e consumíveis guardados. O anfitrião decide cada saque em rede. */
const BR_BOLSA_MAX = 3;
const BR_TAT = { malas: new Map(), marcas: new Map(), areas: [], seq: 0, pedido: false, ui: null, ponto: new V3() };
const BR_PING = { ir: ['Vamos para lá', '#68d8ff'], inimigo: ['Inimigo aqui', '#ff6c63'], item: ['Item aqui', '#ffdb72'] };

function brTatPode(e = PL.ent) {
  return BR.on && MATCH.state === 'playing' && e && e.alive && !e.brOut && !e.brCaido && !e.brQueda;
}
function brTatEnvia(ev, e) { if (MATCH.online && NET.on) netEvent(ev, e || PL.ent); }
function brTatBotao(texto, acao) {
  const b = document.createElement('button'); b.type = 'button'; b.textContent = texto;
  b.style.cssText = 'background:rgba(18,25,34,.88);border:1px solid #a8bfd0;border-radius:5px;color:white;padding:7px;font:600 12px sans-serif;touch-action:manipulation';
  b.addEventListener('pointerdown', (ev) => { ev.preventDefault(); ev.stopPropagation(); acao(); });
  return b;
}
function brTatUI() {
  if (BR_TAT.ui) return BR_TAT.ui;
  const root = document.createElement('div'); root.style.cssText = 'position:fixed;left:12px;top:28%;z-index:40;color:white;font:600 12px sans-serif;pointer-events:none;display:none';
  const linha = () => { const el = document.createElement('div'); el.style.cssText = 'display:flex;flex-wrap:wrap;max-width:calc(100vw - 24px);gap:4px;margin-bottom:4px;pointer-events:auto'; root.appendChild(el); return el; };
  const bolsa = linha(), pings = linha(), mala = linha();
  // (2026-11-28) no computador a bolsa e as marcações viram teclas (a bolsa aparece embaixo, junto da vida: tiro-br-hud.js);
  // os botões ficam só no celular. A mochila de saque sai do canto e vira o cartão de pegar, embaixo da mira.
  root.id = 'brTatRaiz'; bolsa.id = 'brTatBolsa'; pings.id = 'brTatPings'; mala.id = 'brTatMala'; mala.classList.add('brPega');
  const cura = brTatBotao('', () => brTatUsa('cura')), placa = brTatBotao('', () => brTatUsa('colete'));
  bolsa.append(cura, placa);
  for (const [tipo, nome] of [['ir', 'Ir [Z]'], ['inimigo', 'Inimigo [X]'], ['item', 'Item [V]']]) pings.appendChild(brTatBotao(nome, () => brTatMarcar(tipo)));
  const titulo = document.createElement('span'); titulo.style.cssText = 'align-self:center;background:rgba(18,25,34,.88);padding:6px;border-radius:4px'; titulo.textContent = 'Mochila:'; mala.appendChild(titulo);
  for (const [tipo, nome] of [['ammo', 'Munição [6]'], ['cura', 'Cura [7]'], ['colete', 'Placa [8]'], ['granada', 'Granada [9]']]) mala.appendChild(brTatBotao(nome, () => brTatPedir(tipo)));
  document.body.appendChild(root); document.body.appendChild(mala);
  const marca = document.createElement('div'); marca.style.cssText = 'position:fixed;z-index:39;pointer-events:none;display:none;color:white;text-shadow:0 1px 4px black;font:700 13px sans-serif;text-align:center;transform:translate(-50%,-100%)'; document.body.appendChild(marca);
  const legenda = document.createElement('div'); legenda.style.cssText = 'display:inline-block;background:rgba(18,25,34,.88);padding:5px;color:#ffd15b;border-radius:4px'; legenda.textContent = '● Mais itens no minimapa'; legenda.id = 'brTatLegenda'; root.appendChild(legenda);
  return BR_TAT.ui = { root, pings, mala, cura, placa, marca, legenda };
}
function brTatUsa(tipo) {
  const e = PL.ent, b = e.brBolsa;
  if (!brTatPode() || BR_MOTO.meu || !b || !b[tipo]) return;
  const def = BR_CAIXAS[tipo], atual = tipo === 'cura' ? e.health : (e.brColete || 0);
  if (atual >= def.max) { hudMsg(tipo === 'cura' ? 'Vida cheia' : 'Colete cheio', 'neutral', 1.5); return; }
  b[tipo]--;
  if (tipo === 'cura') e.health = Math.min(def.max, atual + def.ganho); else e.brColete = Math.min(def.max, atual + def.ganho);
  sfxMech('pickup'); hudMsg(tipo === 'cura' ? 'Cura usada' : 'Placa usada', 'xp', 1.5);
}
function brTatMarcar(tipo) {
  if (!brTatPode() || !BR.duo || !BR_PING[tipo]) return;
  const dir = camFwd(new V3()), o = camera.position, h = rayWorld(o.x, o.y, o.z, dir.x, dir.y, dir.z, 180, 1);
  const alvo = tipo === 'inimigo' ? rayEntities(o, dir, h ? h.t : 180, PL.ent) : null, t = alvo ? alvo.t : h ? h.t : 180;
  const p = new V3().copy(o).addScaledVector(dir, t);
  p.x = clamp(p.x, MAP.x0, MAP.x1); p.z = clamp(p.z, MAP.z0, MAP.z1);
  if (!h && !alvo) p.y = groundHeight(p.x, p.z, p.y + 2, 0.3);
  const ev = { k: 'btPing', tipo, x: +p.x.toFixed(2), y: +p.y.toFixed(2), z: +p.z.toFixed(2) };
  brTatRecebePing(PL.ent, ev); brTatEnvia(ev);
}
function brTatRecebePing(e, ev) {
  if (!BR.duo || !e || !BR_PING[ev.tipo] || (e !== PL.ent && brParceiro(PL.ent) !== e)) return;
  const x = +ev.x, y = +ev.y, z = +ev.z;
  if (![x, y, z].every(Number.isFinite) || x < MAP.x0 || x > MAP.x1 || z < MAP.z0 || z > MAP.z1 || y < -100 || y > 500) return;
  BR_TAT.marcas.set('dupla', { tipo: ev.tipo, p: new V3(x, y, z), ate: MATCH.time + 12 });
  if (e !== PL.ent) hudMsg(`${e.name}: ${BR_PING[ev.tipo][0]}`, 'neutral', 2);
}
function brTatMalaCria(ev) {
  if (typeof ev.id !== 'string' || ev.id.length > 100 || BR_TAT.malas.has(ev.id) || !Array.isArray(ev.ammo)) return;
  const x = +ev.x, y = +ev.y, z = +ev.z;
  if (![x, y, z].every(Number.isFinite) || x < MAP.x0 || x > MAP.x1 || z < MAP.z0 || z > MAP.z1 || y < -100 || y > 500) return;
  const geo = BR_TAT.geo || (BR_TAT.geo = new THREE.BoxGeometry(0.65, 0.38, 0.45));
  const mat = BR_TAT.mat || (BR_TAT.mat = new THREE.MeshStandardMaterial({ color: 0x665c42, roughness: 0.9 }));
  const m = new THREE.Mesh(geo, mat); m.position.set(x, y + 0.19, z); scene.add(m);
  const ammo = {}; for (const a of ev.ammo.slice(0, 8)) if (Array.isArray(a) && typeof a[0] === 'string' && a[0].length < 30) ammo[a[0]] = clamp(a[1] | 0, 0, 1000);
  BR_TAT.malas.set(ev.id, { id: ev.id, x, y, z, m, ammo, cura: clamp(ev.cura | 0, 0, BR_BOLSA_MAX), colete: clamp(ev.colete | 0, 0, BR_BOLSA_MAX), granada: clamp(ev.granada | 0, 0, BR_GRANADA.max), ntipo: NADE_TYPES[ev.ntipo] ? ev.ntipo : 'frag' });
}
function brTatMalaPerto() {
  if (!brTatPode() || BR_MOTO.meu) return null;
  let melhor = null, distancia = 2;
  for (const m of BR_TAT.malas.values()) { const d = hyp(m.x - PL.ent.pos.x, m.z - PL.ent.pos.z); if (d < distancia && Math.abs(m.y - PL.ent.pos.y) < 1.5) { melhor = m; distancia = d; } }
  return melhor;
}
function brTatCapacidade(tipo) {
  const e = PL.ent, b = e.brBolsa || { cura: 0, colete: 0 };
  if (tipo === 'cura' || tipo === 'colete') return BR_BOLSA_MAX - b[tipo];
  if (tipo === 'granada') return BR_GRANADA.max - PL.nades;
  const caps = {}; for (const w of e.arms.slots) caps[w.def.cat] = (caps[w.def.cat] || 0) + Math.max(0, w.def.reserve - w.reserve);
  return caps;
}
function brTatPedir(tipo) {
  const m = brTatMalaPerto(); if (!m || BR_TAT.pedido) return;
  if (tipo === 'granada' && PL.nades > 0 && PL.nadeType !== m.ntipo) { hudMsg('Você já carrega outro tipo de granada', 'neutral', 2); return; }
  const cap = brTatCapacidade(tipo), ev = { k: 'btPedir', id: m.id, tipo, cap };
  if (brMotoHost()) brTatConcede(PL.ent, ev); else { BR_TAT.pedido = MATCH.time + 2; brTatEnvia(ev); }
}
function brTatConcede(e, ev) {
  const m = BR_TAT.malas.get(ev.id), tipo = ev.tipo;
  if (!brMotoHost() || !m || !e || !e.alive || e.brCaido || hyp(e.pos.x - m.x, e.pos.z - m.z) > 3 || Math.abs(e.pos.y - m.y) > 2) return;
  const ganho = { ammo: {}, cura: 0, colete: 0, granada: 0, ntipo: m.ntipo };
  if (tipo === 'ammo' && ev.cap && typeof ev.cap === 'object') {
    for (const cat of Object.keys(m.ammo)) { const n = Math.min(m.ammo[cat], clamp(ev.cap[cat] | 0, 0, 1000)); if (n > 0) { ganho.ammo[cat] = n; m.ammo[cat] -= n; } }
  } else if (tipo === 'cura' || tipo === 'colete' || tipo === 'granada') {
    const n = Math.min(m[tipo], clamp(ev.cap | 0, 0, BR_BOLSA_MAX)); ganho[tipo] = n; m[tipo] -= n;
  } else return;
  const saida = { k: 'btSaque', id: m.id, to: MATCH.online ? netIdOf(e) : 'local', ganho, ammo: Object.entries(m.ammo), cura: m.cura, colete: m.colete, granada: m.granada };
  brTatAplicaSaque(saida); brTatEnvia(saida);
}
function brTatAplicaSaque(ev) {
  const m = BR_TAT.malas.get(ev.id); if (!m || !ev.ganho || !Array.isArray(ev.ammo)) return;
  m.ammo = Object.fromEntries(ev.ammo); m.cura = ev.cura | 0; m.colete = ev.colete | 0; m.granada = ev.granada | 0;
  if (ev.to === (MATCH.online ? NET.me : 'local')) {
    BR_TAT.pedido = false; const e = PL.ent, g = ev.ganho, b = e.brBolsa || (e.brBolsa = { cura: 0, colete: 0 });
    if (brTatPode()) {
      b.cura = Math.min(BR_BOLSA_MAX, b.cura + (g.cura | 0)); b.colete = Math.min(BR_BOLSA_MAX, b.colete + (g.colete | 0));
      if (g.granada && (!PL.nades || PL.nadeType === g.ntipo)) { PL.nadeType = g.ntipo; PL.nades = Math.min(BR_GRANADA.max, PL.nades + g.granada); }
      const ammo = Object.assign({}, g.ammo); for (const w of e.arms.slots) { const n = Math.min(ammo[w.def.cat] || 0, Math.max(0, w.def.reserve - w.reserve)); w.reserve += n; ammo[w.def.cat] -= n; }
      const total = (g.cura | 0) + (g.colete | 0) + (g.granada | 0) + Object.values(g.ammo || {}).reduce((a, v) => a + v, 0);
      hudMsg(total ? 'Itens recolhidos' : 'Não há itens que você possa carregar', 'neutral', 1.5); if (total) sfxMech('pickup');
    }
  }
  if (!m.cura && !m.colete && !m.granada && !Object.values(m.ammo).some((n) => n > 0)) { scene.remove(m.m); BR_TAT.malas.delete(m.id); }
}

// As construções com mais armas formam áreas de interesse; a separação evita
// que a mesma construção apareça como vários pontos. Nenhum mapa é alterado.
function brTatAreas() {
  const pontos = DROP.list.map((d) => [d.obj.position.x, d.obj.position.y - 0.5, d.obj.position.z]);
  const grupos = new Map();
  for (const p of pontos) { const chave = Math.floor(p[0] / 25) + ',' + Math.floor(p[2] / 25); if (!grupos.has(chave)) grupos.set(chave, []); grupos.get(chave).push(p); }
  const candidatos = [...grupos.values()].filter((g) => g.length >= 2).sort((a, b) => b.length - a.length);
  const seed = MATCH.online ? brHash(String(netCodeNow() || '') + '|' + CURMAP.id) : (Math.random() * 4294967296) >>> 0, rnd = brRng(seed ^ 0x1a72b239);
  for (const g of candidatos) {
    const p = g[Math.floor(rnd() * g.length)];
    if (BR_TAT.areas.some((a) => hyp(a.x - p[0], a.z - p[2]) < 35)) continue;
    BR_TAT.areas.push({ x: p[0], z: p[2] });
    for (let i = 0; i < Math.min(4, g.length); i++) {
      const q = g[(i + 1) % g.length], tipo = i % 2 ? 'cura' : 'colete', x = q[0] + 0.55, z = q[2] + 0.55;
      const y = groundHeight(x, z, q[1] + 1, 0.25); if (Math.abs(y - q[1]) > 1) continue;
      const m = new THREE.Mesh(BR.geo || (BR.geo = new THREE.BoxGeometry(0.55, 0.32, 0.4)), brCaixaMat(tipo));
      m.position.set(x, y + 0.16, z); scene.add(m); BR.caixas.push({ tipo, m, x, y, z });
    }
    if (BR_TAT.areas.length >= 3) break;
  }
}
function brTatAtualiza() {
  const ui = brTatUI(), ativo = brTatPode();
  ui.root.style.display = ativo ? '' : 'none'; ui.pings.style.display = ativo && BR.duo ? 'flex' : 'none';
  ui.legenda.style.display = BR_TAT.areas.length ? '' : 'none';
  const b = PL.ent.brBolsa || { cura: 0, colete: 0 };
  const tc = `Cura [4]: ${b.cura}`, tp = `Placa [5]: ${b.colete}`;
  if (ui.cura.textContent !== tc) ui.cura.textContent = tc; if (ui.placa.textContent !== tp) ui.placa.textContent = tp;
  const m = ativo && brTatMalaPerto(); ui.mala.style.display = m ? 'flex' : 'none';
  if (m) { const t = `Mochila de inimigo · cura ${m.cura} · placa ${m.colete} · granada ${m.granada}`; if (ui.mala.firstChild.textContent !== t) ui.mala.firstChild.textContent = t; }
  if (BR_TAT.pedido && MATCH.time > BR_TAT.pedido) BR_TAT.pedido = false;
  const marca = BR_TAT.marcas.get('dupla');
  if (!ativo || !BR.duo || !marca || marca.ate <= MATCH.time) { ui.marca.style.display = 'none'; if (marca && marca.ate <= MATCH.time) BR_TAT.marcas.delete('dupla'); return; }
  const p = BR_TAT.ponto.copy(marca.p).project(camera);
  if (p.z >= 1 || Math.abs(p.x) > 1 || Math.abs(p.y) > 1) { ui.marca.style.display = 'none'; return; }
  ui.marca.style.display = ''; ui.marca.style.left = ((p.x * 0.5 + 0.5) * 100) + '%'; ui.marca.style.top = ((-p.y * 0.5 + 0.5) * 100) + '%';
  ui.marca.style.color = BR_PING[marca.tipo][1]; const texto = `◆ ${BR_PING[marca.tipo][0]} · ${Math.round(camera.position.distanceTo(marca.p))} m`; if (ui.marca.textContent !== texto) ui.marca.textContent = texto;
}
function brTatLimpa() {
  for (const m of BR_TAT.malas.values()) scene.remove(m.m);
  BR_TAT.malas.clear(); BR_TAT.marcas.clear(); BR_TAT.areas = []; BR_TAT.pedido = false;
  if (BR_TAT.ui) { BR_TAT.ui.root.style.display = 'none'; BR_TAT.ui.marca.style.display = 'none'; }
  for (const e of entities) e.brBolsa = { cura: 0, colete: 0 };
}
{
  const inicio = brInicio;
  brInicio = function () { inicio(); for (const e of entities) e.brBolsa = { cura: 0, colete: 0 }; brTatAreas(); };
  const limpa = brLimpa;
  brLimpa = function () { brTatLimpa(); return limpa(); };
  const passo = brUpdate;
  brUpdate = function (dt) { passo(dt); if (BR.on && MATCH.state === 'playing') brTatAtualiza(); else if (BR_TAT.ui) { BR_TAT.ui.root.style.display = 'none'; BR_TAT.ui.marca.style.display = 'none'; } };
  const minimapa = brMinimapa;
  brMinimapa = function (g, s) {
    minimapa(g, s); g.save(); g.fillStyle = '#ffd15b'; g.strokeStyle = '#28221b'; g.lineWidth = 2;
    for (const a of BR_TAT.areas) { g.beginPath(); g.arc(a.x * s, a.z * s, 5, 0, TAU); g.fill(); g.stroke(); }
    const p = BR_TAT.marcas.get('dupla'); if (BR.duo && p && p.ate > MATCH.time) { g.fillStyle = BR_PING[p.tipo][1]; g.beginPath(); g.arc(p.p.x * s, p.p.z * s, 5, 0, TAU); g.fill(); g.stroke(); }
    g.restore();
  };
  const tecla = onKey;
  onKey = function (ev, down) {
    if (down && !ev.repeat && !CHAT.open && pointerActive() && brTatPode()) {
      if (ev.code === 'Digit4' || ev.code === 'Digit5') { brTatUsa(ev.code === 'Digit4' ? 'cura' : 'colete'); ev.preventDefault(); return; }
      if (/^Digit[6-9]$/.test(ev.code) && brTatMalaPerto()) { brTatPedir({ Digit6: 'ammo', Digit7: 'cura', Digit8: 'colete', Digit9: 'granada' }[ev.code]); ev.preventDefault(); return; }
      if (BR.duo && (ev.code === 'KeyZ' || ev.code === 'KeyX' || ev.code === 'KeyV')) { brTatMarcar(ev.code === 'KeyZ' ? 'ir' : ev.code === 'KeyX' ? 'inimigo' : 'item'); ev.preventDefault(); return; }
    }
    return tecla(ev, down);
  };
  const armaMorta = dropKilledWeapon;
  dropKilledWeapon = function (v, dir) {
    const w = BR.on && v.arms && v.arms.slots[v.arms.cur]; if (!w) return armaMorta(v, dir);
    const reserva = w.reserve; w.reserve = 0; try { return armaMorta(v, dir); } finally { w.reserve = reserva; }
  };
  const morte = killEnt;
  killEnt = function (v, a, arma, head, dir, life) {
    if (!BR.on || !v || !v.alive || v.brOut || MATCH.fin) return morte(v, a, arma, head, dir, life);
    const local = brLocal(v);
    const slots = v.arms && v.arms.slots || [], reservas = slots.map((w) => w.reserve || 0), bolsa = v.brBolsa || { cura: 0, colete: 0 };
    const granadaNaMao = v.isPlayer && PL.nadeState && PL.nadeFuse && !PL.nadeThrown && PL.nadeState !== 'throw';
    const r = morte(v, a, arma, head, dir, life);
    if (v.alive || !local) return r; // foi apenas derrubado, ou a mochila virá da máquina dona
    const ammo = {}; slots.forEach((w, i) => { const n = v.isPlayer ? reservas[i] : Math.min(reservas[i], w.def.reserve); ammo[w.def.cat] = (ammo[w.def.cat] || 0) + n; });
    const granada = v.isPlayer ? Math.max(0, PL.nades - (granadaNaMao ? 1 : 0)) : (v.nades || 0), ntipo = v.isPlayer ? PL.nadeType : v.nadeType;
    const id = (MATCH.online ? netIdOf(v) : String(v.id)) + ':' + (++BR_TAT.seq);
    const ev = { k: 'btMala', id, x: +v.pos.x.toFixed(2), y: +v.pos.y.toFixed(2), z: +v.pos.z.toFixed(2), ammo: Object.entries(ammo), cura: bolsa.cura || 0, colete: bolsa.colete || 0, granada: granada || 0, ntipo: ntipo || 'frag' };
    v.brBolsa = { cura: 0, colete: 0 }; if (v.isPlayer) PL.nades = 0; else v.nades = 0;
    if (ev.cura || ev.colete || ev.granada || Object.values(ammo).some((n) => n > 0)) { brTatMalaCria(ev); brTatEnvia(ev, v); }
    return r;
  };
  const rede = netEventIn;
  netEventIn = function (e, ev) {
    if (!BR.on || !ev || !/^bt/.test(ev.k || '')) return rede(e, ev);
    if (ev.k === 'btPing') return brTatRecebePing(e, ev);
    if (ev.k === 'btMala') { if (e && typeof ev.id === 'string' && ev.id.startsWith(netIdOf(e) + ':')) brTatMalaCria(ev); return; }
    if (ev.k === 'btPedir') { if (brMotoHost()) brTatConcede(e, ev); return; }
    if (ev.k === 'btSaque' && e && netIdOf(e) === NET.hostId && !brMotoHost()) brTatAplicaSaque(ev);
  };
}
