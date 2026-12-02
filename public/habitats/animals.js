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
    tucano: () =>
      '<path d="M-1 -2 L-2 0 M3 -2 L3 0" stroke="#3a3a3a" stroke-width="1.4"/>' +
      P([[-6, -5], [-14, 0], [-12, 2], [-5, -2]], '#141416') +
      P([[-8, -6], [-4, -16], [4, -17], [7, -10], [4, -2], [-4, -2]], '#1e1e22') +
      P([[-7, -7], [-3, -14], [2, -12], [-2, -4]], '#2c2c33') +
      P([[2, -15], [7, -15], [7, -9], [3, -8]], '#f3ead0') +
      P([[4, -20], [1, -16], [5, -14], [8, -16]], '#1e1e22') +
      P([[6, -18], [20, -15], [17, -12], [6, -13]], '#f08a1c') + P([[6, -15.5], [17, -12], [6, -13]], '#e2561f') + P([[18, -14.6], [20, -15], [17.5, -12.5]], '#1b1b1b') +
      C(5, -16.5, 1.4, '#3fa0d6') + C(5, -16.5, .8, '#111') +
      P([[-1, -2], [3, -2], [2, 0]], '#d94b38'),
    tatu: () => {
      let s = P([[8, -2], [15, -4], [16, -2], [9, 0]], '#9a8676') + C(11.5, -3.6, .8, '#222') + P([[9, -5], [10, -8], [11, -5]], '#9a8676');
      s += P([[-13, 0], [-15, -1], [-12, -3]], '#8c7868');
      s += P([[-12, 0], [-11, -7], [-5, -11], [3, -11], [9, -7], [10, 0]], '#8c7868');
      for (let i = 0; i < 5; i++) { const x = -7 + i * 3.6; s += '<path d="M' + x + ' -10.5 L' + (x - 1.6) + ' 0" stroke="#6c5a4c" stroke-width="1.1"/>'; }
      s += P([[-11, -7], [-5, -11], [3, -11], [-1, -7]], '#b09c8a', 'opacity=".55"');
      s += P([[-8, 0], [-7, 2], [-5, 0]], '#7a6858') + P([[4, 0], [5, 2], [7, 0]], '#7a6858');
      return s;
    },
    vagalume: () =>
      '<circle cx="-7" cy="-8" r="7" fill="#f6e46a" opacity=".35"/>' + C(-7, -8, 3.6, '#f7e35c') +
      P([[-5, -11], [2, -12], [8, -9], [6, -5], [-4, -5]], '#3b2a20') +
      P([[-3, -12], [5, -15], [7, -11]], '#c8d2d6', 'opacity=".8"') + P([[-4, -11], [1, -16], [4, -12]], '#e3e9eb', 'opacity=".8"') +
      C(9, -8, 2.6, '#d8482e') + C(10, -9, .7, '#111') +
      '<path d="M10 -10 l3 -4 M9 -10 l1 -5 M-2 -5 l-1 4 M2 -5 l0 4 M5 -5 l1 4" stroke="#2a1d16" stroke-width=".9" fill="none"/>',
    jacare: () =>
      P([[-20, -1], [-11, -4], [-9, -1]], '#4b5f37') +
      P([[-11, -1], [-9, -6], [6, -7], [9, -5], [21, -4], [21, -2], [9, -1]], '#5c7342') +
      P([[-9, -6], [6, -7], [9, -5], [-5, -4]], '#71894f') +
      [-6, -2, 2, 6].map(x => P([[x, -6.5], [x + 1.5, -9], [x + 3, -6.8]], '#3f5230')).join('') +
      P([[9, -4], [21, -3], [21, -2], [9, -1]], '#d7d2a2', 'opacity=".55"') +
      C(10.5, -7, 1.6, '#71894f') + C(11, -7.4, .8, '#e6c34a') +
      P([[-7, -1], [-9, 1], [-5, 0]], '#4b5f37') + P([[4, -1], [3, 1], [6, 0]], '#4b5f37'),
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

  // Espécies do catálogo de Harmonies que não existiam no protótipo.
  // As silhuetas são vetoriais, como as demais, e servem ao tabuleiro e às cartas.
  const novos = {
    arraia: () =>
      P([[-1, -3], [-19, -11], [-12, -17], [0, -20], [12, -17], [19, -11], [1, -3]], '#738d9d') +
      P([[-19, -11], [0, -20], [0, -9]], '#9db5bd') + P([[0, -20], [19, -11], [0, -9]], '#597384') +
      '<path d="M0 -4 Q-1 0 -8 2" fill="none" stroke="#526d79" stroke-width="1.7" stroke-linecap="round"/>' +
      C(-4, -15, 1, EYE) + C(4, -15, 1, EYE),
    flamingo: () =>
      '<path d="M-3 -10 L-4 0 M1 -10 L4 -4 L2 0" fill="none" stroke="#bd6571" stroke-width="1.4"/>' +
      P([[-12, -15], [-8, -21], [2, -22], [8, -18], [4, -11], [-5, -10]], '#e995a2') +
      P([[-9, -17], [-2, -21], [4, -18], [-3, -14]], '#c96d80') +
      '<path d="M5 -18 Q12 -20 9 -26 Q7 -31 11 -32 Q15 -33 16 -29" fill="none" stroke="#e995a2" stroke-width="3" stroke-linecap="round"/>' +
      P([[15, -30], [20, -28], [18, -25], [15, -27]], '#eeb5ac') + P([[19, -28], [20, -28], [18, -25], [17, -26]], '#38343b') + C(13.5, -29.6, .8, EYE),
    lagarto: () =>
      '<path d="M-8 -4 Q-16 -5 -20 0 Q-14 -2 -8 -1" fill="#67834a"/>' +
      P([[-10, -2], [-8, -7], [3, -8], [10, -6], [16, -4], [13, -2], [4, -2]], '#769c52') +
      P([[-8, -7], [3, -8], [10, -6], [1, -5]], '#a3bd73') +
      P([[-6, -2], [-9, 1], [-4, 0]], '#597b40') + P([[6, -2], [9, 1], [10, -2]], '#597b40') +
      C(12, -5, .9, EYE) + '<path d="M-5 -5 l1 1 M0 -6 l1 1 M5 -5 l1 1" stroke="#4f7139" stroke-width="1"/>',
    pavao: () =>
      P([[-4, -4], [-19, -12], [-18, -24], [-11, -31], [-3, -33], [5, -30], [10, -23], [8, -13]], '#2e8279') +
      P([[-4, -4], [-16, -19], [-11, -31], [-3, -33], [2, -29]], '#3da194') +
      [[-15,-22],[-10,-27],[-3,-29],[4,-26],[7,-20],[-9,-19],[-2,-22],[3,-18]].map(([x,y]) => C(x,y,2.3,'#c6ae57') + C(x,y,1.3,'#305284')).join('') +
      P([[-6, -3], [-5, -12], [1, -16], [7, -13], [8, -7], [3, -3]], '#315e9c') +
      P([[4, -12], [6, -22], [10, -23], [11, -20], [8, -11]], '#356baa') +
      P([[10, -22], [16, -20], [11, -19]], '#d3a84a') + C(9, -21.5, .8, EYE) +
      '<path d="M7 -23 l-1 -4 M8 -23 l2 -5 M-1 -3 l-1 3 M4 -3 l1 3" fill="none" stroke="#6a5940" stroke-width="1.2"/>',
    abelha: () =>
      P([[-3, -14], [-10, -22], [-4, -24], [1, -17]], '#c8e3e8', 'opacity=".9"') +
      P([[1, -15], [5, -24], [11, -21], [6, -14]], '#e0f0ec', 'opacity=".9"') +
      P([[-13, -10], [-10, -16], [-3, -18], [5, -16], [9, -11], [5, -6], [-4, -5], [-10, -6]], '#e8bb3e') +
      P([[-8, -16], [-5, -17.5], [-3, -5.5], [-7, -6]], '#453630') + P([[1, -17], [4, -16], [5, -6], [1, -5.5]], '#453630') +
      P([[-13, -10], [-17, -8], [-13, -7]], '#453630') + C(9, -12, 4, '#493a31') + C(10.5, -13, .8, '#f3e6ca') +
      '<path d="M8 -15 l-1 -4 M10 -15 l2 -4 M-6 -5 l-1 4 M0 -5 l0 4 M5 -6 l2 4" fill="none" stroke="#493a31" stroke-width="1"/>',
    coala: () =>
      P([[-9, 0], [-10, -12], [-4, -17], [4, -16], [8, -9], [7, 0]], '#89999b') +
      P([[-5, -14], [2, -16], [4, -8], [-3, -5]], '#b4bfc0') + C(-6, -20, 5, '#76888b') + C(8, -20, 5, '#76888b') +
      C(-6, -20, 3, '#d5c2bd') + C(8, -20, 3, '#d5c2bd') +
      P([[-7, -21], [-4, -26], [5, -26], [9, -21], [6, -15], [-3, -15]], '#a6b4b5') +
      '<ellipse cx="1.5" cy="-19" rx="2.4" ry="3.6" fill="#343d40"/>' + C(-3, -21, .9, EYE) + C(6, -21, .9, EYE) +
      P([[-9, -8], [-13, -3], [-10, -2], [-5, -6]], '#76888b') + P([[6, -8], [11, -3], [8, -2], [3, -6]], '#76888b'),
    pinguim: () =>
      P([[-6, -2], [-9, -11], [-7, -24], [-3, -29], [4, -28], [8, -22], [9, -8], [6, -2]], '#273c47') +
      P([[-5, -5], [-5, -15], [-2, -21], [4, -21], [7, -14], [5, -4]], '#f1eee4') +
      P([[-6, -20], [-13, -9], [-11, -5], [-4, -14]], '#34505b') + P([[7, -20], [12, -10], [10, -7], [5, -15]], '#34505b') +
      P([[4, -26], [12, -23], [5, -21]], '#e7a344') + C(2, -25, .9, '#fff') + C(2.2, -25, .5, EYE) +
      P([[-5, -2], [-9, 0], [-2, 0]], '#e7a344') + P([[3, -2], [8, 0], [2, 0]], '#e7a344'),
    suricato: () =>
      P([[-5, 0], [-6, -9], [-4, -18], [-1, -22], [4, -20], [5, -9], [7, 0]], '#c9a06a') +
      P([[-3, -16], [2, -18], [4, -7], [-1, -4]], '#ead5ac') +
      '<path d="M-5 -5 Q-13 -1 -16 0" fill="none" stroke="#9a704d" stroke-width="2.5" stroke-linecap="round"/>' +
      C(-2, -23, 3, '#a87950') + C(4, -23, 3, '#a87950') +
      P([[-5, -24], [-2, -28], [4, -27], [7, -23], [5, -19], [-3, -19]], '#d6b37c') +
      P([[0, -22], [8, -22], [6, -19], [1, -19]], '#ead9b8') + C(6.5, -21, .9, EYE) + C(2.5, -24, 1.5, '#5a4032') + C(3, -24, .65, '#111') +
      '<path d="M-3 -13 l-3 5 M3 -13 l3 5" stroke="#a87950" stroke-width="2" stroke-linecap="round"/>',
    joaninha: () =>
      P([[-12, -3], [-11, -10], [-6, -15], [3, -15], [9, -10], [10, -3]], '#c93832') +
      P([[-11, -10], [-6, -15], [0, -15], [0, -4], [-10, -4]], '#e95340') +
      '<path d="M0 -15 L0 -3" stroke="#612b29" stroke-width="1.2"/>' +
      C(-7, -9, 1.5, '#29282a') + C(-3, -13, 1.2, '#29282a') + C(4, -12, 1.4, '#29282a') + C(7, -7, 1.4, '#29282a') +
      C(11, -6, 3, '#29282a') + C(12, -7, .6, '#fff') +
      '<path d="M-8 -3 l-2 3 M-3 -3 l-1 3 M4 -3 l1 3 M10 -8 l2 -4 M12 -8 l3 -3" fill="none" stroke="#29282a" stroke-width="1"/>',
    guaxinim: () =>
      P([[-11, -8], [-19, -13], [-20, -9], [-13, -5]], '#9a9b95') +
      '<path d="M-18 -12 l-2 3 M-14 -10 l-2 3" stroke="#45484a" stroke-width="2"/>' +
      P([[-12, -4], [-11, -13], [-6, -17], [4, -16], [9, -10], [8, -3]], '#8c918e') +
      P([[-9, -12], [-5, -16], [3, -15], [5, -11], [-3, -10]], '#b1b5ad') +
      P([[4, -16], [3, -21], [7, -19]], '#555c5b') + P([[10, -16], [12, -20], [13, -15]], '#555c5b') +
      P([[4, -17], [9, -19], [15, -15], [17, -11], [12, -8], [6, -10]], '#c3c6ba') +
      P([[6, -16], [14, -16], [15, -13], [7, -13]], '#42494a') + C(12, -14.5, .8, '#fff') + C(16, -11, .9, EYE) +
      '<path d="M-7 -4 l-1 4 M4 -4 l1 4" stroke="#555c5b" stroke-width="2"/>',
  };

  const SPECIES = {
    arraia: { draw: novos.arraia, bg: 'water' },
    hipopotamo: { draw: () => quad({ len: 25, h: 13, leg: 5, neck: 1, c: '#908b92', d: '#68636c', l: '#b2a5a9', ears: 'round', snout: 7, muz: '#b59fa5', tail: 'short' }), bg: 'water' },
    flamingo: { draw: novos.flamingo, bg: 'water' },
    lagarto: { draw: novos.lagarto, bg: 'building' },
    rato: { draw: () => quad({ len: 12, h: 7, leg: 3, neck: 1, c: '#a99b91', d: '#776b67', l: '#d8c8bd', ears: 'round', earc: '#c9a6a1', snout: 3, muz: '#e0c8bf', tail: 'long', tailc: '#c89e98' }), bg: 'building' },
    pavao: { draw: novos.pavao, bg: 'building' },
    abelha: { draw: novos.abelha, bg: 'tree' },
    cachorro: { draw: () => quad({ len: 19, h: 9, leg: 7, c: '#b78b60', d: '#755338', l: '#e3ccaa', ears: 'round', earc: '#755338', tail: 'short', snout: 4, muz: '#e3ccaa' }), bg: 'building' },
    coala: { draw: novos.coala, bg: 'tree' },
    pinguim: { draw: novos.pinguim, bg: 'mountain' },
    feneco: { draw: () => quad({ len: 17, h: 7, leg: 5, c: '#dfbd86', d: '#a47e5e', l: '#f4e6c8', ears: 'point', earc: '#a47e5e', tail: 'bushy', tip: '#594239', snout: 3, muz: '#f4e6c8' }), bg: 'mountain' },
    'urso-polar': { draw: () => quad({ len: 24, h: 13, leg: 7, c: '#eeeae0', d: '#b9c1bd', l: '#f8f6ef', ears: 'round', earc: '#bac2bd', tail: 'short', snout: 4, muz: '#e2dfd5', neck: 2 }), bg: 'mountain' },
    suricato: { draw: novos.suricato, bg: 'mountain' },
    corvo: { draw: () => bird({ leg: 4, c: '#292e36', d: '#171d25', l: '#37434d', hc: '#232a32', bk: '#171b20', beak: 4, legc: '#343638' }), bg: 'field' },
    lhama: { draw: () => quad({ len: 21, h: 10, leg: 9, neck: 10, c: '#d9c5a7', d: '#9f8970', l: '#f1e6d3', ears: 'point', earc: '#aa9079', tail: 'short', snout: 3, muz: '#e9d8bd' }), bg: 'field' },
    guaxinim: { draw: novos.guaxinim, bg: 'field' },
    joaninha: { draw: novos.joaninha, bg: 'field' },
    pantera: { draw: () => quad({ len: 21, h: 9, leg: 7, c: '#292b30', d: '#17191d', l: '#40434a', ears: 'point', tail: 'long', tailc: '#222429', snout: 3, muz: '#45474d', spots: [[0.3,0.4],[0.55,0.3],[0.7,0.6]], spotc: '#3c3f44' }), bg: 'field' },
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
    capivara: { draw: () => quad({ len: 22, h: 11, leg: 4, c: '#8a6544', d: '#654730', l: '#a07a56', ears: 'round', earc: '#5b3f2a', snout: 4, muz: '#7a573a', neck: 1, hx: -1 }), bg: 'water' },
    tucano: { draw: custom.tucano, bg: 'tree' },
    tamandua: { draw: () => quad({ len: 24, h: 10, leg: 7, c: '#7a6650', d: '#4f4132', l: '#9a8670', hi: '#2b2520', ears: 'round', earc: '#4f4132', tail: 'bushy', snout: 11, muz: '#6a5844', neck: 2, mane: '#2b2520' }), bg: 'field' },
    tatu: { draw: custom.tatu, bg: 'field' },
    vagalume: { draw: custom.vagalume, bg: 'tree' },
    queroquero: { draw: () => bird({ leg: 9, c: '#9b9a8c', d: '#3a3a36', l: '#f2f2ec', hc: '#3a3a36', crest: '#1f1f1d', bk: '#d7505a', beak: 4, legc: '#d7505a', throat: '#1f1f1d' }), bg: 'field' },
    mico: { draw: () => quad({ len: 12, h: 8, leg: 5, c: '#f08a24', d: '#c46a14', l: '#f7a548', hi: '#ffc070', ears: 'round', earc: '#e07a1c', tail: 'long', tailc: '#e07a1c', snout: 1, muz: '#5a3a26', neck: 2, mane: '#ffa63a' }), bg: 'tree' },
    jacare: { draw: custom.jacare, bg: 'water' },
    javali: { draw: () => quad({ len: 22, h: 11, leg: 6, c: '#5a4a3e', d: '#3d3129', l: '#6d5b4d', ears: 'point', tail: 'short', snout: 5, muz: '#8a6d5c', tusk: 1, mane: '#3a2e26' }), bg: 'tree' },
  };

  const BG = { field: ['#f6e7b6', '#d9e7b9'], water: ['#cfe7f1', '#e3efd9'], mountain: ['#dde2e6', '#e6ecd9'], tree: ['#d6e8cc', '#eef1d8'], building: ['#f2ddd2', '#ece9d6'] };
  const VB = '-22 -34 44 38';

  function miniature(id) {
    const s = SPECIES[id];
    return s ? s.draw() : C(0, -8, 8, '#E69A3E');
  }
  // Retrato da carta: miniatura sobre um pequeno diorama.
  function portrait(id) {
    const bg = BG[(SPECIES[id] || {}).bg] || BG.tree, gid = 'pg-' + id;
    return `<svg viewBox="-24 -36 48 44" aria-hidden="true"><defs><linearGradient id="${gid}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${bg[0]}"/><stop offset="1" stop-color="${bg[1]}"/></linearGradient></defs>` +
      `<rect x="-24" y="-36" width="48" height="44" rx="6" fill="url(#${gid})"/>` +
      `<ellipse cx="0" cy="1" rx="17" ry="3.5" fill="#000" opacity=".12"/><g>${miniature(id)}</g></svg>`;
  }
  function silhouette(id, faded) { return `<svg viewBox="${VB}" aria-hidden="true" class="${faded ? 'faded' : ''}">${miniature(id)}</svg>`; }

  // ---------- Arte da carta (padrão das cartas ilustradas: cena cheia, animal grande) ----------
  // Cenários low poly por ambiente; viewBox 0 0 120 90, recortado (slice) para caber em qualquer formato de carta.
  const pine = (x, y, h, c, d) => P([[x, y - h], [x - h * 0.32, y], [x + h * 0.32, y]], c) + P([[x, y - h], [x + h * 0.32, y], [x + h * 0.05, y]], d);
  const bush = (x, y, r, c) => P([[x - r, y], [x - r * 0.7, y - r * 0.8], [x, y - r * 1.1], [x + r * 0.7, y - r * 0.8], [x + r, y]], c);
  const leafy = (x, y, h, c, d) => P([[x - 1.2, y], [x - 0.8, y - h * 0.55], [x + 0.8, y - h * 0.55], [x + 1.2, y]], '#7a5537') +
    P([[x - h * 0.34, y - h * 0.45], [x - h * 0.22, y - h * 0.9], [x + h * 0.12, y - h], [x + h * 0.36, y - h * 0.62], [x + h * 0.2, y - h * 0.4]], c) +
    P([[x + h * 0.12, y - h], [x + h * 0.36, y - h * 0.62], [x + h * 0.2, y - h * 0.4], [x, y - h * 0.6]], d);
  const flowers = (pts, c) => pts.map(([x, y]) => C(x, y, 0.9, c)).join('');
  const sky = (id, a, b) => `<defs><linearGradient id="sk-${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient></defs><rect width="120" height="90" fill="url(#sk-${id})"/>`;
  const SCENE = {
    field: id => sky(id, '#9fd3ee', '#e8f5ee') + C(70, 14, 6, '#fff3c4') +
      P([[0, 48], [22, 38], [46, 45], [70, 34], [98, 42], [120, 36], [120, 60], [0, 60]], '#a9cf86') +
      pine(10, 48, 14, '#4f8a4f', '#3f7340') + pine(18, 49, 10, '#5a9a57', '#3f7340') + leafy(104, 46, 16, '#69a85c', '#4f8a4f') +
      P([[0, 52], [40, 47], [80, 52], [120, 47], [120, 90], [0, 90]], '#9cc966') + P([[0, 66], [50, 60], [120, 66], [120, 90], [0, 90]], '#86b955') +
      flowers([[8, 70], [16, 80], [30, 74], [58, 84], [76, 72], [92, 80], [104, 70], [44, 64]], '#f6d24a') + flowers([[12, 76], [36, 82], [66, 76], [98, 86], [84, 66]], '#f4f1ea') + flowers([[24, 68], [52, 72], [110, 78]], '#e58aa5'),
    water: id => sky(id, '#a6d8ef', '#eef7f0') +
      P([[0, 40], [30, 32], [60, 38], [90, 30], [120, 36], [120, 48], [0, 48]], '#9cc6a8') +
      pine(14, 44, 15, '#4f8a4f', '#3f7340') + pine(24, 45, 11, '#5a9a57', '#3f7340') + leafy(98, 44, 15, '#69a85c', '#4f8a4f') + pine(110, 45, 12, '#4f8a4f', '#3f7340') +
      P([[0, 46], [120, 46], [120, 90], [0, 90]], '#6fb3d3') + P([[0, 46], [120, 46], [120, 52], [0, 52]], '#8cc7e0') +
      `<path d="M12 60 h18 M46 66 h24 M82 58 h16 M20 76 h22 M70 80 h26" stroke="#e7f5fb" stroke-width="1" opacity=".75" stroke-linecap="round"/>` +
      P([[0, 74], [16, 70], [30, 90], [0, 90]], '#86b955') + P([[96, 90], [108, 72], [120, 70], [120, 90]], '#86b955') +
      `<path d="M6 76 l-2 -12 M10 75 l1 -14 M14 76 l3 -10 M110 74 l-1 -13 M114 73 l2 -11" stroke="#5e8d44" stroke-width="1.3" stroke-linecap="round"/>` + C(4, 63, 1.4, '#7a5537') + C(11, 60, 1.4, '#7a5537') +
      C(78, 70, 2.4, '#7fbf6a') + C(84, 73, 1.8, '#7fbf6a') + C(79, 69.4, 0.8, '#f4f1ea'),
    mountain: id => sky(id, '#c7bfe6', '#f4dfe0') +
      P([[0, 50], [18, 20], [34, 42], [52, 14], [72, 40], [90, 18], [120, 46], [120, 60], [0, 60]], '#a7acc3') +
      P([[18, 20], [23, 29], [16, 30], [14, 27]], '#f4f1f6') + P([[52, 14], [58, 24], [50, 25], [46, 22]], '#f4f1f6') + P([[90, 18], [96, 27], [88, 28], [85, 24]], '#f4f1f6') +
      P([[52, 14], [72, 40], [60, 42]], '#8e93ad') + P([[90, 18], [120, 46], [104, 44]], '#8e93ad') +
      pine(8, 60, 16, '#47705a', '#365848') + pine(16, 60, 12, '#527d63', '#365848') + pine(108, 60, 16, '#47705a', '#365848') + pine(116, 60, 11, '#527d63', '#365848') +
      P([[0, 58], [40, 54], [86, 58], [120, 55], [120, 90], [0, 90]], '#9cb878') +
      P([[54, 90], [62, 66], [80, 60], [100, 64], [112, 90]], '#8f969f') + P([[62, 66], [80, 60], [84, 70], [70, 74]], '#b4bac2') + P([[0, 90], [0, 74], [26, 72], [40, 90]], '#86a76a'),
    tree: id => sky(id, '#bfe3c8', '#eef4dc') +
      leafy(8, 56, 40, '#4f8a4f', '#3f7340') + leafy(30, 54, 30, '#5f9c54', '#4f8a4f') + leafy(88, 54, 34, '#5f9c54', '#4f8a4f') + leafy(112, 58, 42, '#4f8a4f', '#3f7340') + pine(62, 52, 26, '#3f7a4c', '#2f5f3a') +
      P([[0, 54], [40, 51], [80, 55], [120, 52], [120, 90], [0, 90]], '#8cb85e') + P([[0, 70], [50, 64], [120, 70], [120, 90], [0, 90]], '#7aa84f') +
      bush(14, 74, 7, '#5f9c54') + bush(104, 80, 8, '#5f9c54') + bush(96, 72, 5, '#6fae5e') +
      P([[40, 84], [44, 80], [48, 84]], '#d9883a') + P([[70, 86], [73, 82], [77, 86]], '#e2a03f') + P([[24, 86], [27, 83], [30, 86]], '#c8702f') +
      C(54, 80, 2.2, '#c94b3c') + C(53.3, 79.4, 0.5, '#fff') + `<path d="M54 82 v3" stroke="#f1e6cf" stroke-width="1.1"/>`,
    building: id => sky(id, '#f3c6b4', '#f6e6c6') + C(30, 18, 6, '#fff1c9') +
      P([[0, 52], [26, 42], [56, 48], [86, 38], [120, 46], [120, 60], [0, 60]], '#c9c39b') +
      `<g transform="translate(92 52)">` + P([[-9, 0], [-9, -14], [9, -14], [9, 0]], '#cbb59a') + P([[-11, -14], [0, -23], [11, -14]], '#bc6551') + P([[0, -23], [11, -14], [6, -14]], '#934637') +
      `<rect x="-3" y="-8" width="6" height="8" fill="#7a5537"/><rect x="-7" y="-12" width="3" height="3" fill="#f6e3a2"/><rect x="4" y="-12" width="3" height="3" fill="#f6e3a2"/></g>` +
      leafy(110, 54, 22, '#69a85c', '#4f8a4f') + leafy(8, 54, 18, '#69a85c', '#4f8a4f') +
      P([[0, 54], [40, 52], [80, 56], [120, 53], [120, 90], [0, 90]], '#a9c477') +
      P([[0, 72], [70, 72], [70, 66], [0, 66]], '#a59c8c') + `<path d="M0 69 h70 M10 66 v3 M22 69 v3 M34 66 v3 M46 69 v3 M58 66 v3" stroke="#857c6e" stroke-width=".7"/>` +
      P([[0, 74], [60, 74], [120, 78], [120, 90], [0, 90]], '#94b766') + flowers([[16, 82], [40, 86], [90, 84], [106, 80]], '#f6d24a') + flowers([[30, 80], [80, 88]], '#e58aa5'),
  };
  // Duas camadas: o cenário (cobre a carta toda) e o animal grande (posicionado pelo CSS da carta).
  function cardArt(id) {
    const env = (SPECIES[id] || {}).bg || 'tree', bg = (SCENE[env] || SCENE.tree)('c-' + id);
    return `<span class="art-bg"><svg viewBox="0 0 120 90" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${bg}</svg></span>` +
      `<span class="art-ani"><svg viewBox="-24 -36 48 40" preserveAspectRatio="xMidYMax meet" aria-hidden="true"><ellipse cx="0" cy="0.5" rx="16" ry="3" fill="#000" opacity=".16"/>${miniature(id)}</svg></span>`;
  }

  root.Animals = { SPECIES, miniature, portrait, silhouette, cardArt, VB };
})(typeof window !== 'undefined' ? window : globalThis);
