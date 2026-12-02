// Flip 7 — cartas e decisões de risco, com robôs. Canal "/flip7" do Socket.io.
// As regras ficam em public/flip7/rules.js e o robô em public/flip7/bot.js (o navegador usa os mesmos). O servidor
// é a autoridade: só ele sorteia, e a ordem do baralho nunca sai daqui (o navegador recebe só a contagem).
const H = require("../../public/flip7/rules.js");
const Bot = require("../../public/flip7/bot.js");
const { rid, novoCodigo, limparNome: cleanName, ok, falha: fail, contexto, ligarSocket, buscarSala, quemVolta, nomeEmUso, limparSalasParadas } = require("../comum/salas.js");
const noite = require("./noite.js");

const MAX = 18, ROBO_MS = 700, AUSENTE_MS = 45000;
const NOMES_ROBO = ["Robô Ipê", "Robô Jatobá", "Robô Aroeira", "Robô Cedro", "Robô Jacarandá", "Robô Caju", "Robô Pinhão", "Robô Pitanga", "Robô Manga", "Robô Amora", "Robô Dendê", "Robô Araçá", "Robô Açaí", "Robô Cacau", "Robô Guaraná", "Robô Cupuaçu", "Robô Buriti"];
const int = (v, d) => { const n = parseInt(v); return Number.isFinite(n) ? n : d; };

