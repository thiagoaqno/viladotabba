// Mercadores da Vila — o jogo no navegador: entrar na sala, sala de espera e a mesa (tabuleiro de cartas, banco de
// pedras e os jogadores). As regras vêm de regras.js (window.Mercadores), as mesmas do servidor: a tela mostra o que
// dá para comprar; quem confere de verdade é o servidor.
(function () {
  const M = window.Mercadores, { $, h, store } = Comum;
  const toast = Comum.criarToast(3200), socket = io("/mercadores"), act = Comum.criarAct(socket, toast), relogio = Comum.relogio();
  let S = null, ME = null, urlCode = new URLSearchParams(location.search).get("sala");
  // o que estou escolhendo: pedras do banco, uma carta (da mesa, reservada ou o topo de um monte) e o que devolver
  let pedras = [], carta = null, devolve = {};

  // ---------- desenho das peças ----------
  const gema = (c, s) => `<i class="gema ${c}"${s ? ` style="--s:${s}px"` : ""}></i>`;
  const COR_HEX = { b: "#c9d3de", a: "#2f6fe0", g: "#1fa463", v: "#d63045", p: "#3b3442", o: "#f2c14e" };
  function cartaHTML(id, extra = "", attrs = "") {
    const c = M.CARTAS[id];
    const custos = M.CORES.filter((k) => c.custo[k]).map((k) => `<span class="custo" style="background:${COR_HEX[k]}" title="${c.custo[k]} de ${M.NOME[k]}">${c.custo[k]}</span>`).join("");
    return `<div class="carta nv${c.nv} ${extra}" data-cor="${c.cor}" data-card="${id}" ${attrs} title="Carta de ${M.NOME[c.cor]}${c.pts ? `, ${c.pts} ponto${c.pts > 1 ? "s" : ""}` : ""}"><div class="faixa"></div><div class="topo"><span class="pts">${c.pts || ""}</span>${gema(c.cor, 26)}</div><i class="gema grande ${c.cor}" style="--s:40px"></i><div class="custos">${custos}</div><span class="mini">${["I", "II", "III"][c.nv]}</span></div>`;
  }
  function patronoHTML(id) {
    const p = M.PATRONOS[id];
    return `<div class="patrono" data-pat="${id}" title="${h(p.nome)}: visita quem tiver esses descontos"><div class="row" style="justify-content:space-between;gap:4px"><span class="pn">${h(p.nome)}</span><span class="pp">${p.pts}</span></div><div class="pede">${M.CORES.filter((c) => p.pede[c]).map((c) => `<span class="pq" style="background:${COR_HEX[c]}">${p.pede[c]}</span>`).join("")}</div></div>`;
  }
  $("vitrine").innerHTML = M.TODAS.map((c) => gema(c, 44)).join("");

  // ---------- telas ----------
  function show(id) { for (const s of ["home", "lobby", "game"]) $(s).classList.toggle("hidden", s !== id); }
  const seg = (el, ops, atual, attr, dis) => ($(el).innerHTML = ops.map(([v, t]) => `<button ${attr}="${v}" class="${String(atual) === String(v) ? "on" : ""}" ${dis}>${t}</button>`).join(""));
  function renderLobby() {
    const isHost = ME && S.host === ME.id, dis = isHost ? "" : "disabled", humanos = S.players.filter((p) => !p.bot).length;
    $("count").textContent = `(${humanos} + ${S.config.robos} robô${S.config.robos === 1 ? "" : "s"}, máx. 4)`;
    $("plist").innerHTML = S.players.filter((p) => !p.bot).map((p) => `<div class="pl ${ME && p.id === ME.id ? "me" : ""}"><i class="dot ${p.online ? "on" : ""}"></i>${p.avatar} ${p.id === S.host ? "👑 " : ""}${h(p.name)}${isHost && p.id !== ME.id ? `<button class="small ghost" data-kick="${p.id}" style="margin-left:auto">✕</button>` : ""}</div>`).join("")
      + Array.from({ length: S.config.robos }, (_, i) => `<div class="pl muted">🤖 Robô ${i + 1}</div>`).join("");
    seg("cTempo", [[60, "1 min"], [90, "1,5 min"], [120, "2 min"], [0, "Sem limite"]], S.config.tempo, "data-tempo", dis);
    seg("cRobos", Array.from({ length: Math.max(1, 5 - humanos) }, (_, i) => [i, String(i)]).slice(0, 4), S.config.robos, "data-robos", dis);
    $("startBox").innerHTML = isHost ? `<button class="primary" id="btnStart" style="width:100%">💎 Abrir o mercado</button>` : `<p class="muted">Esperando o organizador começar…</p>`;
    if ($("btnStart")) $("btnStart").onclick = () => act("start");
  }
  const setCfg = (c) => { const cfg = { ...S.config, ...c }; store.set("mercadores:cfg", cfg); act("config", { config: cfg }); };
  document.addEventListener("click", (e) => {
    const b = e.target.closest("button"); if (!b || b.disabled) return;
    if (b.dataset.tempo && S) setCfg({ tempo: +b.dataset.tempo });
    else if (b.dataset.robos != null && S) setCfg({ robos: +b.dataset.robos });
    else if (b.dataset.kick) act("kick", { id: b.dataset.kick });
  });

  // ---------- rede ----------
  $("hName").value = store.get("galera:name") || "";
  if (urlCode) $("hCode").value = urlCode.toUpperCase();
  function enter(r) {
    if (!r.ok) { $("hErr").textContent = r.error; return; }
    ME = { code: r.code, id: r.id, token: r.token };
    if (r.id) store.set("mercadores:" + r.code, ME);
    history.replaceState(null, "", "/mercadores/?sala=" + r.code);
    $("roomTag").classList.remove("hidden"); $("rCode").textContent = r.code;
  }
  $("btnCreate").onclick = () => { const name = $("hName").value.trim(); store.set("galera:name", name); socket.emit("create", { name, config: store.get("mercadores:cfg") || {} }, enter); };
  $("btnJoin").onclick = () => {
    const name = $("hName").value.trim(), code = $("hCode").value.trim().toUpperCase(); store.set("galera:name", name);
    if (code.length !== 5) return ($("hErr").textContent = "O código tem 5 letras.");
    const saved = store.get("mercadores:" + code) || {};
    socket.emit("join", { code, name, id: saved.id, token: saved.token }, enter);
  };
  $("btnWatch").onclick = () => { const code = $("hCode").value.trim().toUpperCase(); if (code.length !== 5) return ($("hErr").textContent = "Coloque o código da sala."); socket.emit("join", { code, watch: true }, enter); };
  $("btnInvite").onclick = async () => { const link = location.origin + "/mercadores/?sala=" + ME.code; try { await navigator.clipboard.writeText(link); toast("Convite copiado! Manda no grupo."); } catch { prompt("Copie o convite:", link); } };
  socket.on("connect", () => {
    const code = urlCode ? urlCode.toUpperCase() : null, saved = code && store.get("mercadores:" + code);
    if (ME) socket.emit("join", { code: ME.code, watch: !ME.id, id: ME.id, token: ME.token }, () => {});
    else if (saved && saved.id) socket.emit("join", { code, id: saved.id, token: saved.token }, (r) => { if (r.ok) enter(r); else { show("home"); $("hErr").textContent = r.error; } });
    else show("home");
  });
  socket.on("removido", () => { toast("O organizador tirou você da sala."); ME = null; S = null; history.replaceState(null, "", "/mercadores/"); $("roomTag").classList.add("hidden"); show("home"); });
  socket.on("state", (st) => {
    relogio.doEstado(st.now);
    const antes = S; S = st;
    if (!antes || antes.phase !== "jogando" && st.phase === "jogando" || st.phase === "lobby") anterior = null; // jogo novo: nada voa do jogo velho
    if (st.phase === "lobby") { $("over").classList.add("hidden"); show("lobby"); renderLobby(); return; }
    show("game");
    const minha = minhaVez();
    if (!minha) { pedras = []; carta = null; }
    if (!(st.jogo && st.jogo.devolver === (ME && ME.id))) devolve = {};
    if (minha && (!antes || !antes.jogo || antes.jogo.vez !== ME.id)) toast(st.jogo.devolver ? "Devolva pedras até ficar com 10." : "Sua vez!");
    desenhar();
    if (st.phase === "fim") mostrarFim(); else $("over").classList.add("hidden");
  });
  const nomeDe = (id) => { const p = S && S.players.find((x) => x.id === id); return p ? p.name : "?"; };
  const minhaVez = () => !!(S && S.jogo && ME && ME.id && S.phase === "jogando" && S.jogo.vez === ME.id);
  const eu = () => (S && S.jogo && ME && ME.id ? S.jogo.J[ME.id] : null);
  const jogar = async (acao) => { const ok = await act("jogada", { acao }); if (ok) { pedras = []; carta = null; devolve = {}; } };

  // ---------- desenho ----------
  function desenhar() {
    if (!S || !S.jogo) return;
    const G = S.jogo, minha = minhaVez(), j = eu(), agora = relogio.agora();
    const podeComprar = (id) => j && M.pagamento(j, M.CARTAS[id]);
    // tabuleiro: patronos em cima, depois os níveis III, II e I (o monte à esquerda)
    const antes = fotografar();
    let t = `<div class="linha pats">${G.patronos.map(patronoHTML).join("") || `<span class="muted">Os patronos já foram todos.</span>`}</div>`;
    for (const nv of [2, 1, 0]) {
      t += `<div class="linha"><div class="monte nv${nv} ${carta && carta.monte === nv ? "sel" : ""}" data-monte="${nv}">${["I", "II", "III"][nv]}<small>${G.montes[nv]} no monte</small></div>`;
      t += G.mesa[nv].map((id, i) => id == null ? `<div class="vazio"></div>` : cartaHTML(id, `${carta && carta.de === "mesa" && carta.nv === nv && carta.i === i ? "sel" : ""} ${minha && podeComprar(id) ? "pode" : ""}`, `data-nv="${nv}" data-i="${i}"`)).join("") + `</div>`;
    }
    $("tab").innerHTML = t;
    // banco
    $("banco").innerHTML = M.TODAS.map((c) => {
      const n = G.banco[c], k = pedras.filter((x) => x === c).length;
      return `<div class="ficha ${c} ${k ? "sel" : ""} ${!n ? "vazia" : ""} ${c === M.OURO ? "ouro" : ""}" data-ficha="${c}" title="${M.NOME[c]}${c === M.OURO ? " (só vem quando você reserva)" : ""}">${gema(c, 34)}<span class="n">${n}</span>${k === 2 ? `<span class="x2">×2</span>` : ""}</div>`;
    }).join("");
    // jogadores
    $("jogs").innerHTML = S.players.map((p) => {
      const J = G.J[p.id]; if (!J) return "";
      const b = Object.fromEntries(M.CORES.map((c) => [c, 0])); for (const id of J.cartas) b[M.CARTAS[id].cor]++;
      const vez = G.vez === p.id, pr = S.prazo && S.prazo.quem === p.id && S.prazo.ate ? Math.max(0, (S.prazo.ate - agora) / S.prazo.total) : null;
      const inv = M.TODAS.map((c) => `<div class="it" data-inv="${p.id}-${c}">${c === M.OURO ? `<span class="bon" style="visibility:hidden">0</span>` : `<span class="bon" data-bon="${p.id}-${c}" style="background:${COR_HEX[c]}" title="desconto de ${M.NOME[c]}">${b[c]}</span>`}${gema(c, 22)}<span class="qt">${J.f[c]}</span></div>`).join("");
      const meu = ME && p.id === ME.id;
      const res = J.res.map((r, i) => r.id != null ? cartaHTML(r.id, `${meu && carta && carta.de === "res" && carta.i === i ? "sel" : ""} ${meu && minha && podeComprar(r.id) ? "pode" : ""}`, meu ? `data-res="${i}"` : "") : `<div class="costas monte nv${r.nv}">${["I", "II", "III"][r.nv]}</div>`).join("");
      const tot = M.soma(J.f);
      return `<div class="jog ${vez ? "vez" : ""}" data-jog="${p.id}"><div class="cab"><span class="av">${p.avatar}</span><div>${h(p.name)}${meu ? " (você)" : ""}<br><small class="muted">${J.cartas.length} carta${J.cartas.length === 1 ? "" : "s"} · ${tot}/10 pedras${J.pat.length ? ` · ${J.pat.map((x) => "🎩 " + h(M.PATRONOS[x].nome)).join(", ")}` : ""}</small></div><span class="ptsj" data-pts="${p.id}">${J.pts}</span></div><div class="inv">${inv}</div>${res ? `<div class="res"><small class="muted">Reservas:</small>${res}</div>` : ""}${pr != null ? `<span class="barra" data-ate="${S.prazo.ate}" data-total="${S.prazo.total}" style="width:${pr * 100}%"></span>` : ""}</div>`;
    }).join("");
    // histórico
    $("log").innerHTML = S.log.slice().reverse().map((l) => `<div>${h(l.text)}</div>`).join("");
    desenharAcoes();
    animar(antes, G);
  }

  // ---------- animações ----------
  // Antes de redesenhar, guarda onde estava cada coisa (fichas do banco, cartas, patronos, inventários) e o estado
  // anterior; depois compara: o que saiu do banco voa para o jogador, o que voltou voa para o banco, a carta comprada
  // voa da mesa para o desconto da cor dela, a reservada para a área de reservas, o patrono para quem ele visitou.
  let anterior = null; // o estado do jogo no último desenho
  const calmo = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const ret = (el) => el && el.getBoundingClientRect();
  const sel = (q) => document.querySelector(q);
  function fotografar() {
    const r = { fichas: {}, cartas: {}, pats: {}, montes: {} };
    document.querySelectorAll("[data-ficha]").forEach((el) => (r.fichas[el.dataset.ficha] = ret(el)));
    document.querySelectorAll(".carta[data-card]").forEach((el) => (r.cartas[el.dataset.card] = { rect: ret(el), html: el.outerHTML }));
    document.querySelectorAll("[data-pat]").forEach((el) => (r.pats[el.dataset.pat] = { rect: ret(el), html: el.outerHTML }));
    document.querySelectorAll("[data-monte]").forEach((el) => (r.montes[el.dataset.monte] = ret(el)));
    return r;
  }
  // um clone que voa de "de" (rect) até o centro de "para" (rect), encolhendo para "escala"
  function voar(html, de, para, { atraso = 0, ms = 650, escala = 0.4, giro = 0 } = {}) {
    if (!de || !para || calmo) return;
    const tmp = document.createElement("div"); tmp.innerHTML = html;
    const el = tmp.firstElementChild; if (!el) return;
    el.classList.remove("sel", "pode", "entra"); el.classList.add("voa");
    Object.assign(el.style, { left: de.left + "px", top: de.top + "px", width: de.width + "px", height: de.height + "px", animation: "none" });
    document.body.appendChild(el);
    const dx = para.left + para.width / 2 - (de.left + de.width / 2), dy = para.top + para.height / 2 - (de.top + de.height / 2);
    const meio = `translate(${dx * 0.5}px, ${dy * 0.5 - 60}px) scale(${(1 + escala) / 2 + 0.1}) rotate(${giro / 2}deg)`; // sobe num arco
    const a = el.animate([
      { transform: "translate(0,0) scale(1)", opacity: 1 },
      { transform: meio, opacity: 1, offset: 0.5 },
      { transform: `translate(${dx}px, ${dy}px) scale(${escala}) rotate(${giro}deg)`, opacity: 0.2 },
    ], { duration: ms, delay: atraso, easing: "cubic-bezier(.45,.05,.3,1)", fill: "both" });
    a.onfinish = () => el.remove();
    setTimeout(() => el.remove(), ms + atraso + 200);
  }
  const fichaVoo = (c) => `<div class="ficha ${c} voo">${gema(c)}</div>`;
  function pulsar(el, atraso = 0) { if (!el || calmo) return; setTimeout(() => { el.classList.remove("muda"); void el.offsetWidth; el.classList.add("muda"); }, atraso); }
  function animar(foto, G) {
    const A = anterior; anterior = JSON.parse(JSON.stringify(G));
    if (!A || !foto || calmo) {
      // primeira vez: as cartas da mesa entram viradas, uma depois da outra
      if (!A) document.querySelectorAll(".tabuleiro .carta").forEach((el, k) => { el.classList.add("entra"); el.style.animationDelay = k * 40 + "ms"; });
      return;
    }
    const naMesaAntes = new Set(A.mesa.flat().filter((x) => x != null));
    let atrasoCarta = 0;
    for (const pid of Object.keys(G.J)) {
      const j = G.J[pid], ja = A.J[pid]; if (!ja) continue;
      // cartas compradas: da mesa (ou da reserva) para o desconto da cor
      for (const id of j.cartas.filter((x) => !ja.cartas.includes(x))) {
        const f = foto.cartas[id], cor = M.CARTAS[id].cor, alvo = sel(`[data-bon="${pid}-${cor}"]`);
        if (f) voar(f.html, f.rect, ret(alvo), { escala: 0.25, giro: -8, ms: 750, atraso: atrasoCarta });
        pulsar(alvo, 750 + atrasoCarta); atrasoCarta += 120;
      }
      // reservas novas: da mesa (ou do monte) para a área de reservas
      const resAntes = new Set(ja.res.map((r) => r.id).filter((x) => x != null));
      j.res.forEach((r, i) => {
        if (r.id != null && resAntes.has(r.id)) return;
        if (r.id == null && i < ja.res.length) return;
        const alvo = r.id != null ? sel(`.jog[data-jog="${pid}"] [data-card="${r.id}"]`) : sel(`.jog[data-jog="${pid}"] .res > :last-child`);
        const f = r.id != null ? foto.cartas[r.id] : null, de = f ? f.rect : foto.montes[r.nv != null ? r.nv : M.CARTAS[r.id].nv];
        if (alvo && de) { alvo.style.opacity = "0"; setTimeout(() => (alvo.style.opacity = ""), 700); voar(f ? f.html : `<div class="monte nv${r.nv != null ? r.nv : M.CARTAS[r.id].nv}"></div>`, de, ret(alvo), { escala: 0.75, ms: 700 }); }
      });
      // fichas: banco -> jogador (pegou, ou ganhou ouro na reserva) e jogador -> banco (pagou ou devolveu)
      let k = 0;
      for (const c of M.TODAS) {
        const d = j.f[c] - ja.f[c], it = sel(`[data-inv="${pid}-${c}"]`), banco = foto.fichas[c];
        for (let n = 0; n < Math.abs(d); n++, k++) {
          if (d > 0) voar(fichaVoo(c), banco && { left: banco.left + 13, top: banco.top + 13, width: 40, height: 40 }, ret(it), { atraso: k * 90, escala: 0.6, giro: 200, ms: 600 });
          else voar(fichaVoo(c), ret(it), banco, { atraso: 150 + k * 70, escala: 1.1, giro: -200, ms: 600 });
        }
        if (d) { pulsar(it && it.querySelector(".qt"), 600 + k * 90); pulsar(sel(`[data-ficha="${c}"] .n`), 300 + k * 70); }
      }
      // patrono que visitou: voa para o jogador
      for (const pat of j.pat.filter((x) => !ja.pat.includes(x))) { const f = foto.pats[pat]; if (f) voar(f.html, f.rect, ret(sel(`[data-pts="${pid}"]`)), { escala: 0.3, ms: 900, atraso: 500 }); }
      if (j.pts !== ja.pts) pulsar(sel(`[data-pts="${pid}"]`), 800);
    }
    // carta nova na mesa: vira saindo do monte
    document.querySelectorAll(".tabuleiro .carta[data-card]").forEach((el) => { if (!naMesaAntes.has(+el.dataset.card)) { el.classList.add("entra"); el.style.animationDelay = "350ms"; } });
  }
  function desenharAcoes() {
    const G = S.jogo, minha = minhaVez(), j = eu();
    let aviso = "", classe = "", html = "";
    if (minha && G.devolver === ME.id) {
      const excesso = M.soma(j.f) - M.MAX_FICHAS, dado = M.soma(devolve);
      aviso = `Você passou de 10: devolva ${excesso} (${dado}/${excesso}).`; classe = "ruim";
      html = `<div class="row" style="gap:6px">${M.TODAS.filter((c) => j.f[c]).map((c) => `<button class="small" data-dev="${c}">${gema(c, 18)} ${devolve[c] || 0}/${j.f[c]}</button>`).join("")}</div>
        <button class="primary" id="bDev" ${dado === excesso ? "" : "disabled"}>Devolver</button><button class="ghost small" id="bDevLimpa">Limpar</button>`;
    } else if (minha) {
      if (carta) {
        const id = carta.monte != null ? null : carta.de === "res" ? j.res[carta.i].id : G.mesa[carta.nv][carta.i];
        const pode = id != null && M.pagamento(j, M.CARTAS[id]), reservavel = carta.de !== "res" && j.res.length < M.MAX_RES;
        aviso = carta.monte != null ? `Topo do monte ${["I", "II", "III"][carta.monte]}: só dá para reservar.` : pode ? "Dá para comprar essa carta!" : `Faltam ${M.faltam(j, M.CARTAS[id])} pedra(s) para essa carta.`;
        classe = pode ? "bom" : "";
        html = `${id != null ? `<button class="primary" id="bCompra" ${pode ? "" : "disabled"}>🛒 Comprar</button>` : ""}${carta.de !== "res" ? `<button id="bReserva" ${reservavel ? "" : "disabled"}>📌 Reservar ${G.banco.o ? "(+1 ouro)" : "(sem ouro)"}</button>` : ""}<button class="ghost small" id="bLimpa">Cancelar</button>`;
      } else if (pedras.length) {
        const ok = validasPedras();
        aviso = ok ? "Pronto para pegar." : "Escolha 3 cores diferentes (ou 2 iguais).";
        classe = ok ? "bom" : "";
        html = `<button class="primary" id="bPega" ${ok ? "" : "disabled"}>💎 Pegar ${pedras.map((c) => gema(c, 16)).join("")}</button><button class="ghost small" id="bLimpa">Limpar</button>`;
      } else {
        aviso = "Sua vez: toque nas pedras do banco ou numa carta.";
        html = `<button class="ghost small" id="bPassa">Passar a vez</button>`;
      }
    } else if (S.phase === "jogando") aviso = G.devolver ? `${h(nomeDe(G.devolver))} está devolvendo pedras…` : `Vez de ${h(nomeDe(G.vez))}.${G.ultimaRodada ? " 🔔 Última rodada!" : ""}`;
    $("aviso").innerHTML = aviso; $("aviso").className = "aviso " + classe;
    $("acoes").innerHTML = html;
  }
  // 1 a 3 cores diferentes (menos de 3 só se o banco não tiver), ou 2 da mesma com 4+ no banco
  function validasPedras() {
    const B = S.jogo.banco;
    if (pedras.length === 2 && pedras[0] === pedras[1]) return B[pedras[0]] >= 4;
    const disp = M.CORES.filter((c) => B[c] > 0).length;
    return new Set(pedras).size === pedras.length && pedras.length === Math.min(3, disp);
  }
  setInterval(() => { const agora = relogio.agora(); document.querySelectorAll(".jog .barra").forEach((b) => (b.style.width = Math.max(0, ((+b.dataset.ate - agora) / +b.dataset.total) * 100) + "%")); }, 250);

  // ---------- toques ----------
  document.addEventListener("click", (e) => {
    if (!S || !S.jogo || !minhaVez()) return;
    const G = S.jogo, j = eu();
    const f = e.target.closest("[data-ficha]"), cm = e.target.closest(".carta[data-nv]"), mt = e.target.closest("[data-monte]"), rs = e.target.closest("[data-res]"), dv = e.target.closest("[data-dev]");
    if (G.devolver === ME.id) {
      if (dv) { const c = dv.dataset.dev, excesso = M.soma(j.f) - M.MAX_FICHAS; devolve[c] = ((devolve[c] || 0) + 1) % (j.f[c] + 1); if (M.soma(devolve) > excesso) devolve[c] = 0; desenharAcoes(); }
      else if (e.target.closest("#bDev")) jogar({ tipo: "devolver", fichas: devolve });
      else if (e.target.closest("#bDevLimpa")) { devolve = {}; desenharAcoes(); }
      return;
    }
    if (f) {
      const c = f.dataset.ficha; if (c === M.OURO || !G.banco[c]) return;
      carta = null;
      const k = pedras.filter((x) => x === c).length;
      if (k === 0) { if (pedras.length === 2 && pedras[0] === pedras[1]) pedras = []; if (pedras.length < 3) pedras.push(c); }
      else if (k === 1 && pedras.length === 1 && G.banco[c] >= 4) pedras.push(c); // segundo toque na mesma: 2 dela
      else pedras = pedras.filter((x) => x !== c);
      desenhar(); return;
    }
    if (cm) { pedras = []; carta = { de: "mesa", nv: +cm.dataset.nv, i: +cm.dataset.i }; desenhar(); return; }
    if (mt) { if (!G.montes[+mt.dataset.monte]) return; pedras = []; carta = { monte: +mt.dataset.monte }; desenhar(); return; }
    if (rs) { pedras = []; carta = { de: "res", i: +rs.dataset.res }; desenhar(); return; }
    if (e.target.closest("#bPega")) jogar({ tipo: "pedras", cores: pedras });
    else if (e.target.closest("#bCompra")) jogar(carta.de === "res" ? { tipo: "comprar", de: "res", i: carta.i } : { tipo: "comprar", de: "mesa", nv: carta.nv, i: carta.i });
    else if (e.target.closest("#bReserva")) jogar(carta.monte != null ? { tipo: "reservar", nv: carta.monte, i: -1 } : { tipo: "reservar", nv: carta.nv, i: carta.i });
    else if (e.target.closest("#bLimpa")) { pedras = []; carta = null; desenhar(); }
    else if (e.target.closest("#bPassa")) { if (confirm("Passar a vez sem fazer nada?")) jogar({ tipo: "passar" }); }
  });

  // ---------- fim ----------
  function mostrarFim() {
    const G = S.jogo, f = G.fim; if (!f) return;
    const isHost = ME && S.host === ME.id;
    const linhas = f.rank.map((id, k) => { const p = S.players.find((x) => x.id === id) || { avatar: "?", name: "?" }; return `<div class="fimlin"><b>${k + 1}º</b><span style="font-size:20px">${p.avatar}</span><b>${h(p.name)}</b><span class="muted">${G.J[id].cartas.length} cartas</span><span class="pts">${G.J[id].pts}</span></div>`; }).join("");
    $("overBox").innerHTML = `<h2>👑 ${h(nomeDe(f.vencedor))} venceu!</h2>${linhas}
      <div class="row" style="margin-top:14px">${isHost ? `<button class="primary" id="btnAgain">Jogar de novo</button><button id="btnLobby">Voltar pra sala</button>` : `<span class="muted">Esperando o organizador…</span>`}<button class="ghost" id="btnVer">Ver a mesa</button></div>`;
    $("over").classList.remove("hidden");
    if (ME && f.vencedor === ME.id && !mostrarFim.festa) { mostrarFim.festa = true; Comum.confetti(["#2f6fe0", "#1fa463", "#d63045", "#f2c14e", "#eef3f8"]); }
    if ($("btnAgain")) $("btnAgain").onclick = () => { mostrarFim.festa = false; act("start"); };
    if ($("btnLobby")) $("btnLobby").onclick = () => { mostrarFim.festa = false; act("lobby"); };
    $("btnVer").onclick = () => $("over").classList.add("hidden");
  }
  if (!urlCode) show("home");
})();
