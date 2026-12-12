// Leilão de Times — servidor multiplayer (Express + Socket.io)
const express = require("express");
const http = require("http");
const path = require("path");
const { Server } = require("socket.io");
const { simulate, FORMATIONS } = require("./servidor/jogos/simulador.js");
const { cleanPins } = require("./public/escalacao.js");
const Juri = require("./servidor/jogos/juri.js");
const Ratings = require("./public/ratings.js");
const { rid, novoCodigo, buscarSala, protegerCanais } = require("./servidor/comum/salas.js");
const ALL_FORMATIONS = new Set(["auto", ...Object.keys(FORMATIONS.futsal), ...Object.keys(FORMATIONS.futebol)]);

const app = express();
const server = http.createServer(app);
// Registra pausas reais do processo sem identificar jogadores nem salas.
const atrasoDoServidor = require("node:perf_hooks").monitorEventLoopDelay({ resolution: 20 });
atrasoDoServidor.enable();
setInterval(() => {
  const ms = atrasoDoServidor.max / 1e6;
  if (ms > 500) console.warn(`Servidor: processamento ficou ${Math.round(ms)} ms sem atender eventos`);
  atrasoDoServidor.reset();
}, 10000).unref();
// compressão das mensagens do WebSocket: os pacotes dos jogos em tempo real se repetem muito e encolhem bastante
// cors: o programa de PC (corrida-pc.js) abre o jogo em 127.0.0.1 e, com internet, liga os sockets aqui no site
const io = new Server(server, { perMessageDeflate: { threshold: 128 }, cors: { origin: require("./servidor/corrida/corrida-pc.js").corsPC } });
protegerCanais(io); // um evento com dados quebrados não derruba mais o servidor (antes dos jogos abrirem os canais)
require("./servidor/jogos/banco.js")(io); // Banco da Galera: jogo de tabuleiro, canal /banco
require("./servidor/jogos/uno.js")(io); // Uno da Galera: jogo de cartas, canal /uno
require("./servidor/jogos/sinuca.js")(io); // Sinuca da Galera: bola 8, canal /sinuca
require("./servidor/jogos/truco.js")(io); // Truco da Galera: truco paulista, canal /truco
require("./servidor/jogos/bloqueio.js")(io); // Bloqueio: corrida de peões com paredes (Quoridor), canal /bloqueio
require("./servidor/jogos/domino.js")(io); // Dominó da Galera: dominó de dupla, canal /domino
require("./servidor/jogos/ludo.js")(io); // Ludo da Galera: ludo de 2 a 4 jogadores, canal /ludo
require("./servidor/jogos/botao.js")(io); // Futebol de Botão da Galera: x1, duplas ou rei do campo, canal /botao
const corrida = require("./servidor/corrida/corrida.js")(io); // Corrida da Galera: kart com fantasmas em Mônaco, Interlagos e Tóquio, canal /corrida
const ginasio = require("./servidor/jogos/ginasio.js")(io); // Ginasio: Galeramon e Pokemon em tempo real, canal /ginasio
require("./servidor/comum/lobby.js").attach(io); // lista de salas abertas de todos os jogos, canal /lobby
require("./servidor/jogos/vila.js")(io, ginasio); // Vila da Galera: o lobby em mapinha, canal /vila
require("./servidor/jogos/tiro.js")(io); // o tiro antigo (public/tiro-antigo/): FPS de arena x1 ou x2 com AK-47 e AWP, canal /tiro
require("./servidor/jogos/tiro-rele.js")(server, app); // Tiro da Galera novo (public/tiro/): relé WebSocket do online, /tiro/rele/
require("./servidor/jogos/tiro-perfil.js")(app); require("./servidor/jogos/tiro-editor.js")(app); // o editor de mapas do Tiro grava os mapas (só com CORRIDA_EDITOR=1, no próprio PC) // Tiro da Galera novo: o perfil de cada um no banco (nível, armas, classes), /tiro/perfil/
require("./servidor/jogos/pelada.js")(io); // Pelada da Galera: futsal 3D do 1x1 ao 5x5, canal /pelada (e o Rocket, de carro)
require("./servidor/jogos/batalha.js")(io); // Batalha da Galera: batalha de balões de kart estilo Mario Kart, canal /batalha
const Ritmo = require("./public/leilao/ritmo.js"); // quanto dura cada parte do campeonato ao vivo
// o banco de dados (bd.js: SQLite, carreiras de treinador). Se não abrir, o resto do site segue funcionando.
try { require("./servidor/comum/bd.js").abrir(); } catch (e) { console.warn("Banco de dados não abriu:", e.message); }
require("./servidor/corrida/corrida-temporada.js")(io, corrida); // temporada solo de Fórmula 1, canal /corrida-temporada
require("./servidor/corrida/corrida-temporada-grupo.js")(io, corrida); // temporada de Fórmula 1 com os amigos, sala com código, canal /corrida-temporada-grupo
require("./servidor/corrida/corrida-controle.js").attach(io, app);
require("./servidor/corrida/corrida-controle-site.js").attach(io, app); // o controle no celular pelo site: o celular e o jogo juntos por um código (2026-11-25) // o controle no celular (só no programa de PC: um servidor HTTPS na rede local, aberto quando o jogo pede)
require("./servidor/carreira/fotos-jogadores.js").attach(app);
require("./servidor/carreira/carreira.js")(io); // Carreira de Treinador: a temporada contra o computador, salva no banco, canal /carreira
const carreiraOnline = require("./servidor/carreira/carreira-online.js")(io); // Carreira em grupo: a sala com código, cada amigo num clube do mesmo mundo, canal /carreira-online
require("./servidor/admin/moderacao-api.js").attach(app, carreiraOnline); // o workflow manual do GitHub edita salas vivas
require("./servidor/admin/admin-carreira.js").attach(app, carreiraOnline); // painel privado em URL separada, com login pelo GitHub
require("./servidor/admin/admin-pokemon.js").attach(app); // edição dos times Pokémon dos líderes e treinadores
require("./servidor/admin/admin-pilotos.js").attach(app); // edição dos perfis dos pilotos de F1
const noite = require("./servidor/jogos/noite.js"); noite.attach(io); // Noite da Galera: levar todo mundo para outro jogo e o placar da noite, canal /noite
require("./servidor/jogos/tenis.js")(io); // Tênis da Galera: tênis arcade, simples ou duplas, com robôs, canal /tenis
require("./servidor/jogos/digita.js")(io); // Corrida de Digitação: quem digita a frase mais rápido, canal /digita
require("./servidor/jogos/futevolei.js")(io); // Futevôlei da Galera: futevôlei 3D na areia, 1x1 ou duplas, com robôs, canal /futevolei
require("./servidor/jogos/haxball.js")(io); // Haxball da Galera: futebol de discos 2D, de 1x1 a 5x5, canal /haxball
require("./servidor/jogos/cozinha.js")(io); // Cozinha da Galera: o Overcooked da galera, de 1 a 4 cozinheiros, canal /cozinha
require("./servidor/jogos/drag.js")(io); // Drag da Galera: o racha de até 4 pessoas (o resto são rivais robôs), canal /drag
require("./servidor/jogos/proibida.js")(io); // Palavra Proibida da Galera: explicar palavras em dois times, canal /proibida
require("./servidor/jogos/rumi.js")(io); // Rumi da Galera: o jogo de peças numeradas clássico, 2 a 4 com robôs, canal /rumi
require("./servidor/jogos/mercadores.js")(io); // Mercadores da Vila: pedras, cartas com desconto e patronos, 2 a 5 com robôs, canal /mercadores
require("./servidor/jogos/habitats.js")(io); // Habitats: terrenos e animais, 2 a 4 com robôs, canal /habitats
require("./servidor/jogos/dixit.js")(io); // Dixit da Vila: histórias, cartas secretas e votos
app.get(["/flip7", "/flip7/"], (req, res) => res.redirect("/dixit/"));
require("./servidor/corrida/corrida-editor-online.js").attach(app); // (o editor de cenário no site, com login pelo GitHub: antes dos arquivos, para o rascunho valer)
app.use(express.static(path.join(__dirname, "public")));
require("./servidor/corrida/corrida-pc.js").attach(app); require("./servidor/corrida/corrida-editor.js").attach(app); // (o editor de cenário: só com CORRIDA_EDITOR=1, no próprio PC) // o programa de PC: versão, recordes feitos sem internet, CORS e o /corrida/pc.js (antes das rotas /api/)
// Traçado calculado para a corrida: não inicia trabalho pesado em resposta a acessos externos.
app.get("/api/corrida/linha/:pista", (req, res) => {
  const pistas = require("./public/corrida/pistas.js").PISTAS;
  if (!Object.hasOwn(pistas, req.params.pista)) return res.sendStatus(404);
  const linha = require("./servidor/corrida/corrida-robos.js").linhaF1Pronta(req.params.pista);
  if (!linha) return res.sendStatus(404);
  res.set("Cache-Control", "no-store").json(linha);
});
// as músicas da Vila: os arquivos de áudio da pasta public/musica (ou MUSICA_DIR), em ordem alfabética
const PASTA_MUSICA = process.env.MUSICA_DIR || path.join(__dirname, "public", "musica");
if (process.env.MUSICA_DIR) app.use("/musica", express.static(PASTA_MUSICA));
app.get("/api/musicas", (req, res) => {
  let lista = [];
  try {
    lista = require("fs").readdirSync(PASTA_MUSICA).filter((f) => /\.(mp3|ogg|m4a|wav)$/i.test(f)).sort((a, b) => a.localeCompare(b, "pt", { numeric: true }))
      .map((f) => ({ nome: f.replace(/\.[^.]+$/, "").replace(/^\s*\d+\s*[-._)]\s*/, ""), url: "/musica/" + encodeURIComponent(f) }));
  } catch (e) { /* sem pasta, sem músicas */ }
  res.json(lista);
});
// Modo drag: basta colocar MP3 na pasta; a lista é lida a cada corrida.
const PASTA_MUSICA_DRAG = path.join(__dirname, "public", "corrida", "drag", "musicas");
app.get("/api/corrida/drag/musicas", (req, res) => {
  let lista = [];
  try {
    lista = require("fs").readdirSync(PASTA_MUSICA_DRAG)
      .filter((f) => /\.mp3$/i.test(f))
      .sort((a, b) => a.localeCompare(b, "pt", { numeric: true }))
      .map((f) => ({ nome: f.replace(/\.mp3$/i, ""), url: "/corrida/drag/musicas/" + encodeURIComponent(f) }));
  } catch (e) { /* pasta vazia ou ausente */ }
  res.json(lista);
});
// a estante de troféus da Carreira (todas as carreiras, solo e em grupo): o ranking dos técnicos e as últimas conquistas
// os recordes de volta da Corrida (os 5 melhores de cada pista, para sempre): o placar do Autódromo na Vila
app.get("/api/recordes-corrida", (req, res) => {
  try {
    const T = require("./public/corrida/pistas.js"), rec = require("./servidor/comum/bd.js").recordesCorrida(), set = require("./servidor/comum/bd.js").setoresCorrida();
    res.json({ pistas: T.idsNaEscolha().map((id) => [id, T.PISTAS[id]]).map(([id, p]) => ({ id, nome: p.name, top: rec[id] || [], setores: set[id] || [null, null, null] })) });
  } catch (e) { res.status(500).json({ erro: "O placar não abriu." }); }
});
// a pré-carga da Corrida (public/corrida/pre-carga.js): a lista dos arquivos pesados de todas as pistas (céus, fotos do GP e da tela de
// carregamento, modelos dos carros e dos enfeites), que o navegador baixa aos poucos no menu e guarda no cache do service worker (sw.js)
let listaPreCarga = null;
app.get("/api/corrida/pre-carga", (req, res) => {
  try {
    if (!listaPreCarga) {
      const fs = require("fs"), raiz = path.join(__dirname, "public", "corrida"), PESADO = /\.(glb|gltf|bin|jpg|jpeg|png|webp|avif)$/i, lista = [];
      const varrer = (rel) => { let itens = []; try { itens = fs.readdirSync(path.join(raiz, rel), { withFileTypes: true }); } catch { return; }
        for (const d of itens) { const r = rel ? rel + "/" + d.name : d.name; if (d.isDirectory()) varrer(r); else if (PESADO.test(d.name)) lista.push({ f: "/corrida/" + r, t: fs.statSync(path.join(raiz, r)).size }); } };
      for (const pasta of ["ceus", "gp-fotos", "f1", "natureza", "kenney"]) varrer(pasta);
      for (const d of fs.readdirSync(raiz)) if (/^(carregamento-|capa-|fundo-).*\.(jpg|webp|png)$/i.test(d)) lista.push({ f: "/corrida/" + d, t: fs.statSync(path.join(raiz, d)).size });
      listaPreCarga = lista;
    }
    res.set("Cache-Control", "public, max-age=600").json(listaPreCarga);
  } catch (e) { res.status(500).json({ erro: "A lista da pré-carga não abriu." }); }
});
// a tela inicial da Corrida: quem está online, as salas abertas e o desafio da semana
app.get("/api/corrida/menu", (req, res) => {
  try { res.json(require("./servidor/corrida/corrida-menu.js").resumo(io, require("./servidor/comum/bd.js"))); } catch (e) { res.status(500).json({ erro: "O menu não abriu." }); }
});
app.get("/api/estante", (req, res) => { try { res.json(require("./servidor/comum/bd.js").estante()); } catch (e) { res.status(500).json({ erro: "A estante não abriu." }); } });
// a estante da F1 com os amigos: o ranking dos pilotos de verdade (títulos, vitórias e pódios das temporadas em grupo) e as últimas conquistas
// (com o nome e a cor das equipes e o nome do GP, para a Vila, que não carrega os arquivos da Corrida)
app.get("/api/corrida/estante", (req, res) => {
  try {
    const d = require("./servidor/comum/bd.js").estanteCorrida(), Eq = require("./public/corrida/f1-pilotos-2026.js").EQUIPES, Gp = require("./public/corrida/gp-info.js");
    const eq = (x) => { const e = Eq[x.equipe]; if (e) { x.equipeNome = e.nome; x.cor = e.cor; } return x; };
    d.ranking.forEach(eq);
    d.ultimas.forEach((x) => { eq(x); if (x.pista) x.gpNome = (Gp.get(x.pista)?.gp || x.pista).replace(/^Grande Prêmio/, "GP"); });
    res.set("Cache-Control", "no-store"); res.json(d);
  } catch (e) { res.status(500).json({ erro: "A estante não abriu agora." }); }
});
// Escudos da Carreira guardados no Git. O mesmo endereço serve a tela e o canvas das notícias, sem chamar a API em jogo.
const escudosApi = (() => { try { return require("./public/carreira/escudos-api.json"); } catch { return {}; } })();
app.get("/api/escudo/:id", (req, res) => {
  const id = req.params.id;
  if (!/^[a-z0-9-]+$/.test(id) || !Object.hasOwn(escudosApi, id)) return res.status(404).end();
  res.set("Cache-Control", "public, max-age=604800");
  res.sendFile(path.join(__dirname, "public", "carreira", "escudos-locais", `${id}.png`), (erro) => {
    if (erro && !res.headersSent) res.status(404).end();
  });
});
// Emblemas da F1 baixados para o Git: a tela e o canvas usam o mesmo endereço local.
const logosF1 = (() => { try { return require("./public/corrida/logos/index.json"); } catch { return {}; } })();
app.get("/api/corrida/logo/:id", (req, res) => {
  const ano = /^20\d\d$/.test(String(req.query.ano || "")) ? `-${req.query.ano}` : "", porAno = ano && Object.hasOwn(logosF1, req.params.id + ano) ? req.params.id + ano : null; // o logo da equipe naquela temporada (f1-temporadas.js logoF1)
  const id = req.params.id, equipe = logosF1[porAno] || (Object.hasOwn(logosF1, id) && logosF1[id]);
  if (!/^[a-z0-9-]+$/.test(id) || !equipe?.arquivo) return res.status(404).end();
  res.set("Cache-Control", "public, max-age=604800");
  res.sendFile(path.join(__dirname, "public", "corrida", "logos", equipe.arquivo), (erro) => {
    if (erro && !res.headersSent) res.status(404).end();
  });
});
app.get("/leilao", (req, res) => res.redirect("/leilao/"));
app.get("/banco", (req, res) => res.redirect("/banco/"));
app.get("/uno", (req, res) => res.redirect("/uno/"));
app.get("/sinuca", (req, res) => res.redirect("/sinuca/"));
app.get("/truco", (req, res) => res.redirect("/truco/"));
app.get("/domino", (req, res) => res.redirect("/domino/"));
app.get("/bloqueio", (req, res) => res.redirect("/bloqueio/"));
app.get("/ludo", (req, res) => res.redirect("/ludo/"));
app.get("/botao", (req, res) => res.redirect("/botao/"));
app.get("/corrida", (req, res) => res.redirect("/corrida/"));
app.get("/tiro", (req, res) => res.redirect("/tiro/"));
app.get("/pelada", (req, res) => res.redirect("/pelada/"));
app.get("/batalha", (req, res) => res.redirect("/batalha/"));
app.get("/ginasio", (req, res) => res.redirect("/ginasio/"));
app.get("/carreira", (req, res) => res.redirect("/carreira/"));
app.get("/tenis", (req, res) => res.redirect("/tenis/"));
app.get("/futevolei", (req, res) => res.redirect("/futevolei/"));
app.get("/haxball", (req, res) => res.redirect("/haxball/"));
app.get("/cozinha", (req, res) => res.redirect("/cozinha/"));
app.get("/digita", (req, res) => res.redirect("/digita/"));
app.get("/rumi", (req, res) => res.redirect("/rumi/"));
app.get("/mercadores", (req, res) => res.redirect("/mercadores/"));
app.get("/habitats", (req, res) => res.redirect("/habitats/"));
app.get("/dixit", (req, res) => res.redirect("/dixit/"));
app.get("/proibida", (req, res) => res.redirect("/proibida/"));
app.get("/estudo", (req, res) => res.redirect("/estudo/"));
// Rocket da Galera: a mesma página da Pelada, no modo carros (o Express trata "/rocket" e "/rocket/" como iguais)
app.get("/rocket", (req, res) => { const [p, q] = req.originalUrl.split("?"); return p.endsWith("/") ? res.sendFile(path.join(__dirname, "public", "pelada", "index.html")) : res.redirect("/rocket/" + (q ? "?" + q : "")); });
app.get("/vendor/marked.js", (req, res) => res.sendFile(require.resolve("marked/marked.min.js")));
app.use("/vendor/three", express.static(path.dirname(require.resolve("three"))));
app.use("/vendor/three-addons", express.static(path.join(path.dirname(require.resolve("three")), "../examples/jsm"))); // GLTFLoader etc.
app.get("/vendor/purify.js", (req, res) => res.sendFile(require.resolve("dompurify/dist/purify.min.js")));