module.exports = function attachFlip7(io) {
  const nsp = io.of("/flip7");
  const rooms = new Map();
  require("../comum/lobby.js").registrar("flip7", rooms, { max: MAX });

  const cleanConfig = (c = {}) => ({ robos: Math.max(0, Math.min(MAX - 1, int(c.robos, 0))) });
  function log(room, text) { room.log.push({ t: Date.now(), text }); if (room.log.length > 60) room.log.splice(0, room.log.length - 60); }
  const humanos = (room) => room.order.filter((id) => !room.players[id].bot).length;
  // jogador da sala -> jogador da partida ("p0", "p1"...) e o contrário
  const gid = (room, pid) => (room.G ? room.G.ids[pid] : null);
  const pidDe = (room, g) => (room.G ? Object.keys(room.G.ids).find((k) => room.G.ids[k] === g) : null);

  // Nunca enviar a ordem das cartas ainda não reveladas.
  const partidaPublica = S => S ? H.publicState(S) : null;
  function publicState(room, pid) {
    return {
      code: room.code, host: room.host, phase: room.phase, config: room.config,
      players: room.order.map((id) => { const p = room.players[id]; return { id, name: p.name, bot: !!p.bot, online: !!p.bot || p.sockets.size > 0, gid: gid(room, id) }; }),
      eu: pid ? gid(room, pid) : null,
      jogo: partidaPublica(room.G && room.G.S),
      log: room.log.slice(-30), now: Date.now(),
    };
  }
  function broadcast(room) {
    armarVez(room);
    room.t = Date.now();
    for (const s of nsp.sockets.values()) if (s.data.code === room.code) s.emit("state", publicState(room, s.data.pid));
  }

  function comecar(room) {
    for (const id of room.order.filter((x) => room.players[x].bot)) delete room.players[id];
    room.order = room.order.filter((id) => room.players[id]);
    for (let i = 0; i < room.config.robos && room.order.length < MAX; i++) {
      const id = "robo" + i; room.players[id] = { id, name: NOMES_ROBO[i], bot: true, sockets: new Set() }; room.order.push(id);
    }
    const ids = {}; room.order.forEach((id, i) => { ids[id] = "p" + i; });
    const S = H.newGame({ names: room.order.map((id) => room.players[id].name), bots: room.order.map((id) => !!room.players[id].bot), seed: (Math.random() * 2 ** 32) >>> 0 });
    room.G = { S, ids }; room.phase = "jogando";
    log(room, `🃏 Partida começou.`);
  }

  // aplica um comando da partida em nome de um jogador da sala
  function fazer(room, pid, cmd) {
    const S = room.G.S, g = gid(room, pid);
    const r = H.dispatch(S, { ...cmd, player: g });
    if (!r.ok) return r.error;
    room.G.S = r.state;
    if (r.state.phase === "finished" && room.phase !== "fim") {
      room.phase = "fim"; clearTimeout(room.turnTimer);
      const winners = r.state.players.filter(p => r.state.winners.includes(p.id));
      const losers = r.state.players.filter(p => !r.state.winners.includes(p.id));
      noite.vitoria("flip7", room.code, winners.filter(p => !p.bot).map(p => p.name), losers.filter(p => !p.bot).map(p => p.name));
      log(room, `🏆 ${winners.map(p => p.name).join(" e ")} venceu com ${winners[0].total} pontos.`);
    }
  }

  // robô (ou quem saiu há muito tempo): o robô joga um comando por vez, com uma pausa para dar para acompanhar
  function armarVez(room) {
    clearTimeout(room.turnTimer);
    if (room.phase !== "jogando" || !room.G) return;
    const cur = H.current(room.G.S), pid = pidDe(room, cur.id), p = room.players[pid];
    if (!p) return;
    const ausente = !p.bot && p.sockets.size === 0;
    if (!p.bot && !ausente) return;
    room.turnTimer = setTimeout(() => {
      if (room.phase !== "jogando" || H.current(room.G.S).id !== cur.id) return;
      if (ausente && p.sockets.size > 0) return;
      if (ausente && !room.G.avisou) { room.G.avisou = true; log(room, `⏱️ ${p.name} saiu: o robô joga por ele até voltar.`); }
      const cmd = Bot.next(room.G.S);
      const err = cmd ? fazer(room, pid, cmd) : "sem jogada";
      if (err) log(room, `Robô: ${err}.`);
      if (H.current(room.G.S).id !== cur.id) room.G.avisou = false;
      broadcast(room);
    }, p.bot ? (room.G.S.phase === "roundEnd" ? 3000 : ROBO_MS) : (room.G.avisou ? ROBO_MS : AUSENTE_MS));
  }

  nsp.on("connection", (socket) => {
    const ctx = () => contexto(socket, rooms);
    const bind = (room, pid) => ligarSocket(socket, rooms, room, pid);
    function addPlayer(room, name) {
      const id = rid(6);
      room.players[id] = { id, token: rid(12), name, sockets: new Set() };
      room.order.push(id);
      return room.players[id];
    }

    socket.on("create", (data = {}, cb) => {
      const name = cleanName(data.name);
      if (!name) return fail(cb, "Coloque o seu nome.");
      const room = { code: novoCodigo(rooms), host: null, phase: "lobby", config: cleanConfig(data.config), players: {}, order: [], G: null, log: [], t: Date.now() };
      rooms.set(room.code, room);
      const p = addPlayer(room, name); room.host = p.id; bind(room, p.id);
      log(room, `Sala aberta por ${name}.`);
      ok(cb, { code: room.code, id: p.id, token: p.token });
      broadcast(room);
    });
    socket.on("join", (data = {}, cb) => {
      const room = buscarSala(rooms, data.code);
      if (!room) return fail(cb, "Sala não encontrada. Confira o código (se o servidor reiniciou, a sala se perdeu).");
      const back = quemVolta(room, data);
      if (back) { bind(room, back.id); ok(cb, { code: room.code, id: back.id, token: back.token }); return broadcast(room); }
      if (data.watch) { bind(room, null); ok(cb, { code: room.code, id: null }); return broadcast(room); }
      const name = cleanName(data.name);
      if (!name) return fail(cb, "Coloque o seu nome.");
      if (room.phase !== "lobby") return fail(cb, "A partida já começou. Entre para assistir e jogue a próxima.");
      if (humanos(room) >= MAX) return fail(cb, "A sala está cheia (18 jogadores). Você pode entrar para assistir.");
      if (nomeEmUso(room, name)) return fail(cb, "Já tem alguém com esse nome na sala.");
      const p = addPlayer(room, name); bind(room, p.id);
      room.config.robos = Math.min(room.config.robos, MAX - humanos(room));
      log(room, `${name} chegou.`);
      ok(cb, { code: room.code, id: p.id, token: p.token });
      broadcast(room);
    });

    socket.on("act", (data = {}, cb) => {
      const { room, me } = ctx();
      if (!room) return fail(cb, "Você não está numa sala.");
      const type = data.type, isHost = me && room.host === me.id;
      const err = (() => {
        if (type === "config") {
          if (!isHost || room.phase !== "lobby") return "Só o organizador muda, antes de começar.";
          room.config = cleanConfig(data.config); room.config.robos = Math.min(room.config.robos, MAX - humanos(room)); return;
        }
        if (type === "kick") {
          if (!isHost || room.phase !== "lobby") return "Só o organizador, antes de começar.";
          const p = room.players[data.id]; if (!p || p.id === me.id) return "Jogador inválido.";
          for (const sid of p.sockets) nsp.sockets.get(sid)?.emit("removido");
          delete room.players[p.id]; room.order = room.order.filter((x) => x !== p.id); log(room, `${p.name} saiu.`); return;
        }
        if (type === "start") {
          if (!isHost || room.phase === "jogando") return "Só o organizador começa.";
          if (humanos(room) + room.config.robos < 3) return "Precisa de pelo menos 3 jogadores (chame alguém ou coloque robôs).";
          comecar(room); return;
        }
        if (type === "lobby") {
          if (!isHost) return "Só o organizador.";
          clearTimeout(room.turnTimer);
          for (const id of room.order.filter((x) => room.players[x].bot)) delete room.players[id];
          room.order = room.order.filter((id) => room.players[id]);
          room.phase = "lobby"; room.G = null; return;
        }
        if (type === "jogada") {
          if (!me || room.phase !== "jogando") return "Agora não.";
          if (H.current(room.G.S).id !== gid(room, me.id)) return "Não é a sua vez.";
          const cmd = data.cmd || {};
          return fazer(room, me.id, { type: String(cmd.type || ""), target: cmd.target, version: cmd.version });
        }
        return "Ação desconhecida.";
      })();
      if (err) { fail(cb, err); socket.emit("state", publicState(room, socket.data.pid)); return; } // volta a tela de quem errou para o estado certo
      ok(cb);
      broadcast(room);
    });

    socket.on("disconnect", () => {
      const { room, me } = ctx();
      if (!room) return;
      if (me) me.sockets.delete(socket.id);
      broadcast(room);
    });
  });

  limparSalasParadas(rooms, { horas: 6, intervalo: 60000, aoApagar: (r) => clearTimeout(r.turnTimer) });
};
