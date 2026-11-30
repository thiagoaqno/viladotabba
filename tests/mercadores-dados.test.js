// Mercadores da Vila (public/mercadores/dados.js + regras.js): a composição fixa das 90 cartas e dos 10 patronos e
// as regras dos patronos (um por turno, não voltam para a mesa, não gastam nada).
const test = require("node:test");
const assert = require("node:assert");
const D = require("../public/mercadores/dados.js");
const R = require("../public/mercadores/regras.js");
const CORES = ["b", "a", "g", "v", "p"];
const conta = (lista, f) => lista.reduce((m, x) => { const k = f(x); m[k] = (m[k] || 0) + 1; return m; }, {});
const total = (custo) => Object.values(custo).reduce((s, v) => s + v, 0);

test("90 cartas com id único, de 0 a 89, e as regras usam a mesma tabela", () => {
  assert.strictEqual(D.CARTAS.length, 90);
  D.CARTAS.forEach((c, i) => assert.strictEqual(c.id, i));
  assert.strictEqual(R.CARTAS, D.CARTAS);
  assert.strictEqual(R.PATRONOS, D.PATRONOS);
});

test("nível I: 40 cartas, 8 por cor, 35 de 0 ponto e 5 de 1 ponto", () => {
  const n = D.CARTAS.filter((c) => c.nv === 0);
  assert.strictEqual(n.length, 40);
  assert.deepStrictEqual(conta(n, (c) => c.cor), { b: 8, a: 8, g: 8, v: 8, p: 8 });
  assert.deepStrictEqual(conta(n, (c) => c.pts), { 0: 35, 1: 5 });
});

test("nível II: 30 cartas, 6 por cor, 10 de 1, 15 de 2 e 5 de 3 pontos", () => {
  const n = D.CARTAS.filter((c) => c.nv === 1);
  assert.strictEqual(n.length, 30);
  assert.deepStrictEqual(conta(n, (c) => c.cor), { b: 6, a: 6, g: 6, v: 6, p: 6 });
  assert.deepStrictEqual(conta(n, (c) => c.pts), { 1: 10, 2: 15, 3: 5 });
});

test("nível III: 20 cartas, 4 por cor, 5 de 3, 10 de 4 e 5 de 5 pontos", () => {
  const n = D.CARTAS.filter((c) => c.nv === 2);
  assert.strictEqual(n.length, 20);
  assert.deepStrictEqual(conta(n, (c) => c.cor), { b: 4, a: 4, g: 4, v: 4, p: 4 });
  assert.deepStrictEqual(conta(n, (c) => c.pts), { 3: 5, 4: 10, 5: 5 });
});

test("custos: só cores de pedra, inteiros positivos, na faixa de cada nível e iguais entre as cores", () => {
  const faixa = [[3, 5], [5, 8], [7, 14]];
  for (const c of D.CARTAS) {
    for (const [cor, n] of Object.entries(c.custo)) { assert.ok(CORES.includes(cor), `cor ${cor} na carta ${c.id}`); assert.ok(Number.isInteger(n) && n > 0); }
    const t = total(c.custo), [min, max] = faixa[c.nv];
    assert.ok(t >= min && t <= max, `carta ${c.id} custa ${t}, fora de ${min}-${max}`);
    assert.ok(CORES.includes(c.cor));
  }
  // nenhuma cor sai favorecida: o custo total somado de cada cor é o mesmo em cada nível
  for (const nv of [0, 1, 2]) {
    const somas = CORES.map((cor) => D.CARTAS.filter((c) => c.nv === nv && c.cor === cor).reduce((s, c) => s + total(c.custo), 0));
    assert.ok(somas.every((s) => s === somas[0]), `nível ${nv + 1}: ${somas}`);
  }
  // carta que dá mais pontos é mais difícil: o maior pedido numa cor só cresce com os pontos (no clássico, a de 2
  // pontos do nível II pode custar menos no total que a de 1 ponto, mas pede 5 de uma cor; o total sozinho engana)
  const maior = (c) => Math.max(...Object.values(c.custo));
  for (const nv of [0, 1, 2]) {
    const media = (p) => { const l = D.CARTAS.filter((c) => c.nv === nv && c.pts === p); return l.reduce((s, c) => s + maior(c), 0) / l.length; };
    const pts = [...new Set(D.CARTAS.filter((c) => c.nv === nv).map((c) => c.pts))].sort();
    for (let i = 1; i < pts.length; i++) assert.ok(media(pts[i]) > media(pts[i - 1]), `nível ${nv + 1}: ${pts[i]} pontos não é mais difícil que ${pts[i - 1]}`);
  }
});

