/* Miras inspiradas nas referências do Thiago. O catálogo e os modelos entram no
   mesmo script do Riposte, sem alterar a fonte original nem criar outro WebGL. */
const MIRAS_NOVAS = {
  slimline: { nome: 'Slimline Pro', tipo: 'reflex', forma: 'red', sx: 1.32, sy: 0.8, cor: 'red', cats: ['ar', 'smg', 'shotgun'] },
  szmini: { nome: 'SZ Mini', tipo: 'reflex', forma: 'holo', sx: 1.18, sy: 0.82, cor: 'red', cats: ['ar', 'smg', 'shotgun'] },
  cronenred: { nome: 'Cronen Mini Red Dot', tipo: 'reflex', forma: 'red', sx: 0.92, sy: 1.0, cor: 'green', cats: ['ar', 'smg', 'shotgun', 'pistol'] },
  cronenpro: { nome: 'Cronen Mini Pro', tipo: 'reflex', forma: 'red', sx: 1.06, sy: 0.85, cor: 'blue', cats: ['ar', 'smg', 'shotgun', 'pistol'] },
  szsigma: { nome: 'SZ Sigma-IV', tipo: 'reflex', forma: 'holo', sx: 0.82, sy: 0.85, cor: 'green', cats: ['ar', 'smg', 'shotgun'] },
  szminitac: { nome: 'SZ MiniTac-40', tipo: 'reflex', forma: 'holo', sx: 0.95, sy: 0.92, cor: 'red', cats: ['ar', 'smg', 'shotgun'] },
  dr582: { nome: 'DR582 híbrida', tipo: 'hibrida', zoom: 4.8, cor: 'red', sx: 1, sy: 1, cats: ['ar'] },
  firepoint: { nome: 'Firepoint híbrida', tipo: 'hibrida', zoom: 4.3, cor: 'red', sx: 0.88, sy: 1.05, cats: ['ar'] },
  vortex90: { nome: 'SZ Vortex-90', tipo: 'hibrida', zoom: 5, cor: 'green', sx: 1.08, sy: 1.1, cats: ['ar'] },
  bpz40: { nome: 'BPZ40 híbrida', tipo: 'hibrida', zoom: 5.5, cor: 'red', sx: 1.12, sy: 1.08, cats: ['ar'] },
  angel40: { nome: 'Angel-40', tipo: 'hibrida', zoom: 4.8, cor: 'red', sx: 1, sy: 1.16, cats: ['ar'] },
  dxscoriolis: { nome: 'DXS Coriolis V4', tipo: 'luneta', zoom: 9, ret: 'fino', cats: ['sniper'] },
  lachmann9: { nome: 'Lachmann Impact 9', tipo: 'luneta', zoom: 9.5, ret: 'marcas', cats: ['sniper'] },
  sox80: { nome: 'SO-X 80', tipo: 'luneta', zoom: 6.6, zoom2: 11, ret: 'fino', cats: ['sniper'] },
  ftaclocus: { nome: 'FTAC Locus SP', tipo: 'luneta', zoom: 7, zoom2: 11.5, ret: 'fino', cats: ['sniper'] },
  szheat: { nome: 'SZ Heatsource 800', tipo: 'luneta', zoom: 8.7, ret: 'ciano', termica: true, cats: ['sniper'] },
  ftaccharlie: { nome: 'FTAC Charlie7', tipo: 'luneta', zoom: 7.5, ret: 'ponto', cats: ['ar', 'sniper'] },
  hmw20: { nome: 'HMW-20', tipo: 'luneta', zoom: 8, ret: 'fino', cats: ['ar', 'sniper'] },
  luca: { nome: 'Luca Bandera', tipo: 'luneta', zoom: 3.7, zoom2: 8, ret: 'fino', cats: ['ar', 'sniper'] },
  drexsom: { nome: 'Drexsom Prime-90', tipo: 'luneta', zoom: 7.5, ret: 'claro', termica: true, cats: ['ar', 'sniper'] },
  ares: { nome: 'Ares Clear Shot', tipo: 'hibrida', zoom: 7, cor: 'red', sx: 0.92, sy: 0.95, cats: ['ar'] },
};
const MIRA_COR = { red: 0xff4236, green: 0x63f68b, blue: 0x6bc9ff };
const MIRA_MAT = {};
const MIRA_UI = { el: null, botao: null, ret: null, estilo: null, canvas: null, texto: '', cabeca: new V3(), peito: new V3(), proj: new V3() };

