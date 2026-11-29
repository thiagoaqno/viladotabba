/* Escolha de acessórios no BR: a tecla de ação também levanta o parceiro. */
// (2026-11-28) todas as peças ganham foto do modelo do jogo (antes só red/holo/acog; as outras eram um desenho simples)
const BR_AC = { ui: null, fotos: {}, desenhos: {}, fila: null, preparando: false, pedido: 0 };

function brAcPerto() {
  const e = PL.ent;
  if (!BR.on || MATCH.state !== 'playing' || !e || !e.alive || e.brCaido || e.brQueda || e.brAviao || BR_MOTO.meu || KS.mode || PILOT.d || MECHA_P.me) return null;
  let melhor = null, d = 1.7;
  for (const c of BR.caixas || []) {
    if (c.tipo !== 'peca' || Math.abs(e.pos.y - c.y) > 1.3) continue;
    const n = hyp(e.pos.x - c.x, e.pos.z - c.z); if (n < d) { melhor = c; d = n; }
  }
  return melhor;
}
function brAcPorId(id) { return (BR.caixas || []).find((c) => c.tipo === 'peca' && c.id === id); }
function brAcTira(c) { if (!c) return; scene.remove(c.m); const i = BR.caixas.indexOf(c); if (i >= 0) BR.caixas.splice(i, 1); }

/* As três miras usam imagens dos modelos do próprio jogo. A vitrine é rendida
   uma vez no menu, com o renderizador existente; nunca durante a partida. */
function brAcFoto(id) {
  const original = ATT_BUILD[id]; if (!original || !GUN_MODELS.m4) return '';
  let parte = null, S = null, live = null;
  try {
    ATT_BUILD[id] = function (c) {
      const antes = new Set(c.g.children); original(c);
      parte = new THREE.Group(); for (const o of c.g.children) if (!antes.has(o)) parte.add(o.clone(true));
    };
    try { buildGunModel(gunKey('m4', [id])); } finally { ATT_BUILD[id] = original; }
    if (!parte || !parte.children.length) return '';
    parte.updateMatrixWorld(true); const box = new THREE.Box3().setFromObject(parte), centro = box.getCenter(new V3()), tamanho = box.getSize(new V3());
    if (!(tamanho.lengthSq() > 0)) return '';
    parte.position.sub(centro); S = vwScene(); live = VW.model && VW.model.visible ? VW.model : null; if (live) live.visible = false;
    S.scene.add(parte); S.cam.aspect = 1.6; S.cam.updateProjectionMatrix();
    vwCamPlace(S.cam, 0.3, 0.12, vwFit(tamanho, 1.6, 1.2), new V3());
    vwFrame(S.cam, vwScreenBox(parte, S.cam), 0.86);
    const cv = document.createElement('canvas'); cv.width = 160; cv.height = 100;
    vwDraw(cv.getContext('2d'), 160, 100, 160, 100);
    return cv.toDataURL('image/webp', 0.88);
  } catch (e) { gpuLog('imagem de acessório: ' + id + ' (' + (e && e.message) + ')'); return ''; }
  finally { ATT_BUILD[id] = original; if (S && parte) S.scene.remove(parte); if (live) live.visible = true; }
}
function brAcFotoPasso() {
  if (!BR_AC.fila || !BR_AC.fila.length) { BR_AC.preparando = false; return; }
  if (!thumbsAllowed()) { setTimeout(brAcFotoPasso, 1200); return; }
  const id = BR_AC.fila.shift(), foto = brAcFoto(id); if (foto) BR_AC.fotos[id] = foto;
  setTimeout(brAcFotoPasso, 400);
}
function brAcFotos() {
  if (!BR_AC.fila) BR_AC.fila = ['red', 'holo', 'acog', ...Object.keys(ATT).filter((id) => ATT_BUILD[id] && !['red', 'holo', 'acog'].includes(id))];
  if (!BR_AC.preparando && BR_AC.fila.length) { BR_AC.preparando = true; setTimeout(brAcFotoPasso, 600); }
}

