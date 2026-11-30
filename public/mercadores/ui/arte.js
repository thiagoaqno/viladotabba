// Mercadores da Vila — a arte desenhada em SVG: as pedras (cada uma com um formato próprio, para não depender só da
// cor), as cenas das cartas, os retratos dos patronos e os avatares. Tudo nosso, sem imagem de fora.
// As cartas usam as ilustrações do Thiago (arte/cartas/); a cena em SVG fica atrás, para quando a imagem não carregar.
(function (root) {
  const COR = { b: "#E2E8F0", a: "#3478D4", g: "#27965E", v: "#C43C45", p: "#424650", o: "#E5B94F" };
  const ESCURO = { b: "#8a96a8", a: "#1d4c8f", g: "#155c39", v: "#7d1f27", p: "#22252b", o: "#9a7420" };
  const CLARO = { b: "#ffffff", a: "#8fb9f2", g: "#7fd6a8", v: "#f08a90", p: "#8a8f9c", o: "#fbe6a6" };


  // ---------- pedras: diamante facetado, safira oval, esmeralda retangular, rubi redondo, ônix hexagonal, ouro moeda ----------
  // Cada pedra é lapidada de verdade: o contorno (lista de pontos), uma mesa no meio (o mesmo contorno menor e um pouco
  // para cima) e as facetas entre os dois, cada uma com o tom da luz que vem do alto à esquerda. As seis ficam num
  // <svg> escondido (símbolos #gm-b … #gm-o) e cada ícone só usa o símbolo: leve, nítido em qualquer tamanho.
  const mix = (a, b, t) => { const p = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)); const x = p(a), y = p(b); return "#" + x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, "0")).join(""); };
  const TOM = { b: ["#9fb3c8", "#ffffff", "#dfe9f5"], a: ["#0d2f6b", "#7fb6ff", "#2f6fd6"], g: ["#06422a", "#6fe3a6", "#1f9a5c"], v: ["#5a0a14", "#ff8f9a", "#d0283c"], p: ["#0e0f12", "#9aa0ae", "#3a3e48"] };
  const poligono = (n, rx, ry, giro = 0, cx = 12, cy = 12) => Array.from({ length: n }, (_, i) => { const a = giro + (i / n) * Math.PI * 2; return [cx + Math.cos(a) * rx, cy + Math.sin(a) * ry]; });
  const CONTORNO = {
    b: [[12, 2.2], [16.8, 3.2], [21.5, 8.6], [12, 22], [2.5, 8.6], [7.2, 3.2]],                   // brilhante (coroa + pavilhão)
    a: poligono(16, 8, 10.4, -Math.PI / 2),                                                       // oval
    g: [[7, 2.5], [17, 2.5], [20.5, 6], [20.5, 18], [17, 21.5], [7, 21.5], [3.5, 18], [3.5, 6]],  // retangular (corte esmeralda)
    v: poligono(12, 10, 10, -Math.PI / 2),                                                        // redondo
    p: poligono(6, 10.3, 10.3, -Math.PI / 2),                                                     // hexagonal
  };
  function simboloPedra(c) {
    const [esc, cla, base] = TOM[c], P = CONTORNO[c];
    const mesaEsc = c === "g" ? 0.62 : c === "b" ? 0.5 : 0.52, oy = c === "b" ? -3.2 : -0.8;
    const T = P.map(([x, y]) => [12 + (x - 12) * mesaEsc, 12 + oy + (y - 12) * mesaEsc]);
    const pts = (L) => L.map((p) => p.map((v) => v.toFixed(2)).join(",")).join(" ");
    let facetas = "";
    for (let i = 0; i < P.length; i++) {
      const j = (i + 1) % P.length, mx = (P[i][0] + P[j][0]) / 2 - 12, my = (P[i][1] + P[j][1]) / 2 - 12, m = Math.hypot(mx, my) || 1;
      const luz = (-(mx / m) * 0.6 - (my / m) * 0.8 + 1) / 2; // 1 = de frente para a luz
      facetas += `<polygon points="${pts([P[i], P[j], T[j], T[i]])}" fill="${luz > 0.5 ? mix(base, cla, (luz - 0.5) * 1.5) : mix(esc, base, luz * 2)}"/>`;
    }
    // no diamante, o pavilhão (a ponta de baixo) ganha os cortes em leque
    const leque = c === "b" ? [3, 4].map((k) => `<line x1="12" y1="22" x2="${T[k][0].toFixed(2)}" y2="${T[k][1].toFixed(2)}" stroke="#8fa3ba" stroke-width=".4"/>`).join("") : "";
    return `<symbol id="gm-${c}" viewBox="0 0 24 24"><defs><linearGradient id="gmt-${c}" x1="0" y1="0" x2=".8" y2="1"><stop offset="0" stop-color="${mix(base, cla, 0.55)}"/><stop offset=".55" stop-color="${base}"/><stop offset="1" stop-color="${mix(esc, base, 0.6)}"/></linearGradient></defs>
      <polygon points="${pts(P)}" fill="${esc}" stroke="${mix(esc, "#000000", 0.4)}" stroke-width=".9" stroke-linejoin="round"/>${facetas}${leque}
      <polygon points="${pts(T)}" fill="url(#gmt-${c})" stroke="${mix(cla, "#ffffff", 0.3)}" stroke-width=".35" stroke-opacity=".7"/>
      <path d="M${T[0][0].toFixed(1)} ${(T[0][1] + 0.6).toFixed(1)} l-2.6 2.2 l1.2 .3Z" fill="#fff" opacity=".85"/><circle cx="${(T[T.length - 1][0] + 0.8).toFixed(1)}" cy="${(T[T.length - 1][1] + 0.3).toFixed(1)}" r=".7" fill="#fff" opacity=".9"/></symbol>`;
  }
  // o ouro: moeda com borda serrilhada e uma estrela em relevo
  const SIMBOLO_OURO = `<symbol id="gm-o" viewBox="0 0 24 24"><defs><radialGradient id="gmo" cx=".35" cy=".3" r=".9"><stop offset="0" stop-color="#fff0b8"/><stop offset=".45" stop-color="#e9be55"/><stop offset="1" stop-color="#8a6116"/></radialGradient></defs>
    <circle cx="12" cy="12" r="10.4" fill="#7a5512"/><circle cx="12" cy="11.6" r="10" fill="url(#gmo)" stroke="#6a4a10" stroke-width=".6"/><circle cx="12" cy="11.6" r="7.2" fill="none" stroke="#9a7420" stroke-width=".8" stroke-dasharray="1.2 .9"/>
    <path d="m12 6.4 1.6 3.4 3.7.4-2.8 2.5.8 3.7L12 14.5l-3.3 1.9.8-3.7-2.8-2.5 3.7-.4Z" fill="#b8892a" stroke="#fff2c0" stroke-width=".5"/><ellipse cx="8.2" cy="6.8" rx="2.4" ry="1.3" fill="#fff" opacity=".55" transform="rotate(-30 8.2 6.8)"/></symbol>`;
  if (typeof document !== "undefined" && !document.getElementById("gm-sprite")) {
    const d = document.createElement("div");
    d.innerHTML = `<svg id="gm-sprite" width="0" height="0" style="position:absolute" aria-hidden="true">${["b", "a", "g", "v", "p"].map(simboloPedra).join("")}${SIMBOLO_OURO}</svg>`;
    document.body.prepend(d.firstElementChild);
  }
  function gema(c, s = 20, extra = "") {
    return `<svg class="gema-svg ${extra}" width="${s}" height="${s}" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><use href="#gm-${c}"/></svg>`;
  }

  // ---------- cenas das cartas ----------
  const TEMAS = [["mina", "oficina", "mercado", "caravana"], ["joalheria", "porto", "navio", "mercado", "cidade"], ["palacio", "castelo", "cidade", "porto"]];
  const NOME_TEMA = { mina: "Mina", oficina: "Oficina", mercado: "Mercado", caravana: "Caravana", joalheria: "Joalheria", porto: "Porto", navio: "Navio mercante", palacio: "Palácio", castelo: "Castelo", cidade: "Cidade" };
  const temaDa = (carta) => { const t = TEMAS[carta.nv]; return t[(carta.id * 7 + carta.nv) % t.length]; };
  const CEUS = [["#f6d6a8", "#c9894f"], ["#bcd7ef", "#e8d9b8"], ["#e9c0a0", "#8a6d9a"], ["#cfe3d6", "#f0dcb0"]];
  function cena(carta) {
    const t = temaDa(carta), k = `c${carta.id}`, [c1, c2] = CEUS[carta.id % CEUS.length], tom = COR[carta.cor], esc = ESCURO[carta.cor];
    const ceu = `<defs><linearGradient id="${k}s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${c1}"/><stop offset="1" stop-color="${c2}"/></linearGradient><linearGradient id="${k}m" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2a6f9a"/><stop offset="1" stop-color="#173f5c"/></linearGradient></defs><rect width="100" height="80" fill="url(#${k}s)"/>`;
    const morros = `<path d="M0 52 Q20 38 40 48 T80 44 T100 46V80H0Z" fill="#7f8f6a" opacity=".55"/><path d="M0 60 Q25 50 50 58 T100 56V80H0Z" fill="#5f6e48" opacity=".7"/>`;
    const agua = `<rect y="56" width="100" height="24" fill="url(#${k}m)"/><path d="M5 62h12M30 66h16M60 63h14M80 70h12M15 72h10" stroke="#ffffff55" stroke-width="1"/>`;
    let fg = "";
    if (t === "mina") fg = `<path d="M0 30 L28 8 L55 34 L75 18 L100 36V80H0Z" fill="#6b5a4a"/><path d="M0 44 L30 22 L60 46 L100 40V80H0Z" fill="#54463a"/><path d="M38 80V58a12 12 0 0 1 24 0V80Z" fill="#1d1612"/><path d="M38 58a12 12 0 0 1 24 0" fill="none" stroke="#8a6a3a" stroke-width="3"/><path d="M30 80 44 64M70 80 56 64M34 75h32M38 70h24" stroke="#3a2c20" stroke-width="1.5"/><circle cx="50" cy="56" r="2" fill="#ffcf6a"/><path d="M47 52 50 48 53 52Z" fill="${tom}" stroke="${esc}" stroke-width=".6"/>`;
    else if (t === "oficina") fg = morros + `<path d="M18 80V46l22-14 22 14v34Z" fill="#a8825a"/><path d="M14 47 40 30l26 17" fill="none" stroke="#6b3e22" stroke-width="5" stroke-linejoin="round"/><rect x="48" y="24" width="7" height="16" fill="#5a4a3a"/><circle cx="52" cy="18" r="4" fill="#ffffff66"/><circle cx="58" cy="11" r="5" fill="#ffffff44"/><rect x="30" y="56" width="16" height="24" fill="#3a2414"/><circle cx="38" cy="66" r="3" fill="#ff9a3a"/><rect x="66" y="66" width="22" height="5" fill="#3a3a40"/><rect x="72" y="71" width="10" height="9" fill="#2a2a30"/>`;
    else if (t === "mercado") fg = `<rect y="54" width="100" height="26" fill="#b69a72"/>` + [8, 38, 68].map((x, i) => `<rect x="${x}" y="40" width="26" height="24" fill="#7a5638"/><path d="M${x - 2} 40 h30 l-3-10 h-24Z" fill="${["#c43c45", "#3478d4", "#27965e"][i]}"/><path d="M${x + 3} 30 v10 M${x + 10} 30 v10 M${x + 17} 30 v10" stroke="#fff6" stroke-width="2"/><rect x="${x + 3}" y="50" width="20" height="5" fill="#e9c27a"/><circle cx="${x + 8}" cy="49" r="2.2" fill="${tom}"/><circle cx="${x + 15}" cy="49" r="2.2" fill="#e5b94f"/>`).join("") + `<circle cx="22" cy="70" r="3" fill="#3a2a20"/><rect x="20" y="72" width="4" height="8" fill="#4a3a6a"/><circle cx="76" cy="70" r="3" fill="#3a2a20"/><rect x="74" y="72" width="4" height="8" fill="#7a3a2a"/>`;
    else if (t === "caravana") fg = `<path d="M0 50 Q30 40 55 50 T100 46V80H0Z" fill="#e2b877"/><path d="M0 62 Q35 52 70 62 T100 60V80H0Z" fill="#c99a58"/><circle cx="80" cy="20" r="7" fill="#fff3c4"/>` + [[18, 58], [44, 60], [68, 58]].map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="9" ry="5" fill="#6b4a2a"/><path d="M${x - 4} ${y - 4}q4-7 8 0" fill="#7a5532"/><path d="M${x + 7} ${y - 2}q5-8 3-11" stroke="#6b4a2a" stroke-width="2.5" fill="none"/><path d="M${x - 6} ${y + 4}v7M${x - 2} ${y + 4}v7M${x + 3} ${y + 4}v7M${x + 6} ${y + 4}v7" stroke="#5a3a20" stroke-width="1.5"/><rect x="${x - 5}" y="${y - 9}" width="8" height="5" fill="${tom}" opacity=".9"/>`).join("");
    else if (t === "joalheria") fg = `<rect y="60" width="100" height="20" fill="#8a7458"/><rect x="14" y="20" width="72" height="44" fill="#6b4a32"/><path d="M10 22h80l-6-10H16Z" fill="#3a2418"/><rect x="20" y="30" width="26" height="24" fill="#2a1d14"/><rect x="54" y="30" width="26" height="24" fill="#2a1d14"/><rect x="22" y="32" width="22" height="20" fill="#f3e2b8" opacity=".85"/><rect x="56" y="32" width="22" height="20" fill="#f3e2b8" opacity=".85"/><path d="M29 42 33 37 37 42 33 48Z" fill="${tom}" stroke="${esc}" stroke-width=".8"/><circle cx="67" cy="42" r="4.5" fill="#e5b94f" stroke="#9a7420"/><path d="M40 16h20" stroke="#e5b94f" stroke-width="3"/>`;
    else if (t === "porto") fg = agua + `<rect x="0" y="46" width="44" height="12" fill="#8a6a48"/><path d="M4 58v10M14 58v10M24 58v10M34 58v10" stroke="#5a4028" stroke-width="2"/><rect x="6" y="34" width="14" height="12" fill="#c9a77a"/><path d="M4 34l9-6 9 6Z" fill="#9a3a2a"/><rect x="24" y="38" width="10" height="8" fill="#7a5a38"/><path d="M58 60h30l-5 7H63Z" fill="#5a3a22"/><path d="M73 60V36" stroke="#3a2a1a" stroke-width="1.5"/><path d="M73 38l12 18H73Z" fill="#f3ead6"/>`;
    else if (t === "navio") fg = agua + `<path d="M18 58h64l-9 12H27Z" fill="#5a3a22"/><path d="M22 58h56" stroke="#3a2414" stroke-width="2"/><path d="M38 58V14M60 58V20" stroke="#3a2a1a" stroke-width="2"/><path d="M38 16q16 10 0 22Z" fill="#f3ead6"/><path d="M38 38q14 8 0 18Z" fill="#e9dcc0"/><path d="M60 22q12 8 0 18Z" fill="#f3ead6"/><path d="M60 40q10 6 0 15Z" fill="#e9dcc0"/><path d="M38 12l8 3-8 3Z" fill="${tom}"/>`;
    else if (t === "palacio") fg = morros + `<rect x="14" y="40" width="72" height="34" fill="#efe3c8"/><rect x="40" y="26" width="20" height="16" fill="#e5d6b4"/><path d="M38 28a12 12 0 0 1 24 0Z" fill="${tom}" stroke="${esc}" stroke-width=".8"/><path d="M50 14v4" stroke="#9a7420" stroke-width="1.5"/>` + [18, 26, 34, 62, 70, 78].map((x) => `<rect x="${x}" y="46" width="3" height="24" fill="#cdbb95"/>`).join("") + `<rect x="44" y="54" width="12" height="20" fill="#7a5a38"/><path d="M10 40h80" stroke="#cdbb95" stroke-width="3"/><rect y="74" width="100" height="6" fill="#bca77d"/>`;
    else if (t === "castelo") fg = `<path d="M0 46 L30 30 L60 44 L100 34V80H0Z" fill="#7f8f6a"/><rect x="20" y="34" width="60" height="40" fill="#9a9488"/>` + [16, 44, 72].map((x, i) => `<rect x="${x}" y="${i === 1 ? 16 : 24}" width="12" height="${i === 1 ? 58 : 50}" fill="#aaa498"/><path d="M${x} ${i === 1 ? 16 : 24}h3v-4h3v4h3v-4h3v4" fill="#aaa498"/><rect x="${x + 4}" y="${i === 1 ? 26 : 34}" width="4" height="6" fill="#2a2620"/>`).join("") + `<path d="M50 12V4l7 2-7 2" fill="${tom}" stroke="${esc}" stroke-width=".6"/><path d="M42 74V60a8 8 0 0 1 16 0v14Z" fill="#3a2a1a"/><rect y="72" width="100" height="8" fill="#5f6e48"/>`;
    else fg = `<rect y="62" width="100" height="18" fill="#9a8a6a"/>` + [[2, 40, 16, "#d9b98a"], [18, 30, 14, "#e8d2a8"], [32, 44, 18, "#c99a6a"], [50, 24, 14, "#e2c79a"], [64, 38, 16, "#d4a878"], [80, 32, 18, "#e8d2a8"]].map(([x, y, w, c]) => `<rect x="${x}" y="${y}" width="${w}" height="${66 - y}" fill="${c}"/><path d="M${x - 2} ${y}l${w / 2 + 2}-8 ${w / 2 + 2} 8Z" fill="#a8452e"/><rect x="${x + 4}" y="${y + 8}" width="3" height="4" fill="#3a2a1a"/><rect x="${x + w - 7}" y="${y + 8}" width="3" height="4" fill="#3a2a1a"/>`).join("") + `<path d="M56 24V12" stroke="#5a4028" stroke-width="2"/><path d="M53 14a3 3 0 0 1 6 0Z" fill="${tom}"/>`;
    return `<svg class="cena" viewBox="0 0 100 80" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false">${ceu}${fg}</svg>`;
  }
  // As ilustrações do Thiago (arte/cartas/<cor>-<folha>-<coluna>.webp): três folhas, uma fileira por cor e dez colunas
  // que vão da extração ao luxo. Nível I usa as colunas 0-3 (mina, lavra, pedra bruta), nível II as 4-7 (caravana,
  // obra, lapidário, joia) e nível III as 8-9 (palácio, cidade). Cada carta pega a sua pelo lugar dela no grupo.
  const COLUNAS = [[0, 1, 2, 3], [4, 5, 6, 7], [8, 9]];
  const LUGARES = {
    b: ["Mina na neve", "Pedreira", "Guindaste", "Blocos de mármore", "Caravana", "Aqueduto", "Lapidário", "Diamante", "Palácio", "Catedral"],
    a: ["Porto", "Navio mercante", "Tecidos ao sol", "Tinturaria", "Tear", "Rolos de seda", "Mercador de tecidos", "Broche de safira", "Feira", "Palácio azul"],
    g: ["Mina na mata", "Veio de esmeralda", "Esmeraldas brutas", "Esmeralda", "Garimpeiro", "Ponte suspensa", "Lapidário", "Pingente", "Vila na colina", "Vila italiana"],
    v: ["Mina vermelha", "Garimpo", "Rubis brutos", "Rubi", "Caravana no deserto", "Muralhas", "Lapidário", "Anel de rubi", "Arcadas", "Castelo"],
    p: ["Mina de ônix", "Galeria", "Carroça de ônix", "Ônix bruto", "Guindaste", "Aqueduto", "Lapidário", "Ônix lapidado", "Pórtico", "Fortaleza"],
  };
  const posNoGrupo = new Map();
  function arteDe(carta) {
    if (!posNoGrupo.size) { const n = {}; for (const c of root.Mercadores.CARTAS) { const k = c.nv + c.cor; posNoGrupo.set(c.id, (n[k] = (n[k] || 0) + 1) - 1); } }
    const cols = COLUNAS[carta.nv], k = posNoGrupo.get(carta.id) || 0, folha = Math.floor(k / cols.length) % 3, col = cols[k % cols.length];
    return { src: `/mercadores/arte/cartas/${carta.cor}-${folha}-${col}.webp`, nome: LUGARES[carta.cor][col] };
  }
  function arteCarta(carta) {
    const a = arteDe(carta);
    // a cena em SVG fica atrás: aparece só se a imagem não carregar
    return `${cena(carta)}<img class="cena" src="${a.src}" alt="" loading="lazy" decoding="async" onerror="this.remove()">`;
  }

  // ---------- retratos: um busto em silhueta sobre um medalhão, com o tom do patrono ----------
  const TONS = ["#7a4a2a", "#3a4a7a", "#2a6a4a", "#7a2a3a", "#4a3a5a", "#6a5a2a", "#2a5a6a", "#5a2a4a", "#3a3a3a", "#7a5a3a"];
  // o retrato pintado (arte/patronos/<id>.webp) fica por cima do desenho em SVG, que só aparece se a imagem faltar
  function retrato(i, nome = "", s = 56) {
    const tom = TONS[i % TONS.length], chapeu = i % 3 === 0, cabelo = i % 3 === 1;
    const ini = nome.split(" ").filter((x) => x.length > 2).map((x) => x[0]).join("").slice(0, 2);
    return `<span class="retrato" style="--rs:${s}px"><svg width="${s}" height="${s}" viewBox="0 0 56 56" aria-hidden="true" focusable="false"><defs><radialGradient id="rt${i}" cx=".35" cy=".3" r=".9"><stop offset="0" stop-color="${tom}"/><stop offset="1" stop-color="#14161b"/></radialGradient></defs><rect width="56" height="56" rx="10" fill="url(#rt${i})"/><path d="M8 56c2-12 10-17 20-17s18 5 20 17Z" fill="#1d1a17"/><path d="M22 40l6 6 6-6" fill="#e9dcc0"/><circle cx="28" cy="27" r="9" fill="#d8b896"/>${chapeu ? `<path d="M15 21h26l-4-3c-1-6-5-8-9-8s-8 2-9 8Z" fill="#1d1a17"/>` : cabelo ? `<path d="M18 28c-1-11 5-14 10-14s11 3 10 14c-2-5-5-7-10-7s-8 2-10 7Z" fill="#5a3420"/>` : `<path d="M19 25c0-7 4-10 9-10s9 3 9 10c-3-3-6-4-9-4s-6 1-9 4Z" fill="#3a2a1e"/>`}<text x="50" y="52" text-anchor="end" font-family="Cinzel, serif" font-size="9" font-weight="700" fill="#D4AF67">${ini}</text></svg><img src="/mercadores/arte/patronos/${i}.webp" alt="" loading="lazy" onerror="this.remove()"></span>`;
  }
  // avatar do jogador: medalhão com a inicial (robô tem uma engrenagem)
  function avatar(nome = "?", i = 0, robo = false, s = 40) {
    const tom = TONS[(i * 3 + 1) % TONS.length], ini = (nome.replace(/[^\p{L}\p{N}]/gu, "")[0] || "?").toUpperCase();
    const dentro = robo ? `<g transform="translate(20 20)" fill="#D4AF67"><circle r="6.5"/><circle r="3" fill="#191E25"/>${[0, 45, 90, 135, 180, 225, 270, 315].map((a) => `<rect x="-1.6" y="-10" width="3.2" height="4" transform="rotate(${a})"/>`).join("")}</g>` : `<text x="20" y="26.5" text-anchor="middle" font-family="Cinzel, serif" font-size="18" font-weight="700" fill="#F3EFE6">${ini}</text>`;
    return `<svg class="avatar" width="${s}" height="${s}" viewBox="0 0 40 40" aria-hidden="true" focusable="false"><circle cx="20" cy="20" r="19" fill="${tom}" stroke="#D4AF67" stroke-width="1.2"/><circle cx="20" cy="20" r="16" fill="none" stroke="#ffffff22"/>${dentro}</svg>`;
  }

  // ---------- verso das cartas: moldura dourada, fundo adamascado, cartela com o diamante e flor-de-lis ----------
  // Um desenho só, com a cor de fundo do nível (I verde, II bronze, III azul); o mesmo id de padrão por nível, então
  // várias cópias na tela usam a mesma definição.
  const FUNDO_VERSO = [["#17432e", "#0c2619"], ["#5a3a14", "#2e1d08"], ["#1a3266", "#0c1836"]];
  const LIS = "M0 -13c-2.2 3-2.8 6-1.2 9.5C-3.5 -5-6.5 -5.5-8 -3.5c-1.2 1.6-.4 3.6 1.6 3.9 1.8.3 3.4-.7 4.3-2.1L-1.2 2H1.2L3.3-1.7c.9 1.4 2.5 2.4 4.3 2.1 2-.3 2.8-2.3 1.6-3.9-1.5-2-4.5-1.5-6.7 1C4.1-6.5 2.4-9.6 0-13ZM-4.5 3.2h9v1.6h-9ZM-1.5 4.8 0 9l1.5-4.2Z";
  const CANTO = "M0 0c6 0 10 2 12 6-3-1-6-1-8 1 3 0 5 2 5 5-2-2-5-2-6 0 0-4-1-8-3-12ZM2 2c1 4 3 6 6 7";
  function verso(nv = 2) {
    const [f1, f2] = FUNDO_VERSO[nv] || FUNDO_VERSO[2], k = "vs" + nv, ouro = `url(#${k}o)`;
    const canto = (x, y, r) => `<path d="${CANTO}" transform="translate(${x} ${y}) rotate(${r})" fill="${ouro}" stroke="#7a5a20" stroke-width=".3"/>`;
    const estrela = (x, y, s = 2.2) => `<path d="M${x} ${y - s}L${x + s * .35} ${y - s * .35}L${x + s} ${y}L${x + s * .35} ${y + s * .35}L${x} ${y + s}L${x - s * .35} ${y + s * .35}L${x - s} ${y}L${x - s * .35} ${y - s * .35}Z" fill="${ouro}"/>`;
    // a cartela: losango arredondado com recortes, desenhado com curvas
    const cartela = "M50 44C58 44 62 50 70 52 76 54 82 58 82 70 82 82 76 86 70 88 62 90 58 96 50 96 42 96 38 90 30 88 24 86 18 82 18 70 18 58 24 54 30 52 38 50 42 44 50 44Z";
    return `<svg class="verso" viewBox="0 0 100 140" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false"><defs>
      <linearGradient id="${k}o" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f7e2a0"/><stop offset=".45" stop-color="#d4a84a"/><stop offset=".7" stop-color="#f0d27e"/><stop offset="1" stop-color="#9c7124"/></linearGradient>
      <radialGradient id="${k}f" cx=".5" cy=".45" r=".75"><stop offset="0" stop-color="${f1}"/><stop offset="1" stop-color="${f2}"/></radialGradient>
      <pattern id="${k}d" width="12" height="12" patternUnits="userSpaceOnUse"><path d="M6 0 12 6 6 12 0 6Z M6 3.5 8.5 6 6 8.5 3.5 6Z" fill="none" stroke="#e9c97a" stroke-width=".35" opacity=".16"/></pattern></defs>
      <rect width="100" height="140" fill="url(#${k}f)"/><rect width="100" height="140" fill="url(#${k}d)"/>
      <rect x="2.5" y="2.5" width="95" height="135" rx="6" fill="none" stroke="${ouro}" stroke-width="2.6"/>
      <rect x="7" y="7" width="86" height="126" rx="3" fill="none" stroke="${ouro}" stroke-width=".8" opacity=".85"/>
      ${canto(8, 8, 0)}${canto(92, 8, 90)}${canto(92, 132, 180)}${canto(8, 132, 270)}
      <path d="${cartela}" fill="#00000033" stroke="${ouro}" stroke-width="1.6"/>
      <path d="${cartela}" transform="translate(50 70) scale(.9) translate(-50 -70)" fill="none" stroke="${ouro}" stroke-width=".6" opacity=".8"/>
      <g transform="translate(50 30)"><path d="${LIS}" fill="${ouro}" stroke="#7a5a20" stroke-width=".3"/></g>
      <g transform="translate(50 110) rotate(180)"><path d="${LIS}" fill="${ouro}" stroke="#7a5a20" stroke-width=".3"/></g>
      ${estrela(12, 70)}${estrela(88, 70)}${estrela(50, 15, 1.6)}${estrela(50, 125, 1.6)}${estrela(26, 70, 1.4)}${estrela(74, 70, 1.4)}
      <g transform="translate(50 70)">
        <path d="M-15 -4-9-10H9L15-4 0 13Z" fill="${ouro}" stroke="#6a4c18" stroke-width=".5"/>
        <path d="M-15 -4H15M-9 -10-5-4 0 13 5-4 9-10M-5-4 0-10 5-4" fill="none" stroke="#6a4c18" stroke-width=".55"/>
        <path d="M-9-10 0-10-5-4Z" fill="#fff3c8" opacity=".55"/>
      </g></svg>`;
  }
  root.MercArte = { COR, ESCURO, gema, cena, arteCarta, arteDe, temaDa, NOME_TEMA, retrato, avatar, verso };
})(window);
