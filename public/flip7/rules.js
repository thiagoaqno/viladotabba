/* Flip 7 — regras compartilhadas; o servidor mantém a ordem do baralho em segredo.
   Referência: https://github.com/a-poor/game-room/blob/main/docs/rules-flip7.md */
(function (root) {
  'use strict';
  const TARGET = 200;
  const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const copy = x => JSON.parse(JSON.stringify(x));
  function deck() {
    const cards = [0];
    for (let n = 1; n <= 12; n++) for (let i = 0; i < n; i++) cards.push(n);
    cards.push('plus2', 'plus4', 'plus6', 'plus8', 'plus10', 'double');
    for (let i = 0; i < 3; i++) cards.push('freeze', 'flip3', 'chance');
    return shuffle(cards);
  }
  const current = s => s.players[s.actor];
  const active = p => p.status === 'active';
  const score = p => p.status === 'bust' ? 0 : p.cards.filter(c => typeof c === 'number').reduce((a, b) => a + b, 0) * (p.cards.includes('double') ? 2 : 1) + p.cards.filter(c => typeof c === 'string' && c.startsWith('plus')).reduce((a, c) => a + Number(c.slice(4)), 0) + (p.flip7 ? 15 : 0);
  const eligible = (s, card) => s.players.map((p, i) => active(p) && (card !== 'chance' || !p.cards.includes('chance')) ? i : -1).filter(i => i >= 0);
  function event(s, text, extra) { s.events.push({ id: ++s.eventId, text, ...extra }); if (s.events.length > 60) s.events.shift(); }
  function newGame({ names, bots = [] }) {
    if (!Array.isArray(names) || names.length < 3 || names.length > 18) throw new Error('São necessários de 3 a 18 jogadores.');
    const s = { players: names.map((name, i) => ({ id: 'p' + i, name, bot: !!bots[i], total: 0, cards: [], status: 'active', flip7: false, roundScore: 0 })), deck: deck(), discard: [], dealer: 0, round: 0, phase: 'playing', actor: 0, pending: null, queue: [], events: [], eventId: 0, version: 0 };
    startRound(s); return s;
  }
  function startRound(s) {
    s.round++; s.phase = 'playing'; s.pending = null;
    s.players.forEach(p => { p.cards = []; p.status = 'active'; p.flip7 = false; p.roundScore = 0; });
    s.queue = [];
    for (let i = 1; i <= s.players.length; i++) s.queue.push({ kind: 'deal', seat: (s.dealer + i) % s.players.length });
    s.queue.push({ kind: 'turn', seat: (s.dealer + 1) % s.players.length });
    event(s, 'Rodada ' + s.round + ' começou.');
    advance(s);
  }
  function finishRound(s) {
    s.queue = []; s.pending = null;
    s.players.forEach(p => { p.roundScore = score(p); p.total += p.roundScore; s.discard.push(...p.cards); });
    const best = Math.max(...s.players.map(p => p.total));
    s.phase = best >= TARGET ? 'finished' : 'roundEnd';
    s.winners = s.phase === 'finished' ? s.players.filter(p => p.total === best).map(p => p.id) : [];
    s.actor = s.dealer;
    event(s, s.phase === 'finished' ? 'Partida encerrada!' : 'Rodada encerrada.');
  }
  function take(s, seat, forced) {
    if (!s.deck.length && s.discard.length) { s.deck = shuffle(s.discard); s.discard = []; event(s, 'O descarte foi embaralhado.'); }
    if (!s.deck.length) { finishRound(s); return; }
    const p = s.players[seat], c = s.deck.pop();
    event(s, p.name + ' pegou ' + label(c) + '.', { seat, card: c });
    if (typeof c === 'number') {
      if (p.cards.includes(c)) {
        s.discard.push(c);
        const chance = p.cards.indexOf('chance');
        if (chance >= 0) { p.cards.splice(chance, 1); s.discard.push('chance'); event(s, p.name + ' usou a segunda chance.'); }
        else { p.status = 'bust'; event(s, p.name + ' repetiu ' + c + ' e perdeu os pontos da rodada.'); }
      } else {
        p.cards.push(c);
        if (p.cards.filter(x => typeof x === 'number').length === 7) { p.flip7 = true; event(s, p.name + ' fez Flip 7!'); finishRound(s); }
      }
    } else if (c === 'chance' && forced && !p.cards.includes('chance')) {
      p.cards.push(c); event(s, p.name + ' ganhou uma segunda chance.');
    } else if (['freeze', 'flip3'].includes(c) && forced) {
      forced.deferred.push(c);
    } else if (['freeze', 'flip3', 'chance'].includes(c)) {
      s.pending = { chooser: seat, card: c }; s.actor = seat;
      if (!eligible(s, c).length) { s.discard.push(c); s.pending = null; event(s, 'Sem destino para ' + label(c) + '.'); }
    } else p.cards.push(c);
  }
  function applyTarget(s, seat) {
    const { card } = s.pending, p = s.players[seat]; s.pending = null;
    if (card === 'chance') { p.cards.push(card); event(s, p.name + ' recebeu uma segunda chance.'); }
    else if (card === 'freeze') { s.discard.push(card); p.status = 'frozen'; event(s, p.name + ' foi congelado e guardou os pontos.'); }
    else { s.discard.push(card); event(s, p.name + ' vai pegar três cartas.'); s.queue.unshift({ kind: 'forced', seat, left: 3, deferred: [] }); }
  }
  function advance(s) {
    while (s.phase === 'playing' && !s.pending && s.queue.length) {
      const e = s.queue.shift(), p = s.players[e.seat];
      if (e.kind === 'deal') { if (active(p)) take(s, e.seat); }
      else if (e.kind === 'forced') {
        if (!active(p)) { s.discard.push(...e.deferred); continue; }
        take(s, e.seat, e);
        if (s.phase !== 'playing') { s.discard.push(...e.deferred); break; }
        if (p.status === 'bust') s.discard.push(...e.deferred);
        else if (--e.left > 0) s.queue.unshift(e);
        else for (let i = e.deferred.length - 1; i >= 0; i--) s.queue.unshift({ kind: 'deferred', seat: e.seat, card: e.deferred[i] });
      } else if (e.kind === 'deferred') {
        if (p.status === 'bust') { s.discard.push(e.card); continue; }
        s.pending = { chooser: e.seat, card: e.card }; s.actor = e.seat;
        if (!eligible(s, e.card).length) { s.discard.push(e.card); s.pending = null; }
      } else if (e.kind === 'turn') {
        if (!s.players.some(active)) { finishRound(s); break; }
        let i = e.seat; while (!active(s.players[i])) i = (i + 1) % s.players.length;
        s.actor = i; return;
      }
    }
    if (s.phase === 'playing' && !s.pending && !s.queue.length) finishRound(s);
  }
  function label(c) { return typeof c === 'number' ? String(c) : ({ plus2: '+2', plus4: '+4', plus6: '+6', plus8: '+8', plus10: '+10', double: '×2', freeze: 'Congelar', flip3: 'Vire 3', chance: 'Segunda chance' })[c] || String(c); }
  function dispatch(state, cmd) {
    const s = copy(state);
    if (cmd.version !== undefined && cmd.version !== s.version) return { ok: false, error: 'A mesa mudou. Tente novamente.' };
    if (!current(s) || cmd.player !== current(s).id) return { ok: false, error: 'Não é a sua vez.' };
    if (s.phase === 'finished') return { ok: false, error: 'A partida terminou.' };
    if (s.phase === 'roundEnd') {
      if (cmd.type !== 'NEXT_ROUND') return { ok: false, error: 'Comece a próxima rodada.' };
      s.dealer = (s.dealer + 1) % s.players.length; startRound(s);
    } else if (s.pending) {
      const target = s.players.findIndex(p => p.id === cmd.target);
      if (cmd.type !== 'TARGET' || !eligible(s, s.pending.card).includes(target)) return { ok: false, error: 'Escolha um jogador válido.' };
      applyTarget(s, target); advance(s);
    } else {
      const p = current(s);
      if (cmd.type === 'STAY') {
        if (!p.cards.length) return { ok: false, error: 'Você precisa receber uma carta antes de parar.' };
        p.status = 'stayed'; event(s, p.name + ' parou com ' + score(p) + ' pontos.');
      } else if (cmd.type === 'HIT') take(s, s.actor);
      else return { ok: false, error: 'Escolha pegar ou parar.' };
      if (s.phase === 'playing') { s.queue.push({ kind: 'turn', seat: (s.actor + 1) % s.players.length }); if (!s.pending) advance(s); }
    }
    s.version++; return { ok: true, state: s };
  }
  const publicState = s => { const out = copy(s); out.deck = new Array(s.deck.length).fill(null); return out; };
  const F = { newGame, dispatch, current, score, label, eligible, publicState };
  if (typeof module !== 'undefined' && module.exports) module.exports = F; else root.Flip7 = F;
})(typeof window !== 'undefined' ? window : globalThis);
