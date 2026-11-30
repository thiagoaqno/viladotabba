/* COLISÕES (hitboxes) do cenário, 2026-11-30 (o Thiago: "arrumar todas as hitbox dos mapas... especialmente turbinas de aviões,
   postes etc.", no mapa do deserto, o Simoun). Medido com uma auditoria que monta cada mapa e cruza a malha visível com as caixas
   de colisão (faces das caixas longe de qualquer coisa desenhada = parede invisível; malha sem caixa perto = atravessa).
   - Peça girada fora de 90°: a caixa dela virava fatias de 0,5 m, cada uma trocada pela caixa alinhada aos eixos que a contém, e
     os cantos das fatias sobravam para fora (na turbina do avião, girada 24°, as fatias da borda tinham 5% da face perto do
     casco). Agora a área girada é cortada em faixas finas (20 cm, ou mais largas em peça grande, até 48 faixas) e cada faixa
     fica só onde a peça está: o erro na borda cai para uns 10 cm. Peça alinhada (0°, 90°...) continua exatamente igual.
   - Turbina do avião caído (smJetEngine): a caixa única ia 0,8 m à frente da entrada de ar e cobria os cantos vazios em volta do
     casco redondo. Agora são degraus que seguem o cilindro, o cone do meio e o suporte de cima.
   - Tendas beduínas (smBedouin): os postes de madeira (do meio e da frente) não tinham colisão; agora têm.
   - Poltronas da cabine do avião (smSeats3): sem colisão nenhuma; agora o assento e o encosto colidem.
   O resto do avião (cauda, estabilizadores, deriva, asa e winglet) é corrigido dentro do smPlane, por troca no
   ferramentas/tiro-frontline.js. */
