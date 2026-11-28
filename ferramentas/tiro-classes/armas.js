/* Quatro armas próprias. Geometria simples no sistema nativo de modelos e
   materiais do Tiro; o catálogo de dano e cadência fica em config.js. */
function tcModeloArma(c, id) {
  const { g, M, info } = c, curta = id === 'vespa', dupla = id === 'bacamarte', pesada = id === 'muralha';
  const frente = curta ? -0.33 : dupla ? -0.55 : pesada ? -0.56 : -0.48;
  const corpo = pesada ? 0.28 : curta ? 0.19 : 0.24;
  const largura = pesada ? 0.062 : dupla ? 0.056 : 0.047;
  // Receptor, empunhadura, guarda-mão e coronha são peças criadas aqui.
  rb(g, M.metal, 0, 0.035, -0.06, largura, 0.075, corpo, 0.006);
  rb(g, M.poly, 0, 0.025, (frente - 0.1) / 2, largura * 0.95, 0.052, Math.abs(frente + 0.1) - 0.07, 0.007);
  gripProf(g, M.poly, 0.045, -0.005, 0.085, -0.115, 0.046, 0.034);
  guard(g, M.dark, -0.07, 0.04, -0.005, -0.05, 0.005);
  rb(g, M.dark, 0, -0.025, -0.025, 0.006, 0.044, 0.006, 0.002, 0.2);
  rb(g, M.poly, 0, 0.01, curta ? 0.13 : 0.18, 0.038, pesada ? 0.08 : 0.06, curta ? 0.15 : 0.24, 0.006);
  bx(g, M.rubber, 0, 0.01, curta ? 0.205 : 0.3, 0.04, 0.075, 0.012);
  if (dupla) {
    for (const x of [-0.013, 0.013]) cz(g, M.dark, x, 0.04, (frente - 0.12) / 2, 0.012, Math.abs(frente + 0.12));
  } else cz(g, M.dark, 0, 0.035, (frente - 0.12) / 2, pesada ? 0.011 : 0.008, Math.abs(frente + 0.12));
  if (pesada) { rb(g, M.dark, 0, -0.02, -0.14, 0.09, 0.075, 0.13, 0.008); for (const x of [-0.035, 0.035]) bx(g, M.metal, x, -0.07, frente + 0.12, 0.008, 0.12, 0.008); }
  if (curta) for (const x of [-0.024, 0.024]) bx(g, M.metal, x, 0.04, -0.095, 0.004, 0.022, 0.11);
  rail(g, M, 0, 0.075, -0.09, curta ? 0.13 : 0.2);
  info.sightY = 0.1; info.adsZ = 0.02;
  if (!c.optic) {
    for (const x of [-0.01, 0.01]) bx(g, M.sight, x, 0.095, 0.005, 0.006, 0.018, 0.01);
    bx(g, M.sight, 0, 0.089, frente + 0.08, 0.005, 0.022, 0.006);
  }
  info.magHome.set(0, -0.003, -0.12);
  info.buildMag = (parent, ext) => {
    if (dupla) { for (const x of [-0.013, 0.013]) cz(parent, M.brass, x, 0, -0.025, 0.009, 0.05); }
    else rb(parent, M.dark, 0, -0.065 * ext, 0, pesada ? 0.065 : 0.035, 0.13 * ext, pesada ? 0.09 : 0.06, 0.004);
  };
  info.magAxis = new V3(0, -1, 0); info.magGrip = new V3(0, -0.06, 0);
  info.gripR.set(0, -0.05, 0.065); info.gripL.set(0, 0.02, frente + 0.17);
  info.mount.optic = { y: 0.079, z: -0.09, len: 0.2, D: 0.24 };
  info.mount.muzzle = { x: 0, y: 0.035, z: frente, r: 0.009 };
  info.mount.under = { y: -0.002, z: frente + 0.17, len: 0.1 };
  info.mount.side = { x: -largura / 2, y: 0.025, z: frente + 0.15 };
  info.muzzle.position.set(0, 0.035, frente - 0.01); info.eject.position.set(0.025, 0.05, -0.04);
  info.butt = [0, 0.01, curta ? 0.21 : 0.31];
  info.gripDef = { R: [{ c: [0, -0.07, 0.065], h: [0.017, 0.05, 0.023], r: 0.01 }], L: [{ c: [0, 0.02, frente + 0.17], h: [largura / 2, 0.025, 0.07], r: 0.01 }] };
}
for (const [id, cfg] of Object.entries(TIRO_CLASSES_CONFIG.novasArmas)) {
  const base = WEAPONS[cfg.base], d = Object.assign({}, base);
  defineGun(id, base.fam, (c) => tcModeloArma(c, id));
  Object.assign(d, { id, key: id, model: id, name: cfg.nome, sound: id, dmg: cfg.dano.slice(), range: cfg.alcance.slice(), rpm: cfg.rpm, mag: cfg.pente, reserve: cfg.reserva,
    reload: cfg.recarga, reloadEmpty: cfg.recargaVazia, recoil: { ...cfg.recuo }, adsTime: cfg.mira, move: cfg.movimento, slots: base.slots.slice(), att: [], camo: null, feel: { ...base.feel }, stats: { ...base.stats }, ai: { ...base.ai } });
  delete d.unlock; d.base = d;
  if (id === 'trinca') { d.auto = false; d.rajada = cfg.rajada; }
  if (id === 'bacamarte') { delete d.tube; delete d.shellTime; d.auto = false; d.shell = 'shotgun'; }
  WEAPONS[id] = d; FEEL[id] = d.feel; WEAPON_ID_BY_NAME[d.name] = id;
  // Perfil de síntese próprio: a geração é do motor, com parâmetros copiados para não alterar as armas existentes.
  const audioBase = GUNSND[base.sound] || GUNSND.rifle;
  GUNSND[id] = JSON.parse(JSON.stringify(audioBase)); GUNSND[id].bank = id; GUNSND[id].alias = undefined;
  for (const nome of ['crack', 'body', 'knock', 'thump', 'tail']) if (GUNSND[id].dsp[nome]) GUNSND[id].dsp[nome][0] *= cfg.timbre;
  GUN_CLS[id] = GUNSND[id].cls;
  BR_ARMAS.push([id, cfg.pesoLoot]);
}
{
  const tiro = ctlShoot;
  ctlShoot = function (e, agora) {
    const a = e.arms, w = a && armsW(e), d = w && w.def;
    if (d && d.id === 'trinca') {
      if (a.tcRajadaExecutando) a.tcRajadaRestante--;
      else a.tcRajadaRestante = TIRO_CLASSES_CONFIG.novasArmas.trinca.rajada - 1;
      const resultado = tiro(e, agora);
      if (!w.mag) a.tcRajadaRestante = 0;
      if (!a.tcRajadaRestante) a.fireCd = Math.max(a.fireCd, TIRO_CLASSES_CONFIG.novasArmas.trinca.intervaloRajada);
      return resultado;
    }
    return tiro(e, agora);
  };
  const passo = ctlWeapon;
  ctlWeapon = function (e, dt, agora) {
    const a = e.arms, w = a && armsW(e);
    if (a && a.tcRajadaRestante > 0) {
      if (!e.alive || !w || w.def.id !== 'trinca' || a.reload || a.switching > 0 || !w.mag) a.tcRajadaRestante = 0;
      else if (a.fireCd <= dt) { e.input.firePressed = true; a.tcRajadaExecutando = true; }
    }
    try { return passo(e, dt, agora); } finally { if (a) a.tcRajadaExecutando = false; }
  };
}