// Imagens simples para as outras peças e enquanto a vitrine ainda não foi preparada.
function brAcIlustra(id) {
  if (BR_AC.desenhos[id]) return BR_AC.desenhos[id];
  const grupo = attGroup(id);
  const formas = {
    optic: id === 'acog' ? '<path d="M12 39 19 28 52 28 62 33 83 33 88 40 82 46 20 46Z"/><path d="M20 47h51v7H20zM53 24h12v6H53z"/>'
      : id === 'holo' ? '<path d="M23 47V27q0-10 10-10h31q10 0 10 10v20h-9V28H32v19zM18 47h61v7H18z"/><path d="M41 30h15v8H41z" fill="#79c6d2"/>'
      : '<path d="M25 48V30q0-10 10-10h27q10 0 10 10v18h-8V30H33v18zM19 48h59v6H19z"/><circle cx="49" cy="34" r="3" fill="#ec6464"/>',
    canon: '<path d="M12 29h63l13 6v12H12zM19 32h6v12h-6zm15 0h6v12h-6zm15 0h6v12h-6z"/>',
    under: '<path d="M31 22h38v9H31zm9 9h23l8 32H35z"/>',
    side: '<path d="M19 30h53v22H19zm53 4h11v14H72z"/><circle cx="79" cy="41" r="3" fill="#f55"/>',
    mun: '<path d="M32 19h33l4 7-5 38H37l-6-38zM38 26h21v4H38z"/>',
    stock: '<path d="M16 28h38l8-9h13l9 39H66l-5-18H36v12H16z"/>'
  };
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 75"><rect width="100" height="75" rx="6" fill="#1d242b"/><g fill="#bcc6cc" stroke="#697881" stroke-width="1.5">${formas[grupo] || formas.mun}</g></svg>`;
  return BR_AC.desenhos[id] = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
}
// (2026-11-28) o cartão de pegar fica embaixo da mira, no mesmo desenho do cartão das vantagens e da mochila
// (classe brPega, estilo em tiro-br-hud.js); antes era uma caixa no canto direito que se confundia com o HUD.
// O elemento da descrição faltava aqui: escrever nele dava erro a cada quadro e travava o jogo perto da peça.
function brAcUI() {
  if (BR_AC.ui) return BR_AC.ui;
  const el = document.createElement('div'); el.className = 'brPega'; el.style.display = 'none';
  const img = document.createElement('img'); img.alt = ''; img.className = 'brPegaImg';
  const texto = document.createElement('div'); texto.className = 'brPegaTexto';
  const nome = document.createElement('b'); const tipo = document.createElement('small'); tipo.textContent = 'Acessório';
  const descricao = document.createElement('p'); const acao = document.createElement('div'); acao.className = 'brPegaAcao';
  texto.append(nome, tipo, descricao); el.append(img, texto, acao); document.body.appendChild(el);
  return BR_AC.ui = { el, img, nome, descricao, acao };
}
function brAcAtualiza() {
  const c = brAcPerto(), ui = brAcUI(); if (!c) { ui.el.style.display = 'none'; return; }
  const i = brPecaArma(PL.ent, c.att), w = PL.ent.arms.slots[PL.ent.arms.cur], base = w && (w.def.base || w.def);
  const imagem = BR_AC.fotos[c.att] || brAcIlustra(c.att), nome = attName(c.att, w && (w.def.base || w.def));
  const acao = brCaidoPerto() ? 'Ação: levantar o parceiro' : i < 0 ? (!base || !attFits(base, c.att) ? `Não serve na ${base ? base.name : 'arma atual'}` : 'Sem encaixe disponível') : inputMode() === 'touch' ? `Toque em usar · ${w.def.name}` : inputMode() === 'pad' ? `Usar · ${w.def.name}` : `E: equipar na ${w.def.name}`;
  if (ui.img.getAttribute('src') !== imagem) ui.img.src = imagem;
  if (ui.nome.textContent !== nome) ui.nome.textContent = nome; const desc = (ATT[c.att] && ATT[c.att].desc) || ''; if (ui.descricao.textContent !== desc) ui.descricao.textContent = desc; if (ui.acao.textContent !== acao) ui.acao.textContent = acao;
  ui.el.style.display = '';
}
function brAcConcede(e, id) {
  const c = brAcPorId(id); if (!brMotoHost() || !c || !e || !e.alive || e.brCaido || e.brQueda || hyp(e.pos.x - c.x, e.pos.z - c.z) > 2.6 || Math.abs(e.pos.y - c.y) > 2) return;
  if (e === PL.ent && brPecaArma(e, c.att) < 0) return;
  const ev = { k: 'bpPego', id: c.id, att: c.att, to: MATCH.online ? netIdOf(e) : 'local' };
  brAcRecebe(ev); if (MATCH.online) netEvent(ev, PL.ent);
}
function brAcRecebe(ev) {
  const c = brAcPorId(ev.id); if (!c || c.att !== ev.att) return;
  if (ev.to === (MATCH.online ? NET.me : 'local')) {
    BR_AC.pedido = 0;
    if (brPecaPor(PL.ent, c.att)) sfxMech('pickup');
    else hudMsg('Não foi possível equipar o acessório', 'neutral', 2);
  }
  brAcTira(c);
}
function brAcUsar(c) {
  if (!c) return false;
  if (brPecaArma(PL.ent, c.att) < 0) { const w = PL.ent.arms.slots[PL.ent.arms.cur], base = w && (w.def.base || w.def); hudMsg(base && !attFits(base, c.att) ? `Não serve na ${base.name}` : 'Sem encaixe disponível', 'neutral', 2); return true; }
  if (BR_AC.pedido && MATCH.time < BR_AC.pedido) return true;
  if (brMotoHost()) brAcConcede(PL.ent, c.id);
  else { BR_AC.pedido = MATCH.time + 2; netEvent({ k: 'bpPedir', id: c.id }, PL.ent); }
  return true;
}
{
  const fotos = thumbsStart;
  thumbsStart = function () { fotos(); brAcFotos(); };
  const passo = brUpdate;
  brUpdate = function (dt) { passo(dt); if (BR.on && MATCH.state === 'playing') { try { brAcAtualiza(); } catch (_) { if (BR_AC.ui) BR_AC.ui.el.style.display = 'none'; } } else if (BR_AC.ui) BR_AC.ui.el.style.display = 'none'; };
  const limpa = brLimpa;
  brLimpa = function () { BR_AC.pedido = 0; if (BR_AC.ui) BR_AC.ui.el.style.display = 'none'; return limpa(); };
  const usar = mechaUse;
  mechaUse = function () {
    if (brCaidoPerto()) { BR.revLig = true; return true; }
    if (BR.on && !mechaNear() && brAcUsar(brAcPerto())) return true;
    return usar();
  };
  const toque = touchTick;
  touchTick = function () {
    toque(); if (!TC.root || TC.edit || MATCH.state !== 'playing' || !PL.ent.alive) return;
    const caido = brCaidoPerto(), peca = brAcPerto();
    if (caido || (peca && !mechaNear())) {
      TC.el.pick.classList.remove('gone'); touchPickIcon(false); TC.el.pick.setAttribute('aria-label', caido ? 'Levantar parceiro' : 'Equipar acessório');
    }
  };
  const botaoControle = padReloadUse;
  padReloadUse = function (down) {
    const c = brAcPerto();
    if (down && (brCaidoPerto() || c)) { PAD.useT = 0; return; }
    return botaoControle(down);
  };
  const rede = netEventIn;
  netEventIn = function (e, ev) {
    if (!BR.on || !ev || (ev.k !== 'bpPedir' && ev.k !== 'bpPego')) return rede(e, ev);
    if (ev.k === 'bpPedir') { if (brMotoHost() && Number.isInteger(ev.id)) brAcConcede(e, ev.id); return; }
    if (!brMotoHost() && e && netIdOf(e) === NET.hostId) brAcRecebe(ev);
  };
}
