// Elencos do Brasileirão e da Champions adaptados às categorias do Leilão.
(function (root, factory) {
  const base = typeof module !== "undefined" && module.exports
    ? require("./carreira/base/brasileirao-2026.js") : root.BasesCarreira?.["brasileirao-2026"];
  const champions = typeof module !== "undefined" && module.exports
    ? require("./leilao/champions-2026-27.js") : root.BasesCarreira?.["champions-2026-27"];
  const api = factory(base, champions);
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.FutebolLeilao = api;
})(typeof window !== "undefined" ? window : globalThis, function (base, champions) {
  const grupos = { GOL: "Goleiro", ZAG: "Defensor", LE: "Defensor", LD: "Defensor", VOL: "Meio-campo", MC: "Meio-campo", MEI: "Meio-campo", PE: "Atacante", PD: "Atacante", ATA: "Atacante" };
  const jogadores = {};
  function montar(base) {
    const itens = { "Goleiro": [], "Defensor": [], "Meio-campo": [], "Atacante": [] };
    for (const clube of base?.clubes || []) for (const p of clube.jogadores || []) {
      const cat = grupos[p.pos]; if (!cat) continue;
      // O clube distingue homônimos e identifica o atleta também na lista editável da sala.
      const nome = `${p.nome} · ${clube.nome}`;
      if (jogadores[nome]) continue;
      itens[cat].push(nome);
      jogadores[nome] = { nome: p.nome, clube: clube.nome, ovr: p.nota, est: !!p.est, pos: p.pos, pais: p.nat };
    }
    return itens;
  }
  const itens = montar(base), itensChampions = montar(champions);
  return { itens, itensChampions, jogadores };
});
