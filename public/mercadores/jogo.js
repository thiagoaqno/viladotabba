// Mercadores da Vila — a tela: menu, sala de espera e a partida. O estado vem do servidor (a única fonte de verdade);
// aqui só fica o que estou escolhendo (pedras, carta, patrono, adversário) e o que o painel de contexto mostra.
// As regras (custo, o que dá para comprar) vêm de regras.js, as mesmas do servidor; os pedaços da tela vêm de
// ui/componentes.js, a arte de ui/arte.js e as animações de ui/animacoes.js.
(function () {
  const M = window.Mercadores, A = window.MercArte, U = window.MercUI, AN = window.MercAnim, { $, h, store } = Comum;
  const socket = io("/mercadores"), relogio = Comum.relogio();
  let S = null, ME = null, urlCode = new URLSearchParams(location.search).get("sala"), jogarSozinho = false;
  // o que estou escolhendo
  let pedras = [], carta = null, pat = null, adv = null, grupo = null, devolve = {}, verHist = false;
  const cfgLocal = Object.assign({ animacoes: true, painel: true }, store.get("mercadores:pref") || {});
  document.body.classList.toggle("sem-animacao", !cfgLocal.animacoes);

  // ---------- avisos ----------
  let tmToast;
  function toast(msg) { const t = $("toast"); t.textContent = msg; t.classList.remove("hidden"); clearTimeout(tmToast); tmToast = setTimeout(() => t.classList.add("hidden"), 3000); }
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
    if (!S || !S.jogo || S.phase === "lobby") { el.innerHTML = S && S.phase === "lobby" ? `<span class="rodada">Sala ${h(S.code)}</span>` : ""; return; }
    const G = S.jogo, lider = Math.max(...Object.values(G.J).map((j) => j.pts));
    const meu = minhaVez(), quem = G.vez;
    const txt = S.phase === "fim" ? "Partida encerrada" : meu ? (G.escolha ? "Escolha um patrono" : G.devolver ? "Devolva fichas" : "Seu turno") : `Turno de ${h(nomeDe(quem))}`;
    el.innerHTML = `<span class="rodada">Rodada ${G.rodada || 1}</span><span class="turno ${meu ? "meu" : ""}"><span class="ponto"></span>${txt}</span>
      <span class="progresso" title="Pontos de quem está na frente"><span>Líder ${lider}/${M.META}</span><span class="trilho"><i style="width:${Math.min(100, (lider / M.META) * 100)}%"></i></span></span>${G.ultimaRodada && S.phase === "jogando" ? `<span class="ultima">Última rodada</span>` : ""}`;
  }

  // ---------- sala de espera ----------
  const seg = (el, ops, atual, attr, dis) => ($(el).innerHTML = ops.map(([v, t]) => `<button class="btn ${String(atual) === String(v) ? "on" : ""}" ${attr}="${v}" ${dis}>${t}</button>`).join(""));
  function renderSala() {
    const isHost = ME && S.host === ME.id, dis = isHost ? "" : "disabled", humanos = S.players.filter((p) => !p.bot);
    $("sCode").textContent = S.code;
    $("sCount").textContent = `(${humanos.length + S.config.robos} de 4)`;
    $("sLista").innerHTML = humanos.map((p) => `<div class="jog-lobby ${ME && p.id === ME.id ? "me" : ""}">${A.avatar(p.name, idxDe(p.id), false, 32)}<b>${h(p.name)}</b>${p.id === S.host ? `<span class="muted" style="font-size:12px">organizador</span>` : ""}<span class="st"><span class="bolinha ${p.online ? "on" : ""}" title="${p.online ? "conectado" : "desconectado"}"></span><span class="pronto-tag ${p.pronto ? "sim" : ""}">${p.pronto ? "pronto" : "esperando"}</span>${isHost && p.id !== ME.id ? `<button class="btn leve" data-kick="${p.id}" aria-label="Tirar ${h(p.name)}" style="min-height:26px;padding:0 6px">✕</button>` : ""}</span></div>`).join("")
      + Array.from({ length: S.config.robos }, (_, i) => `<div class="jog-lobby">${A.avatar("Robô", i + 4, true, 32)}<b>Robô ${i + 1}</b><span class="st"><span class="pronto-tag sim">pronto</span></span></div>`).join("");
    const me = ME && S.players.find((p) => p.id === ME.id);
    $("bPronto").classList.toggle("hidden", !me); if (me) $("bPronto").textContent = me.pronto ? "Não estou pronto" : "Estou pronto";
    seg("cRobos", Array.from({ length: Math.max(1, 5 - humanos.length) }, (_, i) => [i, String(i)]).slice(0, 4), S.config.robos, "data-robos", dis);
    seg("cTempo", [[60, "1 min"], [90, "1,5 min"], [120, "2 min"], [0, "Sem limite"]], S.config.tempo, "data-tempo", dis);
    const total = humanos.length + S.config.robos, prontos = humanos.filter((p) => p.pronto).length;
    $("sResumo").textContent = `${total} jogador${total === 1 ? "" : "es"} · ${prontos}/${humanos.length} pronto${humanos.length === 1 ? "" : "s"} · ${total + 1} patronos na mesa`;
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
  $("bConvite").onclick = async () => { const link = location.origin + "/mercadores/?sala=" + ME.code; try { await navigator.clipboard.writeText(link); toast("Convite copiado! Manda no grupo."); } catch { prompt("Copie o convite:", link); } };
  $("bPronto").onclick = () => act("pronto");
  socket.on("connect", () => {
    const code = urlCode ? urlCode.toUpperCase() : null, saved = code && store.get("mercadores:" + code);
    if (ME) socket.emit("join", { code: ME.code, watch: !ME.id, id: ME.id, token: ME.token }, () => {});
    else if (saved && saved.id) socket.emit("join", { code, id: saved.id, token: saved.token }, (r) => { if (!enter(r)) show("inicio"); });
    else show("inicio");
  });
  socket.on("disconnect", () => toast("Conexão perdida… tentando voltar."));
  socket.on("removido", () => { toast("O organizador tirou você da sala."); ME = null; S = null; history.replaceState(null, "", "/mercadores/"); show("inicio"); });
  socket.on("state", (st) => {
    relogio.doEstado(st.now);
    const antes = S; S = st;
    if (st.phase === "lobby") { AN.reiniciar(); fecharJanela("resultado"); show("sala"); renderSala(); return; }
    if (!antes || antes.phase !== "jogando" && st.phase === "jogando") { AN.reiniciar(); limparSel(); fecharJanela("resultado"); }
    show("partida");
    if (!minhaVez()) { pedras = []; carta = null; }
    if (!(st.jogo.devolver && st.jogo.devolver === (ME && ME.id))) devolve = {};
    if (minhaVez() && (!antes || !antes.jogo || antes.jogo.vez !== ME.id)) faixa(st.jogo.escolha ? "Escolha um patrono" : st.jogo.devolver ? "Devolva fichas" : "Seu turno");
    else if (antes && antes.jogo && st.phase === "jogando" && antes.jogo.vez !== st.jogo.vez && !minhaVez()) faixa(`Turno de ${nomeDe(st.jogo.vez)}`);
    desenhar();
    if (st.phase === "fim" && (!antes || antes.phase !== "fim")) setTimeout(mostrarResultado, AN.parado() ? 0 : 900);
  });

  // ---------- desenho da partida ----------
  const podeComprarId = (id) => { const j = eu(); return !!(j && minhaVez() && !S.jogo.devolver && !S.jogo.escolha && M.pagamento(j, M.CARTAS[id])); };
  function desenhar() {
    if (!S || !S.jogo) return;
    const G = S.jogo, foto = AN.fotografar(), j = eu(), agora = relogio.agora();
    renderTopo();
    // adversários (todos menos eu; quem assiste vê todos)
    $("advs").innerHTML = S.players.filter((p) => !ME || p.id !== ME.id).map((p) => G.J[p.id] ? U.adversario(p, G.J[p.id], idxDe(p.id), { vez: G.vez === p.id }) : "").join("") || `<p class="muted">Sem adversários.</p>`;
    $("nobres").innerHTML = G.patronos.map((id) => U.nobre(id, j, { sel: pat === id })).join("") || `<p class="muted" style="align-self:center">Os patronos já foram todos.</p>`;
    let m = "";
    for (const nv of [2, 1, 0]) {
      m += `<div class="fileira">${U.monte(nv, G.montes[nv], { sel: carta && carta.monte === nv })}`;
      m += G.mesa[nv].map((id, i) => id == null ? `<div class="vaga"></div>` : U.carta(id, { classe: `${podeComprarId(id) ? "pode" : ""} ${carta && carta.de === "mesa" && carta.nv === nv && carta.i === i ? "sel" : ""}`, attrs: `data-nv="${nv}" data-i="${i}"` })).join("") + `</div>`;
    }
    $("mercado").innerHTML = m;
    desenharBarra(G);
    // o meu patrimônio (quem só assiste vê o de quem está jogando)
    const meuP = ME && ME.id ? S.players.find((p) => p.id === ME.id) : S.players.find((p) => p.id === G.vez) || S.players[0];
    $("patrimonio").innerHTML = meuP && G.J[meuP.id] ? U.patrimonio(meuP, G.J[meuP.id], idxDe(meuP.id), { vez: G.vez === meuP.id, podeComprar: podeComprarId, selRes: carta && carta.de === "res" ? carta.i : null }) : "";
    desenharContexto();
    $("partida").classList.toggle("recolhido", !cfgLocal.painel && !temContexto());
    AN.animar(foto, G);
  }
  setInterval(() => { if (S && S.prazo && S.prazo.ate && S.phase === "jogando") { const s = Math.max(0, Math.ceil((S.prazo.ate - relogio.agora()) / 1000)); const t = document.querySelector(".turno"); if (t && s <= 15) t.dataset.tempo = s, t.title = `${s}s restantes`; } }, 500);

  // ---------- barra de ação (debaixo do mercado) ----------
  // À esquerda o que se está fazendo, no meio as pilhas do banco, depois o resumo das fichas (as que você vai pegar ou
  // as que vai gastar na compra) e à direita os botões. Pilhas escolhidas ou que entram no pagamento ganham o ✓.
  const fichasChips = (lista) => lista.map(([c, n]) => `<span class="chip-ficha">${U.token(c)}<b>×${n}</b></span>`).join("");
  function desenharBarra(G) {
    const meu = minhaVez(), livre = meu && !G.devolver && !G.escolha, j = eu();
    let rot = "", resumo = "", botoes = "", usa = {};
    const cartaId = carta && carta.monte == null && j ? (carta.de === "res" ? j.res[carta.i] && j.res[carta.i].id : G.mesa[carta.nv][carta.i]) : null;
    if (!S.jogo || S.phase !== "jogando") rot = `<b>Partida encerrada</b>`;
    else if (!meu) rot = `<b>Turno de ${h(nomeDe(G.vez))}</b><small>aguarde a sua vez</small>`;
    else if (G.escolha || G.devolver) rot = `<b>${G.escolha ? "Escolha um patrono" : "Devolva fichas"}</b><small>no painel ao lado</small>`;
    else if (cartaId != null) {
      const k = M.custoEfetivo(j, M.CARTAS[cartaId]), pode = podeComprarId(cartaId);
      for (const l of k.linhas) if (l.usa) usa[l.c] = l.usa;
      if (k.ouro) usa.o = k.ouro;
      const total = Object.values(usa).reduce((s, v) => s + v, 0);
      rot = `<b>Pagamento</b><small>${carta.de === "res" ? "carta reservada" : "carta do mercado"}</small>`;
      resumo = pode ? `<span class="ba-tit">Fichas a utilizar: ${total}</span><span class="chips">${fichasChips(Object.entries(usa))}${total ? "" : `<span class="muted">nenhuma: os descontos pagam tudo</span>`}</span>` : `<span class="ba-tit falta">Faltam ${k.falta} ficha${k.falta > 1 ? "s" : ""}</span><span class="chips">${fichasChips(k.linhas.filter((l) => l.falta).map((l) => [l.c, l.falta]))}</span>`;
      botoes = `<button class="btn ouro grande" id="bCompra" ${pode ? "" : "disabled"}>${ICO_CARRINHO}Comprar carta</button>${carta.de === "mesa" ? `<button class="btn" id="bReserva" ${j.res.length < M.MAX_RES ? "" : "disabled"} title="${j.res.length < M.MAX_RES ? "Reservar e ganhar 1 ouro" : "Você já tem 3 cartas reservadas"}">Reservar${G.banco.o ? " +1 ouro" : ""}</button>` : ""}<button class="btn leve" data-limpa>✕ Cancelar</button>`;
    } else if (carta && carta.monte != null) {
      rot = `<b>Monte ${U.ROMANO[carta.monte]}</b><small>reservar sem ver</small>`;
      resumo = `<span class="ba-tit">Reserva às cegas</span><span class="chips">${G.banco.o ? fichasChips([["o", 1]]) + `<span class="muted">vem para você</span>` : `<span class="muted">o banco está sem ouro</span>`}</span>`;
      botoes = `<button class="btn ouro grande" id="bReserva" ${j.res.length < M.MAX_RES ? "" : "disabled"}>Reservar do monte</button><button class="btn leve" data-limpa>✕ Cancelar</button>`;
    } else {
      const v = pedras.length ? validar(pedras) : null, alvo = pedras.length === 2 && pedras[0] === pedras[1] ? 2 : Math.min(3, M.CORES.filter((c) => G.banco[c] > 0).length);
      rot = `<b>Selecionar fichas</b><small>${pedras.length ? "toque de novo para tirar" : "3 diferentes ou 2 iguais"}</small>`;
      const cont = {}; for (const c of pedras) cont[c] = (cont[c] || 0) + 1;
      resumo = `<span class="ba-tit">Fichas a pegar: ${pedras.length}/${alvo}</span><span class="chips">${pedras.length ? fichasChips(Object.entries(cont)) : `<span class="muted">nenhuma escolhida</span>`}</span>${v && !v.ok ? `<small class="ba-motivo">${h(v.motivo)}</small>` : ""}`;
      botoes = `<button class="btn ouro grande" id="bPega" ${v && v.ok ? "" : "disabled"}>${ICO_FICHAS}Pegar fichas</button>${pedras.length ? `<button class="btn leve" data-limpa>✕ Cancelar</button>` : ""}`;
    }
    $("baRot").innerHTML = `${ICO_FICHAS}<span>${rot}</span>`;
    $("banco").innerHTML = M.TODAS.map((c) => U.pilhaBanco(c, G.banco[c], pedras.filter((x) => x === c).length, { livre: c === "o" || (livre && G.banco[c] > 0) || !meu, usa: usa[c] || 0 })).join("");
    $("baResumo").innerHTML = resumo;
    $("baBotoes").innerHTML = botoes;
    $("barra").classList.toggle("ativa", meu);
  }
  const ICO_CARRINHO = `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="9" cy="20" r="1.4"/><circle cx="18" cy="20" r="1.4"/><path d="M2 3h3l2.7 12.4a2 2 0 0 0 2 1.6h8.6a2 2 0 0 0 2-1.6L22 7H6"/></svg>`;
  const ICO_FICHAS = `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><ellipse cx="9" cy="7" rx="6" ry="2.6"/><path d="M3 7v4c0 1.4 2.7 2.6 6 2.6s6-1.2 6-2.6V7"/><ellipse cx="15" cy="15" rx="6" ry="2.6"/><path d="M9 15v2.4c0 1.4 2.7 2.6 6 2.6s6-1.2 6-2.6V15"/></svg>`;

  // ---------- painel de contexto ----------
  const temContexto = () => !!(carta || pedras.length || pat != null || adv || grupo || verHist || (S.jogo && (S.jogo.devolver === (ME && ME.id) || (S.jogo.escolha && S.jogo.escolha.pid === (ME && ME.id)))));
  function contexto(titulo, html) { $("ctxTitulo").textContent = titulo; $("ctxCorpo").innerHTML = html; }
  const ICONE_LOG = (t) => (/pegou/.test(t) ? "◆" : /comprou/.test(t) ? "▣" : /reservou/.test(t) ? "▤" : /visitou|patrono/.test(t) ? "♛" : /venceu|👑/.test(t) ? "★" : /devolveu/.test(t) ? "↩" : "·");
  const historico = (n) => `<div class="historico">${S.log.slice(-n).reverse().map((l) => `<div><i>${ICONE_LOG(l.text)}</i><span>${h(l.text.replace(/^[^\p{L}\p{N}]+/u, ""))}</span></div>`).join("")}</div>`;
  function desenharContexto() {
    const G = S.jogo, j = eu(), meu = minhaVez(), fechar = `<button class="btn leve" data-limpa>Fechar</button>`;
    // 1) obrigatórios: escolher patrono, devolver fichas
    if (meu && G.escolha && G.escolha.pid === ME.id) {
      return contexto("Escolha um patrono", `<p class="dica">Mais de um patrono quer visitar você. Escolha um (os outros continuam na mesa).</p><div class="botoes">${G.escolha.opcoes.map((id) => `<button class="btn" data-escolhe="${id}" style="justify-content:flex-start;gap:10px;min-height:56px">${A.retrato(id, M.PATRONOS[id].nome, 40)}<span>${h(M.PATRONOS[id].nome)}<br><small class="muted">+${M.PATRONOS[id].pts} pontos</small></span></button>`).join("")}</div>`);
    }
    if (meu && G.devolver === ME.id) {
      const excesso = M.soma(j.f) - M.MAX_FICHAS, dado = M.soma(devolve);
      return contexto("Devolva fichas", `<div class="msg bad">Você está com ${M.soma(j.f)} fichas. Devolva ${excesso} para ficar com ${M.MAX_FICHAS}.</div><p class="dica">Toque nas fichas para escolher quais voltam ao banco.</p>
        <div class="devolver">${M.TODAS.filter((c) => j.f[c]).map((c) => `<button data-dev="${c}" class="${devolve[c] ? "on" : ""}" aria-label="Devolver ${U.NOMES[c]}">${U.token(c)}<b>${devolve[c] ? "−" + devolve[c] : j.f[c]}</b><span class="muted">${U.NOMES[c]}</span></button>`).join("")}</div>
        <div class="botoes"><button class="btn ouro" id="bDev" ${dado === excesso ? "" : "disabled"}>Devolver ${dado}/${excesso}</button><button class="btn leve" id="bDevLimpa">Recomeçar</button></div>`);
    }
    // 2) carta selecionada: a conta da compra
    if (carta) {
      if (carta.monte != null) {
        const pode = meu && j.res.length < M.MAX_RES;
        return contexto(`Monte ${U.ROMANO[carta.monte]}`, `<div class="monte-grande">${U.monte(carta.monte, G.montes[carta.monte])}</div><p class="dica">${G.montes[carta.monte]} cartas viradas. Reservar a de cima sem ver: ela vai para as suas reservas${G.banco.o ? " e você ganha 1 ouro" : " (o banco está sem ouro)"}.</p>${!meu ? `<div class="msg info">Aguarde o seu turno.</div>` : !pode ? `<div class="msg bad">Você já tem 3 cartas reservadas.</div>` : ""}`);
      }
      const id = carta.de === "res" ? j.res[carta.i].id : G.mesa[carta.nv][carta.i];
      if (id == null) { carta = null; return desenharContexto(); }
      const c = M.CARTAS[id], a = A.arteDe(c);
      const info = `<div class="compra-topo"><div class="compra-arte"><img src="${a.src}" alt="${h(a.nome)}"><span class="ca-pts">${c.pts || ""}</span><span class="ca-gema">${A.gema(c.cor, 30)}</span></div><div class="compra-info"><b>${h(a.nome)}</b><span>Nível ${U.ROMANO[c.nv]} · ${c.pts ? `${c.pts} ponto${c.pts > 1 ? "s" : ""}` : "sem pontos"}</span><span>Desconto permanente: ${A.gema(c.cor, 16)} <b>${U.NOMES[c.cor]}</b></span></div></div>`;
      const motivoRes = carta.de === "mesa" && j && j.res.length >= M.MAX_RES ? `<div class="msg bad">Você já tem 3 cartas reservadas.</div>` : "";
      return contexto(carta.de === "res" ? "Carta reservada" : "Compra de carta", `${info}${j ? `<span class="rotulo">Custo da carta</span>${U.contaCompra(j, id)}` : ""}${!meu && j ? `<div class="msg info">Aguarde o seu turno para comprar.</div>` : ""}${motivoRes}`);
    }
    // 3) pedras escolhidas: o painel só explica (os botões ficam na barra de baixo)
    if (pedras.length) {
      const v = validar(pedras);
      return contexto("Pegar fichas", `<div class="dica"><span>Toque nas pilhas do banco: <b>3 cores diferentes</b> ou <b>2 da mesma</b> (se tiver 4 ou mais dela no banco).</span></div>
        <div class="msg ${v.ok ? "ok" : "info"}">${v.ok ? `Pronto: ${pedras.length} ficha${pedras.length > 1 ? "s" : ""} vão para você${M.soma(j.f) + pedras.length > M.MAX_FICHAS ? ` (vai passar de 10: depois devolve ${M.soma(j.f) + pedras.length - M.MAX_FICHAS})` : ""}. Confirme na barra de baixo.` : v.motivo}</div>
        <span class="rotulo">Suas fichas agora: ${M.soma(j.f)}/${M.MAX_FICHAS}</span>`);
    }
    // 4) patrono, adversário, coleção, histórico
    if (pat != null) {
      const p = M.PATRONOS[pat], b = j ? U.bonusDe(j) : null;
      return contexto(p.nome, `<div style="display:flex;gap:12px;align-items:center">${A.retrato(pat, p.nome, 72)}<div><b class="pts">${U.ESTRELA}${p.pts}</b><p class="dica" style="margin:4px 0 0">Visita sozinho, no fim do turno, quem tiver estes descontos (cartas compradas, não fichas).</p></div></div>
        <table class="tabela-custo"><thead><tr><th>Pedra</th><th>Pede</th>${b ? "<th>Você</th><th>Falta</th>" : ""}</tr></thead><tbody>${M.CORES.filter((c) => p.pede[c]).map((c) => `<tr><td>${A.gema(c, 14)}${U.NOMES[c]}</td><td>${p.pede[c]}</td>${b ? `<td>${b[c]}</td><td class="${b[c] >= p.pede[c] ? "desc" : "falta"}">${b[c] >= p.pede[c] ? "✓" : p.pede[c] - b[c]}</td>` : ""}</tr>`).join("")}</tbody></table>${fechar}`);
    }
    if (adv) {
      const p = S.players.find((x) => x.id === adv), J = G.J[adv]; if (!p || !J) { adv = null; return desenharContexto(); }
      const b = U.bonusDe(J);
      return contexto(p.name, `<div style="display:flex;gap:10px;align-items:center">${A.avatar(p.name, idxDe(p.id), p.bot, 44)}<div><b class="pts">${U.ESTRELA}${J.pts}</b><div class="muted" style="font-size:12px">${J.cartas.length} cartas · ${M.soma(J.f)}/10 fichas · ${J.pat.length} patrono${J.pat.length === 1 ? "" : "s"}</div></div></div>
        <table class="tabela-custo"><thead><tr><th>Pedra</th><th>Desconto</th><th>Fichas</th></tr></thead><tbody>${M.TODAS.map((c) => `<tr><td>${A.gema(c, 14)}${U.NOMES[c]}</td><td>${c === "o" ? "—" : b[c]}</td><td>${J.f[c]}</td></tr>`).join("")}</tbody></table>
        <span class="rotulo">Reservas (${J.res.length}/3)</span><div class="slots" style="flex-wrap:wrap">${J.res.map((r) => r.id != null ? `<div class="slot" style="--ch:110px">${U.carta(r.id)}</div>` : `<div class="slot" style="--ch:110px">nível ${U.ROMANO[r.nv]}<br>escondida</div>`).join("") || `<span class="muted">Nenhuma.</span>`}</div>
        ${J.pat.length ? `<span class="rotulo">Patronos</span><div class="dica">${J.pat.map((x) => h(M.PATRONOS[x].nome)).join(", ")}</div>` : ""}
        <span class="rotulo">Cartas compradas</span><div class="slots" style="flex-wrap:wrap">${J.cartas.map((id) => `<div class="slot" style="--ch:96px;border:0">${U.carta(id)}</div>`).join("") || `<span class="muted">Nenhuma.</span>`}</div>${fechar}`);
    }
    if (grupo) {
      const J = j || (S.players[0] && G.J[S.players[0].id]), ids = J ? J.cartas.filter((id) => M.CARTAS[id].cor === grupo) : [];
      return contexto(`Cartas de ${U.NOMES[grupo]}`, `<p class="dica">${ids.length} carta${ids.length === 1 ? "" : "s"}: desconto permanente de <b>+${ids.length}</b> ${U.NOMES[grupo]} em toda compra.</p><div class="slots" style="flex-wrap:wrap">${ids.map((id) => `<div class="slot" style="--ch:110px;border:0">${U.carta(id)}</div>`).join("") || `<span class="muted">Nenhuma ainda.</span>`}</div>${fechar}`);
    }
    if (verHist) return contexto("Histórico", historico(40) + fechar);
    // 5) nada escolhido: orientação curta e o que acabou de acontecer
    if (meu) contexto("Seu turno", `<div class="dica"><span>Escolha <b>uma</b> ação direto na mesa:</span><ol class="passos"><li>Toque nas <b>pilhas do banco</b> para pegar pedras.</li><li>Toque numa <b>carta</b> para ver o custo e comprar (as compráveis têm contorno verde).</li><li>Toque numa carta ou num <b>monte</b> para reservar e ganhar ouro.</li></ol></div><span class="rotulo">Agora há pouco</span>${historico(5)}`);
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
    carta = null; pat = null; adv = null; grupo = null; verHist = false;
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
  function limparSel() { pedras = []; carta = null; pat = null; adv = null; grupo = null; verHist = false; }
  async function jogar(acao) { if (await act("jogada", { acao })) { limparSel(); devolve = {}; } }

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
    if (t.closest("[data-dev]")) { const c = t.closest("[data-dev]").dataset.dev, j = eu(), ex = M.soma(j.f) - M.MAX_FICHAS; if (M.soma(devolve) < ex && (devolve[c] || 0) < j.f[c]) devolve[c] = (devolve[c] || 0) + 1; else devolve[c] = 0; return desenharContexto(); }
    if (b && b.id === "bDev") return jogar({ tipo: "devolver", fichas: devolve });
    if (b && b.id === "bDevLimpa") { devolve = {}; return desenharContexto(); }
    if (ficha) return tocarPedra(ficha.dataset.ficha);
    if (cm) { limparSel(); carta = { de: "mesa", nv: +cm.dataset.nv, i: +cm.dataset.i }; return desenhar(); }
    if (mt) { limparSel(); carta = { monte: +mt.dataset.monte }; return desenhar(); }
    if (rs && t.closest("#patrimonio")) { limparSel(); carta = { de: "res", i: +rs.dataset.res }; return desenhar(); }
    if (nb) { const id = +nb.dataset.pat; limparSel(); pat = id; return desenhar(); }
    if (av) { limparSel(); adv = av.dataset.adv; return desenhar(); }
    if (gr) { limparSel(); grupo = gr.dataset.grupo; return desenhar(); }
    if (b && b.id === "bPega") return jogar({ tipo: "pedras", cores: pedras });
    if (b && b.id === "bCompra") return jogar(carta.de === "res" ? { tipo: "comprar", de: "res", i: carta.i } : { tipo: "comprar", de: "mesa", nv: carta.nv, i: carta.i });
    if (b && b.id === "bReserva") return jogar(carta.monte != null ? { tipo: "reservar", nv: carta.monte, i: -1 } : { tipo: "reservar", nv: carta.nv, i: carta.i });
    if (b && b.id === "bVerResultado") return mostrarResultado();
    if (b && b.hasAttribute("data-limpa")) { limparSel(); return desenhar(); }
  });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") { if ($("janela").innerHTML) return fecharJanela(); if (S && S.jogo) { limparSel(); desenhar(); } } });
  $("bRecolher").onclick = () => { if (matchMedia("(max-width:1100px)").matches) return $("ctx").classList.toggle("aberto"); cfgLocal.painel = !cfgLocal.painel; store.set("mercadores:pref", cfgLocal); if (!cfgLocal.painel) limparSel(); desenhar(); };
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
    store.set("mercadores:pref", cfgLocal);
  });
  $("bSair").onclick = () => { if (S && S.phase === "jogando" && !confirm("Sair da partida? Você pode voltar pelo mesmo link.")) return; location.href = "/mercadores/"; };

  // ---------- janelas ----------
  function janela(tipo, html) { $("janela").innerHTML = `<div class="janela" data-janela="${tipo}" role="dialog" aria-modal="true"><div class="caixa"><button class="icone fechar" data-fecha aria-label="Fechar">✕</button>${html}</div></div>`; const f = $("janela").querySelector("button"); f && f.focus(); }
  function fecharJanela(tipo) { const j = $("janela").firstElementChild; if (j && (!tipo || j.dataset.janela === tipo)) $("janela").innerHTML = ""; }
  $("janela").addEventListener("click", (e) => { if (e.target.closest("[data-fecha]") || e.target.classList.contains("janela")) fecharJanela(); });
  function regrasHTML() {
    return `<h2>Como jogar</h2><div class="regras">
      <p>Você é um mercador da Vila. Junte pedras, compre cartas e atraia patronos. Quem chegar a <b>${M.META} pontos</b> fecha a rodada: ela vai até o fim e ganha quem tiver mais pontos (empate: quem comprou menos cartas).</p>
      <h4>As pedras</h4><div class="formas">${M.TODAS.map((c) => `<span>${A.gema(c, 20)}${U.NOMES[c]}</span>`).join("")}</div>
      <h4>No seu turno, uma ação</h4><ul>
        <li><b>Pegar 3 pedras</b> de cores diferentes (menos, se o banco não tiver 3 cores).</li>
        <li><b>Pegar 2 pedras iguais</b>, se o banco tiver 4 ou mais daquela cor.</li>
        <li><b>Reservar</b> uma carta da mesa ou do topo de um monte e ganhar 1 ouro (o coringa). Máximo de 3 reservas.</li>
        <li><b>Comprar</b> uma carta da mesa ou das suas reservas.</li></ul>
      <h4>Descontos</h4><ul><li>Cada carta comprada vale <b>1 pedra da cor dela</b> para sempre em todas as compras seguintes. A conta já aparece pronta quando você toca numa carta.</li><li>As <b>fichas</b> (círculos) se gastam; os <b>descontos</b> (cartas) ficam.</li></ul>
      <h4>Patronos</h4><ul><li>No fim do turno, se os seus descontos cobrem o pedido de um patrono, ele visita você (+3). Se forem dois ou mais, você escolhe um.</li></ul>
      <h4>Limites</h4><ul><li>No máximo 10 fichas: passou, devolve o excesso.</li></ul></div>`;
  }
  function mostrarResultado() {
    const G = S.jogo, f = G.fim; if (!f) return;
    const isHost = ME && S.host === ME.id, total = (G.rodada || 1);
    const linhas = f.rank.map((id, k) => { const p = S.players.find((x) => x.id === id) || { name: "?", bot: false }, J = G.J[id]; return `<div class="linha-rank ${k === 0 ? "v" : ""}" style="animation-delay:${k * 90}ms"><span class="pos">${k + 1}º</span>${A.avatar(p.name, idxDe(id), p.bot, 36)}<b>${h(p.name)}</b><span class="est"><b>${J.cartas.length}</b>cartas</span><span class="est"><b>${J.pat.length}</b>patronos</span><span class="est"><b style="color:var(--gold)">${J.pts}</b>pontos</span></div>`; }).join("");
    const todas = Object.values(G.J), compras = todas.reduce((s, j) => s + j.cartas.length, 0), nv3 = todas.reduce((s, j) => s + j.cartas.filter((id) => M.CARTAS[id].nv === 2).length, 0);
    janela("resultado", `<h2>${h(nomeDe(f.vencedor))} venceu</h2><p class="muted" style="margin:0">${ME && f.vencedor === ME.id ? "Parabéns, o mercado é seu." : "Boa partida!"}</p>
      <div class="ranking">${linhas}</div>
      <div class="stats"><span>Rodadas: <b>${total}</b></span><span>Cartas compradas: <b>${compras}</b></span><span>Cartas nível III: <b>${nv3}</b></span><span>Patronos que visitaram: <b>${todas.reduce((s, j) => s + j.pat.length, 0)}</b></span></div>
      <div style="display:flex;gap:8px;flex-wrap:wrap">${isHost ? `<button class="btn ouro" id="bDeNovo">Jogar de novo</button><button class="btn" id="bSala">Voltar para a sala</button>` : `<span class="muted">Esperando o organizador…</span>`}<button class="btn leve" onclick="location.href='/mercadores/'">Menu principal</button><button class="btn leve" data-fecha>Ver a mesa</button></div>`);
    if (ME && f.vencedor === ME.id && !AN.parado()) Comum.confetti(["#D4AF67", "#3478D4", "#27965E", "#C43C45", "#E2E8F0"]);
    const dn = $("bDeNovo"), sl = $("bSala");
    if (dn) dn.onclick = () => act("start");
    if (sl) sl.onclick = () => act("lobby");
  }
  if (!urlCode) show("inicio");
})();
