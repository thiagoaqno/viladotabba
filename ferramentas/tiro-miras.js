/* Miras do Tiro (revistas em 2026-11-28 a pedido do Thiago).
   Os ids continuam os mesmos (são o que fica salvo no arsenal), mas os nomes agora são nossos: os antigos eram de
   outro jogo. Cada mira tem o seu desenho:
   - compactas (reflex): o ponto vira um retículo próprio (campo ret: ponto, anel, chevron, cruz, anel-cruz)
     e ganham uma base que abraça o trilho, para não ficarem soltas;
   - híbridas: a mira de perto fica em cima da luneta com um pé de apoio (antes flutuava 7,5 cm acima);
   - lunetas: cada uma com um retículo desenhado (duplex, mil-dot, escada de queda, chevron, círculo, térmica).
   Nível mínimo (nivel: o nível da ARMA que libera, como as miras nativas: ponto 2, holográfica 8, ACOG 12): compactas de
   4 a 13, lunetas de 6 a 18, híbridas de 15 a 22 e as térmicas por último (24 e 26). */
const MIRAS_NOVAS = {
  slimline: { nome: 'Fresta', nivel: 4, desc: 'Janela larga e baixa, com um ponto vermelho simples. Quase não tapa a visão: boa para correr e atirar de perto.', tipo: 'reflex', forma: 'red', sx: 1.32, sy: 0.8, cor: 'red', ret: 'ponto', cats: ['ar', 'smg', 'shotgun'] },
  szmini: { nome: 'Janela Curta', nivel: 7, desc: 'Janela curta com anel vermelho em volta do ponto. O anel ajuda a achar o alvo em movimento.', tipo: 'reflex', forma: 'holo', sx: 1.18, sy: 0.82, cor: 'red', ret: 'anel', cats: ['ar', 'smg', 'shotgun'] },
  cronenred: { nome: 'Vagalume', nivel: 5, desc: 'Mira pequena de ponto verde, que funciona até na pistola. Leve e rápida de apontar.', tipo: 'reflex', forma: 'red', sx: 0.92, sy: 1.0, cor: 'green', ret: 'ponto', cats: ['ar', 'smg', 'shotgun', 'pistol'] },
  cronenpro: { nome: 'Gota Azul', nivel: 9, desc: 'Ponto em chevron azul: a ponta de cima marca o alvo. Fácil de ler contra céu e paredes claras.', tipo: 'reflex', forma: 'red', sx: 1.06, sy: 0.85, cor: 'blue', ret: 'chevron', cats: ['ar', 'smg', 'shotgun', 'pistol'] },
  szsigma: { nome: 'Sigma Verde', nivel: 13, desc: 'Anel verde com cruz por dentro. Mostra bem o centro a média distância.', tipo: 'reflex', forma: 'holo', sx: 0.82, sy: 0.85, cor: 'green', ret: 'anel-cruz', cats: ['ar', 'smg', 'shotgun'] },
  szminitac: { nome: 'Quadra', nivel: 11, desc: 'Cruz vermelha fina com ponto no centro. Mais precisa que o ponto, ainda rápida.', tipo: 'reflex', forma: 'holo', sx: 0.95, sy: 0.92, cor: 'red', ret: 'cruz', cats: ['ar', 'smg', 'shotgun'] },
  dr582: { nome: 'Dupla 4x', nivel: 17, desc: 'Híbrida 4,8x com chevron. A mira de cima resolve o combate de perto sem trocar de arma.', tipo: 'hibrida', zoom: 4.8, cor: 'red', sx: 1, sy: 1, ret: 'chevron', cats: ['ar'] },
  firepoint: { nome: 'Faísca 4x', nivel: 15, desc: 'Híbrida 4x com mil-dots e um ponto de perto em cima (tecla B troca).', tipo: 'hibrida', zoom: 4.3, cor: 'red', sx: 0.88, sy: 1.05, ret: 'mildot', cats: ['ar'] },
  vortex90: { nome: 'Redemoinho 5x', nivel: 20, desc: 'Híbrida 5x com círculo verde e mira de perto em cima (tecla B troca).', tipo: 'hibrida', zoom: 5, cor: 'green', sx: 1.08, sy: 1.1, ret: 'circulo', cats: ['ar'] },
  bpz40: { nome: 'Bigorna 5x', nivel: 21, desc: 'Híbrida 5,5x com escada de queda. Pesada, mas segura o tiro longo de fuzil.', tipo: 'hibrida', zoom: 5.5, cor: 'red', sx: 1.12, sy: 1.08, ret: 'escada', cats: ['ar'] },
  angel40: { nome: 'Anjo 4x', nivel: 19, desc: 'Híbrida 4,8x com duplex: a luneta mais alta das híbridas, para cabeça fora da cobertura.', tipo: 'hibrida', zoom: 4.8, cor: 'red', sx: 1, sy: 1.16, ret: 'duplex', cats: ['ar'] },
  dxscoriolis: { nome: 'Coriolis 9x', nivel: 12, desc: 'Luneta 9x com retículo duplex: postes grossos levam o olho ao centro fino.', tipo: 'luneta', zoom: 9, ret: 'duplex', cats: ['sniper'] },
  lachmann9: { nome: 'Martelo 9x', nivel: 16, desc: 'Luneta 9,5x com mil-dots: os pontos ajudam a medir a distância e a corrigir a queda.', tipo: 'luneta', zoom: 9.5, ret: 'mildot', cats: ['sniper'] },
  sox80: { nome: 'Coruja 6-11x', nivel: 14, desc: 'Luneta de 6x a 11x (tecla B), com escada de queda abaixo do centro para tiros longos.', tipo: 'luneta', zoom: 6.6, zoom2: 11, ret: 'escada', cats: ['sniper'] },
  ftaclocus: { nome: 'Lince 7-11x', nivel: 18, desc: 'Luneta de 7x a 11,5x (tecla B), com cruz fina e postes. A mais limpa no zoom máximo.', tipo: 'luneta', zoom: 7, zoom2: 11.5, ret: 'fino', cats: ['sniper'] },
  szheat: { nome: 'Brasa 8x', nivel: 26, desc: 'Luneta térmica 8,7x de sniper, com retículo ciano. Acha quem está parado na sombra.', tipo: 'luneta', zoom: 8.7, ret: 'ciano', termica: true, cats: ['sniper'] },
  ftaccharlie: { nome: 'Gavião 7x', nivel: 8, desc: 'Luneta 7x com ponto vermelho no centro. Mira limpa para quem prefere ponto a cruz.', tipo: 'luneta', zoom: 7.5, ret: 'ponto', cats: ['ar', 'sniper'] },
  hmw20: { nome: 'Farol 8x', nivel: 10, desc: 'Luneta 8x com círculo no centro: o círculo enquadra um soldado a média distância.', tipo: 'luneta', zoom: 8, ret: 'circulo', cats: ['ar', 'sniper'] },
  luca: { nome: 'Bandeira 4-8x', nivel: 6, desc: 'Luneta 4x que vai a 8x (tecla B). Chevron vermelho: boa transição de média para longa.', tipo: 'luneta', zoom: 3.7, zoom2: 8, ret: 'chevron', cats: ['ar', 'sniper'] },
  drexsom: { nome: 'Vulcão 7x', nivel: 24, desc: 'Luneta térmica 7x: o calor dos soldados à vista aparece em laranja. Não vê através de parede nem de fumaça.', tipo: 'luneta', zoom: 7.5, ret: 'claro', termica: true, cats: ['ar', 'sniper'] },
  ares: { nome: 'Lâmina 7x', nivel: 22, desc: 'Híbrida 7x com cruz fina: o maior zoom das híbridas, com mira de perto para emergência.', tipo: 'hibrida', zoom: 7, cor: 'red', sx: 0.92, sy: 0.95, ret: 'fino', cats: ['ar'] },
};
const MIRA_COR = { red: 0xff4236, green: 0x63f68b, blue: 0x6bc9ff };
const MIRA_MAT = {};
const MIRA_UI = { el: null, botao: null, ret: null, estilo: null, canvas: null, texto: '', cabeca: new V3(), peito: new V3(), proj: new V3() };