// As lunetas de precisão nativas eram fixas e não expunham o encaixe ao menu.
for (const id of ['l96', 'svd', 'm82']) if (WEAPONS[id] && !WEAPONS[id].slots.includes('optic')) WEAPONS[id].slots = ['optic', ...WEAPONS[id].slots];
for (const [id, m] of Object.entries(MIRAS_NOVAS)) {
  ATT[id] = { id, slot: 'optic', name: m.nome, lvl: 1, fam: [...new Set(m.cats.map((c) => c === 'ar' ? 'rifle' : c))],
    mods: { ads: m.tipo === 'reflex' ? 1.03 : 1.16 },
    desc: m.tipo === 'hibrida' ? 'Mira com ampliação e ponto próximo; alterne os modos durante a partida.' : m.termica ? 'Luneta térmica: destaca o calor dos soldados visíveis.' : m.tipo === 'luneta' ? 'Luneta para disparos a distância.' : 'Mira compacta para confrontos próximos.' };
}
{
  const compativel = attFits;
  attFits = function (base, id) { const m = MIRAS_NOVAS[id]; return (!m || m.cats.includes(base.cat)) && compativel(base, id); };
  const derivar = deriveDef;
  deriveDef = function (base, att, camo, key) {
    const d = derivar(base, att, camo, key), m = att.map((id) => MIRAS_NOVAS[id]).find(Boolean);
    if (m && m.tipo === 'luneta') d.scope = true;
    return d;
  };
}

// Compactas com largura e altura distintas; o modelo e a lente existentes são
// reaproveitados, e cada retículo continua sendo uma só peça leve.
function miraCompacta(c, spec) {
  const o = c.info.mount.optic; if (!o) return;
  const pai = o.slide || c.g, antes = new Set(pai.children), original = ATT_BUILD[spec.forma]; original(c);
  const novos = pai.children.filter((p) => !antes.has(p)), grupo = new THREE.Group();
  grupo.position.set(0, o.y, o.z); pai.add(grupo);
  for (const p of novos) { p.position.y -= o.y; p.position.z -= o.z; grupo.add(p); }
  grupo.scale.set(spec.sx, spec.sy, 1);
  c.info.sightY = o.y + (c.info.sightY - o.y) * spec.sy;
  const cor = MIRA_COR[spec.cor] || MIRA_COR.red;
  if (c.info.dot) c.info.dot.material = MIRA_MAT[cor] || (MIRA_MAT[cor] = new THREE.MeshBasicMaterial({ color: cor, toneMapped: false }));
}
function miraHibrida(c, spec) {
  const o = c.info.mount.optic; if (!o) return;
  const antes = new Set(c.g.children), ini = c.info.keep.length; ATT_BUILD.acog(c);
  const grupo = new THREE.Group(); grupo.position.set(0, o.y, o.z); c.g.add(grupo);
  for (const p of c.g.children.filter((v) => v !== grupo && !antes.has(v))) { p.position.y -= o.y; p.position.z -= o.z; grupo.add(p); }
  grupo.scale.set(spec.sx, spec.sy, 1);
  c.info.sightY = o.y + (c.info.sightY - o.y) * spec.sy;
  c.info.vmFov = Math.atan(Math.tan(c.info.vmFov * Math.PI / 360) * spec.sy) * 360 / Math.PI;
  const alta = { y: c.info.sightY, z: c.info.adsZ, fov: c.info.vmFov, pecas: c.info.keep.slice(ini) };
  c.info.mount.optic = Object.assign({}, o, { y: o.y + 0.075 });
  const meio = c.info.keep.length; ATT_BUILD.red(c); c.info.mount.optic = o;
  const baixa = { y: c.info.sightY, z: c.info.adsZ, pecas: c.info.keep.slice(meio) };
  const cor = MIRA_COR[spec.cor] || MIRA_COR.red;
  if (c.info.dot) c.info.dot.material = MIRA_MAT[cor] || (MIRA_MAT[cor] = new THREE.MeshBasicMaterial({ color: cor, toneMapped: false }));
  for (const p of baixa.pecas) p.visible = false;
  c.info.sightY = alta.y; c.info.adsZ = alta.z; c.info.vmFov = alta.fov; c.info.miraHibrida = { alta, baixa };
}
for (const [id, m] of Object.entries(MIRAS_NOVAS)) {
  ATT_BUILD[id] = m.tipo === 'reflex' ? (c) => miraCompacta(c, m)
    : m.tipo === 'hibrida' ? (c) => miraHibrida(c, m)
      : (c) => { if (c.info.kind !== 'sniper' && c.info.mount.optic) ATT_BUILD.acog(c); };
}

