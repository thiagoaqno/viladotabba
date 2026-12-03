// Dixit da Vila: sala e partida no servidor; mãos e votos só saem para o próprio jogador.
const R = require("./dixit-regras.js");
const { ligarMesa, rid, limparSalasParadas } = require("../comum/salas.js");
const noite = require("./noite.js");
const MAX = 6;

module.exports = function attachDixit(io) {
  const nsp = io.of("/dixit"), rooms = new Map();
  require("../comum/lobby.js").registrar("dixit", rooms, { max: MAX });
  function log(room, text) { room.log.push({ text, t: Date.now() }); if (room.log.length > 30) room.log.shift(); }
  function broadcast(room) {
    room.t = Date.now();
    if (!room.players[room.host]?.sockets.size) {
      const novoHost = room.order.find((id) => room.players[id].sockets.size);
      if (novoHost && novoHost !== room.host) { room.host = novoHost; log(room, `${room.players[novoHost].name} agora organiza a sala.`); }
    }
    for (const socket of nsp.sockets.values()) {
      if (socket.data.code !== room.code) continue;
      const pid = socket.data.pid && room.players[socket.data.pid] ? socket.data.pid : null;
      socket.emit("state", { code: room.code, host: room.host, phase: room.phase, eu: pid, config: room.config,
        players: room.order.map((id) => ({ id, name: room.players[id].name, online: room.players[id].sockets.size > 0 })),
        jogo: room.G ? R.mostrar(room.G, pid) : null, log: room.log.slice(-10) });
    }
  }
  function acao(room, me, data) {
    if (!me) return "Entre como jogador para participar.";
    const host = room.host === me.id;
    if (data.type === "baralho") {
      if (!host || room.phase !== "lobby") return "Só o organizador pode escolher o baralho antes da partida.";
      if (!["referencia", "vila"].includes(data.baralho)) return "Baralho inválido.";
      room.config.baralho = data.baralho; return;
    }
    if (data.type === "kick") {
      if (!host || room.phase !== "lobby") return "Só o organizador pode remover alguém antes da partida.";
      const p = room.players[data.id]; if (!p || p.id === me.id) return "Jogador inválido.";
      for (const sid of p.sockets) { const s = nsp.sockets.get(sid); if (s) { s.emit("removido"); s.leave(room.code); s.data.pid = null; s.data.code = null; } }
      delete room.players[p.id]; room.order = room.order.filter((id) => id !== p.id); log(room, `${p.name} saiu da sala.`); return;
    }
    if (data.type === "start") {
      if (!host || room.phase !== "lobby") return "Só o organizador pode começar.";
      if (room.order.length < 3) return "Precisa de pelo menos 3 jogadores.";
      if (room.order.some((id) => !room.players[id].sockets.size)) return "Todos precisam estar conectados para começar.";
      room.G = R.novo(room.order, room.config.baralho); room.phase = "jogando"; log(room, "A partida começou."); return;
    }
    if (data.type === "lobby") {
      if (!host || room.phase === "lobby") return "Só o organizador pode voltar à sala.";
      room.G = null; room.phase = "lobby"; return;
    }
    if (room.phase !== "jogando" || !room.G) return "A partida não está em andamento.";
    const err = R.acao(room.G, me.id, data);
    if (err) return err;
    if (room.G.fase === "fim") {
      room.phase = "fim";
      const pontos = room.G.pontos, melhor = Math.max(...Object.values(pontos));
      const vencedores = room.order.filter((id) => pontos[id] === melhor), outros = room.order.filter((id) => pontos[id] !== melhor);
      noite.vitoria("dixit", room.code, vencedores.map((id) => room.players[id].name), outros.map((id) => room.players[id].name));
      log(room, `${vencedores.map((id) => room.players[id].name).join(" e ")} venceu com ${melhor} pontos.`);
    }
  }
  ligarMesa(nsp, rooms, {
    max: MAX, sala: () => ({ G: null, config: { baralho: "referencia" } }),
    novoJogador(room, name) { const id = rid(6), p = { id, name, token: rid(12), sockets: new Set() }; room.players[id] = p; room.order.push(id); return p; },
    log, broadcast, acao,
  });
  limparSalasParadas(rooms, { horas: 6, intervalo: 60000 });
};
