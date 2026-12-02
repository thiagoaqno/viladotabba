/* Conexão da mesa de Flip 7. A interface só envia ações; o servidor valida e sorteia. */
(function (root) {
  'use strict';
  const socket = io('/flip7');
  const listeners = new Set();
  const storage = {
    get(key) { try { return JSON.parse(localStorage.getItem(key)); } catch (_) { return null; } },
    set(key, value) { try { localStorage.setItem(key, JSON.stringify(value)); } catch (_) {} },
  };
  const app = { room: null, session: null, error: '', connected: socket.connected };
  const publish = () => listeners.forEach(fn => fn(app));
  const key = code => 'flip7:' + code;
  function entered(result) {
    if (!result || !result.ok) { app.error = result?.error || 'Sem conexão com a sala.'; publish(); return; }
    app.session = { code: result.code, id: result.id, token: result.token };
    if (result.id) storage.set(key(result.code), { id: result.id, token: result.token });
    app.error = '';
    history.replaceState(null, '', '/flip7/?sala=' + encodeURIComponent(result.code));
    publish();
  }
  function create(name, bots) {
    name = String(name || '').trim();
    if (!name) { app.error = 'Coloque o seu nome.'; return publish(); }
    storage.set('galera:name', name);
    socket.emit('create', { name, config: { robos: bots || 0 } }, entered);
  }
  function join(code, name, watch) {
    code = String(code || '').trim().toUpperCase(); name = String(name || '').trim();
    if (!code || (!name && !watch && !storage.get(key(code)))) { app.error = 'Informe o código e o seu nome.'; return publish(); }
    if (name) storage.set('galera:name', name);
    const saved = watch ? {} : storage.get(key(code)) || {};
    socket.emit('join', { code, name, watch: !!watch, id: saved.id, token: saved.token }, entered);
  }
  function act(type, extra) {
    socket.emit('act', Object.assign({ type }, extra || {}), result => {
      if (!result?.ok) { app.error = result?.error || 'Sem conexão com a sala.'; publish(); }
    });
  }
  function play(type, target) {
    const game = app.room?.jogo;
    if (game) act('jogada', { cmd: { type, target, version: game.version } });
  }
  function leave() {
    app.room = null; app.session = null; app.error = '';
    history.replaceState(null, '', '/flip7/');
    socket.disconnect(); socket.connect(); publish();
  }
  socket.on('connect', () => {
    app.connected = true;
    if (app.session) {
      const { code, id, token } = app.session;
      socket.emit('join', { code, id, token, watch: !id }, entered);
    } else {
      const query = new URLSearchParams(location.search), code = query.get('sala');
      const saved = code && storage.get(key(code)), name = storage.get('galera:name');
      if (saved || (code && query.get('entrar') && name)) join(code, name);
      else if (query.get('criar') === '1' && name) create(name, 0);
    }
    publish();
  });
  socket.on('disconnect', () => { app.connected = false; publish(); });
  socket.on('state', state => { if (app.session) { app.room = state; app.error = ''; publish(); } });
  socket.on('removido', () => { leave(); app.error = 'O organizador tirou você da sala.'; publish(); });
  root.Flip7Client = { state: app, create, join, act, play, leave, storage,
    subscribe(fn) { listeners.add(fn); return () => listeners.delete(fn); } };
})(window);
