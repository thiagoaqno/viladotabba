/* As quatro armas próprias viraram armas reais (2026-11-28, o Thiago: "feias e com nomes genéricos... mudar o nome para
   armas reais"). Os ids continuam trinca/vespa/bacamarte/muralha (são o que fica salvo nas classes); nomes e modelos são:
   - trinca → M16A4: rajada de 3, coronha fixa A2, guarda-mão redondo, massa de mira triangular, quebra-chamas gaiola;
   - vespa → MAC-10: caixa de aço, carregador na empunhadura, coronha de arame recolhida, alça de tecido, cano rosqueado;
   - bacamarte → Coach Gun (escopeta de dois canos lado a lado): madeira, dois gatilhos, alavanca e conta de latão;
   - muralha → M249: tampa de alimentação com trilho, caixa de munição com fita, bipé dobrado, alça e escudo térmico.
   Medidas em metros, no padrão dos modelos do jogo: z negativo é a boca do cano, y para cima, a empunhadura perto de
   z = 0,06. Cada modelo preenche o mesmo "info" das armas nativas (miras, encaixes, mãos, gatilho, carregador). */
const TC_MOD = {};
// alça de mira de abertura (a mesma conta das armas nativas) e a base dela
function tcAlca(c, zr, yBase, furo) {
  const { g, M } = c, sy = c.info.sightY, sx2 = [-1, 1];
  rb(g, M.dark, 0, yBase - 0.0035, zr, 0.028, 0.007, 0.028, 0.002);
  ironFoot(c, M.dark, zr, yBase, ironRing(c, zr, furo), 0.018);
  for (const sx of sx2) bx(g, M.dark, sx * 0.0102, (yBase + sy - 0.001) / 2, zr, ironW(c, zr, IRON.wing), sy - 0.001 - yBase, 0.006);
}
// massa de mira: poste até a linha de visada, com as duas orelhas de proteção
function tcMassa(c, z, yBase, orelha) {
  const { g, M } = c, sy = c.info.sightY;
  prof(g, M.sight, [[z - 0.0016, yBase], [z - 0.0016, sy, 0.0004], [z + 0.0016, sy, 0.0004], [z + 0.0016, yBase]], 0.0024, 0, 0.0004, 0.0005);
  if (orelha) for (const sx of [-1, 1]) prof(g, M.dark, [[z - 0.006, yBase], [z - 0.005, sy + 0.002, 0.001], [z + 0.005, sy + 0.002, 0.001], [z + 0.006, yBase]], 0.0022, sx * 0.0068, 0.0005, 0.001);
}
TC_MOD.trinca = (c) => { // M16A4
  const { g, M, info } = c, K = M.rubber, sx2 = [-1, 1], by = 0.037, tip = -0.628, sy = 0.104, zr = 0.084;
  info.sightY = sy; info.adsZ = zr + 0.19;
  // receptor de cima (flat-top) com trilho, alavanca de manejo, assistente de ferrolho e janela de ejeção
  prof(g, M.metal, [[-0.106, 0.022, 0.002], [-0.106, 0.064, 0.002], [0.098, 0.064, 0.003], [0.104, 0.058, 0.003], [0.104, 0.022, 0.002]], 0.032, 0, 0.003, 0.002);
  rail(g, M, 0, 0.068, -0.004, 0.198);
  rb(g, M.metal, 0, 0.058, 0.112, 0.03, 0.008, 0.018, 0.002); rb(g, M.metal, -0.018, 0.058, 0.116, 0.008, 0.006, 0.01, 0.002);
  rb(g, K, 0.0161, 0.043, 0.0, 0.0012, 0.017, 0.06, 0.0006); rb(g, M.dark, 0.0168, 0.033, 0.0, 0.0014, 0.0028, 0.064, 0.0006);
  cy(g, M.metal, 0.0185, 0.048, 0.064, 0.0072, 0.026, 0, 0, Math.PI / 2); part(g, new THREE.SphereGeometry(1, 10, 8), M.dark, 0.0185, 0.048, 0.077, 0.0078, 0.0078, 0.0078);
  rb(g, M.metal, 0.0172, 0.052, -0.03, 0.005, 0.01, 0.012, 0.002); // defletor de cápsula
  // receptor de baixo, poço do carregador alargado, retém, seletor, guarda-mato e gatilho
  prof(g, M.metal, [[-0.14, 0.022, 0.002], [0.1, 0.022, 0.002], [0.1, 0.006, 0.003], [0.076, -0.004, 0.004], [0.034, -0.006, 0.002], [-0.074, -0.006, 0.002], [-0.08, -0.004, 0.003], [-0.14, -0.004, 0.003]], 0.03, 0, 0.0025, 0.002);
  prof(g, M.metal, [[-0.146, 0.004, 0.002], [-0.08, 0.004, 0.002], [-0.082, -0.032, 0.003], [-0.144, -0.032, 0.003]], 0.034, 0, 0.003, 0.002);
  cy(g, M.dark, 0.0172, 0.004, -0.07, 0.0045, 0.003, 0, 0, Math.PI / 2);
  cy(g, M.dark, -0.0158, 0.01, 0.046, 0.0055, 0.003, 0, 0, Math.PI / 2); rb(g, M.dark, -0.0172, 0.016, 0.046, 0.0022, 0.012, 0.004, 0.001, 0.6);
  for (const z of [-0.12, 0.08]) cy(g, M.dark, 0, 0.012, z, 0.003, 0.031, 0, 0, Math.PI / 2);
  guard(g, M.dark, -0.056, 0.036, -0.006, -0.031, 0.0035);
  rb(g, M.dark, 0, -0.017, -0.012, 0.005, 0.02, 0.004, 0.0015, 0.25);
  gripProf(g, M.poly, 0.04, -0.006, 0.077, -0.114, 0.034, 0.031, 0.003);
  for (const sx of sx2) for (let k = 0; k < 6; k++) rb(g, K, sx * 0.0158, -0.03 - k * 0.012, 0.05 + k * 0.004, 0.001, 0.0016, 0.024, 0.0005, 0.33);
  // coronha fixa A2: tubo escondido, tampa de alçapão, chapa de borracha e zarelho
  const PS = M.polyM || M.poly;
  prof(g, PS, [[0.098, 0.057, 0.004], [0.2, 0.055, 0.01], [0.362, 0.052, 0.004], [0.374, 0.05, 0.002], [0.374, -0.07, 0.004], [0.362, -0.073, 0.006], [0.25, -0.04, 0.02], [0.14, -0.012, 0.012], [0.1, 0.002, 0.004]], 0.036, 0, 0.004, 0.004);
  for (const sx of sx2) rb(g, M.poly, sx * 0.0182, -0.012, 0.345, 0.0012, 0.07, 0.036, 0.004); // tampa do alçapão
  rb(g, K, 0, -0.011, 0.378, 0.037, 0.12, 0.008, 0.004);
  for (let k = 0; k < 6; k++) rb(g, M.dark, 0, 0.038 - k * 0.019, 0.3825, 0.033, 0.0015, 0.0015, 0.0005);
  part(g, G_TOR, M.metal, 0, -0.064, 0.33, 0.008, 0.008, 0.008, 0, Math.PI / 2, 0);
  // anel delta, guarda-mão redondo com nervuras e furos, capa do guarda-mão
  cz(g, M.dark, 0, by, -0.112, 0.0345, 0.016); cz(g, M.dark, 0, by, -0.121, 0.032, 0.004);
  const rH = 0.031, z0 = -0.126, z1 = -0.4;
  cz(g, M.poly, 0, by, (z0 + z1) / 2, rH, z0 - z1, new THREE.CylinderGeometry(1, 1, 1, 22));
  for (let k = 0; k < 12; k++) { const a = (k + 0.5) * TAU / 12; bx(g, M.poly, Math.sin(a) * rH, by + Math.cos(a) * rH, (z0 + z1) / 2, 0.003, 0.003, z0 - z1 - 0.012, 0, 0, -a); }
  for (let k = 0; k < 5; k++) for (const a of [-0.5, 0.5]) { const z = -0.16 - k * 0.05; rb(g, M.dark, Math.sin(a) * (rH + 0.0006), by + Math.cos(a) * (rH + 0.0006), z, 0.007, 0.0016, 0.016, 0.0008, 0, 0, -a); }
  cz(g, M.dark, 0, by, z1 - 0.006, 0.026, 0.012);
  // cano, base da massa de mira (A-frame), baioneta, zarelho dianteiro e quebra-chamas gaiola
  cz(g, M.metal, 0, by, (tip + z1) / 2, 0.0078, z1 - tip);
  const zf = -0.445;
  rb(g, M.dark, 0, by, zf, 0.024, 0.026, 0.03, 0.004);
  prof(g, M.dark, [[zf - 0.016, by + 0.01, 0.002], [zf + 0.016, by + 0.01, 0.002], [zf + 0.009, 0.083, 0.003], [zf - 0.009, 0.083, 0.003]], 0.013, 0, 0.002, 0.002);
  rb(g, M.dark, 0, 0.0865, zf, 0.02, 0.007, 0.012, 0.002);
  tcMassa(c, zf, 0.089, true);
  rb(g, M.dark, 0, by - 0.019, zf - 0.002, 0.008, 0.014, 0.022, 0.002);
  part(g, G_TOR, M.metal, 0, by - 0.022, zf + 0.006, 0.0075, 0.0075, 0.0075, 0, Math.PI / 2, 0);
  if (!c.A.muzzle) {
    cz(g, M.dark, 0, by, tip + 0.022, 0.0106, 0.044);
    for (let k = 0; k < 5; k++) { const a = -Math.PI / 2 + k * Math.PI / 4; bx(g, K, Math.sin(a) * 0.0103, by + Math.cos(a) * 0.0103, tip + 0.02, 0.0026, 0.0014, 0.026, 0, 0, -a); }
    cz(g, K, 0, by, tip - 0.0001, 0.0062, 0.0006);
  }
  if (!c.optic) tcAlca(c, zr, 0.0745, IRON.hole.rifle);
  info.butt = [0, -0.011, 0.382];
  info.magHome.set(0, -0.021, -0.112); info.buildMag = (parent, ext) => curvedMag(parent, M, 5, 0.112 * ext, 0.026, 0.062, 0.28, M.gray);
  info.magAxis = new V3(0, -0.99, -0.12); info.magGrip = new V3(0, -0.07, -0.012);
  info.gripR.set(0, -0.03, 0.062); info.gripL.set(0, by, -0.25);
  info.mount.optic = { y: 0.071, z: -0.004, len: 0.19, D: 0.2675 };
  info.mount.muzzle = { x: 0, y: by, z: tip, r: 0.0078 };
  if (c.A.under) rail(g, M, 0, by - rH + 0.0006, -0.28, 0.11); info.mount.under = { y: by - rH - 0.0034, z: -0.28, len: 0.11 };
  if (c.A.side) rail(g, M, -(rH + 0.0016), by, -0.31, 0.07, true); info.mount.side = { x: -(rH + 0.0056), y: by, z: -0.31 };
  info.muzzle.position.set(0, by, tip - 0.01); info.eject.position.set(0.02, 0.043, 0.0);
  info.gripDef = { R: [{ c: [0, -0.04, 0.06], h: [0.0155, 0.052, 0.022], r: 0.01, rx: -0.33 }, { c: [0, 0.006, -0.03], h: [0.015, 0.017, 0.12], r: 0.006 }], L: [{ c: [0, by, -0.26], h: [rH, rH, 0.09], r: rH - 0.002 }] };
  info.trigDef = { at: [0.004, -0.023, -0.016], xTip: -0.004, guard: [{ c: [0, -0.03, -0.01], h: [0.0045, 0.0045, 0.046], r: 0.002 }] };
};
TC_MOD.vespa = (c) => { // MAC-10
  const { g, M, info } = c, K = M.rubber, B = M.blued || M.metal, sx2 = [-1, 1], by = 0.03, tip = -0.215, sy = 0.075, zr = 0.084;
  info.sightY = sy; info.adsZ = zr + 0.17;
  // caixa estampada (duas metades com a costura), canaleta e botão de manejo em cima
  prof(g, B, [[-0.172, -0.012, 0.003], [-0.172, 0.05, 0.005], [0.1, 0.05, 0.005], [0.1, -0.012, 0.003]], 0.05, 0, 0.003, 0.004);
  for (const sx of sx2) rb(g, M.dark, sx * 0.0252, 0.012, -0.036, 0.0012, 0.0016, 0.27, 0.0005);
  for (const sx of sx2) for (const z of [-0.15, 0.08]) cy(g, M.dark, sx * 0.0252, 0.0, z, 0.003, 0.002, 0, 0, Math.PI / 2);
  rb(g, M.dark, 0, 0.0505, -0.05, 0.007, 0.002, 0.15, 0.0008);
  part(g, G_CYL, M.dark, 0, 0.058, -0.118, 0.007, 0.016, 0.007); part(g, G_CYL, M.metal, 0, 0.067, -0.118, 0.0095, 0.004, 0.0095);
  rb(g, M.dark, 0.0255, 0.03, -0.045, 0.0014, 0.016, 0.05, 0.0008); // janela de ejeção (direita)
  cy(g, M.metal, -0.0262, 0.0, 0.03, 0.0055, 0.003, 0, 0, Math.PI / 2); rb(g, M.metal, -0.0275, 0.006, 0.03, 0.002, 0.012, 0.004, 0.001, 0.5); // seletor
  // empunhadura com o carregador dentro, placas de borracha e guarda-mato
  prof(g, B, [[0.018, -0.012, 0.002], [0.078, -0.012, 0.002], [0.086, -0.128, 0.005], [0.028, -0.128, 0.005]], 0.036, 0, 0.003, 0.003);
  for (const sx of sx2) { rb(g, K, sx * 0.0184, -0.07, 0.054, 0.0016, 0.09, 0.044, 0.003, 0.07); for (let k = 0; k < 8; k++) rb(g, M.dark, sx * 0.0194, -0.035 - k * 0.0095, 0.053 + k * 0.0006, 0.0008, 0.0014, 0.04, 0.0004, 0.07); }
  guard(g, B, -0.062, 0.018, -0.012, -0.046, 0.0042);
  rb(g, M.dark, 0, -0.026, -0.02, 0.005, 0.022, 0.0045, 0.0015, 0.2);
  // cano rosqueado (para supressor), bucha e alça de tecido na frente
  cz(g, B, 0, by, -0.176, 0.0105, 0.008);
  cz(g, M.metal, 0, by, (tip - 0.176) / 2, 0.0088, -0.176 - tip);
  if (!c.A.muzzle) { for (let k = 0; k < 8; k++) cz(g, M.dark, 0, by, -0.184 - k * 0.0038, 0.0094, 0.0012); cz(g, K, 0, by, tip - 0.0001, 0.0052, 0.0006); }
  guard(g, M.olive || K, -0.17, -0.128, -0.012, -0.056, 0.006, 0.002, 0.018);
  // coronha de arame recolhida: duas hastes, dobradiça e a chapa dobrada atrás
  for (const sx of sx2) { cz(g, M.metal, sx * 0.0262, 0.004, 0.16, 0.0038, 0.12); cz(g, M.dark, sx * 0.0262, 0.004, 0.102, 0.0055, 0.008); }
  rb(g, M.dark, 0, 0.004, 0.222, 0.06, 0.012, 0.008, 0.003);
  rb(g, B, 0, -0.032, 0.226, 0.056, 0.07, 0.005, 0.004); rb(g, K, 0, -0.032, 0.23, 0.05, 0.064, 0.004, 0.004);
  // mira: massa com orelhas na frente, alça de abertura atrás
  tcMassa(c, -0.158, 0.05, true);
  if (!c.optic) tcAlca(c, zr, 0.054, IRON.hole.smg); else rail(g, M, 0, 0.0535, -0.035, 0.19);
  info.butt = [0, -0.012, 0.234];
  info.magHome.set(0, -0.128, 0.056);
  info.buildMag = (parent, ext) => { rb(parent, M.dark, 0, 0.05 - 0.055 * ext, 0, 0.028, 0.11 * ext, 0.032, 0.003); rb(parent, B, 0, -0.005 - 0.11 * (ext - 1), 0, 0.034, 0.008, 0.044, 0.003); };
  info.magAxis = new V3(0, -1, 0.07); info.magGrip = new V3(0, -0.01, 0.0);
  info.gripR.set(0, -0.06, 0.054); info.gripL.set(0, -0.034, -0.148);
  info.mount.optic = { y: 0.0535, z: -0.035, len: 0.19, D: 0.2 };
  info.mount.muzzle = { x: 0, y: by, z: tip, r: 0.0088 };
  info.mount.under = { y: -0.014, z: -0.1, len: 0.06 };
  info.mount.side = { x: -0.0262, y: 0.02, z: -0.11 };
  info.muzzle.position.set(0, by, tip - 0.01); info.eject.position.set(0.026, 0.03, -0.045);
  info.gripDef = { R: [{ c: [0, -0.07, 0.054], h: [0.018, 0.058, 0.03], r: 0.01, rx: -0.07 }, { c: [0, 0.02, -0.03], h: [0.025, 0.032, 0.13], r: 0.006 }], L: [{ c: [0, -0.036, -0.148], h: [0.01, 0.02, 0.022], r: 0.006 }] };
  info.trigDef = { at: [0.004, -0.028, -0.024], xTip: -0.004, guard: [{ c: [0, -0.044, -0.022], h: [0.0042, 0.0042, 0.04], r: 0.002 }] };
};
TC_MOD.bacamarte = (c) => { // Coach Gun, dois canos lado a lado
  const { g, M, info } = c, K = M.rubber, B = M.blued || M.metal, W = M.wood || M.poly, sx2 = [-1, 1], by = 0.03, rC = 0.0118, tip = -0.53, sy = 0.058; // a linha de visada passa acima da báscula (no print a alavanca tapava a mira)
  info.sightY = sy; info.adsZ = 0.078; // o olho na báscula (no print, com 0,16 a coronha tomava a metade de baixo da tela)
  // báscula, alavanca de abrir, trava no topo, dobradiça e dois gatilhos
  prof(g, B, [[-0.07, 0.008, 0.002], [-0.07, 0.045, 0.003], [0.036, 0.045, 0.004], [0.062, 0.03, 0.01], [0.062, 0.0, 0.004], [0.022, -0.013, 0.006], [-0.07, -0.013, 0.004]], 0.045, 0, 0.003, 0.003);
  for (const sx of sx2) rb(g, M.dark, sx * 0.0228, 0.016, -0.01, 0.0012, 0.03, 0.07, 0.006);
  cy(g, M.dark, 0, -0.006, -0.066, 0.006, 0.047, 0, 0, Math.PI / 2);
  rb(g, M.blued || M.dark, 0.006, 0.0465, 0.048, 0.008, 0.003, 0.04, 0.0012, 0, 0.35, 0);
  rb(g, M.dark, 0, 0.0455, 0.074, 0.007, 0.002, 0.014, 0.0008);
  guard(g, B, -0.014, 0.064, -0.013, -0.044, 0.004);
  for (const [z, a] of [[0.002, 0.15], [0.026, 0.3]]) rb(g, M.dark, 0, -0.026, z, 0.005, 0.022, 0.004, 0.0015, a);
  // canos, fita entre eles com a conta de latão, bocas e almas
  for (const sx of sx2) { cz(g, B, sx * rC, by, (tip - 0.068) / 2, rC, -0.068 - tip); cz(g, M.dark, sx * rC, by, tip + 0.002, rC + 0.0004, 0.004); cz(g, K, sx * rC, by, tip - 0.0001, rC - 0.0022, 0.0006); }
  rb(g, M.dark, 0, by + rC + 0.001, (tip - 0.068) / 2, 0.009, 0.004, -0.068 - tip, 0.001);
  rb(g, M.dark, 0, by - rC - 0.001, (tip - 0.3) / 2, 0.007, 0.004, -0.3 - tip, 0.001);
  rb(g, M.dark, 0, (by + rC + 0.003 + sy - 0.002) / 2, tip + 0.012, 0.003, sy - 0.002 - (by + rC + 0.003), 0.004, 0.001); // pino da conta
  part(g, new THREE.SphereGeometry(1, 10, 8), M.brass, 0, sy - 0.001, tip + 0.012, 0.0024, 0.0024, 0.0024);
  for (const z of [-0.08, -0.31]) rb(g, M.steel, 0, by, z, 0.0012, 0.012, 0.004, 0.0005);
  // telha de madeira embaixo dos canos, com a trava dela
  prof(g, W, [[-0.072, 0.024, 0.002], [-0.072, -0.004, 0.006], [-0.26, -0.002, 0.012], [-0.29, 0.012, 0.008], [-0.29, 0.024, 0.002]], 0.05, 0, 0.004, 0.004);
  rb(g, M.steel, 0, -0.004, -0.2, 0.012, 0.004, 0.018, 0.002);
  // coronha de madeira com empunhadura de pistola, tampa e soleira de borracha
  prof(g, W, [[0.058, 0.043, 0.003], [0.14, 0.041, 0.012], [0.36, 0.027, 0.008], [0.372, 0.026, 0.003], [0.372, -0.098, 0.004], [0.36, -0.1, 0.006], [0.25, -0.058, 0.03], [0.165, -0.032, 0.012], [0.142, -0.038, 0.008], [0.128, -0.084, 0.006], [0.098, -0.09, 0.006], [0.08, -0.04, 0.012], [0.062, -0.012, 0.003]], 0.04, 0, 0.004, 0.004);
  rb(g, M.dark, 0, -0.089, 0.113, 0.032, 0.005, 0.028, 0.003, -0.15);
  for (const sx of sx2) for (let k = 0; k < 6; k++) rb(g, M.dark, sx * 0.0202, -0.042 - k * 0.0075, 0.104 + k * 0.003, 0.0008, 0.0012, 0.026, 0.0004, 0.3);
  rb(g, K, 0, -0.036, 0.377, 0.042, 0.126, 0.01, 0.004);
  if (c.optic) rail(g, M, 0, by + rC + 0.005, -0.16, 0.12);
  info.butt = [0, -0.036, 0.382];
  info.magHome.set(0, by, -0.06);
  info.buildMag = (parent) => { for (const sx of sx2) { cz(parent, SHELL_RED, sx * rC, 0, 0.025, 0.0108, 0.05); cz(parent, M.brass, sx * rC, 0, 0.052, 0.0118, 0.006); } };
  info.magAxis = new V3(0, -1, 0); info.magGrip = new V3(0, 0, 0.03);
  info.gripR.set(0, -0.055, 0.108); info.gripL.set(0, 0.006, -0.19);
  info.mount.optic = { y: by + rC + 0.0055, z: -0.16, len: 0.12, D: 0.18 };
  info.mount.muzzle = { x: 0, y: by, z: tip, r: rC * 2 };
  info.mount.under = { y: -0.007, z: -0.2, len: 0.06 };
  info.mount.side = { x: -(2 * rC + 0.001), y: by, z: -0.38 };
  info.muzzle.position.set(0, by, tip - 0.01); info.eject.position.set(0, 0.045, -0.06);
  info.gripDef = { R: [{ c: [0, -0.06, 0.108], h: [0.0165, 0.04, 0.022], r: 0.01, rx: -0.2 }, { c: [0, 0.02, 0.0], h: [0.022, 0.03, 0.07], r: 0.006 }], L: [{ c: [0, 0.008, -0.19], h: [0.026, 0.018, 0.095], r: 0.01 }] };
  info.trigDef = { at: [0.004, -0.025, 0.004], xTip: -0.004, guard: [{ c: [0, -0.042, 0.025], h: [0.0042, 0.0042, 0.038], r: 0.002 }] };
};
TC_MOD.muralha = (c) => { // M249
  const { g, M, info } = c, K = M.rubber, sx2 = [-1, 1], by = 0.03, tip = -0.66, sy = 0.114, zr = 0.058;
  info.sightY = sy; info.adsZ = zr + 0.2;
  // receptor, tampa de alimentação com trilho e trava, abertura da fita à esquerda com balas, manejo à direita
  prof(g, M.dark, [[-0.172, -0.012, 0.003], [-0.172, 0.05, 0.003], [-0.12, 0.06, 0.003], [0.092, 0.06, 0.003], [0.102, 0.05, 0.003], [0.102, -0.012, 0.003]], 0.062, 0, 0.003, 0.003);
  prof(g, M.metal, [[-0.116, 0.06, 0.002], [-0.116, 0.078, 0.004], [0.066, 0.078, 0.004], [0.076, 0.068, 0.004], [0.076, 0.06, 0.002]], 0.056, 0, 0.003, 0.003);
  rail(g, M, 0, 0.082, -0.03, 0.17);
  rb(g, M.metal, 0, 0.066, 0.084, 0.03, 0.01, 0.012, 0.002);
  rb(g, M.polyM || M.poly, -0.031, 0.036, -0.06, 0.0016, 0.026, 0.06, 0.002);
  for (let k = 0; k < 4; k++) cy(g, M.brass, -0.036 - k * 0.002, 0.036, -0.075 + k * 0.01, 0.0028, 0.022, 0, 0, Math.PI / 2);
  for (let k = 0; k < 4; k++) rb(g, M.dark, -0.04 - k * 0.002, 0.036, -0.06, 0.003, 0.012, 0.004, 0.001);
  rb(g, M.metal, 0.034, 0.03, -0.14, 0.008, 0.012, 0.02, 0.003); rb(g, M.dark, 0.0315, 0.03, -0.1, 0.0012, 0.006, 0.09, 0.0005);
  for (const z of [-0.15, 0.0, 0.08]) cy(g, M.dark, 0, 0.0, z, 0.0035, 0.063, 0, 0, Math.PI / 2);
  // grupo do gatilho, empunhadura e guarda-mato
  prof(g, M.poly, [[-0.025, -0.012, 0.002], [0.102, -0.012, 0.002], [0.102, -0.026, 0.004], [-0.025, -0.026, 0.004]], 0.042, 0, 0.003, 0.003);
  gripProf(g, M.poly, 0.044, -0.022, 0.076, -0.124, 0.036, 0.032, 0.003);
  for (const sx of sx2) for (let k = 0; k < 6; k++) rb(g, K, sx * 0.0165, -0.045 - k * 0.012, 0.054 + k * 0.004, 0.001, 0.0016, 0.024, 0.0005, 0.33);
  guard(g, M.dark, -0.04, 0.045, -0.024, -0.052, 0.004);
  rb(g, M.dark, 0, -0.036, -0.006, 0.005, 0.02, 0.004, 0.0015, 0.25);
  // coronha de polímero vazada, soleira de borracha
  prof(g, M.polyM || M.poly, [[0.1, 0.05, 0.004], [0.362, 0.042, 0.006], [0.374, 0.04, 0.003], [0.374, -0.07, 0.004], [0.36, -0.073, 0.006], [0.26, -0.044, 0.02], [0.15, -0.02, 0.01], [0.1, -0.012, 0.003]], 0.042, 0, 0.004, 0.004,
    [[[0.15, 0.034, 0.005], [0.33, 0.03, 0.008], [0.33, -0.036, 0.008], [0.27, -0.024, 0.01], [0.16, 0.0, 0.006]]]);
  rb(g, K, 0, -0.015, 0.378, 0.044, 0.11, 0.008, 0.003);
  // guarda-mão ventilado, escudo térmico furado em cima, cano, bloco de gases e tubo
  prof(g, M.poly, [[-0.172, 0.032, 0.002], [-0.342, 0.032, 0.004], [-0.348, 0.004, 0.006], [-0.172, -0.012, 0.004]], 0.058, 0, 0.004, 0.003);
  for (const sx of sx2) for (let k = 0; k < 6; k++) rb(g, M.dark, sx * 0.0292, 0.012, -0.2 - k * 0.024, 0.0012, 0.012, 0.012, 0.002);
  rb(g, M.metal, 0, by + 0.016, -0.28, 0.03, 0.005, 0.2, 0.002);
  for (let k = 0; k < 8; k++) rb(g, M.dark, 0, by + 0.0187, -0.2 - k * 0.023, 0.016, 0.0012, 0.008, 0.002);
  cz(g, M.metal, 0, by, (tip - 0.172) / 2, 0.0088, -0.172 - tip);
  for (let k = 0; k < 6; k++) rb(g, M.dark, 0, by, -0.5 - k * 0.012, 0.0186, 0.0024, 0.006, 0.0008); // aletas
  rb(g, M.dark, 0, by - 0.018, -0.46, 0.02, 0.03, 0.03, 0.004);
  cz(g, M.dark, 0, by - 0.022, -0.4, 0.0062, 0.12);
  // alça de transporte dobrável sobre o cano
  prof(g, M.dark, [[-0.18, by + 0.019, 0.002], [-0.185, 0.082, 0.01], [-0.3, 0.082, 0.01], [-0.305, by + 0.019, 0.002]], 0.012, 0,
    0.002, 0.002, [[[-0.196, by + 0.024, 0.003], [-0.199, 0.073, 0.006], [-0.288, 0.073, 0.006], [-0.29, by + 0.024, 0.003]]]);
  // bipé dobrado embaixo do cano: garfo, pernas e sapatas
  rb(g, M.dark, 0, by - 0.012, -0.47, 0.03, 0.012, 0.02, 0.004);
  for (const sx of sx2) { cz(g, M.dark, sx * 0.012, by - 0.02, -0.55, 0.0048, 0.15); rb(g, K, sx * 0.012, by - 0.02, -0.627, 0.012, 0.01, 0.016, 0.003); }
  // massa de mira com base e quebra-chamas
  rb(g, M.dark, 0, by + 0.006, -0.6, 0.02, 0.024, 0.024, 0.004);
  prof(g, M.dark, [[-0.612, by + 0.016, 0.002], [-0.588, by + 0.016, 0.002], [-0.594, 0.095, 0.003], [-0.606, 0.095, 0.003]], 0.012, 0, 0.002, 0.002);
  tcMassa(c, -0.6, 0.097, true);
  if (!c.A.muzzle) {
    cz(g, M.dark, 0, by, tip + 0.026, 0.0112, 0.052);
    for (let k = 0; k < 5; k++) { const a = -Math.PI / 2 + k * Math.PI / 4; bx(g, K, Math.sin(a) * 0.0109, by + Math.cos(a) * 0.0109, tip + 0.024, 0.0026, 0.0014, 0.03, 0, 0, -a); }
    cz(g, K, 0, by, tip - 0.0001, 0.0066, 0.0006);
  }
  if (!c.optic) tcAlca(c, zr, 0.0855, IRON.hole.rifle);
  info.butt = [0, -0.024, 0.382];
  // caixa de munição (fita de 100) presa à esquerda, embaixo
  info.magHome.set(0, -0.012, -0.07);
  info.buildMag = (parent, ext) => {
    rb(parent, M.drab || M.poly, -0.014, -0.055 * ext, 0, 0.074, 0.11 * ext, 0.12, 0.008);
    rb(parent, M.dark, -0.014, 0.002, 0, 0.078, 0.008, 0.124, 0.003);
    rb(parent, M.dark, -0.052, -0.04 * ext, 0, 0.004, 0.03, 0.05, 0.002);
    for (let k = 0; k < 5; k++) rb(parent, M.brass, -0.03 + k * 0.002, 0.012 + k * 0.004, 0.0, 0.006, 0.004, 0.03, 0.001);
  };
  info.magAxis = new V3(0, -1, 0); info.magGrip = new V3(-0.014, -0.06, 0.0);
  info.gripR.set(0, -0.045, 0.062); info.gripL.set(0, 0.012, -0.26);
  info.mount.optic = { y: 0.082, z: -0.03, len: 0.17, D: 0.24 };
  info.mount.muzzle = { x: 0, y: by, z: tip, r: 0.0088 };
  if (c.A.under) rail(g, M, 0, -0.0125, -0.27, 0.07); info.mount.under = { y: -0.016, z: -0.27, len: 0.07 };
  info.mount.side = { x: -0.0305, y: 0.012, z: -0.29 };
  info.muzzle.position.set(0, by, tip - 0.01); info.eject.position.set(0.02, -0.014, -0.06);
  info.gripDef = { R: [{ c: [0, -0.072, 0.062], h: [0.0165, 0.052, 0.022], r: 0.01, rx: -0.3 }, { c: [0, 0.024, -0.02], h: [0.031, 0.036, 0.12], r: 0.006 }], L: [{ c: [0, 0.012, -0.26], h: [0.029, 0.024, 0.085], r: 0.008 }] };
  info.trigDef = { at: [0.004, -0.034, -0.002], xTip: -0.004, guard: [{ c: [0, -0.05, 0.002], h: [0.0045, 0.0045, 0.042], r: 0.002 }] };
};
// (2026-11-28, o Thiago: "criar armas novas famosas: HK416, G36, Revolver .357") — mesmos cuidados das outras:
// medidas reais, peças encostadas umas nas outras, mira alinhada (alça e massa na mesma linha de visada).
// Peças do receptor AR-15 (o HK416 é da família): receptor de cima flat-top, receptor de baixo, poço, gatilho e empunhadura.
function tcReceptorAR(c, PG) {
  const { g, M } = c, K = M.rubber, sx2 = [-1, 1];
  prof(g, M.metal, [[-0.106, 0.022, 0.002], [-0.106, 0.064, 0.002], [0.098, 0.064, 0.003], [0.104, 0.058, 0.003], [0.104, 0.022, 0.002]], 0.032, 0, 0.003, 0.002);
  rail(g, M, 0, 0.068, -0.004, 0.198);
  rb(g, M.metal, 0, 0.058, 0.112, 0.03, 0.008, 0.018, 0.002); rb(g, M.metal, -0.018, 0.058, 0.116, 0.008, 0.006, 0.01, 0.002);
  rb(g, K, 0.0161, 0.043, 0.0, 0.0012, 0.017, 0.06, 0.0006); rb(g, M.dark, 0.0168, 0.033, 0.0, 0.0014, 0.0028, 0.064, 0.0006);
  cy(g, M.metal, 0.0185, 0.048, 0.064, 0.0072, 0.026, 0, 0, Math.PI / 2);
  prof(g, M.metal, [[-0.14, 0.022, 0.002], [0.1, 0.022, 0.002], [0.1, 0.006, 0.003], [0.076, -0.004, 0.004], [0.034, -0.006, 0.002], [-0.074, -0.006, 0.002], [-0.08, -0.004, 0.003], [-0.14, -0.004, 0.003]], 0.03, 0, 0.0025, 0.002);
  prof(g, M.metal, [[-0.15, 0.004, 0.002], [-0.08, 0.004, 0.002], [-0.082, -0.034, 0.003], [-0.148, -0.034, 0.003]], 0.036, 0, 0.003, 0.002);
  cy(g, M.dark, 0.0172, 0.004, -0.07, 0.0045, 0.003, 0, 0, Math.PI / 2);
  for (const sx of sx2) { cy(g, M.dark, sx * 0.0158, 0.01, 0.046, 0.0055, 0.003, 0, 0, Math.PI / 2); rb(g, M.dark, sx * 0.0172, 0.016, 0.046, 0.0022, 0.012, 0.004, 0.001, 0.6); }
  rb(g, M.dark, -0.0162, 0.014, -0.06, 0.003, 0.016, 0.008, 0.001); // retém do ferrolho
  for (const z of [-0.12, 0.08]) cy(g, M.dark, 0, 0.012, z, 0.003, 0.031, 0, 0, Math.PI / 2);
  guard(g, M.dark, -0.056, 0.036, -0.006, -0.031, 0.0035);
  rb(g, M.dark, 0, -0.017, -0.012, 0.005, 0.02, 0.004, 0.0015, 0.25);
  gripProf(g, PG || M.poly, 0.04, -0.006, 0.077, -0.114, 0.036, 0.032, 0.004);
  for (const sx of sx2) for (let k = 0; k < 6; k++) rb(g, K, sx * 0.0165, -0.03 - k * 0.012, 0.05 + k * 0.004, 0.001, 0.0016, 0.024, 0.0005, 0.33);
}
TC_MOD.hk416 = (c) => { // HK416 D14.5RS
  const { g, M, info } = c, K = M.rubber, sx2 = [-1, 1], by = 0.037, tip = -0.54, sy = 0.104, zr = 0.084;
  info.sightY = sy; info.adsZ = zr + 0.19;
  tcReceptorAR(c);
  // guarda-mão de trilhos quadrado (flutuante), com trilho em cima, nos lados e embaixo, e a tampa da frente
  const z0 = -0.108, z1 = -0.37, hz = (z0 + z1) / 2, hl = z0 - z1;
  rb(g, M.dark, 0, by, hz, 0.046, 0.054, hl, 0.005);
  rail(g, M, 0, 0.066, hz, hl - 0.006);
  for (const sx of sx2) rail(g, M, sx * 0.0245, by, hz, hl - 0.03, true);
  rb(g, M.dark, 0, by - 0.029, hz, 0.022, 0.006, hl - 0.006, 0.001);
  for (let k = 0; k < Math.floor((hl - 0.01) / 0.012); k++) bx(g, M.dark, 0, by - 0.033, z0 - 0.008 - k * 0.012, 0.024, 0.004, 0.006);
  rb(g, M.metal, 0, by, z1 - 0.004, 0.044, 0.05, 0.008, 0.004);
  for (const sx of sx2) for (let k = 0; k < 4; k++) rb(g, M.metal, sx * 0.0236, by + 0.012, z0 - 0.03 - k * 0.055, 0.0012, 0.008, 0.02, 0.002); // furos de ventilação
  // cano, bloco de gases do pistão (escondido no trilho) e quebra-chamas
  cz(g, M.metal, 0, by, (tip + z1) / 2, 0.0078, z1 - tip);
  if (!c.A.muzzle) {
    cz(g, M.dark, 0, by, tip + 0.022, 0.0106, 0.044);
    for (let k = 0; k < 5; k++) { const a = -Math.PI / 2 + k * Math.PI / 4; bx(g, K, Math.sin(a) * 0.0103, by + Math.cos(a) * 0.0103, tip + 0.02, 0.0026, 0.0014, 0.026, 0, 0, -a); }
    cz(g, K, 0, by, tip - 0.0001, 0.0062, 0.0006);
  }
  // massa de mira dobrável da HK no fim do trilho de cima
  rb(g, M.dark, 0, 0.0715, z1 + 0.02, 0.02, 0.008, 0.026, 0.002);
  tcMassa(c, z1 + 0.02, 0.0755, true);
  // coronha HK: tubo, corpo com apoio de rosto, botão e soleira
  cz(g, M.dark, 0, by, 0.112, 0.0172, 0.016); cz(g, M.metal, 0, by, 0.2, 0.0149, 0.18);
  prof(g, M.polyM || M.poly, [[0.17, 0.062, 0.004], [0.3, 0.06, 0.004], [0.312, 0.054, 0.002], [0.312, -0.064, 0.004], [0.298, -0.067, 0.006], [0.25, -0.034, 0.012], [0.2, -0.014, 0.008], [0.17, -0.006, 0.004]], 0.046, 0, 0.004, 0.004);
  for (const sx of sx2) rb(g, M.poly, sx * 0.0232, 0.024, 0.24, 0.0012, 0.03, 0.1, 0.006); // recorte do apoio de rosto
  rb(g, K, 0, -0.005, 0.316, 0.046, 0.12, 0.008, 0.004);
  part(g, G_TOR, M.metal, 0, -0.05, 0.27, 0.007, 0.007, 0.007, 0, Math.PI / 2, 0);
  if (!c.optic) tcAlca(c, zr, 0.0745, IRON.hole.rifle);
  info.butt = [0, -0.005, 0.32];
  info.magHome.set(0, -0.021, -0.115); info.buildMag = (parent, ext) => curvedMag(parent, M, 5, 0.112 * ext, 0.026, 0.062, 0.28, M.gray);
  info.magAxis = new V3(0, -0.99, -0.12); info.magGrip = new V3(0, -0.07, -0.012);
  info.gripR.set(0, -0.03, 0.062); info.gripL.set(0, by - 0.01, -0.24);
  info.mount.optic = { y: 0.071, z: -0.08, len: 0.32, D: 0.2675 };
  info.mount.muzzle = { x: 0, y: by, z: tip, r: 0.0078 };
  info.mount.under = { y: by - 0.031, z: -0.26, len: 0.1 };
  info.mount.side = { x: -0.028, y: by, z: -0.3 };
  info.muzzle.position.set(0, by, tip - 0.01); info.eject.position.set(0.02, 0.043, 0.0);
  info.gripDef = { R: [{ c: [0, -0.04, 0.06], h: [0.0165, 0.052, 0.022], r: 0.01, rx: -0.33 }, { c: [0, 0.006, -0.03], h: [0.015, 0.017, 0.12], r: 0.006 }], L: [{ c: [0, by, -0.24], h: [0.023, 0.027, 0.09], r: 0.006 }] };
  info.trigDef = { at: [0.004, -0.023, -0.016], xTip: -0.004, guard: [{ c: [0, -0.03, -0.01], h: [0.0045, 0.0045, 0.046], r: 0.002 }] };
};
TC_MOD.g36 = (c) => { // HK G36
  const { g, M, info } = c, K = M.rubber, P = M.polyM || M.poly, sx2 = [-1, 1], by = 0.034, tip = -0.63, sy = 0.132, zr = 0.07;
  info.sightY = sy; info.adsZ = zr + 0.19;
  // corpo de polímero (receptor e guarda-mão numa peça só), furos de ventilação, costura e pinos
  prof(g, P, [[-0.375, 0.006, 0.008], [-0.375, 0.05, 0.006], [0.104, 0.05, 0.004], [0.11, 0.044, 0.003], [0.11, -0.01, 0.003], [-0.09, -0.012, 0.003], [-0.12, -0.002, 0.008], [-0.36, -0.002, 0.008]], 0.048, 0, 0.004, 0.004);
  for (const sx of sx2) for (let k = 0; k < 8; k++) rb(g, M.dark, sx * 0.0242, 0.026, -0.14 - k * 0.028, 0.0012, 0.022, 0.012, 0.004);
  for (const sx of sx2) rb(g, M.dark, sx * 0.0242, 0.002, 0.0, 0.0012, 0.0016, 0.2, 0.0005);
  for (const z of [-0.1, -0.03, 0.06]) cy(g, M.metal, 0, 0.012, z, 0.0032, 0.05, 0, 0, Math.PI / 2);
  rb(g, M.dark, 0.0245, 0.034, -0.02, 0.0012, 0.016, 0.06, 0.0006); // janela de ejeção
  // alça de transporte com a janela, a luneta embutida atrás e trilho em cima
  prof(g, P, [[-0.135, 0.05, 0.002], [-0.135, 0.104, 0.008], [0.088, 0.104, 0.008], [0.1, 0.092, 0.006], [0.1, 0.05, 0.002]], 0.036, 0, 0.004, 0.004,
    [[[-0.112, 0.058, 0.004], [-0.112, 0.088, 0.008], [0.012, 0.088, 0.008], [0.012, 0.058, 0.004]]]);
  cz(g, P, 0, 0.081, 0.062, 0.02, 0.07); cz(g, M.dark, 0, 0.081, 0.098, 0.016, 0.004);
  rail(g, M, 0, 0.108, -0.02, 0.17);
  rb(g, M.dark, 0, 0.054, -0.06, 0.05, 0.006, 0.012, 0.002, 0, 0.0, 0); // manejo dobrável embaixo da alça
  // empunhadura com o guarda-mato grande de uma peça só, seletor dos dois lados
  gripProf(g, P, 0.042, -0.01, 0.08, -0.118, 0.038, 0.034, 0.004);
  prof(g, P, [[-0.06, -0.01, 0.002], [-0.062, -0.04, 0.008], [0.048, -0.042, 0.006], [0.05, -0.01, 0.002]], 0.03, 0, 0.003, 0.003,
    [[[-0.052, -0.014, 0.002], [-0.052, -0.033, 0.006], [0.04, -0.034, 0.004], [0.04, -0.014, 0.002]]]);
  rb(g, M.dark, 0, -0.022, -0.016, 0.005, 0.018, 0.004, 0.0015, 0.25);
  for (const sx of sx2) { cy(g, M.dark, sx * 0.0248, 0.012, 0.045, 0.006, 0.003, 0, 0, Math.PI / 2); rb(g, M.dark, sx * 0.0262, 0.019, 0.045, 0.002, 0.012, 0.005, 0.001, 0.6); }
  // poço do carregador e trava
  prof(g, P, [[-0.15, -0.002, 0.002], [-0.09, -0.002, 0.002], [-0.088, -0.03, 0.003], [-0.148, -0.03, 0.003]], 0.036, 0, 0.003, 0.002);
  rb(g, M.dark, 0, -0.034, -0.085, 0.014, 0.008, 0.012, 0.002);
  // cano, bloco de gases, argola e quebra-chamas de garras
  cz(g, M.metal, 0, by, (tip - 0.375) / 2, 0.0082, -0.375 - tip);
  rb(g, M.dark, 0, by - 0.002, -0.39, 0.022, 0.026, 0.02, 0.004);
  part(g, G_TOR, M.metal, 0, by - 0.02, -0.39, 0.008, 0.008, 0.008, 0, Math.PI / 2, 0);
  if (!c.A.muzzle) {
    cz(g, M.dark, 0, by, tip + 0.024, 0.0108, 0.048);
    for (let k = 0; k < 4; k++) { const a = Math.PI / 4 + k * Math.PI / 2; bx(g, K, Math.sin(a) * 0.0105, by + Math.cos(a) * 0.0105, tip + 0.012, 0.0028, 0.0014, 0.024, 0, 0, -a); }
    cz(g, K, 0, by, tip - 0.0001, 0.0064, 0.0006);
  }
  // coronha vazada dobrável: dobradiça, armação com o furo grande e soleira
  rb(g, M.dark, 0, 0.02, 0.116, 0.044, 0.06, 0.012, 0.004);
  prof(g, P, [[0.112, 0.05, 0.004], [0.36, 0.044, 0.006], [0.372, 0.04, 0.003], [0.372, -0.074, 0.004], [0.358, -0.077, 0.006], [0.2, -0.03, 0.012], [0.112, -0.012, 0.004]], 0.03, 0, 0.003, 0.003,
    [[[0.14, 0.036, 0.006], [0.346, 0.032, 0.01], [0.346, -0.056, 0.01], [0.21, -0.018, 0.012], [0.14, -0.002, 0.006]]]);
  rb(g, K, 0, -0.017, 0.376, 0.032, 0.116, 0.008, 0.004);
  if (!c.optic) {
    tcAlca(c, zr, 0.112, IRON.hole.rifle);
    rb(g, M.dark, 0, 0.11, -0.118, 0.018, 0.006, 0.02, 0.002); tcMassa(c, -0.118, 0.113, true);
  }
  info.butt = [0, -0.017, 0.38];
  info.magHome.set(0, -0.03, -0.118);
  info.buildMag = (parent, ext) => { const mat = TC_MOD.matG36 || (TC_MOD.matG36 = new THREE.MeshStandardMaterial({ color: 0x5c5648, roughness: 0.35, metalness: 0.05, transparent: true, opacity: 0.78 })); curvedMag(parent, M, 5, 0.11 * ext, 0.027, 0.064, 0.2, mat); for (const sx of sx2) rb(parent, P, sx * 0.0145, -0.03, -0.01, 0.003, 0.012, 0.03, 0.002); };
  info.magAxis = new V3(0, -0.99, -0.1); info.magGrip = new V3(0, -0.07, -0.012);
  info.gripR.set(0, -0.032, 0.064); info.gripL.set(0, by - 0.008, -0.25);
  info.mount.optic = { y: 0.111, z: -0.02, len: 0.16, D: 0.28 };
  info.mount.muzzle = { x: 0, y: by, z: tip, r: 0.0082 };
  info.mount.under = { y: -0.004, z: -0.25, len: 0.12 };
  info.mount.side = { x: -0.0262, y: 0.024, z: -0.3 };
  info.muzzle.position.set(0, by, tip - 0.01); info.eject.position.set(0.026, 0.034, -0.02);
  info.gripDef = { R: [{ c: [0, -0.044, 0.062], h: [0.0175, 0.052, 0.022], r: 0.01, rx: -0.33 }, { c: [0, 0.02, -0.02], h: [0.024, 0.032, 0.12], r: 0.006 }], L: [{ c: [0, 0.024, -0.25], h: [0.024, 0.028, 0.09], r: 0.008 }] };
  info.trigDef = { at: [0.004, -0.026, -0.018], xTip: -0.004, guard: [{ c: [0, -0.038, -0.006], h: [0.0045, 0.0045, 0.05], r: 0.002 }] };
};
TC_MOD.python = (c) => { // revólver .357 (Colt Python, cano de 6")
  const { g, M, info } = c, K = M.rubber, B = M.blued || M.metal, W = M.woodB || M.wood || M.poly, sx2 = [-1, 1], by = 0.027, tip = -0.21, sy = 0.047;
  info.sightY = sy; info.adsZ = 0.41;
  // armação: cinta de cima, janela do tambor, escudo atrás, gatilho e guarda-mato redondo
  prof(g, B, [[-0.062, 0.03, 0.002], [-0.062, 0.039, 0.003], [0.032, 0.039, 0.004], [0.046, 0.03, 0.008], [0.04, 0.004, 0.006], [0.02, -0.004, 0.004], [-0.004, -0.004, 0.003], [-0.012, 0.004, 0.003], [-0.062, 0.004, 0.003]], 0.03, 0, 0.003, 0.003,
    [[[-0.056, 0.008, 0.002], [-0.056, 0.033, 0.002], [-0.014, 0.033, 0.002], [-0.014, 0.008, 0.002]]]);
  guard(g, B, -0.03, 0.022, -0.002, -0.034, 0.0035, 0.004, 0.006);
  rb(g, M.dark, 0, -0.014, -0.008, 0.005, 0.02, 0.004, 0.0015, 0.35);
  // tambor de 6 com caneluras, centrado na janela, e o retém do lado esquerdo
  cz(g, B, 0, 0.0205, -0.035, 0.0185, 0.04, new THREE.CylinderGeometry(1, 1, 1, 24));
  for (let k = 0; k < 6; k++) { const a = (k + 0.5) * TAU / 6; rb(g, M.dark, Math.sin(a) * 0.0183, 0.0205 + Math.cos(a) * 0.0183, -0.037, 0.004, 0.004, 0.026, 0.0015, 0, 0, -a); }
  rb(g, M.dark, -0.0158, 0.028, 0.008, 0.003, 0.008, 0.01, 0.002);
  // cão com espora e a mola
  prof(g, M.dark, [[0.034, 0.031, 0.002], [0.038, 0.037, 0.002], [0.047, 0.04, 0.002], [0.05, 0.037, 0.002], [0.044, 0.034, 0.002], [0.043, 0.031, 0.002]], 0.006, 0, 0.001, 0.0012); // o cão fica abaixo da alça
  // cano com a costela ventilada em cima e o resguardo da vareta embaixo (inteiro, como o do Python)
  cz(g, B, 0, by, (tip - 0.062) / 2, 0.0085, -0.062 - tip);
  rb(g, B, 0, by - 0.012, (tip - 0.062) / 2, 0.015, 0.016, -0.062 - tip, 0.005);
  rb(g, B, 0, by + 0.012, (tip - 0.062) / 2, 0.006, 0.0025, -0.062 - tip, 0.001);
  for (let k = 0; k < 6; k++) rb(g, B, 0, by + 0.0094, -0.075 - k * 0.024, 0.006, 0.0035, 0.008, 0.001);
  cz(g, K, 0, by, tip - 0.0001, 0.0045, 0.0006);
  // massa em rampa na ponta e alça de entalhe na cinta
  prof(g, M.dark, [[tip + 0.002, by + 0.0135], [tip + 0.004, sy, 0.0006], [tip + 0.012, sy, 0.0006], [tip + 0.024, by + 0.0135]], 0.003, 0, 0.0005, 0.0006);
  for (const sx of sx2) rb(g, M.dark, sx * 0.0045, (0.039 + sy + 0.002) / 2, 0.028, 0.004, sy + 0.002 - 0.039, 0.008, 0.0008);
  // empunhadura de madeira com o medalhão e a base
  gripProf(g, W, 0.026, 0.004, 0.066, -0.094, 0.034, 0.032, 0.005);
  for (const sx of sx2) { part(g, G_CYL, M.metal, sx * 0.0168, -0.036, 0.038, 0.005, 0.0012, 0.005, 0, 0, Math.PI / 2); for (let k = 0; k < 5; k++) rb(g, M.dark, sx * 0.0168, -0.056 - k * 0.008, 0.045 + k * 0.0032, 0.0008, 0.0012, 0.022, 0.0004, 0.2); }
  rb(g, B, 0, -0.095, 0.068, 0.03, 0.004, 0.032, 0.002, 0.38);
  info.butt = [0, -0.095, 0.075];
  // as balas aparecem na traseira do tambor (a recarga troca as seis de uma vez)
  info.magHome.set(0, 0.0205, -0.0145);
  info.buildMag = (parent) => { for (let k = 0; k < 6; k++) { const a = k * TAU / 6; cz(parent, M.brass, Math.sin(a) * 0.0115, Math.cos(a) * 0.0115, 0, 0.0047, 0.003); } };
  info.magAxis = new V3(0, -0.6, 0.8); info.magGrip = new V3(0, 0, 0.01);
  info.gripR.set(0, -0.048, 0.044); info.gripL.set(-0.02, -0.058, 0.04);
  info.mount.optic = { y: 0.0405, z: -0.1, len: 0.07, D: 0.4 };
  info.mount.muzzle = { x: 0, y: by, z: tip, r: 0.0085 };
  info.mount.side = { x: 0, y: by - 0.022, z: -0.13, under: true };
  info.muzzle.position.set(0, by, tip - 0.004); info.eject.position.set(0.0, 0.02, -0.015);
  info.gripDef = { R: [{ c: [0, -0.046, 0.046], h: [0.0175, 0.05, 0.02], r: 0.008, rx: -0.38 }, { c: [0, 0.02, -0.03], h: [0.016, 0.022, 0.06], r: 0.004 }] };
  info.gripDef.L = info.gripDef.R;
  info.trigDef = { at: [0.004, -0.012, -0.012], xTip: -0.003, guard: [{ c: [0, -0.024, -0.004], h: [0.0028, 0.012, 0.022], r: 0.0015 }] };
};
function tcModeloArma(c, id) { (TC_MOD[id] || TC_MOD.trinca)(c); }
for (const [id, cfg] of Object.entries(TIRO_CLASSES_CONFIG.novasArmas)) {
  const base = WEAPONS[cfg.base], d = Object.assign({}, base);
  defineGun(id, base.fam, (c) => tcModeloArma(c, id));
  Object.assign(d, { id, key: id, model: id, name: cfg.nome, sound: id, dmg: cfg.dano.slice(), range: cfg.alcance.slice(), rpm: cfg.rpm, mag: cfg.pente, reserve: cfg.reserva,
    reload: cfg.recarga, reloadEmpty: cfg.recargaVazia, recoil: { ...cfg.recuo }, adsTime: cfg.mira, move: cfg.movimento, slots: base.slots.slice(), att: [], camo: null, feel: { ...base.feel }, stats: { ...base.stats }, ai: { ...base.ai } });
  d.unlock = { ...cfg.desbloqueio }; d.base = d;
  if (id === 'trinca') { d.auto = false; d.rajada = cfg.rajada; }
  if (id === 'bacamarte') { delete d.tube; delete d.shellTime; d.auto = false; d.shell = 'shotgun'; }
  WEAPONS[id] = d; FEEL[id] = d.feel; WEAPON_ID_BY_NAME[d.name] = id;
  // Perfil de síntese próprio: a geração é do motor, com parâmetros copiados para não alterar as armas existentes.
  const audioBase = GUNSND[base.sound] || GUNSND.rifle;
  GUNSND[id] = JSON.parse(JSON.stringify(audioBase)); GUNSND[id].bank = id; GUNSND[id].alias = undefined;
  for (const nome of ['crack', 'body', 'knock', 'thump', 'tail']) if (GUNSND[id].dsp[nome]) GUNSND[id].dsp[nome][0] *= cfg.timbre;
  GUN_CLS[id] = GUNSND[id].cls;
  BR_ARMAS.push([id, cfg.pesoLoot]);
}
{
  const tiro = ctlShoot;
  ctlShoot = function (e, agora) {
    const a = e.arms, w = a && armsW(e), d = w && w.def;
    if (d && d.id === 'trinca') {
      if (a.tcRajadaExecutando) a.tcRajadaRestante--;
      else a.tcRajadaRestante = TIRO_CLASSES_CONFIG.novasArmas.trinca.rajada - 1;
      const resultado = tiro(e, agora);
      if (!w.mag) a.tcRajadaRestante = 0;
      if (!a.tcRajadaRestante) a.fireCd = Math.max(a.fireCd, TIRO_CLASSES_CONFIG.novasArmas.trinca.intervaloRajada);
      return resultado;
    }
    return tiro(e, agora);
  };
  const passo = ctlWeapon;
  ctlWeapon = function (e, dt, agora) {
    const a = e.arms, w = a && armsW(e);
    if (a && a.tcRajadaRestante > 0) {
      if (!e.alive || !w || w.def.id !== 'trinca' || a.reload || a.switching > 0 || !w.mag) a.tcRajadaRestante = 0;
      else if (a.fireCd <= dt) { e.input.firePressed = true; a.tcRajadaExecutando = true; }
    }
    try { return passo(e, dt, agora); } finally { if (a) a.tcRajadaExecutando = false; }
  };
}

