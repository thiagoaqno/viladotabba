/* Animações de usar placa e seringa no battle royale (2026-11-28, o Thiago: "preciso de uma animação pra placas e uso
   de seringa de vida"). Entra no jogo montado por ferramentas/tiro-frontline.js depois dos outros módulos do BR.
   - os objetos ficam na cena da arma em primeira pessoa (vmScene, coordenadas da câmera), então nunca entram na parede;
   - enquanto anima, a arma abaixa (VM.lowerTarget) e volta no fim;
   - placa: agora leva BR_ANIM.placa s (antes era na hora). A placa sobe, é encaixada no peito e o colete enche no fim;
     atirar, cair ou morrer cancela e a placa volta para a bolsa;
   - seringa: o tempo e o cancelamento são os da cura (TC_JOGO.cura, ferramentas/tiro-classes/jogo.js); aqui só o desenho:
     ela sobe, vira a agulha para baixo, espeta e o êmbolo desce até o fim. */
const BR_ANIM = { placa: 1.5, obj: null, tipo: '', t: 0, dur: 1, fimCb: null, tiro: 0, placaM: null, seringaM: null, liquido: null, embolo: null };
function brAnimModelos() {
  if (BR_ANIM.obj) return;
  const raiz = new THREE.Group(); raiz.visible = false; vmScene.add(raiz); BR_ANIM.obj = raiz;
  const std = (cor, extra) => new THREE.MeshStandardMaterial(Object.assign({ color: cor, roughness: 0.7, metalness: 0.1 }, extra || {}));
  // placa: chapa de cerâmica escura com borda de borracha e alça
  const placa = new THREE.Group();
  const chapa = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.26, 0.022), std(0x3b4046, { roughness: 0.55 })); placa.add(chapa);
  const borda = new THREE.Mesh(new THREE.BoxGeometry(0.212, 0.272, 0.014), std(0x16181b)); borda.position.z = -0.006; placa.add(borda);
  const faixa = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.03, 0.024), std(0xc9a23a, { roughness: 0.5 })); faixa.position.y = 0.07; placa.add(faixa);
  const alca = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.018, 0.03), std(0x16181b)); alca.position.set(0, -0.135, 0.01); placa.add(alca);
  placa.scale.setScalar(0.8); raiz.add(placa); BR_ANIM.placaM = placa;
  // seringa: corpo transparente com líquido vermelho, êmbolo, agulha e asas
  const ser = new THREE.Group();
  const corpo = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.14, 14, 1, true), std(0xe8eef2, { transparent: true, opacity: 0.35, roughness: 0.15 })); ser.add(corpo);
  const liq = new THREE.Mesh(new THREE.CylinderGeometry(0.013, 0.013, 1, 12), new THREE.MeshStandardMaterial({ color: 0xd8282a, emissive: 0x5a0808, roughness: 0.3 }));
  ser.add(liq); BR_ANIM.liquido = liq;
  const emb = new THREE.Group();
  const haste = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.13, 6), std(0xdedede)); haste.position.y = 0.065; emb.add(haste);
  const botao = new THREE.Mesh(new THREE.CylinderGeometry(0.019, 0.019, 0.006, 14), std(0xdedede)); botao.position.y = 0.13; emb.add(botao);
  ser.add(emb); BR_ANIM.embolo = emb;
  const asa = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.005, 0.02), std(0xdedede)); asa.position.y = 0.07; ser.add(asa);
  const bico = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.012, 0.016, 10), std(0xdedede)); bico.position.y = -0.078; ser.add(bico);
  const agulha = new THREE.Mesh(new THREE.CylinderGeometry(0.0012, 0.0012, 0.05, 5), std(0xc0c4c8, { metalness: 0.9, roughness: 0.2 })); agulha.position.y = -0.11; ser.add(agulha);
  raiz.add(ser); BR_ANIM.seringaM = ser;
}
const brAnimSuave = (u) => u * u * (3 - 2 * u);
function brAnimInicia(tipo, dur, fimCb) {
  brAnimModelos();
  Object.assign(BR_ANIM, { tipo, t: 0, dur: Math.max(0.3, dur), fimCb, tiro: PL.ent.lastShotT });
  BR_ANIM.obj.visible = true; BR_ANIM.placaM.visible = tipo === 'colete'; BR_ANIM.seringaM.visible = tipo === 'cura';
  VM.lowerTarget = 1;
}
function brAnimPara(ok) {
  if (!BR_ANIM.tipo) return;
  const cb = BR_ANIM.fimCb; BR_ANIM.tipo = ''; BR_ANIM.fimCb = null; BR_ANIM.obj.visible = false;
  const semArma = typeof TC_JOGO !== 'undefined' && TC_JOGO.semArma && !BR.on;
  VM.lowerTarget = semArma ? 1 : 0;
  if (ok && cb) cb();
}
function brAnimPasso(dt) {
  // a seringa segue a cura (o tempo, o fim e o cancelamento são de lá)
  const cura = typeof TC_JOGO !== 'undefined' ? TC_JOGO.cura : null;
  if (cura && !BR_ANIM.tipo) brAnimInicia('cura', cura.fim - MATCH.time, null);
  if (BR_ANIM.tipo === 'cura' && !cura) brAnimPara(false);
  if (!BR_ANIM.tipo) return;
  const e = PL.ent;
  if (BR_ANIM.tipo === 'colete' && (!BR.on || MATCH.state !== 'playing' || !e.alive || e.brCaido || e.lastShotT !== BR_ANIM.tiro || (typeof brTatPode === 'function' && !brTatPode()))) {
    hudMsg('Placa cancelada', 'neutral', 1.2); brAnimPara(false); return;
  }
  BR_ANIM.t += dt; const u = Math.min(1, BR_ANIM.t / BR_ANIM.dur);
  if (BR_ANIM.tipo === 'colete') {
    // sobe (0-0,3), segura olhando (0,3-0,7), encaixa no peito: desce e vem para a câmera (0,7-1)
    const P = BR_ANIM.placaM, a = brAnimSuave(Math.min(1, u / 0.3)), b = brAnimSuave(Math.max(0, (u - 0.7) / 0.3));
    P.position.set(0.07 - 0.04 * b, -0.5 + 0.28 * a - 0.24 * b, -0.68 + 0.22 * b); // (2026-11-28) mais longe e de lado: no print a placa tapava a tela
    P.rotation.set(-0.5 + 0.38 * a + 0.9 * b, 0.25 - 0.25 * a, 0.18 - 0.18 * a);
    if (u >= 1) brAnimPara(true);
  } else {
    // sobe (0-0,25), vira a agulha para baixo (0,25-0,4), espeta (0,4-0,5), o êmbolo desce (0,5-0,9), sai (0,9-1)
    const S = BR_ANIM.seringaM, a = brAnimSuave(Math.min(1, u / 0.25)), v = brAnimSuave(Math.min(1, Math.max(0, (u - 0.25) / 0.15)));
    const esp = brAnimSuave(Math.min(1, Math.max(0, (u - 0.4) / 0.1))), emp = Math.min(1, Math.max(0, (u - 0.5) / 0.4)), sai = brAnimSuave(Math.max(0, (u - 0.9) / 0.1));
    S.position.set(0.1 - 0.05 * v, -0.4 + 0.24 * a - 0.05 * esp - 0.25 * sai, -0.45);
    S.rotation.set(0.2 * v, 0, -1.25 + 0.95 * v);
    const cheio = 1 - emp, alt = 0.12 * Math.max(0.02, cheio);
    BR_ANIM.liquido.scale.y = alt; BR_ANIM.liquido.position.y = -0.065 + alt / 2;
    BR_ANIM.embolo.position.y = -0.003 - 0.115 * emp + 0.07;
  }
}
{
  // placa com tempo: o desconto da bolsa e o colete acontecem no fim da animação
  const usa0 = brTatUsa;
  brTatUsa = function (tipo) {
    if (tipo !== 'colete') return usa0(tipo);
    const e = PL.ent, b = e.brBolsa;
    if (BR_ANIM.tipo || (typeof brTatPode === 'function' && !brTatPode()) || !b || !b.colete) return usa0(tipo);
    if ((e.brColete || 0) >= BR_CAIXAS.colete.max) return usa0(tipo); // "Colete cheio" sai de lá
    brAnimInicia('colete', BR_ANIM.placa, () => usa0('colete'));
  };
  const hud0 = updateHud;
  updateHud = function (dt, ...resto) { const r = hud0(dt, ...resto); try { brAnimPasso(typeof dt === 'number' ? dt : 1 / 60); } catch (_) { /* a animação nunca derruba o jogo */ } return r; };
  const limpa0 = brLimpa;
  brLimpa = function () { brAnimPara(false); return limpa0(); };
}
