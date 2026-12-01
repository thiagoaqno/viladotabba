/* Habitats — interface (hot-seat). Estado autoritativo só via H.dispatch; seleção visual fica em `ui`. */
(function () {
  'use strict';
  const H = window.H, A = window.Animals;
  const SAVE = 'habitats.save.v1', PREFS = 'habitats.prefs.v1';
  const load = k => { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } };
  const store = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* sem armazenamento */ } };
  const drop = k => { try { localStorage.removeItem(k); } catch (e) { /* idem */ } };

  let S = null;
  const ui = { screen: 'menu', selToken: null, selActive: null, inspect: null, view: null, hover: null, cat: null, scorePop: false,
    overlay: null, msg: '', err: false, newLayer: null, newAnimal: null, doneNew: false, focus: null, lastTotals: {} };
  const NAME_KEY = 'galera:name';
  const sock = typeof io === 'function' && location.protocol !== 'file:' ? io('/habitats') : null;
  let NET = null, ROOM = null;
  const prefs = Object.assign({ schematic: false, reduced: false, contrast: false, scale: 1, warnHabitat: true }, load(PREFS) || {});
  const reduced = () => prefs.reduced || matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ---------- Paleta e textos ----------
  const TC = { blue: ['#5aa8c8', '#3d7d99', '#8ccbe2'], gray: ['#9aa2ab', '#6b727b', '#c3c9cf'], brown: ['#a87a54', '#7a5537', '#c9a07c'],
    green: ['#62a05a', '#3f7340', '#8cc47b'], yellow: ['#e4bf55', '#b8922f', '#f3dc8e'], red: ['#c86e58', '#934637', '#e09a83'] };
  const PLATE = ['#eadfc6', '#c9b28b', '#f6efdf'];
  const TNAME = { blue: 'Água', gray: 'Rocha', brown: 'Tronco', green: 'Copa', yellow: 'Campo', red: 'Construção' };
  const TERR = { water: 'Água', field: 'Campo', mountain: 'Montanha', tree: 'Árvore', trunk: 'Tronco', building: 'Construção', 'red-single': 'Peça vermelha solta' };
  const TERR_COLOR = { water: '#5aa8c8', field: '#e4bf55', mountain: '#9aa2ab', tree: '#62a05a', trunk: '#a87a54', building: '#c86e58', 'red-single': '#e09a83' };
  const GLYPH = { blue: '≈', gray: '▲', brown: '◎', green: '♣', yellow: 'ψ', red: '⌂' };
  const CAT = [['trees', 'Árvores'], ['mountains', 'Montanhas'], ['fields', 'Campos'], ['buildings', 'Construções'], ['water', 'Água (rio)'], ['animals', 'Animais']];
  const ROBOS = ['Robô Ipê', 'Robô Jatobá', 'Robô Aroeira', 'Robô Quaresmeira'];
  const menuBots = () => ui.menuBots || [false, true, true, true];
  const AVATARS = ['raposa', 'cervo', 'coruja', 'lobo'];
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const fx = n => +n.toFixed(1);
  const PP = a => a.map(p => fx(p[0]) + ',' + fx(p[1])).join(' ');
  const P = (a, fill, extra = '') => `<polygon points="${PP(a)}" fill="${fill}" ${extra}/>`;

  // ---------- Geometria 2.5D ----------
  const R = 34, SQ = Math.sqrt(3), YS = 0.6, LH = 8, ASCALE = 0.72;
  const hexPts = (x, y, r, ys = YS) => { const p = []; for (let i = 0; i < 6; i++) { const a = Math.PI / 3 * i; p.push([x + r * Math.cos(a), y + r * Math.sin(a) * ys]); } return p; };
  const pos = (q, r) => [R * 1.5 * q, R * SQ * (r + q / 2) * YS];
  function prism(x, yTop, r, cols, lh = LH, ys = YS, extra = '') {
    const p = hexPts(x, yTop, r, ys), d = pt => [pt[0], pt[1] + lh];
    return `<g ${extra}>` + P([p[0], p[1], p[2], p[3], d(p[3]), d(p[2]), d(p[1]), d(p[0])], cols[1]) +
      P([p[2], p[3], d(p[3]), d(p[2])], '#fff', 'opacity=".14"') + P([p[0], p[1], d(p[1]), d(p[0])], '#000', 'opacity=".08"') +
      P(p, cols[0]) + P([p[3], p[4], p[5], p[0], [x, yTop]], cols[2], 'opacity=".4"') + '</g>';
  }

  // Ícones de terreno (forma além da cor)
  const ICON = {
    blue: '<path d="M-7 -1.5 q3.5 -3 7 0 t7 0 M-7 2.5 q3.5 -3 7 0 t7 0" stroke="#eaf7fc" stroke-width="1.6" fill="none" stroke-linecap="round"/>',
    yellow: '<path d="M-5 4 l1 -7 M0 4 l0 -8 M5 4 l-1 -7" stroke="#9a7a1f" stroke-width="1.5" stroke-linecap="round"/><circle cx="-4" cy="-3" r="1.4" fill="#fff2c4"/><circle cx="0" cy="-4" r="1.4" fill="#fff2c4"/><circle cx="4" cy="-3" r="1.4" fill="#fff2c4"/>',
    gray: '<polygon points="-8,4 -3,-5 0,-2 4,-7 8,4" fill="#e3e7ea"/><polygon points="-3,-5 0,-2 -2,4 -8,4" fill="#fff" opacity=".5"/>',
    green: '<polygon points="0,-8 -6,0 6,0" fill="#2f6a35"/><polygon points="0,-4 -7,4 7,4" fill="#2f6a35"/>',
    brown: '<ellipse rx="6" ry="4" fill="#d5b18d"/><ellipse rx="3" ry="2" fill="none" stroke="#7a5537" stroke-width="1.1"/>',
    red: '<path d="M-6 5 v-6 l6 -5 l6 5 v6 z" fill="#f6e2d8"/><rect x="-1.5" y="1" width="3" height="4" fill="#934637"/>',
  };
  function tokenSVG(tok, label = true) {
    return `<svg class="htok" viewBox="-21 -21 42 42" role="img" aria-label="${TNAME[tok]}"><title>${TNAME[tok]}</title>` +
      `<ellipse cx="0" cy="14" rx="17" ry="4" fill="#000" opacity=".15"/>` + prism(0, -4, 18, TC[tok], 9, 0.78) +
      (label ? `<g transform="translate(0,-4) scale(1.05)">${ICON[tok]}</g>` : '') + '</svg>';
  }

  // Decoração do topo da pilha
  function crown(s, cls) {
    const c = TC.green;
    return `<g class="${cls || ''}" transform="scale(${s})"><rect x="-1.8" y="-7" width="3.6" height="7" fill="#7a5537"/>` +
      P([[-12, -10], [-9, -21], [0, -26], [9, -21], [12, -10], [6, -4], [-6, -4]], c[1]) +
      P([[-12, -10], [-9, -21], [0, -26], [0, -13], [-6, -4]], c[0]) + P([[-9, -21], [0, -26], [0, -15]], c[2], 'opacity=".7"') + '</g>';
  }
  function house(s) {
    return `<g transform="scale(${s})">` + P([[-7, 1], [-7, -7], [5, -7], [5, 1]], '#f1e4d4') + P([[5, 1], [5, -7], [9, -9], [9, -1]], '#d9c5b0') +
      P([[-9, -6], [-2, -14], [8, -14], [11, -8], [6, -6]], '#9c4535') + P([[-9, -6], [-2, -14], [1, -6]], '#d27b64') +
      `<rect x="-3" y="-4" width="3" height="5" fill="#7c3a2c"/></g>`;
  }
  function obra() {
    return '<g transform="scale(.9)">' + P([[-7, 1], [-7, -4], [5, -4], [5, 1]], '#e7cfc2') + P([[5, 1], [5, -4], [9, -6], [9, -1]], '#cdb2a4') +
      '<path d="M-7 -1.5 h12 M-1 -4 v2.5 M3 -1.5 v2.5 M-4 -1.5 v2.5" stroke="#b78b7b" stroke-width=".8"/>' +
      '<path d="M-9 -4 L-2 -12 L8 -12 L11 -6" fill="none" stroke="#934637" stroke-width="1.3" stroke-dasharray="2 2"/></g>';
  }
  function deco(stack, x, yt, isNew) {
    const tok = stack[stack.length - 1], c = TC[tok], h = stack.length;
    if (prefs.schematic) return `<text x="${fx(x)}" y="${fx(yt + 4)}" text-anchor="middle" font-size="12" font-weight="800" fill="#fff" stroke="#00000055" stroke-width=".6">${GLYPH[tok]}${h}</text>`;
    const g = inner => `<g transform="translate(${fx(x)},${fx(yt)})">${inner}</g>`;
    switch (tok) {
      case 'blue': return g('<path d="M-12 -1 q3 -2.4 6 0 t6 0 t6 0 M-6 4 q3 -2.4 6 0 t6 0" stroke="#e3f4fb" stroke-width="1.3" fill="none" opacity=".85" stroke-linecap="round"/>');
      case 'yellow': return g([-9, -3, 3, 9].map((dx, i) => `<path d="M${dx} ${i % 2 ? 4 : 1} l0 -7" stroke="#a5831f" stroke-width="1.3" stroke-linecap="round"/><circle cx="${dx}" cy="${(i % 2 ? 4 : 1) - 7.5}" r="1.6" fill="#f6df90"/>`).join(''));
      case 'gray': { const s = 0.75 + 0.12 * h; return g(`<g transform="scale(${s})">` + P([[-12, 2], [-6, -8], [-1, -4], [5, -12], [12, 2]], c[1]) + P([[-12, 2], [-6, -8], [-2, 2]], c[2]) + P([[-1, -4], [5, -12], [3, 2]], c[2], 'opacity=".7"') + '</g>'); }
      case 'green': return g(crown(h === 1 ? 0.6 : h === 2 ? 0.82 : 1, isNew ? 'crown-new' : ''));
      case 'brown': return g(`<ellipse rx="9" ry="5" fill="${c[2]}"/><ellipse rx="5" ry="2.8" fill="none" stroke="${c[1]}" stroke-width="1.2"/><ellipse rx="1.8" ry="1" fill="${c[1]}"/>`);
      case 'red': return g(h === 1 ? obra() : house(1));
    }
    return '';
  }
  function animalSVG(cardId, x, y, cls) {
    return `<g class="animal ${cls}" style="animation-delay:${(x * 37 % 3000) | 0}ms"><ellipse cx="${fx(x)}" cy="${fx(y + 1)}" rx="11" ry="3" fill="#000" opacity=".18"/>` +
      `<g transform="translate(${fx(x)},${fx(y)}) scale(${ASCALE})">${A.miniature(cardId)}</g></g>`;
  }
  function describe(c) {
    const cl = H.classify(c.stack);
    let s = `Célula ${c.q},${c.r}: ` + (cl ? `${TERR[cl.t]}${cl.t === 'water' || cl.t === 'field' ? '' : ', altura ' + cl.h}` : 'vazia');
    if (cl && cl.t === 'red-single') s += ' (ainda não é construção: falta outra vermelha por cima)';
    if (c.occ) s += ` · ${H.getCard(c.occ.cardId).name}`;
    return s;
  }

  // ---------- Tabuleiro ----------
  function boardSVG(p, o) {
    o = o || {};
    const cells = Object.values(p.board).sort((a, b) => pos(a.q, a.r)[1] - pos(b.q, b.r)[1] || a.q - b.q);
    const plate = cells.map(c => [c.q, c.r, true]);
    let minX = 1e9, maxX = -1e9, minY = 1e9, maxY = -1e9;
    for (const [q, r] of plate) { const [x, y] = pos(q, r); minX = Math.min(minX, x); maxX = Math.max(maxX, x); minY = Math.min(minY, y); maxY = Math.max(maxY, y); }
    const hmax = Math.max(1, ...cells.map(c => c.stack.length)), top = o.bare ? R * 0.5 + hmax * LH + 30 : R * 0.9 + 3 * LH + 30;
    const vb = o.bare ? [minX - R * 0.95, minY - top, maxX - minX + R * 1.9, maxY - minY + top + R * 0.62] : [minX - R * 1.1, minY - top, maxX - minX + R * 2.2, maxY - minY + R * 1.9 + 3 * LH + 34];
    const st = o.state || {};
    let s = `<svg viewBox="${vb.map(fx).join(' ')}" ${o.interactive ? 'role="grid" aria-label="Seu tabuleiro"' : 'aria-hidden="true"'}>`;
    if (!o.bare) s += `<ellipse cx="${fx((minX + maxX) / 2)}" cy="${fx(maxY + R * 0.7)}" rx="${fx((maxX - minX) / 2 + R * 1.4)}" ry="${fx(R * 0.6)}" fill="#3c4a30" opacity=".12"/>`;
    if (!o.bare) for (const [q, r, real] of plate) { const [x, y] = pos(q, r); s += prism(x, y, R * (real ? 1.03 : 0.98), real ? PLATE : ['#efe6d2', '#d3bf9c', '#f8f2e5'], real ? 12 : 9); }
    for (const c of cells) { const [x, y] = pos(c.q, c.r); s += o.bare ? P(hexPts(x, y + 3, R * 0.88), '#000', 'opacity=".1"') : P(hexPts(x, y, R * 0.86), '#f3ead4', 'stroke="#d8c7a2" stroke-width="1"'); }
    const outlines = [];
    for (const c of cells) {
      const k = H.key(c.q, c.r), [x, y] = pos(c.q, c.r), h = c.stack.length, yt = y - h * LH;
      const can = o.interactive && (st.valid?.has(k) || st.anchors?.has(k) || st.selectable);
      s += `<g class="cell${can ? ' can' : ''}" data-k="${k}" ${o.interactive ? `tabindex="${ui.focus === k || (!ui.focus && c === cells[0]) ? 0 : -1}" role="gridcell" aria-label="${esc(describe(c))}"` : ''}>`;
      s += `<title>${esc(describe(c))}</title>`;
      s += P([...hexPts(x, yt, R * 0.9).slice(3), ...hexPts(x, y, R * 0.9).slice(0, 4)], 'transparent');
      c.stack.forEach((tok, i) => {
        const isNew = ui.newLayer === k && i === h - 1;
        s += prism(x, y - (i + 1) * LH, R * 0.84, TC[tok], LH, YS, isNew ? 'class="layer-new"' : '');
      });
      if (h) s += deco(c.stack, x, yt, ui.newLayer === k);
      // prévias translúcidas
      if (st.ghostTok && ui.hover === k) s += `<g class="ghost">${prism(x, yt - LH, R * 0.84, TC[st.ghostTok])}${deco([...c.stack, st.ghostTok], x, yt - LH)}</g>`;
      if (c.occ) { const ay = yt + (c.stack[h - 1] === 'green' ? 6 : 1); s += animalSVG(c.occ.cardId, x, ay, ui.newAnimal === k ? 'arrive' : 'idle'); }
      else if (st.ghostAnimal && ui.hover === k && st.anchors?.has(k)) s += `<g class="ghost">${animalSVG(st.ghostAnimal, x, yt + 1, '')}</g>`;
      s += '</g>';
      // contornos (no máximo um tipo por célula)
      let cls = null;
      if (st.patCells?.has(k)) cls = st.mirror?.has(ui.hover) && !st.anchors?.has(ui.hover) ? 'bad' : 'pat';
      if (st.anchors?.has(k)) cls = ui.hover === k ? 'anchor-hov' : 'anchor';
      else if (st.valid) cls = ui.hover === k ? (st.valid.has(k) ? 'hov-ok' : 'bad') : (st.valid.has(k) ? 'valid' : null);
      if (st.cat?.has(k)) cls = 'cat';
      if (!cls && o.interactive && ui.focus === k && ui.kbd) cls = 'focus';
      if (cls) outlines.push(`<polygon class="ol ${cls}" points="${PP(hexPts(x, yt, R * 0.84))}"/>`);
    }
    return s + outlines.join('') + '</svg>';
  }

  // ---------- Diagrama de habitat / cartas ----------
  // Mini-diorama 2.5D do habitat: cada casa mostra as camadas pedidas (a altura se vê, não se lê)
  // e a casa do animal leva a miniatura dele em cima, com contorno âmbar.
  const BASE_ANY = ['#b9a58a', '#8f7c62', '#d3c3a8']; // base de construção: tronco, rocha ou vermelho, tanto faz
  function reqLayers(q) {
    const h = q[3] || 1;
    switch (q[2]) {
      case 'water': return ['blue'];
      case 'field': return ['yellow'];
      case 'mountain': return Array(h).fill('gray');
      case 'trunk': return Array(h).fill('brown');
      case 'tree': return [...Array(h - 1).fill('brown'), 'green'];
      case 'building': return ['any', 'red'];
      default: return ['red'];
    }
  }
  function reqText(q) {
    if (q[2] === 'building') return 'Construção completa: 2 níveis (vermelho sobre tronco, rocha ou vermelho)';
    if (q[2] === 'red-single') return 'Peça vermelha solta';
    return TERR[q[2]] + (q[3] ? ` com ${q[3]} ${q[3] > 1 ? 'níveis' : 'nível'}` : '');
  }
  const rot60 = (q, r, n) => { for (let i = 0; i < n; i++) [q, r] = [-r, q + r]; return [q, r]; };
  function diagram(card, rot = 0) {
    const r = 11, ys = 0.62, lh = 4.5;
    const cells = card.pattern.map((q, i) => { const [a, b] = rot60(q[0], q[1], rot); return { q, i, x: r * 1.5 * a, y: r * SQ * (b + a / 2) * ys }; }).sort((a, b) => a.y - b.y || a.x - b.x);
    const xs = cells.map(c => c.x), yv = cells.map(c => c.y);
    const decoH = q => { const L = reqLayers(q), last = L[L.length - 1]; return last === 'green' ? 26 * (0.3 + 0.08 * L.length) : q[2] === 'building' ? 8 : last === 'gray' ? 6 : 2; };
    let y0 = 1e9, y1 = -1e9;
    for (const c of cells) { const t = c.y - (reqLayers(c.q).length - 1) * lh - r * ys - decoH(c.q) - (c.i === 0 ? 3 : 0); y0 = Math.min(y0, t); y1 = Math.max(y1, c.y + r * ys + lh + 1.5); }
    const vb = [Math.min(...xs) - r - 1.5, y0 - 1, Math.max(...xs) - Math.min(...xs) + 2 * r + 3, y1 - y0 + 2];
    const label = card.pattern.map((q, i) => (i === 0 ? 'o animal fica em: ' : '') + reqText(q)).join(' · ');
    let s = `<svg class="dia" viewBox="${vb.map(fx).join(' ')}" role="img" aria-label="Habitat: ${esc(label)}"><title>${esc(label)} · vale em qualquer rotação</title>`;
    let anchorTop = null;
    for (const c of cells) {
      const layers = reqLayers(c.q);
      s += P(hexPts(c.x, c.y + lh, r * 0.98, ys), '#000', 'opacity=".08"');
      layers.forEach((tok, li) => {
        const cols = tok === 'any' ? BASE_ANY : TC[tok];
        s += prism(c.x, c.y - li * lh, r * 0.9, cols, lh, ys);
        if (tok === 'any') s += `<path d="M${fx(c.x - 6)} ${fx(c.y - li * lh + 2)} l3 -3 m1 3 l3 -3 m1 3 l3 -3" stroke="#fff" stroke-width=".8" opacity=".7"/>`;
      });
      const top = c.y - (layers.length - 1) * lh, g = inner => `<g transform="translate(${fx(c.x)},${fx(top)})">${inner}</g>`;
      const last = layers[layers.length - 1];
      if (last === 'green') s += g(crown(0.3 + 0.08 * layers.length));
      else if (c.q[2] === 'building') s += g(house(0.55));
      else if (last === 'gray') s += g(`<g transform="scale(.45)">${P([[-12, 2], [-6, -8], [-1, -4], [5, -12], [12, 2]], TC.gray[1])}${P([[-12, 2], [-6, -8], [-2, 2]], TC.gray[2])}</g>`);
      else s += g(`<g transform="scale(.75)">${ICON[last]}</g>`);
      if (c.i === 0) anchorTop = [c.x, top];
    }
    if (anchorTop) {
      const [x, y] = anchorTop;
      s += `<polygon points="${PP(hexPts(x, y, r * 0.9, ys))}" fill="none" stroke="#E69A3E" stroke-width="2"/>`;
      const px = x + r * 0.62, py = y - r * ys * 0.55;
      s += `<g aria-hidden="true"><circle cx="${fx(px)}" cy="${fx(py)}" r="4.2" fill="#E69A3E" stroke="#fff" stroke-width="1"/>` +
        `<ellipse cx="${fx(px)}" cy="${fx(py + 1.1)}" rx="1.6" ry="1.3" fill="#fff"/>` +
        [[-1.9, -0.9], [-0.65, -2.1], [0.65, -2.1], [1.9, -0.9]].map(([dx, dy]) => `<circle cx="${fx(px + dx)}" cy="${fx(py + dy)}" r=".65" fill="#fff"/>`).join('') + '</g>';
    }
    return s + '</svg>';
  }
  // ---------- Carta de pontuação ----------
  // Cenas pequenas desenhadas com o próprio tabuleiro: [q, r, pilha, animal?]
  function scene(cells, state) {
    const board = {};
    for (const [q, r, stack, occ] of cells) board[H.key(q, r)] = { q, r, stack, occ: occ ? { kind: 'animal', cardId: occ } : null };
    return boardSVG({ board }, { bare: true, state: state || {} });
  }
  const T = (n, t) => Array(n).fill(t);
  const tree = h => [...T(h - 1, 'brown'), 'green'];
  const SC = {};
  function scenes() {
    if (SC.ok && SC.schem === prefs.schematic) return SC;
    Object.assign(SC, { ok: true, schem: prefs.schematic,
      tree: [1, 2, 3].map(h => scene([[0, 0, tree(h)]])),
      mtn: [1, 2, 3].map(h => scene([[0, 0, T(h, 'gray')], [1, 0, T(h, 'gray')]])),
      field: scene([[0, 0, ['yellow']], [1, 0, ['yellow']], [2, -1, ['yellow']]]),
      bld: scene([[0, 0, ['brown', 'red']], [1, 0, ['blue']], [-1, 1, ['yellow']], [0, -1, ['gray']]]),
      river: scene([[0, 0, ['blue']], [1, 0, ['blue']], [2, -1, ['blue']], [3, -1, ['blue']], [4, -2, ['blue']]]),
    });
    return SC;
  }
  const RIO = [0, 0, 2, 5, 8, 11, 15, 19, 23];
  const pb = v => '<span class="pb">' + v + '</span>';
  const sx = (svg, v, cls) => '<span class="sx ' + (cls || '') + '">' + svg + (v !== undefined ? pb(v) : '') + '</span>';
  // Linhas da pontuação: p = jogador (mostra quanto ele faz) ou null (só a regra, no Como jogar)
  function scoreRows(p) {
    const c = scenes(), sc = p ? H.scorePlayer(p) : null, L = sc ? sc.riverLength : 0;
    const row = (k, name, vis, note) => (p ? '<button class="srow' + (ui.cat === k ? ' on' : '') + '" data-cat="' + k + '" title="Clique para ver no tabuleiro">' : '<div class="srow">') +
      '<div class="sh"><span>' + name + '</span>' + (sc ? '<b class="mine">' + sc[k] + '</b>' : '') + '</div><div class="sv">' + vis + '</div>' + (note ? '<small>' + note + '</small>' : '') + (p ? '</button>' : '</div>');
    const nextGain = H.riverPoints(L + 1) - H.riverPoints(L);
    return row('trees', 'Árvores', c.tree.map((t, i) => sx(t, [1, 3, 7][i])).join(''), 'pela altura; tronco sem copa não conta') +
      row('mountains', 'Montanhas', c.mtn.map((t, i) => sx(t, [1, 3, 7][i], 'wide')).join(''), 'cada uma, se tocar outra montanha; sozinha = 0') +
      row('fields', 'Campos', sx(c.field, 5, 'wide'), 'por grupo de 2 ou mais campos juntos') +
      row('buildings', 'Construções', sx(c.bld, 5, 'wide'), 'se 3 cores ou mais em volta') +
      row('water', 'Rio', sx(c.river, undefined, 'wide') + '<span class="rio">' + RIO.slice(2).map((v, i) => '<span class="' + (sc && Math.min(L, 8) === i + 2 ? 'on' : '') + '"><small>' + (i + 2) + '</small>' + v + '</span>').join('') + '<span><small>+1</small>+4</span></span>',
        sc ? 'seu rio: ' + L + (L === 1 ? ' água' : ' águas') + ' = ' + sc.water + ' · a próxima na ponta: +' + nextGain : 'só o caminho mais longo conta, sem os galhos') +
      row('animals', 'Animais', sx('<svg viewBox="-22 -34 44 38">' + A.miniature('raposa') + '</svg>', undefined, 'ani') + '<span class="trk">' + [3, 7, 12].map(v => '<span>' + v + '</span>').join('') + '</span>', 'o valor alcançado na trilha de cada carta');
  }
  function pointsHTML(p) {
    const open = prefs.pointsOpen !== false, sc = H.scorePlayer(p);
    const head = '<button class="ptshead" data-set="pointsOpen" aria-expanded="' + open + '"><span>Pontuação' + (p !== me() ? ' de ' + esc(p.name) : '') + '</span><b>' + sc.total + '</b><span>' + (open ? '▾' : '▸') + '</span></button>';
    return '<div class="scorecard">' + head + (open ? scoreRows(p) + '<div class="est">Estimativa: a paisagem ainda muda até o fim.</div>' : '') + '</div>';
  }
  // ---------- Painel da carta: animais, peças e todos os giros ----------
  function cardPanelHTML() {
    const id = ui.selActive || (ui.inspect !== null ? S.animalMarket[ui.inspect] : null);
    if (!id) return '';
    const card = H.getCard(id), oc = me().active.find(a => a.cardId === id), placed = oc ? oc.placed : 0, total = H.markersOf(card);
    const count = {};
    for (const q of card.pattern) { const k = reqText(q); count[k] = (count[k] || 0) + 1; }
    const pieces = card.pattern.reduce((a, q) => a + (q[2] === 'building' ? 2 : q[3] || 1), 0);
    const seen = new Set(), rots = [];
    for (let n = 0; n < 6; n++) {
      const sig = card.pattern.map(q => { const [a, b] = rot60(q[0], q[1], n); return a + ',' + b + q[2] + (q[3] || ''); }).join('|');
      if (seen.has(sig)) continue;
      seen.add(sig);
      rots.push({ n, ok: H.findHabitatMatches(me().board, card, { rot: n }).length });
    }
    const rest = total - placed;
    return '<div class="cardpanel" role="region" aria-label="Carta ' + esc(card.name) + '"><button class="x" data-closecard aria-label="Fechar">✕</button>' +
      '<div class="cp-top"><span class="por">' + A.portrait(id) + '</span><div><b>' + esc(card.name) + '</b><div class="cp-sub">' + total + (total > 1 ? ' animais' : ' animal') + ' · ' + rest + (rest === 1 ? ' restante' : ' restantes') + '</div></div></div>' +
      slotsHTML(card, placed) +
      '<div class="cp-h">O habitat pede (' + pieces + ' peças)</div>' +
      '<ul class="cp-list">' + Object.entries(count).map(([k, v], i) => '<li><b>' + v + '×</b> ' + esc(k) + (i === 0 ? ' <em>(o animal fica aqui)</em>' : '') + '</li>').join('') + '</ul>' +
      '<div class="cp-h">Todos os giros (' + rots.length + ') · virar não vale</div>' +
      '<div class="cp-rots">' + rots.map(r => '<figure class="' + (r.ok ? 'ok' : '') + '">' + diagram(card, r.n) + '<figcaption>' + (r.n * 60) + '°' + (r.ok ? ' · ✓ dá agora' : '') + '</figcaption></figure>').join('') + '</div></div>';
  }
  // ---------- Carta de animal ilustrada ----------
  // Padrão das cartas: cena cheia, nome com patinha no alto, trilha azul de cubos à direita (maior valor em cima)
  // e o diagrama do habitat embaixo. Cada animal assentado tira o cubo de baixo e revela o valor; vale o maior revelado.
  const PAW = '<svg class="paw" viewBox="-6 -6 12 12" aria-hidden="true"><ellipse cx="0" cy="1.6" rx="2.6" ry="2.1"/><circle cx="-3.3" cy="-1.2" r="1.15"/><circle cx="-1.2" cy="-3.3" r="1.15"/><circle cx="1.2" cy="-3.3" r="1.15"/><circle cx="3.3" cy="-1.2" r="1.15"/></svg>';
  const CUBE = '<svg class="cube" viewBox="-7 -7 14 14" aria-hidden="true"><polygon points="0,-6 6,-3 0,0 -6,-3" fill="#3f7fa3"/><polygon points="-6,-3 0,0 0,6.5 -6,3.5" fill="#1d4d68"/><polygon points="6,-3 0,0 0,6.5 6,3.5" fill="#28607f"/></svg>';
  function animalCardHTML(c, placed, o) {
    o = o || {};
    const n = H.markersOf(c), tag = o.tag || 'div';
    let trk = '';
    for (let i = n; i >= 1; i--) {
      const done = i <= placed;
      trk += `<span class="cb${done ? ' done' : ''}${i === placed ? ' cur' : ''}" title="${i}º animal: ${c.points[i]} pts${done ? ' (assentado)' : ''}">${done ? PAW : CUBE}<b>${c.points[i]}</b></span>`;
    }
    const rest = n - placed;
    return `<${tag} class="hcard ${o.cls || ''}" ${o.attrs || ''}>${A.cardArt(c.id)}` +
      `<span class="tag">${PAW}<span>${esc(c.name)}</span></span>` +
      `<span class="trilha n${n}" aria-label="Trilha de ${n} animais: ${c.points.slice(1).join(', ')} pontos; ${rest} ${rest === 1 ? 'restante' : 'restantes'}">${trk}</span>` +
      `<span class="hab">${diagram(c)}</span>${o.extra || ''}</${tag}>`;
  }
  function slotsHTML(card, placed) {
    let s = '<div class="slots">';
    for (let i = 1; i < card.points.length; i++) {
      const done = i <= placed;
      s += `<span class="slot1${done ? ' done' : ''}" title="${done ? 'Assentado' : 'Disponível'} · ${card.points[i]} pts acumulados">${A.silhouette(card.id, done)}${card.points[i]}</span>`;
    }
    return s + '</div>';
  }

  // ---------- Seletores de UI ----------
  // No aparelho (local), "eu" é sempre o jogador da vez. Na sala online, "eu" é o meu jogador (ou o da vez, para quem só assiste).
  const turnP = () => H.current(S);
  const me = () => (NET && NET.eu ? S.players.find(p => p.id === NET.eu) : null) || H.current(S);
  const myTurn = () => me() === turnP() && !me().bot && !(NET && !NET.eu);
  const myIndex = () => S.players.indexOf(me());
  // online, fora da minha vez, a tela acompanha o tabuleiro de quem está jogando (dá para escolher outro)
  const viewed = () => (ui.view !== null ? S.players[ui.view] : NET && !myTurn() ? turnP() : me());
  const interactive = () => viewed() === me() && myTurn() && S.phase !== 'finished' && !ui.overlay;
  function matchesFor(cardId) { return H.findHabitatMatches(me().board, H.getCard(cardId)); }
  function boardState() {
    const st = {}, p = me();
    if (!interactive()) { if (ui.cat) st.cat = new Set(H.scorePlayer(viewed()).detail[ui.cat]); return st; }
    const habitatCard = ui.selActive || (ui.inspect !== null ? S.animalMarket[ui.inspect] : null);
    if (habitatCard) {
      const ms = matchesFor(habitatCard);
      st.anchors = new Map(ms.map(m => [m.target, m]));
      st.mirror = new Map(H.findHabitatMatches(p.board, H.getCard(habitatCard), { mirror: true }).filter(m => !st.anchors.has(m.target)).map(m => [m.target, m]));
      if (ui.hover && st.mirror.has(ui.hover) && !st.patCells) st.patCells = new Set(st.mirror.get(ui.hover).cells);
      if (ui.hover && st.anchors.has(ui.hover)) st.patCells = new Set(st.anchors.get(ui.hover).cells);
      if (ui.selActive) st.ghostAnimal = ui.selActive;
    } else if (ui.selToken !== null && S.turn.remaining[ui.selToken]) {
      const tok = S.turn.remaining[ui.selToken];
      st.valid = new Set(Object.keys(p.board).filter(k => !H.placementError(p.board[k], tok)));
      if (ui.hover && st.valid.has(ui.hover)) st.ghostTok = tok;
    }
    if (ui.cat) st.cat = new Set(H.scorePlayer(p).detail[ui.cat]);
    return st;
  }
  function hoverText(st) {
    const p = viewed(), c = ui.hover && p.board[ui.hover];
    if (!c) return '';
    if (st.anchors) {
      if (st.anchors.has(ui.hover) && ui.selActive) {
        const card = H.getCard(ui.selActive), oc = me().active.find(a => a.cardId === ui.selActive);
        return `Assentar ${card.name} aqui · +${card.points[oc.placed + 1] - card.points[oc.placed]} pts`;
      }
      if (st.mirror && st.mirror.has(ui.hover)) return { err: 'Aqui o habitat está espelhado: a carta pode girar, mas não pode ser virada' };
      return st.anchors.has(ui.hover) ? 'Habitat disponível para esta carta' : '';
    }
    if (st.valid) {
      const tok = S.turn.remaining[ui.selToken], e = H.placementError(c, tok);
      if (e) return { err: e };
      const before = H.scorePlayer(p).total, cl = H.clone(p); cl.board[ui.hover].stack.push(tok);
      const nc = H.classify(cl.board[ui.hover].stack), d = H.scorePlayer(cl).total - before;
      return `${TNAME[tok]} → ${TERR[nc.t]}${nc.t === 'water' || nc.t === 'field' || nc.t === 'red-single' ? '' : ' (altura ' + nc.h + ')'}${nc.t === 'red-single' ? ' — ainda não conta como construção' : ''}${d ? ` · ${d > 0 ? '+' : ''}${d} pts` : ''}`;
    }
    return c.occ || c.stack.length ? describe(c) : '';
  }
  function turnStep() {
    if (S.phase === 'finished') return 'Partida concluída';
    const t = S.turn;
    if (t.group === null) return H.canEndTurn(S) ? 'Sem conjuntos · finalize o turno' : 'Escolha um conjunto';
    if (t.remaining.length && !H.canEndTurn(S)) return `Posicione as peças · ${t.remaining.length} na bandeja`;
    return 'Ações opcionais · finalize o turno';
  }

  // ---------- Render ----------
  const app = () => document.getElementById('app');
  function render() {
    document.body.classList.toggle('reduced', !!prefs.reduced);
    document.body.classList.toggle('contrast', !!prefs.contrast);
    document.documentElement.style.setProperty('--scale', prefs.scale);
    if (ui.screen === 'lobby' && NET && ROOM) { app().innerHTML = lobbyHTML(); renderOverlay(); return; }
    if (ui.screen === 'menu' || !S) { app().innerHTML = menuHTML(); bindMenu(); renderOverlay(); return; }
    app().innerHTML = gameHTML();
    renderBoard();
    renderOverlay();
    setTimeout(() => { ui.newLayer = null; ui.newAnimal = null; ui.doneNew = false; }, 0);
    maybeBot();
  }
  // Robôs: um comando por vez, com uma pausa para dar para acompanhar no tabuleiro.
  let botTimer = 0;
  const botCanRun = () => !NET && S && ui.screen === 'game' && S.phase !== 'finished' && me().bot && !ui.overlay;
  function maybeBot() { if (!botTimer && botCanRun()) botTimer = setTimeout(botTick, reduced() ? 250 : 650); }
  function botTick() {
    botTimer = 0;
    if (!botCanRun()) return;
    Object.assign(ui, { view: null, selToken: null, selActive: null, inspect: null, hover: null });
    const cmd = Bot.next(S), name = me().name;
    if (!cmd || cmd.type === 'END_TURN' || !act(cmd)) { endTurn(); return; }
    if (cmd.type === 'PLACE_TOKEN') ui.newLayer = cmd.cell;
    if (cmd.type === 'SETTLE_ANIMAL') { ui.newAnimal = cmd.cell; toast(name + ' assentou ' + H.getCard(cmd.cardId).name); }
    if (cmd.type === 'DRAFT_ANIMAL') toast(name + ' adquiriu ' + H.getCard(me().active[me().active.length - 1].cardId).name);
    render();
  }

  const LOGO = '<svg viewBox="0 0 42 26" aria-hidden="true"><polygon points="0,26 14,6 22,16 28,8 42,26" fill="#2f5a3f"/><polygon points="14,6 18,12 14,11 11,14" fill="#fff" opacity=".8"/><polygon points="28,8 31,12 28,12" fill="#fff" opacity=".8"/></svg>';

  function gameHTML() {
    const p = me(), tp = turnP(), t = S.turn, totals = {}, watch = !myTurn();
    S.players.forEach(pl => { totals[pl.id] = H.scorePlayer(pl).total; });
    const bumped = id => ui.lastTotals[id] !== undefined && ui.lastTotals[id] !== totals[id];
    const playersHTML = S.players.map((pl, i) => {
      const cur = i === S.currentPlayerIndex, vw = viewed() === pl;
      return `<div class="player${cur ? ' cur' : ''}${vw ? ' viewing' : ''}" role="button" tabindex="0" data-view="${i}" title="${cur ? 'Jogador da vez' : 'Inspecionar a paisagem de ' + esc(pl.name)} · ${pl.active.length} carta(s) ativa(s)">
        <span class="av">${A.portrait(AVATARS[i % 4])}</span><span class="nm">${pl.bot ? '🤖 ' : ''}${esc(pl.name)}${NET && ROOM && ROOM.players.some(x => x.gid === pl.id && !x.online) ? ' <small class="off">(saiu)</small>' : ''}${NET && pl.id === NET.eu ? ' <small class="off">(você)</small>' : ''}<span class="minis" title="Cartas ativas · animais assentados">${pl.active.map(oc => '<i>' + A.portrait(oc.cardId) + '</i>').join('')}${pl.settled ? '<em>🐾' + pl.settled + '</em>' : ''}</span></span>
        <button class="pts${bumped(pl.id) ? ' bump' : ''}" data-score="${i}" style="border:0;background:none;color:inherit" title="Ver pontuação por categoria"><span class="star">★</span>${totals[pl.id]}</button></div>`;
    }).join('');
    ui.lastTotals = totals;
    const vp = viewed(), sc = null;
    const scoreHTML = sc ? `<div class="scorepop"><div style="font-weight:800;padding:2px 6px">${esc(vp.name)}</div>${CAT.map(([k, n]) => `<button data-cat="${k}" class="${ui.cat === k ? 'on' : ''}"><span>${n}${k === 'water' && sc.riverLength ? ` · rio ${sc.riverLength}` : ''}</span><b>${sc[k]}</b></button>`).join('')}
      <div class="tot"><span>Total</span><span>${sc.total}</span></div><div class="est">Estimativa: a parte da paisagem muda até o fim.</div></div>` : '';

    const groupsHTML = S.marketGroups.map((g, i) => {
      if (t.group === i) return `<div class="group taken" aria-label="Conjunto escolhido">na sua bandeja</div>`;
      if (!g || !g.length) return `<div class="group taken">vazio</div>`;
      const feas = H.groupFeasible(S, i), dis = t.group !== null || S.phase === 'finished' || watch;
      return `<button class="group" data-group="${i}" ${dis ? 'disabled' : ''} title="${dis ? 'Você já escolheu um conjunto' : feas ? 'Pegar este conjunto' : 'Sem espaço para estas peças'}" aria-label="Conjunto ${i + 1}: ${g.map(x => TNAME[x]).join(', ')}">${g.map(x => tokenSVG(x)).join('')}</button>`;
    }).join('');

    const marketHTML = S.animalMarket.map((id, i) => {
      if (!id) return `<div class="card" style="opacity:.4;place-items:center;display:grid">—</div>`;
      const c = H.getCard(id), sel = ui.inspect === i, can = matchesFor(id).length > 0;
      const why = t.drafted ? 'Você já adquiriu uma carta neste turno' : p.active.length >= 4 ? '4/4 objetivos ativos' : '';
      return animalCardHTML(c, 0, { cls: 'card' + (sel ? ' sel' : ''), attrs: `role="button" tabindex="0" data-inspect="${i}" title="${esc(c.name)} · ${H.markersOf(c)} animais · ${c.points.slice(1).join(' / ')} pts"`,
        extra: (can ? '<span class="can-dot" title="Já existe habitat no seu tabuleiro"></span>' : '') +
          (sel ? `<button class="acq" data-draft="${i}" ${why || S.phase === 'finished' || watch ? 'disabled' : ''} title="${why || 'Levar para seus objetivos'}">Adquirir</button>` : '') });
    }).join('');

    const activeHTML = [0, 1, 2, 3].map(i => {
      const oc = p.active[i];
      if (!oc) return `<div class="acard empty" title="Vaga livre: adquira uma carta no mercado">+</div>`;
      const c = H.getCard(oc.cardId), rest = H.markersOf(c) - oc.placed, can = matchesFor(oc.cardId).length > 0;
      return animalCardHTML(c, oc.placed, { tag: 'button', cls: 'acard' + (ui.selActive === oc.cardId ? ' sel' : '') + (can ? ' can' : ''),
        attrs: `data-active="${oc.cardId}" title="${can ? 'Há habitat disponível — clique para ver' : 'Ver habitats'} · agora ${c.points[oc.placed]} pts · ${rest} ${rest === 1 ? 'restante' : 'restantes'}"` });
    }).join('');
    const doneHTML = p.completed.length ? `<button class="done-chip${ui.doneNew ? ' new' : ''}" data-overlay="done" title="Cartas concluídas"><span class="row">${p.completed.map(oc => `<span>${A.portrait(oc.cardId)}</span>`).join('')}</span>${p.completed.length} concluída${p.completed.length > 1 ? 's' : ''}</button>` : '';

    const trayTokens = t.group === null ? '<span class="slotempty">·</span><span class="slotempty">·</span><span class="slotempty">·</span>'
      : t.remaining.map((x, i) => `<button class="${ui.selToken === i ? 'sel' : ''}" data-tok="${i}" aria-pressed="${ui.selToken === i}" title="${TNAME[x]} — escolha onde colocar">${tokenSVG(x)}</button>`).join('') + '<span class="slotempty">✓</span>'.repeat(Math.max(0, 3 - t.remaining.length));
    const canEnd = H.canEndTurn(S);
    const warn = prefs.warnHabitat && p.active.some(oc => matchesFor(oc.cardId).length) ? ' (há habitat disponível — assentar é opcional)' : '';

    return `<div class="app">
      <header><div class="logo">${LOGO}HABITATS</div>
        ${NET ? `<span class="pill" title="Código da sala">Sala ${esc(NET.code)}</span>` : ''}<span class="pill" title="Peças na bolsa: ${S.bag.length} · cartas no baralho: ${S.animalDeck.length}">Rodada ${S.round}</span>
        <span class="turn${S.phase === 'lastRound' ? ' last' : ''}" title="${esc(turnStep())}">${tp.bot ? '🤖' : '👤'} ${NET && myTurn() ? 'Sua vez' : 'Vez de ' + esc(tp.name)} <small>${tp.bot ? '· pensando… ' : ''}${S.phase === 'lastRound' ? '· última rodada' : ''}</small></span>
        <div class="tools"><button class="iconbtn" data-overlay="rules" title="Como jogar" aria-label="Como jogar">?</button><button class="iconbtn" data-overlay="settings" title="Configurações" aria-label="Configurações">⚙</button></div></header>
      <nav class="groups" aria-label="Conjuntos de terrenos">${groupsHTML}</nav>
      <aside class="left" aria-label="Jogadores">${playersHTML}${cardPanelHTML() || pointsHTML(vp)}</aside>
      <main class="board" id="board"></main>
      <aside class="right" aria-label="Mercado de animais">${marketHTML}</aside>
      <section class="active" aria-label="Seus objetivos">${activeHTML}${doneHTML}</section>
      <section class="end"><div class="tray" aria-label="Bandeja de peças">${trayTokens}</div>
        <button class="endbtn" data-end ${canEnd && !watch ? '' : 'disabled'} title="${canEnd ? 'Encerrar o turno' + warn : esc(turnStep())}">▶ Finalizar turno</button></section>
    </div>`;
  }

  function renderBoard() {
    const el = document.getElementById('board');
    if (!el) return;
    const st = boardState(), vp = viewed(), inter = interactive();
    const ht = inter || ui.hover ? hoverText(st) : '';
    const hcard = inter && (ui.selActive || (ui.inspect !== null ? S.animalMarket[ui.inspect] : null));
    const none = hcard && st.anchors && !st.anchors.size ? H.getCard(hcard) : null;
    const mirrorOnly = none && st.mirror && st.mirror.size;
    const msg = ui.msg ? { err: ui.msg } : ht || (mirrorOnly ? `Seu habitat de ${none.name} está espelhado: a carta pode girar, mas não pode ser virada` : none ? `Ainda não há habitat de ${none.name}: o animal fica em ${reqText(none.pattern[0]).toLowerCase()}, com ${none.pattern.slice(1).map(q => reqText(q).toLowerCase()).join(' e ')} ao lado` : '');
    const chip = vp !== me() ? `<div class="viewchip">${NET && ui.view === null ? 'Jogando agora:' : 'Paisagem de'} <b>${esc(vp.name)}</b> (somente leitura)<button data-view="${myIndex()}">${NET ? 'Ver a minha' : 'Voltar'}</button></div>` : '';
    el.innerHTML = chip + boardSVG(vp, { interactive: inter, state: st }) +
      `<div class="status${msg && msg.err ? ' err' : ''}">${esc(msg && msg.err ? msg.err : msg || (inter ? turnStep() : ''))}</div>`;
    if (ui.focus && ui.kbd) { const f = el.querySelector(`.cell[data-k="${ui.focus}"]`); if (f) f.focus({ preventScroll: true }); }
  }

  // ---------- Ações ----------
  let msgTimer = 0;
  function flash(m) { ui.msg = m; renderBoard(); clearTimeout(msgTimer); msgTimer = setTimeout(() => { ui.msg = ''; renderBoard(); }, 2600); }
  let toastTimer = 0;
  function toast(m) { const t = document.getElementById('toast'); t.textContent = m; t.classList.add('show'); clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove('show'), 2200); }
  function act(cmd) {
    const full = Object.assign({ player: me().id, version: S.version }, cmd);
    if (NET) {
      const send = () => NET.socket.emit('act', { type: 'jogada', cmd: full }, r => { if (!r || !r.ok) toast((r && r.error) || 'Sem conexão.'); });
      if (cmd.type === 'END_TURN') { send(); return { ok: true }; } // a reposição é sorteada no servidor
      const r = H.dispatch(S, full);
      if (!r.ok) { flash(r.error); return null; }
      S = r.state; if (r.info) toast(r.info);
      send();
      return r;
    }
    const r = H.dispatch(S, full);
    if (!r.ok) { flash(r.error); return null; }
    S = r.state; store(SAVE, S);
    if (r.info) toast(r.info);
    return r;
  }

  function onCell(k) {
    if (!interactive()) return;
    const st = boardState();
    if (st.anchors && ui.selActive && st.anchors.has(k)) return settle(k);
    if (st.anchors && !st.anchors.has(k)) { ui.selActive = null; ui.inspect = null; }
    if (ui.selToken !== null && S.turn.remaining[ui.selToken]) {
      if (act({ type: 'PLACE_TOKEN', tokenIndex: ui.selToken, cell: k })) {
        ui.newLayer = k;
        ui.selToken = S.turn.remaining.length ? Math.min(ui.selToken, S.turn.remaining.length - 1) : null;
        render();
      }
      return;
    }
    const c = me().board[k];
    if (c.occ) toast(`${H.getCard(c.occ.cardId).name} · ${describe(c).split(': ')[1].split(' · ')[0]}`);
    else if (S.turn.group === null) flash('Escolha primeiro um conjunto de terrenos');
    render();
  }
  function settle(k) {
    const id = ui.selActive, src = document.querySelector(`.acard[data-active="${id}"] .art-ani svg`);
    const from = src && src.getBoundingClientRect();
    const r = act({ type: 'SETTLE_ANIMAL', cardId: id, cell: k });
    if (!r) return;
    ui.newAnimal = k;
    if (!me().active.some(a => a.cardId === id)) { ui.selActive = null; ui.doneNew = true; }
    else if (!matchesFor(id).length) ui.selActive = null;
    render();
    flyMini(id, from, k);
  }
  // Miniatura da carta voando até o hexágono
  function flyMini(id, from, k) {
    if (!from || reduced()) return;
    const tgt = document.querySelector(`.cell[data-k="${k}"] .animal`);
    if (!tgt) return;
    const to = tgt.getBoundingClientRect(), d = document.createElement('div');
    d.style.cssText = `position:fixed;z-index:40;pointer-events:none;left:${from.left}px;top:${from.top}px;width:${from.width}px;height:${from.height}px`;
    d.innerHTML = A.silhouette(id, false);
    d.firstChild.style.cssText = 'width:100%;height:100%';
    document.body.appendChild(d);
    const dx = to.left + to.width / 2 - (from.left + from.width / 2), dy = to.top + to.height / 2 - (from.top + from.height / 2);
    const an = d.animate([{ transform: 'translate(0,0) scale(1)', opacity: 1 }, { transform: `translate(${dx}px,${dy - 30}px) scale(1.3)`, opacity: 1, offset: .7 }, { transform: `translate(${dx}px,${dy}px) scale(1)`, opacity: 0 }], { duration: 420, easing: 'ease-out' });
    an.onfinish = () => d.remove();
  }

  function endTurn() {
    const prev = me().name;
    if (!act({ type: 'END_TURN' })) return;
    Object.assign(ui, { selToken: null, selActive: null, inspect: null, view: null, hover: null, cat: null, scorePop: false, focus: null });
    if (NET) { render(); return; }
    if (S.phase === 'finished') { ui.overlay = 'results'; drop(SAVE); }
    else if (!me().bot) toast(`${prev} encerrou · vez de ${me().name}`);
    render();
  }

  // ---------- Eventos ----------
  document.addEventListener('click', e => {
    const t = e.target.closest('[data-robos],[data-kick],[data-group],[data-tok],[data-draft],[data-inspect],[data-active],[data-end],[data-view],[data-score],[data-cat],[data-overlay],[data-close],[data-closecard],[data-set],[data-cmd],.cell');
    if (!t) return;
    const d = t.dataset;
    if (d.close !== undefined) { ui.overlay = null; render(); return; }
    if (d.closecard !== undefined) { ui.selActive = null; ui.inspect = null; render(); return; }
    if (d.cmd) return menuCmd(d.cmd);
    if (d.robos !== undefined) { netAct('config', { config: { robos: +d.robos } }); return; }
    if (d.kick) { netAct('kick', { id: d.kick }); return; }
    if (d.overlay) { ui.overlay = d.overlay; render(); return; }
    if (d.set) { const k = d.set; prefs[k] = k === 'scale' ? +t.value : k === 'pointsOpen' ? prefs.pointsOpen === false : !prefs[k]; store(PREFS, prefs); render(); return; }
    if (!S || ui.screen !== 'game') return;
    if (d.score !== undefined) { e.stopPropagation(); const i = +d.score; ui.view = i === myIndex() && !(NET && !myTurn()) ? null : i; ui.cat = null; render(); return; }
    if (d.cat) { ui.cat = ui.cat === d.cat ? null : d.cat; render(); return; }
    if (d.view !== undefined) { const i = +d.view; ui.view = i === myIndex() ? (NET && !myTurn() ? i : null) : ui.view === i ? null : i; ui.cat = null; ui.hover = null; render(); return; }
    if (!myTurn() && (d.group !== undefined || d.tok !== undefined || d.draft !== undefined || d.active || d.end !== undefined)) return;
    if (d.group !== undefined) { if (act({ type: 'SELECT_TOKEN_GROUP', index: +d.group })) { ui.selToken = 0; ui.selActive = null; ui.inspect = null; } render(); return; }
    if (d.tok !== undefined) { const i = +d.tok; ui.selToken = ui.selToken === i ? null : i; ui.selActive = null; ui.inspect = null; ui.view = null; render(); return; }
    if (d.draft !== undefined) { e.stopPropagation(); if (act({ type: 'DRAFT_ANIMAL', index: +d.draft })) { const id = me().active[me().active.length - 1].cardId; ui.inspect = null; ui.selActive = matchesFor(id).length ? id : null; } render(); return; }
    if (d.inspect !== undefined) { const i = +d.inspect; ui.inspect = ui.inspect === i ? null : i; ui.selActive = null; ui.view = null; render(); return; }
    if (d.active) { ui.selActive = ui.selActive === d.active ? null : d.active; ui.inspect = null; ui.view = null; render(); return; }
    if (d.end !== undefined) { endTurn(); return; }
    if (t.classList.contains('cell')) { ui.kbd = false; ui.focus = t.dataset.k; onCell(t.dataset.k); }
  });
  document.addEventListener('mouseover', e => {
    if (!S || ui.screen !== 'game') return;
    const c = e.target.closest && e.target.closest('#board .cell');
    const k = c ? c.dataset.k : null;
    if (k !== ui.hover) { ui.hover = k; renderBoard(); }
  });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') { if (ui.overlay && ui.overlay !== 'results') ui.overlay = null; else Object.assign(ui, { selToken: null, selActive: null, inspect: null, cat: null }); render(); return; }
    const role = e.target.getAttribute && e.target.getAttribute('role');
    if ((e.key === 'Enter' || e.key === ' ') && (role === 'button') && e.target.tagName !== 'BUTTON') { e.preventDefault(); e.target.click(); return; }
    const cell = e.target.closest && e.target.closest('.cell');
    if (!cell) return;
    const k = cell.dataset.k, [q, r] = k.split(',').map(Number);
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); ui.kbd = true; ui.focus = k; onCell(k); return; }
    const opts = { ArrowRight: [[1, 0], [1, -1]], ArrowLeft: [[-1, 0], [-1, 1]], ArrowUp: [[0, -1], [1, -1]], ArrowDown: [[0, 1], [-1, 1]] }[e.key];
    if (!opts) return;
    e.preventDefault();
    const b = viewed().board;
    for (const [dq, dr] of opts) { const nk = H.key(q + dq, r + dr); if (b[nk]) { ui.focus = nk; ui.hover = nk; ui.kbd = true; renderBoard(); return; } }
  });

  // ---------- Menu ----------
  function menuHTML() {
    const saved = load(SAVE);
    const n = ui.menuN || 2;
    return `<div class="overlay" style="background:transparent"><div class="dialog menu">
      <div class="brand">${LOGO.replace('viewBox', 'width="56" height="34" viewBox')}HABITATS</div>
      <p class="note">Monte paisagens com terrenos empilhados e acolha animais em seus habitats. De 2 a 4, com amigos pelo código da sala ou no mesmo aparelho, com robôs se quiser.</p>
      ${sock ? `<div class="online"><h3>Jogar com amigos</h3><label for="nm">Seu nome</label><input id="nm" maxlength="8" autocomplete="off" value="${esc(load(NAME_KEY) || '')}" placeholder="Ex.: Dona Cida">
        <div class="row"><button class="btn" data-cmd="netcreate">Criar sala</button></div>
        <label for="code">Entrar numa sala</label><div style="display:flex;gap:8px"><input id="code" maxlength="5" autocomplete="off" placeholder="CÓDIGO" value="${esc(ui.netCode || '')}" style="text-transform:uppercase;letter-spacing:.2em"><button class="btn" data-cmd="netjoin">Entrar</button><button class="btn ghost" data-cmd="netwatch">Assistir</button></div>
        ${ui.netErr ? `<p class="err" role="alert">${esc(ui.netErr)}</p>` : ''}</div><h3 class="sep">Ou neste aparelho</h3>` : ''}
      ${saved && saved.phase !== 'finished' ? `<button class="btn" data-cmd="resume" style="width:100%;margin:8px 0">Continuar partida salva (rodada ${saved.round})</button>` : ''}
      <label for="np">Participantes</label>
      <select id="np">${[2, 3, 4].map(i => `<option ${i === n ? 'selected' : ''}>${i}</option>`).join('')}</select>
      ${Array.from({ length: n }, (_, i) => { const bot = menuBots()[i]; return `<label for="pn${i}">Vaga ${i + 1}</label><div style="display:flex;gap:8px"><input id="pn${i}" maxlength="16" value="${esc((ui.menuNames || [])[i] || (bot ? ROBOS[i] : 'Jogador ' + (i + 1)))}"><select id="pb${i}" style="width:auto" aria-label="Quem joga na vaga ${i + 1}"><option value="0" ${bot ? '' : 'selected'}>👤 Pessoa</option><option value="1" ${bot ? 'selected' : ''}>🤖 Robô</option></select></div>`; }).join('')}
      <label for="seed">Semente (opcional, para repetir uma partida)</label><input id="seed" inputmode="numeric" placeholder="aleatória">
      <div class="row"><button class="btn" data-cmd="start">Começar partida</button><button class="btn ghost" data-overlay="rules">Como jogar</button></div>
      <p class="note"><a href="/">← Voltar para a Vila</a> · Lado A do tabuleiro. Solo, lado B e Espíritos ainda não estão disponíveis.</p></div></div>`;
  }
  function bindMenu() {
    const np = document.getElementById('np');
    const keep = () => {
      ui.menuNames = [...document.querySelectorAll('[id^=pn]')].map(i => i.value);
      ui.menuBots = menuBots().map((b, i) => { const sel = document.getElementById('pb' + i); return sel ? sel.value === '1' : b; });
    };
    if (np) np.onchange = () => { keep(); ui.menuN = +np.value; render(); };
    document.querySelectorAll('[id^=pb]').forEach((sel, i) => {
      sel.onchange = () => {
        const inp = document.getElementById('pn' + i);
        if (sel.value === '1' && /^Jogador \d$/.test(inp.value)) inp.value = ROBOS[i];
        if (sel.value === '0' && ROBOS.includes(inp.value)) inp.value = 'Jogador ' + (i + 1);
        keep();
      };
    });
  }
  function menuCmd(cmd) {
    if (cmd === 'start') {
      const names = [...document.querySelectorAll('[id^=pn]')].map((i, k) => i.value.trim() || 'Jogador ' + (k + 1));
      const bots = names.map((_, k) => document.getElementById('pb' + k).value === '1');
      const sv = document.getElementById('seed').value.trim();
      const seed = sv ? (parseInt(sv, 10) >>> 0) : (Math.random() * 2 ** 32) >>> 0;
      S = H.newGame({ names, seed, bots }); store(SAVE, S);
      Object.assign(ui, { screen: 'game', overlay: null, view: null, selToken: null, selActive: null, inspect: null, lastTotals: {} });
      toast(`${me().name} começa`);
    }
    if (cmd === 'netcreate' || cmd === 'netjoin' || cmd === 'netwatch') {
      const nm = document.getElementById('nm'), cd = document.getElementById('code');
      const name = (nm.value || '').trim(), code = (cd.value || '').trim().toUpperCase();
      ui.netErr = '';
      if (cmd !== 'netwatch' && !name) { ui.netErr = 'Coloque o seu nome.'; render(); return; }
      store(NAME_KEY, name);
      if (cmd === 'netcreate') { sock.emit('create', { name, config: { robos: 0 } }, enterRoom); return; }
      if (code.length !== 5) { ui.netErr = 'O código tem 5 letras.'; render(); return; }
      const saved = load('habitats:' + code) || {};
      sock.emit('join', cmd === 'netwatch' ? { code, watch: true } : { code, name, id: saved.id, token: saved.token }, enterRoom);
      return;
    }
    if (cmd === 'netstart') return netAct('start');
    if (cmd === 'netlobby') { ui.overlay = null; return netAct('lobby'); }
    if (cmd === 'leave') return leaveNet();
    if (cmd === 'convite') {
      const link = location.origin + '/habitats/?sala=' + NET.code;
      (navigator.clipboard ? navigator.clipboard.writeText(link) : Promise.reject()).then(() => toast('Convite copiado! Manda no grupo.'), () => prompt('Copie o convite:', link));
      return;
    }
    if (cmd === 'resume') { S = load(SAVE); ui.screen = 'game'; ui.overlay = null; }
    if (cmd === 'menu') { ui.screen = 'menu'; ui.overlay = null; }
    if (cmd === 'again') { ui.menuNames = S.players.map(p => p.name); ui.menuBots = S.players.map(p => p.bot); ui.menuN = S.players.length; ui.screen = 'menu'; ui.overlay = null; S = null; }
    render();
  }

  // ---------- Sala com amigos (Socket.io, canal /habitats) ----------
  function lobbyHTML() {
    const st = ROOM, isHost = NET.id && st.host === NET.id, humans = st.players.filter(p => !p.bot), total = humans.length + st.config.robos;
    return '<div class="overlay" style="background:transparent"><div class="dialog menu">' +
      '<div class="brand">' + LOGO.replace('viewBox', 'width="56" height="34" viewBox') + 'HABITATS</div>' +
      '<div class="salacode"><span>Sala</span><b>' + esc(st.code) + '</b><button class="btn ghost" data-cmd="convite">Copiar convite</button></div>' +
      '<h3>Jogadores (' + humans.length + '/4)</h3><ul class="lobbylist">' + humans.map(p => '<li><span class="dot' + (p.online ? ' on' : '') + '"></span>' + esc(p.name) +
        (p.id === st.host ? ' <small>organizador</small>' : '') + (p.id === NET.id ? ' <small>(você)</small>' : '') +
        (isHost && p.id !== NET.id ? ' <button class="x" data-kick="' + p.id + '" title="Tirar da sala" aria-label="Tirar ' + esc(p.name) + ' da sala">✕</button>' : '') + '</li>').join('') + '</ul>' +
      '<label>Robôs</label><div class="seg">' + [0, 1, 2, 3].map(n => '<button class="btn ' + (st.config.robos === n ? '' : 'ghost') + '" data-robos="' + n + '" ' + (!isHost || humans.length + n > 4 ? 'disabled' : '') + '>' + n + '</button>').join('') + '</div>' +
      '<div class="row">' + (isHost ? '<button class="btn" data-cmd="netstart" ' + (total < 2 ? 'disabled' : '') + '>Começar a partida</button>' : '<p class="note">' + (NET.id ? 'Esperando o organizador começar…' : 'Você está assistindo.') + '</p>') +
      '<button class="btn ghost" data-overlay="rules">Como jogar</button><button class="btn ghost" data-cmd="leave">Sair</button></div>' +
      '<p class="note">' + (total < 2 ? 'Precisa de pelo menos 2 jogadores: chame alguém pelo convite ou coloque robôs.' : total + ' jogadores na partida.') + ' Se alguém sair no meio, o robô joga por ele até voltar.</p></div></div>';
  }
  function netAct(type, extra) { if (!NET) return; NET.socket.emit('act', Object.assign({ type }, extra || {}), r => { if (!r || !r.ok) toast((r && r.error) || 'Sem conexão.'); }); }
  function enterRoom(r) {
    if (!r || !r.ok) { ui.netErr = (r && r.error) || 'Sem conexão.'; render(); return false; }
    NET = { socket: sock, code: r.code, id: r.id, token: r.token, eu: null };
    if (r.id) store('habitats:' + r.code, { id: r.id, token: r.token });
    ui.netErr = ''; ui.screen = 'lobby';
    history.replaceState(null, '', '/habitats/?sala=' + r.code);
    return true;
  }
  function leaveNet() { NET = null; ROOM = null; S = null; Object.assign(ui, { screen: 'menu', overlay: null, view: null }); history.replaceState(null, '', '/habitats/'); render(); }
  if (sock) {
    sock.on('connect', () => {
      const q = new URLSearchParams(location.search), code = (q.get('sala') || '').toUpperCase().trim();
      if (NET) { sock.emit('join', { code: NET.code, watch: !NET.id, id: NET.id, token: NET.token }, () => {}); return; }
      if (!code) return;
      const saved = load('habitats:' + code), name = load(NAME_KEY);
      const tryJoin = data => sock.emit('join', data, r => { if (!enterRoom(r)) { ui.netCode = code; render(); } });
      if (saved && saved.id) tryJoin({ code, id: saved.id, token: saved.token });
      else if (q.get('entrar') && name) tryJoin({ code, name });
      else { ui.netCode = code; render(); }
    });
    sock.on('disconnect', () => { if (NET) toast('Conexão perdida… tentando voltar.'); });
    sock.on('removido', () => { toast('O organizador tirou você da sala.'); leaveNet(); });
    sock.on('state', st => {
      if (!NET) return;
      ROOM = st; NET.eu = st.eu;
      if (st.phase === 'lobby') { S = null; ui.screen = 'lobby'; if (ui.overlay === 'results') ui.overlay = null; render(); return; }
      const before = S, wasMine = !!before && ui.screen === 'game' && myTurn();
      S = st.jogo; ui.screen = 'game';
      if (S.phase === 'finished' && (!before || before.phase !== 'finished')) ui.overlay = 'results';
      if (!wasMine && myTurn() && S.phase !== 'finished') { toast('Sua vez!'); ui.view = null; }
      if (!myTurn()) { ui.selToken = null; ui.selActive = null; ui.inspect = ui.inspect; }
      else if (ui.selToken !== null && !S.turn.remaining[ui.selToken]) ui.selToken = S.turn.remaining.length ? 0 : null;
      render();
    });
  }

  // ---------- Como jogar (ilustrado com as peças do jogo) ----------
  function howtoHTML() {
    const ok = '<span class="ok">✓</span>', no = '<span class="no">✕</span>';
    const groups = [['green', 'yellow', 'gray'], ['blue', 'blue', 'yellow'], ['red', 'gray', 'green'], ['yellow', 'yellow', 'green'], ['blue', 'red', 'gray']];
    const exBoard = scene([[0, 0, ['blue']], [1, 0, ['blue']], [1, -1, ['yellow']], [0, 1, tree(2)], [2, -1, ['brown', 'red']], [2, 0, ['gray', 'gray']], [3, -1, ['gray']], [-1, 1, ['yellow'], 'raposa'], [1, 1, tree(3)], [0, -1, ['green']], [3, -2, ['yellow']]]);
    const card = H.getCard('raposa');
    const item = (txt, vis) => '<div class="ht-item"><p>' + txt + '</p><div class="ht-vis">' + vis + '</div></div>';
    const cap = (svg, t, mark) => '<figure>' + svg + '<figcaption>' + t + (mark || '') + '</figcaption></figure>';
    return '<div class="howto">' +
      '<div class="ht-hero"><div class="ht-brand">' + LOGO + ' HABITATS</div><h1>Como jogar</h1><p>Um jogo aconchegante de estratégia na natureza.</p></div>' +
      '<section class="ht"><h2><i>1</i>Conjunto de terrenos</h2><div class="ht-one"><p>No seu turno, pegue <b>um</b> dos cinco conjuntos de três peças e coloque as três no seu tabuleiro, na ordem que quiser. O conjunto é reposto só no fim do turno.</p>' +
        '<div class="ht-groups"><small>os 5 conjuntos (escolha um)</small>' + groups.map((g, i) => '<div class="' + (i === 0 ? 'pick' : '') + '">' + g.map(t => tokenSVG(t)).join('') + '</div>').join('') + '</div><span class="ht-arrow">➜</span><div class="ht-board">' + exBoard + '</div></div></section>' +
      '<div class="ht-grid"><section class="ht"><h2><i>2</i>Empilhamento</h2>' +
        item('<b>Água e campo:</b> sempre 1 nível, nada por cima.', cap(scene([[0, 0, ['blue']]]), '1') + cap(scene([[0, 0, ['yellow']]]), '1')) +
        item('<b>Montanha:</b> rocha sobre rocha, até 3 níveis.', [1, 2, 3].map(h => cap(scene([[0, 0, T(h, 'gray')]]), h)).join('')) +
        item('<b>Árvore:</b> copa sozinha, ou sobre 1 ou 2 troncos. Tronco sem copa não é árvore.', [1, 2, 3].map(h => cap(scene([[0, 0, tree(h)]]), h)).join('')) +
        item('<b>Construção:</b> vermelha sobre tronco, rocha ou outra vermelha (2 níveis). A vermelha sozinha é só uma obra e não conta.', cap(scene([[0, 0, ['red']]]), 'obra', no) + cap(scene([[0, 0, ['brown', 'red']]]), '', ok) + cap(scene([[0, 0, ['gray', 'red']]]), '', ok)) +
        item('<b>Nada</b> sobre um animal.', cap(scene([[0, 0, ['yellow'], 'raposa']]), '', no)) +
      '</section><div class="ht-col"><section class="ht"><h2><i>3</i>Cartas de animais</h2><p>Uma vez por turno, adquira uma carta do mercado (até 4 incompletas). O diagrama mostra o habitat; a casa com borda âmbar e a patinha 🐾 é onde o animal fica.</p>' +
        '<div class="ht-card">' + animalCardHTML(card, 1) + '<p>A trilha azul tem um cubo por animal. Cada animal assentado tira o cubo de baixo e revela o valor; vale o maior número revelado (aqui, ' + card.points[1] + ' pontos).</p></div>' +
        '<div class="ht-rots">' + [0, 1, 2].map((n, i) => (i ? '<span>↻</span>' : '') + diagram(card, n)).join('') + '<small>vale girado em qualquer direção · virar (espelhar) não vale</small></div></section>' +
        '<section class="ht"><h2><i>4</i>Assentar</h2><div class="ht-one"><p>Clique na carta ativa: as casas onde o animal pode ficar ganham contorno âmbar. Aponte para ver o padrão e clique para assentar. Pode ser antes, entre ou depois das peças, e o animal fica para sempre.</p>' +
        '<div class="ht-board sm">' + scene([[0, 0, ['yellow'], 'raposa'], [1, 0, tree(2)], [1, 1, ['yellow']], [2, 0, tree(2)], [0, 1, ['blue']], [-1, 1, ['blue']]], { anchors: new Map([['1,1', {}]]) }) + '</div></div></section></div></div>' +
      '<section class="ht"><h2><i>5</i>Pontuação</h2><p>Some no fim do jogo (a carta de pontuação fica sempre na esquerda da tela, com a sua conta):</p><div class="ht-score">' + scoreRows(null) + '</div></section>' +
      '<section class="ht fim"><h2><i>🏁</i>Fim</h2><p>Quando a bolsa não consegue repor um conjunto, ou alguém termina o turno com 2 espaços vazios ou menos, a rodada é completada e o jogo acaba. Empate: mais animais assentados; persistindo, vitória compartilhada.</p></section>' +
      '<p class="note">Protótipo: o contorno do tabuleiro (' + H.MASK.length + ' espaços) e o catálogo de ' + H.CARDS.length + ' animais são originais deste jogo, não dados oficiais.</p></div>';
  }

  // ---------- Diálogos ----------
  function renderOverlay() {
    let o = document.getElementById('ov');
    if (!ui.overlay) { if (o) o.remove(); return; }
    if (!o) { o = document.createElement('div'); o.id = 'ov'; document.body.appendChild(o); }
    o.innerHTML = `<div class="overlay" role="dialog" aria-modal="true"><div class="dialog${ui.overlay === 'rules' ? ' wide' : ''}">${overlayHTML()}</div></div>`;
  }
  function overlayHTML() {
    const X = '<button class="x" data-close aria-label="Fechar">✕</button>';
    if (ui.overlay === 'rules') return X + howtoHTML();
    if (ui.overlay === 'settings') return X + `<h1>Configurações</h1>
      ${[['schematic', 'Visão esquemática (símbolo + altura nas células)'], ['contrast', 'Alto contraste'], ['reduced', 'Reduzir animações'], ['warnHabitat', 'Avisar quando houver habitat disponível ao finalizar']].map(([k, n]) => `<div class="setting"><span>${n}</span><button class="btn ${prefs[k] ? '' : 'ghost'}" data-set="${k}">${prefs[k] ? 'Ligado' : 'Desligado'}</button></div>`).join('')}
      <div class="setting"><span>Escala da interface</span><select data-set="scale" onchange="this.click()">${[0.85, 1, 1.15].map(v => `<option value="${v}" ${prefs.scale === v ? 'selected' : ''}>${Math.round(v * 100)}%</option>`).join('')}</select></div>
      ${S && ui.screen === 'game' ? `<div class="row"><button class="btn ghost" data-overlay="log">Histórico</button>${NET ? '<button class="btn ghost" data-cmd="leave">Sair da sala</button>' : '<button class="btn ghost" data-cmd="menu">Sair para o menu (partida salva)</button>'}</div>` : ''}`;
    if (ui.overlay === 'log') return X + `<h1>Histórico</h1><ol class="loglist" reversed>${S.eventLog.slice().reverse().map(e => `<li>R${e.round} · ${esc(e.text)}</li>`).join('')}</ol>`;
    if (ui.overlay === 'done') return X + `<h1>Cartas concluídas</h1><div class="done-grid">${me().completed.map(oc => animalCardHTML(H.getCard(oc.cardId), oc.placed, { cls: 'big' })).join('')}</div>`;
    if (ui.overlay === 'results') {
      const rows = H.results(S), winners = rows.filter(r => r.winner);
      const reason = S.endTrigger ? (S.endTrigger.reason === 'bag' ? 'a bolsa não conseguiu repor um conjunto' : `${esc(S.endTrigger.by)} ficou com 2 ou menos espaços vazios`) : '';
      return `<h1>${winners.length > 1 ? 'Vitória compartilhada: ' + winners.map(w => esc(w.name)).join(' e ') : 'Vitória de ' + esc(winners[0].name)}</h1>
        <p class="note">Última rodada disparada porque ${reason}. Desempate: animais assentados.</p>
        <table><tr><th>Jogador</th>${CAT.map(c => `<th>${c[1]}</th>`).join('')}<th>Total</th><th>Animais assentados</th></tr>
        ${rows.map((r, i) => `<tr class="${r.winner ? 'win' : ''}"><td>${i + 1}º ${esc(r.name)}</td>${CAT.map(c => `<td>${r.score[c[0]]}</td>`).join('')}<td><b>${r.score.total}</b></td><td>${r.settled}</td></tr>`).join('')}</table>
        <div class="finals">${rows.map(r => `<figure>${boardSVG(S.players.find(p => p.id === r.id), {})}<figcaption>${esc(r.name)}</figcaption></figure>`).join('')}</div>
        <div class="row">${NET ? (NET.id && ROOM && ROOM.host === NET.id ? '<button class="btn" data-cmd="netlobby">Nova partida na sala</button>' : '<span class="note">O organizador pode começar outra partida.</span>') + '<button class="btn ghost" data-cmd="leave">Sair da sala</button>' : '<button class="btn" data-cmd="again">Jogar novamente</button>'}<button class="btn ghost" data-close>Ver tabuleiros</button></div>`;
    }
    return X;
  }

  render();
})();