test("patronos: 10, todos de 3 pontos, 5 de 4+4 e 5 de 3+3+3, sem pedido repetido", () => {
  assert.strictEqual(D.PATRONOS.length, 10);
  D.PATRONOS.forEach((p, i) => { assert.strictEqual(p.id, i); assert.strictEqual(p.pts, 3); assert.ok(p.nome); });
  const tipo = (p) => Object.values(p.pede).sort().join("+");
  assert.deepStrictEqual(conta(D.PATRONOS, tipo), { "4+4": 5, "3+3+3": 5 });
  const chaves = D.PATRONOS.map((p) => CORES.map((c) => p.pede[c] || 0).join(","));
  assert.strictEqual(new Set(chaves).size, 10);
  for (const p of D.PATRONOS) for (const c of Object.keys(p.pede)) assert.ok(CORES.includes(c));
});

test("partida: n+1 patronos na mesa, sorteio só da ordem dos montes", () => {
  for (const n of [2, 3, 4]) {
    const ids = Array.from({ length: n }, (_, i) => "j" + i), E = R.novoJogo(ids);
    assert.strictEqual(E.patronos.length, n + 1);
    assert.strictEqual(new Set(E.patronos).size, n + 1);
    for (let nv = 0; nv < 3; nv++) {
      const todos = [...E.mesa[nv], ...E.montes[nv]].sort((a, b) => a - b);
      assert.deepStrictEqual(todos, D.CARTAS.filter((c) => c.nv === nv).map((c) => c.id));
    }
  }
});

test("patronos: um por turno (com escolha), não voltam para a mesa e não gastam nada", () => {
  const E = R.novoJogo(["a", "b"]);
  // dois patronos que o jogador "a" vai cumprir ao mesmo tempo: Seu Tabba (4 diamante + 4 safira) e Dona Cida (3+3+3)
  E.patronos = [0, 1, 2];
  const j = E.J.a;
  const de = (cor, n) => D.CARTAS.filter((c) => c.cor === cor && c.nv === 0).slice(0, n).map((c) => c.id);
  j.cartas = [...de("b", 4), ...de("a", 4), ...de("g", 2)];
  // a carta que falta (a 3ª esmeralda) está na mesa e custa de graça com as fichas dadas
  const alvo = D.CARTAS.find((c) => c.nv === 0 && c.cor === "g" && !j.cartas.includes(c.id));
  E.mesa[0][0] = alvo.id;
  for (const [c, n] of Object.entries(alvo.custo)) j.f[c] = n;
  const antes = { ...j.f }, paga = R.pagamento(j, alvo);
  const r = R.aplicar(E, "a", { tipo: "comprar", de: "mesa", nv: 0, i: 0 });
  assert.ok(!r.erro, r.erro);
  assert.deepStrictEqual(E.escolha && E.escolha.opcoes.sort(), [0, 1]);
  assert.strictEqual(E.ordem[E.vez], "a"); // a vez só passa depois de escolher
  assert.ok(R.aplicar(E, "b", { tipo: "passar" }).erro);
  assert.ok(!R.aplicar(E, "a", { tipo: "patrono", id: 1 }).erro);
  assert.deepStrictEqual(j.pat, [1]); // só um patrono neste turno
  assert.deepStrictEqual(E.patronos.sort(), [0, 2]); // o escolhido saiu e não volta; o outro continua na mesa
  assert.strictEqual(E.escolha, null);
  assert.strictEqual(E.ordem[E.vez], "b");
  // o patrono não gastou nada: as fichas só baixaram o que a carta custou e as cartas continuam todas lá
  for (const c of R.TODAS) assert.strictEqual(j.f[c], antes[c] - paga[c]);
  assert.strictEqual(j.cartas.length, 11);
});
