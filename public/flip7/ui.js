/* Flip 7: interface da mesa. Regras e sorteios ficam no servidor. */
(function () {
  'use strict';
  const F = window.Flip7, client = window.Flip7Client, app = document.getElementById('app');
  const ui = { name: client.storage.get('galera:name') || '', code: new URLSearchParams(location.search).get('sala') || '', help: false, lastEvent: 0, game: false };
  const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const palette = ['#987444', '#d1833c', '#6f9a6c', '#a74c73', '#16897b', '#b87b42', '#813e86', '#90664d', '#c36b35', '#7e4690', '#d54149', '#48a4bc', '#41688e'];
  function cardHTML(card, extra = '') {
    const num = typeof card === 'number';
    const color = num ? palette[card] : card === 'double' ? '#e6ac20' : card === 'chance' ? '#3a90c7' : card === 'freeze' ? '#4384b7' : card === 'flip3' ? '#d15750' : '#3b9cad';
    const name = F.label(card);
    return `<span class="playing-card ${num ? 'number' : 'special'} ${extra}" style="--ink:${color}" aria-label="${esc(name)}"><span class="card-corner">${esc(num ? card : '✦')}</span><strong>${esc(name)}</strong><span class="card-bottom">${esc(num ? card : '✦')}</span></span>`;
  }
  function logo() { return '<span class="logo">Flip<span>7</span></span>'; }
  function shell(content) {
    const state = client.state;
    return `<header class="topbar"><a class="brand" href="/">${logo()}</a><div class="top-actions">${state.session ? `<span class="room-code">Sala <b>${esc(state.session.code)}</b></span><button class="icon-btn" data-action="invite" title="Copiar convite" aria-label="Copiar convite">↗</button>` : ''}<button class="icon-btn" data-action="help" title="Como jogar" aria-label="Como jogar">ⓘ</button></div></header>${content}${state.error ? `<div class="toast" role="alert">${esc(state.error)} <button data-action="dismiss" aria-label="Fechar aviso">×</button></div>` : ''}${ui.help ? helpHTML() : ''}`;
  }
  function helpHTML() {
    return `<div class="modal-backdrop"><section class="modal" role="dialog" aria-modal="true" aria-labelledby="help-title"><button class="close" data-action="help" aria-label="Fechar">×</button><h2 id="help-title">Como jogar</h2><p>Some pontos pegando cartas, mas um número repetido faz você perder os pontos da rodada. Pare quando quiser guardar o que já fez.</p><ul><li>Sete números diferentes encerram a rodada e dão mais 15 pontos.</li><li><b>×2</b> dobra os números; os bônus são somados depois.</li><li><b>Congelar</b> tira alguém da rodada guardando seus pontos. <b>Vire 3</b> obriga alguém a pegar três cartas. <b>Segunda chance</b> protege de uma repetição.</li><li>Ao fim da rodada, quem chegar a 200 pontos vence; se mais de uma pessoa chegar, vale a maior pontuação.</li></ul><button class="button primary" data-action="help">Entendi</button></section></div>`;
  }
  function homeHTML() {
    return `<main class="welcome"><section class="welcome-panel"><div class="welcome-art"><div class="sample-stack">${cardHTML(7)}${cardHTML(10)}${cardHTML(4)}</div><h1>Até onde você<br>vai arriscar?</h1><p>Vire cartas, junte pontos e pare antes que um número se repita.</p></div><div class="welcome-form"><h2>Jogar Flip 7</h2><p>Crie uma sala ou entre com a galera.</p><label for="player-name">Seu nome</label><input id="player-name" maxlength="8" autocomplete="nickname" placeholder="Seu nome" value="${esc(ui.name)}"><button id="btnCreate" class="button primary wide" data-action="create">Criar sala</button><div class="separator"><span>ou entre numa sala</span></div><label for="room-input">Código da sala</label><div class="join-row"><input id="room-input" maxlength="5" autocomplete="off" placeholder="CÓDIGO" value="${esc(ui.code)}"><button id="btnJoin" class="button secondary" data-action="join">Entrar</button></div><button class="text-button" data-action="watch">Assistir a uma partida</button><p class="muted">De 3 a 18 jogadores, com amigos ou robôs.</p></div></section></main>`;
  }
  function lobbyHTML(room) {
    const session = client.state.session, host = session?.id === room.host, humans = room.players.filter(p => !p.bot), maxBots = 18 - humans.length;
    return `<main class="lobby"><section class="lobby-panel"><div class="lobby-heading"><div><span class="eyebrow">Sala da galera</span><h1>Prontos para virar?</h1><p>Envie o convite e escolha quantos robôs vão jogar.</p></div><div class="code-box"><small>Código da sala</small><strong>${esc(room.code)}</strong><button class="text-button" data-action="invite">Copiar convite</button></div></div><div class="lobby-grid"><div><h2>Jogadores <span>${humans.length}/18</span></h2><ul class="lobby-players">${humans.map((p, i) => `<li><span class="avatar av-${i % 6}">${esc(initials(p.name))}</span><span><b>${esc(p.name)}</b><small>${p.id === room.host ? 'Organizador' : p.online ? 'Na sala' : 'Desconectado'}</small></span>${host && p.id !== room.host ? `<button class="kick" data-kick="${esc(p.id)}" aria-label="Remover ${esc(p.name)}">×</button>` : ''}</li>`).join('')}</ul></div><div class="lobby-options"><label for="bot-count">Robôs na partida</label><select id="bot-count" ${host ? '' : 'disabled'}>${Array.from({ length: maxBots + 1 }, (_, i) => `<option value="${i}" ${room.config.robos === i ? 'selected' : ''}>${i === 0 ? 'Sem robôs' : i + (i === 1 ? ' robô' : ' robôs')}</option>`).join('')}</select><p>Precisa de pelo menos 3 jogadores. Se alguém cair, um robô assume até a pessoa voltar.</p><button class="button primary wide" data-action="start" ${!host || humans.length + room.config.robos < 3 ? 'disabled' : ''}>${host ? 'Começar partida' : 'Esperando o organizador'}</button><button class="button secondary wide" data-action="leave">Sair da sala</button></div></div></section></main>`;
  }
  function initials(name) { const parts = String(name).trim().split(/\s+/); return (parts.length > 1 ? parts[0][0] + parts[parts.length - 1][0] : parts[0].slice(0, 2)).toUpperCase(); }
  const statusText = p => ({ active: 'Jogando', stayed: 'Parou', frozen: 'Congelado', bust: 'Estourou' })[p.status];
  function playerHTML(p, index, orderIndex, count, g, room, dense) {
    const me = room.eu === p.id, turn = g.phase === 'playing' && g.actor === index;
    const isTarget = room.eu === F.current(g).id && g.pending && F.eligible(g, g.pending.card).includes(index);
    const angle = Math.PI / 2 + orderIndex * Math.PI * 2 / count;
    const x = 50 + Math.cos(angle) * 42, y = 49 + Math.sin(angle) * 38;
    const info = `<div class="seat-header"><span class="avatar av-${index % 6}">${esc(initials(p.name))}</span><span class="seat-name"><b>${esc(p.name)}${me ? ' <small>você</small>' : ''}</b><small>${p.bot ? 'Robô · ' : ''}${statusText(p)}</small></span><span class="seat-score" title="Pontos acumulados">${p.total}<small>pts</small></span></div>`;
    return `<article class="seat${turn ? ' turn' : ''}${me ? ' me' : ''}${p.status === 'bust' ? ' busted' : ''}${isTarget ? ' target' : ''}" data-seat="${index}" style="--x:${x.toFixed(2)}%;--y:${y.toFixed(2)}%">${isTarget ? `<button class="seat-choice" data-target="${esc(p.id)}" aria-label="Escolher ${esc(p.name)}">${info}<span class="choose-label">Escolher</span></button>` : info}<div class="hand" aria-label="Cartas de ${esc(p.name)}">${p.cards.map(c => cardHTML(c)).join('') || '<span class="empty-hand">Sem cartas</span>'}</div><div class="hand-score">${p.status === 'bust' ? 'Perdeu a rodada' : `${F.score(p)} pontos na rodada`} ${p.flip7 ? ' · Flip 7!' : ''}</div></article>`;
  }
  function controlsHTML(g, room) {
    const actor = F.current(g), mine = room.eu === actor.id, me = g.players.find(p => p.id === room.eu);
    if (g.phase === 'finished') return `<div class="end-banner"><div><b>Fim de jogo!</b><span>${esc(g.players.filter(p => g.winners.includes(p.id)).map(p => p.name).join(' e '))} ${g.winners.length > 1 ? 'venceram' : 'venceu'}.</span></div>${client.state.session?.id === room.host ? '<button class="button primary" data-action="lobby">Voltar à sala</button>' : '<span>Esperando o organizador</span>'}</div>`;
    if (g.phase === 'roundEnd') return `<div class="end-banner"><div><b>Rodada ${g.round} encerrada</b><span>${g.players.map(p => `${esc(p.name)} +${p.roundScore}`).join(' · ')}</span></div>${mine ? '<button class="button primary" data-play="NEXT_ROUND">Próxima rodada</button>' : `<span>Aguardando ${esc(actor.name)}</span>`}</div>`;
    if (g.pending) return `<div class="action-bar"><div class="turn-label"><span class="status-dot"></span><b>${mine ? 'Escolha um jogador' : 'Escolhendo jogador'}</b><small>${mine ? `Para ${esc(F.label(g.pending.card))}` : `${esc(actor.name)} recebeu ${esc(F.label(g.pending.card))}`}</small></div>${mine ? '<span class="hint">Toque no jogador que receberá a carta</span>' : '<span class="hint">Aguarde a escolha</span>'}</div>`;
    return `<div class="action-bar"><div class="turn-label"><span class="status-dot${mine ? ' on' : ''}"></span><b>${mine ? 'Seu turno' : `Turno de ${esc(actor.name)}`}</b><small>${me ? `${F.score(me)} pontos nesta rodada` : 'Você está assistindo'}</small></div><button class="button primary draw-button" data-play="HIT" ${mine ? '' : 'disabled'}><span class="button-card">▯</span> Puxar carta</button><button class="button secondary stop-button" data-play="STAY" ${mine && me?.cards.length ? '' : 'disabled'}>⚑ &nbsp; Parar</button></div>`;
  }
  function gameHTML(room) {
    const g = room.jogo, own = Math.max(0, g.players.findIndex(p => p.id === room.eu)), dense = g.players.length > 6;
    const ordered = g.players.map((_, i) => (own + i) % g.players.length);
    const last = g.events[g.events.length - 1], discard = g.discard[g.discard.length - 1];
    return `<main class="game"><div class="game-meta"><span>Rodada ${g.round}</span><span>Meta: 200 pontos</span><button class="text-button" data-action="leave">Sair</button></div><section class="table ${dense ? 'crowded' : ''}" aria-label="Mesa de Flip 7"><div class="table-felt"></div><div class="center-deck"><div class="deck-back" id="deck"><span>${logo()}</span><small>${g.deck.length} cartas</small></div><div class="discard">${discard !== undefined ? cardHTML(discard) : '<span class="empty-discard">Descarte</span>'}</div></div><div class="seats">${ordered.map((index, orderIndex) => playerHTML(g.players[index], index, orderIndex, ordered.length, g, room, dense)).join('')}</div></section><div class="table-footer"><p class="last-event" aria-live="polite">${esc(last?.text || '')}</p>${controlsHTML(g, room)}</div></main>`;
  }
  function render() {
    const state = client.state, room = state.room;
    app.innerHTML = shell(!state.session ? homeHTML() : !room ? '<main class="waiting">Entrando na sala…</main>' : room.phase === 'lobby' ? lobbyHTML(room) : gameHTML(room));
  }
  const flights = []; let flying = false;
  function runFlights() {
    if (flying || !flights.length || matchMedia('(prefers-reduced-motion: reduce)').matches) { if (!flying) flights.length = 0; return; }
    const item = flights.shift(), deck = document.getElementById('deck'), dest = document.querySelector(`[data-seat="${item.seat}"] .hand`);
    if (!deck || !dest) { runFlights(); return; }
    const from = deck.getBoundingClientRect(), to = dest.getBoundingClientRect(), layer = document.getElementById('flight-layer');
    const node = document.createElement('div'); node.className = 'flying-card'; node.innerHTML = cardHTML(item.card); node.style.left = `${from.left + from.width / 2}px`; node.style.top = `${from.top + from.height / 2}px`; layer.appendChild(node); flying = true;
    const animation = node.animate([{ transform: 'translate(-50%, -50%) scale(.82)', opacity: 1 }, { transform: `translate(${to.left + to.width / 2 - from.left - from.width / 2 - node.offsetWidth / 2}px, ${to.top + to.height / 2 - from.top - from.height / 2 - node.offsetHeight / 2}px) scale(.65)`, opacity: .85 }], { duration: 260, easing: 'cubic-bezier(0.23, 1, 0.32, 1)' });
    animation.finished.catch(() => {}).finally(() => { node.remove(); flying = false; runFlights(); });
  }
  client.subscribe(state => {
    const g = state.room?.jogo;
    if (g) {
      if (ui.game) flights.push(...g.events.filter(e => e.id > ui.lastEvent && e.card !== undefined && e.seat !== undefined));
      else if (state.room?.phase !== 'lobby' && ui.lastEvent === 0) flights.push(...g.events.filter(e => e.card !== undefined && e.seat !== undefined));
      ui.lastEvent = g.eventId; ui.game = true;
    } else { ui.lastEvent = 0; ui.game = false; flights.length = 0; }
    render(); runFlights();
  });
  app.addEventListener('input', e => { if (e.target.id === 'player-name') ui.name = e.target.value; if (e.target.id === 'room-input') ui.code = e.target.value; });
  app.addEventListener('change', e => { if (e.target.id === 'bot-count') client.act('config', { config: { robos: Number(e.target.value) } }); });
  app.addEventListener('click', e => {
    const el = e.target.closest('button'); if (!el || el.disabled) return;
    if (el.dataset.play) return client.play(el.dataset.play);
    if (el.dataset.target) return client.play('TARGET', el.dataset.target);
    if (el.dataset.kick) return client.act('kick', { id: el.dataset.kick });
    switch (el.dataset.action) {
      case 'help': ui.help = !ui.help; render(); break;
      case 'dismiss': client.state.error = ''; render(); break;
      case 'create': client.create(ui.name, 0); break;
      case 'join': client.join(ui.code, ui.name); break;
      case 'watch': client.join(ui.code, ui.name, true); break;
      case 'start': client.act('start'); break;
      case 'lobby': client.act('lobby'); break;
      case 'leave': client.leave(); break;
      case 'invite': { const link = location.origin + '/flip7/?sala=' + client.state.session.code; if (navigator.clipboard) navigator.clipboard.writeText(link).then(() => { client.state.error = 'Convite copiado!'; render(); }, () => prompt('Copie o convite:', link)); else prompt('Copie o convite:', link); break; }
    }
  });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && ui.help) { ui.help = false; render(); } });
  render();
})();
