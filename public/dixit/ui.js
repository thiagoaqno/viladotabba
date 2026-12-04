(function () {
  const C = window.Dixit, root = document.getElementById("app"), ui = { name: C.storage.get("galera:name") || "", code: new URLSearchParams(location.search).get("sala") || "", dica: "", carta: null, etapa: "" };
  const esc = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  const nome = (room, id) => room.players.find((p) => p.id === id)?.name || "Jogador";
  const tipoBaralho = () => C.state.room?.jogo?.tipoBaralho || "referencia";
  function arte(id) {
    if (tipoBaralho() === "referencia") {
      const arquivo = `card_${String(id + 1).padStart(5, "0")}.jpg`;
      return `<span class="arte referencia" style="background-image:url('/dixit/cartas/referencia/${arquivo}')"></span>`;
    }
    const folha = Math.floor(id / 16) + 1, i = id % 16, x = (i % 4) * 100 / 3, y = Math.floor(i / 4) * 100 / 3;
    return `<span class="arte" style="background-image:url('/dixit/cartas/baralho-${folha}.jpg');background-position:${x}% ${y}%"></span>`;
  }
  function carta(id, opcao = {}) {
    const selecionada = ui.carta === id, attrs = opcao.ativa ? `data-card="${id}" aria-pressed="${selecionada}"` : "disabled";
    return `<div class="carta-wrap"><button type="button" class="carta${tipoBaralho() === "referencia" ? " carta-referencia" : ""}${selecionada && opcao.ativa ? " selecionada" : ""}${opcao.certa ? " certa" : ""}" ${attrs} aria-label="${esc(opcao.label || "Carta " + (id + 1))}">${arte(id)}${opcao.numero ? `<span class="numero">${opcao.numero}</span>` : ""}</button>${opcao.zoom ? `<button type="button" class="ampliar-carta" data-zoom="${id}" aria-label="Ampliar carta ${opcao.numero || id + 1}">🔍 <span>Ampliar</span></button>` : ""}${opcao.rodape || ""}</div>`;
  }
  const aviso = (s) => s.error ? `<p class="erro" role="alert">${esc(s.error)}</p>` : "";
  const creditos = () => `<p class="direitos">O baralho de referência é uma prova de conceito e não se destina à distribuição ou venda. As ilustrações podem estar protegidas por direitos autorais; não possuímos direitos sobre elas. Conheça o <a href="https://github.com/jminuscula/dixit-online" target="_blank" rel="noopener noreferrer">projeto de origem</a> e a <a href="https://es.pinterest.com/search/pins/?0=dixit%7Ctyped&amp;1=card%7Ctyped&amp;q=dixit%20card&amp;rs=typed" target="_blank" rel="noopener noreferrer">fonte das ilustrações</a>.</p>`;
  function listaSalas(s) {
    const salas = s.salas.map((sala) => {
      const host = sala.jogadores.find((p) => p.host)?.nome || sala.jogadores[0]?.nome || "Jogador", aberta = sala.estado === "aberta";
      const pessoas = sala.jogadores.length, estado = aberta ? "Aberta" : sala.estado === "cheia" ? "Cheia" : "Em partida";
      return `<div class="sala-disponivel"><span><b>Sala de ${esc(host)}</b><small>${esc(sala.code)} · ${pessoas}/${sala.max} jogadores · ${estado}</small></span><button type="button" class="secundario" data-sala="${esc(sala.code)}" data-assistir="${!aberta}">${aberta ? "Entrar" : "Assistir"}</button></div>`;
    }).join("");
    return `<section class="lista-salas"><h3>Salas do Dixit</h3>${salas || `<p>${s.salasProntas ? "Nenhuma sala aberta agora. Crie uma e chame a galera." : "Buscando salas…"}</p>`}</section>`;
  }
  function entrada(s) {
    return `<main class="entrada"><div class="entrada-arte"><div class="ilustracoes">${[1, 6, 14].map((id) => carta(id)).join("")}</div><p class="marca">Vila da Galera apresenta</p><h1>Uma imagem.<br>Mil histórias.</h1><p>Encontre a carta certa nas pistas e na imaginação da galera.</p><a href="/">← Voltar para a Vila</a></div>
      <section class="entrada-form"><span class="estrelas">✦ &nbsp; ✧ &nbsp; ✦</span><h2>Dixit da Vila</h2><p>De 3 a 6 pessoas, cada uma no seu celular ou computador.</p>
      <label for="nome">Seu nome</label><input id="nome" maxlength="8" autocomplete="nickname" value="${esc(ui.name)}" placeholder="Como a galera te chama?">
      <button type="button" class="principal largo" data-action="create">Criar uma sala</button><div class="separador">ou entrar com um código</div>
      <label for="codigo">Código da sala</label><div class="linha"><input id="codigo" maxlength="5" value="${esc(ui.code)}" placeholder="CÓDIGO" autocomplete="off"><button type="button" class="secundario" data-action="join">Entrar</button></div>
      <button type="button" class="texto" data-action="watch">Assistir a uma partida</button>${aviso(s)}${listaSalas(s)}${creditos()}<p class="conexao">${s.connected ? "Pronto para jogar" : "Conectando ao servidor…"}</p></section></main>`;
  }
  function cabecalho(room) { return `<header class="topo"><a href="/" class="voltar">← Vila</a><b class="logo">Dixit <span>da Vila</span></b><div class="sala-codigo">Sala <strong>${esc(room.code)}</strong><button type="button" class="texto" data-action="invite">Convidar</button></div><button type="button" class="texto" data-action="leave">Sair</button></header>`; }
  function placar(room) {
    const g = room.jogo;
    return `<aside class="placar"><h2>Na mesa</h2><div class="jogadores">${room.players.map((p, i) => `<div class="jogador"><span class="avatar av${i}">${esc(Array.from(p.name)[0] || "?")}</span><span><b>${esc(p.name)}${p.id === room.eu ? " (você)" : ""}</b><small>${!p.online ? "Desconectado" : g && p.id === g.narrador ? "Narrador" : "Conectado"}</small></span>${g ? `<strong>${g.pontos[p.id]} <small>pts</small></strong>` : room.eu === room.host && p.id !== room.eu ? `<button type="button" class="texto" data-kick="${esc(p.id)}" aria-label="Remover ${esc(p.name)}">×</button>` : ""}</div>`).join("")}</div></aside>`;
  }
  function lobby(room) {
    const host = room.eu === room.host;
    return `${cabecalho(room)}<main class="sala"><div class="intro"><span class="etiqueta">Sala de histórias</span><h1>Junte a galera<br>à mesa.</h1><p>Compartilhe o código <b>${esc(room.code)}</b> e espere todo mundo entrar.</p><button class="secundario" data-action="invite">Copiar convite</button></div>${placar(room)}
      <section class="regras"><h2>Escolha do baralho</h2><p>${host ? "Escolha as ilustrações para esta partida." : "O organizador escolhe as ilustrações para a partida."}</p><div class="baralhos" role="group" aria-label="Baralho da partida">${[["referencia", "Baralho de referência · 100 cartas"], ["vila", "Baralho da Vila · 64 cartas"]].map(([id, texto]) => `<button type="button" data-baralho="${id}" aria-pressed="${room.config.baralho === id}" ${host ? "" : "disabled"}>${texto}</button>`).join("")}</div>${room.config.baralho === "referencia" ? creditos() : ""}<h2>Como jogar</h2><ol><li>O narrador escolhe uma carta e dá uma pista.</li><li>Os outros escolhem uma carta que combina com a pista.</li><li>As cartas são embaralhadas. Descubra a do narrador!</li></ol><p>Uma boa pista não é óbvia demais nem impossível de adivinhar.</p>${host ? `<button class="principal" data-action="start" ${room.players.length < 3 ? "disabled" : ""}>Começar partida</button><small>Precisa de 3 a 6 jogadores conectados.</small>` : `<p>Aguardando o organizador começar.</p>`}</section></main>`;
  }
  function cabecalhoFase(room, g) {
    const eu = room.eu, narrador = nome(room, g.narrador), escolhido = g.escolheu.includes(eu), votou = g.votou.includes(eu);
    if (g.fase === "dica") return eu === g.narrador ? ["Sua vez de narrar", "Escolha uma carta e escreva uma pista que combine com ela."] : ["O narrador está pensando", `${narrador} vai escolher uma carta e dar a pista.`];
    if (g.fase === "escolha") return eu && eu !== g.narrador && !escolhido ? ["Qual carta combina?", "Escolha uma carta da sua mão para confundir a galera."] : ["Escolhas secretas", `Esperando as cartas: ${g.escolheu.length}/${room.players.length}.`];
    if (g.fase === "voto") return eu && eu !== g.narrador && !votou ? ["Qual é a carta do narrador?", "Vote em uma carta da mesa. Não vale votar na própria."] : ["Hora de votar", `Aguardando os votos: ${g.votou.length}/${room.players.length - 1}.`];
    if (g.fase === "fim") {
      const maior = Math.max(...Object.values(g.pontos)), vencedores = room.players.filter((p) => g.pontos[p.id] === maior).map((p) => p.name);
      return ["Fim da partida!", `${vencedores.join(" e ")} ${vencedores.length === 1 ? "venceu" : "empataram"} com ${maior} pontos.`];
    }
    return ["As cartas reveladas", "Veja quem acertou e para onde foram os votos."];
  }
  function partida(room, state) {
    const g = room.jogo, eu = room.eu, narrador = eu === g.narrador, escolheu = g.escolheu.includes(eu), votou = g.votou.includes(eu), fase = g.fase;
    const podeMao = !!eu && ((fase === "dica" && narrador) || (fase === "escolha" && !narrador && !escolheu));
    const podeVoto = !!eu && fase === "voto" && !narrador && !votou;
    const [titulo, sub] = cabecalhoFase(room, g);
    let centro = "";
    if (g.dica) centro += `<div class="dica"><span>A pista de ${esc(nome(room, g.narrador))}</span><blockquote>“${esc(g.dica)}”</blockquote></div>`;
    if (g.mesa.length) {
      const fim = fase === "resultado" || fase === "fim";
      centro += `<section class="area-cartas"><h2>${fim ? "Quem jogou cada carta" : "Cartas na mesa"}</h2><div class="cartas mesa-cartas">${g.mesa.map((m, i) => {
        const votos = fim ? Object.keys(g.resultado.votos).filter((id) => g.resultado.votos[id] === m.carta).map((id) => nome(room, id)) : [];
        const rodape = fim ? `<div class="legenda"><b>${esc(nome(room, m.dono))}${m.carta === g.resultado.cartaCerta ? " · narrador" : ""}</b><small>${votos.length ? `Votos: ${esc(votos.join(", "))}` : "Sem votos"}</small></div>` : m.carta === g.minhaCarta ? '<div class="legenda">Sua carta</div>' : "";
        return carta(m.carta, { ativa: podeVoto && m.carta !== g.minhaCarta, zoom: true, numero: i + 1, certa: fim && m.carta === g.resultado.cartaCerta, rodape });
      }).join("")}</div></section>`;
      if (podeVoto) centro += `<button class="principal" data-action="vote" ${ui.carta == null ? "disabled" : ""}>Confirmar voto</button>`;
      if (votou && fase === "voto") centro += '<p class="espera">Seu voto foi enviado. Aguarde os outros jogadores.</p>';
    }
    if (fase === "resultado" || fase === "fim") {
      centro += `<div class="pontos-rodada"><b>Pontos da rodada</b>${room.players.map((p) => `<span>${esc(p.name)} <strong>+${g.resultado.ganhos[p.id]}</strong></span>`).join("")}</div>`;
      if (fase === "resultado" && eu) centro += '<button class="principal" data-action="next">Próxima rodada</button>';
      if (fase === "fim" && eu === room.host) centro += '<button class="principal" data-action="lobby">Voltar para a sala</button>';
    }
    if (eu && g.mao.length && fase !== "fim") {
      centro += `<section class="area-cartas mao"><h2>Sua mão <small>${podeMao ? "· escolha uma carta" : "· só você vê estas cartas"}</small></h2><div class="cartas">${g.mao.map((id) => carta(id, { ativa: podeMao, zoom: true })).join("")}</div></section>`;
    }
    if (podeMao && fase === "dica") centro += `<div class="enviar"><label for="dica">Sua pista</label><div class="linha"><input id="dica" maxlength="120" value="${esc(ui.dica)}" placeholder="Uma palavra, frase ou ideia…"><button class="principal" data-action="clue" ${ui.carta == null ? "disabled" : ""}>Dar a pista</button></div><small>Não conte qual carta você escolheu.</small></div>`;
    if (podeMao && fase === "escolha") centro += `<button class="principal" data-action="choose" ${ui.carta == null ? "disabled" : ""}>Enviar minha carta</button>`;
    if (escolheu && fase === "escolha" && !narrador) centro += '<p class="espera">Sua carta foi enviada em segredo.</p>';
    return `${cabecalho(room)}<main class="partida"><div class="mesa-principal"><div class="fase"><span class="etiqueta">Rodada ${g.rodada} · ${esc(nome(room, g.narrador))} narra</span><h1>${titulo}</h1><p>${esc(sub)}</p></div>${aviso(state)}${centro}${room.eu === room.host && fase !== "fim" ? '<p><button type="button" class="texto" data-action="abort">Encerrar e voltar à sala</button></p>' : ""}</div>${placar(room)}</main>`;
  }
  const ampliacao = document.createElement("dialog");
  ampliacao.className = "ampliacao";
  ampliacao.setAttribute("aria-label", "Carta ampliada");
  document.body.appendChild(ampliacao);
  ampliacao.addEventListener("click", (e) => {
    if (e.target === ampliacao || e.target.closest("[data-fechar-zoom]")) ampliacao.close();
  });
  function render(s) {
    const fase = s.room?.jogo ? `${s.room.jogo.rodada}:${s.room.jogo.fase}` : "";
    if (fase !== ui.etapa) { if (ampliacao.open) ampliacao.close(); ui.etapa = fase; ui.carta = null; if (s.room?.jogo?.fase === "dica") ui.dica = ""; }
    const active = document.activeElement, id = active && root.contains(active) ? active.id : null, card = active && root.contains(active) ? active.dataset.card : null, pos = id && typeof active.selectionStart === "number" ? active.selectionStart : null;
    root.innerHTML = !s.room ? entrada(s) : s.room.phase === "lobby" ? `${aviso(s)}${lobby(s.room)}` : partida(s.room, s);
    if (id) { const el = document.getElementById(id); if (el) { el.focus({ preventScroll: true }); if (pos != null && el.setSelectionRange) el.setSelectionRange(pos, pos); } }
    else if (card != null) root.querySelector(`[data-card="${card}"]`)?.focus({ preventScroll: true });
  }
  root.addEventListener("input", (e) => { if (e.target.id === "nome") ui.name = e.target.value; if (e.target.id === "codigo") ui.code = e.target.value; if (e.target.id === "dica") ui.dica = e.target.value; });
  root.addEventListener("click", (e) => {
    const b = e.target.closest("button"); if (!b || b.disabled) return;
    if (b.dataset.zoom != null) {
      const id = Number(b.dataset.zoom);
      ampliacao.innerHTML = `<button type="button" class="fechar-zoom" data-fechar-zoom aria-label="Fechar ampliação">×</button><div class="carta carta-ampliada${tipoBaralho() === "referencia" ? " carta-referencia" : ""}">${arte(id)}</div><p>Toque fora da carta ou pressione Esc para fechar</p>`;
      ampliacao.showModal();
      return;
    }
    if (b.dataset.card != null) { ui.carta = Number(b.dataset.card); return render(C.state); }
    if (b.dataset.kick) return C.act("kick", { id: b.dataset.kick });
    if (b.dataset.baralho) return C.act("baralho", { baralho: b.dataset.baralho });
    if (b.dataset.sala) return C.join(b.dataset.sala, ui.name, b.dataset.assistir === "true");
    switch (b.dataset.action) {
      case "create": return C.create(ui.name);
      case "join": return C.join(ui.code, ui.name);
      case "watch": return C.join(ui.code, ui.name, true);
      case "leave": return C.leave();
      case "start": return C.act("start");
      case "lobby": return C.act("lobby");
      case "abort": if (confirm("Encerrar a partida e voltar para a sala?")) C.act("lobby"); return;
      case "next": return C.act("proxima");
      case "clue": return C.act("dica", { dica: ui.dica, carta: ui.carta });
      case "choose": return C.act("escolher", { carta: ui.carta });
      case "vote": return C.act("votar", { carta: ui.carta });
      case "invite": {
        const url = location.origin + "/dixit/?sala=" + C.state.room.code;
        if (navigator.clipboard) navigator.clipboard.writeText(url).then(() => { b.textContent = "Copiado!"; }, () => prompt("Copie o convite:", url));
        else prompt("Copie o convite:", url); return;
      }
    }
  });
  C.subscribe(render); render(C.state);
})();
