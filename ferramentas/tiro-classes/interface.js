/* Vantagens e curingas vivem no editor de classe já existente. O estado antigo
   é preservado e só é convertido ao gravar uma mudança. */
const TC_CLASSES = { dados: null, erro: '' };
const tcEsc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
function tcCarregar() {
  let texto; try { texto = localStorage.getItem(TIRO_CLASSES_CHAVE); } catch (_) { TC_CLASSES.dados = null; return; }
  if (!texto) { TC_CLASSES.dados = { versao: 2, classes: Array.from({ length: TIRO_CLASSES_CONFIG.quantidade }, () => ({ vantagens: [], curingas: [], tatica: false, principalAtiva: true, secundariaAtiva: true, letal: true })) }; return; }
  let d; try { d = JSON.parse(texto); } catch (_) { TC_CLASSES.dados = null; return; }
  if (d && d.versao === 1) d = tcEstadoLer(texto);
  if (!d || (d.versao !== 1 && d.versao !== 2) || !Array.isArray(d.classes) || d.classes.length !== TIRO_CLASSES_CONFIG.quantidade || d.classes.some((c) => !c || !Array.isArray(c.vantagens) || !Array.isArray(c.curingas) || typeof c.tatica !== 'boolean' || new Set(c.vantagens).size !== c.vantagens.length || new Set(c.curingas).size !== c.curingas.length || c.vantagens.some((id) => !tcTem(TIRO_CLASSES_CONFIG.vantagens, id)) || c.curingas.some((id) => !tcTem(TIRO_CLASSES_CONFIG.curingas, id)))) { TC_CLASSES.dados = null; return; }
  if (d.versao === 2) for (const c of d.classes) { if (typeof c.principalAtiva !== 'boolean') c.principalAtiva = true; if (typeof c.secundariaAtiva !== 'boolean') c.secundariaAtiva = true; if (typeof c.letal !== 'boolean') c.letal = true; }
  TC_CLASSES.dados = d;
}
addEventListener('storage', (ev) => { if (ev.key === TIRO_CLASSES_CHAVE) TC_CLASSES.dados = null; });
function tcExtras(i) {
  if (!TC_CLASSES.dados) tcCarregar();
  const c = CLASSES[i]; return c && c.custom && TC_CLASSES.dados ? TC_CLASSES.dados.classes[c.slot] : null;
}
function tcSalvarExtras(i, novo) {
  const d = TC_CLASSES.dados, c = CLASSES[i]; if (!d || !c || !c.custom) return false;
  let copia;
  if (d.versao === 1) copia = { versao: 2, anterior: d, classes: d.classes.map((x) => ({ vantagens: x.vantagens.slice(), curingas: x.curingas.slice(), tatica: x.tatica, principalAtiva: true, secundariaAtiva: true, letal: true })) };
  else copia = { ...d, classes: d.classes.map((x) => ({ ...x, vantagens: x.vantagens.slice(), curingas: x.curingas.slice() })) };
  copia.classes[c.slot] = { vantagens: novo.vantagens.slice(), curingas: novo.curingas.slice(), tatica: novo.tatica, principalAtiva: novo.principalAtiva !== false, secundariaAtiva: novo.secundariaAtiva !== false, letal: novo.letal !== false };
  try { localStorage.setItem(TIRO_CLASSES_CHAVE, JSON.stringify(copia)); TC_CLASSES.dados = copia; arsLoadoutEdit(); return true; }
  catch (_) { TC_CLASSES.erro = 'Não foi possível salvar as vantagens neste aparelho.'; return false; }
}
function tcPontosNativos(c, t) { return (t.principalAtiva === false ? 0 : Number(!!c.primary) + c.pa.length) + (t.secundariaAtiva === false ? 0 : Number(!!c.secondary) + c.sa.length) + Number(t.letal !== false) + t.vantagens.length + t.curingas.length + Number(t.tatica); }
function tcLimiteAcessorios(t, sec) { return sec ? TIRO_CLASSES_CONFIG.limites.secundaria + Number(t.curingas.includes('pistoleiro')) : TIRO_CLASSES_CONFIG.limitePrincipal(t.curingas); }
function tcErroExtras(c, antes, depois) {
  const C = TIRO_CLASSES_CONFIG;
  if (depois.curingas.length > C.limiteCuringas) return 'São permitidos até dois curingas.';
  if (depois.vantagens.length > C.limites.vantagens + Number(depois.curingas.includes('vantagemExtra'))) return 'Use Vantagem Extra para a terceira vantagem.';
  if (c.pa.length > C.limitePrincipal(depois.curingas) && c.pa.length <= C.limitePrincipal(antes.curingas)) return 'Retire os acessórios a mais da arma principal antes de tirar o curinga.';
  if (antes.curingas.includes('pistoleiro') && !depois.curingas.includes('pistoleiro') && c.sa.length > C.limites.secundaria) return 'Retire o segundo acessório da pistola antes do curinga.';
  if (antes.principalAtiva === false && depois.principalAtiva !== false && c.pa.length > tcLimiteAcessorios(depois, false)) return 'Retire os acessórios excedentes ou escolha Mão Cheia.';
  if (antes.secundariaAtiva === false && depois.secundariaAtiva !== false && c.sa.length > tcLimiteAcessorios(depois, true)) return 'Retire os acessórios excedentes ou escolha Pistoleiro.';
  if (tcPontosNativos(c, depois) > C.pontos && tcPontosNativos(c, depois) > tcPontosNativos(c, antes)) return 'A classe ultrapassa os 10 pontos.';
  return '';
}
function tcAlternarExtra(t, campo, id) {
  if (campo === 'tatica' || campo === 'principalAtiva' || campo === 'secundariaAtiva' || campo === 'letal') { t[campo] = t[campo] === false; return; }
  const lista = t[campo], n = lista.indexOf(id); if (n < 0) lista.push(id); else lista.splice(n, 1);
}
function tcCartaoExtra(campo, id, info, c, t) {
  const copia = { vantagens: t.vantagens.slice(), curingas: t.curingas.slice(), tatica: t.tatica, principalAtiva: t.principalAtiva !== false, secundariaAtiva: t.secundariaAtiva !== false, letal: t.letal !== false };
  tcAlternarExtra(copia, campo, id); const erro = tcErroExtras(c, t, copia), ativo = ['tatica', 'principalAtiva', 'secundariaAtiva', 'letal'].includes(campo) ? t[campo] !== false : t[campo].includes(id);
  const icone = campo === 'vantagens' ? `<svg viewBox="0 0 24 24" aria-hidden="true">${TC_ICONES[id]}</svg>` : '';
  return `<button type="button" class="ars-card ars-ksc${erro ? ' lock' : ''}" data-tc-campo="${campo}" data-tc-id="${tcEsc(id)}" aria-selected="${ativo}" title="${tcEsc(erro || info.descricao)}"><span class="ic">${icone}</span>${ativo ? '<span class="ars-on">Equipada</span>' : ''}<span class="n">${tcEsc(info.nome)}</span><span class="m">${tcEsc(erro || info.descricao)}</span></button>`;
}
function tcRenderExtras() {
  const i = ARSUI.cls, c = CLASSES[i], t = tcExtras(i); if (!c || !t) { $('arsList').innerHTML = '<p>Não foi possível ler as vantagens salvas. Seus dados foram preservados.</p>'; $('arsPanel').textContent = ''; return; }
  const itens = (campo, catalogo) => Object.entries(catalogo).map(([id, info]) => tcCartaoExtra(campo, id, info, c, t)).join('');
  $('arsList').innerHTML = `<h4>Vantagens</h4><div class="ars-grid">${itens('vantagens', TIRO_CLASSES_CONFIG.vantagens)}</div><h4>Curingas</h4><div class="ars-grid">${itens('curingas', TIRO_CLASSES_CONFIG.curingas)}</div><h4>Equipamento adicional</h4><div class="ars-grid">${tcCartaoExtra('principalAtiva', 'principal', { nome: 'Arma principal', descricao: 'Inclui a arma principal e seus acessórios.' }, c, t)}${tcCartaoExtra('secundariaAtiva', 'secundaria', { nome: 'Arma secundária', descricao: 'Inclui a pistola e seus acessórios.' }, c, t)}${tcCartaoExtra('letal', 'letal', { nome: 'Equipamento da classe', descricao: 'Inclui a granada ou equipamento escolhido.' }, c, t)}${tcCartaoExtra('tatica', 'tatica', { nome: 'Granada tática', descricao: 'Uma granada de efeito: H no teclado ou botão no tablet.' }, c, t)}</div>`;
  $('arsPanel').innerHTML = `<div class="ars-cols"><div><h4 class="ars-h">Pontos da classe <small>${tcPontosNativos(c, t)} / ${TIRO_CLASSES_CONFIG.pontos}</small></h4><p>Armas, acessórios, equipamento, vantagens e curingas custam um ponto. A faca é grátis.</p><p class="ars-msg" aria-live="polite">${tcEsc(TC_CLASSES.erro)}</p></div><div><p>Você pode equipar duas vantagens; Vantagem Extra libera a terceira. Mudanças valem quando a classe for equipada.</p></div></div>`;
}
{
  // Os cinco espaços ficam disponíveis desde o início, como no pedido de classes.
  CUSTOM_UNLOCK.fill(1);
  const estilo = document.createElement('style');
  estilo.textContent = '#arsTabs{grid-template-columns:repeat(5,minmax(0,1fr))}#tcTatica:hover,#tcVantagemEscolha button:hover{background:#39432d;border-color:#ffb020}@media(max-width:700px){#arsTabs{grid-template-columns:repeat(3,minmax(0,1fr))}}';
  document.head.appendChild(estilo);
  const slots = renderArsSlots;
  renderArsSlots = function () {
    slots(); const t = tcExtras(ARSUI.cls), root = $('arsTabs'); if (!root || !t) return;
    for (const [campo, ativo] of [['p', t.principalAtiva !== false], ['s', t.secundariaAtiva !== false], ['g', t.letal !== false]]) { const sub = root.querySelector('[data-v="' + campo + '"] .ss'); if (sub && !ativo) sub.textContent = 'Não equipada'; }
    const b = document.createElement('button'); b.type = 'button'; b.className = 'ars-slot'; b.dataset.v = 'v'; b.setAttribute('role', 'radio'); b.setAttribute('aria-checked', String(ARSUI.tab === 'v'));
    b.innerHTML = `<span class="sl">Vantagens</span><span class="sv">${t.vantagens.length} selecionada${t.vantagens.length === 1 ? '' : 's'}</span><span class="ss">${tcPontosNativos(CLASSES[ARSUI.cls], t)} / ${TIRO_CLASSES_CONFIG.pontos} pontos</span>`; root.appendChild(b);
  };
  const painel = renderArsPanel;
  renderArsPanel = function () {
    const r = painel(); const t = tcExtras(ARSUI.cls), n = document.querySelector('#arsPanel .ars-h small');
    if (t && n) n.textContent = (ARSUI.tab === 's' ? CLASSES[ARSUI.cls].sa.length : CLASSES[ARSUI.cls].pa.length) + ' / ' + tcLimiteAcessorios(t, ARSUI.tab === 's');
    return r;
  };
  const render = renderArsenal;
  renderArsenal = function (reset = true) {
    if (ARSUI.tab !== 'v') return render(reset);
    if (!classEditable(ARSUI.cls)) return render(reset);
    $('arsSub').textContent = 'Escolha as vantagens e os curingas desta classe.';
    const inp = $('arsName'); if (document.activeElement !== inp) inp.value = CLASSES[ARSUI.cls].name;
    renderArsSlots(); $('arsStage').classList.add('series'); tcRenderExtras();
  };
  const alterar = classToggleAtt;
  classToggleAtt = function (i, which, id) {
    const c = CLASSES[i], t = tcExtras(i), sec = which === 's';
    if (!c || !t || !ATT[id]) return alterar(i, which, id);
    const lista = sec ? c.sa : c.pa; if (lista.includes(id)) return alterar(i, which, id);
    if (!attFits(WEAPONS[sec ? c.secondary : c.primary], id)) return alterar(i, which, id);
    const mesma = lista.some((x) => attGroup(x) === attGroup(id)), acrescimo = mesma ? 0 : 1;
    if (acrescimo && lista.length >= tcLimiteAcessorios(t, sec)) return sec ? 'Use Pistoleiro para um segundo acessório.' : lista.length >= 5 ? 'A arma principal já tem 5 acessórios.' : lista.length >= 4 ? 'Use Arsenal Completo para o quinto acessório.' : 'Use Mão Cheia (4/4) ou Arsenal Completo (5/5) para mais acessórios.';
    if (acrescimo && (sec ? t.secundariaAtiva !== false : t.principalAtiva !== false) && tcPontosNativos(c, t) >= TIRO_CLASSES_CONFIG.pontos) return 'A classe já usa os 10 pontos.';
    return alterar(i, which, id);
  };
  const excluir = classDelete;
  classDelete = function (i) {
    const c = CLASSES[i], t = tcExtras(i);
    if (c && c.custom && c.made && t && !tcSalvarExtras(i, { vantagens: [], curingas: [], tatica: false, principalAtiva: true, secundariaAtiva: true, letal: true })) return;
    return excluir(i);
  };
  const trocarArma = classSetWeapon;
  classSetWeapon = function (i, which, id) {
    const c = CLASSES[i], t = tcExtras(i), base = WEAPONS[id], sec = which === 's';
    if (c && t && base && (base.cat === 'pistol') === sec && c[sec ? 'secondary' : 'primary'] !== id) {
      const atual = c[sec ? 'sa' : 'pa'].length, nova = arsRecall(id).a.length, delta = nova - atual;
      if (delta > 0 && (nova > tcLimiteAcessorios(t, sec) || tcPontosNativos(c, t) + ((sec ? t.secundariaAtiva !== false : t.principalAtiva !== false) ? delta : 0) > TIRO_CLASSES_CONFIG.pontos)) return false;
    }
    return trocarArma(i, which, id);
  };
  document.addEventListener('click', (ev) => {
    const arma = ev.target && ev.target.closest && ev.target.closest('#arsList [data-w]');
    if (arma && ARSUI.tab !== 'v') {
      const c = CLASSES[ARSUI.cls], t = tcExtras(ARSUI.cls), sec = ARSUI.tab === 's', id = arma.dataset.w, base = WEAPONS[id];
      if (c && t && base && (base.cat === 'pistol') === sec && c[sec ? 'secondary' : 'primary'] !== id) {
        const antiga = c[sec ? 'sa' : 'pa'].length, nova = arsRecall(id).a.length, delta = nova - antiga;
        if (delta > 0 && (nova > tcLimiteAcessorios(t, sec) || tcPontosNativos(c, t) + ((sec ? t.secundariaAtiva !== false : t.principalAtiva !== false) ? delta : 0) > TIRO_CLASSES_CONFIG.pontos)) { ev.preventDefault(); ev.stopImmediatePropagation(); arsMsg('A configuração salva desta arma ultrapassa o limite de acessórios ou pontos.'); return; }
      }
    }
    const b = ev.target && ev.target.closest && ev.target.closest('#arsList [data-tc-campo]'); if (!b) return;
    ev.preventDefault(); ev.stopImmediatePropagation(); const i = ARSUI.cls, c = CLASSES[i], t = tcExtras(i); if (!c || !t) return;
    const copia = { vantagens: t.vantagens.slice(), curingas: t.curingas.slice(), tatica: t.tatica, principalAtiva: t.principalAtiva !== false, secundariaAtiva: t.secundariaAtiva !== false, letal: t.letal !== false };
    tcAlternarExtra(copia, b.dataset.tcCampo, b.dataset.tcId); TC_CLASSES.erro = tcErroExtras(c, t, copia);
    if (!TC_CLASSES.erro) tcSalvarExtras(i, copia);
    renderArsenal(false);
  }, true);
}
