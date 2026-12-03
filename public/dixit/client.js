// A tela envia escolhas; o servidor entrega apenas a mão e o voto desta conexão.
(function () {
  const socket = io("/dixit"), lobby = io("/lobby"), listeners = new Set();
  const storage = {
    get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} },
  };
  const state = { room: null, session: null, error: "", connected: false, salas: [], salasProntas: false };
  const publish = () => listeners.forEach((fn) => fn(state));
  const key = (code) => "dixit:" + code;
  function entered(r) {
    if (!r?.ok) { state.error = r?.error || "Não foi possível entrar na sala."; publish(); return; }
    state.session = { code: r.code, id: r.id, token: r.token };
    if (r.id) storage.set(key(r.code), { id: r.id, token: r.token });
    lobby.disconnect();
    state.error = ""; history.replaceState(null, "", "/dixit/?sala=" + encodeURIComponent(r.code)); publish();
  }
  function create(name) {
    name = String(name || "").trim(); if (!name) { state.error = "Coloque seu nome."; return publish(); }
    storage.set("galera:name", name); socket.emit("create", { name }, entered);
  }
  function join(code, name, watch = false) {
    code = String(code || "").trim().toUpperCase(); name = String(name || "").trim();
    if (code.length !== 5) { state.error = "O código da sala tem 5 caracteres."; return publish(); }
    const saved = watch ? {} : storage.get(key(code)) || {};
    if (!watch && !name && !saved.id) { state.error = "Coloque seu nome."; return publish(); }
    if (name) storage.set("galera:name", name);
    socket.emit("join", { code, name, watch, id: saved.id, token: saved.token }, entered);
  }
  function act(type, data = {}) { socket.emit("act", { ...data, type }, (r) => { if (!r?.ok) { state.error = r?.error || "Não foi possível enviar a jogada."; publish(); } }); }
  function leave() {
    state.room = null; state.session = null; state.error = ""; history.replaceState(null, "", "/dixit/");
    state.salasProntas = false; lobby.connect(); socket.disconnect(); socket.connect(); publish();
  }
  lobby.on("salas", (lista) => {
    const salas = (Array.isArray(lista) ? lista : []).filter((s) => s.jogo === "dixit").map((s) => ({ code: s.code, estado: s.estado, jogadores: s.jogadores, max: s.max }));
    if (!state.salasProntas || JSON.stringify(salas) !== JSON.stringify(state.salas)) { state.salas = salas; state.salasProntas = true; if (!state.room) publish(); }
  });
  socket.on("connect", () => {
    state.connected = true;
    if (state.session) { const s = state.session; socket.emit("join", { ...s, watch: !s.id }, entered); }
    else {
      const q = new URLSearchParams(location.search), code = q.get("sala"), saved = code && storage.get(key(code)), name = storage.get("galera:name");
      if (saved || (code && q.get("entrar") && name)) join(code, name);
      else if (q.get("criar") === "1" && name) create(name);
    }
    publish();
  });
  socket.on("disconnect", () => { state.connected = false; publish(); });
  socket.on("state", (room) => { if (state.session) { state.room = room; state.error = ""; publish(); } });
  socket.on("removido", () => { leave(); state.error = "O organizador tirou você da sala."; publish(); });
  window.Dixit = { state, storage, create, join, act, leave, subscribe(fn) { listeners.add(fn); } };
})();
