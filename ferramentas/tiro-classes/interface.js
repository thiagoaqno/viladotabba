/* Tela de classes: uma alteração inválida é recusada sem descartar outra. */
const TC_CLASSES = { dados: null, aberta: false, indice: 0, erro: '', raiz: null, botao: null };
const tcEsc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
function tcCarregar() {
  try { TC_CLASSES.dados = tcEstadoLer(localStorage.getItem(TIRO_CLASSES_CHAVE)); } catch (_) { TC_CLASSES.dados = null; }
  if (TC_CLASSES.dados) TC_CLASSES.indice = TC_CLASSES.dados.selecionada;
}
function tcSalvar() {
  try { localStorage.setItem(TIRO_CLASSES_CHAVE, JSON.stringify(TC_CLASSES.dados)); return true; }
  catch (_) { TC_CLASSES.erro = 'Não foi possível salvar as classes neste aparelho.'; return false; }
}
function tcMudar(fn) {
  const estado = TC_CLASSES.dados; if (!estado) return;
  const anterior = estado.classes[TC_CLASSES.indice], proxima = JSON.parse(JSON.stringify(anterior));
  fn(proxima);
  const erro = tcErroClasse(proxima);
  if (erro) TC_CLASSES.erro = erro;
  else { estado.classes[TC_CLASSES.indice] = proxima; TC_CLASSES.erro = ''; if (!tcSalvar()) estado.classes[TC_CLASSES.indice] = anterior; }
  tcDesenhar();
}
function tcAlternar(c, campo, id) {
  const lista = c[campo], i = lista.indexOf(id);
  if (i >= 0) lista.splice(i, 1); else lista.push(id);
}
function tcNomeArma(id) {
  const nomes = { trinca: 'M16A4', vespa: 'MAC-10', bacamarte: 'Coach Gun', muralha: 'M249', hk416: 'HK416', g36: 'G36', python: 'Python .357' };
  return WEAPONS[id] ? WEAPONS[id].name : nomes[id] || id;
}
function tcBotaoItem(campo, id, d, ativa) {
  const atual = TC_CLASSES.dados.classes[TC_CLASSES.indice], tentativa = JSON.parse(JSON.stringify(atual));
  tcAlternar(tentativa, campo, id); const erro = tcErroClasse(tentativa);
  return `<button type="button" class="tc-item${ativa ? ' escolhida' : ''}${erro ? ' impedida' : ''}" data-campo="${campo}" data-id="${tcEsc(id)}" title="${tcEsc(erro || d.descricao || '')}" aria-pressed="${ativa}"><b>${tcEsc(d.nome)}</b><small>${tcEsc(erro || d.descricao || '')}</small></button>`;
}
function tcLista(campo, catalogo) {
  const c = TC_CLASSES.dados.classes[TC_CLASSES.indice];
  return Object.entries(catalogo).map(([id, d]) => tcBotaoItem(campo, id, d, c[campo].includes(id))).join('');
}
function tcArma(campo, rotulo, secundaria) {
  const c = TC_CLASSES.dados.classes[TC_CLASSES.indice], escolhida = c[campo];
  const opcoes = Object.entries(TIRO_CLASSES_CONFIG.armas).filter(([, tipo]) => (tipo === 'pistol') === secundaria);
  return `<label class="tc-arma">${rotulo}<select data-arma="${campo}"><option value="">Nenhuma</option>${opcoes.map(([id]) => `<option value="${tcEsc(id)}"${id === escolhida ? ' selected' : ''}>${tcEsc(tcNomeArma(id))}</option>`).join('')}</select></label>`;
}
function tcDesenhar() {
  const raiz = TC_CLASSES.raiz; if (!raiz || !TC_CLASSES.aberta) return;
  if (!TC_CLASSES.dados) { raiz.querySelector('.tc-corpo').innerHTML = '<h2>Classes</h2><p>Não foi possível ler as classes salvas. Seus dados foram preservados.</p><button type="button" data-fechar>Fechar</button>'; return; }
  const e = TC_CLASSES.dados, c = e.classes[TC_CLASSES.indice], cat = TIRO_CLASSES_CONFIG.acessorios;
  const aptos = (id) => Object.fromEntries(Object.entries(cat).filter(([acessorio]) => id && TIRO_CLASSES_CONFIG.compatibilidade[id].includes(acessorio)));
  raiz.querySelector('.tc-corpo').innerHTML = `<div class="tc-topo"><h2>Classes</h2><button type="button" data-fechar aria-label="Fechar">✕</button></div>
    <nav class="tc-abas">${e.classes.map((v, i) => `<button type="button" data-classe="${i}" class="${i === TC_CLASSES.indice ? 'escolhida' : ''}">${tcEsc(v.nome)}</button>`).join('')}</nav>
    <label>Nome <input data-nome maxlength="${TIRO_CLASSES_CONFIG.limiteNome}" value="${tcEsc(c.nome)}"></label>
    <p class="tc-pontos"><b>${tcPontos(c)}/${TIRO_CLASSES_CONFIG.pontos}</b> pontos · a faca é grátis</p>
    <div class="tc-colunas"><section>${tcArma('principal', 'Arma principal', false)}<h3>Acessórios da principal</h3><div class="tc-grade">${tcLista('acessoriosPrincipal', aptos(c.principal))}</div></section>
    <section>${tcArma('secundaria', 'Arma secundária', true)}<h3>Acessórios da secundária</h3><div class="tc-grade">${tcLista('acessoriosSecundaria', aptos(c.secundaria))}</div></section></div>
    <h3>Vantagens</h3><div class="tc-grade">${tcLista('vantagens', TIRO_CLASSES_CONFIG.vantagens)}</div>
    <h3>Curingas</h3><div class="tc-grade">${tcLista('curingas', TIRO_CLASSES_CONFIG.curingas)}</div>
    <h3>Equipamentos</h3><div class="tc-grade"><button type="button" data-equip="letal" class="tc-item${c.letal ? ' escolhida' : ''}">Granada letal <small>1 ponto</small></button><button type="button" data-equip="tatica" class="tc-item${c.tatica ? ' escolhida' : ''}">Granada tática <small>1 ponto</small></button></div>
    <p class="tc-erro" role="status">${tcEsc(TC_CLASSES.erro)}</p><button type="button" class="tc-usar" data-usar>${e.selecionada === TC_CLASSES.indice && tcFonte() === 'codex' ? 'Classe selecionada' : 'Selecionar esta classe'}</button>
    <p class="tc-nota">A escolha entra no próximo renascimento. Escolher uma classe na tela do jogo (Entrar em campo / Equipar agora) volta para aquela classe. Granada tática: H no teclado ou botão na tela.</p>`;
}
function tcAbrir() { TC_CLASSES.aberta = true; TC_CLASSES.erro = ''; TC_CLASSES.raiz.style.display = 'flex'; tcDesenhar(); }
function tcFechar() { TC_CLASSES.aberta = false; TC_CLASSES.raiz.style.display = 'none'; }
function tcMontarTela() {
  if (TC_CLASSES.raiz) return;
  tcCarregar();
  const estilo = document.createElement('style'); estilo.textContent = `
    #tcBotao{position:fixed;left:14px;bottom:60px;z-index:2147482999;font:700 14px system-ui;padding:9px 14px;border-radius:999px;border:1px solid #ffb02088;background:#0f1114e6;color:#fff;cursor:pointer}
    #tcBotao:hover,#tcTatica:hover,#tcVantagemEscolha button:hover{background:#39432d;border-color:#ffb020}#tcTela{position:fixed;inset:0;display:none;align-items:center;justify-content:center;z-index:2147483002;background:#000b;color:#f1f2f4;font:14px/1.4 system-ui}
    #tcTela .tc-corpo{box-sizing:border-box;width:min(900px,96vw);max-height:92vh;overflow:auto;padding:20px;background:#181b20;border:1px solid #454a53;border-top:3px solid #ffb020;border-radius:10px;box-shadow:0 10px 40px #000a}
    #tcTela .tc-topo{display:flex;justify-content:space-between;align-items:center}#tcTela h2,#tcTela h3{margin:8px 0}#tcTela h3{font-size:14px;color:#ffd071}#tcTela button,#tcTela select,#tcTela input{font:inherit;color:#fff;background:#262b33;border:1px solid #49515b;border-radius:6px;padding:8px}
    #tcTela button,#tcTela select{cursor:pointer}#tcTela button:hover,#tcTela select:hover{border-color:#ffb020;background:#343b45}#tcTela .escolhida{border-color:#ffb020;background:#564019}#tcTela .impedida{opacity:.55}#tcTela .tc-abas{display:flex;gap:6px;flex-wrap:wrap;margin:8px 0}#tcTela .tc-grade{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:6px}
    #tcTela .tc-item{text-align:left;min-height:55px}#tcTela small{display:block;color:#c3c8cf;font-size:11px}#tcTela .tc-colunas{display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:16px}#tcTela .tc-arma{display:flex;gap:8px;align-items:center}#tcTela .tc-pontos b{color:#ffbf3d}#tcTela .tc-erro{min-height:1.4em;color:#ff8585}#tcTela .tc-usar{background:#d68d14;color:#201404;font-weight:800}#tcTela .tc-nota{color:#b9bfc9}`;
  document.head.appendChild(estilo);
  const botao = document.createElement('button'); botao.id = 'tcBotao'; botao.type = 'button'; botao.textContent = 'Classes'; botao.onclick = tcAbrir;
  const raiz = document.createElement('div'); raiz.id = 'tcTela'; raiz.innerHTML = '<div class="tc-corpo"></div>'; raiz.addEventListener('click', (ev) => {
    if (ev.target === raiz) { tcFechar(); return; }
    const b = ev.target.closest('button'); if (!b) return;
    if (b.hasAttribute('data-fechar')) return tcFechar();
    if (!TC_CLASSES.dados) return;
    if (b.hasAttribute('data-classe')) { TC_CLASSES.indice = +b.dataset.classe; TC_CLASSES.erro = ''; tcDesenhar(); }
    else if (b.hasAttribute('data-usar')) { const anterior = TC_CLASSES.dados.selecionada; TC_CLASSES.dados.selecionada = TC_CLASSES.indice; if (!tcSalvar()) TC_CLASSES.dados.selecionada = anterior; else tcFonteMarca('codex'); tcDesenhar(); }
    else if (b.dataset.campo) tcMudar((c) => tcAlternar(c, b.dataset.campo, b.dataset.id));
    else if (b.dataset.equip) tcMudar((c) => { c[b.dataset.equip] = !c[b.dataset.equip]; });
  });
  raiz.addEventListener('change', (ev) => { if (ev.target.matches('[data-nome]')) { const nome = ev.target.value.replace(/[\u0000-\u001f<>]/g, '').trim(); tcMudar((c) => { c.nome = nome; }); } else if (ev.target.dataset.arma) { const campo = ev.target.dataset.arma, valor = ev.target.value || null; tcMudar((c) => { c[campo] = valor; }); } });
  for (const tipo of ['keydown', 'keyup', 'keypress']) raiz.addEventListener(tipo, (ev) => { ev.stopPropagation(); if (tipo === 'keydown' && ev.key === 'Escape') tcFechar(); });
  document.body.append(botao, raiz); TC_CLASSES.botao = botao; TC_CLASSES.raiz = raiz;
  setInterval(() => { const menu = MATCH.state === 'menu', morto = (MATCH.state === 'playing' || MATCH.state === 'killcam') && PL.ent && !PL.ent.alive; botao.style.display = menu || morto ? '' : 'none'; if (!menu && !morto && TC_CLASSES.aberta) tcFechar(); }, 350);
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', tcMontarTela); else tcMontarTela();
