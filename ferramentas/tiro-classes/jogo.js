/* Aplicação local da classe selecionada ao nascer. Os itens escolhidos no
   menu ficam pendentes até a próxima chamada de giveLoadout. */
const TC_JOGO = { vantagens: [], semArma: false, abates: 0, sacos: [], hud: null };
function tcTemVantagem(id) { return TC_JOGO.vantagens.includes(id); }
function tcVelSocorro(e) { return e === PL.ent && tcTemVantagem('socorrista') ? TIRO_CLASSES_CONFIG.vantagens.socorrista.velocidadeReanimar : 1; }
function tcClasseSelecionada() {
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
const TC_ICONES = {
    maosRapidas: '<path d="M4 12h7l3-6 2 1-1 4h5v5l-3 3H8l-4-3z"/>',
    passosLeves: '<path d="M8 3c3 0 4 3 3 5l-2 3-4-2zM13 12l4-1 3 4c1 3-2 5-4 4l-5-3z"/>',
    catador: '<path d="M5 8h14v12H5zM9 8V5h6v3M9 14h6M12 11v6"/>',
    socorrista: '<path d="M9 3h6v6h6v6h-6v6H9v-6H3V9h6z"/>',
    olhoAguia: '<path d="M2 12s4-6 10-6 10 6 10 6-4 6-10 6S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
    resistente: '<path d="M12 2 20 5v6c0 5-3 8-8 11-5-3-8-6-8-11V5zM8 12l3 3 5-6"/>',
};
function tcVantagensHud() {
  if (!TC_JOGO.hud) {
    const e = document.createElement('div'); e.id = 'tcVantagens'; e.style.cssText = 'position:fixed;right:18px;bottom:90px;z-index:25;display:flex;gap:5px;pointer-events:none';
    document.body.appendChild(e); TC_JOGO.hud = e;
  }
  const ids = MATCH.state === 'playing' && PL.ent.alive ? TC_JOGO.vantagens : [];
  const html = ids.map((id) => `<span title="${tcEsc(TIRO_CLASSES_CONFIG.vantagens[id].nome)}" style="width:26px;height:26px;display:inline-grid;place-items:center;border:1px solid #ffb020;border-radius:5px;background:#151a20cc"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="#ffd071" stroke-width="1.6">${TC_ICONES[id]}</svg></span>`).join('');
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
