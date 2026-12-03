// Mercadores da Vila — os componentes da tela, cada um uma função que devolve HTML a partir do estado (nenhum guarda
// estado próprio). Carta, monte, patrono, pilha do banco, ficha, adversário, patrimônio, reservas e a conta da compra.
(function (root) {
  const M = root.Mercadores, A = root.MercArte, h = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
  const ROMANO = ["I", "II", "III"];
  const NOMES = { b: "diamante", a: "safira", g: "esmeralda", v: "rubi", p: "ônix", o: "ouro" };
  const PLURAL = { b: "diamantes", a: "safiras", g: "esmeraldas", v: "rubis", p: "ônix", o: "ouros" };
  const ESTRELA = `<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="m12 2 3 6.5 7 .8-5.2 4.8 1.4 7L12 17.6 5.8 21l1.4-7L2 9.3l7-.8Z"/></svg>`;
  const I_CARTA = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><rect x="6" y="3" width="12" height="18" rx="2"/></svg>`;
  const I_FICHA = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3"/></svg>`;
  const bonusDe = (J) => { const b = Object.fromEntries(M.CORES.map((c) => [c, 0])); for (const id of J.cartas) b[M.CARTAS[id].cor]++; return b; };

  function descreverCarta(c) {
    const custo = M.CORES.filter((k) => c.custo[k]).map((k) => `${c.custo[k]} ${c.custo[k] > 1 ? PLURAL[k] : NOMES[k]}`).join(", ");
    return `Carta nível ${ROMANO[c.nv]}, ${A.arteDe(c).nome}: dá desconto de ${NOMES[c.cor]}${c.pts ? `, ${c.pts} ponto${c.pts > 1 ? "s" : ""}` : ""}. Custa ${custo}.`;
  }
  // a carta (botão): pontos e pedra de bônus no alto, cena no meio, custo na vertical embaixo
  function carta(id, { classe = "", attrs = "" } = {}) {
    const c = M.CARTAS[id];
    const custos = M.CORES.filter((k) => c.custo[k]).map((k) => `<span class="custo">${A.gema(k, 12)}${c.custo[k]}</span>`).join("");
    return `<button class="carta nv${c.nv} ${classe}" data-card="${id}" data-cor="${c.cor}" ${attrs} aria-label="${h(descreverCarta(c))}">${A.arteCarta(c)}<span class="faixa"><span class="c-pts">${c.pts || ""}</span><span class="c-bonus">${A.gema(c.cor, 20)}</span></span><span class="custos">${custos}</span><span class="nivel">${ROMANO[c.nv]}</span></button>`;
  }
  const monte = (nv, n, { sel = false, livre = true } = {}) => `<button class="monte nv${nv} ${sel ? "sel" : ""}" data-monte="${nv}" ${n ? "" : "disabled"} aria-label="Monte nível ${ROMANO[nv]}, ${n} cartas">${A.verso(nv)}<b class="m-nv">${ROMANO[nv]}</b><small class="m-qt">${n}</small></button>`;
  // o patrono: retrato, pontos e o que pede (com o quanto você já tem)
  function nobre(id, J, { sel = false } = {}) {
    const p = M.PATRONOS[id], b = J ? bonusDe(J) : null;
    const req = M.CORES.filter((c) => p.pede[c]).map((c) => { const tem = b ? Math.min(b[c], p.pede[c]) : null, ok = b && b[c] >= p.pede[c]; return `<span class="req-chip ${ok ? "ok" : ""}" title="${NOMES[c]}">${A.gema(c, 11)}${b ? `${tem}/` : ""}${p.pede[c]}</span>`; }).join("");
    const falta = b ? M.CORES.reduce((s, c) => s + Math.max(0, (p.pede[c] || 0) - b[c]), 0) : 99;
    return `<button class="nobre ${falta <= 2 ? "perto" : ""} ${sel ? "sel" : ""}" data-pat="${id}" aria-label="Patrono ${h(p.nome)}, ${p.pts} pontos${b ? `, faltam ${falta} descontos` : ""}">${A.retrato(id, p.nome, 64)}<span class="np"><span class="nn">${h(p.nome)}</span><span class="req">${req}</span></span><span class="pts">${p.pts}</span></button>`;
  }
  const token = (c, extra = "") => `<span class="token ${c} ${extra}">${A.gema(c, 14)}</span>`;
  function pilhaBanco(c, n, k, { livre = true, usa = 0 } = {}) {
    const rot = c === "o" ? `Ouro: ${n} no banco (só vem quando você reserva)` : `${NOMES[c]}: ${n} no banco${k ? `, ${k} escolhida${k > 1 ? "s" : ""}` : ""}`;
    // a pilha de verdade: uma ficha empilhada para cada uma que sobra no banco (até 7), a pedra na de cima
    const altura = Math.min(n, 7), torre = Array.from({ length: altura }, (_, i) => `<span class="disco" style="--i:${i}"></span>`).join("");
    return `<button class="pilha ${c} ${n === 0 ? "n0" : ""} ${k ? "sel" : ""} ${usa ? "usa" : ""}" style="--c:var(--g-${c});--h:${Math.max(altura - 1, 0)}" data-ficha="${c}" ${livre ? "" : "disabled"} aria-label="${h(rot)}" aria-pressed="${k ? "true" : "false"}"><span class="torre">${torre || '<span class="disco vazio"></span>'}<span class="topo-gema">${A.gema(c, 26)}</span></span><span class="qt">${n}</span>${k > 1 ? `<span class="x">×${k}</span>` : ""}${k || usa ? `<span class="ok-tag" aria-hidden="true">✓</span>` : ""}</button>`;
  }
  // adversário compacto: bônus (cartas, retângulos) e fichas (círculos) por cor, reservas e patronos
  // adversário: avatar, nome, pontos e a barra até 15; as cartas compradas em pilhinhas por cor (retângulos, com o
  // desconto), as fichas (círculos), as reservas como versos de carta (as escondidas só mostram o nível) e os retratos
  // dos patronos que já visitaram
  function adversario(p, J, idx, { vez = false, limite = M.MAX_FICHAS } = {}) {
    const b = bonusDe(J), total = M.soma(J.f);
    const pilhas = M.CORES.map((c) => `<span class="av-pilha ${b[c] ? "" : "zero"}" data-bon="${p.id}-${c}" title="${b[c]} carta${b[c] === 1 ? "" : "s"} de ${NOMES[c]} (desconto +${b[c]})" style="--c:var(--g-${c})">${b[c] > 1 ? '<i class="av-atras"></i>' : ""}<span class="av-carta">${A.gema(c, 12)}<b>${b[c]}</b></span></span>`).join("");
    const fichas = M.TODAS.map((c) => `<span class="av-ficha ${J.f[c] ? "" : "zero"}" data-inv="${p.id}-${c}" title="${J.f[c]} ficha${J.f[c] === 1 ? "" : "s"} de ${NOMES[c]}"><span class="token ${c}">${A.gema(c, 11)}</span><b>${J.f[c]}</b></span>`).join("");
    const res = [0, 1, 2].map((i) => { const r = J.res[i]; if (!r) return '<span class="av-res vazia"></span>'; const nv = r.id != null ? M.CARTAS[r.id].nv : r.nv; return `<span class="av-res">${A.verso(nv)}</span>`; }).join("");
    const pats = J.pat.map((id) => `<span class="av-pat" title="${h(M.PATRONOS[id].nome)}">${A.retrato(id, M.PATRONOS[id].nome, 22)}</span>`).join("");
    return `<button class="adv ${vez ? "vez" : ""}" data-adv="${p.id}" aria-label="${h(p.name)}: ${J.pts} pontos, ${J.cartas.length} cartas, ${total} fichas, ${J.res.length} reservas. Toque para ver tudo.">
      <span class="cab"><span class="av-avatar">${A.avatar(p.name, idx, p.bot, 40)}</span><span class="nome">${h(p.name)}<small>${vez ? '<span class="vez-tag">Jogando agora</span>' : p.online ? `${J.cartas.length} carta${J.cartas.length === 1 ? "" : "s"} · ${total}/${limite} fichas` : "desconectado"}</small></span><span class="pts" data-pts="${p.id}">${ESTRELA}${J.pts}</span></span>
      <span class="av-barra"><i style="width:${Math.min(100, (J.pts / M.META) * 100)}%"></i></span>
      <span class="av-pilhas">${pilhas}</span>
      <span class="av-fichas">${fichas}</span>
      <span class="av-rodape"><span class="av-reservas" data-res-adv="${p.id}">${res}</span><span class="av-pats">${pats || '<small>sem patronos</small>'}</span></span></button>`;
  }
  // o meu painel: pontos à esquerda, os cinco grupos de cor (+ ouro) no meio, as reservas à direita
  function patrimonio(p, J, idx, { vez = false, limite = M.MAX_FICHAS, podeComprar = () => false, selRes = null } = {}) {
    const b = bonusDe(J), total = M.soma(J.f);
    const eu = `<div class="eu ${vez ? "vez" : ""}">${A.avatar(p.name, idx, false, 46)}<div class="nome">${h(p.name)}${vez ? `<span class="vez-tag">Sua vez</span>` : ""}</div><div class="pontos"><b data-pts="${p.id}">${J.pts}</b><span>/ ${M.META} pontos</span></div><div class="barra" role="progressbar" aria-valuemin="0" aria-valuemax="${M.META}" aria-valuenow="${J.pts}"><i style="width:${Math.min(100, (J.pts / M.META) * 100)}%"></i></div><div class="extra"><span>Patronos: <b>${J.pat.length}</b></span><span>${J.cartas.length} carta${J.cartas.length === 1 ? "" : "s"}</span></div></div>`;
    const grupos = M.CORES.map((c) => {
      const n = b[c], minis = n ? Array.from({ length: Math.min(n, 4) }, (_, k) => `<span class="mini" style="left:${k * 4}px;top:${(Math.min(n, 4) - 1 - k) * 2}px">${A.gema(c, 12)}</span>`).join("") : `<span class="mini vazia" style="left:0;top:0"></span>`;
      return `<button class="grupo ${c}" data-grupo="${c}" aria-label="${NOMES[c]}: ${n} cartas (desconto +${n}), ${J.f[c]} fichas. Toque para ver as cartas."><span class="pilha-cartas" data-bon="${p.id}-${c}">${minis}<span class="bonus-tag" title="Desconto permanente">+${n}</span></span><span class="ficha-linha" data-inv="${p.id}-${c}">${token(c)}<span class="qt">${J.f[c]}</span></span></button>`;
    }).join("") + `<div class="grupo o" aria-label="Ouro: ${J.f.o} fichas"><span class="pilha-cartas" style="display:grid;place-items:center"></span><span class="ficha-linha" data-inv="${p.id}-o">${token("o")}<span class="qt">${J.f.o}</span></span></div>
      <div class="total-fichas ${total >= limite ? "cheio" : ""}"><span>Fichas</span><b>${total}/${limite}</b></div>`;
    const slots = [0, 1, 2].map((i) => { const r = J.res[i]; return `<div class="slot" ${r ? "" : `aria-label="Vaga de reserva livre"`}>${r ? carta(r.id, { classe: `${podeComprar(r.id) ? "pode" : ""} ${selRes === i ? "sel" : ""}`, attrs: `data-res="${i}"` }) : ""}</div>`; }).join("");
    return `${eu}<div class="grupos">${grupos}</div><div class="reservas"><h4>Suas reservas — ${J.res.length}/${M.MAX_RES}</h4><div class="slots" data-slots="${p.id}">${slots}</div></div>`;
  }
  // a conta da compra (tabela) e a mensagem do que falta
  function contaCompra(J, id) {
    const c = M.CARTAS[id], k = M.custoEfetivo(J, c), b = bonusDe(J);
    const linhas = M.CORES.map((cor) => {
      const l = k.linhas.find((x) => x.c === cor) || { orig: 0, desc: 0, apagar: 0, tem: J.f[cor], falta: 0 };
      const caixa = !l.orig ? "" : l.falta ? "falta" : l.apagar ? "paga" : "livre";
      return `<tr class="${l.orig ? "" : "nada"}"><td>${A.gema(cor, 18)}<span class="sr">${NOMES[cor]}</span></td><td>${l.orig}</td><td class="${l.desc ? "desc" : ""}">−${Math.min(l.orig, b[cor]) || 0}</td><td><span class="pagar ${caixa}" title="${l.orig ? `você tem ${l.tem}${l.falta ? `, faltam ${l.falta}` : ""}` : ""}">${l.apagar}</span></td></tr>`;
    }).join("");
    const faltas = k.linhas.filter((l) => l.falta);
    let msg;
    if (k.pode) msg = `<div class="msg ok msg-icone"><span class="bola">✓</span>Você possui os recursos necessários${k.ouro ? ` (usando ${k.ouro} ouro como coringa)` : ""}.</div>`;
    else {
      const lista = faltas.map((l) => `${l.falta} ${l.falta > 1 ? PLURAL[l.c] : NOMES[l.c]}`).join(" e ");
      msg = `<div class="msg bad msg-icone"><span class="bola">!</span>Você precisa de mais ${lista}${J.f.o ? ` (seu${J.f.o > 1 ? "s" : ""} ${J.f.o} ouro já entra${J.f.o > 1 ? "m" : ""} na conta)` : ""}.</div>`;
    }
    return `<table class="tabela-custo compra"><thead><tr><th>Gema</th><th>Custo</th><th>Bônus</th><th>A pagar</th></tr></thead><tbody>${linhas}</tbody></table>${k.ouro ? `<div class="ouro-linha">${A.gema("o", 16)} ${k.ouro} ouro entra como coringa</div>` : ""}${msg}`;
  }
  root.MercUI = { carta, monte, nobre, token, pilhaBanco, adversario, patrimonio, contaCompra, bonusDe, NOMES, PLURAL, ROMANO, ESTRELA, h, descreverCarta };
})(window);
