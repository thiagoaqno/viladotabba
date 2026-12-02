/* Habitats — motor de regras puro (sem DOM). Funciona no navegador (window.H) e no Node (module.exports). */
(function (root) {
  'use strict';

  // ---------- Dados fixos ----------
  const COUNTS = { blue: 23, gray: 23, brown: 21, green: 19, yellow: 19, red: 15 }; // 120
  const TOKEN_ORDER = Object.keys(COUNTS);
  const CODE = { blue: 'B', gray: 'S', brown: 'T', green: 'G', yellow: 'Y', red: 'R' };
  // Pilhas legais, base -> topo (lista explícita)
  const LEGAL = new Set(['B', 'Y', 'S', 'SS', 'SSS', 'T', 'TT', 'G', 'TG', 'TTG', 'R', 'TR', 'SR', 'RR']);
  const DIRS = [[1, 0], [1, -1], [0, -1], [-1, 0], [-1, 1], [0, 1]];

  // Máscara do tabuleiro: PROTÓTIPO (5 colunas 5/4/5/4/5 = 23 células), não validada contra o tabuleiro físico.
  const MASK_INFO = { id: 'proto-23', validated: false, note: 'Máscara de 23 casas (colunas 5/4/5/4/5): bate com a referência comunitária a-poor/game-room, ainda não conferida com o tabuleiro físico.' };
  const MASK = (function () {
    const out = [], lens = [5, 4, 5, 4, 5];
    for (let c = 0; c < lens.length; c++)
      for (let row = 0; row < lens[c]; row++) out.push([c, row - (c - (c & 1)) / 2]);
    return out;
  })();

  // Animais, pontuação cumulativa e padrões da referência: https://github.com/a-poor/game-room/blob/main/src/game_room/_harmonies_data.py
  // pattern: [dq, dr, terreno, altura?]; a primeira casa é a posição do animal.
  const CARDS = [
    ["jacare", "Jacaré", "🐊", [[0, 0, "water"], [1, 0, "water"], [2, 0, "tree", 3]], [0, 4, 9, 15]],
    ["arraia", "Arraia", "🐟", [[0, 0, "water"], [1, 0, "mountain", 1], [0, 1, "mountain", 1]], [0, 4, 10, 16]],
    ["hipopotamo", "Hipopótamo", "🦛", [[0, 0, "water"], [1, 0, "mountain", 3]], [0, 3, 6, 10, 16]],
    ["lontra", "Lontra", "🦦", [[0, 0, "water"], [1, 0, "tree", 1], [2, 0, "tree", 1]], [0, 5, 10, 16]],
    ["sapo", "Sapo", "🐸", [[0, 0, "water"], [1, 0, "tree", 1]], [0, 2, 4, 6, 10, 15]],
    ["pato", "Pato", "🦆", [[0, 0, "water"], [1, 0, "building"]], [0, 2, 4, 8, 13]],
    ["flamingo", "Flamingo", "🦩", [[0, 0, "water"], [1, 0, "field"], [0, 1, "field"]], [0, 4, 10, 16]],
    ["lagarto", "Lagarto", "🦎", [[0, 0, "building"], [1, 0, "field"], [2, 0, "field"]], [0, 5, 10, 16]],
    ["rato", "Rato", "🐭", [[0, 0, "building"], [0, 1, "field"], [-1, 0, "field"]], [0, 5, 10, 17]],
    ["pavao", "Pavão", "🦚", [[0, 0, "building"], [0, 1, "water"], [-1, 0, "water"]], [0, 5, 10, 17]],
    ["esquilo", "Esquilo", "🐿️", [[0, 0, "building"], [1, 0, "tree", 3]], [0, 4, 9, 15]],
    ["ourico", "Ouriço", "🦔", [[0, 0, "building"], [1, 0, "tree", 2], [0, 1, "tree", 2]], [0, 5, 12]],
    ["abelha", "Abelha", "🐝", [[0, 0, "tree", 2], [0, 1, "field"], [-1, 1, "field"], [-1, 0, "field"]], [0, 8, 18]],
    ["urso", "Urso", "🐻", [[0, 0, "tree", 1], [1, 0, "mountain", 2], [0, 1, "mountain", 2]], [0, 5, 11]],
    ["coelho", "Coelho", "🐇", [[0, 0, "tree", 1], [1, 0, "tree", 1], [2, 0, "building"]], [0, 5, 10, 17]],
    ["tucano", "Tucano", "🐦", [[0, 0, "tree", 2], [1, 0, "water"], [0, 1, "water"]], [0, 4, 9, 14]],
    ["cachorro", "Cachorro", "🐕", [[0, 0, "tree", 2], [1, 0, "building"]], [0, 4, 8, 13]],
    ["coala", "Coala", "🐨", [[0, 0, "tree", 2], [1, 0, "tree", 1]], [0, 3, 6, 10, 15]],
    ["lobo", "Lobo", "🐺", [[0, 0, "tree", 3], [1, 0, "field"], [0, 1, "field"]], [0, 4, 10, 16]],
    ["martim", "Martim-pescador", "🐦", [[0, 0, "tree", 3], [0, 1, "water"], [-1, 0, "water"]], [0, 5, 11, 18]],
    ["pinguim", "Pinguim", "🐧", [[0, 0, "mountain", 1], [0, 1, "water"], [-1, 0, "water"]], [0, 4, 10, 16]],
    ["morcego", "Morcego", "🦇", [[0, 0, "mountain", 1], [1, 0, "tree", 3]], [0, 3, 6, 10, 15]],
    ["feneco", "Feneco", "🦊", [[0, 0, "mountain", 1], [1, 0, "mountain", 1], [2, 0, "field"]], [0, 4, 9, 16]],
    ["urso-polar", "Urso-polar", "🐻‍❄️", [[0, 0, "mountain", 2], [1, 0, "water"], [0, 1, "water"]], [0, 5, 11]],
    ["aguia", "Águia", "🦅", [[0, 0, "mountain", 3], [1, 0, "field"]], [0, 5, 11]],
    ["suricato", "Suricato", "🐾", [[0, 0, "mountain", 1], [1, 0, "field"]], [0, 2, 5, 9, 14]],
    ["corvo", "Corvo", "🐦‍⬛", [[0, 0, "field"], [0, 1, "building"], [-1, 0, "building"]], [0, 4, 9]],
    ["lhama", "Lhama", "🦙", [[0, 0, "field"], [1, 0, "field"], [2, 0, "mountain", 2]], [0, 5, 12]],
    ["garca", "Garça", "🐦", [[0, 0, "field"], [0, 1, "tree", 2], [-1, 0, "tree", 2]], [0, 5, 10, 17]],
    ["guaxinim", "Guaxinim", "🦝", [[0, 0, "field"], [0, 1, "water"], [-1, 1, "water"], [-1, 0, "water"]], [0, 6, 12]],
    ["joaninha", "Joaninha", "🐞", [[0, 0, "field"], [1, 0, "tree", 1]], [0, 2, 5, 8, 12, 17]],
    ["pantera", "Pantera-negra", "🐈‍⬛", [[0, 0, "field"], [1, 0, "tree", 2], [2, 0, "tree", 2]], [0, 5, 11]],
  ].map(([id, name, art, pattern, points]) => ({ id, name, art, pattern, points, source: 'game-room' }));
  const CARD_BY_ID = Object.fromEntries(CARDS.map(c => [c.id, c]));
  const getCard = id => CARD_BY_ID[id];
  const markersOf = card => card.points.length - 1;

  // ---------- Utilidades ----------
  const key = (q, r) => q + ',' + r;
  const clone = o => JSON.parse(JSON.stringify(o));
  function emptyBoard() { const b = {}; for (const [q, r] of MASK) b[key(q, r)] = { q, r, stack: [], occ: null }; return b; }
  function neighbors(board, c) { const out = []; for (const [dq, dr] of DIRS) { const n = board[key(c.q + dq, c.r + dr)]; if (n) out.push(n); } return out; }
  const stackCode = s => s.map(t => CODE[t]).join('');

  function classify(stack) {
    const c = stackCode(stack);
    if (!c) return null;
    if (c === 'B') return { t: 'water', h: 1 };
    if (c === 'Y') return { t: 'field', h: 1 };
    if (/^S+$/.test(c)) return { t: 'mountain', h: c.length };
    if (/^T+$/.test(c)) return { t: 'trunk', h: c.length };
    if (c.endsWith('G')) return { t: 'tree', h: c.length };
    if (c === 'R') return { t: 'red-single', h: 1 };
    return { t: 'building', h: 2 };
  }

  function placementError(cell, token) {
    if (!cell) return 'Fora do tabuleiro';
    if (cell.occ) return 'Este espaço já abriga um animal';
    const c = stackCode(cell.stack);
    if (LEGAL.has(c + CODE[token])) return null;
    if (cell.stack.length >= 3) return 'Altura máxima atingida (3 níveis)';
    const top = c[c.length - 1];
    if (top === 'B') return token === 'green' ? 'A copa não pode ficar sobre água' : 'A água não recebe outras peças';
    if (top === 'Y') return 'O campo não recebe outras peças';
    if (top === 'G') return 'A copa já fecha esta árvore';
    if (top === 'R') return c.length >= 2 ? 'Construções têm no máximo dois níveis' : 'Sobre uma peça vermelha só cabe outra vermelha';
    if (token === 'green') return 'Uma árvore precisa de tronco marrom';
    if (token === 'red') return 'Construções têm no máximo dois níveis';
    if (token === 'gray') return top === 'S' ? 'A montanha tem no máximo três níveis' : 'Rocha só empilha sobre rocha';
    if (token === 'brown') return top === 'T' ? 'O tronco tem no máximo dois níveis' : 'Tronco só empilha sobre tronco';
    return 'Esta combinação de peças não é permitida';
  }

  const anyPlaceable = (board, token) => Object.values(board).some(c => !placementError(c, token));
  function canPlaceAll(board0, tokens) {
    const board = clone(board0);
    const empties = Object.values(board).filter(c => !c.stack.length && !c.occ).length;
    if (empties >= tokens.length) return true;
    const rec = toks => {
      if (!toks.length) return true;
      for (let i = 0; i < toks.length; i++) for (const k in board) {
        const c = board[k];
        if (placementError(c, toks[i])) continue;
        c.stack.push(toks[i]);
        const ok = rec(toks.filter((_, j) => j !== i));
        c.stack.pop();
        if (ok) return true;
      }
      return false;
    };
    return rec(tokens);
  }

  // ---------- RNG determinístico (mulberry32, estado persistido) ----------
  function rand(s) {
    let t = (s.rng = (s.rng + 0x6D2B79F5) >>> 0);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  function shuffle(s, a) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rand(s) * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }

  // ---------- Habitats ----------
  function rotate(q, r, n) { for (let i = 0; i < n; i++) [q, r] = [-r, q + r]; return [q, r]; } // 60° por passo, sem espelhamento
  function reqOk(cell, req) { const c = classify(cell.stack); return !!c && c.t === req[2] && (!req[3] || c.h === req[3]); }
  // opts.mirror: procura a imagem espelhada (não vale no jogo base; a interface usa só para avisar).
  function findHabitatMatches(board, card, opts) {
    const mir = !!(opts && opts.mirror);
    const out = [], seen = new Set();
    for (const k in board) {
      const a = board[k];
      if (a.occ || seen.has(k)) continue;
      for (let n = 0; n < 6; n++) {
        if (opts && opts.rot !== undefined && n !== opts.rot) continue;
        const cells = [];
        let ok = true;
        for (const req of card.pattern) {
          const [dq, dr] = mir ? rotate(req[0], -req[0] - req[1], n) : rotate(req[0], req[1], n);
          const c = board[key(a.q + dq, a.r + dr)];
          if (!c || !reqOk(c, req)) { ok = false; break; }
          cells.push(key(c.q, c.r));
        }
        if (ok) { seen.add(k); out.push({ target: k, cells, rotation: n * 60 }); break; }
      }
    }
    return out;
  }

  // ---------- Pontuação ----------
  const TREE_PTS = [0, 1, 3, 7];
  function riverPoints(len) { const t = [0, 0, 2, 5, 8, 11, 15]; return len <= 6 ? t[len] : 15 + 4 * (len - 6); }
  function components(board, pred) {
    const seen = new Set(), comps = [];
    for (const k in board) {
      if (seen.has(k) || !pred(board[k])) continue;
      const comp = [], st = [board[k]]; seen.add(k);
      while (st.length) { const c = st.pop(); comp.push(c); for (const n of neighbors(board, c)) { const nk = key(n.q, n.r); if (!seen.has(nk) && pred(n)) { seen.add(nk); st.push(n); } } }
      comps.push(comp);
    }
    return comps;
  }
  function scorePlayer(p) {
    const b = p.board, d = { trees: [], mountains: [], fields: [], buildings: [], water: [], animals: [] };
    const sc = { trees: 0, mountains: 0, fields: 0, buildings: 0, water: 0, animals: 0, spirits: 0, total: 0 };
    const progress = {};
    for (const k in b) {
      const c = b[k], cl = classify(c.stack);
      if (!cl) continue;
      if (cl.t === 'tree') { sc.trees += TREE_PTS[cl.h]; d.trees.push(k); }
      if (cl.t === 'mountain' && neighbors(b, c).some(n => (classify(n.stack) || {}).t === 'mountain')) { sc.mountains += TREE_PTS[cl.h]; d.mountains.push(k); }
      if (cl.t === 'building') {
        const colors = new Set(neighbors(b, c).filter(n => n.stack.length).map(n => n.stack[n.stack.length - 1]));
        progress[k] = Math.min(colors.size, 3);
        if (colors.size >= 3) { sc.buildings += 5; d.buildings.push(k); }
      }
    }
    for (const comp of components(b, c => (classify(c.stack) || {}).t === 'field'))
      if (comp.length >= 2) { sc.fields += 5; d.fields.push(...comp.map(c => key(c.q, c.r))); }
    let best = 0, bestCells = [];
    for (const comp of components(b, c => (classify(c.stack) || {}).t === 'water')) {
      const inComp = new Set(comp.map(c => key(c.q, c.r)));
      for (const s of comp) { // BFS: maior distância mínima entre pares = diâmetro
        const dist = { [key(s.q, s.r)]: 0 }, prev = {}, qu = [s]; let far = s;
        while (qu.length) { const c = qu.shift(), ck = key(c.q, c.r); if (dist[ck] > dist[key(far.q, far.r)]) far = c; for (const n of neighbors(b, c)) { const nk = key(n.q, n.r); if (inComp.has(nk) && dist[nk] === undefined) { dist[nk] = dist[ck] + 1; prev[nk] = ck; qu.push(n); } } }
        const len = dist[key(far.q, far.r)] + 1;
        if (len > best) { best = len; bestCells = []; let k = key(far.q, far.r); while (k) { bestCells.push(k); k = prev[k]; } }
      }
    }
    sc.water = riverPoints(best); d.water = bestCells;
    for (const oc of [...p.active, ...p.completed]) { sc.animals += getCard(oc.cardId).points[oc.placed]; }
    for (const k in b) if (b[k].occ) d.animals.push(k);
    sc.total = sc.trees + sc.mountains + sc.fields + sc.buildings + sc.water + sc.animals + sc.spirits;
    return { ...sc, riverLength: best, detail: d, buildingProgress: progress };
  }

  // ---------- Partida ----------
  const freshTurn = () => ({ group: null, remaining: [], drafted: false });
  function log(s, text) { s.eventLog.push({ n: s.eventLog.length + 1, round: s.round, text }); }

  function newGame({ names, seed, bots }) {
    if (!(names.length >= 2 && names.length <= 4)) throw new Error('2 a 4 jogadores');
    seed = (seed >>> 0) || 1;
    const s = {
      version: 0, phase: 'playing', boardSide: 'A', seed, rng: seed, maskId: MASK_INFO.id,
      players: names.map((name, i) => ({ id: 'p' + i, name, bot: !!(bots && bots[i]), board: emptyBoard(), active: [], completed: [], settled: 0, turnsPlayed: 0 })),
      firstPlayerIndex: 0, currentPlayerIndex: 0, round: 1, bag: [], marketGroups: [], animalDeck: [], animalMarket: [],
      turn: freshTurn(), endTrigger: null, eventLog: [],
    };
    for (const t of TOKEN_ORDER) for (let i = 0; i < COUNTS[t]; i++) s.bag.push(t);
    shuffle(s, s.bag);
    for (let g = 0; g < 5; g++) s.marketGroups.push(s.bag.splice(-3, 3));
    s.animalDeck = shuffle(s, CARDS.map(c => c.id));
    s.animalMarket = s.animalDeck.splice(-5, 5);
    s.firstPlayerIndex = s.currentPlayerIndex = Math.floor(rand(s) * names.length);
    log(s, `Partida iniciada (seed ${seed}). ${s.players[s.firstPlayerIndex].name} começa.`);
    return s;
  }

  const current = s => s.players[s.currentPlayerIndex];
  function groupFeasible(s, i) { const g = s.marketGroups[i]; return !!(g && g.length) && canPlaceAll(current(s).board, g); }
  function anyGroupAvailable(s) { return s.marketGroups.some(g => g && g.length); }
  function anyFeasibleGroup(s) { return s.marketGroups.some((_, i) => groupFeasible(s, i)); }
  function canEndTurn(s) {
    if (s.phase === 'finished') return false;
    const t = s.turn, b = current(s).board;
    if (t.group === null) return !anyGroupAvailable(s);
    return t.remaining.every(tok => !anyPlaceable(b, tok));
  }
  const err = (code, error) => ({ ok: false, code, error });

  function dispatch(state, cmd) {
    if (state.phase === 'finished') return err('FINISHED', 'A partida já terminou');
    if (cmd.version !== undefined && cmd.version !== state.version) return err('STALE', 'Estado desatualizado; recarregue');
    if (cmd.player !== current(state).id) return err('NOT_YOUR_TURN', 'Não é o seu turno');
    const s = clone(state), p = current(s), t = s.turn;
    let info = '';
    switch (cmd.type) {
      case 'DRAFT_ANIMAL': {
        const id = s.animalMarket[cmd.index];
        if (!id) return err('NO_CARD', 'Não há carta neste espaço');
        if (t.drafted) return err('ALREADY_DRAFTED', 'Você já adquiriu uma carta neste turno');
        if (p.active.length >= 4) return err('LIMIT', '4/4 objetivos ativos — complete um para liberar vaga');
        s.animalMarket[cmd.index] = null; t.drafted = true;
        p.active.push({ cardId: id, placed: 0 });
        log(s, `${p.name} adquiriu ${getCard(id).name}.`); info = `${getCard(id).name} adquirida`;
        break;
      }
      case 'SELECT_TOKEN_GROUP': {
        if (t.group !== null) return err('ALREADY_GROUP', 'Você já escolheu um grupo neste turno');
        const g = s.marketGroups[cmd.index];
        if (!g || !g.length) return err('NO_GROUP', 'Este grupo está vazio');
        // Só permite um grupo inviável se nenhum grupo couber no tabuleiro (caso extremo de falta de espaço).
        if (!canPlaceAll(p.board, g) && anyFeasibleGroup(s)) return err('NO_SPACE', 'Não há como colocar as três peças deste grupo no seu tabuleiro');
        t.group = cmd.index; t.remaining = g.slice(); s.marketGroups[cmd.index] = [];
        log(s, `${p.name} pegou o grupo ${cmd.index + 1} (${g.join(', ')}).`);
        break;
      }
      case 'PLACE_TOKEN': {
        if (t.group === null) return err('NO_GROUP', 'Escolha um grupo de peças primeiro');
        const tok = t.remaining[cmd.tokenIndex];
        if (!tok) return err('NO_TOKEN', 'Peça inexistente');
        const cell = p.board[cmd.cell];
        const e = placementError(cell, tok);
        if (e) return err('ILLEGAL', e);
        cell.stack.push(tok); t.remaining.splice(cmd.tokenIndex, 1);
        break;
      }
      case 'SETTLE_ANIMAL': {
        const oc = p.active.find(a => a.cardId === cmd.cardId);
        if (!oc) return err('NO_CARD', 'Carta não está entre seus objetivos ativos');
        const cell = p.board[cmd.cell];
        if (!cell) return err('OUT', 'Fora do tabuleiro');
        if (cell.occ) return err('OCCUPIED', 'Este espaço já abriga um animal');
        const card = getCard(oc.cardId);
        if (!findHabitatMatches(p.board, card).some(m => m.target === cmd.cell)) return err('NO_HABITAT', `Aqui não há habitat de ${card.name}`);
        cell.occ = { kind: 'animal', cardId: card.id }; oc.placed++; p.settled++;
        log(s, `${p.name} assentou ${card.name} (${oc.placed}/${markersOf(card)}).`);
        info = `${card.name} assentado`;
        if (oc.placed >= markersOf(card)) {
          p.active = p.active.filter(a => a !== oc); p.completed.push(oc);
          log(s, `${p.name} completou ${card.name}!`); info = `Habitat completado: ${card.name}`;
        }
        break;
      }
      case 'END_TURN': {
        if (!canEndTurn(state)) return err('CANT_END', t.group === null ? 'Escolha e coloque um grupo de peças antes de encerrar' : 'Coloque todas as peças antes de encerrar');
        if (t.remaining.length) log(s, `Sem espaço legal: ${t.remaining.join(', ')} retirada(s) do jogo.`);
        if (t.group !== null) {
          if (s.bag.length < 3 && !s.endTrigger) { s.endTrigger = { reason: 'bag', by: p.name }; log(s, 'A bolsa não consegue repor o grupo: última rodada!'); }
          s.marketGroups[t.group] = s.bag.splice(-Math.min(3, s.bag.length));
        }
        s.animalMarket = s.animalMarket.map(id => id || s.animalDeck.pop() || null);
        const empties = Object.values(p.board).filter(c => !c.stack.length).length;
        if (empties <= 2 && !s.endTrigger) { s.endTrigger = { reason: 'board', by: p.name }; log(s, `${p.name} tem ${empties} espaço(s) vazio(s): última rodada!`); }
        p.turnsPlayed++;
        s.currentPlayerIndex = (s.currentPlayerIndex + 1) % s.players.length;
        s.turn = freshTurn();
        if (s.currentPlayerIndex === s.firstPlayerIndex) {
          if (s.endTrigger) { s.phase = 'finished'; log(s, 'Partida concluída.'); }
          else s.round++;
        }
        if (s.phase !== 'finished' && s.endTrigger) s.phase = 'lastRound';
        break;
      }
      default: return err('UNKNOWN', 'Comando desconhecido');
    }
    s.version++;
    return { ok: true, state: s, info };
  }

  function results(s) {
    const rows = s.players.map(p => ({ id: p.id, name: p.name, score: scorePlayer(p), settled: p.settled }));
    rows.sort((a, b) => b.score.total - a.score.total || b.settled - a.settled);
    const top = rows[0];
    rows.forEach(r => { r.winner = r.score.total === top.score.total && r.settled === top.settled; });
    return rows;
  }

  const H = { COUNTS, TOKEN_ORDER, CARDS, MASK, MASK_INFO, DIRS, key, getCard, markersOf, classify, placementError, anyPlaceable, canPlaceAll,
    findHabitatMatches, scorePlayer, riverPoints, newGame, dispatch, canEndTurn, groupFeasible, current, results, clone };
  if (typeof module !== 'undefined' && module.exports) module.exports = H; else root.H = H;
})(typeof window !== 'undefined' ? window : globalThis);
