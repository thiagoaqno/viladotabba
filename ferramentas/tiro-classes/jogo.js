/* Aplicação local da classe selecionada ao nascer. Os itens escolhidos no
   menu ficam pendentes até a próxima chamada de giveLoadout. */
const TC_JOGO = { vantagens: [], semArma: false, abates: 0, sacos: [], hud: null };
function tcTemVantagem(id) { return TC_JOGO.vantagens.includes(id); }
function tcVelSocorro(e) { return e === PL.ent && tcTemVantagem('socorrista') ? TIRO_CLASSES_CONFIG.vantagens.socorrista.velocidadeReanimar : 1; }
// (2026-11-28, o Thiago: "escolho outra arma e nasço só com a M4") a classe daqui só vale se a última escolha foi feita
// aqui (Selecionar esta classe). Escolher na tela de classe do jogo (Deploy/Equipar agora) volta para a classe do jogo.
const TC_FONTE = 'tiro_classes_fonte';
function tcFonte() { try { return localStorage.getItem(TC_FONTE) || 'nativa'; } catch (_) { return 'nativa'; } }
function tcFonteMarca(f) { try { localStorage.setItem(TC_FONTE, f); } catch (_) { /* sem armazenamento: fica a do jogo */ } }
document.addEventListener('click', (ev) => { const b = ev.target && ev.target.closest && ev.target.closest('#depGo,#pmClassOk'); if (b) tcFonteMarca('nativa'); }, true);
function tcClasseSelecionada() {
  if (tcFonte() !== 'codex') return null;
  try { const e = tcEstadoLer(localStorage.getItem(TIRO_CLASSES_CHAVE)); return e && e.classes[e.selecionada]; } catch (_) { return null; }
}
function tcEnviarVantagens() {
  if (MATCH.online && MATCH.state === 'playing' && PL.ent.alive) netEvent({ k: 'tcPv', vantagens: TC_JOGO.vantagens.slice() }, PL.ent);
}
function tcSacosLimpar() { for (const s of TC_JOGO.sacos) scene.remove(s.obj); TC_JOGO.sacos = []; }
function tcSacoCriar(v, granada) {
  if (!TC_JOGO.geo) TC_JOGO.geo = new THREE.BoxGeometry(0.28, 0.12, 0.22);
  if (!TC_JOGO.mat) TC_JOGO.mat = new THREE.MeshStandardMaterial({ color: 0x687c49, roughness: 0.8 });
  const obj = new THREE.Mesh(TC_JOGO.geo, TC_JOGO.mat), p = v.pos.clone(); p.y = groundHeight(p.x, p.z, p.y + 1, 0.2) + 0.06; obj.position.copy(p); scene.add(obj);
  TC_JOGO.sacos.push({ obj, granada, ate: MATCH.time + TIRO_CLASSES_CONFIG.vantagens.catador.duracaoPacote });
}
function tcSacosPasso() {
  const cfg = TIRO_CLASSES_CONFIG.vantagens.catador;
  for (let i = TC_JOGO.sacos.length - 1; i >= 0; i--) {
    const s = TC_JOGO.sacos[i], perto = PL.ent.alive && PL.ent.pos.distanceTo(s.obj.position) < cfg.raioColeta;
    if (MATCH.time >= s.ate || MATCH.state !== 'playing') { scene.remove(s.obj); TC_JOGO.sacos.splice(i, 1); continue; }
    if (!perto || !tcTemVantagem('catador')) continue;
    const w = armsW(PL.ent); if (!w) continue;
    w.reserve += Math.min(Math.max(0, w.def.reserve - w.reserve), Math.max(1, Math.round(w.def.mag * cfg.municaoPentes)));
    if (s.granada) PL.nades = Math.min(BR.on ? BR_GRANADA.max : NADE_COUNT, PL.nades + 1);
    scene.remove(s.obj); TC_JOGO.sacos.splice(i, 1); hudMsg('Catador: munição recuperada', 'xp', 1.4);
  }
}
const TC_ICONES = { // (2026-11-28) redesenhados: cheios e legíveis no tamanho pequeno
    maosRapidas: '<path fill="currentColor" stroke="none" fill-rule="evenodd" d="M2 7h5v2H2zM1 11h5v2H1zM2 15h4v2H2zM10.5 21C9.1 21 8 19.9 8 18.5v-7c0-.8.7-1.5 1.5-1.5s1.5.7 1.5 1.5V13h.6V5.5c0-.8.7-1.5 1.5-1.5s1.5.7 1.5 1.5V12h.6V4.5c0-.8.7-1.5 1.5-1.5s1.5.7 1.5 1.5V12h.6V6.5c0-.8.7-1.5 1.5-1.5s1.5.7 1.5 1.5V15c0 3.3-2.7 6-6 6z"/>',
    passosLeves: '<path fill="currentColor" stroke="none" fill-rule="evenodd" d="M7.5 2C9.5 2 10.2 4.2 10.2 6.8S9.4 11.5 7.5 11.5 4.8 9.4 4.8 6.8 5.5 2 7.5 2zM5.9 12.8h3.3c.5 0 .9.4.9.9v.8c0 1.7-.8 3-2.5 3s-2.6-1.3-2.6-3v-.8c0-.5.4-.9.9-.9zM16.5 5.5c2 0 2.7 2.2 2.7 4.8s-.8 4.7-2.7 4.7-2.7-2.1-2.7-4.7.7-4.8 2.7-4.8zM14.9 16.3h3.3c.5 0 .9.4.9.9v.8c0 1.7-.8 3-2.5 3s-2.6-1.3-2.6-3v-.8c0-.5.4-.9.9-.9z"/>',
    catador: '<path fill="currentColor" stroke="none" fill-rule="evenodd" d="M3 11.5h18v8.5a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1zM6 14h12v1.6H6zM9.5 8.5h5v3h-1.6v-1.4h-1.8v1.4H9.5zM5.2 4.2 6.3 2.5l1.1 1.7v5.3H5.2zM16.6 4.2l1.1-1.7 1.1 1.7v5.3h-2.2z"/>',
    socorrista: '<path fill="currentColor" stroke="none" fill-rule="evenodd" d="M5 3h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2zm5 3.5v3.5H6.5v4H10v3.5h4V14h3.5v-4H14V6.5z"/>',
    olhoAguia: '<path fill="currentColor" stroke="none" fill-rule="evenodd" d="M12 3.5a8.5 8.5 0 1 1 0 17 8.5 8.5 0 0 1 0-17zm0 2a6.5 6.5 0 1 0 0 13 6.5 6.5 0 0 0 0-13zM11 0h2v7h-2zM11 17h2v7h-2zM0 11h7v2H0zM17 11h7v2h-7zM12 10.2a1.8 1.8 0 1 1 0 3.6 1.8 1.8 0 0 1 0-3.6z"/>',
    resistente: '<path fill="currentColor" stroke="none" fill-rule="evenodd" d="M12 1.5l8.5 3.2v6.2c0 5.5-3.6 9.9-8.5 11.6-4.9-1.7-8.5-6.1-8.5-11.6V4.7zm0 6.3-5 3.6v2.8l5-3.6 5 3.6v-2.8z"/>',
};
function tcVantagensHud() {
  if (!TC_JOGO.hud) {
    const e = document.createElement('div'); e.id = 'tcVantagens'; e.style.cssText = 'position:fixed;right:18px;bottom:90px;z-index:25;display:flex;gap:5px;pointer-events:none';
    document.body.appendChild(e); TC_JOGO.hud = e;
  }
  const ids = MATCH.state === 'playing' && PL.ent.alive ? TC_JOGO.vantagens : [];
  const html = ids.map((id) => `<span title="${tcEsc(TIRO_CLASSES_CONFIG.vantagens[id].nome)}" style="width:26px;height:26px;display:inline-grid;place-items:center;border:1px solid #ffb020;border-radius:5px;background:#151a20cc"><svg viewBox="0 0 24 24" width="18" height="18" style="color:#ffd071">${TC_ICONES[id]}</svg></span>`).join('');
  if (TC_JOGO.hudHtml !== html) { TC_JOGO.hudHtml = html; TC_JOGO.hud.innerHTML = html; }
}
{
  let proxSync = 0;
  const iniciar = startMatch;
  startMatch = function (...args) { tcSacosLimpar(); TC_JOGO.leves = false; TC_JOGO.enviadas = null; TC_JOGO.vantagens = []; TC_JOGO.cura = null; TC_JOGO.semArma = false; TC_JOGO.abates = 0; proxSync = 0; for (const e of entities) e.tcVantagens = []; return iniciar(...args); };
  const original = giveLoadout;
  giveLoadout = function () {
    const resultado = original();
    if (BR.on) return resultado;
    const c = tcClasseSelecionada(); if (!c) return resultado;
    const defs = [];
    for (const [id, att] of [[c.principal, c.acessoriosPrincipal], [c.secundaria, c.acessoriosSecundaria]]) {
      if (!id || !WEAPONS[id]) continue;
      const salva = ARS.cfg[id], camo = salva && salva.c && CAMOS[salva.c] ? salva.c : null;
      defs.push(weaponDef(id, att, camo));
    }
    TC_JOGO.semArma = !defs.length;
    if (!defs.length) defs.push(Object.assign({}, WEAPONS.m9, { name: 'Faca', mag: 0, reserve: 0 }));
    PL.ent.arms = makeArms(defs); PL.nades = c.letal ? TIRO_CLASSES_CONFIG.equipamentos.quantidadeLetal : 0; PL.nadeType = 'frag'; TC_JOGO.taticas = c.tatica ? TIRO_CLASSES_CONFIG.equipamentos.quantidadeTatica : 0; TC_JOGO.taticaAtiva = false;
    TC_JOGO.vantagens = c.vantagens.slice();
    vmEquip(defs[0]); VM.lowerTarget = TC_JOGO.semArma ? 1 : 0;
    if (TC_JOGO.semArma) { PL.knifeOut = true; PL.knifeHold = 0; }
    return resultado;
  };
  const guardar = knifeStow;
  knifeStow = function (i) { if (TC_JOGO.semArma && !BR.on) return; return guardar(i); };
  const recarregar = ctlStartReload;
  ctlStartReload = function (e) {
    const w = e.arms && armsW(e), d = w && w.def;
    if (!d || e !== PL.ent || !tcTemVantagem('maosRapidas')) return recarregar(e);
    const k = TIRO_CLASSES_CONFIG.vantagens.maosRapidas.velocidade, a = d.reload, b = d.reloadEmpty;
    if (a) d.reload = a / k; if (b) d.reloadEmpty = b / k;
    try { return recarregar(e); } finally { if (a) d.reload = a; if (b) d.reloadEmpty = b; }
  };
  const trocar = ctlSwitch;
  ctlSwitch = function (e, i, outra) {
    if (e !== PL.ent || !tcTemVantagem('maosRapidas')) return trocar(e, i, outra);
    const k = TIRO_CLASSES_CONFIG.vantagens.maosRapidas.velocidade, dur = SWITCH.dur, ponto = SWITCH.swap;
    SWITCH.dur = dur / k; SWITCH.swap = ponto / k;
    try { return trocar(e, i, outra); } finally { SWITCH.dur = dur; SWITCH.swap = ponto; }
  };
  const armaPasso = ctlWeapon;
  ctlWeapon = function (e, dt, agora) {
    const rapido = e === PL.ent && tcTemVantagem('maosRapidas'), w = e.arms && armsW(e), d = w && w.def;
    if (!rapido) return armaPasso(e, dt, agora);
    const k = TIRO_CLASSES_CONFIG.vantagens.maosRapidas.velocidade, ponto = SWITCH.swap, shell = d && d.shellTime;
    SWITCH.swap = ponto / k; if (shell) d.shellTime = shell / k;
    try { return armaPasso(e, dt, agora); } finally { SWITCH.swap = ponto; if (shell) d.shellTime = shell; }
  };
  const deslocar = ctlMove;
  ctlMove = function (e, dt) {
    const w = e.arms && armsW(e), d = w && w.def;
    if (e !== PL.ent || !d || !tcTemVantagem('olhoAguia') || !d.att || !d.att.some((id) => ATT[id] && ATT[id].slot === 'optic') && !d.scope) return deslocar(e, dt);
    const antes = d.adsTime; d.adsTime = antes / TIRO_CLASSES_CONFIG.vantagens.olhoAguia.velocidadeMira;
    try { return deslocar(e, dt); } finally { d.adsTime = antes; }
  };
  const dano = applyDamage;
  applyDamage = function (v, ...args) {
    const antes = [PL.vpP, PL.vpY, PL.vrollP], vida = v === PL.ent ? v.health : 0, resultado = dano(v, ...args);
    if (v === PL.ent && v.health < vida && tcTemVantagem('resistente')) {
      const k = TIRO_CLASSES_CONFIG.vantagens.resistente.balancoDano;
      PL.vpP = antes[0] + (PL.vpP - antes[0]) * k; PL.vpY = antes[1] + (PL.vpY - antes[1]) * k; PL.vrollP = antes[2] + (PL.vrollP - antes[2]) * k;
    }
    return resultado;
  };
  const passo = sfxStep;
  sfxStep = function (pos, ganho, superficie) {
    const e = pos && TC_JOGO.leves && entities.find((p) => p.isRemote && p.pos === pos), leve = pos ? e && (e.tcVantagens || []).includes('passosLeves') : tcTemVantagem('passosLeves');
    if (leve) { const cfg = TIRO_CLASSES_CONFIG.vantagens.passosLeves; if (pos && pos.distanceTo(camera.position) > cfg.alcanceOriginal * cfg.alcance) return; ganho = (ganho == null ? 0.3 : ganho) * cfg.volume; }
    return passo(pos, ganho, superficie);
  };
  const eventos = netEventIn;
  netEventIn = function (e, ev) {
    if (ev && ev.k === 'tcPv') { if (e && Array.isArray(ev.vantagens)) { e.tcVantagens = [...new Set(ev.vantagens.filter((id) => tcTem(TIRO_CLASSES_CONFIG.vantagens, id)))].slice(0, 3); TC_JOGO.leves = entities.some((p) => (p.tcVantagens || []).includes('passosLeves')); } return; }
    return eventos(e, ev);
  };
  const eliminar = killEnt;
  killEnt = function (v, a, ...resto) {
    const eraVivo = v && (v.alive || (v.isRemote && v.health > 0)), inimigo = eraVivo && v !== PL.ent && !allied(v, PL.ent);
    const meuAbate = inimigo && a === PL.ent && tcTemVantagem('catador');
    if (meuAbate) TC_JOGO.abates++;
    const r = eliminar(v, a, ...resto);
    if (inimigo && !v.alive && tcTemVantagem('catador')) tcSacoCriar(v, meuAbate && TC_JOGO.abates % TIRO_CLASSES_CONFIG.vantagens.catador.abatesPorGranada === 0);
    return r;
  };
  const playerPasso = updatePlayer;
  updatePlayer = function (dt, agora) {
    if (!tcTemVantagem('maosRapidas') || !PL.nadeState) return playerPasso(dt, agora);
    const k = TIRO_CLASSES_CONFIG.vantagens.maosRapidas.velocidade, tempos = { ...NADE_ANIM };
    for (const id in tempos) NADE_ANIM[id] = tempos[id] / k;
    try { return playerPasso(dt, agora); } finally { Object.assign(NADE_ANIM, tempos); }
  };
  const hud = updateHud;
  updateHud = function (...args) { const r = hud(...args); tcVantagensHud(); tcSacosPasso(); tcTaticaPasso(); tcLaserPasso(); const assinatura = TC_JOGO.vantagens.join(','); if (MATCH.time >= proxSync || assinatura !== TC_JOGO.enviadas) { proxSync = MATCH.time + 10; TC_JOGO.enviadas = assinatura; tcEnviarVantagens(); } return r; };
}

