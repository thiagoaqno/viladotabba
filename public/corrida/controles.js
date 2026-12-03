// Corrida da Galera — teclado, botões na tela, câmeras e controle (Gamepad API).
import { $, store, toast } from "./estado.js";
import { race, keys, respawn } from "./jogo.js";
import { useItem } from "./itens.js";
import { alternarPedido, escolherComposto } from "./box.js";
import { E, carOf, me, act } from "./estado.js";
import { rotacao, NUM } from "./cambio.js";
import { Sound } from "./sons.js";
import { ORDEM, NOMES, usavel, camEstado } from "./cameras.js";
import { menuBoxTecla, menuBoxPad } from "./box-menu.js";
import { mfd, mfdTecla, mfdPad, mfdAtivo, acoes, teclaBox, digitoPneu, cancelarBoxTecla, abrirPedidos } from "./mfd.js";
import { acoesDaTecla, botoesDe, ui, volante } from "./teclas.js";
import { abrirTeclas } from "./teclas-ui.js";
import { alternarAcerto } from "./acerto.js";
import { abrirCamera, fecharCamera, cameraAberta } from "./camera-ui.js";
import { estiloHud, definirEstiloHud, ESTILOS_HUD } from "./hud-telemetria.js";
import { comecarVoz } from "./voz.js"; // o Jeff: aperta (Caps Lock), fala, e ele fecha sozinho

// os atalhos (teclas.js, grupo "Atalhos"): fazem o mesmo que o botão de cada coisa
const ATALHOS = {
  torre: () => acoes.torreAlternar && acoes.torreAlternar(),
  mapa: () => acoes.mapaAlternar && acoes.mapaAlternar(),
  som: () => { const b = $("btnSound"); if (b) b.click(); },
  radio: () => { if (window.Radio) toast(window.Radio.silenciar() ? "Rádio desligado" : "Rádio ligado"); },
  telaCheia: () => { try { document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen(); } catch (e) {} },
  controles: () => abrirTeclas(),
  acerto: () => alternarAcerto(),
};

// H: passa pelos estilos do HUD (novo, telemetria e clássico: hud-telemetria.js, ESTILOS_HUD) e depois "sem HUD" (a pista limpa) e volta ao
// novo. O estilo fica guardado; o "sem HUD" vale só nesta corrida, para ninguém abrir o jogo com a tela vazia sem saber por quê.
function trocarHud() {
  const r = $("race"); if (!r) return;
  if (r.classList.contains("sem-hud")) { r.classList.remove("sem-hud"); definirEstiloHud(ESTILOS_HUD[0][0]); toast("HUD " + ESTILOS_HUD[0][1]); return; }
  const i = ESTILOS_HUD.findIndex(([k]) => k === estiloHud());
  if (i >= ESTILOS_HUD.length - 1) { r.classList.add("sem-hud"); toast("Sem HUD (H de novo volta)"); return; }
  definirEstiloHud(ESTILOS_HUD[i + 1][0]); toast("HUD " + ESTILOS_HUD[i + 1][1]);
}

// câmbio manual: Shift sobe, Ctrl direito desce (redução que estouraria o giro não entra)
export function trocarMarcha(d) {
  if (!race || !E.S || E.S.config.cambio !== "manual" || !me()) return;
  const g = Math.max(1, Math.min(NUM, (race.marcha || 1) + d));
  if (g === race.marcha) return;
  if (d < 0 && rotacao(race.car.v, carOf(me()).vmax, g) > 1.04) { Sound.pop(); return; }
  race.marcha = g; if (E.S.config.regras !== "f1") Sound.troca(d);
}

