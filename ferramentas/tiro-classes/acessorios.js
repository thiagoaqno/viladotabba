/* Conecta os acessórios existentes aos valores e à compatibilidade das classes. */
{
  const C = TIRO_CLASSES_CONFIG.acessorios;
  ATT.luneta3 = { id: 'luneta3', slot: 'optic', name: C.luneta3.nome, lvl: 1, fam: ['rifle'], mods: { ads: C.luneta3.tempoMira }, desc: C.luneta3.descricao };
  ATT_BUILD.luneta3 = ATT_BUILD.acog;
  for (const id of ['red', 'holo', 'xmag', 'vgrip', 'sil', 'laser', 'nostock']) {
    ATT[id].name = C[id].nome; ATT[id].desc = C[id].descricao; ATT[id].lvl = 1;
  }
  ATT.red.mods = {}; ATT.holo.mods = {};
  ATT.xmag.mods = { magx: C.xmag.capacidade, reload: C.xmag.tempoRecarga };
  ATT.vgrip.mods = { vrec: C.vgrip.recuoVertical, ads: C.vgrip.tempoMira };
  ATT.sil.mods = { rng: C.sil.alcance, silent: true, flash: 0.1 };
  ATT.laser.mods = { hip: C.laser.dispersaoQuadril, laser: true };
  ATT.nostock.mods = { vrec: C.nostock.recuo, hrec: C.nostock.recuo };
  const encaixa = attFits;
  attFits = function (base, id) {
    const a = C[id], restricao = TIRO_CLASSES_CONFIG.restricoesExistentes[id];
    if (restricao && (!base || !restricao.includes(base.cat))) return false;
    if (a && (!base || !TIRO_CLASSES_CONFIG.compatibilidade[base.id] || !TIRO_CLASSES_CONFIG.compatibilidade[base.id].includes(id))) return false;
    return encaixa(base, id);
  };
  const derivar = deriveDef;
  deriveDef = function (base, att, camo, key) {
    const d = derivar(base, att, camo, key);
    if (att.includes('luneta3')) d.adsFov = 1 / C.luneta3.aumento;
    if (att.includes('xmag')) d.mag = Math.round(base.mag * C.xmag.capacidade);
    return d;
  };
  const mover = ctlMove;
  ctlMove = function (e, dt) {
    const w = e.arms && armsW(e), d = w && w.def;
    if (!d || !d.att || !d.att.includes('nostock') || e.arms.adsW <= 0.5) return mover(e, dt);
    const antes = d.move; d.move = antes * C.nostock.velocidadeMirando;
    try { return mover(e, dt); } finally { d.move = antes; }
  };
}

// Uma peça de coronha fica encostada na extremidade da arma, inclusive nos
// modelos antigos cujo construtor não recebia a variante de coronha.
{
  const montar = attachAll;
  attachAll = function (c) {
    montar(c);
    const b = c.info.butt;
    if (c.A.stock === 'nostock' && b && b.length === 3) rb(c.g, c.M.dark, b[0], b[1], b[2] - 0.012, 0.045, 0.07, 0.024, 0.003);
  };
}
const TC_LASER = { linhas: new Map(), visiveis: new Set(), material: null, origem: new V3(), direcao: new V3() };
function tcLaserPasso() {
  const visiveis = TC_LASER.visiveis; visiveis.clear();
  for (const e of entities) {
    if (e === PL.ent || !e.alive || !e.weapon || !e.weapon.laser || !e.model || !e.model.gun) continue;
    let linha = TC_LASER.linhas.get(e);
    if (!linha) {
      if (!TC_LASER.material) TC_LASER.material = new THREE.LineBasicMaterial({ color: 0xff3535, transparent: true, opacity: 0.72, depthWrite: false });
      const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(6), 3));
      linha = new THREE.Line(geo, TC_LASER.material); linha.frustumCulled = false; scene.add(linha); TC_LASER.linhas.set(e, linha);
    }
    visiveis.add(e); const p = TC_LASER.origem, d = TC_LASER.direcao;
    if (e.model.muzzleLocal) e.model.gun.localToWorld(p.copy(e.model.muzzleLocal)); else entEye(e, p);
    const cp = Math.cos(e.pitch); d.set(-Math.sin(e.yaw) * cp, Math.sin(e.pitch), -Math.cos(e.yaw) * cp);
    const alcance = TIRO_CLASSES_CONFIG.acessorios.laser.alcanceFeixe, h = rayWorld(p.x, p.y, p.z, d.x, d.y, d.z, alcance), dist = h ? h.t : alcance, a = linha.geometry.attributes.position;
    a.setXYZ(0, p.x, p.y, p.z); a.setXYZ(1, p.x + d.x * dist, p.y + d.y * dist, p.z + d.z * dist); a.needsUpdate = true;
  }
  for (const [e, linha] of TC_LASER.linhas) if (!visiveis.has(e)) { scene.remove(linha); linha.geometry.dispose(); TC_LASER.linhas.delete(e); }
}