function tcTaticaUsar() {
  if (BR.on || !PL.ent.alive || PL.nadeState || !TC_JOGO.taticas) return;
  const anterior = { nades: PL.nades, tipo: PL.nadeType };
  PL.nades = TC_JOGO.taticas; PL.nadeType = 'flash'; cookNade();
  if (!PL.nadeState) { PL.nades = anterior.nades; PL.nadeType = anterior.tipo; return; }
  TC_JOGO.taticaAtiva = true; TC_JOGO.letalAnterior = anterior; releaseNade();
}
function tcTaticaPasso() {
  if (TC_JOGO.taticaAtiva && !PL.nadeState) { TC_JOGO.taticas = PL.nades; PL.nades = TC_JOGO.letalAnterior.nades; PL.nadeType = TC_JOGO.letalAnterior.tipo; TC_JOGO.taticaAtiva = false; }
  if (!TC_JOGO.btTatica) {
    const b = document.createElement('button'); b.id = 'tcTatica'; b.type = 'button'; b.textContent = 'Tática'; b.style.cssText = 'position:fixed;right:13px;bottom:160px;z-index:26;padding:10px;border:1px solid #ffd071;border-radius:8px;background:#222b;color:white;display:none';
    b.addEventListener('pointerdown', (ev) => { ev.preventDefault(); ev.stopPropagation(); tcTaticaUsar(); }); document.body.appendChild(b); TC_JOGO.btTatica = b;
  }
  TC_JOGO.btTatica.style.display = !BR.on && MATCH.state === 'playing' && PL.ent.alive && inputMode() === 'touch' && TC_JOGO.taticas ? '' : 'none';
}
addEventListener('keydown', (ev) => { if (ev.code === 'KeyH' && !ev.repeat && MATCH.state === 'playing' && pointerActive() && !CHAT.open && !BR.on) { ev.preventDefault(); tcTaticaUsar(); } });