(function () {
  const col0 = Maker.prototype.col;
  // o contorno (no chão, x e z) da caixa girada: o fecho convexo dos 8 cantos
  const fecho = (P) => {
    P.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
    const cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]), lo = [], hi = [];
    for (const p of P) { while (lo.length >= 2 && cr(lo[lo.length - 2], lo[lo.length - 1], p) <= 0) lo.pop(); lo.push(p); }
    for (let i = P.length - 1; i >= 0; i--) { const p = P[i]; while (hi.length >= 2 && cr(hi[hi.length - 2], hi[hi.length - 1], p) <= 0) hi.pop(); hi.push(p); }
    return lo.slice(0, -1).concat(hi.slice(0, -1));
  };
  // o intervalo (no eixo b) do contorno entre a0 e a1 do eixo a (a0 === a1: só a linha)
  const intervalo = (Q, ia, a0, a1) => {
    const ib = 1 - ia; let m = Infinity, M = -Infinity;
    for (let i = 0; i < Q.length; i++) {
      const p = Q[i], q = Q[(i + 1) % Q.length];
      if (p[ia] >= a0 && p[ia] <= a1) { m = Math.min(m, p[ib]); M = Math.max(M, p[ib]); }
      for (const t of a0 === a1 ? [a0] : [a0, a1]) {
        if ((p[ia] - t) * (q[ia] - t) < 0) { const b = p[ib] + ((q[ib] - p[ib]) * (t - p[ia])) / (q[ia] - p[ia]); m = Math.min(m, b); M = Math.max(M, b); }
      }
    }
    return m <= M ? [m, M] : null;
  };
  Maker.prototype.col = function (x0, x1, y0, y1, z0, z1, m = 'concrete', ray = false, occ = true) {
    const e = this.m.elements;
    if (Math.min(Math.abs(e[0]), Math.abs(e[8])) <= 0.02) return col0.call(this, x0, x1, y0, y1, z0, z1, m, ray, occ);
    const P = []; let ya = Infinity, yb = -Infinity;
    for (const x of [x0, x1]) for (const y of [y0, y1]) for (const z of [z0, z1]) {
      const wx = e[0] * x + e[4] * y + e[8] * z + e[12], wy = e[1] * x + e[5] * y + e[9] * z + e[13], wz = e[2] * x + e[6] * y + e[10] * z + e[14];
      P.push([wx, wz]); ya = Math.min(ya, wy); yb = Math.max(yb, wy);
    }
    const Q = fecho(P);
    let mnx = Infinity, mxx = -Infinity, mnz = Infinity, mxz = -Infinity;
    for (const [x, z] of Q) { mnx = Math.min(mnx, x); mxx = Math.max(mxx, x); mnz = Math.min(mnz, z); mxz = Math.max(mxz, z); }
    // as faixas atravessam o lado mais curto (menos caixas); cada uma fica entre o corte no meio dela e o corte cheio
    const ia = mxx - mnx <= mxz - mnz ? 0 : 1, A0 = ia ? mnz : mnx, A1 = ia ? mxz : mxx, ext = A1 - A0;
    if (ext < 1e-4) return this;
    const n = Math.max(2, Math.min(48, Math.ceil(ext / 0.2))), c = ext / n;
    for (let k = 0; k < n; k++) {
      const a0 = A0 + k * c, a1 = a0 + c, cheio = intervalo(Q, ia, a0, a1);
      if (!cheio) continue;
      const meio = intervalo(Q, ia, a0 + c / 2, a0 + c / 2) || cheio, b0 = (cheio[0] + meio[0]) / 2, b1 = (cheio[1] + meio[1]) / 2;
      if (b1 - b0 < 1e-4) continue;
      const bx = ia ? { x0: b0, x1: b1, z0: a0, z1: a1 } : { x0: a0, x1: a1, z0: b0, z1: b1 };
      this.T.col({ x0: bx.x0, x1: bx.x1, y0: ya, y1: yb, z0: bx.z0, z1: bx.z1 }, m, ray, occ);
    }
    return this;
  };

  // um cilindro deitado no eixo x (centro em y = yc, raio r) em três degraus que seguem a borda redonda
  const cilindroX = (p, xa, xb, yc, r, m) => {
    for (const [kz, ky] of [[0.97, 0.4], [0.8, 0.65], [0.5, 0.9]]) p.cols.push({ x0: xa, x1: xb, y0: Math.max(0, yc - ky * r), y1: yc + ky * r, z0: -kz * r, z1: kz * r, m, ray: false, occ: true });
  };
  const turbina = PF.smJetEngine;
  PF.smJetEngine = (...a) => {
    const p = turbina(...a);
    if (p.colOk) return p;
    p.colOk = true; p.cols.length = 0;
    const ay = 0.92; // o eixo (o casco vai de x -1,8 a 1,8: raio 0,62 na boca, 1,04 no meio)
    cilindroX(p, -1.85, -0.9, ay, 0.85, 'metal');
    cilindroX(p, -0.9, 1.8, ay, 1.03, 'metal');
    p.cols.push({ x0: -2.55, x1: -1.85, y0: ay - 0.3, y1: ay + 0.3, z0: -0.3, z1: 0.3, m: 'metal', ray: false, occ: true }); // o cone do meio
    p.cols.push({ x0: -1.2, x1: 1.0, y0: ay + 0.9, y1: ay + 1.36, z0: -0.17, z1: 0.17, m: 'metal', ray: false, occ: true }); // o suporte
    return p;
  };
  // as fileiras de 3 poltronas da cabine (smSeats3) não tinham colisão: agora o assento (até 0,5 m, acima do degrau que se sobe
  // andando) e o encosto inclinado seguram gente e bala; o corredor entre as fileiras dos dois lados continua com 1,2 m
  const poltronas = PF.smSeats3;
  PF.smSeats3 = (...a) => {
    const p = poltronas(...a);
    if (p.colOk) return p;
    p.colOk = true;
    p.cols.push({ x0: -0.22, x1: 0.24, y0: 0, y1: 0.5, z0: -0.58, z1: 0.58, m: 'wood', ray: false, occ: false });
    p.cols.push({ x0: -0.36, x1: -0.1, y0: 0, y1: 1.15, z0: -0.58, z1: 0.58, m: 'wood', ray: false, occ: false });
    return p;
  };
  const tenda = PF.smBedouin;
  PF.smBedouin = (w = 7, d = 4.4, seed = 1) => {
    const p = tenda(w, d, seed);
    if (p.colOk) return p;
    p.colOk = true;
    const hw = w / 2, hd = d / 2, np = Math.max(2, Math.round(w / 2.4));
    for (let i = 0; i <= np; i++) {
      const x = -hw + (w * i) / np;
      p.cols.push({ x0: x - 0.07, x1: x + 0.07, y0: 0, y1: 2.13, z0: -0.37, z1: -0.23, m: 'wood', ray: false, occ: false }); // poste do meio (z = -0,3)
      p.cols.push({ x0: x - 0.07, x1: x + 0.07, y0: 0, y1: 1.66, z0: hd - 0.07, z1: hd + 0.07, m: 'wood', ray: false, occ: false }); // poste da frente
    }
    return p;
  };
})();
