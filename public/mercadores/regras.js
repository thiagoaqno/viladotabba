// Mercadores da Vila — as regras. Usado pelo servidor (que confere cada jogada) e pelo navegador (que mostra o que dá
// para comprar). Jogo de 2 a 4: junte pedras, compre cartas que dão desconto para sempre e atraia patronos.
//   - Pedras: diamante (b), safira (a), esmeralda (g), rubi (v), ônix (p) e o ouro (o), que vale qualquer uma.
//   - Na vez, UMA ação: pegar até 3 pedras de cores diferentes; pegar 2 da mesma cor (só se tiver 4 ou mais dela no
//     banco); reservar uma carta (da mesa ou do topo de um monte) e ganhar 1 ouro; ou comprar uma carta (da mesa ou
//     reservada). Cada carta comprada é um desconto de 1 pedra da cor dela em todas as compras seguintes.
//   - No máximo 10 pedras na mão (o excesso volta para o banco) e 3 reservas.
//   - Patrono: no fim da vez, se os seus descontos cobrem o pedido dele, ele visita você sozinho (3 pontos).
//   - Chegou a 15 pontos: a rodada vai até o fim; ganha quem tiver mais pontos (empate: quem comprou menos cartas).
// As cartas e os patronos são nossos: gerados por uma semente fixa, os mesmos em todo jogo.
(function (root) {
  const CORES = ["b", "a", "g", "v", "p"], OURO = "o", TODAS = [...CORES, OURO];
  const NOME = { b: "diamante", a: "safira", g: "esmeralda", v: "rubi", p: "ônix", o: "ouro" };
  const META = 15, MAX_FICHAS = 10, MAX_RES = 3, VISIVEIS = 4;
  const FICHAS_POR_JOGADORES = { 2: 4, 3: 5, 4: 7 };

  // gerador fixo: as cartas são sempre as mesmas (só a ordem do monte muda a cada jogo)
  function semente(s) { return () => { s |= 0; s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  const misturar = (a, rnd) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  // moldes de custo por nível: [quantidades, pontos]
  const MOLDES = [
    [[[1, 1, 1, 1], 0], [[1, 1, 1, 2], 0], [[1, 2, 2], 0], [[1, 1, 3], 0], [[2, 2], 0], [[3], 0], [[1, 2], 0], [[4], 1]],
    [[[3, 2, 2], 1], [[3, 3, 2], 1], [[4, 2, 1], 2], [[5, 3], 2], [[5], 2], [[6], 3]],
    [[[7], 4], [[7, 3], 5], [[6, 3, 3], 4], [[5, 3, 3, 3], 3]],
  ];
  const CARTAS = [];
  (function () {
    const rnd = semente(20261130);
    for (let nv = 0; nv < 3; nv++) for (const cor of CORES) for (const [qtds, pts] of MOLDES[nv]) {
      // no nível 1 a carta nunca pede a própria cor; nos outros pode
      const outras = misturar(CORES.filter((c) => nv > 0 || c !== cor), rnd), custo = {};
      qtds.forEach((q, i) => (custo[outras[i]] = q));
      CARTAS.push({ id: CARTAS.length, nv, cor, pts, custo });
    }
  })();
  const NOMES_PATRONO = ["Dona Cida", "Seu Tabba", "Prefeito Zé", "Tia Lurdes", "Coronel Bento", "Madre Inês", "Doutor Ivo", "Dona Filó", "Mestre Juca", "Barão Lino"];
  // Os pedidos seguem o padrão clássico: cinco patronos pedem 4 + 4 de duas cores vizinhas e cinco pedem 3 + 3 + 3 de
  // três cores seguidas, na roda diamante → safira → esmeralda → rubi → ônix → diamante. Nenhum pedido se repete, mas
  // eles se sobrepõem: dá para cumprir dois de uma vez, e aí o jogador escolhe um (um patrono por turno).
  const PATRONOS = NOMES_PATRONO.map((nome, i) => {
    const k = i >> 1, pede = {};
    if (i % 2) for (const d of [0, 1]) pede[CORES[(k + d) % 5]] = 4;
    else for (const d of [0, 1, 2]) pede[CORES[(k + d) % 5]] = 3;
    return { id: i, nome, pts: 3, pede };
  });

  const vazio = () => Object.fromEntries(TODAS.map((c) => [c, 0]));
  const soma = (o) => Object.values(o).reduce((s, v) => s + v, 0);
  function novoJogo(ordem, rnd = Math.random) {
    const n = ordem.length, f = FICHAS_POR_JOGADORES[n] || 4, banco = vazio();
    for (const c of CORES) banco[c] = f; banco[OURO] = 5;
    const montes = [0, 1, 2].map((nv) => misturar(CARTAS.filter((c) => c.nv === nv).map((c) => c.id), rnd));
    const mesa = montes.map((m) => m.splice(0, VISIVEIS));
    const patronos = misturar(PATRONOS.map((p) => p.id), rnd).slice(0, n + 1);
    const J = {};
    for (const id of ordem) J[id] = { f: vazio(), cartas: [], res: [], pat: [] };
    return { banco, montes, mesa, patronos, J, ordem: ordem.slice(), vez: 0, rodada: 1, ultimaRodada: false, devolver: null, escolha: null, fim: null };
  }
  function bonus(j) { const b = Object.fromEntries(CORES.map((c) => [c, 0])); for (const id of j.cartas) b[CARTAS[id].cor]++; return b; }
  function pontos(j) { return j.cartas.reduce((s, id) => s + CARTAS[id].pts, 0) + j.pat.reduce((s, id) => s + PATRONOS[id].pts, 0); }
  // quanto custa de verdade (desconto, depois as pedras, o que faltar sai do ouro); null se não dá
  function pagamento(j, carta) {
    const b = bonus(j), paga = vazio(); let falta = 0;
    for (const c of CORES) { const precisa = Math.max(0, (carta.custo[c] || 0) - b[c]), usa = Math.min(precisa, j.f[c]); paga[c] = usa; falta += precisa - usa; }
    if (falta > j.f[OURO]) return null;
    paga[OURO] = falta; return paga;
  }
  // quantas pedras ainda faltam (contando o ouro que tem) para comprar
  function faltam(j, carta) {
    const b = bonus(j); let falta = 0;
    for (const c of CORES) falta += Math.max(0, (carta.custo[c] || 0) - b[c] - j.f[c]);
    return Math.max(0, falta - j.f[OURO]);
  }
  // a conta da compra, cor a cor: custo original, desconto, a pagar, o que tem, o que falta; e quanto ouro cobre
  function custoEfetivo(j, carta) {
    const b = bonus(j), linhas = [];
    let falta = 0;
    for (const c of CORES) {
      const orig = carta.custo[c] || 0; if (!orig) continue;
      const desc = Math.min(orig, b[c]), apagar = orig - desc, tem = j.f[c], usa = Math.min(apagar, tem), f = apagar - usa;
      linhas.push({ c, orig, desc, apagar, tem, usa, falta: f }); falta += f;
    }
    const ouro = Math.min(falta, j.f[OURO]);
    return { linhas, ouro, falta: falta - ouro, pode: falta <= j.f[OURO] };
  }
  const atende = (j, pat) => { const b = bonus(j); return CORES.every((c) => b[c] >= (PATRONOS[pat].pede[c] || 0)); };

  function repor(E, nv, i) { E.mesa[nv][i] = E.montes[nv].length ? E.montes[nv].pop() : null; }
  // aplica uma ação; devolve { erro } ou { texto } (o que aconteceu, para o histórico)
  function aplicar(E, pid, a = {}) {
    if (E.fim) return { erro: "O jogo acabou." };
    const j = E.J[pid];
    if (!j) return { erro: "Você não está no jogo." };
    if (E.escolha) { // mais de um patrono quis visitar: quem jogou escolhe um
      if (E.escolha.pid !== pid) return { erro: "Esperando outro jogador escolher o patrono." };
      const id = parseInt(a.id);
      if (a.tipo !== "patrono" || !E.escolha.opcoes.includes(id)) return { erro: "Escolha qual patrono vai visitar você." };
      E.escolha = null;
      return concluirVez(E, pid, receberPatrono(E, pid, id));
    }
    if (E.devolver) {
      if (E.devolver !== pid) return { erro: "Esperando outro jogador devolver pedras." };
      if (a.tipo !== "devolver") return { erro: `Você passou de ${MAX_FICHAS} pedras: devolva o excesso.` };
      const d = vazio(); for (const c of TODAS) d[c] = Math.max(0, parseInt((a.fichas || {})[c]) || 0);
      const excesso = soma(j.f) - MAX_FICHAS;
      if (soma(d) !== excesso) return { erro: `Devolva exatamente ${excesso} pedra${excesso > 1 ? "s" : ""}.` };
      for (const c of TODAS) if (d[c] > j.f[c]) return { erro: "Você não tem essas pedras." };
      for (const c of TODAS) { j.f[c] -= d[c]; E.banco[c] += d[c]; }
      E.devolver = null;
      return fecharVez(E, pid, `devolveu ${excesso} pedra${excesso > 1 ? "s" : ""}`);
    }
    if (E.ordem[E.vez] !== pid) return { erro: "Não é a sua vez." };
    let texto;
    if (a.tipo === "pedras") {
      const cores = [...new Set(Array.isArray(a.cores) ? a.cores : [])].filter((c) => CORES.includes(c));
      const dobro = Array.isArray(a.cores) && a.cores.length === 2 && a.cores[0] === a.cores[1] && CORES.includes(a.cores[0]);
      if (dobro) {
        const c = a.cores[0];
        if (E.banco[c] < 4) return { erro: "Duas da mesma cor só com 4 ou mais dela no banco." };
        E.banco[c] -= 2; j.f[c] += 2; texto = `pegou 2 de ${NOME[c]}`;
      } else {
        if (!cores.length || cores.length > 3 || cores.length !== a.cores.length) return { erro: "Escolha até 3 pedras de cores diferentes." };
        if (cores.some((c) => E.banco[c] < 1)) return { erro: "Acabou essa pedra no banco." };
        const disp = CORES.filter((c) => E.banco[c] > 0).length;
        if (cores.length < Math.min(3, disp)) return { erro: "Pegue 3 cores diferentes (menos só se o banco não tiver)." };
        for (const c of cores) { E.banco[c]--; j.f[c]++; }
        texto = "pegou " + cores.map((c) => NOME[c]).join(", ");
      }
    } else if (a.tipo === "reservar") {
      if (j.res.length >= MAX_RES) return { erro: `No máximo ${MAX_RES} reservas.` };
      const nv = parseInt(a.nv), i = parseInt(a.i);
      if (!(nv >= 0 && nv < 3)) return { erro: "Carta inválida." };
      let id, oculta = false;
      if (i === -1) { if (!E.montes[nv].length) return { erro: "Esse monte acabou." }; id = E.montes[nv].pop(); oculta = true; }
      else { id = E.mesa[nv][i]; if (id == null) return { erro: "Carta inválida." }; repor(E, nv, i); }
      j.res.push({ id, oculta });
      if (E.banco[OURO] > 0) { E.banco[OURO]--; j.f[OURO]++; }
      texto = `reservou uma carta do nível ${nv + 1}${oculta ? " (do monte)" : ""}`;
    } else if (a.tipo === "comprar") {
      let id, tirar;
      if (a.de === "res") { const k = parseInt(a.i); if (!j.res[k]) return { erro: "Carta inválida." }; id = j.res[k].id; tirar = () => j.res.splice(k, 1); }
      else { const nv = parseInt(a.nv), i = parseInt(a.i); id = E.mesa[nv] && E.mesa[nv][i]; if (id == null) return { erro: "Carta inválida." }; tirar = () => repor(E, nv, i); }
      const paga = pagamento(j, CARTAS[id]);
      if (!paga) return { erro: "Faltam pedras para essa carta." };
      for (const c of TODAS) { j.f[c] -= paga[c]; E.banco[c] += paga[c]; }
      tirar(); j.cartas.push(id);
      const ct = CARTAS[id]; texto = `comprou uma carta de ${NOME[ct.cor]}${ct.pts ? ` (+${ct.pts})` : ""}`;
    } else if (a.tipo === "passar") {
      texto = "passou a vez";
    } else return { erro: "Ação desconhecida." };
    if (soma(j.f) > MAX_FICHAS) { E.devolver = pid; return { texto: texto + " e precisa devolver pedras" }; }
    return fecharVez(E, pid, texto);
  }
  function receberPatrono(E, pid, pat) {
    E.patronos = E.patronos.filter((p) => p !== pat); E.J[pid].pat.push(pat);
    return `${PATRONOS[pat].nome} visitou e deu +${PATRONOS[pat].pts}`;
  }
  function fecharVez(E, pid, texto) {
    const j = E.J[pid], aptos = E.patronos.filter((p) => atende(j, p));
    if (aptos.length > 1) { E.escolha = { pid, opcoes: aptos }; return { texto: texto + " e vai escolher um patrono" }; }
    if (aptos.length === 1) texto += " · " + receberPatrono(E, pid, aptos[0]);
    return concluirVez(E, pid, texto);
  }
  function concluirVez(E, pid, texto) {
    const j = E.J[pid];
    if (pontos(j) >= META) E.ultimaRodada = true;
    E.vez = (E.vez + 1) % E.ordem.length;
    if (E.vez === 0 && !E.ultimaRodada) E.rodada = (E.rodada || 1) + 1;
    if (E.ultimaRodada && E.vez === 0) {
      const rank = E.ordem.slice().sort((x, y) => pontos(E.J[y]) - pontos(E.J[x]) || E.J[x].cartas.length - E.J[y].cartas.length);
      E.fim = { vencedor: rank[0], rank };
    }
    return { texto };
  }

  // ---------- robô ----------
  function jogadaRobo(E, pid) {
    const j = E.J[pid];
    if (E.escolha && E.escolha.pid === pid) return { tipo: "patrono", id: E.escolha.opcoes[0] };
    if (E.devolver === pid) { // devolve as que tem mais (nunca o ouro, se der)
      const excesso = soma(j.f) - MAX_FICHAS, d = vazio(), f = { ...j.f };
      for (let k = 0; k < excesso; k++) { const c = CORES.filter((x) => f[x] > 0).sort((x, y) => f[y] - f[x])[0] || OURO; f[c]--; d[c]++; }
      return { tipo: "devolver", fichas: d };
    }
    const visiveis = [];
    E.mesa.forEach((linha, nv) => linha.forEach((id, i) => id != null && visiveis.push({ id, de: "mesa", nv, i })));
    j.res.forEach((r, i) => visiveis.push({ id: r.id, de: "res", i }));
    const b = bonus(j), valor = (id) => {
      const c = CARTAS[id]; let v = c.pts * 3 + 1;
      for (const p of E.patronos) if ((PATRONOS[p].pede[c.cor] || 0) > b[c.cor]) v += 0.6;
      return v;
    };
    const compraveis = visiveis.filter((x) => pagamento(j, CARTAS[x.id]));
    if (compraveis.length) {
      const m = compraveis.sort((x, y) => valor(y.id) - valor(x.id))[0];
      return m.de === "res" ? { tipo: "comprar", de: "res", i: m.i } : { tipo: "comprar", de: "mesa", nv: m.nv, i: m.i };
    }
    // mira na carta que vale mais pelo esforço que falta
    const alvo = visiveis.slice().sort((x, y) => valor(y.id) / (1 + faltam(j, CARTAS[y.id])) - valor(x.id) / (1 + faltam(j, CARTAS[x.id])))[0];
    const precisa = alvo ? CORES.filter((c) => (CARTAS[alvo.id].custo[c] || 0) - b[c] - j.f[c] > 0 && E.banco[c] > 0) : [];
    const espaco = MAX_FICHAS - soma(j.f);
    if (espaco >= 2 && precisa.length === 1 && (CARTAS[alvo.id].custo[precisa[0]] - b[precisa[0]] - j.f[precisa[0]]) >= 2 && E.banco[precisa[0]] >= 4) return { tipo: "pedras", cores: [precisa[0], precisa[0]] };
    const disp = CORES.filter((c) => E.banco[c] > 0);
    if (espaco > 0 && disp.length) {
      const cores = [...precisa, ...disp.filter((c) => !precisa.includes(c)).sort((x, y) => E.banco[y] - E.banco[x])].slice(0, Math.min(3, disp.length));
      return { tipo: "pedras", cores };
    }
    if (alvo && alvo.de === "mesa" && j.res.length < MAX_RES) return { tipo: "reservar", nv: alvo.nv, i: alvo.i };
    return { tipo: "passar" };
  }

  const api = { CORES, OURO, TODAS, NOME, META, MAX_FICHAS, MAX_RES, CARTAS, PATRONOS, novoJogo, bonus, pontos, pagamento, faltam, custoEfetivo, atende, aplicar, jogadaRobo, soma };
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.Mercadores = api;
})(typeof window !== "undefined" ? window : globalThis);
