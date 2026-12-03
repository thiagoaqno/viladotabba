// Mercadores da Vila — a tela: menu, sala de espera e a partida. O estado vem do servidor (a única fonte de verdade);
// aqui só fica o que estou escolhendo (pedras, carta, patrono, adversário) e o que o painel de contexto mostra.
// As regras (custo, o que dá para comprar) vêm de regras.js, as mesmas do servidor; os pedaços da tela vêm de
// ui/componentes.js, a arte de ui/arte.js e as animações de ui/animacoes.js.
(function () {
  const M = window.Mercadores, A = window.MercArte, U = window.MercUI, AN = window.MercAnim, { $, h, store } = Comum;
  const socket = io("/mercadores"), relogio = Comum.relogio(), morph = window.MercMorph;
  let S = null, ME = null, urlCode = new URLSearchParams(location.search).get("sala"), jogarSozinho = false;
  // o que estou escolhendo
  let pedras = [], carta = null, pat = null, adv = null, grupo = null, devolve = {}, verHist = false;
  // modo: a ação escolhida na barra ("fichas", "comprar", "reservar" ou null); esperando: a jogada foi e o servidor ainda não respondeu
  let modo = null, esperando = false;
  const cfgLocal = Object.assign({ animacoes: true, painel: false }, store.get("mercadores:pref2") || {});
  document.body.classList.toggle("sem-animacao", !cfgLocal.animacoes);

  // ---------- avisos ----------
  let tmToast;
  function toast(msg, tipo = "erro") { const t = $("toast"); t.className = "toast " + tipo; t.innerHTML = `<span class="t-ico">${tipo === "erro" ? "!" : "✦"}</span><span class="t-txt">${h(msg)}</span>`; t.classList.remove("hidden"); t.style.animation = "none"; void t.offsetWidth; t.style.animation = ""; clearTimeout(tmToast); tmToast = setTimeout(() => t.classList.add("hidden"), 3000); }
  async function act(type, extra = {}) {
    return new Promise((res) => socket.emit("act", { type, ...extra }, (r) => { if (!r || !r.ok) { toast((r && r.error) || "Não deu certo."); res(false); } else res(true); }));
  }
  function faixa(texto) { if (AN.parado()) return; const d = document.createElement("div"); d.className = "faixa-turno"; d.textContent = texto; document.body.appendChild(d); setTimeout(() => d.remove(), 1700); }

  // ---------- telas ----------
  function show(id) { for (const s of ["inicio", "sala", "partida"]) $(s).classList.toggle("hidden", s !== id); $("bSair").classList.toggle("hidden", id === "inicio"); $("bHist").classList.toggle("hidden", id !== "partida"); renderTopo(); }
  $("vitrine").innerHTML = M.TODAS.map((c) => U.token(c)).join("");
  const nomeDe = (id) => { const p = S && S.players.find((x) => x.id === id); return p ? p.name : "?"; };
  const idxDe = (id) => (S ? S.players.findIndex((x) => x.id === id) : 0);
  const minhaVez = () => !!(S && S.jogo && ME && ME.id && S.phase === "jogando" && S.jogo.vez === ME.id);
  const eu = () => (S && S.jogo && ME && ME.id ? S.jogo.J[ME.id] : null);

  function renderTopo() {
    const el = $("topoInfo");
    if (!S || !S.jogo || S.phase === "lobby") { morph(el, S && S.phase === "lobby" ? `<span class="rodada">Sala ${h(S.code)}</span>` : ""); return; }
    const G = S.jogo, lider = Math.max(...Object.values(G.J).map((j) => j.pts));
    const meu = minhaVez(), quem = G.vez;
    const txt = S.phase === "fim" ? "Partida encerrada" : meu && esperando ? "Aguardando…" : meu ? (G.escolha ? "Escolha um patrono" : G.devolver ? "Devolva fichas" : "Seu turno") : `Turno de ${h(nomeDe(quem))}`;
    const ico = meu && !esperando ? ICO_PESSOA : ICO_AMPULHETA;
    morph(el, `<span class="rodada">Rodada ${G.rodada || 1}</span><span class="turno ${meu && !esperando ? "meu" : esperando ? "espera" : "outro"}">${ico}${txt}</span>
      <span class="progresso" title="Pontos de quem está na frente"><span>Líder ${lider}/${M.META}</span><span class="trilho"><i style="width:${Math.min(100, (lider / M.META) * 100)}%"></i></span></span>${G.ultimaRodada && S.phase === "jogando" ? `<span class="ultima">Última rodada</span>` : ""}`);
  }

  // ---------- sala de espera ----------
  const seg = (el, ops, atual, attr, dis) => ($(el).innerHTML = ops.map(([v, t]) => `<button class="btn ${String(atual) === String(v) ? "on" : ""}" ${attr}="${v}" ${dis}>${t}</button>`).join(""));
  function renderSala() {
    const isHost = ME && S.host === ME.id, dis = isHost ? "" : "disabled", humanos = S.players.filter((p) => !p.bot);
    $("sCode").textContent = S.code;
    $("sCount").textContent = `(${humanos.length + S.config.robos} de 5)`;
    $("sLista").innerHTML = humanos.map((p) => `<div class="jog-lobby ${ME && p.id === ME.id ? "me" : ""}">${A.avatar(p.name, idxDe(p.id), false, 32)}<b>${h(p.name)}</b>${p.id === S.host ? `<span class="muted" style="font-size:12px">organizador</span>` : ""}<span class="st"><span class="bolinha ${p.online ? "on" : ""}" title="${p.online ? "conectado" : "desconectado"}"></span><span class="pronto-tag ${p.pronto ? "sim" : ""}">${p.pronto ? "pronto" : "esperando"}</span>${isHost && p.id !== ME.id ? `<button class="btn leve" data-kick="${p.id}" aria-label="Tirar ${h(p.name)}" style="min-height:26px;padding:0 6px">✕</button>` : ""}</span></div>`).join("")
      + Array.from({ length: S.config.robos }, (_, i) => `<div class="jog-lobby">${A.avatar("Robô", i + 4, true, 32)}<b>Robô ${i + 1}</b><span class="st"><span class="pronto-tag sim">pronto</span></span></div>`).join("");
    const me = ME && S.players.find((p) => p.id === ME.id);
    $("bPronto").classList.toggle("hidden", !me); if (me) $("bPronto").textContent = me.pronto ? "Não estou pronto" : "Estou pronto";
    seg("cRobos", Array.from({ length: Math.max(1, 6 - humanos.length) }, (_, i) => [i, String(i)]).slice(0, 5), S.config.robos, "data-robos", dis);
    seg("cTempo", [[60, "1 min"], [90, "1,5 min"], [120, "2 min"], [0, "Sem limite"]], S.config.tempo, "data-tempo", dis);
    const total = humanos.length + S.config.robos, prontos = humanos.filter((p) => p.pronto).length;
    $("sResumo").textContent = `${total} jogador${total === 1 ? "" : "es"} · ${prontos}/${humanos.length} pronto${humanos.length === 1 ? "" : "s"} · ${total + 1} patronos na mesa${total === 5 ? " · limite de 8 fichas por pessoa" : ""}`;
    $("sStart").innerHTML = isHost ? `<button class="btn ouro full" id="bStart" ${total < 2 ? "disabled" : ""}>Começar a partida</button>${total < 2 ? `<p class="muted" style="font-size:12px;margin:6px 0 0">Precisa de pelo menos 2: chame alguém ou coloque robôs.</p>` : ""}` : `<p class="muted">Esperando o organizador começar…</p>`;
  }
  const setCfg = (c) => { const cfg = { ...S.config, ...c }; store.set("mercadores:cfg", cfg); act("config", { config: cfg }); };

  // ---------- rede ----------
  $("hName").value = store.get("galera:name") || "";
  if (urlCode) $("hCode").value = urlCode.toUpperCase();
  function enter(r) {
    if (!r.ok) { $("hErr").textContent = r.error; return false; }
    ME = { code: r.code, id: r.id, token: r.token };
    if (r.id) store.set("mercadores:" + r.code, ME);
    history.replaceState(null, "", "/mercadores/?sala=" + r.code);
    return true;
  }
  const nome = () => { const n = $("hName").value.trim(); store.set("galera:name", n); if (!n) { $("hErr").textContent = "Coloque o seu nome."; $("hName").focus(); } return n; };
  $("bCriar").onclick = () => { const n = nome(); if (n) socket.emit("create", { name: n, config: store.get("mercadores:cfg") || {} }, enter); };
  $("bIA").onclick = () => { const n = nome(); if (!n) return; jogarSozinho = true; socket.emit("create", { name: n, config: { robos: 3, tempo: 0 } }, (r) => { if (enter(r)) act("start"); }); };
  $("bEntrar").onclick = () => {
    const n = nome(), code = $("hCode").value.trim().toUpperCase(); if (!n) return;
    if (code.length !== 5) return ($("hErr").textContent = "O código tem 5 letras.");
    const saved = store.get("mercadores:" + code) || {};
    socket.emit("join", { code, name: n, id: saved.id, token: saved.token }, enter);
  };
  $("bAssistir").onclick = () => { const code = $("hCode").value.trim().toUpperCase(); if (code.length !== 5) return ($("hErr").textContent = "Coloque o código da sala."); socket.emit("join", { code, watch: true }, enter); };
  $("bConvite").onclick = async () => { const link = location.origin + "/mercadores/?sala=" + ME.code; try { await navigator.clipboard.writeText(link); toast("Convite copiado! Manda no grupo.", "info"); } catch { prompt("Copie o convite:", link); } };
  $("bPronto").onclick = () => act("pronto");
  socket.on("connect", () => {
    const code = urlCode ? urlCode.toUpperCase() : null, saved = code && store.get("mercadores:" + code);
    if (ME) socket.emit("join", { code: ME.code, watch: !ME.id, id: ME.id, token: ME.token }, () => {});
    else if (saved && saved.id) socket.emit("join", { code, id: saved.id, token: saved.token }, (r) => { if (!enter(r)) show("inicio"); });
    else show("inicio");
  });
  socket.on("disconnect", () => toast("Conexão perdida… tentando voltar.", "info"));
  socket.on("removido", () => { toast("O organizador tirou você da sala."); ME = null; S = null; history.replaceState(null, "", "/mercadores/"); show("inicio"); });
  socket.on("state", (st) => {
    relogio.doEstado(st.now);
    const antes = S; S = st;
    if (st.phase === "lobby") { AN.reiniciar(); fecharJanela("resultado"); show("sala"); renderSala(); return; }
    if (!antes || antes.phase !== "jogando" && st.phase === "jogando") { AN.reiniciar(); limparSel(); fecharJanela("resultado"); }
    show("partida");
    if (!minhaVez()) { pedras = []; carta = null; }
    if (!(st.jogo.devolver && st.jogo.devolver === (ME && ME.id))) devolve = {};
    if (!minhaVez()) { modo = null; fecharJanela("acao"); }
    if (antes && antes.jogo) for (const pid of Object.keys(st.jogo.J)) {
      const novos = st.jogo.J[pid].pat.filter((x) => !(antes.jogo.J[pid] || { pat: [] }).pat.includes(x));
      for (const id of novos) bannerPatrono(id, pid);
    }
    const eraMinha = antes && antes.jogo && ME && antes.jogo.vez === ME.id;
    if (minhaVez() && !eraMinha) faixa(st.jogo.escolha ? "Escolha um patrono" : st.jogo.devolver ? "Devolva fichas" : "Seu turno");
    else if (eraMinha && !minhaVez() && st.phase === "jogando") avisoCentro(`<span class="ac-ico">${ICO_CHECK}</span><b>Turno finalizado</b><small>Aguardando ${h(nomeDe(st.jogo.vez))}…</small>`, 1300);
    desenhar();
    if (st.phase === "fim" && (!antes || antes.phase !== "fim")) setTimeout(mostrarResultado, AN.parado() ? 0 : 900);
  });

  // ---------- desenho da partida ----------
  // dá para pagar (com as fichas e os descontos de agora), seja a vez de quem for: a carta brilha para você
  const podePagarId = (id) => { const j = eu(); return !!(j && S.phase === "jogando" && M.pagamento(j, M.CARTAS[id])); };
  const podeComprarId = (id) => { const j = eu(); return !!(j && minhaVez() && !S.jogo.devolver && !S.jogo.escolha && M.pagamento(j, M.CARTAS[id])); };
  function desenhar() {
    if (!S || !S.jogo) return;
    const G = S.jogo, foto = AN.fotografar(), j = eu(), agora = relogio.agora();
    renderTopo();
    // adversários (todos menos eu; quem assiste vê todos)
    morph($("advs"), S.players.filter((p) => !ME || p.id !== ME.id).map((p) => G.J[p.id] ? U.adversario(p, G.J[p.id], idxDe(p.id), { vez: G.vez === p.id, limite: M.limiteFichas(G) }) : "").join("") || `<p class="muted">Sem adversários.</p>`);
    morph($("nobres"), G.patronos.map((id) => U.nobre(id, j, { sel: pat === id })).join("") || `<p class="muted" style="align-self:center">Os patronos já foram todos.</p>`);
    let m = "";
    for (const nv of [2, 1, 0]) {
      m += `<div class="fileira">${U.monte(nv, G.montes[nv], { sel: carta && carta.monte === nv }).replace('class="monte', `class="monte ${modo === "reservar" && G.montes[nv] ? "alvo" : ""}`)}`;
      m += G.mesa[nv].map((id, i) => id == null ? `<div class="vaga"></div>` : U.carta(id, { classe: `${podePagarId(id) ? "pode" : ""} ${modo === "comprar" && !podeComprarId(id) ? "apagada" : ""} ${modo === "reservar" ? "alvo" : ""} ${carta && carta.de === "mesa" && carta.nv === nv && carta.i === i ? "sel" : ""}`, attrs: `data-nv="${nv}" data-i="${i}"` })).join("") + `</div>`;
    }
    morph($("mercado"), m);
    desenharBarra(G);
    // o meu patrimônio (quem só assiste vê o de quem está jogando)
    const meuP = ME && ME.id ? S.players.find((p) => p.id === ME.id) : S.players.find((p) => p.id === G.vez) || S.players[0];
    morph($("patrimonio"), meuP && G.J[meuP.id] ? U.patrimonio(meuP, G.J[meuP.id], idxDe(meuP.id), { vez: G.vez === meuP.id, limite: M.limiteFichas(G), podeComprar: podePagarId, selRes: carta && carta.de === "res" ? carta.i : null }) : "");
    desenharContexto();
    $("partida").classList.toggle("recolhido", !cfgLocal.painel && !temContexto());
    $("partida").dataset.modo = modo || "";
    $("partida").dataset.cinco = S.players.length === 5 ? "1" : "0";
    AN.animar(foto, G);
    if (ME && G.devolver === ME.id && S.phase === "jogando") dlgDevolver(); else fecharJanela("devolver");
  }
  setInterval(() => { if (S && S.prazo && S.prazo.ate && S.phase === "jogando") { const s = Math.max(0, Math.ceil((S.prazo.ate - relogio.agora()) / 1000)); const t = document.querySelector(".turno"); if (t && s <= 15) t.dataset.tempo = s, t.title = `${s}s restantes`; } }, 500);

  // ---------- barra de ação (debaixo do mercado) ----------
  // À esquerda o que se está fazendo, no meio as pilhas do banco, depois o resumo das fichas (as que você vai pegar ou
  // as que vai gastar na compra) e à direita os botões. Pilhas escolhidas ou que entram no pagamento ganham o ✓.
  const fichasChips = (lista) => lista.map(([c, n]) => `<span class="chip-ficha">${U.token(c)}<b>×${n}</b></span>`).join("");
  function desenharBarra(G) {
    const meu = minhaVez(), livre = meu && !G.devolver && !G.escolha && !esperando, j = eu();
    let esq = "", resumo = "", botoes = "";
    const pilhas = () => M.TODAS.map((c) => U.pilhaBanco(c, G.banco[c], pedras.filter((x) => x === c).length, { livre: c === "o" || (livre && G.banco[c] > 0) || !meu })).join("");
    if (S.phase !== "jogando") esq = "Partida encerrada";
    else if (!meu) esq = `${ICO_AMPULHETA}Turno de ${h(nomeDe(G.vez))}`;
    else if (G.escolha || G.devolver) esq = G.escolha ? "Escolha um patrono" : "Devolva fichas";
    else if (modo === "fichas" || pedras.length) {
      const v = pedras.length ? validar(pedras) : null, alvo = pedras.length === 2 && pedras[0] === pedras[1] ? 2 : Math.min(3, M.CORES.filter((c) => G.banco[c] > 0).length);
      const cont = {}; for (const c of pedras) cont[c] = (cont[c] || 0) + 1;
      esq = `${ICO_FICHAS}Coletar fichas`;
      resumo = `<span class="ba-tit">${pedras.length}/${alvo}</span><span class="chips">${fichasChips(Object.entries(cont))}</span>`;
      botoes = `<button class="btn leve" data-limpa>Cancelar</button><button class="btn ouro" id="bPega" ${v && v.ok ? "" : "disabled"}>Confirmar</button>`;
    } else if (modo === "comprar" || modo === "reservar") {
      esq = modo === "comprar" ? `${ICO_CARTA}Comprar carta` : `${ICO_MARCADOR}Reservar carta`;
      resumo = modo === "reservar" ? `<span class="ba-tit">${j.res.length}/${M.MAX_RES} reservas</span>` : "";
      botoes = `<button class="btn leve" data-limpa>Cancelar</button>`;
    } else {
      // a escolha da ação: três botões, como nas cartas de ação de um jogo de mesa
      const compraveis = G.mesa.flat().filter((id) => id != null && podeComprarId(id)).length + j.res.filter((r) => podeComprarId(r.id)).length;
      botoes = `<div class="acoes-turno">
        <button class="acao" data-modo="fichas" ${M.CORES.some((c) => G.banco[c] > 0) ? "" : "disabled"}>${ICO_FICHAS}<span>Coletar fichas</span></button>
        <button class="acao" data-modo="comprar">${ICO_CARTA}<span>Comprar carta</span>${compraveis ? `<i class="acao-n">${compraveis}</i>` : ""}</button>
        <button class="acao" data-modo="reservar" ${j.res.length < M.MAX_RES ? "" : "disabled"}>${ICO_MARCADOR}<span>Reservar carta</span></button></div>`;
    }
    morph($("baRot"), esq ? `<span class="ba-esq">${esq}</span>` : "");
    morph($("banco"), pilhas());
    morph($("baResumo"), resumo);
    morph($("baBotoes"), botoes);
    $("barra").classList.toggle("ativa", meu);
    $("barra").dataset.modo = modo || (pedras.length ? "fichas" : "");
  }
  const ICO = (d, w = 20) => `<svg viewBox="0 0 24 24" width="${w}" height="${w}" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
  const ICO_PESSOA = ICO('<circle cx="12" cy="8" r="4" fill="currentColor"/><path d="M4 21c0-4.4 3.6-7 8-7s8 2.6 8 7Z" fill="currentColor"/>', 16);
  const ICO_AMPULHETA = ICO('<path d="M6 2h12M6 22h12M7 2c0 5 5 6 5 10s-5 5-5 10M17 2c0 5-5 6-5 10s5 5 5 10"/>', 16);
  const ICO_CARTA = ICO('<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M9 8h6M9 12h6"/>');
  const ICO_MARCADOR = ICO('<path d="M6 3h12v18l-6-4-6 4Z"/>');
  const ICO_CHECK = ICO('<circle cx="12" cy="12" r="10"/><path d="m7.5 12.5 3 3 6-6.5"/>', 40);
  const ICO_CARRINHO = `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="9" cy="20" r="1.4"/><circle cx="18" cy="20" r="1.4"/><path d="M2 3h3l2.7 12.4a2 2 0 0 0 2 1.6h8.6a2 2 0 0 0 2-1.6L22 7H6"/></svg>`;
  const ICO_FICHAS = `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><ellipse cx="9" cy="7" rx="6" ry="2.6"/><path d="M3 7v4c0 1.4 2.7 2.6 6 2.6s6-1.2 6-2.6V7"/><ellipse cx="15" cy="15" rx="6" ry="2.6"/><path d="M9 15v2.4c0 1.4 2.7 2.6 6 2.6s6-1.2 6-2.6V15"/></svg>`;

  // ---------- painel de contexto ----------
  const temContexto = () => !!(pat != null || adv || grupo || verHist || (S.jogo && S.jogo.escolha && S.jogo.escolha.pid === (ME && ME.id)));
  function contexto(titulo, html) { $("ctxTitulo").textContent = titulo; morph($("ctxCorpo"), html); }
  const ICONE_LOG = (t) => (/pegou/.test(t) ? "◆" : /comprou/.test(t) ? "▣" : /reservou/.test(t) ? "▤" : /visitou|patrono/.test(t) ? "♛" : /venceu|👑/.test(t) ? "★" : /devolveu/.test(t) ? "↩" : "·");
  const historico = (n) => `<div class="historico">${S.log.slice(-n).reverse().map((l) => `<div><i>${ICONE_LOG(l.text)}</i><span>${h(l.text.replace(/^[^\p{L}\p{N}]+/u, ""))}</span></div>`).join("")}</div>`;
  function desenharContexto() {
    const G = S.jogo, j = eu(), meu = minhaVez(), fechar = `<button class="btn leve" data-limpa>Fechar</button>`;
    // 1) obrigatórios: escolher patrono, devolver fichas
    if (meu && G.escolha && G.escolha.pid === ME.id) {
      return contexto("Escolha um patrono", `<div class="botoes">${G.escolha.opcoes.map((id) => `<button class="btn" data-escolhe="${id}" style="justify-content:flex-start;gap:10px;min-height:56px">${A.retrato(id, M.PATRONOS[id].nome, 40)}<span>${h(M.PATRONOS[id].nome)}<br><small class="muted">+${M.PATRONOS[id].pts} pontos</small></span></button>`).join("")}</div>`);
    }
    // 4) patrono, adversário, coleção, histórico
    if (pat != null) {
      const p = M.PATRONOS[pat], b = j ? U.bonusDe(j) : null;
      return contexto(p.nome, `<div style="display:flex;gap:12px;align-items:center">${A.retrato(pat, p.nome, 72)}<div><b class="pts">${U.ESTRELA}${p.pts}</b></div></div>
        <table class="tabela-custo"><thead><tr><th>Pedra</th><th>Pede</th>${b ? "<th>Você</th><th>Falta</th>" : ""}</tr></thead><tbody>${M.CORES.filter((c) => p.pede[c]).map((c) => `<tr><td>${A.gema(c, 14)}${U.NOMES[c]}</td><td>${p.pede[c]}</td>${b ? `<td>${b[c]}</td><td class="${b[c] >= p.pede[c] ? "desc" : "falta"}">${b[c] >= p.pede[c] ? "✓" : p.pede[c] - b[c]}</td>` : ""}</tr>`).join("")}</tbody></table>${fechar}`);
    }
    if (adv) {
      const p = S.players.find((x) => x.id === adv), J = G.J[adv]; if (!p || !J) { adv = null; return desenharContexto(); }
      const b = U.bonusDe(J);
      return contexto(p.name, `<div style="display:flex;gap:10px;align-items:center">${A.avatar(p.name, idxDe(p.id), p.bot, 44)}<div><b class="pts">${U.ESTRELA}${J.pts}</b><div class="muted" style="font-size:12px">${J.cartas.length} cartas · ${M.soma(J.f)}/${M.limiteFichas(G)} fichas · ${J.pat.length} patrono${J.pat.length === 1 ? "" : "s"}</div></div></div>
        <table class="tabela-custo"><thead><tr><th>Pedra</th><th>Desconto</th><th>Fichas</th></tr></thead><tbody>${M.TODAS.map((c) => `<tr><td>${A.gema(c, 14)}${U.NOMES[c]}</td><td>${c === "o" ? "—" : b[c]}</td><td>${J.f[c]}</td></tr>`).join("")}</tbody></table>
        <span class="rotulo">Reservas (${J.res.length}/3)</span><div class="slots" style="flex-wrap:wrap">${J.res.map((r) => r.id != null ? `<div class="slot" style="--ch:110px">${U.carta(r.id)}</div>` : `<div class="slot" style="--ch:110px">nível ${U.ROMANO[r.nv]}<br>escondida</div>`).join("") || `<span class="muted">Nenhuma.</span>`}</div>
        ${J.pat.length ? `<span class="rotulo">Patronos</span><div class="dica">${J.pat.map((x) => h(M.PATRONOS[x].nome)).join(", ")}</div>` : ""}
        <span class="rotulo">Cartas compradas</span><div class="slots" style="flex-wrap:wrap">${J.cartas.map((id) => `<div class="slot" style="--ch:96px;border:0">${U.carta(id)}</div>`).join("") || `<span class="muted">Nenhuma.</span>`}</div>${fechar}`);
    }
    if (grupo) {
      const J = j || (S.players[0] && G.J[S.players[0].id]), ids = J ? J.cartas.filter((id) => M.CARTAS[id].cor === grupo) : [];
      return contexto(`Cartas de ${U.NOMES[grupo]}`, `<div class="slots" style="flex-wrap:wrap">${ids.map((id) => `<div class="slot" style="--ch:110px;border:0">${U.carta(id)}</div>`).join("") || `<span class="muted">Nenhuma ainda.</span>`}</div>${fechar}`);
    }
    if (verHist) return contexto("Histórico", historico(40) + fechar);
    // 5) nada escolhido: orientação curta e o que acabou de acontecer
    if (meu) contexto("Histórico", historico(12));
    else if (S.phase === "jogando") contexto(`Turno de ${nomeDe(G.vez)}`, `${G.ultimaRodada ? `<div class="msg ok">Alguém chegou a ${M.META}: esta é a última rodada.</div>` : ""}<span class="rotulo">Agora há pouco</span>${historico(8)}`);
    else contexto("Fim de jogo", `<button class="btn ouro" id="bVerResultado">Ver resultado</button>${historico(8)}`);
  }

  // ---------- pegar pedras: o que vale e por quê ----------
  function validar(sel) {
    const B = S.jogo.banco, disp = M.CORES.filter((c) => B[c] > 0).length;
    if (sel.length === 2 && sel[0] === sel[1]) return B[sel[0]] >= 4 ? { ok: true } : { ok: false, motivo: `São necessárias 4 fichas de ${U.NOMES[sel[0]]} no banco para pegar duas iguais.` };
    if (new Set(sel).size !== sel.length) return { ok: false, motivo: "Pedras repetidas só valem de duas em duas da mesma cor." };
    const alvo = Math.min(3, disp);
    return sel.length === alvo ? { ok: true } : { ok: false, motivo: `Escolha ${alvo - sel.length} cor${alvo - sel.length > 1 ? "es" : ""} diferente${alvo - sel.length > 1 ? "s" : ""} a mais (ou toque de novo numa para pegar 2 dela).` };
  }
  function tocarPedra(c) {
    const G = S.jogo;
    if (c === "o") return toast("O ouro não se pega: ele vem quando você reserva uma carta.");
    if (!minhaVez()) return toast("Aguarde o seu turno.");
    if (G.devolver || G.escolha) return;
    if (!G.banco[c]) return toast(`Acabou ${U.NOMES[c]} no banco.`);
    carta = null; pat = null; adv = null; grupo = null; verHist = false; modo = "fichas";
    const k = pedras.filter((x) => x === c).length;
    if (k === 0) {
      if (pedras.length === 2 && pedras[0] === pedras[1]) pedras = [c];
      else if (pedras.length >= 3) toast("No máximo 3 cores diferentes.");
      else pedras.push(c);
    } else if (k === 1 && pedras.length === 1) {
      if (G.banco[c] >= 4) pedras.push(c); else { toast(`Para pegar 2 de ${U.NOMES[c]}, o banco precisa ter 4 ou mais.`); pedras = []; }
    } else pedras = pedras.filter((x) => x !== c);
    desenhar();
  }
  function limparSel() { pedras = []; carta = null; pat = null; adv = null; grupo = null; verHist = false; modo = null; }
  async function jogar(acao) {
    fecharJanela("acao"); esperando = true; renderTopo();
    const ok = await act("jogada", { acao });
    esperando = false;
    if (ok) { limparSel(); devolve = {}; }
    desenhar();
  }

  // ---------- toques ----------
  document.addEventListener("click", (e) => {
    const t = e.target;
    const b = t.closest("button"); if (b && b.disabled) return;
    // sala
    if (b && b.dataset.robos != null && S) return setCfg({ robos: +b.dataset.robos });
    if (b && b.dataset.tempo != null && S) return setCfg({ tempo: +b.dataset.tempo });
    if (b && b.dataset.kick) return act("kick", { id: b.dataset.kick });
    if (b && b.id === "bStart") return act("start");
    if (!S || !S.jogo || S.phase === "lobby") return;
    const G = S.jogo;
    const ficha = t.closest("[data-ficha]"), cm = t.closest("#mercado .carta[data-nv]"), mt = t.closest("[data-monte]"), rs = t.closest("[data-res]"), nb = t.closest("#nobres [data-pat]"), av = t.closest("[data-adv]"), gr = t.closest("[data-grupo]");
    if (t.closest("[data-escolhe]")) return jogar({ tipo: "patrono", id: +t.closest("[data-escolhe]").dataset.escolhe });
    if (t.closest("[data-dev]")) { const c = t.closest("[data-dev]").dataset.dev, j = eu(), ex = M.soma(j.f) - M.limiteFichas(S.jogo); if (M.soma(devolve) < ex && (devolve[c] || 0) < j.f[c]) devolve[c] = (devolve[c] || 0) + 1; else devolve[c] = 0; return dlgDevolver(); }
    if (t.closest("[data-desdev]")) { const c = t.closest("[data-desdev]").dataset.desdev; devolve[c] = Math.max(0, (devolve[c] || 0) - 1); return dlgDevolver(); }
    if (b && b.id === "bDev") return jogar({ tipo: "devolver", fichas: devolve });
    if (b && b.id === "bDevLimpa") { devolve = {}; return dlgDevolver(); }
    if (ficha) return tocarPedra(ficha.dataset.ficha);
    if (b && b.dataset.modo) { limparSel(); modo = b.dataset.modo; return desenhar(); }
    if (cm) { const ref = { de: "mesa", nv: +cm.dataset.nv, i: +cm.dataset.i }; const m0 = modo; limparSel(); carta = ref; desenhar(); return m0 === "reservar" ? dlgReserva() : dlgCompra(); }
    if (mt) { if (!+G.montes[+mt.dataset.monte]) return toast("Não há mais cartas neste monte."); limparSel(); carta = { monte: +mt.dataset.monte }; desenhar(); return dlgReserva(); }
    if (rs && t.closest("#patrimonio")) { limparSel(); carta = { de: "res", i: +rs.dataset.res }; desenhar(); return dlgCompra(); }
    if (nb) { const id = +nb.dataset.pat; limparSel(); pat = id; return desenhar(); }
    if (av) { limparSel(); adv = av.dataset.adv; return desenhar(); }
    if (gr) { limparSel(); grupo = gr.dataset.grupo; return desenhar(); }
    if (b && b.id === "bPega") return jogar({ tipo: "pedras", cores: pedras });
    if (b && b.id === "bCompra") return jogar(carta.de === "res" ? { tipo: "comprar", de: "res", i: carta.i } : { tipo: "comprar", de: "mesa", nv: carta.nv, i: carta.i });
    if (b && b.id === "bReserva") return jogar(carta.monte != null ? { tipo: "reservar", nv: carta.monte, i: -1 } : { tipo: "reservar", nv: carta.nv, i: carta.i });
    if (b && b.id === "bVerResultado") return mostrarResultado();
    if (b && b.hasAttribute("data-limpa")) { limparSel(); fecharJanela("acao"); return desenhar(); }
  });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") { const jj = $("janela").firstElementChild; if (jj && jj.dataset.fixa) return; if (jj) return fecharJanela(); if (S && S.jogo) { limparSel(); desenhar(); } } });
  $("bRecolher").onclick = () => { if (matchMedia("(max-width:1100px)").matches) return $("ctx").classList.toggle("aberto"); cfgLocal.painel = !cfgLocal.painel; store.set("mercadores:pref2", cfgLocal); if (!cfgLocal.painel) limparSel(); desenhar(); };
  $("bHist").onclick = () => { limparSel(); verHist = true; cfgLocal.painel = true; $("ctx").classList.add("aberto"); desenhar(); };
  $("bRegras").onclick = () => janela("regras", regrasHTML());
  $("bTutorial").onclick = () => janela("regras", regrasHTML());
  $("bConfig").onclick = () => janela("config", `<h2>Configurações</h2>
    <label class="check"><input type="checkbox" id="cfAnim" ${cfgLocal.animacoes ? "checked" : ""}> Animações (fichas e cartas voando)</label>
    <label class="check"><input type="checkbox" id="cfPainel" ${cfgLocal.painel ? "checked" : ""}> Painel lateral sempre aberto</label>
    <p class="muted" style="font-size:12.5px">Se o seu sistema pede menos movimento, as animações já ficam desligadas.</p><button class="btn ouro" data-fecha>Pronto</button>`);
  document.addEventListener("change", (e) => {
    if (e.target.id === "cfAnim") { cfgLocal.animacoes = e.target.checked; document.body.classList.toggle("sem-animacao", !cfgLocal.animacoes); }
    if (e.target.id === "cfPainel") { cfgLocal.painel = e.target.checked; if (S && S.jogo) desenhar(); }
    store.set("mercadores:pref2", cfgLocal);
  });
  $("bSair").onclick = () => { if (S && S.phase === "jogando" && !confirm("Sair da partida? Você pode voltar pelo mesmo link.")) return; location.href = "/mercadores/"; };

  // ---------- janelas ----------
  function janela(tipo, html, { fixa = false } = {}) { const atual = $("janela").firstElementChild; if (atual && atual.dataset.janela === tipo && fixa) { morph(atual.querySelector(".caixa"), html); return; } // a mesma janela fixa (devolução) só atualiza, sem piscar
    $("janela").innerHTML = `<div class="janela" data-janela="${tipo}" ${fixa ? 'data-fixa="1"' : ""} role="dialog" aria-modal="true"><div class="caixa">${fixa ? "" : '<button class="icone fechar" data-fecha aria-label="Fechar">✕</button>'}${html}</div></div>`; const f = $("janela").querySelector("button"); f && f.focus(); }
  function fecharJanela(tipo) { const j = $("janela").firstElementChild; if (j && (!tipo || j.dataset.janela === tipo)) $("janela").innerHTML = ""; }
  $("janela").addEventListener("click", (e) => { if (e.target.closest("[data-fecha]") || (e.target.classList.contains("janela") && !e.target.dataset.fixa)) { const era = $("janela").firstElementChild && $("janela").firstElementChild.dataset.janela; fecharJanela(); if (era === "acao") { carta = null; desenhar(); } } });
  const regrasHTML = () => window.MercManual.html();

  // ---------- janelas de ação: compra (detalhe da carta) e reserva ----------
  const custoChips = (custo) => M.CORES.filter((c) => custo[c]).map((c) => `<span class="dc">${A.gema(c, 20)}<b>${custo[c]}</b></span>`).join("");
  function idDaRef(ref) { const G = S.jogo, j = eu(); return ref.de === "res" ? j && j.res[ref.i] && j.res[ref.i].id : ref.monte != null ? null : G.mesa[ref.nv][ref.i]; }
  function dlgCompra() {
    const id = idDaRef(carta); if (id == null) return;
    const c = M.CARTAS[id], a = A.arteDe(c), j = eu(), meu = minhaVez(), G = S.jogo;
    let pagar = "";
    if (j) {
      const k = M.custoEfetivo(j, c), usa = {};
      for (const l of k.linhas) if (l.usa) usa[l.c] = l.usa;
      if (k.ouro) usa.o = k.ouro;
      const desc = k.linhas.filter((l) => l.desc).map((l) => `<span class="dc">${A.gema(l.c, 20)}<b>−${l.desc}</b></span>`).join("");
      pagar = (desc ? `<div class="dl"><span>Desconto</span><span class="dcs ok">${desc}</span></div>` : "")
        + (k.pode ? `<div class="dl"><span>Você paga</span><span class="dcs">${Object.entries(usa).map(([cc, n]) => `<span class="dc">${A.gema(cc, 20)}<b>${n}</b></span>`).join("") || '<span class="muted">nada</span>'}</span></div>`
          : `<div class="dl falta"><span>Faltam</span><span class="dcs">${k.linhas.filter((l) => l.falta).map((l) => `<span class="dc">${A.gema(l.c, 20)}<b>${l.falta}</b></span>`).join("")}</span></div>`);
    }
    const pode = podeComprarId(id), daMesa = carta.de === "mesa", reservavel = daMesa && j && j.res.length < M.MAX_RES;
    janela("acao", `<div class="dlg"><div class="dlg-arte"><img src="${a.src}" alt=""><span class="dlg-pts">${c.pts || ""}</span><span class="dlg-gema">${A.gema(c.cor, 34)}</span></div>
      <div class="dlg-info"><span class="dlg-sup">${carta.de === "res" ? "Carta reservada" : "Nível " + U.ROMANO[c.nv]}</span><h2>${h(a.nome)}</h2>
        <div class="dl"><span>Custo</span><span class="dcs">${custoChips(c.custo)}</span></div>
        <div class="dl"><span>Bônus</span><span class="dcs"><span class="dc">${A.gema(c.cor, 20)}<b>+1</b></span></span></div>
        ${c.pts ? `<div class="dl"><span>Prestígio</span><span class="dcs"><b class="pts">${U.ESTRELA}${c.pts}</b></span></div>` : ""}${pagar}</div></div>
      <div class="dlg-botoes">${meu ? `<button class="btn" data-fecha>Cancelar</button>${daMesa ? `<button class="btn" id="bReservaDlg" ${reservavel ? "" : "disabled"}>Reservar</button>` : ""}<button class="btn ouro" id="bCompra" ${pode ? "" : "disabled"}>Comprar</button>` : `<span class="muted">Turno de ${h(nomeDe(G.vez))}</span><button class="btn" data-fecha>Fechar</button>`}</div>`);
  }
  function dlgReserva() {
    const j = eu(), G = S.jogo, meu = minhaVez(), id = idDaRef(carta), cheio = j && j.res.length >= M.MAX_RES;
    const arte = id != null ? `<img src="${A.arteDe(M.CARTAS[id]).src}" alt="">` : `<span class="monte nv${carta.monte}">${A.verso(carta.monte)}</span>`;
    janela("acao", `<div class="dlg"><div class="dlg-arte ${id == null ? "costas" : ""}">${arte}</div><div class="dlg-info"><span class="dlg-sup">${id == null ? "Topo do monte " + U.ROMANO[carta.monte] : "Nível " + U.ROMANO[M.CARTAS[id].nv]}</span><h2>Reservar carta?</h2>
      <p class="muted">${cheio ? "Você já tem 3 cartas reservadas." : "A carta vai para as suas reservas."}</p>${G.banco.o && !cheio ? `<div class="dl"><span>Você ganha</span><span class="dcs"><span class="dc">${A.gema("o", 20)}<b>+1</b></span></span></div>` : ""}</div></div>
      <div class="dlg-botoes">${meu ? `<button class="btn" data-fecha>Cancelar</button><button class="btn ouro" id="bReserva" ${cheio ? "disabled" : ""}>Reservar</button>` : `<button class="btn" data-fecha>Fechar</button>`}</div>`);
  }
  document.addEventListener("click", (e) => { if (e.target.closest("#bReservaDlg")) { dlgReserva(); } });

  // ---------- devolução obrigatória: passou do limite no fim da jogada, escolhe o que volta ao banco ----------
  // O limite vale no fim do turno: dá para pegar 3 tendo 8 e devolver qualquer ficha (até uma das novas ou o ouro).
  // O próximo jogador só começa depois daqui (o servidor segura a vez).
  function dlgDevolver() {
    const j = eu(), G = S && S.jogo; if (!j || !G) return;
    const total = M.soma(j.f), excesso = total - M.limiteFichas(G), dado = M.soma(devolve), depois = total - dado;
    const itens = M.TODAS.filter((c) => j.f[c]).map((c) => `<div class="dv-item ${devolve[c] ? "on" : ""}"><button data-dev="${c}" aria-label="Devolver uma de ${U.NOMES[c]}">${U.token(c)}<b>${j.f[c] - (devolve[c] || 0)}</b></button>${devolve[c] ? `<button class="dv-menos" data-desdev="${c}" aria-label="Ficar com uma de ${U.NOMES[c]}">−${devolve[c]}</button>` : ""}</div>`).join("");
    janela("devolver", `<div class="dv"><span class="dlg-sup">Limite de fichas excedido</span><h2>Selecione ${excesso === 1 ? "uma ficha" : excesso + " fichas"} para devolver ao banco</h2>
      <div class="dv-total ${depois > M.limiteFichas(G) ? "acima" : "ok"}"><b>${depois}</b>/${M.limiteFichas(G)}</div>
      <div class="dv-falta">Devolver: <b>${Math.max(0, excesso - dado)}</b> ficha${excesso - dado === 1 ? "" : "s"}</div>
      <div class="dv-lista">${itens}</div>
      <div class="dlg-botoes"><button class="btn leve" id="bDevLimpa" ${dado ? "" : "disabled"}>Recomeçar</button><button class="btn ouro" id="bDev" ${dado === excesso ? "" : "disabled"}>Confirmar devolução</button></div></div>`, { fixa: true });
  }

  // ---------- avisos no meio da tela ----------
  function avisoCentro(html, ms = 1400) {
    if (AN.parado()) return;
    const d = document.createElement("div"); d.className = "aviso-centro"; d.innerHTML = html; document.body.appendChild(d);
    setTimeout(() => d.classList.add("sai"), ms); setTimeout(() => d.remove(), ms + 400);
  }
  function bannerPatrono(id, pid) {
    const p = M.PATRONOS[id], meu = ME && pid === ME.id;
    const d = document.createElement("div"); d.className = "banner-patrono";
    d.innerHTML = `${A.retrato(id, p.nome, 64)}<div><b>${meu ? "Patrono conquistado!" : h(nomeDe(pid)) + " recebeu um patrono"}</b><small>${h(p.nome)} · +${p.pts} pontos</small></div>`;
    document.body.appendChild(d); setTimeout(() => d.classList.add("sai"), 2600); setTimeout(() => d.remove(), 3100);
  }
  function mostrarResultado() {
    const G = S.jogo, f = G.fim; if (!f) return;
    const isHost = ME && S.host === ME.id, venci = ME && f.vencedor === ME.id;
    const linhas = f.rank.map((id, k) => { const p = S.players.find((x) => x.id === id) || { name: "?", bot: false }, J = G.J[id]; return `<div class="linha-rank ${k === 0 ? "v" : ""}" style="animation-delay:${k * 90}ms"><span class="pos">${k + 1}º</span>${A.avatar(p.name, idxDe(id), p.bot, 36)}<b>${h(p.name)}</b><span class="est"><b>${J.cartas.length}</b>cartas</span><span class="est"><b>${J.pat.length}</b>patronos</span><span class="est"><b style="color:var(--gold)">${J.pts}</b>pontos</span></div>`; }).join("");
    const todas = Object.values(G.J), compras = todas.reduce((s, j) => s + j.cartas.length, 0);
    const coroa = `<svg viewBox="0 0 64 48" width="92" height="69" aria-hidden="true"><path d="M8 38 4 12l14 12 14-20 14 20 14-12-4 26Z" fill="none" stroke="#D4AF67" stroke-width="2.5" stroke-linejoin="round"/><path d="M8 44h48" stroke="#D4AF67" stroke-width="3"/><circle cx="32" cy="4" r="2.5" fill="#D4AF67"/><circle cx="4" cy="12" r="2" fill="#D4AF67"/><circle cx="60" cy="12" r="2" fill="#D4AF67"/></svg>`;
    janela("resultado", `<div class="vitoria">${coroa}<h2>${venci ? "Vitória" : "Fim de partida"}</h2><p>${venci ? "O mercado é seu." : h(nomeDe(f.vencedor)) + " venceu com " + G.J[f.vencedor].pts + " pontos."}</p>
      <div class="vit-botoes"><button class="btn ouro" id="bVerPontos">Ver pontuação</button><button class="btn" onclick="location.href='/mercadores/'">Voltar ao menu</button></div></div>
      <div class="pontuacao hidden" id="pontuacao"><div class="ranking">${linhas}</div>
      <div class="stats"><span>Rodadas: <b>${G.rodada || 1}</b></span><span>Cartas compradas: <b>${compras}</b></span><span>Patronos: <b>${todas.reduce((s, j) => s + j.pat.length, 0)}</b></span></div>
      <div style="display:flex;gap:8px;flex-wrap:wrap;justify-content:center">${isHost ? `<button class="btn ouro" id="bDeNovo">Jogar de novo</button><button class="btn" id="bSala">Voltar para a sala</button>` : ""}<button class="btn leve" data-fecha>Ver a mesa</button></div></div>`);
    if (venci && !AN.parado()) Comum.confetti(["#D4AF67", "#3478D4", "#27965E", "#C43C45", "#E2E8F0"]);
    $("bVerPontos").onclick = () => { $("pontuacao").classList.toggle("hidden"); };
    const dn = $("bDeNovo"), sl = $("bSala");
    if (dn) dn.onclick = () => act("start");
    if (sl) sl.onclick = () => act("lobby");
  }
  if (!urlCode) show("inicio");
})();