const rooms = new Map(); // code -> room
require("./servidor/comum/lobby.js").registrar("leilao", rooms, { max: 0, jogadores: (r) => Object.values(r.captains).map((c) => ({ nome: c.name, online: c.sockets.size > 0, host: r.captains[r.hostCap] === c })) }); // aparece na lista de salas da Vila

// ---------- Resultado colado (modo suspense) ----------
// Divide o texto da IA em partes pelos títulos Markdown (## …) para revelar uma de cada vez.
function splitSections(text) {
  const lines = text.replace(/\r\n?/g, "\n").split("\n");
  const levelOf = (l) => { const m = /^(#{1,4})\s+\S/.exec(l); return m ? m[1].length : 0; };
  const counts = {}; lines.forEach((l) => { const v = levelOf(l); if (v) counts[v] = (counts[v] || 0) + 1; });
  let lvl = [1, 2, 3, 4].find((v) => (counts[v] || 0) >= 2) || [1, 2, 3, 4].find((v) => counts[v]);
  let parts = [];
  if (lvl) {
    let cur = [];
    for (const l of lines) {
      const v = levelOf(l);
      if (v && v <= lvl && cur.join("").trim()) { parts.push(cur.join("\n").trim()); cur = []; }
      cur.push(l);
    }
    if (cur.join("").trim()) parts.push(cur.join("\n").trim());
    // um "# Título" isolado no topo gruda na parte seguinte
    if (parts.length > 1 && parts[0].split("\n").filter((x) => x.trim()).length === 1) parts = [parts[0] + "\n\n" + parts[1], ...parts.slice(2)];
  } else {
    // sem títulos: agrupa parágrafos de 3 em 3
    const paras = text.split(/\n\s*\n/).map((x) => x.trim()).filter(Boolean);
    for (let i = 0; i < paras.length; i += 3) parts.push(paras.slice(i, i + 3).join("\n\n"));
  }
  return parts.slice(0, 60);
}
function revealPublic(room) {
  const r = room.reveal;
  // com os pênaltis da galera, o campeonato vai sendo simulado aos poucos: até chegar ao fim, o total é o previsto
  const total = r.lives && !r.completo ? Math.max(r.previstas || 0, r.sections.length) : r.sections.length;
  // o resumo (para o card do campeão) só vai para os participantes depois que tudo foi revelado
  const out = { total, shown: r.shown, sections: r.sections.slice(0, r.shown).map((s) => s || ""), summary: r.summary && r.shown >= total ? r.summary : null };
  if (r.lives) {
    // campeonato simulado: os jogos das partes já reveladas (para o placar ao vivo), quando cada parte saiu,
    // os confrontos da próxima parte (sem resultado, para os palpites) e os palpites. O bolão é contado no
    // navegador, só com os jogos que já terminaram na tela (senão os pontos entregariam o resultado).
    out.lives = r.lives.slice(0, r.shown);
    out.quando = r.quando.slice(0, r.shown);
    out.proximos = proximos(r).map((j) => ({ id: j.id, titulo: j.titulo, mataMata: j.mataMata, A: j.A, B: j.B }));
    out.palpites = r.palpites;
    // os pênaltis da galera: as pausas do relógio de cada parte e o duelo aberto (os cantos só aparecem no resultado)
    out.pausas = (r.pausas || []).slice(0, r.shown);
    out.duelo = r.duelo ? dueloPublico(r.duelo) : null;
  }
  return out;
}
const dueloPublico = (d) => ({ id: d.id, parte: d.parte, jogo: d.jogo, tipo: d.tipo, min: d.min, cob: d.cob, lado: d.lado, batedor: d.batedor, goleiro: d.goleiro,
  bate: d.bate, defende: d.defende, prazo: d.prazo, escolheu: { chute: !!d.escolhas.chute, pulo: !!d.escolhas.pulo }, resultado: d.resultado, ate: d.ate });
// os jogos da próxima parte a ser revelada (é neles que dá para palpitar). Só abrem depois que os jogos da parte
// de agora terminam na tela: antes disso, os confrontos da próxima entregariam quem ganhou.
const rolandoAte = (r) => {
  const i = r.shown - 1, l = r.lives && r.lives[i];
  if (!l || !r.quando[i]) return 0;
  if (r.duelo || l.jogos.some((j) => j.pendente)) return Infinity; // ainda tem pênalti para a galera decidir
  return r.quando[i] + Ritmo.pausado(r.pausas[i], Date.now()) + Ritmo.duracaoParte(l);
};
const proximos = (r) => (r.lives && r.shown < r.lives.length && r.lives[r.shown] && Date.now() >= rolandoAte(r) ? r.lives[r.shown].jogos : []);
// as trocas fecham (simulou, abriu a votação dos pratos ou o organizador fechou)
function fecharTrocas(room) { if (room.trocas) { room.trocas.aberto = false; room.trocas.props = []; } }
// revelou as partes de..até: marca a hora (para o placar ao vivo) e, no fim do campeonato, avisa a Noite
function revelou(room, de, ate, aoVivo) {
  const r = room.reveal; if (!r.lives) return;
  for (let i = de; i < ate; i++) { r.quando[i] = aoVivo ? Date.now() : 0; r.pausas[i] = []; }
  agendaPenalti(room);
  avisaFimDaParte(room);
  avisaNoite(room);
}
// quando os jogos de agora terminarem, manda o estado de novo (abre os palpites da próxima parte)
function avisaFimDaParte(room) {
  const r = room.reveal, fim = rolandoAte(r);
  if (fim && fim !== Infinity) setTimeout(() => { if (room.reveal === r) broadcast(room); }, fim - Date.now() + 100);
}
// no fim do campeonato (tudo revelado), avisa a Noite quem foi o campeão
function avisaNoite(room) {
  const r = room.reveal;
  if (r.completo && r.shown >= r.sections.length && r.campeao && !r.noiteFeita && room.captains[r.campeao]) {
    r.noiteFeita = true;
    const nome = (id) => room.captains[id].name;
    noite.vitoria("leilao", room.code, [nome(r.campeao)], room.order.filter((id) => id !== r.campeao && room.captains[id].team.length).map(nome));
  }
}

// ---------- os pênaltis da galera ----------
// Quando o placar ao vivo da parte que está rolando chega num pênalti que ainda não foi decidido, abre o duelo: o dono
// do time que bate escolhe o canto, o dono do outro time escolhe para onde o goleiro pula, e o relógio da parte para
// (r.pausas). Quem não escolhe a tempo fica com um canto sorteado; o mesmo canto é defesa, e de vez em quando a bola
// vai para fora. Com a decisão, o campeonato é simulado de novo com a mesma semente (o que já saiu não muda).
const zonaQualquer = () => Ritmo.ZONAS[Math.floor(Math.random() * Ritmo.ZONAS.length)];
const decideCobranca = (chute, pulo) => { const fora = Math.random() < Ritmo.DUELO.FORA; return { chute, pulo, fora, gol: !fora && chute !== pulo }; };
// os times como estavam na hora de simular: o campeonato é simulado de novo depois de cada pênalti, e não pode mudar
// se alguém mexer na escalação no meio
const fotoDosTimes = (room) => JSON.parse(JSON.stringify({ order: room.order, captains: Object.fromEntries(room.order.map((id) => {
  const c = room.captains[id]; return [id, { name: c.name, teamName: c.teamName, team: c.team, formation: c.formation, pins: c.pins }];
})) }));
function resimula(room) {
  const r = room.reveal, res = simulate(r.elenco, r.opts, { seed: r.seed, decisoes: r.decisoes, penaltis: r.opts.penaltis });
  Object.assign(r, { sections: res.sections, lives: res.lives, completo: res.completo, previstas: res.previstas, campeao: res.campeao, summary: res.summary });
}
// marca a hora em que o relógio da parte que está rolando chega no próximo pênalti
function agendaPenalti(room) {
  const r = room.reveal; clearTimeout(r.timer); r.timer = null;
  if (!r.lives || r.duelo) return;
  const i = r.shown - 1, live = r.lives[i];
  if (!live || !r.quando[i]) return;
  const j = live.jogos.filter((x) => x.pendente).sort((a, b) => Ritmo.tempoPendente(a) - Ritmo.tempoPendente(b))[0];
  if (!j) return;
  const quando = r.quando[i] + Ritmo.pausado(r.pausas[i], Date.now()) + Ritmo.tempoPendente(j);
  r.timer = setTimeout(() => { if (room.reveal === r) abreDuelo(room, i, j.id); }, Math.max(0, quando - Date.now()));
}
function abreDuelo(room, i, jogoId) {
  const r = room.reveal, j = r.lives[i] && r.lives[i].jogos.find((x) => x.id === jogoId), p = j && j.pendente;
  if (!p || r.duelo) return;
  const agora = Date.now(), dono = (lado) => (lado === "A" ? j.A.id : j.B.id);
  r.duelo = { id: p.id, parte: i, jogo: j.id, tipo: p.tipo, min: p.min, cob: p.cob, lado: p.lado, batedor: p.batedor, goleiro: p.goleiro,
    bate: dono(p.lado), defende: dono(p.lado === "A" ? "B" : "A"), prazo: agora + (p.tipo === "disputa" ? Ritmo.DUELO.DISPUTA : Ritmo.DUELO.JOGO),
    escolhas: {}, resultado: null, ate: null };
  r.pausas[i].push([agora, null]);
  r.timer = setTimeout(() => { if (room.reveal === r) fechaDuelo(room); }, r.duelo.prazo - agora);
  broadcast(room);
}
// os dois escolheram (ou o tempo acabou): decide, simula de novo e mostra o replay; depois o relógio volta a andar
function fechaDuelo(room) {
  const r = room.reveal, d = r.duelo;
  if (!d || d.resultado) return;
  clearTimeout(r.timer);
  d.resultado = decideCobranca(d.escolhas.chute || zonaQualquer(), d.escolhas.pulo || zonaQualquer());
  r.decisoes[d.id] = d.resultado;
  resimula(room);
  d.ate = Date.now() + (d.tipo === "disputa" ? Ritmo.DUELO.REPLAY_DISPUTA : Ritmo.DUELO.REPLAY);
  const pausas = r.pausas[d.parte]; pausas[pausas.length - 1][1] = d.ate;
  broadcast(room);
  r.timer = setTimeout(() => {
    if (room.reveal !== r || r.duelo !== d) return;
    r.duelo = null;
    agendaPenalti(room); avisaFimDaParte(room); avisaNoite(room); broadcast(room);
  }, d.ate - Date.now());
}
// o duelo aberto fecha sem decidir (a parte saiu da tela ou o campeonato acabou de outro jeito)
function cancelaDuelo(r) {
  clearTimeout(r.timer); r.timer = null;
  if (r.duelo && !r.duelo.resultado) { const p = r.pausas[r.duelo.parte]; if (p && p.length && !p[p.length - 1][1]) p.pop(); }
  r.duelo = null;
}
// "revelar tudo": os pênaltis que faltam saem com cantos sorteados, até o campeonato chegar ao fim
function decideTudo(room) {
  const r = room.reveal;
  cancelaDuelo(r);
  for (let volta = 0; volta < 500 && !r.completo; volta++) {
    for (const l of r.lives) if (l) for (const j of l.jogos) if (j.pendente) r.decisoes[j.pendente.id] = decideCobranca(zonaQualquer(), zonaQualquer());
    resimula(room);
  }
}
// antes de trocar o resultado (simulou de novo, apagou, reiniciou...): para o relógio dos pênaltis
function paraRelogios(room) { const r = room.reveal; if (r && r.lives) cancelaDuelo(r); }


const str = (v, d, max = 30) => { const t = String(v ?? "").trim().slice(0, max); return t || d; };
function cleanTerms(t = {}) {
  return {
    item: str(t.item, "item"), items: str(t.items, "itens"),
    team: str(t.team, "time"), teams: str(t.teams, "times"),
    prefix: str(t.prefix, "Time"), icon: str(t.icon, "🏆", 8), label: str(t.label, "Personalizado", 40),
    prompt: ["futsal", "futebol", "cs", "valorant", "food", "generic"].includes(t.prompt) ? t.prompt : "generic",
    skin: ["hamburguer", "pizza", "drink", "sobremesa"].includes(t.skin) ? t.skin : null, // desenho montado nos temas de comida
  };
}
function cleanComp(c, perTeam) {
  c = c || {};
  const mode = ["min", "exact"].includes(c.mode) ? c.mode : "free";
  const clean = (o) => { const r = {}; for (const [k, v] of Object.entries(o || {}).slice(0, 12)) { const n = parseInt(v); if (n > 0) r[String(k).slice(0, 30)] = Math.min(n, 11); } return r; };
  const slots = clean(c.slots), req = clean(c.req);
  if (mode === "exact" && Object.values(slots).reduce((a, b) => a + b, 0) !== perTeam) return { mode: "free", slots, req };
  if (mode === "min" && Object.values(req).reduce((a, b) => a + b, 0) > perTeam) return { mode: "free", slots, req };
  if (mode !== "free" && !Object.keys(mode === "exact" ? slots : req).length) return { mode: "free", slots, req };
  return { mode, slots, req };
}
const num = (v, d) => { const n = parseInt(v); return Number.isFinite(n) ? n : d; };

function slotsLeft(room, cap) { return room.config.perTeam - cap.team.length; }
function maxBid(room, cap) {
  return cap.coins - (slotsLeft(room, cap) - 1) * room.config.minBid;
}
function eligible(room) {
  return room.order.map((id) => room.captains[id]).filter((c) => slotsLeft(room, c) > 0);
}

// ---------- Composição (ex.: todo time precisa de 1 goleiro) ----------
// config.comp = { mode: "free" | "min" | "exact", slots: {cat: n}, req: {cat: n} }
// A categoria de cada item vem do texto entre parênteses no fim: "Neuer (Goleiro)".
const catOf = (item) => { const m = /\(([^)]+)\)\s*$/.exec(item); return m ? m[1].trim() : null; };
function countCat(cap, cat) { return cap.team.filter((t) => catOf(t.player) === cat).length; }
function reqOf(room) {
  const c = room.config.comp;
  return c.mode === "exact" ? c.slots : c.mode === "min" ? c.req : {};
}
function missing(room, cap) { // vagas que ainda precisam ir para categorias obrigatórias
  const req = reqOf(room); let n = 0;
  for (const [k, v] of Object.entries(req)) n += Math.max(0, v - countCat(cap, k));
  return n;
}
function canTake(room, cap, item) {
  const left = slotsLeft(room, cap);
  if (left <= 0) return false;
  const comp = room.config.comp;
  if (comp.mode === "free") return true;
  const cat = catOf(item), req = reqOf(room);
  if (comp.mode === "exact" && cat && comp.slots[cat] != null && countCat(cap, cat) >= comp.slots[cat]) return false;
  const helps = cat && req[cat] != null && countCat(cap, cat) < req[cat] ? 1 : 0;
  // item obrigatório escasso: se quem já tem o suficiente pegar, falta para quem ainda precisa
  if (cat && req[cat] != null && !helps) {
    const othersNeed = room.order.reduce((n, id) => { const o = room.captains[id]; return o === cap || slotsLeft(room, o) <= 0 ? n : n + Math.max(0, req[cat] - countCat(o, cat)); }, 0);
    const disponiveis = [...room.pool, ...room.unsold, ...(room.lote?.restantes || [])];
    const supply = disponiveis.filter((it) => catOf(it) === cat && it !== item).length;
    if (supply < othersNeed) return false;
  }
  return left - 1 >= missing(room, cap) - helps;
}
function takers(room, item) { return room.order.filter((id) => canTake(room, room.captains[id], item)); }
// o time cumpre a composição? (exata: nenhuma categoria passa do limite; mínima: as obrigatórias estão lá)
function compOk(room, team) {
  const comp = room.config.comp, n = (cat) => team.filter((t) => catOf(t.player) === cat).length;
  if (comp.mode === "exact") return Object.entries(comp.slots).every(([k, v]) => n(k) <= v);
  if (comp.mode === "min") return Object.entries(comp.req).every(([k, v]) => n(k) >= v);
  return true;
}

// Public view of the room (sealed bids hidden until reveal)
function view(room, forId) {
  const cur = room.current;
  let current = null;
  if (cur) {
    const revealed = room.phase === "reveal";
    const bids = {};
    for (const id of Object.keys(cur.bids)) {
      bids[id] = revealed || id === forId ? cur.bids[id] : { hidden: true };
    }
    current = { player: cur.player, bids, result: revealed ? cur.result : null, deadline: cur.deadline, eligible: cur.eligible,
      high: cur.high || null, feed: cur.feed || [], passed: cur.passed || {}, finalStretch: !!cur.finalStretch };
  }
  // roleta oculta: até o fim, ninguém recebe os nomes que ainda estão na roleta (só o sorteado)
  const hide = room.config.hidePool && room.phase !== "done";
  const spin = hide && room.spin ? { ...room.spin, names: room.spin.names.map((n, i) => (i === room.spin.index ? n : "?")) } : room.spin;
  return {
    code: room.code,
    phase: room.phase,
    config: room.config,
    poolCount: room.pool.length,
    pool: hide ? room.pool.map(() => "?") : room.pool,
    poolHidden: hide,
    unsold: room.unsold,
    spin,
    captains: room.order.map((id) => {
      const c = room.captains[id];
      return { id, name: c.name, teamName: c.teamName || "", formation: c.formation || "auto", pins: c.pins || {}, coins: c.coins, skipsLeft: c.skipsLeft, team: c.team, connected: c.sockets.size > 0, isHost: id === room.hostCap };
    }),
    current,
    lote: room.lote ? { id: room.lote.id, items: room.lote.items, enviados: Object.keys(room.lote.bids),
      meu: forId && Object.hasOwn(room.lote.bids, forId) ? room.lote.bids[forId] : null,
      aptos: forId && room.captains[forId] ? room.lote.items.map((it) => canTake(room, room.captains[forId], it)) : [],
      resultados: room.phase === "lote_reveal" ? room.lote.resultados : null,
      sorteios: room.phase === "lote_reveal" ? (room.lote.sorteios || []) : [], finalizado: !!room.lote.finalizado } : null,
    log: room.log.slice(-40),
    now: Date.now(),
    reveal: revealPublic(room),
    judge: judgePublic(room, forId),
    comida: comidaPublic(room, forId),
    // trocas depois do leilão: cada um vê só as propostas em que está (as que fez e as que recebeu)
    trocas: room.trocas ? { aberto: room.trocas.aberto, props: room.trocas.props.filter((p) => forId && (p.de === forId || p.para === forId)) } : null,
  };
}

// temas de comida: o pedido do cliente é público; a receita secreta só o dono vê (todas aparecem quando o leilão acaba);
// as características só dos ingredientes que já estão à vista (o da vez e os dos pratos), para não entregar a roleta oculta
function comidaPublic(room, forId) {
  const c = room.comida, skin = room.config.terms.skin; if (!c) return null;
  const ped = Juri.pedidoDe(skin, c.pedido); if (!ped) return null;
  const vistos = new Set(room.order.flatMap((id) => room.captains[id].team.map((x) => x.player)));
  if (room.current) vistos.add(room.current.player);
  const tags = {}; for (const it of vistos) tags[it] = Juri.tagsDe(skin, it);
  const fim = room.phase === "done", rec = (id) => { const r = Juri.receitaDe(skin, id); return r && { id: r.id, nome: r.nome, precisa: r.precisa.map((a) => a.split("|")) }; };
  const receitas = {}; if (fim) for (const id of room.order) receitas[id] = rec(c.receitas[id]);
  return { pedido: { id: ped.id, nome: ped.nome, texto: ped.texto, peso: ped.peso }, tags, combos: Juri.combosVisiveis(skin),
    receita: forId && c.receitas[forId] ? rec(c.receitas[forId]) : null, receitas };
}
// votação dos pratos: cada um vê só os próprios votos; dos outros, só quantos pratos já votou
function judgePublic(room, forId) {
  const j = room.judge; if (!j) return null;
  const voted = {}; for (const [id, m] of Object.entries(j.votes)) voted[id] = Object.keys(m).length;
  return { status: j.status, voted, mine: (forId && j.votes[forId]) || {} };
}
const withDish = (room) => room.order.filter((id) => room.captains[id].team.length);

function broadcast(room) {
  for (const id of room.order) {
    for (const sid of room.captains[id].sockets) io.to(sid).emit("state", view(room, id));
  }
  for (const sid of room.hostSockets) {
    if (room.hostCap && room.captains[room.hostCap].sockets.has(sid)) continue;
    io.to(sid).emit("state", view(room, null));
  }
  // quem entrou em "Só assistir"
  for (const sid of room.watchers) if (!room.hostSockets.has(sid)) io.to(sid).emit("state", view(room, null));
}

function log(room, msg) { room.log.push({ t: Date.now(), msg }); }

// Após a roleta, os sem dono entram em lotes de até cinco. Cada jogador passa por um lote antes do sorteio final.
function abrirLote(room) {
  if (!eligible(room).length || !room.unsold.length) return false;
  if (!room.loteFila?.length) room.loteFila = room.unsold.slice();
  const items = [];
  while (room.loteFila.length && items.length < 5) {
    const it = room.loteFila.shift(), i = room.unsold.indexOf(it);
    if (i < 0) continue;
    if (!takers(room, it).length) continue;
    items.push(it);
  }
  if (!items.length) return false;
  room.unsold = room.unsold.filter((it) => !items.includes(it));
  room.current = null; room.spin = null;
  room.lote = { id: rid(6), items, restantes: items.slice(), bids: {}, resultados: [] };
  room.phase = "lote";
  log(room, `Leilão dos sem dono: ${items.length} ${room.config.terms.items} em disputa com lances secretos.`);
  return true;
}
// Depois de todos os lotes, distribui os sem dono de graça, em rodadas entre os times com vaga.
function sortearRestantes(room) {
  const sorteios = [];
  while (room.unsold.length && eligible(room).length) {
    const ids = room.order.filter((id) => slotsLeft(room, room.captains[id]) > 0);
    for (let i = ids.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [ids[i], ids[j]] = [ids[j], ids[i]]; }
    let entregues = 0;
    for (const id of ids) {
      const cap = room.captains[id], possiveis = room.unsold.filter((item) => canTake(room, cap, item));
      if (!possiveis.length) continue;
      const item = possiveis[Math.floor(Math.random() * possiveis.length)];
      room.unsold.splice(room.unsold.indexOf(item), 1);
      cap.team.push({ player: item, price: 0, sorteio: true });
      sorteios.push({ player: item, winner: id }); entregues++;
      log(room, `🎲 ${item} sorteado de graça para ${cap.name}.`);
    }
    if (!entregues) break; // não há jogador que caiba nas vagas restantes
  }
  room.sorteioFinalFeito = true;
  if (eligible(room).length) log(room, "Ainda há vagas sem jogador compatível para o sorteio.");
  return sorteios;
}
function resolverLote(room) {
  const lote = room.lote; if (!lote || room.phase !== "lote") return;
  for (let i = 0; i < lote.items.length; i++) {
    const item = lote.items[i];
    const ofertas = Object.entries(lote.bids).map(([id, lances]) => ({ id, amount: lances[i] }))
      .filter((o) => o.amount != null && room.captains[o.id] && canTake(room, room.captains[o.id], item) && o.amount <= room.captains[o.id].coins);
    let resultado = { player: item, winner: null, amount: 0 };
    if (ofertas.length) {
      const maior = Math.max(...ofertas.map((o) => o.amount)), empatados = ofertas.filter((o) => o.amount === maior);
      const vencedor = empatados[Math.floor(Math.random() * empatados.length)], cap = room.captains[vencedor.id];
      cap.coins -= maior; cap.team.push({ player: item, price: maior });
      resultado = { player: item, winner: vencedor.id, amount: maior, tie: empatados.length > 1 };
      log(room, `${item} → ${cap.name} por ${maior} moeda(s)${resultado.tie ? " (empate decidido no sorteio)" : ""}.`);
    } else { room.unsold.push(item); log(room, `${item}: ninguém deu lance válido; continua sem dono.`); }
    lote.resultados.push(resultado);
    lote.restantes.shift();
  }
  // Não sorteia antes de resolver possíveis jogadores da lista principal que voltaram a caber.
  if (!room.loteFila.length && !room.pool.some((it) => takers(room, it).length)) {
    lote.sorteios = sortearRestantes(room); lote.finalizado = true;
  }
  room.phase = "lote_reveal";
  broadcast(room);
}
function checkDone(room) {
  const noOneNeeds = eligible(room).length === 0;
  const nothingFits = !noOneNeeds && !room.pool.some((it) => takers(room, it).length);
  if (!noOneNeeds && !room.sorteioFinalFeito && (room.pool.length === 0 || nothingFits)) {
    const filaJaAberta = Array.isArray(room.loteFila);
    if (abrirLote(room)) return true;
    // A fila pode terminar com itens que não cabem mais, enquanto outros já ofertados ainda podem ser sorteados.
    if (filaJaAberta) {
      room.current = null; room.spin = null;
      room.lote = { id: rid(6), items: [], restantes: [], bids: {}, resultados: [], sorteios: sortearRestantes(room), finalizado: true };
      room.phase = "lote_reveal"; return true;
    }
  }
  if (room.sorteioFinalFeito || noOneNeeds || room.pool.length === 0 || nothingFits) {
    room.phase = "done";
    room.current = null; room.lote = null;
    log(room, noOneNeeds ? "Todo mundo completou as vagas. Leilão encerrado!" : `Não há mais ${room.config.terms.items} compatíveis com as vagas abertas. Leilão encerrado.`);
    return true;
  }
  return false;
}

function resolve(room) {
  const cur = room.current;
  if (!cur || room.phase !== "bidding") return;
  clearTimeout(cur.timer);
  if (room.config.mode === "open") return resolveOpen(room);
  // Quem não respondeu não recebe um jogador automaticamente.
  for (const id of cur.eligible) if (!cur.bids[id]) cur.bids[id] = { skip: true, auto: true };
  const offers = cur.eligible.filter((id) => cur.bids[id].amount != null).map((id) => ({ id, amount: cur.bids[id].amount }));
  let result;
  if (offers.length === 0) {
    room.unsold.push(cur.player);
    result = { winner: null, amount: 0, tie: false };
    log(room, `${cur.player}: ninguém deu lance. Ficou sem dono.`);
  } else {
    const top = Math.max(...offers.map((o) => o.amount));
    const tied = offers.filter((o) => o.amount === top);
    const w = tied[Math.floor(Math.random() * tied.length)];
    const cap = room.captains[w.id];
    cap.coins -= top;
    cap.team.push({ player: cur.player, price: top });
    result = { winner: w.id, amount: top, tie: tied.length > 1, tiedIds: tied.map((t) => t.id) };
    log(room, `${cur.player} → ${cap.name} por ${top} moeda(s)${tied.length > 1 ? " (empate decidido no sorteio)" : ""}.`);
  }
  cur.result = result;
  room.history.push({ player: cur.player, result, bids: JSON.parse(JSON.stringify(cur.bids)) });
  room.phase = "reveal";
  broadcast(room);
}

function resolveOpen(room) {
  const cur = room.current;
  let result;
  if (!cur.high) {
    room.unsold.push(cur.player);
    result = { winner: null, amount: 0 };
    log(room, `${cur.player}: ninguém deu lance. Ficou sem dono.`);
  } else {
    const cap = room.captains[cur.high.id];
    cap.coins -= cur.high.amount;
    cap.team.push({ player: cur.player, price: cur.high.amount });
    result = { winner: cur.high.id, amount: cur.high.amount };
    log(room, `${cur.player} → ${cap.name} por ${cur.high.amount} moeda(s) (${cur.feed.length} lance${cur.feed.length === 1 ? "" : "s"}).`);
  }
  cur.result = result;
  room.history.push({ player: cur.player, result, bids: {} });
  room.phase = "reveal";
  broadcast(room);
}

// Open mode: a captain is "out" if passed or can no longer outbid the current high
function openOut(room, id) {
  const cur = room.current, c = room.captains[id];
  if (cur.passed[id]) return true;
  if (cur.high && cur.high.id === id) return false;
  const need = cur.high ? cur.high.amount + 1 : room.config.minBid;
  return maxBid(room, c) < need;
}
function openCheckEnd(room) {
  const cur = room.current;
  const rivals = cur.eligible.filter((id) => !(cur.high && cur.high.id === id));
  if (rivals.every((id) => openOut(room, id))) { resolve(room); return true; }
  return false;
}
function openArm(room, ms) {
  const cur = room.current;
  clearTimeout(cur.timer);
  cur.deadline = Date.now() + ms;
  cur.timer = setTimeout(() => { if (room.current === cur && room.phase === "bidding") resolve(room); }, ms);
}

function isHost(room, socket) { return room.hostSockets.has(socket.id); }

io.on("connection", (socket) => {
  let bound = null; // {code, capId}

  const fail = (cb, msg) => cb && cb({ ok: false, error: msg });

  socket.on("create", (data, cb) => {
    try {
      const perTeam = Math.max(1, Math.min(11, num(data.perTeam, 5)));
      const coins = Math.max(1, num(data.coins, 50));
      const skips = Math.max(0, num(data.skips, 1));
      const minBid = Math.max(0, num(data.minBid, 1));
      const mode = data.mode === "open" ? "open" : "secret";
      const timer = mode === "open" ? Math.max(5, Math.min(10, num(data.timer, 5))) : Math.max(0, num(data.timer, 0));
      const players = [...new Set(String(data.players || "").split(/\r?\n/).map((s) => s.trim().slice(0, 60)).filter(Boolean))].slice(0, 400);
      const terms = cleanTerms(data.terms);
      if (players.length < 2) return fail(cb, `Coloque pelo menos 2 ${terms.items} na lista.`);
      if (coins < perTeam * minBid) return fail(cb, `Com lance mínimo ${minBid}, cada participante precisa de pelo menos ${perTeam * minBid} moedas.`);
      const code = novoCodigo(rooms);
      const hostToken = rid();
      const room = {
        code, hostToken, hostSockets: new Set([socket.id]), watchers: new Set(), hostCap: null,
        config: { terms, formLock: data.formLock === "locked" ? "locked" : "fluid", comp: cleanComp(data.comp, perTeam), mode, perTeam, coins, skips: mode === "open" ? 0 : skips, minBid, timer, hidePool: !!data.hidePool },
        pool: players, original: players.slice(), unsold: [], captains: {}, order: [], phase: "lobby",
        current: null, spin: null, log: [], history: [],
        reveal: { sections: [], shown: 0 },
      };
      rooms.set(code, room);
      socket.join(code);
      bound = { code, capId: null };
      log(room, "Sala criada.");
      let capToken = null, capId = null;
      if (data.hostPlays && String(data.hostName || "").trim()) {
        capId = rid(6); capToken = rid();
        room.captains[capId] = { name: Array.from(String(data.hostName).trim()).slice(0, 8).join("").trim(), token: capToken, coins, skipsLeft: skips, team: [], sockets: new Set([socket.id]) };
        room.order.push(capId); room.hostCap = capId; bound.capId = capId;
        log(room, `${room.captains[capId].name} entrou (organizador).`);
      }
      cb({ ok: true, code, hostToken, capId, capToken });
      broadcast(room);
    } catch (e) { fail(cb, "Erro ao criar sala."); }
  });

  socket.on("join", (data, cb) => {
    const room = buscarSala(rooms, data.code);
    if (!room) return fail(cb, "Sala não encontrada. Confira o código.");
    socket.join(room.code);
    // host reconnect
    if (data.hostToken && data.hostToken === room.hostToken) room.hostSockets.add(socket.id);
    // captain reconnect by token
    if (data.capToken) {
      const id = Object.keys(room.captains).find((k) => room.captains[k].token === data.capToken);
      if (id) {
        room.captains[id].sockets.add(socket.id);
        bound = { code: room.code, capId: id };
        cb({ ok: true, code: room.code, capId: id, capToken: data.capToken, host: isHost(room, socket) });
        return broadcast(room);
      }
    }
    if (data.watch || (isHost(room, socket) && !data.name)) {
      bound = { code: room.code, capId: null };
      room.watchers.add(socket.id);
      cb({ ok: true, code: room.code, capId: null, host: isHost(room, socket) });
      return broadcast(room);
    }
    const name = Array.from(String(data.name || "").trim()).slice(0, 8).join("").trim();
    if (!name) return fail(cb, "Digite seu nome.");
    if (room.phase !== "lobby") return fail(cb, "O leilão já começou. Só quem já estava na sala pode voltar.");
    if (Object.values(room.captains).some((c) => c.name.toLowerCase() === name.toLowerCase())) return fail(cb, "Já existe alguém com esse nome.");
    const id = rid(6), token = rid();
    room.captains[id] = { name, token, coins: room.config.coins, skipsLeft: room.config.skips, team: [], sockets: new Set([socket.id]) };
    room.order.push(id);
    bound = { code: room.code, capId: id };
    log(room, `${name} entrou na sala.`);
    cb({ ok: true, code: room.code, capId: id, capToken: token, host: isHost(room, socket) });
    broadcast(room);
  });

  socket.on("host", (data, cb) => {
    const room = bound && rooms.get(bound.code);
    if (!room || !isHost(room, socket)) return fail(cb, "Só o organizador pode fazer isso.");
    const a = data.action;
    if (a === "start") {
      if (room.phase !== "lobby") return fail(cb, "O leilão já começou.");
      if (room.order.length < 2) return fail(cb, "Precisa de pelo menos 2 participantes na sala.");
      // shuffle order for display fairness
      room.order.sort(() => Math.random() - 0.5);
      room.phase = "idle";
      // temas de comida: o pedido do cliente (de todos) e uma receita secreta para cada um
      room.comida = Juri.SKINS.includes(room.config.terms.skin) ? Juri.sortearComida(room.config.terms.skin, room.order) : null;
      log(room, `Leilão começou com ${room.order.length} participantes e ${room.pool.length} ${room.config.terms.items}.`);
    } else if (a === "spin") {
      if (room.phase === "lote_reveal") {
        room.lote = null; room.phase = "idle";
        if (checkDone(room)) return broadcast(room), cb && cb({ ok: true });
      }
      if (!["idle", "reveal"].includes(room.phase)) return fail(cb, "Espere a rodada atual terminar.");
      if (checkDone(room)) return broadcast(room), cb && cb({ ok: true });
      const fits = room.pool.map((it, i) => i).filter((i) => takers(room, room.pool[i]).length);
      const idx = fits[Math.floor(Math.random() * fits.length)];
      const player = room.pool[idx];
      const openSlots = eligible(room).reduce((n, c) => n + slotsLeft(room, c), 0);
      // reta final: não sobram itens extras no geral, ou não sobram extras desta categoria obrigatória
      const cat = catOf(player), req = reqOf(room);
      const catDemand = cat && req[cat] != null ? room.order.reduce((n, id) => n + Math.max(0, req[cat] - countCat(room.captains[id], cat)), 0) : 0;
      const catLeft = cat ? room.pool.filter((it) => catOf(it) === cat).length : 0;
      const finalStretch = fits.length <= openSlots || (catDemand > 0 && catLeft <= catDemand);
      room.spin = { id: rid(4), names: room.pool.slice(), index: idx, at: Date.now() };
      room.pool.splice(idx, 1);
      const elig = takers(room, player);
      room.current = { player, bids: {}, eligible: elig, result: null, deadline: null, timer: null, high: null, feed: [], passed: {}, finalStretch };
      room.phase = "bidding";
      log(room, `A roleta sorteou: ${player}.${finalStretch ? " (reta final: quem ninguém quiser vai para o lote de sem dono)" : ""}`);
      const SPIN_MS = 4200;
      if (room.config.mode === "open") {
        room.current.maxDeadline = room.spin.at + SPIN_MS + 10000;
        openArm(room, SPIN_MS + room.config.timer * 1000);
      } else if (room.config.timer > 0) {
        room.current.deadline = Date.now() + SPIN_MS + room.config.timer * 1000;
        const cur = room.current;
        cur.timer = setTimeout(() => { if (room.current === cur) resolve(room); }, SPIN_MS + room.config.timer * 1000);
      }
    } else if (a === "reveal") {
      if (room.phase === "lote") return resolverLote(room), cb && cb({ ok: true });
      if (room.phase !== "bidding") return fail(cb, "Não há lances abertos.");
      return resolve(room), cb && cb({ ok: true });
    } else if (a === "next") {
      if (room.phase !== "reveal") return fail(cb, "Nada para avançar.");
      room.current = null; room.phase = "idle";
      checkDone(room);
    } else if (a === "undo") {
      if (!["reveal", "idle"].includes(room.phase) || !room.history.length) return fail(cb, "Nada para desfazer.");
      const h = room.history.pop();
      room.judge = null; // os pratos mudaram: votação antiga não vale mais
      if (h.result.winner) {
        const c = room.captains[h.result.winner];
        c.coins += h.result.amount;
        c.team = c.team.filter((t) => t.player !== h.player);
      } else room.unsold = room.unsold.filter((p) => p !== h.player);
      for (const [id, b] of Object.entries(h.bids)) if (b.consumiu) room.captains[id].skipsLeft++;
      room.pool.push(h.player);
      room.current = null; room.phase = "idle";
      log(room, `Desfeito: ${h.player} voltou para a roleta.`);
    } else if (a === "returnUnsold") {
      if (room.phase === "lote" || room.phase === "lote_reveal") return fail(cb, "A rodada dos sem dono já começou.");
      if (!room.unsold.length) return fail(cb, "Não há nada sem dono.");
      room.pool.push(...room.unsold);
      log(room, `${room.unsold.length} ${room.unsold.length === 1 ? room.config.terms.item : room.config.terms.items} sem dono voltaram para a roleta.`);
      room.unsold = [];
      if (room.phase === "done" && eligible(room).length) { room.phase = "idle"; room.sorteioFinalFeito = false; room.loteFila = null; }
    } else if (a === "kick") {
      if (room.phase !== "lobby") return fail(cb, "Só dá para remover participantes antes de começar.");
      const c = room.captains[data.id];
      if (!c || data.id === room.hostCap) return fail(cb, "Participante inválido.");
      for (const sid of c.sockets) io.to(sid).emit("kicked");
      delete room.captains[data.id];
      room.order = room.order.filter((x) => x !== data.id);
      log(room, `${c.name} foi removido.`);
    } else if (a === "judgeOpen") {
      if (!Juri.SKINS.includes(room.config.terms.skin)) return fail(cb, "Esse tema não tem batalha no site. Use o prompt da IA.");
      if (room.phase !== "done") return fail(cb, "Encerre o leilão antes de abrir a votação.");
      if (withDish(room).length < 2) return fail(cb, "Precisa de pelo menos 2 pratos para ter batalha.");
      room.judge = { status: "voting", votes: {} };
      fecharTrocas(room);
      log(room, "Votação aberta! Cada um dá nota para os pratos dos outros.");
    } else if (a === "judgeClose") {
      if (!room.judge || room.judge.status !== "voting") return fail(cb, "A votação não está aberta.");
      try {
        const { sections, summary } = Juri.julgar(room);
        paraRelogios(room);
        room.reveal = { sections, shown: 0, summary };
        room.judge.status = "done";
        log(room, `Votação encerrada e pratos julgados (${sections.length} partes). Prepare-se!`);
      } catch (e) { return fail(cb, e.message); }
    } else if (a === "simFootball") {
      if (!room.order.some((id) => room.captains[id].team.length)) return fail(cb, "Ainda não tem time para simular.");
      if (room.reveal.sections.length && room.reveal.shown < room.reveal.sections.length && !data.force) return fail(cb, "Ainda tem resultado sendo revelado.");
      try {
        const opts = { sport: data.sport, format: data.format, penaltis: data.penaltis !== false };
        const elenco = fotoDosTimes(room), seed = Math.random().toString(36).slice(2, 10);
        const res = simulate(elenco, opts, { seed, decisoes: {}, penaltis: opts.penaltis });
        paraRelogios(room);
        room.reveal = { sections: res.sections, shown: 0, summary: res.summary, lives: res.lives, campeao: res.campeao, completo: res.completo, previstas: res.previstas,
          quando: [], pausas: [], palpites: {}, seed, decisoes: {}, opts, elenco, duelo: null, timer: null };
        fecharTrocas(room);
        log(room, `Campeonato simulado com as notas do FC 27 (${revealPublic(room).total} partes)${opts.penaltis ? ", com os pênaltis decididos pela galera" : ""}. Prepare-se!`);
      } catch (e) { return fail(cb, e.message || "Erro na simulação."); }
    } else if (a === "publish") {
      const text = String(data.text || "").slice(0, 80000).trim();
      if (text.length < 20) return fail(cb, "Cole a resposta da IA antes de publicar.");
      const sections = splitSections(text);
      paraRelogios(room);
      room.reveal = { sections, shown: 0 };
      log(room, `Resultado publicado em ${sections.length} partes. Prepare-se!`);
    } else if (a === "revealNext" || a === "revealAll" || a === "revealPrev") {
      const r = room.reveal;
      if (!r.sections.length) return fail(cb, "Nenhum resultado publicado.");
      if (a === "revealNext" && r.lives && Date.now() < rolandoAte(r)) return fail(cb, "Espere os jogos de agora terminarem.");
      if (a === "revealAll" && r.lives) decideTudo(room);
      if (a === "revealPrev" && r.lives && r.duelo && r.duelo.parte === r.shown - 1) cancelaDuelo(r);
      const antes = r.shown;
      r.shown = a === "revealAll" ? r.sections.length : a === "revealPrev" ? Math.max(0, r.shown - 1) : Math.min(r.sections.length, r.shown + 1);
      if (r.shown > antes) revelou(room, antes, r.shown, a === "revealNext"); // "revelar tudo" mostra os jogos já terminados
    } else if (a === "revealClear") {
      paraRelogios(room);
      room.reveal = { sections: [], shown: 0 };
    } else if (a === "reset") {
      // recomeça o leilão com os mesmos participantes, a mesma lista e as mesmas regras
      if (room.current) clearTimeout(room.current.timer);
      room.pool = room.original.slice();
      room.unsold = []; room.current = null; room.spin = null; room.history = []; room.lote = null; room.loteFila = null; room.sorteioFinalFeito = false;
      paraRelogios(room);
      room.reveal = { sections: [], shown: 0 };
      for (const id of room.order) { const c = room.captains[id]; c.coins = room.config.coins; c.skipsLeft = room.config.skips; c.team = []; c.pins = {}; }
      room.judge = null; room.trocas = null; room.comida = null;
      room.phase = "lobby";
      log(room, "🔄 O organizador reiniciou o leilão. Moedas, pulos e times zerados; todos os itens voltaram para a roleta.");
    } else if (a === "finish") {
      if (room.phase === "lote" && room.lote) room.unsold.push(...room.lote.restantes);
      room.phase = "done"; if (room.current) clearTimeout(room.current.timer); room.current = null; room.lote = null; room.loteFila = null; room.sorteioFinalFeito = false;
      log(room, "O organizador encerrou o leilão.");
    } else if (a === "trocasAbrir" || a === "trocasFechar") {
      // trocas 1 por 1 entre os participantes, depois do leilão (opcional: o organizador abre)
      if (a === "trocasAbrir") {
        if (room.phase !== "done") return fail(cb, "Encerre o leilão antes de abrir as trocas.");
        room.trocas = { aberto: true, props: [] };
        log(room, "🔁 Trocas abertas! Proponha trocar um jogador seu por um de outro time.");
      } else { fecharTrocas(room); log(room, "🔁 Trocas fechadas."); }
    } else return fail(cb, "Ação desconhecida.");
    cb && cb({ ok: true });
    broadcast(room);
  });

  // Os valores de cada pessoa só ficam visíveis ao próprio autor até o fechamento do lote.
  socket.on("loteBid", (data = {}, cb) => {
    const room = bound && rooms.get(bound.code), id = bound && bound.capId;
    if (!room || !id || !room.captains[id]) return fail(cb, "Você não é um participante nesta sala.");
    const lote = room.lote, cap = room.captains[id];
    if (room.phase !== "lote" || !lote || data.id !== lote.id || slotsLeft(room, cap) <= 0) return fail(cb, "Esta rodada não está disponível.");
    if (Object.hasOwn(lote.bids, id)) return fail(cb, "Você já enviou seus lances nesta rodada.");
    if (!Array.isArray(data.lances) || data.lances.length !== lote.items.length) return fail(cb, "Confira os lances da rodada.");
    const lances = []; let total = 0;
    for (let i = 0; i < lote.items.length; i++) {
      const valor = data.lances[i];
      if (valor == null || valor === "") { lances.push(null); continue; }
      const n = Number(valor);
      if (!Number.isSafeInteger(n) || n < room.config.minBid) return fail(cb, `Cada lance precisa ser inteiro e de pelo menos ${room.config.minBid}.`);
      if (!canTake(room, cap, lote.items[i])) return fail(cb, "Um dos jogadores não cabe na composição do seu time.");
      total += n; lances.push(n);
    }
    if (total > cap.coins) return fail(cb, "A soma dos lances não pode passar das suas moedas.");
    lote.bids[id] = lances; cb && cb({ ok: true });
    if (room.order.filter((x) => slotsLeft(room, room.captains[x]) > 0).every((x) => Object.hasOwn(lote.bids, x))) resolverLote(room);
    else broadcast(room);
  });

  socket.on("bid", (data, cb) => {
    const room = bound && rooms.get(bound.code);
    if (!room || !bound.capId) return fail(cb, "Você não é um participante nesta sala.");
    if (room.phase !== "bidding") return fail(cb, "Os lances não estão abertos.");
    const cur = room.current, id = bound.capId, c = room.captains[id];
    if (!cur.eligible.includes(id)) return fail(cb, "Você já completou todas as vagas.");
    if (room.spin && Date.now() - room.spin.at < 3500) return fail(cb, "Espere a roleta parar.");
    if (room.config.mode === "open") {
      if (Date.now() >= cur.deadline) { resolve(room); return fail(cb, "O tempo deste jogador acabou."); }
      if (cur.passed[id]) return fail(cb, "Você já saiu desta disputa.");
      if (data.skip) {
        if (cur.high && cur.high.id === id) return fail(cb, "Você está na frente — não dá para sair agora.");
        cur.passed[id] = true;
        cb && cb({ ok: true });
        if (!openCheckEnd(room)) broadcast(room);
        return;
      }
      if (cur.high && cur.high.id === id) return fail(cb, "Você já tem o maior lance.");
      const amt = parseInt(data.amount);
      const need = cur.high ? cur.high.amount + 1 : room.config.minBid;
      const mx = maxBid(room, c);
      if (!Number.isFinite(amt) || amt < need) return fail(cb, cur.high ? `Precisa cobrir: mínimo ${need}.` : `O lance mínimo é ${need}.`);
      if (amt > mx) return fail(cb, `Seu lance máximo agora é ${mx} (você precisa guardar moedas para as vagas restantes).`);
      cur.high = { id, amount: amt };
      cur.feed.push({ id, amount: amt, t: Date.now() });
      cb && cb({ ok: true });
      if (!openCheckEnd(room)) { openArm(room, Math.max(0, Math.min(cur.maxDeadline, cur.deadline + 1000) - Date.now())); broadcast(room); }
      return;
    }
    if (cur.bids[id]) return fail(cb, "Você já deu seu lance nesta rodada.");
    if (data.skip) {
      if (c.skipsLeft <= 0 && !cur.finalStretch) return fail(cb, "Você já usou todos os seus pulos.");
      const consumiu = !cur.finalStretch && c.skipsLeft > 0; if (consumiu) c.skipsLeft--;
      cur.bids[id] = { skip: true, consumiu };
    } else {
      const amt = parseInt(data.amount);
      const mx = maxBid(room, c);
      if (!Number.isFinite(amt) || amt < room.config.minBid) return fail(cb, `O lance mínimo é ${room.config.minBid}.`);
      if (amt > mx) return fail(cb, `Seu lance máximo agora é ${mx} (você precisa guardar moedas para as vagas restantes).`);
      cur.bids[id] = { amount: amt };
    }
    cb && cb({ ok: true });
    if (cur.eligible.every((e) => cur.bids[e])) resolve(room);
    else broadcast(room);
  });

  socket.on("formation", (data, cb) => {
    const room = bound && rooms.get(bound.code);
    if (!room || !bound.capId) return fail(cb, "Você não é um participante nesta sala.");
    if (room.config.formLock === "locked" && room.phase !== "lobby") return fail(cb, "A formação está travada: só dava para escolher antes do leilão começar.");
    const f = String(data.formation || "auto");
    if (!ALL_FORMATIONS.has(f)) return fail(cb, "Formação inválida.");
    room.captains[bound.capId].formation = f;
    log(room, `${room.captains[bound.capId].name} escolheu a formação ${f === "auto" ? "automática" : f}.`);
    cb && cb({ ok: true });
    broadcast(room);
  });

  // posições dos jogadores no campinho: livres até a simulação, mesmo com a formação travada
  socket.on("pins", (data, cb) => {
    const room = bound && rooms.get(bound.code);
    if (!room || !bound.capId) return fail(cb, "Você não é um participante nesta sala.");
    const c = room.captains[bound.capId];
    c.pins = cleanPins(data && data.pins, c.team.map((t) => Ratings.parseItem(t.player).name));
    cb && cb({ ok: true });
    broadcast(room);
  });

  // o nome do time (opcional; sem nome, o time é chamado pelo nome de quem montou)
  socket.on("teamName", (data, cb) => {
    const room = bound && rooms.get(bound.code);
    if (!room || !bound.capId) return fail(cb, "Você não é um participante nesta sala.");
    const nome = Array.from(String((data && data.nome) || "").replace(/\s+/g, " ").trim()).slice(0, 20).join("").trim();
    room.captains[bound.capId].teamName = nome;
    cb && cb({ ok: true });
    broadcast(room);
  });

  // trocas depois do leilão: propor (meu jogador pelo de outro), aceitar, recusar ou cancelar
  socket.on("troca", (data, cb) => {
    const room = bound && rooms.get(bound.code), d = data || {};
    if (!room || !bound.capId) return fail(cb, "Você não é um participante nesta sala.");
    const T = room.trocas;
    if (!T || !T.aberto) return fail(cb, "As trocas não estão abertas.");
    const eu = bound.capId, tem = (id, item) => room.captains[id] && room.captains[id].team.some((t) => t.player === item);
    if (d.acao === "propor") {
      const para = String(d.para || ""), meu = String(d.meu || ""), dele = String(d.dele || "");
      if (para === eu || !room.captains[para]) return fail(cb, "Escolha com quem trocar.");
      if (!tem(eu, meu) || !tem(para, dele)) return fail(cb, "Escolha os dois jogadores da troca.");
      if (T.props.some((p) => p.de === eu && p.para === para && p.meu === meu && p.dele === dele)) return fail(cb, "Você já fez essa proposta.");
      if (T.props.filter((p) => p.de === eu).length >= 8) return fail(cb, "Você já tem 8 propostas esperando resposta.");
      T.props.push({ id: rid(5), de: eu, para, meu, dele, t: Date.now() });
      log(room, `🔁 ${room.captains[eu].name} propôs uma troca para ${room.captains[para].name}.`);
    } else {
      const p = T.props.find((x) => x.id === String(d.id || ""));
      if (!p) return fail(cb, "Essa proposta não existe mais.");
      if (d.acao === "cancelar") {
        if (p.de !== eu) return fail(cb, "Só quem propôs pode cancelar.");
        T.props = T.props.filter((x) => x !== p);
      } else if (d.acao === "recusar") {
        if (p.para !== eu) return fail(cb, "Essa proposta não é para você.");
        T.props = T.props.filter((x) => x !== p);
        log(room, `🔁 ${room.captains[eu].name} recusou a troca de ${room.captains[p.de].name}.`);
      } else if (d.acao === "aceitar") {
        if (p.para !== eu) return fail(cb, "Essa proposta não é para você.");
        const A = room.captains[p.de], B = room.captains[p.para];
        if (!tem(p.de, p.meu) || !tem(p.para, p.dele)) { T.props = T.props.filter((x) => x !== p); broadcast(room); return fail(cb, "Um dos jogadores já mudou de time."); }
        const ia = A.team.findIndex((t) => t.player === p.meu), ib = B.team.findIndex((t) => t.player === p.dele);
        const novoA = A.team.slice(), novoB = B.team.slice();
        [novoA[ia], novoB[ib]] = [B.team[ib], A.team[ia]];
        // a composição (ex.: ter goleiro) não pode piorar com a troca
        if ((compOk(room, A.team) && !compOk(room, novoA)) || (compOk(room, B.team) && !compOk(room, novoB))) return fail(cb, "Essa troca deixaria um dos times fora da composição (ex.: sem goleiro).");
        A.team = novoA; B.team = novoB;
        // quem trocou de time perde a posição fixada no time antigo
        for (const [c, item] of [[A, p.meu], [B, p.dele]]) if (c.pins) delete c.pins[Ratings.parseItem(item).name];
        T.props = T.props.filter((x) => x === p ? false : ![x.meu, x.dele].some((it) => it === p.meu || it === p.dele));
        log(room, `🔁 Troca feita: ${Ratings.parseItem(p.meu).name} vai para ${B.name} e ${Ratings.parseItem(p.dele).name} vai para ${A.name}.`);
      } else return fail(cb, "Ação desconhecida.");
    }
    cb && cb({ ok: true });
    broadcast(room);
  });

  // o canto do pênalti: o dono do time que bate escolhe onde chutar; o do outro time, para onde o goleiro pula
  socket.on("penalti", (data, cb) => {
    const room = bound && rooms.get(bound.code), r = room && room.reveal, d = r && r.duelo;
    if (!d || d.resultado) return fail(cb, "Não tem pênalti para escolher agora.");
    const zona = Ritmo.ZONAS.includes(data && data.zona) ? data.zona : null;
    if (!zona) return fail(cb, "Escolha um canto do gol.");
    const papel = bound.capId === d.bate ? "chute" : bound.capId === d.defende ? "pulo" : null;
    if (!papel) return fail(cb, "Quem escolhe são os donos dos dois times.");
    if (d.escolhas[papel]) return fail(cb, "Você já escolheu.");
    d.escolhas[papel] = zona;
    cb && cb({ ok: true });
    if (d.escolhas.chute && d.escolhas.pulo) fechaDuelo(room); else broadcast(room);
  });

  // palpite num jogo da próxima parte do campeonato: A, E (empate) ou B. Fecha quando a parte é revelada.
  socket.on("palpite", (data, cb) => {
    const room = bound && rooms.get(bound.code);
    if (!room || !bound.capId || !room.captains[bound.capId]) return fail(cb, "Só participantes dão palpite.");
    const r = room.reveal, j = proximos(r).find((x) => x.id === String(data && data.jogo));
    if (!j) return fail(cb, "Os palpites desse jogo não estão abertos.");
    const e = String(data && data.escolha);
    if (!["A", "B", "E"].includes(e) || (e === "E" && j.mataMata)) return fail(cb, "Palpite inválido.");
    (r.palpites[j.id] = r.palpites[j.id] || {})[bound.capId] = e;
    cb && cb({ ok: true });
    broadcast(room);
  });

  socket.on("vote", (data, cb) => {
    const room = bound && rooms.get(bound.code);
    if (!room || !bound.capId) return fail(cb, "Só participantes votam.");
    const j = room.judge;
    if (!j || j.status !== "voting") return fail(cb, "A votação não está aberta.");
    if (!room.captains[bound.capId].team.length) return fail(cb, "Só quem montou um prato vota.");
    const target = String(data && data.target || ""), score = Math.round(Number(data && data.score));
    if (target === bound.capId) return fail(cb, "Não dá para votar no próprio prato.");
    if (!room.captains[target] || !room.captains[target].team.length) return fail(cb, "Prato inválido.");
    if (!(score >= 1 && score <= 10)) return fail(cb, "A nota vai de 1 a 10.");
    (j.votes[bound.capId] = j.votes[bound.capId] || {})[target] = score;
    cb && cb({ ok: true });
    broadcast(room);
  });

  socket.on("disconnect", () => {
    if (!bound) return;
    const room = rooms.get(bound.code);
    if (!room) return;
    room.hostSockets.delete(socket.id);
    room.watchers.delete(socket.id);
    if (bound.capId && room.captains[bound.capId]) room.captains[bound.capId].sockets.delete(socket.id);
    broadcast(room);
  });
});

// cleanup rooms idle > 12h
setInterval(() => {
  const now = Date.now();
  for (const [code, r] of rooms) {
    const last = r.log.length ? r.log[r.log.length - 1].t : 0;
    if (now - last > 12 * 3600e3) rooms.delete(code);
  }
}, 3600e3);

const PORT = process.env.PORT || 3000;
server.listen(PORT, process.env.HOST || undefined, () => console.log(`Leilão rodando em http://localhost:${PORT}`)); // (HOST: o programa de PC escuta só em 127.0.0.1, sem o aviso do firewall)