// As novas armas têm síntese própria, preparada também quando o pacote de
// sons gravados das armas antigas já foi carregado.
{
  const orig = sfxGun, pendentes = new Set();
  sfxGun = function (kind, pos, who) {
    if (TIRO_CLASSES_CONFIG.novasArmas[kind] && AU.ready && AU.ctx && !(AU.gunBufs && AU.gunBufs[kind]) && !pendentes.has(kind)) {
      pendentes.add(kind); gunBuffersBuild(false, [kind]);
    }
    return orig(kind, pos, who);
  };
}

// Ruídos mecânicos sintetizados para as armas próprias.
{
  const original = sfxMech;
  sfxMech = function (tipo, atraso = 0, pos = null, familia = null) {
    const w = !pos && PL.ent && PL.ent.arms && armsW(PL.ent), cfg = w && TIRO_CLASSES_CONFIG.novasArmas[w.def.id];
    if (!cfg || !AU.ready || !['magout', 'magin', 'bolt'].includes(tipo)) return original(tipo, atraso, pos, familia);
    const t = AU.ctx.currentTime + atraso, saida = auOut(null, 0.06, 0.5), freq = cfg.mecanica;
    clack(saida, t, freq, 0.48, 0.06, 130);
    if (tipo !== 'magout') clack(saida, t + 0.055, freq * 1.25, 0.42, 0.055, 140);
    nz(saida, t + 0.018, 0.07, 'lowpass', freq * 0.4, 350, 1, 0.18);
  };
}
