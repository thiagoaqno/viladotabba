/* Vantagens incomuns do BR: o anfitrião autoriza a retirada e anuncia a troca. */
const TC_BR = { itens: [], geo: null, material: null, ui: null, selecao: null, proximo: 0, pedido: false };
function tcBrCria(id, perk, x, y, z) {
  if (!tcTem(TIRO_CLASSES_CONFIG.vantagens, perk) || TC_BR.itens.some((p) => p.id === id)) return;
  if (!TC_BR.geo) TC_BR.geo = new THREE.BoxGeometry(0.25, 0.1, 0.25);
  if (!TC_BR.material) TC_BR.material = new THREE.MeshStandardMaterial({ color: 0x3eae6d, emissive: 0x11652f, emissiveIntensity: 0.2, roughness: 0.6 });
  const malha = new THREE.Mesh(TC_BR.geo, TC_BR.material); malha.position.set(x, y + 0.05, z); scene.add(malha);
  TC_BR.itens.push({ id, perk, x, y, z, malha });
}
function tcBrRemove(item) { if (!item) return; scene.remove(item.malha); const i = TC_BR.itens.indexOf(item); if (i >= 0) TC_BR.itens.splice(i, 1); }
function tcBrPerto() {
  if (!BR.on || MATCH.state !== 'playing' || !PL.ent.alive || PL.ent.brCaido || PL.ent.brQueda || PL.ent.brAviao || BR_MOTO.meu || KS.mode || PILOT.d || MECHA_P.me) return null;
  let melhor = null, raio = TIRO_CLASSES_CONFIG.battleRoyale.raioUso;
  for (const item of TC_BR.itens) { const d = hyp(PL.ent.pos.x - item.x, PL.ent.pos.z - item.z); if (d < raio && Math.abs(PL.ent.pos.y - item.y) < 1.3) { melhor = item; raio = d; } }
  return melhor;
}
function tcBrUI() {
  if (TC_BR.ui) return TC_BR.ui;
  const el = document.createElement('div'); el.id = 'tcVantagemEscolha'; el.style.cssText = 'position:fixed;right:12px;top:18%;z-index:41;display:none;width:190px;max-width:40vw;padding:9px;background:#14241bed;border:1px solid #55c780;border-radius:6px;color:#fff;font:12px/1.35 system-ui';
  document.body.appendChild(el); return TC_BR.ui = el;
}
function tcBrMostrar() {
  const el = tcBrUI(), item = tcBrPerto();
  if (!item || brCaidoPerto() || mechaNear()) { el.style.display = 'none'; TC_BR.selecao = null; return; }
  const v = TIRO_CLASSES_CONFIG.vantagens[item.perk], tem = TC_JOGO.vantagens.includes(item.perk);
  let html = `<svg viewBox="0 0 24 24" width="54" height="54" fill="none" stroke="#8affb4" stroke-width="1.6">${TC_ICONES[item.perk]}</svg><small>Vantagem · incomum</small><br><b>${tcEsc(v.nome)}</b><div>${tcEsc(v.descricao)}</div>`;
  if (tem) html += '<small>Você já possui esta vantagem.</small>';
  else if (TC_BR.selecao === item.id) {
    html += '<p>Qual vantagem você quer trocar?</p>' + TC_JOGO.vantagens.map((id, i) => `<button type="button" data-trocar="${i}" style="margin:2px;padding:6px;border-radius:4px;cursor:pointer">${i + 1}: ${tcEsc(TIRO_CLASSES_CONFIG.vantagens[id].nome)}</button>`).join('');
  } else html += `<small>${inputMode() === 'touch' ? 'Toque em usar' : 'E: equipar vantagem'}</small>`;
  if (el.innerHTML !== html) el.innerHTML = html;
  el.style.display = '';
}
function tcBrAplicar(ev) {
  const item = TC_BR.itens.find((p) => p.id === ev.id); if (!item || item.perk !== ev.perk) return;
  const local = ev.to === (MATCH.online ? NET.me : 'local');
  if (local) {
    if (ev.remover) TC_JOGO.vantagens = TC_JOGO.vantagens.filter((id) => id !== ev.remover);
    if (!TC_JOGO.vantagens.includes(ev.perk)) TC_JOGO.vantagens.push(ev.perk);
    TC_BR.pedido = false; TC_BR.selecao = null; hudMsg(TIRO_CLASSES_CONFIG.vantagens[ev.perk].nome + ' equipada', 'xp', 2); sfxMech('pickup');
  }
  tcBrRemove(item);
  if (ev.remover && ev.drop) tcBrCria(ev.drop, ev.remover, ev.x, ev.y, ev.z);
}
function tcBrConceder(e, id, remover) {
  const item = TC_BR.itens.find((p) => p.id === id);
  if (!brMotoHost() || !item || !e || !e.alive || e.brCaido || e.brQueda || hyp(e.pos.x - item.x, e.pos.z - item.z) > 2.6 || Math.abs(e.pos.y - item.y) > 2) return;
  const ativas = e === PL.ent ? TC_JOGO.vantagens : (e.tcVantagens || []), limite = TIRO_CLASSES_CONFIG.battleRoyale.maxVantagens;
  if (ativas.includes(item.perk) || (ativas.length >= limite && !ativas.includes(remover)) || (remover && !ativas.includes(remover))) return;
  if (e !== PL.ent) { e.tcVantagens = ativas.filter((v) => v !== remover).concat(item.perk); }
  const ev = { k: 'tcpPego', id, perk: item.perk, to: MATCH.online ? netIdOf(e) : 'local', remover: remover || '', drop: remover ? 'd' + (++TC_BR.proximo) : '', x: item.x, y: item.y, z: item.z };
  tcBrAplicar(ev); if (MATCH.online) netEvent(ev, PL.ent);
}
function tcBrPedir(item, remover) {
  if (!item || TC_BR.pedido) return;
  TC_BR.pedido = true;
  if (brMotoHost()) { tcBrConceder(PL.ent, item.id, remover); TC_BR.pedido = false; }
  else { netEvent({ k: 'tcpPedir', id: item.id, remover: remover || '' }, PL.ent); setTimeout(() => { TC_BR.pedido = false; }, 2000); }
}
function tcBrUsar(item) {
  if (!item) return false;
  if (TC_JOGO.vantagens.includes(item.perk)) { hudMsg('Você já possui esta vantagem', 'neutral', 2); return true; }
  if (TC_JOGO.vantagens.length >= TIRO_CLASSES_CONFIG.battleRoyale.maxVantagens) { TC_BR.selecao = item.id; tcBrMostrar(); return true; }
  tcBrPedir(item, ''); return true;
}
{
  const colocar = brPecasPoe;
  brPecasPoe = function (rnd, pts) {
    colocar(rnd, pts); TC_JOGO.vantagens = []; TC_BR.proximo = 0;
    const ids = Object.keys(TIRO_CLASSES_CONFIG.vantagens);
    for (let i = 0; i < pts.length; i++) {
      if (rnd() >= TIRO_CLASSES_CONFIG.battleRoyale.chanceVantagem) continue;
      const [x, py, z] = pts[i], px = x + 1, pz = z + 1, y = groundHeight(px, pz, py + 1, 0.2);
      if (y > py - 3) tcBrCria('p' + i, ids[Math.floor(rnd() * ids.length)], px, y, pz);
    }
  };
  const limpar = brLimpa;
  brLimpa = function () { for (const item of TC_BR.itens.slice()) tcBrRemove(item); TC_BR.selecao = null; TC_BR.pedido = false; TC_JOGO.vantagens = []; return limpar(); };
  const usar = mechaUse;
  mechaUse = function () { const p = tcBrPerto(); if (p && !brCaidoPerto() && !mechaNear() && tcBrUsar(p)) return true; return usar(); };
  const passo = brUpdate;
  brUpdate = function (dt) { const r = passo(dt); if (BR.on && MATCH.state === 'playing') tcBrMostrar(); else if (TC_BR.ui) TC_BR.ui.style.display = 'none'; return r; };
  const toque = touchTick;
  touchTick = function () { toque(); if (TC.root && !TC.edit && tcBrPerto()) { TC.el.pick.classList.remove('gone'); touchPickIcon(false); TC.el.pick.setAttribute('aria-label', 'Equipar vantagem'); } };
  const rede = netEventIn;
  netEventIn = function (e, ev) {
    if (!BR.on || !ev || (ev.k !== 'tcpPedir' && ev.k !== 'tcpPego')) return rede(e, ev);
    if (ev.k === 'tcpPedir') { if (brMotoHost() && typeof ev.id === 'string') tcBrConceder(e, ev.id, ev.remover); return; }
    if (!brMotoHost() && e && netIdOf(e) === NET.hostId) tcBrAplicar(ev);
  };
  document.addEventListener('keydown', (ev) => {
    if (!TC_BR.selecao || !['Digit1', 'Digit2', 'Escape'].includes(ev.code)) return;
    ev.preventDefault(); ev.stopImmediatePropagation();
    if (ev.code === 'Escape') { TC_BR.selecao = null; return; }
    const item = tcBrPerto(), id = TC_JOGO.vantagens[+ev.code.slice(-1) - 1]; if (item && id) tcBrPedir(item, id);
  }, true);
  document.addEventListener('click', (ev) => {
    const b = ev.target.closest && ev.target.closest('#tcVantagemEscolha [data-trocar]');
    if (!b || !TC_BR.selecao) return; const item = tcBrPerto(), id = TC_JOGO.vantagens[+b.dataset.trocar]; if (item && id) tcBrPedir(item, id);
  });
}
