// Dixit da Vila: só o servidor conhece o baralho, as mãos e as escolhas secretas.
const crypto = require("crypto");
const MAO = 6, META = 30;
function embaralhar(cartas) {
  const a = cartas.slice();
  for (let i = a.length - 1; i > 0; i--) { const j = crypto.randomInt(i + 1); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}
function comprar(g) {
  if (!g.baralho.length && g.descarte.length) { g.baralho = embaralhar(g.descarte); g.descarte = []; }
  return g.baralho.pop();
}
function novo(ids, tipoBaralho = "referencia") {
  const tipo = tipoBaralho === "vila" ? "vila" : "referencia", total = tipo === "vila" ? 64 : 100;
  const g = { ordem: ids.slice(), narrador: 0, rodada: 1, fase: "dica", dica: "", tipoBaralho: tipo, baralho: embaralhar(Array.from({ length: total }, (_, i) => i)), descarte: [], maos: {}, pontos: {}, escolhas: {}, votos: {}, mesa: [], resultado: null };
  for (const id of ids) { g.maos[id] = []; g.pontos[id] = 0; for (let i = 0; i < MAO; i++) g.maos[id].push(comprar(g)); }
  return g;
}
function mostrar(g, id) {
  const narrador = g.ordem[g.narrador], fim = g.fase === "resultado" || g.fase === "fim";
  return {
    fase: g.fase, rodada: g.rodada, narrador, dica: g.dica, tipoBaralho: g.tipoBaralho,
    pontos: { ...g.pontos }, mao: id && g.maos[id] ? g.maos[id].slice() : [],
    escolheu: g.ordem.filter((p) => Object.hasOwn(g.escolhas, p)), votou: g.ordem.filter((p) => Object.hasOwn(g.votos, p)),
    minhaCarta: id && Object.hasOwn(g.escolhas, id) ? g.escolhas[id] : null,
    meuVoto: id && Object.hasOwn(g.votos, id) ? g.votos[id] : null,
    mesa: ["voto", "resultado", "fim"].includes(g.fase) ? g.mesa.map((m) => fim ? { ...m } : { carta: m.carta }) : [],
    resultado: fim ? g.resultado : null, restantes: g.baralho.length,
  };
}
function tirar(g, id, carta) {
  if (!Number.isInteger(carta) || !g.maos[id]?.includes(carta)) return false;
  g.maos[id].splice(g.maos[id].indexOf(carta), 1); g.escolhas[id] = carta; return true;
}
function pontuar(g) {
  const narrador = g.ordem[g.narrador], cartaCerta = g.escolhas[narrador];
  const acertos = g.ordem.filter((id) => id !== narrador && g.votos[id] === cartaCerta);
  const todosOuNinguem = acertos.length === 0 || acertos.length === g.ordem.length - 1;
  const ganhos = Object.fromEntries(g.ordem.map((id) => [id, 0]));
  if (todosOuNinguem) { for (const id of g.ordem) if (id !== narrador) ganhos[id] += 2; }
  else { ganhos[narrador] += 3; for (const id of acertos) ganhos[id] += 3; }
  for (const [votante, carta] of Object.entries(g.votos)) {
    const dono = g.mesa.find((m) => m.carta === carta)?.dono;
    if (dono && dono !== narrador && dono !== votante) ganhos[dono]++;
  }
  for (const id of g.ordem) g.pontos[id] += ganhos[id];
  g.resultado = { cartaCerta, ganhos, votos: { ...g.votos }, acertos: acertos.length };
  g.fase = Math.max(...Object.values(g.pontos)) >= META ? "fim" : "resultado";
}
function acao(g, id, data) {
  if (!g.ordem.includes(id)) return "Você não está jogando.";
  const narrador = g.ordem[g.narrador], tipo = data.type;
  if (tipo === "dica") {
    if (g.fase !== "dica" || id !== narrador) return "Agora é a vez do narrador.";
    const dica = String(data.dica || "").trim().replace(/\s+/g, " ");
    if (dica.length < 2 || dica.length > 120) return "Escreva uma dica de 2 a 120 caracteres.";
    if (!tirar(g, id, data.carta)) return "Escolha uma carta da sua mão.";
    g.dica = dica; g.fase = "escolha"; return;
  }
  if (tipo === "escolher") {
    if (g.fase !== "escolha" || id === narrador || Object.hasOwn(g.escolhas, id)) return "Sua escolha já foi feita ou não é o momento.";
    if (!tirar(g, id, data.carta)) return "Escolha uma carta da sua mão.";
    if (Object.keys(g.escolhas).length === g.ordem.length) { g.mesa = embaralhar(g.ordem.map((dono) => ({ dono, carta: g.escolhas[dono] }))); g.fase = "voto"; }
    return;
  }
  if (tipo === "votar") {
    if (g.fase !== "voto" || id === narrador || Object.hasOwn(g.votos, id)) return "Você não pode votar agora.";
    if (!Number.isInteger(data.carta) || !g.mesa.some((m) => m.carta === data.carta) || g.escolhas[id] === data.carta) return "Escolha outra carta da mesa.";
    g.votos[id] = data.carta;
    if (Object.keys(g.votos).length === g.ordem.length - 1) pontuar(g);
    return;
  }
  if (tipo === "proxima") {
    if (g.fase !== "resultado") return "A rodada ainda não terminou.";
    g.descarte.push(...g.mesa.map((m) => m.carta));
    for (const p of g.ordem) { const carta = comprar(g); if (carta !== undefined) g.maos[p].push(carta); }
    g.narrador = (g.narrador + 1) % g.ordem.length; g.rodada++; g.dica = ""; g.escolhas = {}; g.votos = {}; g.mesa = []; g.resultado = null; g.fase = "dica";
    return;
  }
  return "Ação desconhecida.";
}
module.exports = { novo, mostrar, acao, META };