// As lunetas de precisão nativas eram fixas e não expunham o encaixe ao menu.
for (const id of ['l96', 'svd', 'm82']) if (WEAPONS[id] && !WEAPONS[id].slots.includes('optic')) WEAPONS[id].slots = ['optic', ...WEAPONS[id].slots];
for (const [id, m] of Object.entries(MIRAS_NOVAS)) {
  ATT[id] = { id, slot: 'optic', name: m.nome, lvl: m.nivel || 1, fam: [...new Set(m.cats.map((c) => c === 'ar' ? 'rifle' : c))],
    mods: { ads: m.tipo === 'reflex' ? 1.03 : 1.16 },
    desc: m.desc };
}
{
  const compativel = attFits;
  // (2026-12-01, o Thiago: "tira essa quantidade absurda de miras") as 20 miras novas saem do jogo: ficam só as 3 nativas
  // (Ponto Vermelho, Holográfica, Luneta). attFits falso tira do menu e o attNormalize limpa as classes salvas.
  attFits = function (base, id) { if (MIRAS_NOVAS[id]) return false; return compativel(base, id); };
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
  miraBase(c, pai, o, 0.05);
  const cor = MIRA_COR[spec.cor] || MIRA_COR.red;
  if (c.info.dot) { c.info.dot.material = MIRA_MAT[cor] || (MIRA_MAT[cor] = new THREE.MeshBasicMaterial({ color: cor, toneMapped: false, side: THREE.DoubleSide })); miraPonto(c.info.dot, spec.ret); }
}
// Base de trilho: uma braçadeira escura com dois parafusos, assentada no trilho embaixo da mira (fora da escala do
// corpo da mira, para não esticar junto).
function miraBase(c, pai, o, comp) {
  const M = c.M; if (!M) return;
  rb(pai, M.dark, 0, o.y + 0.004, o.z, 0.03, 0.012, comp, 0.003);
  for (const x of [-0.017, 0.017]) bx(pai, M.metal, x, o.y + 0.004, o.z + comp * 0.25, 0.004, 0.008, 0.008);
}
// Troca a bolinha da mira por um desenho plano do mesmo tamanho (o tamanho vem da própria bolinha).
const MIRA_GEO = {};
function miraPonto(dot, tipo) {
  if (!tipo || tipo === 'ponto' || !dot.geometry) return;
  const g0 = dot.geometry; g0.computeBoundingBox(); const b = g0.boundingBox, r = Math.max(b.max.x - b.min.x, b.max.y - b.min.y) / 2 || 0.001;
  const chave = tipo + ':' + r.toFixed(5);
  if (!MIRA_GEO[chave]) {
    const S = THREE.Shape, P = THREE.Path, formas = [];
    const circulo = (raio, buraco) => { const f = new S(); f.absarc(0, 0, raio, 0, TAU, false); if (buraco) { const h = new P(); h.absarc(0, 0, buraco, 0, TAU, true); f.holes.push(h); } return f; };
    const ret = (x, y, w, h) => { const f = new S(); f.moveTo(x - w / 2, y - h / 2); f.lineTo(x + w / 2, y - h / 2); f.lineTo(x + w / 2, y + h / 2); f.lineTo(x - w / 2, y + h / 2); f.closePath(); return f; };
    if (tipo === 'anel' || tipo === 'anel-cruz') formas.push(circulo(r * 4.2, r * 3.5), circulo(r * 0.8));
    if (tipo === 'anel-cruz') for (const [x, y, w, h] of [[0, r * 2.4, r * 0.5, r * 1.6], [0, -r * 2.4, r * 0.5, r * 1.6], [r * 2.4, 0, r * 1.6, r * 0.5], [-r * 2.4, 0, r * 1.6, r * 0.5]]) formas.push(ret(x, y, w, h));
    if (tipo === 'cruz') formas.push(ret(0, r * 1.9, r * 0.45, r * 2.2), ret(0, -r * 1.9, r * 0.45, r * 2.2), ret(r * 1.9, 0, r * 2.2, r * 0.45), ret(-r * 1.9, 0, r * 2.2, r * 0.45), circulo(r * 0.45));
    if (tipo === 'chevron') { const f = new S(), k = r * 2.2; f.moveTo(0, 0); f.lineTo(k, -k * 0.9); f.lineTo(k * 0.72, -k * 0.9); f.lineTo(0, -k * 0.28); f.lineTo(-k * 0.72, -k * 0.9); f.lineTo(-k, -k * 0.9); f.closePath(); formas.push(f); }
    if (!formas.length) return;
    MIRA_GEO[chave] = new THREE.ShapeGeometry(formas, 24);
  }
  dot.geometry = MIRA_GEO[chave];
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
  // o pé: um bloco do corpo da luneta até a base da mira de cima, para ela não ficar solta no ar
  if (c.M) rb(c.g, c.M.dark, 0, o.y + 0.058, o.z, 0.026, 0.034, 0.05, 0.003);
  const baixa = { y: c.info.sightY, z: c.info.adsZ, pecas: c.info.keep.slice(meio) };
  const cor = MIRA_COR[spec.cor] || MIRA_COR.red;
  if (c.info.dot) c.info.dot.material = MIRA_MAT[cor] || (MIRA_MAT[cor] = new THREE.MeshBasicMaterial({ color: cor, toneMapped: false, side: THREE.DoubleSide }));
  for (const p of baixa.pecas) p.visible = false;
  c.info.sightY = alta.y; c.info.adsZ = alta.z; c.info.vmFov = alta.fov; c.info.miraHibrida = { alta, baixa };
}
for (const [id, m] of Object.entries(MIRAS_NOVAS)) {
  ATT_BUILD[id] = m.tipo === 'reflex' ? (c) => miraCompacta(c, m)
    : m.tipo === 'hibrida' ? (c) => miraHibrida(c, m)
      : (c) => { if (c.info.kind !== 'sniper' && c.info.mount.optic) miraLuneta(c, m); };
}