// teclado: o que cada tecla faz vem de teclas.js (padrão e o que o jogador remapeou na tela Controles). Os padrões: W A S D pilotam e as setas são
// do MFD (mfd.js). Fora do HUD de F1 (arcade, classificação) não há MFD e as setas seguem esterçando, como sempre.
const SETAS = { ArrowUp: "gas", ArrowDown: "freio", ArrowLeft: "esq", ArrowRight: "dir" };
const PILOTO = { gas: "gas", freio: "brake", esq: "left", dir: "right" };
const PNEUS = { pneu1: "macio", pneu2: "medio", pneu3: "duro", pneu4: "chuva", pneu5: "intermediario" };
document.addEventListener("keydown", (e) => {
  if (!race || e.target.tagName === "INPUT" || ui.aberto) return;
  if (menuBoxTecla(e)) return; // com o menu do box aberto (o carro parado na garagem) as teclas são só dele
  if (mfdTecla(e)) return; // as ações do MFD (páginas, linhas, valor, abrir, confirmar)
  const ids = acoesDaTecla(e.code).slice(); if (!mfdAtivo() && SETAS[e.code] && !ids.includes(SETAS[e.code])) ids.push(SETAS[e.code]);
  for (const id of ids) {
    if (PILOTO[id]) { keys[PILOTO[id]] = true; e.preventDefault(); }
    else if (id === "olharTras") { keys.olharTras = true; e.preventDefault(); }
    else if (id === "voz") { e.preventDefault(); if (!e.repeat) { comecarVoz(); if (mfdAtivo()) abrirPedidos(); } } // (e abre a aba Pedidos, com tudo o que dá para pedir)
    else if (e.repeat) continue;
    else if (id === "marchaMais") { e.preventDefault(); trocarMarcha(1); }
    else if (id === "marchaMenos") { e.preventDefault(); trocarMarcha(-1); }
    else if (id === "respawn") respawn();
    else if (id === "box") teclaBox();
    else if (id === "cancelarBox") cancelarBoxTecla();
    else if (PNEUS[id]) { if (!digitoPneu(PNEUS[id])) escolherComposto(PNEUS[id]); }
    else if (id === "camera") nextCam();
    else if (id === "cameraAjuste") { e.preventDefault(); cameraAberta() ? fecharCamera() : abrirCamera(); }
    else if (id === "hud") { e.preventDefault(); trocarHud(); }
    else if (ATALHOS[id]) { e.preventDefault(); ATALHOS[id](); }
    else if (id === "ers") { if (E.S?.config.regras === "f1") { keys.ers = true; e.preventDefault(); } else { e.preventDefault(); useItem(keys.brake); } }
    else if (id === "item") { e.preventDefault(); useItem(keys.brake); }
  }
});
// câmeras (cameras.js): cockpit, onboard (T-cam), bico, perseguição próxima, perseguição afastada, aérea e TV. C (ou o botão 🎥,
// ou Y no controle) troca, mostra o nome da câmera e o jogo lembra a última escolhida (os ids antigos "perto", "longe", "cockpit" e "cima" seguem valendo).
export let camMode = ORDEM.includes(store.get("corrida:cam")) ? store.get("corrida:cam") : "perto";
export function nextCam(d = 1) {
  // segue a partir da câmera que se vê (quem só assiste ou já recebeu a bandeirada está na TV sem ter escolhido), pulando as que quem só assiste não tem
  let i = ORDEM.indexOf(camEstado.modo || camMode);
  for (let k = 0; k < ORDEM.length; k++) { i = (i + (d < 0 ? ORDEM.length - 1 : 1)) % ORDEM.length; if (usavel(ORDEM[i], camEstado.assistindo)) break; }
  irParaCamera(ORDEM[i]);
}
// põe a câmera `id` (o ciclo C e a tela de ajuste da câmera usam)
function irParaCamera(id) {
  if (!ORDEM.includes(id)) return;
  camMode = id; camEstado.modo = camMode;
  try { store.set("corrida:cam", camMode); } catch (e) {}
  if (race) { race.cam.pos = null; race.cam.tvI = null; race.camTv = false; }
  toast("🎥 " + NOMES[camMode], 1600);
}
acoes.cameraIr = irParaCamera;
acoes.cameraAjuste = () => (cameraAberta() ? fecharCamera() : abrirCamera());
acoes.camera = (d) => nextCam(d); acoes.camNome = () => NOMES[camEstado.modo || camMode] || "";
document.addEventListener("keyup", (e) => {
  for (const id of acoesDaTecla(e.code)) { if (PILOTO[id]) keys[PILOTO[id]] = false; if (id === "ers") keys.ers = false; if (id === "olharTras") keys.olharTras = false; }
  if (SETAS[e.code]) keys[PILOTO[SETAS[e.code]]] = false; // (as setas do esterço antigo, se estavam apertadas)
});
document.querySelectorAll(".pad button[data-marcha]").forEach((b) => b.addEventListener("pointerdown", (e) => { e.preventDefault(); trocarMarcha(+b.dataset.marcha); }));
document.querySelectorAll(".pad button[data-k]").forEach((b) => {
  const k = b.dataset.k, set = (v) => { keys[k] = v; b.classList.toggle("on", v); };
  b.addEventListener("pointerdown", (e) => { e.preventDefault(); b.setPointerCapture(e.pointerId); set(true); });
  b.addEventListener("pointerup", () => set(false)); b.addEventListener("pointercancel", () => set(false)); b.addEventListener("lostpointercapture", () => set(false));
});
// controle (Xbox/PlayStation): analógico esquerdo vira (com a força exata), RT acelera, LT freia/ré,
// A também acelera e B/X também freiam (para quem prefere botão), Y troca a câmera, Back/Select (ou LB) volta para a pista.
export const pad = { steer: 0, on: false, prev: [], olharTras: false };
// o controle no celular (controle-celular.js põe aqui o que chega, até 60 vezes por segundo): enquanto ele manda, vale como um controle de verdade
export const celular = { ate: 0, v: 0, g: 0, f: 0, ers: false, olhar: false, usando: false };
// a direção que a física recebe: o analógico (já com a curva, direto) ou o teclado/toque em RAMPA (pelo relógio, para dar o mesmo resultado
// chamada a 120 Hz pela física ou a cada quadro); só muda a entrada do jogador, não a física nem os robôs
const rampaVol = { v: 0, t: 0 };
export const direcao = () => {
  const analogico = !!(pad.on && pad.steer);
  if (analogico) { rampaVol.v = pad.steer; rampaVol.t = 0; return pad.steer; } // o controle já tem a curva macia; sem rampa
  const agora = performance.now(), dt = rampaVol.t ? (agora - rampaVol.t) / 1000 : 0; rampaVol.t = agora;
  const alvo = window.Volante.teclado((keys.right ? 1 : 0) - (keys.left ? 1 : 0), volante.k);
  rampaVol.v = window.Volante.rampa(alvo, rampaVol.v, dt);
  return rampaVol.v;
};
export function pollPad() {
  if (celular.ate > performance.now()) { // (o celular para de mandar por mais de 0,4 s: solta tudo)
    celular.usando = true; pad.on = true; pad.steer = Math.max(-1, Math.min(1, +celular.v || 0)); pad.olharTras = !!celular.olhar;
    keys.gas = celular.g > 0.3; keys.brake = celular.f > 0.3 && !keys.gas; if (E.S?.config.regras === "f1") keys.ers = !!celular.ers;
    return;
  }
  if (celular.usando) { celular.usando = false; pad.on = false; pad.steer = 0; pad.olharTras = false; keys.gas = keys.brake = keys.ers = false; }
  const gp = [...(navigator.getGamepads ? navigator.getGamepads() : [])].find((g) => g && g.connected);
  if (!gp) { pad.olharTras = false; if (pad.on) { pad.on = false; keys.gas = keys.brake = false; } if (pad.ersPad) { keys.ers = false; pad.ersPad = false; } return; }
  const b = (i) => !!(gp.buttons[i] && (gp.buttons[i].pressed || gp.buttons[i].value > 0.3)), hit = (i) => b(i) && !pad.prev[i];
  const um = (id) => botoesDe(id).some(b), bate = (id) => botoesDe(id).some(hit); // botões de cada ação (teclas.js: padrão ou remapeados)
  if (ui.aberto) { pad.prev = gp.buttons.map((_, i) => b(i)); return; } // a tela de Controles está aberta: o controle só serve para remapear
  const noMenu = menuBoxPad(hit); // o menu do box (D-pad e A) manda enquanto está aberto
  if (!noMenu && !ui.camera) mfdPad(bate); // o MFD: páginas, linhas, valor, abrir e confirmar
  let x = gp.axes[0] || 0; if (um("esq")) x = -1; if (um("dir")) x = 1;
  x = window.Volante.analogico(x, volante.zona, volante.p); // a zona morta e o ganho do analógico (tela Controles)
  const gas = botoesDe("gas").some(i => b(i) && !(i === 0 && mfdAtivo() && mfd.aberto)), brake = um("freio");
  pad.olharTras = um("olharTras");
  if (bate("voz")) { comecarVoz(); if (mfdAtivo()) abrirPedidos(); } // o Jeff pelo controle (o botão que a pessoa escolher na tela Controles)
  if (gas || brake || x || pad.on) { pad.on = true; pad.steer = x; keys.gas = gas; keys.brake = brake && !gas; }
  if (bate("camera")) nextCam();
  if (bate("respawn")) respawn();
  if (bate("cameraAjuste")) cameraAberta() ? fecharCamera() : abrirCamera();
  if (!noMenu && !ui.camera) {
    if (bate("hud")) trocarHud();
    if (bate("box")) teclaBox();
    if (bate("cancelarBox")) cancelarBoxTecla();
    for (const [id, pneu] of Object.entries(PNEUS)) if (bate(id) && !digitoPneu(pneu)) escolherComposto(pneu);
    for (const [id, executar] of Object.entries(ATALHOS)) if (bate(id)) executar();
  }
  if (!mfdAtivo() && !ui.camera && bate("item")) useItem(brake);
  if (E.S && E.S.config.cambio === "manual") { if (bate("marchaMais")) trocarMarcha(1); if (bate("marchaMenos") && !b(6)) trocarMarcha(-1); } // manual: X sobe, B desce
  if (um("ers") && E.S?.config.regras === "f1") keys.ers = true; else if (pad.ersPad) keys.ers = false;
  pad.ersPad = um("ers");
  pad.prev = gp.buttons.map((_, i) => b(i));
}
window.addEventListener("gamepaddisconnected", () => { pad.on = false; pad.steer = 0; pad.olharTras = false; keys.gas = keys.brake = false; if (pad.ersPad) { keys.ers = false; pad.ersPad = false; } pad.prev = []; });
function soltarComandos() {
  for (const k of Object.keys(keys)) keys[k] = false;
  document.querySelectorAll(".pad button.on").forEach((b) => b.classList.remove("on"));
  $("bErs")?.classList.remove("on");
}
window.addEventListener("blur", soltarComandos);
window.addEventListener("controles:abriu", soltarComandos);
window.addEventListener("teclas:mudou", soltarComandos);
window.addEventListener("gamepadconnected", () => toast("🎮 Controle conectado: RT acelera, LT freia, analógico vira", 2600));
$("bRespawn").onclick = () => respawn();
$("bCam").onclick = () => nextCam();
const bTras = $("bTras");
for (const ev of ["pointerdown", "pointerup", "pointercancel", "lostpointercapture"]) bTras.addEventListener(ev, (e) => {
  e.preventDefault(); keys.olharTras = ev === "pointerdown";
  if (keys.olharTras) bTras.setPointerCapture(e.pointerId);
});
$("hItem").onclick = () => useItem(keys.brake);
$("bBox").onclick = () => teclaBox();
const bErs = $("bErs");
for (const ev of ["pointerdown", "pointerup", "pointercancel", "lostpointercapture"]) bErs.addEventListener(ev, (e) => {
  e.preventDefault(); keys.ers = ev === "pointerdown";
  bErs.classList.toggle("on", keys.ers);
  if (keys.ers) bErs.setPointerCapture(e.pointerId);
});
$("bReiniciar").onclick = () => { if (confirm("Reiniciar a corrida do zero para todos?")) act("reiniciar"); };
$("bExit").onclick = () => { const destino = E.S?.temporada ? "/corrida/temporada/" + (E.S.salaTemporada ? "?sala=" + E.S.salaTemporada : "") : "/"; if (confirm(E.S?.temporada ? "Sair do GP e voltar à sede? Se não voltar à pista, será DNF." : "Sair da corrida e voltar para a vila?")) location.href = destino; };