// As novas armas têm síntese própria, preparada também quando o pacote de
// sons gravados das armas antigas já foi carregado.
{
  const orig = sfxGun, pendentes = new Set();
  sfxGun = function (kind, pos, who) {
    if (TIRO_CLASSES_CONFIG.novasArmas[kind] && AU.ready && AU.ctx && !(AU.gunBufs && AU.gunBufs[kind]) && !pendentes.has(kind)) {
      pendentes.add(kind); gunBuffersBuild(false, [kind]);
    }
    return orig(kind, pos, who);
  };
}

// Ruídos mecânicos sintetizados para as armas próprias.
{
  const original = sfxMech;
  sfxMech = function (tipo, atraso = 0, pos = null, familia = null) {
    const w = !pos && PL.ent && PL.ent.arms && armsW(PL.ent), cfg = w && TIRO_CLASSES_CONFIG.novasArmas[w.def.id];
    if (!cfg || !AU.ready || !['magout', 'magin', 'bolt'].includes(tipo)) return original(tipo, atraso, pos, familia);
    const t = AU.ctx.currentTime + atraso, saida = auOut(null, 0.06, 0.5), freq = cfg.mecanica;
    clack(saida, t, freq, 0.48, 0.06, 130);
    if (tipo !== 'magout') clack(saida, t + 0.055, freq * 1.25, 0.42, 0.055, 140);
    nz(saida, t + 0.018, 0.07, 'lowpass', freq * 0.4, 350, 1, 0.18);
  };
}
