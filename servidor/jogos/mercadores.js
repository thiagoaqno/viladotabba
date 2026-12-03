// Mercadores da Vila — pedras, cartas com desconto e patronos, de 2 a 5 (com robôs). Canal "/mercadores" do Socket.io.
// As regras ficam em public/mercadores/regras.js (o navegador usa as mesmas). Tudo é público, menos as cartas
// reservadas do topo do monte: os outros só sabem o nível delas.
const R = require("../../public/mercadores/regras.js");
const { rid, novoCodigo, limparNome: cleanName, ok, falha: fail, contexto, ligarSocket, buscarSala, quemVolta, nomeEmUso, limparSalasParadas } = require("../comum/salas.js");
const noite = require("./noite.js");
const nomesDe = (room, ids) => ids.map((id) => room.players[id] && room.players[id].name).filter(Boolean);

const MAX = 5, ROBO_MS = [1200, 2200];
const NOMES_ROBO = ["Robozão", "Tchuco", "Parafuso", "Engrenagem"];
const AVATARES = ["🦊", "🐸", "🐼", "🐯", "🦁", "🐵", "🐧", "🦉"];
const int = (v, d) => { const n = parseInt(v); return Number.isFinite(n) ? n : d; };

module.exports = function attachMercadores(io) {
  const nsp = io.of("/mercadores");
  const rooms = new Map();
  require("../comum/lobby.js").registrar("mercadores", rooms, { max: MAX });

  const cleanConfig = (c = {}) => ({
    tempo: [0, 60, 90, 120].includes(int(c.tempo, 90)) ? int(c.tempo, 90) : 90,
    robos: Math.max(0, Math.min(4, int(c.robos, 0))),
  });
  const nome = (room, id) => (room.players[id] ? room.players[id].name : "?");
  function log(room, text) { room.log.push({ t: Date.now(), text }); if (room.log.length > 60) room.log.splice(0, room.log.length - 60); }
  const quemJoga = (E) => ((E.escolha && E.escolha.pid) || E.devolver || E.ordem[E.vez]);

  function publicState(room, pid) {
    const E = room.E;
    return {
      code: room.code, host: room.host, phase: room.phase, config: room.config,
      players: room.order.map((id) => { const p = room.players[id]; return { id, name: p.name, avatar: p.avatar, bot: !!p.bot, online: !!p.bot || p.sockets.size > 0, pronto: !!p.bot || !!p.pronto }; }),
      jogo: E ? {
        banco: E.banco, limiteFichas: R.limiteFichas(E), mesa: E.mesa, montes: E.montes.map((m) => m.length), patronos: E.patronos,
        vez: room.phase === "jogando" ? quemJoga(E) : null, devolver: E.devolver, escolha: E.escolha, rodada: E.rodada, ultimaRodada: E.ultimaRodada, fim: E.fim,
        J: Object.fromEntries(Object.entries(E.J).map(([id, j]) => [id, {
          f: j.f, cartas: j.cartas, pat: j.pat, pts: R.pontos(j),
          res: j.res.map((r) => (r.oculta && id !== pid && room.phase === "jogando" ? { nv: R.CARTAS[r.id].nv, oculta: true } : { id: r.id, oculta: r.oculta })),
        }])),
      } : null,
      prazo: room.prazo ? { quem: room.prazo.quem, ate: room.prazo.ate, total: room.prazo.total } : null,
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
      const id = "robo" + i; room.players[id] = { id, name: NOMES_ROBO[i], avatar: "robô", bot: true, sockets: new Set() }; room.order.push(id);
    }
    // quem começa é sorteado
    const k = Math.floor(Math.random() * room.order.length), ordem = [...room.order.slice(k), ...room.order.slice(0, k)];
    room.E = R.novoJogo(ordem); room.phase = "jogando";
    log(room, `💎 Mercado aberto: ${nome(room, ordem[0])} começa.`);
  }
  function fazer(room, pid, acao) {
    const res = R.aplicar(room.E, pid, acao);
    if (res.erro) return res.erro;
    log(room, `${nome(room, pid)} ${res.texto}.`);
    const E = room.E;
    if (E.fim) {
      room.phase = "fim"; clearTimeout(room.turnTimer); room.prazo = null;
      const v = E.fim.vencedor;
      noite.vitoria("mercadores", room.code, nomesDe(room, [v]), nomesDe(room, E.ordem.filter((id) => id !== v)));
      log(room, `👑 ${nome(room, v)} venceu com ${R.pontos(E.J[v])} pontos.`);
    } else if (E.ultimaRodada && !room.avisouFim) { room.avisouFim = true; log(room, "🔔 Alguém chegou a 15: esta é a última rodada!"); }
  }

  function armarVez(room) {
    const E = room.E;
    if (room.phase !== "jogando" || !E) { clearTimeout(room.turnTimer); room.prazo = null; return; }
    const quem = quemJoga(E), chave = `${room.log.length}|${quem}|${E.devolver ? 1 : 0}|${E.escolha ? 1 : 0}`;
    if (room.prazo && room.prazo.chave === chave) return;
    clearTimeout(room.turnTimer);
    const p = room.players[quem], ms = p.bot ? ROBO_MS[0] + Math.random() * (ROBO_MS[1] - ROBO_MS[0]) : room.config.tempo * 1000;
    if (!ms) { room.prazo = { chave, quem, ate: null, total: 0 }; return; }
    room.prazo = { chave, quem, ate: p.bot ? null : Date.now() + ms, total: p.bot ? 0 : ms };
    room.turnTimer = setTimeout(() => {
      if (room.phase !== "jogando" || quemJoga(room.E) !== quem) return;
      // robô joga; humano que demorou: o robô joga por ele
      if (!p.bot) log(room, `⏱️ ${p.name} demorou: jogaram por ele.`);
      fazer(room, quem, R.jogadaRobo(room.E, quem));
      broadcast(room);
    }, ms);
  }

  nsp.on("connection", (socket) => {
    const ctx = () => contexto(socket, rooms);
    const bind = (room, pid) => ligarSocket(socket, rooms, room, pid);
    function addPlayer(room, name) {
      const id = rid(6), usados = new Set(room.order.map((x) => room.players[x].avatar));
      room.players[id] = { id, token: rid(12), name, avatar: AVATARES.find((a) => !usados.has(a)) || "🙂", sockets: new Set() };
      room.order.push(id);
      return room.players[id];
    }
    const humanos = (room) => room.order.filter((id) => !room.players[id].bot).length;

    socket.on("create", (data = {}, cb) => {
      const name = cleanName(data.name);
      if (!name) return fail(cb, "Coloque o seu nome.");
      const room = { code: novoCodigo(rooms), host: null, phase: "lobby", config: cleanConfig(data.config), players: {}, order: [], E: null, log: [], t: Date.now() };
      rooms.set(room.code, room);
      const p = addPlayer(room, name); room.host = p.id; bind(room, p.id);
      log(room, `Mercado aberto por ${name}.`);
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
      if (room.phase !== "lobby") return fail(cb, "O jogo já começou. Entre para assistir e jogue a próxima.");
      if (humanos(room) >= MAX) return fail(cb, "A mesa está cheia (5 jogadores). Você pode entrar para assistir.");
      if (nomeEmUso(room, name)) return fail(cb, "Já tem alguém com esse nome na sala.");
      const p = addPlayer(room, name); bind(room, p.id);
      room.config.robos = Math.min(room.config.robos, MAX - humanos(room));
      log(room, `${name} chegou no mercado.`);
      ok(cb, { code: room.code, id: p.id, token: p.token });
      broadcast(room);
    });
    socket.on("clock", (cb) => typeof cb === "function" && cb(Date.now()));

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
          if (humanos(room) + room.config.robos < 2) return "Precisa de pelo menos 2 jogadores (chame alguém ou coloque robôs).";
          room.avisouFim = false; comecar(room); return;
        }
        if (type === "lobby") {
          if (!isHost) return "Só o organizador.";
          clearTimeout(room.turnTimer);
          for (const id of room.order.filter((x) => room.players[x].bot)) delete room.players[id];
          room.order = room.order.filter((id) => room.players[id]);
          room.phase = "lobby"; room.E = null; room.prazo = null; for (const id of room.order) room.players[id].pronto = false; return;
        }
        if (type === "pronto") { if (!me || room.phase !== "lobby") return "Agora não."; me.pronto = !me.pronto; return; }
        if (type === "jogada") {
          if (!me || room.phase !== "jogando") return "Agora não.";
          return fazer(room, me.id, data.acao || {});
        }
        return "Ação desconhecida.";
      })();
      if (err) return fail(cb, err);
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
