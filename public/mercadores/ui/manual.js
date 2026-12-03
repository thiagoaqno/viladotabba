// Mercadores da Vila — o manual de regras (janela "Regras" e "Como jogar"): duas páginas de pergaminho com as sete
// seções, ilustradas com as peças de verdade do jogo (cartas, patronos, fichas). Os números vêm de regras.js.
(function (root) {
  const M = root.Mercadores, A = root.MercArte, U = root.MercUI;
  const img = (src, cls = "") => `<img class="${cls}" src="${src}" alt="" loading="lazy">`;
  const ficha = (c, n = 1) => Array.from({ length: n }, () => `<span class="mn-ficha ${c}">${A.gema(c, 22)}</span>`).join("");
  const sec = (n, t) => `<h3 class="mn-sec"><span class="mn-num">${n}</span>${t}</h3>`;
  const miniCarta = (id) => `<span class="mn-mini">${img(A.arteDe(M.CARTAS[id]).src)}<i>${A.gema(M.CARTAS[id].cor, 12)}</i></span>`;
  function html() {
    const ex = M.CARTAS.find((c) => c.nv === 1 && c.cor === "a") || M.CARTAS[40];
    const exPat = M.PATRONOS[1];
    const porNivel = [0, 1, 2].map((nv) => M.CARTAS.filter((c) => c.nv === nv).length);
    const mesa = [2, 1, 0].map((nv) => `<div class="mn-fila"><span class="mn-monte nv${nv}">${A.verso(nv)}<b>${U.ROMANO[nv]}</b></span>${M.CARTAS.filter((c) => c.nv === nv).filter((_, k) => k % 5 === 1).slice(0, 4).map((c) => miniCarta(c.id)).join("")}</div>`).join("");
    const umaL1 = M.CARTAS.find((c) => c.nv === 0 && c.cor === "g"), umaL2 = M.CARTAS.find((c) => c.nv === 1 && c.cor === "b");
    return `<div class="manual">
  <div class="mn-pag">
    <div class="mn-capa">${img("/mercadores/arte/cartas/v-1-6.webp", "mn-heroi")}<div class="mn-titulo"><span class="mn-losango">◆</span><b>Mercadores</b><span>da Vila</span><em>Manual de regras · Como jogar</em></div></div>
    <section>${sec(1, "Visão geral")}<p>Você é um mercador da Vila que investe em minas, oficinas e rotas de comércio. Compre cartas que dão <b>descontos permanentes</b>, atraia <b>patronos</b> influentes e chegue a <b>${M.META} pontos de prestígio</b> para vencer.</p></section>
    <section>${sec(2, "Componentes")}
      <div class="mn-comp">
        <div class="mn-item"><div class="mn-carta">${U.carta(ex.id)}</div><div><b>Cartas (${M.CARTAS.length})</b><span>3 níveis (${porNivel.join(" + ")})</span><span>Pontos no alto à esquerda, desconto à direita e custo embaixo.</span></div></div>
        <div class="mn-item"><div class="mn-pat">${A.retrato(1, exPat.nome, 70)}<span class="mn-pts">${exPat.pts}</span><span class="mn-req">${M.CORES.filter((c) => exPat.pede[c]).map((c) => `<i>${A.gema(c, 11)}${exPat.pede[c]}</i>`).join("")}</span></div><div><b>Patronos (${M.PATRONOS.length})</b><span>Dão ${exPat.pts} pontos a quem tiver os descontos pedidos.</span></div></div>
      </div>
      <div class="mn-fichas">${M.TODAS.map((c) => `<span>${ficha(c)}<small>${U.NOMES[c]}</small></span>`).join("")}</div>
      <p class="mn-nota"><b>Fichas:</b> 4, 5 ou 7 de cada cor (2, 3 ou 4–5 jogadores) e 5 de ouro, o coringa.</p>
    </section>
    <section>${sec(3, "Preparação")}
      <div class="mn-prep">
        <ol class="mn-passos"><li>Separe as cartas por nível e embaralhe cada monte.</li><li>Abra <b>4 cartas</b> de cada nível, em três fileiras.</li><li>Sorteie os patronos: um a mais que o número de jogadores.</li><li>Organize as fichas no centro da mesa.</li><li>Sorteie quem começa.</li></ol>
        <table class="mn-tab"><caption>Patronos por partida</caption><tbody><tr><td>2 jogadores</td><td>3 patronos</td></tr><tr><td>3 jogadores</td><td>4 patronos</td></tr><tr><td>4 jogadores</td><td>5 patronos</td></tr><tr><td>5 jogadores</td><td>6 patronos</td></tr></tbody></table>
      </div>
      <div class="mn-mesa">${mesa}<div class="mn-fila mn-banco">${M.TODAS.map((c) => ficha(c)).join("")}</div></div>
    </section>
  </div>
  <div class="mn-pag">
    <section>${sec(4, "Como jogar")}<p>Cada um joga na sua vez e faz <b>uma (e apenas uma)</b> destas ações:</p>
      <div class="mn-acao"><span class="mn-letra">A</span><b>Pegar fichas</b><ul><li>3 fichas de cores diferentes, ou</li><li>2 da mesma cor (se houver pelo menos 4 dela no banco).</li></ul><span class="mn-vis">${ficha("a")}${ficha("g")}${ficha("v")}<em>ou</em>${ficha("a", 2)}</span></div>
      <div class="mn-acao"><span class="mn-letra">B</span><b>Reservar uma carta</b><ul><li>Da mesa ou do topo de um monte.</li><li>Vai para as suas reservas (até 3).</li><li>Se houver, ganhe 1 ouro.</li></ul><span class="mn-vis">${miniCarta(umaL2.id)}<em>→</em><span class="mn-vaga"></span><em>+</em>${ficha("o")}</span></div>
      <div class="mn-acao"><span class="mn-letra">C</span><b>Comprar uma carta</b><ul><li>Pague com fichas, já com os seus descontos.</li><li>Ela fica com você e vira desconto.</li></ul><span class="mn-vis">${miniCarta(umaL1.id)}<em>→</em><span class="mn-pilha g">${A.gema("g", 18)}</span></span></div>
      <div class="mn-duo">
        <div class="mn-caixa"><b>${A.gema("g", 18)} Descontos permanentes</b><p>Cada carta comprada vale 1 ficha da cor dela em todas as compras seguintes. As fichas se gastam; os descontos ficam.</p></div>
        <div class="mn-caixa"><b>♛ Patronos</b><p>No fim da sua vez, se os seus descontos cobrem o pedido de um patrono, ele visita você. Se forem dois ou mais, escolha um.</p></div>
      </div>
    </section>
    <div class="mn-duo">
      <section>${sec(5, "Fim da partida")}<p>Quando alguém chega a <b>${M.META} pontos</b> (cartas + patronos), a rodada vai até o fim e ganha quem tiver mais pontos.</p><p>Empate: vence quem comprou <b>menos cartas</b>.</p></section>
      <section>${sec(6, "Regras importantes")}<ul class="mn-lista"><li>No máximo <b>${M.MAX_FICHAS} fichas</b> (ou <b>8 na adaptação para cinco jogadores</b>): passou, devolva o excesso.</li><li>Até <b>${M.MAX_RES} cartas</b> reservadas.</li><li>O ouro é coringa: vale qualquer cor numa compra.</li><li>Cada patrono visita um jogador só.</li></ul></section>
    </div>
    <section>${sec(7, "Resumo do turno")}
      <div class="mn-resumo"><div class="mn-op mn-voce">♟<b>Na sua vez, faça 1 ação:</b></div>
        <div class="mn-op"><span class="mn-vis">${ficha("a")}${ficha("g")}${ficha("v")}</span><b>3 fichas diferentes</b></div><em>ou</em>
        <div class="mn-op"><span class="mn-vis">${ficha("a", 2)}</span><b>2 fichas iguais</b><small>(se houver 4+)</small></div><em>ou</em>
        <div class="mn-op"><span class="mn-vis">${miniCarta(umaL2.id)}${ficha("o")}</span><b>Reservar</b><small>(+1 ouro)</small></div><em>ou</em>
        <div class="mn-op">${miniCarta(umaL1.id)}<b>Comprar</b><small>(pagando o custo)</small></div></div>
    </section>
  </div>
</div>`;
  }
  root.MercManual = { html };
})(window);
