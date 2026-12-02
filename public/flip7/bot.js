/* Robô do Flip 7: estima o risco pelas cartas já reveladas, sem consultar o baralho. */
(function (root) {
  'use strict';
  const F = root.Flip7 || (typeof require !== 'undefined' ? require('./rules.js') : null);
  function next(s) {
    const me = F.current(s);
    if (s.phase === 'roundEnd') return { type: 'NEXT_ROUND' };
    if (s.pending) {
      const choices = F.eligible(s, s.pending.card).map(i => s.players[i]);
      if (!choices.length) return null;
      let target;
      if (s.pending.card === 'chance') target = choices.find(p => p.id === me.id) || choices.sort((a, b) => F.score(b) - F.score(a))[0];
      else if (s.pending.card === 'freeze') target = choices.filter(p => p.id !== me.id).sort((a, b) => F.score(a) - F.score(b))[0] || me;
      else target = choices.filter(p => p.id !== me.id).sort((a, b) => F.score(b) - F.score(a))[0] || me;
      return { type: 'TARGET', target: target.id };
    }
    const nums = me.cards.filter(c => typeof c === 'number');
    const shown = s.discard.concat(...s.players.map(p => p.cards));
    const remaining = Array.from({ length: 13 }, (_, n) => Math.max(0, (n || 1) - shown.filter(c => c === n).length));
    const danger = nums.reduce((a, n) => a + remaining[n], 0) / Math.max(1, s.deck.length);
    const points = F.score(me), rivals = Math.max(...s.players.filter(p => p.id !== me.id).map(p => p.total), 0);
    const needs = me.total + points < rivals || me.total + points < 200 && rivals >= 170;
    if (me.cards.length && !me.cards.includes('chance') && (danger > (needs ? 0.36 : 0.24) || points >= (needs ? 45 : 30))) return { type: 'STAY' };
    return { type: 'HIT' };
  }
  const Bot = { next };
  if (typeof module !== 'undefined' && module.exports) module.exports = Bot; else root.Flip7Bot = Bot;
})(typeof window !== 'undefined' ? window : globalThis);