function miraNovaAtual(def) {
  const a = def && def.att; if (!a) return null;
  for (const id of a) if (MIRAS_NOVAS[id]) return MIRAS_NOVAS[id];
  return null;
}
function miraNovaFov(def) {
  const m = miraNovaAtual(def); if (!m || m.tipo === 'reflex') return def.adsFov;
  const w = PL.ent && PL.ent.arms && PL.ent.arms.slots[PL.ent.arms.cur], alt = !!(w && w.miraAlterna);
  const zoom = alt ? (m.tipo === 'hibrida' ? 1 : m.zoom2 || m.zoom) : m.zoom;
  return (2 * Math.atan(Math.tan(Settings.fov * Math.PI / 360) / zoom) * 180 / Math.PI) / Settings.fov;
}
function miraAlternar() {
  if (MATCH.state !== 'playing' || !PL.ent.alive || PL.ent.brCaido || PL.ent.brQueda || KS.mode || PILOT.d || MECHA_P.me) return;
  const w = curW(), m = w && miraNovaAtual(w.def); if (!m || !(m.tipo === 'hibrida' || m.zoom2)) return;
  w.miraAlterna = !w.miraAlterna;
  const zoom = w.miraAlterna ? (m.tipo === 'hibrida' ? 1 : m.zoom2) : m.zoom;
  hudMsg(m.nome + ': ' + (zoom === 1 ? 'visão próxima' : zoom + 'x'), 'neutral', 1.5);
}

function miraInterface() {
  if (MIRA_UI.estilo) return;
  const estilo = document.createElement('style'); estilo.textContent = '#scope .mask.mira-nova::before{background:none!important}'; document.head.appendChild(estilo); MIRA_UI.estilo = estilo;
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', '0 0 100 100'); svg.setAttribute('aria-hidden', 'true');
  svg.style.cssText = 'position:absolute;left:50%;top:50%;width:min(80vh,80vw);height:min(80vh,80vw);transform:translate(-50%,-50%);pointer-events:none';
  $('scopeMask').appendChild(svg); MIRA_UI.ret = svg;
  const canvas = document.createElement('canvas'); canvas.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;pointer-events:none;display:none';
  $('scope').insertBefore(canvas, $('breathHint')); MIRA_UI.canvas = canvas;
  const botao = document.createElement('button'); botao.type = 'button'; botao.textContent = 'Alternar mira'; botao.setAttribute('aria-label', 'Alternar ampliação da mira');
  botao.style.cssText = 'position:absolute;right:12px;top:38%;z-index:45;display:none;padding:8px 10px;border:1px solid #e4e9df;border-radius:6px;background:rgba(15,20,18,.82);color:#fff;font:600 13px system-ui;touch-action:manipulation';
  botao.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); miraAlternar(); });
  $('hud').appendChild(botao); MIRA_UI.botao = botao;
}
function miraReticulo(m) {
  const cor = m.ret === 'ciano' ? '#61efff' : m.ret === 'claro' ? '#fff' : '#111';
  const centro = m.ret === 'ponto' ? '<circle cx="50" cy="50" r=".45" fill="#ff3434"/>' : '';
  const marcas = m.ret === 'marcas' || m.ret === 'ciano' ? '<path d="M36 48v4m4-3v2m4-3v4m12-4v4m4-3v2m4-3v4M48 56h4m-3 4h2m-3 4h4"/>' : '';
  return `<g fill="none" stroke="${cor}" stroke-width=".18"><path d="M12 50h76M50 12v76"/>${marcas}</g>${centro}`;
}
// Imagem térmica leve: só marca pontos do corpo que a câmera enxerga, com
// colisão e fumaça verificadas para cada ponto; não desenha soldados atrás de paredes.
function miraTermica(ativa) {
  const cv = MIRA_UI.canvas; if (!ativa) { cv.style.display = 'none'; return; }
  const W = Math.max(1, window.innerWidth), H = Math.max(1, window.innerHeight), k = Math.min(1, 1024 / W);
  const w = Math.max(1, Math.round(W * k)), h = Math.max(1, Math.round(H * k));
  if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
  const q = cv.getContext('2d'); q.clearRect(0, 0, w, h); q.save();
  const r = Math.min(w, h) * 0.4; q.beginPath(); q.arc(w / 2, h / 2, r, 0, TAU); q.clip();
  q.fillStyle = 'rgba(0,22,75,.19)'; q.fillRect(0, 0, w, h);
  camera.updateMatrixWorld();
  for (const e of entities) {
    if (e === PL.ent || !e.alive || e.off || e.inMecha || (e.model && !e.model.root.visible)) continue;
    const cabeca = entHead(e, MIRA_UI.cabeca), peito = entChest(e, MIRA_UI.peito), dist = camera.position.distanceTo(peito);
    if (dist < 0.5) continue;
    for (const [p, fator] of [[cabeca, 0.1], [peito, 0.18]]) {
      const v = MIRA_UI.proj.copy(p).project(camera); if (v.z < -1 || v.z > 1 || Math.abs(v.x) > 1 || Math.abs(v.y) > 1) continue;
      const x = (v.x * 0.5 + 0.5) * w, y = (-v.y * 0.5 + 0.5) * h;
      if (hyp(x - w / 2, y - h / 2) > r || !lineClear(camera.position, p) || smokeBlocks(camera.position, p)) continue;
      const raio = clamp((h / (2 * Math.tan(camera.fov * Math.PI / 360))) * fator / dist, 2, 45);
      const grad = q.createRadialGradient(x, y, 0, x, y, raio); grad.addColorStop(0, 'rgba(255,255,230,.92)'); grad.addColorStop(0.45, 'rgba(255,151,38,.72)'); grad.addColorStop(1, 'rgba(255,63,8,0)');
      q.fillStyle = grad; q.beginPath(); q.arc(x, y, raio, 0, TAU); q.fill();
    }
  }
  q.restore(); cv.style.display = '';
}
function miraHud() {
  miraInterface();
  const e = PL.ent, w = e && e.arms && e.arms.slots[e.arms.cur], m = w && miraNovaAtual(w.def);
  const jogando = MATCH.state === 'playing' && e && e.alive && !e.brCaido && !e.brQueda;
  const escopo = !!(jogando && m && m.tipo === 'luneta' && VM.ads > 0.92);
  $('scopeMask').classList.toggle('mira-nova', escopo);
  if (escopo) { const texto = miraReticulo(m); if (MIRA_UI.texto !== texto) { MIRA_UI.ret.innerHTML = texto; MIRA_UI.texto = texto; } }
  MIRA_UI.ret.style.display = escopo ? '' : 'none'; miraTermica(escopo && m.termica);
  const alterna = jogando && m && (m.tipo === 'hibrida' || m.zoom2);
  MIRA_UI.botao.style.display = alterna && inputMode() === 'touch' ? '' : 'none';
}

