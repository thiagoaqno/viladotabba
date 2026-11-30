/* Habitats — miniaturas low poly originais, geradas em SVG (sprites vetoriais transparentes).
   Coordenadas locais: pés em y=0, olhando para a direita, ~40 de largura e até ~36 de altura.
   A visão de um animal é derivada só do cardId do ocupante — não existe estado paralelo. */
(function (root) {
  'use strict';
  const f = n => +n.toFixed(2);
  const P = (a, fill, extra = '') => `<polygon points="${a.map(p => f(p[0]) + ',' + f(p[1])).join(' ')}" fill="${fill}" ${extra}/>`;
  const C = (x, y, r, fill) => `<circle cx="${f(x)}" cy="${f(y)}" r="${r}" fill="${fill}"/>`;
  const EYE = '#1d1a18';

  function quad(o) {
    const L = o.len ?? 22, H = o.h ?? 10, g = o.leg ?? 8, x0 = -L / 2, x1 = L / 2, yb = -g, yt = -g - H;
    const c = o.c, d = o.d, l = o.l || c;
    let s = '';
    if (o.tail === 'bushy') s += P([[x0 + 1, yt + 2], [x0 - 7, yt - 3], [x0 - 11, yt + 4], [x0 - 4, yt + 7]], c) + (o.tip ? P([[x0 - 8, yt - 2.5], [x0 - 11, yt + 4], [x0 - 9, yt + 2]], o.tip) : '');
    if (o.tail === 'short') s += P([[x0 + 1, yt + 1], [x0 - 3, yt - 2], [x0 - 2, yt + 3]], o.tailc || c);
    if (o.tail === 'long') s += P([[x0 + 1, yt + 2], [x0 - 12, yt + H * 0.9], [x0 - 11, yt + H * 0.9 + 2], [x0 + 1, yt + 5]], o.tailc || d);
    if (o.tail === 'flat') s += P([[x0 + 1, yb - 3], [x0 - 9, yb - 2], [x0 - 10, yb + 1.5], [x0 + 1, yb]], o.tailc || '#4b3626');
    if (o.tail === 'curl') s += P([[x0 + 2, yt + 3], [x0 - 6, yt - 1], [x0 - 9, yt - 11], [x0 - 4, yt - 19], [x0 + 2, yt - 15], [x0 - 2, yt - 10], [x0 + 1, yt - 3]], c) + P([[x0 - 9, yt - 11], [x0 - 4, yt - 19], [x0 + 2, yt - 15]], o.hi || l);
    // pernas de trás (sombra)
    s += P([[x0 + 5, yb - 1], [x0 + 8, yb - 1], [x0 + 7.5, 0], [x0 + 5.5, 0]], d) + P([[x1 - 5, yb - 1], [x1 - 2, yb - 1], [x1 - 2.5, 0], [x1 - 4.5, 0]], d);
    // corpo facetado
    s += P([[x0, yt + 3], [x0 + 4, yt], [x1 - 3, yt], [x1, yt + 3], [x1, yb], [x0 + 1, yb]], c);
    s += P([[x0 + 4, yt], [x1 - 3, yt], [x1 - 1, yt + 3], [x0 + 1, yt + 4]], o.hi || '#ffffff', 'opacity=".22"');
    s += P([[x0 + 2, yb - H * 0.35], [x1 - 1, yb - H * 0.35], [x1, yb], [x0 + 1, yb]], l);
    s += P([[x0, yt + 3], [x0 + 3, yt + 3], [x0 + 2, yb], [x0 + 1, yb]], d, 'opacity=".5"');
    if (o.mane) s += P([[x1 - 8, yt], [x1 - 6, yt - 3], [x1 - 4, yt - 1], [x1 - 2, yt - 3], [x1, yt + 1]], o.mane);
    for (const [sx, sy] of o.spots || []) s += C(x0 + L * sx, yt + H * sy, 1.1, o.spotc || d);
    // pernas da frente
    s += P([[x0 + 2, yb - 1], [x0 + 5, yb - 1], [x0 + 4.5, 0], [x0 + 2.5, 0]], c) + P([[x1 - 8, yb - 1], [x1 - 5, yb - 1], [x1 - 5.5, 0], [x1 - 7.5, 0]], c);
    // pescoço e cabeça
    const hx = x1 + 2 + (o.hx || 0), hy = yt - (o.neck ?? 4), sn = o.snout ?? 4;
    s += P([[x1 - 6, yt + 1], [hx - 3, hy - 1], [hx + 1, hy + 5], [x1, yt + H * 0.6]], c);
    if (o.ears === 'point') s += P([[hx - 4, hy - 1], [hx - 3, hy - 8], [hx, hy - 2.5]], o.earc || d) + (o.tuft ? `<path d="M${f(hx - 3)} ${f(hy - 8)} l0 -3" stroke="#222" stroke-width="1"/>` : '');
    if (o.ears === 'round') s += C(hx - 2, hy - 2.5, 2.6, o.earc || d);
    if (o.horns === 'antler') s += `<path d="M${f(hx - 2)} ${f(hy - 2)} l-2 -7 l-4 -3 M${f(hx - 4)} ${f(hy - 9)} l2 -5 M${f(hx - 3)} ${f(hy - 6)} l3 -2 M${f(hx)} ${f(hy - 2)} l2 -6 l3 -2 M${f(hx + 2)} ${f(hy - 8)} l0 -4" stroke="#e7d9bc" stroke-width="1.4" fill="none" stroke-linecap="round"/>`;
    if (o.horns === 'curve') s += `<path d="M${f(hx - 1)} ${f(hy - 2)} q-3 -9 -10 -5" stroke="#cbbd9f" stroke-width="2.2" fill="none" stroke-linecap="round"/>`;
    s += P([[hx - 4, hy + 5], [hx - 4, hy - 2], [hx + 2, hy - 3.5], [hx + 4 + sn, hy + 1.5], [hx + 3 + sn, hy + 4], [hx + 1, hy + 6]], c);
    s += P([[hx + 2, hy + 2], [hx + 4 + sn, hy + 1.5], [hx + 3 + sn, hy + 4], [hx + 1, hy + 6]], o.muz || l);
    if (o.beard) s += P([[hx, hy + 5], [hx + 3, hy + 5], [hx + 1, hy + 10]], o.beard);
    if (o.tusk) s += P([[hx + 2 + sn, hy + 3.5], [hx + 4 + sn, hy + 1], [hx + 3 + sn, hy + 4]], '#f6f1e3');
    if (o.teeth) s += `<rect x="${f(hx + 2 + sn)}" y="${f(hy + 3.8)}" width="1.6" height="1.8" fill="#f4e7c2"/>`;
    s += C(hx + 4 + sn, hy + 1.8, 1.1, '#2a2522') + C(hx + 1.5, hy, 1, EYE);
    return s;
  }

  function bird(o) {
    const g = o.leg ?? 6, by = -g;
    let s = '';
    if (g > 0) s += `<path d="M-1 ${by} L-2 0 M3 ${by} L3 0" stroke="${o.legc || '#c9a04a'}" stroke-width="1.4"/>`;
    s += P(o.fork ? [[-7, by - 6], [-18, by - 1], [-12, by - 5], [-18, by - 8]] : [[-7, by - 6], [-15, by - 3], [-13, by - 1], [-6, by - 3]], o.d);
    s += P([[-9, by - 6], [-3, by - 12], [6, by - 11], [10, by - 6], [5, by - 1], [-4, by - 1]], o.c);
    s += P([[-4, by - 1], [5, by - 1], [10, by - 6], [2, by - 5]], o.l);
    s += P([[-8, by - 7], [-2, by - 11], [5, by - 9], [1, by - 5]], o.d);
    const nk = o.neck ?? 2, hx = 8, hy = by - 13 - nk;
    if (nk > 3) s += P([[4, by - 10], [hx - 2, hy + 2], [hx + 2, hy + 3], [9, by - 7]], o.nc || o.c);
    s += P([[hx - 4, hy + 3], [hx - 3, hy - 2], [hx + 2, hy - 4], [hx + 5, hy], [hx + 3, hy + 4]], o.hc || o.c);
    if (o.crest) s += P([[hx - 3, hy - 2], [hx - 8, hy - 3], [hx - 1, hy - 4]], o.crest);
    s += P([[hx + 4, hy - 1.2], [hx + 5 + o.beak, hy + (o.hook ? 2 : 0.5)], [hx + 4, hy + 1.8]], o.bk);
    if (o.throat) s += P([[hx - 1, hy + 2], [hx + 3, hy + 3], [hx, hy + 6]], o.throat);
    s += C(hx + 1.5, hy - 0.5, 1, EYE);
    return s;
  }

  const custom = {
    coruja: () =>
      P([[-7, 0], [-9, -10], [-7, -21], [7, -21], [9, -10], [7, 0]], '#8a6a48') +
      P([[-5, -1], [-6, -10], [0, -14], [6, -10], [5, -1]], '#cdb48d') +
      P([[-9, -10], [-7, -19], [-4, -6]], '#6b5036') + P([[9, -10], [7, -19], [4, -6]], '#6b5036') +
      P([[-6, -20], [-8, -27], [-3, -21]], '#6b5036') + P([[6, -20], [8, -27], [3, -21]], '#6b5036') +
      P([[-6, -19], [0, -21], [6, -19], [5, -13], [0, -12], [-5, -13]], '#e3d2b2') +
      C(-2.6, -16.5, 2.2, '#f2c443') + C(2.6, -16.5, 2.2, '#f2c443') + C(-2.6, -16.5, 1.1, EYE) + C(2.6, -16.5, 1.1, EYE) +
      P([[-1, -14.5], [1, -14.5], [0, -12]], '#7a5a2a') +
      `<path d="M-3 0 l0 1.5 M3 0 l0 1.5" stroke="#d29d3b" stroke-width="1.4"/>`,
    sapo: () =>
      P([[-11, 0], [-13, -4], [-7, -7], [-4, -2]], '#3f7a36') +
      P([[-10, -1], [-9, -9], [0, -13], [9, -10], [12, -4], [8, 0]], '#5e9e48') +
      P([[-9, -9], [0, -13], [9, -10], [2, -8]], '#7dbb5f') + P([[-2, 0], [8, 0], [12, -4], [4, -3]], '#d9dc9a') +
      C(3, -12, 2.6, '#7dbb5f') + C(8, -11, 2.6, '#7dbb5f') + C(3.4, -12.6, 1.2, EYE) + C(8.4, -11.6, 1.2, EYE) +
      P([[5, 0], [7, -4], [10, 0]], '#4c8a3c'),
    tartaruga: () =>
      P([[10, -3], [15, -7], [18, -5], [16, -2], [11, -1]], '#8b9a5a') + C(16, -5.6, 0.9, EYE) +
      P([[-10, 0], [-12, -3], [-6, -2]], '#7c8a4d') + P([[-7, 0], [-5, -3], [-3, 0]], '#7c8a4d') + P([[5, 0], [7, -3], [9, 0]], '#7c8a4d') +
      P([[-12, -2], [-9, -10], [-2, -14], [6, -13], [11, -8], [12, -2]], '#6f7d3d') +
      P([[-9, -10], [-2, -14], [6, -13], [1, -8], [-5, -7]], '#8d9c52') + P([[1, -8], [6, -13], [11, -8], [6, -4]], '#7a8946') +
      P([[-12, -2], [12, -2], [11, 0], [-11, 0]], '#c8b277'),
    salamandra: () =>
      `<path d="M-8 -3 q-8 -1 -12 3 q5 -3 11 0" fill="#26221f"/>` +
      P([[-10, -1], [-8, -5], [4, -6], [10, -5], [15, -3], [12, -1], [3, -1]], '#2b2723') +
      P([[-6, -1], [-8, 1], [-4, 0]], '#2b2723') + P([[6, -1], [8, 1], [9, -1]], '#2b2723') +
      C(-5, -4, 1.3, '#f1c232') + C(0, -4.6, 1.4, '#f1c232') + C(5, -4.2, 1.2, '#f1c232') + C(11, -4, 1, '#f1c232') + C(-13, -1.4, 0.9, '#f1c232') +
      C(13, -4, 0.8, '#ddd'),
    borboleta: () =>
      P([[0, -9], [-12, -22], [-15, -15], [-9, -10]], '#e48a2f') + P([[0, -9], [-10, -6], [-12, -1], [-4, -4]], '#d8742a') +
      P([[0, -9], [9, -23], [13, -18], [5, -11]], '#f0a246') + P([[0, -9], [8, -6], [9, -2], [3, -5]], '#e48a2f') +
      `<path d="M-12 -22 L-15 -15 M9 -23 L13 -18" stroke="#2d2320" stroke-width="1.6"/>` +
      C(-11, -17, 1.2, '#fff') + C(10, -19, 1.1, '#fff') +
      `<path d="M0 -14 L0 -3 M0 -14 l-2 -4 M0 -14 l2 -4" stroke="#2d2320" stroke-width="1.4" fill="none"/>` +
      `<path d="M0 -3 L0 0" stroke="#7a6a52" stroke-width="1"/>`,
    morcego: () =>
      P([[0, -10], [-16, -16], [-14, -10], [-11, -12], [-9, -6], [-6, -9], [-2, -4]], '#4a4150') +
      P([[0, -10], [16, -16], [14, -10], [11, -12], [9, -6], [6, -9], [2, -4]], '#5b5163') +
      P([[-3, -2], [-3, -12], [3, -12], [3, -2]], '#6a5a4c') +
      P([[-3, -12], [-3, -16], [-1, -13]], '#6a5a4c') + P([[3, -12], [3, -16], [1, -13]], '#6a5a4c') +
      C(-1.2, -10.5, 0.8, '#f0e6c8') + C(1.2, -10.5, 0.8, '#f0e6c8') +
      `<path d="M-1 -2 L-1 0 M1 -2 L1 0" stroke="#3a3232" stroke-width="1"/>`,
    ourico: () => {
      const spikes = [];
      for (let i = 0; i <= 10; i++) { const a = Math.PI * (1 - i / 10); const r = i % 2 ? 13 : 10; spikes.push([-2 + Math.cos(a) * r, -1 - Math.sin(a) * r * 0.85]); }
      return P(spikes, '#6b5240') + P([[-10, -2], [-4, -9], [3, -9], [1, -2]], '#8a6c55', 'opacity=".8"') +
        P([[6, -1], [7, -7], [12, -4], [15, -2], [12, 0]], '#d8c2a2') + C(15, -2, 1, '#2a2522') + C(10, -4.5, 0.9, EYE) +
        `<path d="M-6 0 l0 1 M4 0 l0 1" stroke="#7d6450" stroke-width="1.5"/>`;
    },
    coelho: () =>
      C(-9, -6, 2.6, '#fbf7ef') +
      P([[-9, 0], [-10, -7], [-5, -13], [3, -12], [6, -5], [5, 0]], '#b39579') +
      P([[-5, -13], [3, -12], [1, -8], [-6, -8]], '#c9ae92') + P([[-6, 0], [4, 0], [5, -3], [-5, -3]], '#e8dccb') +
      P([[2, -11], [3, -26], [6, -24], [5, -12]], '#a8896c') + P([[4, -11], [7, -24], [9, -22], [7, -11]], '#b39579') +
      P([[3.5, -22], [4.5, -13], [5, -23]], '#e6b9ad') +
      P([[1, -10], [3, -15], [9, -14], [12, -10], [9, -7], [3, -7]], '#b39579') + C(12, -10, 0.9, '#c97a7a') + C(7, -12, 1, EYE),
  };

  const SPECIES = {
    raposa: { draw: () => quad({ len: 20, h: 8, leg: 7, c: '#df7a2e', d: '#a9531c', l: '#f6ead8', earc: '#3b2a20', ears: 'point', tail: 'bushy', tip: '#fbf4e8', snout: 5, muz: '#fbf4e8' }), bg: 'field' },
    garca: { draw: () => bird({ leg: 13, neck: 9, c: '#f1f1ee', d: '#b9c0c6', l: '#ffffff', bk: '#e2b73c', beak: 9, legc: '#c9a04a', crest: '#3a3f45' }), bg: 'water' },
    lobo: { draw: () => quad({ len: 22, h: 10, leg: 9, c: '#8c9198', d: '#5d636b', l: '#dfe1e3', ears: 'point', tail: 'bushy', snout: 5, mane: '#a7acb2' }), bg: 'mountain' },
    lince: { draw: () => quad({ len: 20, h: 9, leg: 8, c: '#c99b62', d: '#8f6b43', l: '#efe1c6', ears: 'point', tuft: 1, tail: 'short', tailc: '#2b2420', snout: 3, spots: [[0.3, 0.4], [0.5, 0.3], [0.7, 0.5], [0.4, 0.6]], spotc: '#7a5634' }), bg: 'tree' },
    martim: { draw: () => bird({ leg: 2, c: '#2f86c4', d: '#1f5f93', l: '#e58a3a', hc: '#2a7cba', bk: '#24282c', beak: 7, legc: '#d9553a', throat: '#f4efe4' }), bg: 'water' },
    urso: { draw: () => quad({ len: 24, h: 13, leg: 7, c: '#6b4a33', d: '#4a3222', l: '#7d5a40', ears: 'round', tail: 'short', snout: 4, muz: '#a07c5d', neck: 2 }), bg: 'mountain' },
    coelho: { draw: custom.coelho, bg: 'field' },
    coruja: { draw: custom.coruja, bg: 'tree' },
    sapo: { draw: custom.sapo, bg: 'water' },
    castor: { draw: () => quad({ len: 18, h: 10, leg: 3, c: '#7a5233', d: '#563825', l: '#94694a', ears: 'round', tail: 'flat', snout: 3, muz: '#9a7a5e', teeth: 1, neck: 1 }), bg: 'water' },
    cabra: { draw: () => quad({ len: 18, h: 9, leg: 9, c: '#ece6da', d: '#bdb3a2', l: '#f8f5ee', ears: 'point', horns: 'curve', beard: '#d8d0c0', tail: 'short', snout: 4 }), bg: 'mountain' },
    aguia: { draw: () => bird({ leg: 3, c: '#6b4a2e', d: '#4b331f', l: '#7a5634', hc: '#f4f1ea', nc: '#f4f1ea', bk: '#e3b23c', beak: 3, hook: 1, legc: '#e3b23c' }), bg: 'mountain' },
    ourico: { draw: custom.ourico, bg: 'tree' },
    esquilo: { draw: () => quad({ len: 12, h: 7, leg: 4, c: '#c2602f', d: '#8e4220', l: '#f1dcc0', hi: '#e08a55', ears: 'point', tuft: 1, tail: 'curl', snout: 2, neck: 2 }), bg: 'tree' },
    cervo: { draw: () => quad({ len: 20, h: 9, leg: 11, neck: 9, c: '#a8743f', d: '#7a5129', l: '#e9d6b4', ears: 'point', horns: 'antler', tail: 'short', tailc: '#f3ead9', snout: 4, spots: [[0.35, 0.3], [0.55, 0.25]], spotc: '#f0e0c2' }), bg: 'field' },
    pato: { draw: () => bird({ leg: 0, c: '#9a8a73', d: '#6f6252', l: '#cbbca2', hc: '#2e7a4f', bk: '#e7a23a', beak: 4, throat: '#f4f1ea' }), bg: 'water' },
    andorinha: { draw: () => bird({ leg: 2, c: '#24345e', d: '#18223f', l: '#f2ece0', hc: '#24345e', throat: '#c2432f', bk: '#222', beak: 2, fork: 1, legc: '#3a3a3a' }), bg: 'building' },
    gato: { draw: () => quad({ len: 18, h: 8, leg: 7, c: '#d6a65a', d: '#94713a', l: '#f2e6cc', ears: 'point', tail: 'long', tailc: '#b8893f', snout: 2, spots: [[0.25, 0.3], [0.45, 0.45], [0.65, 0.3], [0.8, 0.55], [0.35, 0.65]], spotc: '#4a3420' }), bg: 'building' },
    morcego: { draw: custom.morcego, bg: 'building' },
    lontra: { draw: () => quad({ len: 24, h: 7, leg: 4, c: '#6e4e36', d: '#4d3524', l: '#c9ab8a', ears: 'round', tail: 'long', tailc: '#5b412c', snout: 3, muz: '#d8c2a6', neck: 2 }), bg: 'water' },
    tartaruga: { draw: custom.tartaruga, bg: 'water' },
    borboleta: { draw: custom.borboleta, bg: 'field' },
    salamandra: { draw: custom.salamandra, bg: 'tree' },
    javali: { draw: () => quad({ len: 22, h: 11, leg: 6, c: '#5a4a3e', d: '#3d3129', l: '#6d5b4d', ears: 'point', tail: 'short', snout: 5, muz: '#8a6d5c', tusk: 1, mane: '#3a2e26' }), bg: 'tree' },
  };

  const BG = { field: ['#f6e7b6', '#d9e7b9'], water: ['#cfe7f1', '#e3efd9'], mountain: ['#dde2e6', '#e6ecd9'], tree: ['#d6e8cc', '#eef1d8'], building: ['#f2ddd2', '#ece9d6'] };
  const VB = '-22 -34 44 38';

  function miniature(id) { const s = SPECIES[id]; return s ? s.draw() : C(0, -8, 8, '#E69A3E'); }
  // Retrato da carta: miniatura sobre um pequeno diorama.
  function portrait(id) {
    const bg = BG[(SPECIES[id] || {}).bg] || BG.tree, gid = 'pg-' + id;
    return `<svg viewBox="-24 -36 48 44" aria-hidden="true"><defs><linearGradient id="${gid}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${bg[0]}"/><stop offset="1" stop-color="${bg[1]}"/></linearGradient></defs>` +
      `<rect x="-24" y="-36" width="48" height="44" rx="6" fill="url(#${gid})"/>` +
      `<ellipse cx="0" cy="1" rx="17" ry="3.5" fill="#000" opacity=".12"/><g>${miniature(id)}</g></svg>`;
  }
  function silhouette(id, faded) { return `<svg viewBox="${VB}" aria-hidden="true" class="${faded ? 'faded' : ''}">${miniature(id)}</svg>`; }

  root.Animals = { SPECIES, miniature, portrait, silhouette, VB };
})(typeof window !== 'undefined' ? window : globalThis);