/* Luneta de tubo (2026-11-28, o Thiago: "as miras com ícone feio"): antes toda luneta era a mesma ACOG; agora cada uma é
   uma luneta de verdade, com o tamanho pelo zoom: base no trilho com dois anéis, tubo de 1", campânula da frente com a
   lente, ocular com borracha atrás e as torres de ajuste em cima e do lado. As térmicas são uma caixa com tela atrás.
   Ao mirar, a tela de luneta cobre tudo (d.scope), então o modelo só precisa alinhar a altura do olho. */
const MIRA_LENTE = {};
function miraLuneta(c, spec) {
  const { g, M, info } = c, o = info.mount.optic; if (!o) return;
  const p = o.slide || g, S = M.sight || M.dark, K = M.rubber, zm = spec.zoom || 6, sx2 = [-1, 1];
  const L = Math.min(0.2, 0.12 + zm * 0.007), r = 0.0127, R = Math.min(0.026, 0.017 + zm * 0.0009), h = 0.024 + (R - r) * 0.6;
  const yT = o.y + h, z0 = o.z;
  const lente = MIRA_LENTE[spec.termica ? 't' : 'n'] || (MIRA_LENTE[spec.termica ? 't' : 'n'] = new THREE.MeshStandardMaterial({ color: spec.termica ? 0x3a1608 : 0x1b3550, roughness: 0.05, metalness: 0.9, envMapIntensity: 1.6 }));
  // base e anéis
  rb(p, M.dark, 0, o.y + 0.004, z0, 0.026, 0.008, L * 0.62, 0.002);
  for (const dz of [-L * 0.24, L * 0.24]) {
    rb(p, M.dark, 0, (o.y + 0.008 + yT - r) / 2, z0 + dz, 0.012, yT - r - o.y - 0.008 + 0.002, 0.012, 0.002);
    part(p, G_TOR, M.dark, 0, yT, z0 + dz, r + 0.0018, r + 0.0018, 0.6, 0, 0, 0);
    for (const sx of sx2) cy(p, M.metal, sx * 0.0072, o.y + 0.008, z0 + dz, 0.0024, 0.003, 0, 0, Math.PI / 2);
  }
  if (spec.termica) {
    // térmica: caixa com aletas, lente grande na frente e tela/ocular atrás
    rb(p, S, 0, yT, z0, 0.042, 0.044, L * 0.9, 0.006);
    for (let k = 0; k < 5; k++) rb(p, M.dark, 0, yT + 0.0225, z0 - L * 0.3 + k * L * 0.12, 0.034, 0.002, 0.006, 0.001);
    cz(p, S, 0, yT, z0 - L * 0.45 - 0.012, R + 0.004, 0.024); cz(p, lente, 0, yT, z0 - L * 0.45 - 0.0245, R, 0.002);
    cz(p, K, 0, yT, z0 + L * 0.45 + 0.012, 0.016, 0.024);
    for (const sx of sx2) cy(p, M.dark, sx * 0.022, yT + 0.008, z0 + L * 0.1, 0.006, 0.004, 0, 0, Math.PI / 2);
  } else {
    cz(p, S, 0, yT, z0, r, L * 0.5, new THREE.CylinderGeometry(1, 1, 1, 24));
    cone(p, S, 0, yT, z0 - L * 0.25 - 0.02, R, r, 0.04, 28);
    cz(p, S, 0, yT, z0 - L * 0.25 - 0.04 - L * 0.09, R, L * 0.18, new THREE.CylinderGeometry(1, 1, 1, 28));
    cz(p, lente, 0, yT, z0 - L * 0.25 - 0.04 - L * 0.18 - 0.0012, R - 0.0018, 0.0016);
    cz(p, M.dark, 0, yT, z0 - L * 0.25 - 0.04 - L * 0.18 + 0.004, R + 0.0008, 0.004);
    cone(p, S, 0, yT, z0 + L * 0.25 + 0.012, r, 0.0165, 0.024, 24);
    cz(p, S, 0, yT, z0 + L * 0.25 + 0.024 + 0.018, 0.0165, 0.036, new THREE.CylinderGeometry(1, 1, 1, 24));
    cz(p, K, 0, yT, z0 + L * 0.25 + 0.064, 0.0172, 0.01);
    // torres: elevação em cima, deriva à direita, paralaxe à esquerda (só nas maiores)
    part(p, G_CYL, M.dark, 0, yT + r + 0.004, z0, 0.0085, 0.008, 0.0085); part(p, G_CYL, M.metal, 0, yT + r + 0.0095, z0, 0.0092, 0.004, 0.0092);
    cy(p, M.dark, r + 0.004, yT, z0, 0.0085, 0.008, 0, 0, Math.PI / 2); cy(p, M.metal, r + 0.0095, yT, z0, 0.0092, 0.004, 0, 0, Math.PI / 2);
    if (zm >= 8) cy(p, M.dark, -(r + 0.004), yT, z0, 0.0075, 0.008, 0, 0, Math.PI / 2);
    if (spec.zoom2) cz(p, M.metal, 0, yT, z0 + L * 0.25 + 0.03, 0.0172, 0.006); // anel do zoom variável
  }
  info.sightY = yT;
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
  const t = m.ret || 'fino', cor = t === 'ciano' ? '#61efff' : t === 'claro' ? '#fff' : '#0b0b0b', verm = '#ff3434';
  const linha = (d, w) => '<path d="' + d + '" fill="none" stroke="' + cor + '" stroke-width="' + w + '"/>';
  const bola = (x, y, r, c) => '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="' + c + '"/>';
  let svg = linha('M14 50h72M50 14v72', 0.16); // a cruz fina do centro, que toda luneta tem
  if (t === 'duplex' || t === 'fino' || t === 'claro' || t === 'ciano') svg += linha('M0 50h30M70 50h30M50 0v30M50 70v30', 1.3);
  if (t === 'mildot') { svg += linha('M0 50h24M76 50h24M50 0v24M50 76v24', 1.1); for (let k = -4; k <= 4; k++) if (k) svg += bola(50 + k * 5.4, 50, 0.55, cor) + bola(50, 50 + k * 5.4, 0.55, cor); }
  if (t === 'escada') { svg += linha('M0 50h28M72 50h28M50 0v28', 1.2); for (const [y, w] of [[55, 6], [60, 5], [65, 4], [70, 3]]) svg += linha('M' + (50 - w) + ' ' + y + 'h' + 2 * w, 0.25); }
  if (t === 'chevron') { svg += linha('M0 50h30M70 50h30M50 70v30', 1.2); svg += '<path d="M50 50 46.4 54.2h1.3L50 51.6l2.3 2.6h1.3z" fill="' + verm + '"/>'; }
  if (t === 'circulo') { svg += linha('M0 50h32M68 50h32M50 0v32M50 68v32', 1.2); svg += '<circle cx="50" cy="50" r="7" fill="none" stroke="' + cor + '" stroke-width=".3"/>'; }
  if (t === 'ponto') { svg += linha('M0 50h34M66 50h34M50 66v34', 1.1); svg += bola(50, 50, 0.6, verm); }
  if (t === 'ciano' || t === 'claro') svg += '<circle cx="50" cy="50" r="2.4" fill="none" stroke="' + cor + '" stroke-width=".25"/>';
  return svg;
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
