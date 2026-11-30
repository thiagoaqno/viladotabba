// Mercadores da Vila — as animações. Antes de redesenhar, fotografar() guarda onde estava cada peça; depois,
// animar() compara o estado anterior com o novo e faz voar o que mudou de lugar: fichas entre o banco e o jogador,
// carta comprada até o desconto da cor, reservada até as reservas, patrono até os pontos. A carta que repõe a mesa
// entra virando, e os números que mudaram pulsam. Movimento reduzido (do sistema ou da configuração): nada voa.
//
// Como o voo fica suave: a peça segue uma curva de verdade (bezier com o ponto de controle acima da reta, amostrada em
// vários quadros), chega no tamanho do destino em vez de encolher para um borrão, fica opaca até encostar e só some
// nos últimos quadros, quando o destino dá um "pulo" e um anel de luz. Fichas saem uma depois da outra, com folga.
(function (root) {
  const M = root.Mercadores, A = root.MercArte;
  let anterior = null;
  const parado = () => matchMedia("(prefers-reduced-motion: reduce)").matches || document.body.classList.contains("sem-animacao");
  const ret = (el) => el && el.getBoundingClientRect();
  const q = (s) => document.querySelector(s);
  function fotografar() {
    const r = { fichas: {}, cartas: {}, pats: {}, montes: {} };
    document.querySelectorAll("[data-ficha]").forEach((el) => { const t = el.querySelector(".topo-gema") || el; r.fichas[el.dataset.ficha] = ret(t); });
    document.querySelectorAll(".carta[data-card]").forEach((el) => (r.cartas[el.dataset.card] = { rect: ret(el), html: el.outerHTML }));
    document.querySelectorAll("[data-pat]").forEach((el) => (r.pats[el.dataset.pat] = { rect: ret(el), html: el.outerHTML }));
    document.querySelectorAll("[data-monte]").forEach((el) => (r.montes[el.dataset.monte] = ret(el)));
    return r;
  }
  // o voo: de "de" até "para" (retângulos da tela), numa curva que sobe "arco" px acima do meio do caminho
  function voar(html, de, para, { atraso = 0, ms = 620, arco = 90, giro = 0, levanta = 1.08, ate = null, aoPousar = null } = {}) {
    if (!de || !para || !de.width || !para.width) return;
    const tmp = document.createElement("div"); tmp.innerHTML = html;
    const el = tmp.firstElementChild; if (!el) return;
    el.classList.remove("sel", "pode", "entra", "apagada", "alvo"); el.classList.add("voa"); el.removeAttribute("data-card"); el.removeAttribute("data-pat");
    Object.assign(el.style, { left: de.left + "px", top: de.top + "px", width: de.width + "px", height: de.height + "px", "--ch": de.height + "px", "--cw": de.width + "px", opacity: "0" });
    document.body.appendChild(el);
    const x0 = de.left + de.width / 2, y0 = de.top + de.height / 2, x1 = para.left + para.width / 2, y1 = para.top + para.height / 2;
    const cx = (x0 + x1) / 2, cy = Math.min(y0, y1) - arco; // ponto de controle: acima, para o arco
    const fim = ate != null ? ate : Math.min(para.width / de.width, para.height / de.height); // chega no tamanho do destino
    const quadros = [], N = 14;
    for (let i = 0; i <= N; i++) {
      const t = i / N, u = 1 - t;
      const x = u * u * x0 + 2 * u * t * cx + t * t * x1, y = u * u * y0 + 2 * u * t * cy + t * t * y1;
      // tamanho: sobe um pouco no começo (a peça "sai" da mesa) e vai até o tamanho final
      const s = t < 0.2 ? 1 + (levanta - 1) * (t / 0.2) : levanta + (fim - levanta) * ((t - 0.2) / 0.8);
      const sombra = Math.sin(Math.PI * t);
      quadros.push({ transform: `translate(${x - x0}px, ${y - y0}px) scale(${s}) rotate(${giro * t}deg)`, opacity: t > 0.9 ? 1 - (t - 0.9) * 10 : 1,
        filter: `drop-shadow(0 ${4 + 14 * sombra}px ${6 + 12 * sombra}px rgba(0,0,0,${0.35 + 0.25 * sombra}))`, offset: t });
    }
    el.style.opacity = "";
    const a = el.animate(quadros, { duration: ms, delay: atraso, easing: "cubic-bezier(.45,.05,.25,1)", fill: "both" });
    const fimTotal = ms + atraso;
    setTimeout(() => { if (aoPousar) aoPousar(); }, fimTotal - 40);
    a.onfinish = () => el.remove();
    setTimeout(() => el.remove(), fimTotal + 300);
  }
  // o destino reage: pulo e um anel de luz na cor da peça
  function pousar(el, cor = "#D4AF67") {
    if (!el) return;
    el.classList.remove("pousou"); void el.offsetWidth; el.classList.add("pousou");
    const r = ret(el); if (!r || !r.width) return;
    const anel = document.createElement("span"); anel.className = "anel-pouso";
    Object.assign(anel.style, { left: r.left + r.width / 2 + "px", top: r.top + r.height / 2 + "px", "--cor": cor });
    document.body.appendChild(anel); setTimeout(() => anel.remove(), 700);
  }
  const COR_ANEL = { b: "#E2E8F0", a: "#3478D4", g: "#27965E", v: "#C43C45", p: "#9aa0ae", o: "#E5B94F" };
  const fichaVoo = (c) => `<span class="token ${c}" style="width:34px;height:34px">${A.gema(c, 18)}</span>`;
  function pulsar(el, atraso = 0) { if (!el) return; setTimeout(() => { el.classList.remove("muda"); void el.offsetWidth; el.classList.add("muda"); }, atraso); }
  function reiniciar() { anterior = null; }
  function animar(foto, G) {
    const A0 = anterior; anterior = JSON.parse(JSON.stringify(G));
    if (parado()) return;
    if (!A0) { document.querySelectorAll(".mercado .carta").forEach((el, k) => { el.classList.add("entra"); el.style.animationDelay = k * 45 + "ms"; }); return; }
    const naMesaAntes = new Set(A0.mesa.flat().filter((x) => x != null));
    let atrasoCartas = 0;
    for (const pid of Object.keys(G.J)) {
      const j = G.J[pid], ja = A0.J[pid]; if (!ja) continue;
      // compra: a carta levanta da mesa e voa até a pilha da cor (o desconto)
      for (const id of j.cartas.filter((x) => !ja.cartas.includes(x))) {
        const f = foto.cartas[id], cor = M.CARTAS[id].cor, alvo = q(`[data-bon="${pid}-${cor}"]`);
        if (f) voar(f.html, f.rect, ret(alvo), { ms: 780, arco: 120, giro: -6, levanta: 1.12, atraso: atrasoCartas, aoPousar: () => { pousar(alvo, COR_ANEL[cor]); pulsar(alvo); } });
        atrasoCartas += 140;
      }
      // reserva: da mesa (ou do monte) até a vaga, chegando já no tamanho dela
      const antes = new Set(ja.res.map((r) => r.id).filter((x) => x != null));
      j.res.forEach((r, i) => {
        if (i < ja.res.length && (r.id == null || antes.has(r.id))) return;
        const nv = r.id != null ? M.CARTAS[r.id].nv : r.nv, f = r.id != null ? foto.cartas[r.id] : null;
        const alvo = q(`[data-slots="${pid}"] [data-res="${i}"]`) || q(`[data-res-adv="${pid}"] > :nth-child(${i + 1})`);
        const de = f ? f.rect : foto.montes[nv];
        if (alvo && de) {
          alvo.style.visibility = "hidden";
          voar(f ? f.html : `<span class="monte nv${nv}">${A.verso(nv)}</span>`, de, ret(alvo), { ms: 760, arco: 110, giro: 4, levanta: 1.1, aoPousar: () => { alvo.style.visibility = ""; pousar(alvo); } });
        }
      });
      // fichas: saem do topo da pilha uma depois da outra, em arco, e caem na ficha da cor do jogador
      let k = 0;
      for (const c of M.TODAS) {
        const d = j.f[c] - ja.f[c], alvo = q(`[data-inv="${pid}-${c}"]`), banco = foto.fichas[c];
        const deBanco = banco && { left: banco.left + banco.width / 2 - 17, top: banco.top + banco.height / 2 - 17, width: 34, height: 34 };
        const naMao = alvo && alvo.querySelector(".token, .gema-svg") || alvo;
        for (let n = 0; n < Math.abs(d); n++, k++) {
          const ultimo = n === Math.abs(d) - 1;
          if (d > 0) voar(fichaVoo(c), deBanco, ret(naMao), { atraso: k * 120, ms: 640, arco: 70, giro: 180, levanta: 1.15, ate: 0.85, aoPousar: () => { pousar(naMao, COR_ANEL[c]); if (ultimo) pulsar(alvo); } });
          else voar(fichaVoo(c), ret(naMao), deBanco, { atraso: 120 + k * 100, ms: 600, arco: 60, giro: -180, levanta: 1.1, ate: 1, aoPousar: () => { const p = q(`[data-ficha="${c}"]`); pousar(p && (p.querySelector(".topo-gema") || p), COR_ANEL[c]); if (ultimo) pulsar(q(`[data-ficha="${c}"] .qt`)); } });
        }
      }
      // patrono: o retrato voa até os pontos de quem ele visitou
      for (const pat of j.pat.filter((x) => !ja.pat.includes(x))) {
        const f = foto.pats[pat], alvo = q(`[data-pts="${pid}"]`);
        if (f) voar(f.html, f.rect, ret(alvo), { ms: 950, arco: 140, atraso: 400, levanta: 1.15, aoPousar: () => { pousar(alvo); pulsar(alvo); } });
      }
      if (j.pts !== ja.pts && !j.pat.some((x) => !ja.pat.includes(x))) pulsar(q(`[data-pts="${pid}"]`), 760);
    }
    // carta nova na mesa: vira no lugar depois que a outra saiu
    document.querySelectorAll(".mercado .carta[data-card]").forEach((el) => { if (!naMesaAntes.has(+el.dataset.card)) { el.classList.add("entra"); el.style.animationDelay = "420ms"; } });
  }
  root.MercAnim = { fotografar, animar, reiniciar, parado };
})(window);
