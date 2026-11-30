/* Habitats — robô. Usa só o estado público e os mesmos comandos de uma pessoa (nunca olha a bolsa nem o baralho).
   Bot.next(state) devolve o próximo comando do jogador da vez. */
(function (root) {
  'use strict';
  const H = root.H || (typeof require !== 'undefined' ? require('./rules.js') : null);

  function rotate(q, r, n) { for (let i = 0; i < n; i++) [q, r] = [-r, q + r]; return [q, r]; }
  // Quanto falta para cada carta ativa: melhor fração do padrão já pronta em alguma posição (incentiva montar habitats).
  function habitatProgress(p) {
    let v = 0;
    for (const oc of p.active) {
      const card = H.getCard(oc.cardId), gain = card.points[oc.placed + 1] - card.points[oc.placed];
      let best = 0;
      for (const k in p.board) {
        const a = p.board[k];
        if (a.occ) continue;
        for (let n = 0; n < 6; n++) {
          let ok = 0, dead = false;
          for (const req of card.pattern) {
            const [dq, dr] = rotate(req[0], req[1], n), c = p.board[H.key(a.q + dq, a.r + dr)];
            if (!c) { dead = true; break; }
            const cl = H.classify(c.stack);
            if (cl && cl.t === req[2] && (!req[3] || cl.h === req[3])) ok++;
            else if (cl && !canBecome(c.stack, req)) { dead = true; break; }
            else if (cl) ok += 0.7 * c.stack.length / need(req); // a caminho: tronco esperando copa, rocha a crescer...
          }
          if (!dead) best = Math.max(best, ok / card.pattern.length);
        }
      }
      v += (0.4 * best + 1.1 * best * best) * gain; // falta pouco vale bem mais que começar
    }
    return v;
  }
  const need = req => req[2] === 'building' ? 2 : (req[3] || 1);
  // Esforço de uma carta: quantas peças o habitat pede no total (altura 3 conta mais, é difícil de juntar).
  const effort = card => card.pattern.reduce((a, q) => a + need(q) + (need(q) === 3 ? 1.5 : 0), 0);
  // A pilha ainda pode virar o terreno pedido?
  function canBecome(stack, req) {
    const code = stack.map(t => ({ blue: 'B', gray: 'S', brown: 'T', green: 'G', yellow: 'Y', red: 'R' })[t]).join('');
    const want = { water: ['B'], field: ['Y'], mountain: ['S', 'SS', 'SSS'], trunk: ['T', 'TT'], tree: ['G', 'TG', 'TTG'], building: ['TR', 'SR', 'RR'], 'red-single': ['R'] }[req[2]] || [];
    return want.some(w => w.startsWith(code) && (!req[3] || w.length === req[3] || req[2] === 'building'));
  }
  // Valor de um tabuleiro: pontos de verdade + promessas (troncos e montanhas a crescer, construções quase prontas, habitats).
  function value(p) {
    const sc = H.scorePlayer(p);
    let v = sc.total;
    for (const k in p.board) {
      const cl = H.classify(p.board[k].stack);
      if (!cl) continue;
      if (cl.t === 'trunk') v += 0.8 * cl.h;
      if (cl.t === 'mountain' && !sc.detail.mountains.includes(k)) v += 0.4 * cl.h;
      if (cl.t === 'red-single') v += 0.6;
      if (cl.t === 'building' && !sc.detail.buildings.includes(k)) v += (sc.buildingProgress[k] || 0) * 0.8;
      if (cl.t === 'field' && !sc.detail.fields.includes(k)) v += 1;
    }
    return v + habitatProgress(p);
  }

  // Melhor sequência gulosa para colocar os tokens (testa todas as ordens), sem deixar peça sem lugar.
  function plan(p0, tokens) {
    let best = { v: -1e9, moves: [] };
    const perms = tokens.length <= 1 ? [tokens.map((_, i) => i)] : permutations(tokens.map((_, i) => i));
    for (const order of perms) {
      const p = H.clone(p0), moves = [];
      let left = order.map(i => tokens[i]), fail = false;
      while (left.length) {
        const tok = left[0], rest = left.slice(1);
        let bm = null;
        for (const k in p.board) {
          const c = p.board[k];
          if (H.placementError(c, tok)) continue;
          c.stack.push(tok);
          if (H.canPlaceAll(p.board, rest)) { const v = value(p) + Math.random() * 0.3; if (!bm || v > bm.v) bm = { v, k }; }
          c.stack.pop();
        }
        if (!bm) { fail = true; break; }
        p.board[bm.k].stack.push(tok); moves.push({ tok, k: bm.k }); left = rest;
      }
      if (fail) continue;
      const v = value(p);
      if (v > best.v) best = { v, moves };
    }
    return best;
  }
  function permutations(a) { if (a.length <= 1) return [a]; const out = []; a.forEach((x, i) => permutations(a.filter((_, j) => j !== i)).forEach(r => out.push([x, ...r]))); return out; }

  function next(s) {
    const p = H.current(s), t = s.turn;
    if (s.phase === 'finished') return null;
    // 1) assentar o que der (vale ponto na hora e nunca se perde)
    for (const oc of p.active) {
      const ms = H.findHabitatMatches(p.board, H.getCard(oc.cardId));
      if (ms.length) return { type: 'SETTLE_ANIMAL', cardId: oc.cardId, cell: ms[0].target };
    }
    // 2) adquirir uma carta, se tiver vaga sobrando
    if (!t.drafted && p.active.length < 4 && s.animalMarket.some(Boolean)) {
      let bi = -1, bv = -1e9;
      s.animalMarket.forEach((id, i) => {
        if (!id) return;
        const card = H.getCard(id), clone = H.clone(p);
        clone.active = [{ cardId: id, placed: 0 }];
        const ready = H.findHabitatMatches(p.board, card).length;
        const perAnimal = card.points[card.points.length - 1] / (card.points.length - 1);
        const v = perAnimal * 6 / effort(card) + habitatProgress(clone) * 1.5 + ready * 5;
        if (v > bv) { bv = v; bi = i; }
      });
      if (bi >= 0) return { type: 'DRAFT_ANIMAL', index: bi };
    }
    // 3) escolher o conjunto que rende mais
    if (t.group === null) {
      let bi = -1, bv = -1e9;
      s.marketGroups.forEach((g, i) => {
        if (!g || !g.length || !H.groupFeasible(s, i)) return;
        const v = plan(p, g).v;
        if (v > bv) { bv = v; bi = i; }
      });
      if (bi < 0) bi = s.marketGroups.findIndex(g => g && g.length); // ninguém cabe: a regra deixa pegar qualquer um
      if (bi >= 0) return { type: 'SELECT_TOKEN_GROUP', index: bi };
      return { type: 'END_TURN' };
    }
    // 4) colocar a próxima peça do plano
    const placeable = t.remaining.filter(tok => H.anyPlaceable(p.board, tok));
    if (placeable.length) {
      const pl = plan(p, t.remaining);
      const m = pl.moves[0];
      if (m) return { type: 'PLACE_TOKEN', tokenIndex: t.remaining.indexOf(m.tok), cell: m.k };
      const tok = placeable[0], k = Object.keys(p.board).find(k2 => !H.placementError(p.board[k2], tok));
      return { type: 'PLACE_TOKEN', tokenIndex: t.remaining.indexOf(tok), cell: k };
    }
    return { type: 'END_TURN' };
  }

  const Bot = { next, value };
  if (typeof module !== 'undefined' && module.exports) module.exports = Bot; else root.Bot = Bot;
})(typeof window !== 'undefined' ? window : globalThis);