BIND_DEFS.push(['miraAlternar', 'KeyB', 'Alternar ampliação da mira']);
bindRebuild();
{
  const teclado = onKey;
  onKey = function (ev, down) {
    if (down && !ev.repeat && !CHAT.open && MATCH.state === 'playing' && pointerActive() && ev.code === bindOf('miraAlternar') && keyCanon(ev.code) === 'KeyB') {
      const w = curW(), m = w && miraNovaAtual(w.def);
      if (m && (m.tipo === 'hibrida' || m.zoom2)) { ev.preventDefault(); miraAlternar(); return; }
    }
    return teclado(ev, down);
  };
  const viewmodel = updateViewmodel;
  updateViewmodel = function (dt, estado) {
    const m = VM.cur, h = m && m.miraHibrida, w = PL.ent && PL.ent.arms && PL.ent.arms.slots[PL.ent.arms.cur];
    if (h) {
      const baixa = !!(w && w.miraAlterna), atual = baixa ? h.baixa : h.alta;
      m.sightY = atual.y; m.adsZ = atual.z; m.vmFov = baixa ? 0 : h.alta.fov;
      for (const p of h.alta.pecas) if (p !== m.ocular) p.visible = !baixa;
      for (const p of h.baixa.pecas) p.visible = baixa;
      if (baixa && m.ocular) m.ocular.visible = false;
    }
    return viewmodel(dt, estado);
  };
  const hud = updateHud;
  updateHud = function (dt) { const r = hud(dt); miraHud(); return r; };
  const limpa = () => { if (MIRA_UI.botao) MIRA_UI.botao.style.display = 'none'; if (MIRA_UI.canvas) MIRA_UI.canvas.style.display = 'none'; if (MIRA_UI.ret) MIRA_UI.ret.style.display = 'none'; const m = $('scopeMask'); if (m) m.classList.remove('mira-nova'); };
  const pausa = pauseGame;
  pauseGame = function () { const r = pausa.apply(this, arguments); if (MATCH.state !== 'playing') limpa(); return r; };
  const fim = modeEnd;
  modeEnd = function () { limpa(); return fim.apply(this, arguments); };
}
