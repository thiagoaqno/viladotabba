/* AIRDROP do Battle royale (2026-11-28, o Thiago: "um sistema de airdrop que cai em lugares aleatórios do mapa a cada 2,5 min de
   partida. No airdrop: a Barrett e a possibilidade de escolher um layout seu. A Barrett, por ser MUITO META, só no airdrop").
   Entra no jogo montado por ferramentas/tiro-frontline.js depois das motos, no mesmo script.
   - a cada BR_AIR.cada s de partida (o relógio da zona, o mesmo em todo o salão) cai uma caixa num ponto de chão sorteado dentro da
     zona que vem (o anfitrião sorteia e avisa os outros). Ela desce de paraquedas de BR_AIR.alto m, com fumaça vermelha
     e um quadrado vermelho no minimapa; um aviso na tela diz que está caindo;
   - no chão, ao lado da caixa, fica uma Barrett M82 (a única do mapa: BR_ARMAS não tem mais ela). Como as outras armas do chão,
     não vai pela rede: quem pega primeiro na sua tela leva;
   - na caixa, a tecla de usar (E; no tablet, o botão Ramasser) dá o SEU LAYOUT: as armas e as granadas da classe escolhida (troque a
     classe no menu de pausa antes de pegar). Cada pessoa pega o seu uma vez por caixa. */
/* (2026-11-28, o Thiago: "hoje ele cai sempre no mesmo lugar... o marcador dele deve ser uma fumaça vermelha")
   - o lugar: a semente do salão é a mesma em toda partida da mesma sala (código + mapa), então a caixa caía sempre igual.
     Agora quem sorteia é o anfitrião (ou esta máquina, fora do online), com sorteio de verdade, num ponto qualquer de chão
     com céu aberto dentro da zona que vem, longe das caixas anteriores; ele manda { k: 'airNovo', n, x, z } e os outros
     criam a caixa ali;
   - o marcador: no lugar do facho de luz amarelo, uma coluna de fumaça vermelha que sobe da caixa (caindo e no chão);
     no minimapa o quadrado ficou vermelho. */
const BR_AIR = { cada: 150, alto: 85, desce: 7, raio: 2.3, lista: [], n: 0, geo: null, fumTex: null, longe: 30 };