// Cura do BR leva um tempo curto; dano ou disparo interrompe o uso.
{
  const usar = brTatUsa;
  brTatUsa = function (tipo) {
    if (tipo !== 'cura') return usar(tipo);
    const e = PL.ent, b = e.brBolsa;
    if (!brTatPode() || BR_MOTO.meu || !b || !b.cura || TC_JOGO.cura || e.health >= BR_CAIXAS.cura.max) return;
    const c = TIRO_CLASSES_CONFIG.vantagens.socorrista, vel = tcTemVantagem('socorrista') ? c.velocidadeCura : 1;
    TC_JOGO.cura = { fim: MATCH.time + c.duracaoCura / vel, dano: PL.lastDmgT, tiro: e.lastShotT };
    hudMsg('Usando cura…', 'neutral', c.duracaoCura / vel);
  };
  const passo = brUpdate;
  brUpdate = function (dt) {
    const r = passo(dt), c = TC_JOGO.cura;
    if (c && (!brTatPode() || BR_MOTO.meu || PL.lastDmgT !== c.dano || PL.ent.lastShotT !== c.tiro)) { TC_JOGO.cura = null; hudMsg('Cura interrompida', 'neutral', 1.5); }
    else if (c && MATCH.time >= c.fim) { TC_JOGO.cura = null; usar('cura'); }
    return r;
  };
}
