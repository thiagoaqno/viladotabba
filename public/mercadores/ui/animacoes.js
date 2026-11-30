// Mercadores da Vila — as animações. Antes de redesenhar, fotografar() guarda onde estava cada peça; depois,
// animar() compara o estado anterior com o novo e faz voar o que mudou de lugar: fichas entre o banco e o jogador,
// carta comprada até o desconto da cor, reservada até as reservas, patrono até os pontos. A carta que repõe a mesa
// entra saindo do monte, e os números que mudaram pulsam. Movimento reduzido (do sistema ou da configuração): nada voa.
(function (root) {
  const M = root.Mercadores, A = root.MercArte;
  let anterior = null;
  const parado = () => matchMedia("(prefers-reduced-motion: reduce)").matches || document.body.classList.contains("sem-animacao");
  const ret = (el) => el && el.getBoundingClientRect();
  const q = (s) => document.querySelector(s);
  function fotografar() {
    const r = { fichas: {}, cartas: {}, pats: {}, montes: {} };
    document.querySelectorAll("[data-ficha]").forEach((el) => (r.fichas[el.dataset.ficha] = ret(el)));
    document.querySelectorAll(".carta[data-card]").forEach((el) => (r.cartas[el.dataset.card] = { rect: ret(el), html: el.outerHTML }));
    document.querySelectorAll("[data-pat]").forEach((el) => (r.pats[el.dataset.pat] = { rect: ret(el), html: el.outerHTML }));
    document.querySelectorAll("[data-monte]").forEach((el) => (r.montes[el.dataset.monte] = ret(el)));
    return r;
  }
  function voar(html, de, para, { atraso = 0, ms = 380, escala = 0.4 } = {}) {
    if (!de || !para || !de.width || !para.width) return;
    const tmp = document.createElement("div"); tmp.innerHTML = html;
    const el = tmp.firstElementChild; if (!el) return;
    el.classList.remove("sel", "pode", "entra"); el.classList.add("voa"); el.removeAttribute("data-card"); el.removeAttribute("data-pat");
    Object.assign(el.style, { left: de.left + "px", top: de.top + "px", width: de.width + "px", height: de.height + "px", "--ch": de.height + "px", "--cw": de.width + "px" });
    document.body.appendChild(el);
    const dx = para.left + para.width / 2 - (de.left + de.width / 2), dy = para.top + para.height / 2 - (de.top + de.height / 2);
    const a = el.animate([
      { transform: "translate(0,0) scale(1)", opacity: 1 },
      { transform: `translate(${dx * 0.55}px, ${dy * 0.55 - 30}px) scale(${(1 + escala) / 2})`, opacity: 1, offset: 0.55 },
      { transform: `translate(${dx}px, ${dy}px) scale(${escala})`, opacity: 0.3 },
    ], { duration: ms, delay: atraso, easing: "cubic-bezier(.4,0,.2,1)", fill: "both" });
    a.onfinish = () => el.remove();
    setTimeout(() => el.remove(), ms + atraso + 300);
  }
  const fichaVoo = (c) => `<span class="token ${c}" style="width:28px;height:28px">${A.gema(c, 14)}</span>`;
  function pulsar(el, atraso = 0) { if (!el) return; setTimeout(() => { el.classList.remove("muda"); void el.offsetWidth; el.classList.add("muda"); }, atraso); }
  function reiniciar() { anterior = null; }
  function animar(foto, G) {
    const A0 = anterior; anterior = JSON.parse(JSON.stringify(G));
    if (parado()) return;
    if (!A0) { document.querySelectorAll(".mercado .carta").forEach((el, k) => { el.classList.add("entra"); el.style.animationDelay = k * 30 + "ms"; }); return; }
    const naMesaAntes = new Set(A0.mesa.flat().filter((x) => x != null));
    for (const pid of Object.keys(G.J)) {
      const j = G.J[pid], ja = A0.J[pid]; if (!ja) continue;
      let k = 0;
      // compra: carta voa até o desconto da cor
      for (const id of j.cartas.filter((x) => !ja.cartas.includes(x))) {
        const f = foto.cartas[id], alvo = q(`[data-bon="${pid}-${M.CARTAS[id].cor}"]`);
        if (f) voar(f.html, f.rect, ret(alvo), { escala: 0.3, ms: 450 });
        pulsar(alvo, 420);
      }
      // reserva: da mesa (ou do monte) até a vaga
      const antes = new Set(ja.res.map((r) => r.id).filter((x) => x != null));
      j.res.forEach((r, i) => {
        if (i < ja.res.length && (r.id == null || antes.has(r.id))) return;
        const nv = r.id != null ? M.CARTAS[r.id].nv : r.nv, f = r.id != null ? foto.cartas[r.id] : null;
        const alvo = q(`[data-slots="${pid}"] [data-res="${i}"]`) || q(`[data-res-adv="${pid}"] > :last-child`);
        const de = f ? f.rect : foto.montes[nv];
        if (alvo && de) { alvo.style.opacity = "0"; setTimeout(() => (alvo.style.opacity = ""), 420); voar(f ? f.html : `<span class="monte nv${nv}"></span>`, de, ret(alvo), { escala: 0.8, ms: 420 }); }
      });
      // fichas: banco -> jogador e de volta
      for (const c of M.TODAS) {
        const d = j.f[c] - ja.f[c], alvo = q(`[data-inv="${pid}-${c}"]`), banco = foto.fichas[c];
        const b28 = banco && { left: banco.left + banco.width / 2 - 14, top: banco.top + banco.height / 2 - 14, width: 28, height: 28 };
        for (let n = 0; n < Math.abs(d); n++, k++) {
          if (d > 0) voar(fichaVoo(c), b28, ret(alvo), { atraso: k * 60, escala: 0.8, ms: 360 });
          else voar(fichaVoo(c), ret(alvo), b28, { atraso: 80 + k * 50, escala: 1.4, ms: 360 });
        }
        if (d) { pulsar(alvo, 340 + k * 40); pulsar(q(`[data-ficha="${c}"] .qt`), 200); }
      }
      for (const pat of j.pat.filter((x) => !ja.pat.includes(x))) { const f = foto.pats[pat]; if (f) voar(f.html, f.rect, ret(q(`[data-pts="${pid}"]`)), { escala: 0.3, ms: 700, atraso: 300 }); }
      if (j.pts !== ja.pts) pulsar(q(`[data-pts="${pid}"]`), 450);
    }
    document.querySelectorAll(".mercado .carta[data-card]").forEach((el) => { if (!naMesaAntes.has(+el.dataset.card)) { el.classList.add("entra"); el.style.animationDelay = "220ms"; } });
  }
  root.MercAnim = { fotografar, animar, reiniciar, parado };
})(window);