function brAirPonto() {
  const z = BR.z, A = z ? z.alvo : null, ceu = (x, zz) => { const y = gy0(x, zz); return Math.abs(groundHeight(x, zz, y + BR_AIR.alto, 0.6) - y) < 0.6; };
  const longe = (x, zz) => BR_AIR.lista.every((a) => hyp(a.x - x, a.z - zz) > BR_AIR.longe);
  if (A && A.r > 4) {
    for (let k = 0; k < 60; k++) {
      const ang = Math.random() * TAU, r = Math.sqrt(Math.random()) * A.r * 0.8, x = A.x + Math.cos(ang) * r, zz = A.z + Math.sin(ang) * r;
      if (Number.isFinite(gy0(x, zz)) && ceu(x, zz) && (k > 40 || longe(x, zz))) return [x, zz];
    }
  }
  const L = spawnField().filter(([x, zz]) => (!A || brDentroZ(A, x, zz, 0.8)) && longe(x, zz)), P = L.length ? L : spawnField();
  return P.length ? P[Math.floor(Math.random() * P.length)] : [0, 0];
}
function brAirFumTex() {
  if (BR_AIR.fumTex) return BR_AIR.fumTex;
  const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d');
  const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.5, 'rgba(255,255,255,.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
  return BR_AIR.fumTex = new THREE.CanvasTexture(c);
}
// a fumaça: bolas que nascem na caixa, sobem, crescem e somem; as mais velhas voltam para baixo (sempre as mesmas 18 bolas)
const BR_AIR_FUM = { n: 18, vida: 7, sobe: 4.5 };
function brAirFumaca(a) {
  a.fum = [];
  for (let k = 0; k < BR_AIR_FUM.n; k++) {
    const m = new THREE.SpriteMaterial({ map: brAirFumTex(), color: 0xd8282a, transparent: true, depthWrite: false, opacity: 0 });
    const sp = new THREE.Sprite(m); sp.frustumCulled = false; scene.add(sp);
    a.fum.push({ sp, t: k * BR_AIR_FUM.vida / BR_AIR_FUM.n, dx: 0, dz: 0 });
  }
}
function brAirFumPasso(a, dt) {
  if (!a.fum) return;
  const p = a.g.position, vento = 0.6;
  for (const b of a.fum) {
    b.t += dt; if (b.t >= BR_AIR_FUM.vida) { b.t -= BR_AIR_FUM.vida; b.dx = (Math.random() - 0.5) * 0.6; b.dz = (Math.random() - 0.5) * 0.6; }
    const u = b.t / BR_AIR_FUM.vida, alto = u * BR_AIR_FUM.vida * BR_AIR_FUM.sobe;
    b.sp.position.set(p.x + b.dx + u * vento * 6, p.y + 1 + alto, p.z + b.dz + u * vento * 3);
    const tam = 1.4 + u * 7; b.sp.scale.set(tam, tam, 1);
    b.sp.material.opacity = Math.min(1, u * 8) * (1 - u) * 0.85;
  }
}
function brAirNovo(n, px, pz) {
  if (BR_AIR.lista.some((a) => a.n === n)) return null;
  const [x, z] = px === undefined ? brAirPonto() : [px, pz], chao = groundHeight(x, z, gy0(x, z) + 200, 0.6);
  const g = new THREE.Group();
  const caixa = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.95, 1.3), new THREE.MeshStandardMaterial({ color: 0x5a6b2e, roughness: 0.7, metalness: 0.2 }));
  caixa.position.y = 0.475; caixa.castShadow = true; g.add(caixa);
  const faixa = new THREE.Mesh(new THREE.BoxGeometry(1.34, 0.2, 1.34), new THREE.MeshStandardMaterial({ color: 0xf0b020, roughness: 0.6, emissive: 0xf0b020, emissiveIntensity: 0.3 }));
  faixa.position.y = 0.6; g.add(faixa);
  const para = new THREE.Mesh(new THREE.SphereGeometry(2.4, 16, 6, 0, TAU, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0xe8e2d0, roughness: 0.8, side: THREE.DoubleSide }));
  para.scale.y = 0.55; para.position.y = 4.2; g.add(para);
  g.position.set(x, chao + BR_AIR.alto, z); scene.add(g);
  const a = { n, x, z, chao, g, para, pousou: false, pegou: false };
  BR_AIR.lista.push(a); brAirFumaca(a);
  if (MATCH.online && brMotoHost()) netEvent({ k: 'airNovo', n, x: Math.round(x * 100) / 100, z: Math.round(z * 100) / 100 }, PL.ent);
  hudMsg('Airdrop caindo! Siga a fumaça vermelha (quadrado vermelho no minimapa)', 'xp', 4.5);
  return a;
}
function brAirPousar(a) {
  a.pousou = true; a.g.position.y = a.chao; a.para.visible = false;
  const def = WEAPONS.m82; if (!def) return;
  const q = new THREE.Quaternion().setFromAxisAngle(UP, (a.n * 1.7) % TAU);
  dropWeapon(def, def.mag, def.mag * 3, new V3(a.x + 1.4, a.chao + 0.6, a.z), q, new V3(0, 0.2, 0));
}
function brAirLimpa() { for (const a of BR_AIR.lista) { scene.remove(a.g); for (const b of a.fum || []) { scene.remove(b.sp); b.sp.material.dispose(); } } BR_AIR.lista = []; BR_AIR.n = 0; }
function brAirPasso(dt) {
  if (!BR.on || MATCH.state !== 'playing' || !BR.plano) return;
  const t = Math.max(0, BR.T0 - MATCH.timeLeft), deve = Math.floor(t / BR_AIR.cada);
  // quem sorteia é o anfitrião; os outros esperam o airNovo dele
  if (!MATCH.online || brMotoHost()) while (BR_AIR.n < deve) { BR_AIR.n++; brAirNovo(BR_AIR.n); }
  for (const a of BR_AIR.lista) {
    brAirFumPasso(a, dt);
    if (a.pousou) continue;
    a.g.position.y = Math.max(a.chao, a.g.position.y - BR_AIR.desce * dt);
    if (a.g.position.y <= a.chao + 0.01) brAirPousar(a);
  }
}
// a caixa mais perto do jogador, pousada e ainda com o layout dele
function brAirPerto() {
  const e = PL.ent; if (!BR.on || !e || !e.alive || e.brQueda || e.brCaido || MATCH.state !== 'playing') return null;
  for (const a of BR_AIR.lista) if (a.pousou && !a.pegou && hyp(a.x - e.pos.x, a.z - e.pos.z) < BR_AIR.raio && Math.abs(a.chao - e.pos.y) < 1.6) return a;
  return null;
}
function brAirPegar(a) {
  classFix(); PL.classIdx = Settings.loadout;
  const ids = classWeapons(PL.classIdx), A = PL.ent.arms; if (!ids || !ids.length) return;
  A.slots = ids.map((def) => ({ def, mag: def.mag, reserve: def.reserve })); A.cur = 0; A.reload = null; A.switching = 0;
  vmEquip(A.slots[0].def); VM.lowerTarget = 0;
  const C = CLASSES[PL.classIdx]; if (C) { PL.nades = C.nades; PL.nadeType = NADE_TYPES[C.nade] ? C.nade : 'frag'; }
  a.pegou = true; sfxMech('pickup');
  hudMsg('Seu layout: ' + A.slots.map((s) => s.def.name).join(' + '), 'xp', 3);
}
// o minimapa: um quadrado amarelo em cada caixa (piscando enquanto cai)
function brAirMinimapa(g, s) {
  for (const a of BR_AIR.lista) {
    if (!a.pousou && Math.floor(MATCH.time * 3) % 2) continue;
    g.save(); g.fillStyle = a.pegou ? 'rgba(216,40,42,0.45)' : '#d8282a'; g.strokeStyle = 'rgba(0,0,0,0.8)'; g.lineWidth = 1.2;
    g.fillRect(a.x * s - 4.5, a.z * s - 4.5, 9, 9); g.strokeRect(a.x * s - 4.5, a.z * s - 4.5, 9, 9); g.restore();
  }
}
{
  // a Barrett só no airdrop: fora das armas do chão
  for (let i = BR_ARMAS.length - 1; i >= 0; i--) if (BR_ARMAS[i][0] === 'm82') BR_ARMAS.splice(i, 1);
  const inicio0 = brInicio;
  brInicio = function () { brAirLimpa(); inicio0(); BR.semente = MATCH.online ? brHash(String(netCodeNow() || '') + '|' + CURMAP.id + '|air') : (Math.random() * 4294967296) >>> 0; };
  const limpa0 = brLimpa;
  brLimpa = function () { brAirLimpa(); limpa0(); };
  const passo0 = brUpdate;
  brUpdate = function (dt) { passo0(dt); brAirPasso(dt); };
  const mm0 = brMinimapa;
  brMinimapa = function (g, s) { mm0(g, s); if (BR.on) brAirMinimapa(g, s); };
  const uso0 = mechaUse;
  mechaUse = function () { const a = brAirPerto(); if (a) { brAirPegar(a); return true; } return uso0(); };
  const perto0 = mechaNear;
  mechaNear = function () { return perto0() || brAirPerto() || null; };
  const rede0 = netEventIn;
  netEventIn = function (e, ev) {
    if (!ev || ev.k !== 'airNovo') return rede0(e, ev);
    if (BR.on && !brMotoHost() && e && netIdOf(e) === NET.hostId && Number.isFinite(ev.x) && Number.isFinite(ev.z) && Number.isInteger(ev.n)) {
      BR_AIR.n = Math.max(BR_AIR.n, ev.n); brAirNovo(ev.n, ev.x, ev.z);
    }
  };
  const aviso0 = mechaPrompt;
  mechaPrompt = function () { if (brAirPerto()) return `${actGlyph('use')} Pegar o seu layout (airdrop)`; return aviso0(); };
}
