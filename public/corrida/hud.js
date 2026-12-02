// Corrida da Galera — o placar da corrida e o resultado.
import { E, PISTAS, $, h, sNow, me, P, act, fmt, SECTORS, checkpoint, toast, store } from "./estado.js";
import { Sound } from "./sons.js";
import { race } from "./jogo.js";
import { textoJogos } from "./box.js";
import { lapDone, deltaBest, myProg } from "./fantasma.js";
import { drawItemHud } from "./itens.js";
import { clima } from "./clima.js";
import { set, montarCentro, atualizarCentro, montarTempo, atualizarTempo, estrategia, minimapaF1, minimapaPertoF1, desenharBanner, montarCrono, desenharCrono } from "./hud-painel.js";
import { montarMfd, atualizarMfd, acoes } from "./mfd.js";
import { hudTv, hudTvMarcha } from "./hud-tv.js";
import { retratoDoJogador } from "./pixel-piloto.js";
import { atualizarMenuBox } from "./box-menu.js";
import { tocarCinematica } from "./cinematica.js";
const cine = { chave: null, tocando: false };
import { htmlResultado, aposResultado, resultadoMudou, limparResultado } from "./resultado-gp.js";

// o cartão do rádio do engenheiro (como na TV: "SOBRENOME RADIO", o número e a equipe), por cima do velocímetro enquanto ele fala
window.addEventListener("radio:fala", (ev) => {
  const el = $("hRadioEng"); if (!el) return;
  const on = !!(ev.detail && ev.detail.on), m = me();
  if (on && m) {
    const eq = (window.EQUIPES_F1 || {})[m.equipe], cor = eq ? eq.cor : m.color || "#e10600", sobrenome = String(m.nomeCompleto || m.name || "").trim().split(/\s+/).pop();
    el.style.setProperty("--equipe", cor);
    el.innerHTML = `<div class="rr-nome"><b>${h(sobrenome.toUpperCase())}</b><span>RÁDIO</span></div><div class="rr-linha"><em>${h(String(m.numero || ""))}</em><i class="rr-onda"><s></s><s></s><s></s><s></s><s></s></i>${eq && eq.arquivo ? `<img src="${(window.logoF1 || ((i) => "/api/corrida/logo/" + i))(m.equipe)}" alt="">` : ""}</div>`;
  }
  el.classList.toggle("on", on && !!m);
});

// ---------- placar da corrida ----------
// Histerese da torre: o progresso de cada carro chega nos pacotes do servidor em ritmos diferentes (quem está perto de mim 33 vezes por
// segundo, o resto 8 a 17), então dois carros lado a lado alternavam quem tinha o número mais novo e trocavam de posição na torre sem
// ninguém passar. Agora um só toma a posição do outro quando está TROCA_PONTOS pontos da pista à frente (2 pontos de 6 u: 2,5 m, meio
// carro); dentro disso vale a ordem de antes.
const TROCA_PONTOS = 2, ordemAntes = new Map();
export function standings() {
  if (!E.S || !race) return [];
  const rows = E.S.players.map((p) => {
    const gh = race.ghosts.get(p.id);
    // regras de F1: a ordem é a do servidor (o progresso de todos, medido por ele no mesmo instante), igual em todas as telas;
    // o meu progresso previsto andaria à frente e cada um se veria na frente do outro. Nas outras salas, o meu é o local.
    const prog = E.ME && p.id === E.ME.id ? (race.net && race.progServidor != null ? race.progServidor : myProg()) : gh ? gh.prog : -1e9;
    return { id: p.id, p, prog, done: p.finish != null ? p.finish + (p.acrescimo || 0) : null }; // regras de F1: os acréscimos (um composto só, limitador) contam
  });
  rows.sort((a, b) => {
    if (a.done != null || b.done != null) return (a.done ?? 1e9) - (b.done ?? 1e9);
    const d = b.prog - a.prog, ra = ordemAntes.get(a.id), rb = ordemAntes.get(b.id);
    return Math.abs(d) < TROCA_PONTOS && ra != null && rb != null ? ra - rb : d;
  });
  ordemAntes.clear(); rows.forEach((r, i) => ordemAntes.set(r.id, i));
  return rows;
}
export function hud() {
  if (!E.S) return;
  drawItemHud();
  const m = me(), now = sNow(), cfg = E.S.config, tr = race.tr;
  const left = (race.startAt - now) / 1000;
  // contagem 3, 2, 1, VAI! (nas regras de F1 a largada são as cinco luzes: sem número, só o apito quando apagam)
  const luz = !!race.luzes;
  let big = "";
  // no grid, uns segundos antes das luzes: o engenheiro lembra que o ERS só entra depois de 50 km/h (uma vez por largada, só para quem corre)
  if (left > 1.5 && left < 7 && m && !race.avisoErsLargada && E.S.phase === "race") { race.avisoErsLargada = true; radioF1("erslargada", { forcar: true }); }
  if (left > 0) { const n = Math.ceil(left); big = !luz && n <= 3 ? String(n) : ""; if (!luz && n <= 3 && race.beeped !== n) { race.beeped = n; Sound.beep(false); } }
  else if (left > -1) { big = luz ? "" : "VAI!"; if (race.beeped !== 0) { race.beeped = 0; Sound.beep(true); radioF1("largada"); objetivoDaCorrida(); } }
  luzesDaLargada(left);
  const f1on = cfg.regras === "f1" && (E.S.phase === "race" || E.S.phase === "quali"); // o HUD da F1 (torre, setores, mostrador, MFD e mapinha) na classificação e na corrida; no arcade fica o antigo
  const f1mfd = cfg.regras === "f1" && E.S.phase === "quali";
  $("race").classList.toggle("f1mfd", f1mfd);
  const f1av = cfg.regras === "f1"; // os avisos no estilo da transmissão valem em toda a pista de F1 (classificação e corrida)
  if (race.avF1 !== f1av) { race.avF1 = f1av; $("race").classList.toggle("f1avisos", f1av); }
  if (race.hudF1 !== f1on) { race.hudF1 = f1on; $("race").classList.toggle("f1hud", f1on); race.hudQuadro = null; }
  if (m && m.finish != null && E.S.phase === "race") big = "";
  $("hBig").textContent = big;
  $("hBig").style.color = left > 0 ? "#ff4d4d" : "#2ecc71";
  // (2026-12-01, o Thiago: "o HUD devia atualizar bem menos, coisa de 2x por segundo, com exceção da marcha e das luzes") a cada quadro
  // fica só a largada (acima), o mostrador (marcha, velocidade, luzes de rotação, ERS e DRS) e o minimapa (10 vezes por segundo, para os
  // carros não pularem); posição, tempos, torre, avisos, MFD e o resto, 2 vezes por segundo
  instrumentos(m);
  const t0 = performance.now();
  if (t0 - (race.hudMapaT || 0) >= 100) { race.hudMapaT = t0; minimapa(standings(), m); }
  if (t0 - (race.hudLentoT || 0) < 500) return;
  race.hudLentoT = t0;
  const st = standings(); race.hudLiderId = st[0] ? st[0].id : null;
  // progresso da corrida inteira (como "42% Progresso"), a barra fininha embaixo e a linha de volta, posição e tempo
  const lider = st[0], meuProg = m ? (m.finish != null ? 1 : Math.max(0, myProg()) / (cfg.voltas * tr.n)) : lider ? Math.max(0, lider.prog) / (cfg.voltas * tr.n) : 0;
  const pct = Math.max(0, Math.min(100, Math.floor(meuProg * 100)));
  if (race.hudPct !== pct) { race.hudPct = pct; $("hProg").textContent = pct + "%"; $("hBarra").style.width = pct + "%"; }
  if (m) {
    const pos = st.findIndex((r) => r.id === m.id) + 1;
    $("hPos").innerHTML = `${pos}º<small>/${st.length}</small>`;
    const lap = Math.min(cfg.voltas, (m.started ? m.laps : 0) + 1);
    $("hLap").textContent = m.finish != null ? "Chegada!" : `Volta ${lap}/${cfg.voltas}`;
    const t = m.finish != null ? m.finish : Math.max(0, (now - race.startAt) / 1000);
    $("hTime").textContent = `${fmt(t)}${m.best != null ? ` · melhor ${fmt(m.best)}` : ""}`;
    const d = deltaBest(), el = $("hDelta");
    el.textContent = d == null ? (race.best ? `🏆 recorde ${fmt(race.best.t)}` : "") : `${d < 0 ? "−" : "+"}${Math.abs(d).toFixed(2)} s do recorde`;
    el.className = "time num " + (d == null ? "" : d < 0 ? "ahead" : "behind");
  } else { $("hPos").innerHTML = "👀"; $("hLap").textContent = "Assistindo"; $("hTime").textContent = fmt(Math.max(0, (now - race.startAt) / 1000)); }
  const f1 = cfg.regras === "f1", pneuDe = (p) => (f1 ? ` <u class="pn" style="--c:${window.F1Regras.PNEUS[p.pneuAtual || p.pneu].cor}"></u>${p.paradas ? ` <em>${p.paradas}P</em>` : ""}${p.noBox ? ` <em class="box">BOX</em>` : ""}` : "");
  $("hF1").classList.toggle("hidden", !f1 || E.S.phase === "quali");
  if (f1) {
    const d = E.S.direcao, setor = Math.floor(race.idx / (tr.n / SECTORS));
    $("hBandeira").textContent = d?.safety ? "🚨 SAFETY CAR · fila, sem ultrapassar" : d?.amarelo?.setor === setor ? "🟡 AMARELA · reduza" : m?.azul ? "🔵 AZUL · deixe passar" : m && m.avisosLimite ? `⚫⚪ Limites: ${m.avisosLimite}/4` : "🟢 Pista livre";
    $("hDrs").textContent = race.drsAtivo ? "DRS ABERTO" : m?.drsZona >= 0 ? "DRS disponível na zona" : "DRS indisponível";
    $("hDrs").classList.toggle("aberto", !!race.drsAtivo);
    $("hErsCarga").style.width = `${Math.round((race.ers?.carga || 0) * 100)}%`;
    $("hErsTexto").textContent = `${Math.round((race.ers?.carga || 0) * 100)}%${race.ersAtivo ? " ⚡" : ""}`;
  }
  const quadro = f1on ? "" : st.slice(0, 8).map((r, i) => `<div class="${m && r.id === m.id ? "eu" : ""}"><span>${i + 1}</span><i style="background:${r.p.color}"></i>${h(r.p.name)}${r.p.bot ? " <em>CPU</em>" : ""}${pneuDe(r.p)}${r.done != null ? " 🏁" : ""}</div>`).join("");
  if (!f1on && E.S.phase !== "quali" && race.hudQuadro !== quadro) { race.hudQuadro = quadro; $("hBoard").innerHTML = quadro; }
  if (m && race.hudChip !== m.name) { race.hudChip = m.name; $("hChip").innerHTML = `<i style="background:${m.color}"></i>${h(m.name)}<span>${h(PISTAS[cfg.pista].name)}</span>`; }
  // avisos
  let msg = "";
  const B = race.box, idBox = B && (B.fase ? B.composto : B.pedido), nomeBox = idBox === "decidir" ? "pneu a escolher na garagem" : idBox && window.F1Regras.PNEUS[idBox] ? window.F1Regras.PNEUS[idBox].nome : "";
  if (m && m.dsq) msg = "🏴 BANDEIRA PRETA: você foi desclassificado";
  else if (m && m.dnf) msg = "💥 PERDA TOTAL: o carro está destruído, você está fora";
  else if (B && B.fase === "escolha") msg = "🔧 BOX: escolha o pneu (1 a 5 · ← → e Enter)";
  else if (B && B.fase && B.stopGo) msg = B.fase === "entra" ? `🛑 STOP-AND-GO: limitador de velocidade` : B.fase === "parada" ? `🛑 STOP-AND-GO: parado ${Math.max(0, B.parada - B.t).toFixed(1)} s, sem trocar o pneu` : "🛑 STOP-AND-GO cumprido: saindo do box";
  else if (B && B.fase) msg = B.fase === "entra" ? `🔧 BOX: limitador de velocidade` : B.fase === "parada" ? `🔧 ${window.F1Regras.textoDaParada(B.parada)} · trocando para o ${nomeBox} · ${Math.max(0, B.parada - B.t).toFixed(1)} s` : "🔧 BOX: saindo, pneu novo ainda frio";
  else if (E.S.direcao?.safety) msg = "🚨 SAFETY CAR: reduza e mantenha a posição";
  else if (E.S.direcao?.amarelo?.setor === Math.floor(race.idx / (tr.n / SECTORS))) msg = "🟡 BANDEIRA AMARELA: não ultrapasse";
  else if (B && B.pedido && m && m.stopGo) msg = `🛑 STOP-AND-GO ${m.stopGo.s} s na próxima passagem pelo box (6 cancela)`;
  else if (B && B.pedido) msg = `🔧 BOX: ${nomeBox} (1 a 5 trocam · 6 cancela) · jogos ${textoJogos(m)}`;
  else if (m && m.balaUntil > now) msg = "🚀 BALA! (piloto automático)";
  else if (m && m.spinUntil > now) msg = "💥 ATINGIDO!";
  else if (m && m.shrinkUntil > now) msg = "⚡ ENCOLHIDO PELO RAIO!";
  else if (race.wrong > 1) msg = "⚠️ CONTRAMÃO! (aperte ↺)";
  else if (race.perdeu >= 0 && m && m.finish == null) msg = "⟲ CHECKPOINT PERDIDO: volte nele ou aperte ↺";
  else if (m && m.finish == null && m.started && m.laps === cfg.voltas - 1 && cfg.voltas > 1 && race.lastLapMsg > now - 2500) msg = "ÚLTIMA VOLTA!";
  else if (race.pneu && race.pneu.desgaste > window.F1Regras.PENHASCO && m && m.finish == null && m.started) { msg = "PNEU NO FIM: segura nas curvas"; radioF1("pneufim"); } // (2026-11-21: era a fala de "box, box", que soava como box confirmado)
  else if (E.S.endAt && m && m.finish == null) msg = `⏱️ ${Math.max(0, Math.ceil((E.S.endAt - now) / 1000))} s para cruzar`;
  if (!msg && race.newRecord > now - 3000) msg = "🏆 NOVO RECORDE!";
  if (B) { // o botão do box no estilo da TV: o rótulo, a tecla B e, com a parada pedida (ou em andamento), a bolinha e o nome do pneu
    const bt = $("bBox"), ativo = !!(B.pedido || B.fase), k = ativo ? (B.fase ? "d:" : "p:") + nomeBox : "", pn = ativo && window.F1Regras.PNEUS[B.fase ? B.composto : B.pedido];
    if (bt.dataset.k !== k) {
      bt.dataset.k = k; bt.classList.toggle("pedido", ativo); bt.classList.toggle("dentro", !!B.fase);
      bt.innerHTML = pn ? `<span class="bx-rot">${B.fase ? "No box" : "Box"}</span><span class="bx-pneu"><u class="pn" style="--c:${pn.cor}"></u>${h(pn.nome)}</span>` : `<span class="bx-rot">Box</span><kbd>B</kbd>`;
    }
  }
  if (f1av) { if (E.S.phase !== "quali") estadoF1(msg || (f1on ? bandeiraF1(m) : "")); } else $("hMsg").textContent = msg;
  if (!f1av) avisoDeBatida(m); // (nas regras de F1 a batida vem do log da direção de prova)
  if (f1av) avisosF1(m, left, now);
  if (E.S.phase === "quali") hudClassificacao(m, now);
  // vácuo e estilingue
  const dr = race.sling > 0 ? 1 : race.draft;
  const hd = $("hDraft");
  const star = m && m.starUntil > now;
  hd.innerHTML = star ? "⭐ ESTRELA!" : race.sling > 0 ? "🚀 ESTILINGUE!" : race.arSujo > 0.03 ? `🌀 AR SUJO<i style="width:${Math.round(race.draft * 100)}%"></i>` : race.draft > 0.15 ? `💨 VÁCUO<i style="width:${Math.round(race.draft * 100)}%"></i>` : race.catchup > 0.025 ? "⚡ PELOTÃO À VISTA" : "";
  hd.style.opacity = star || race.sling > 0 || race.draft > 0.15 || race.catchup > 0.025 ? 1 : 0;
  if (f1on || f1mfd) hudF1(m, st, now);
}
// ---------- o HUD de F1 (regras de F1): a torre de posições à esquerda, o painel embaixo à direita ----------
// Tudo em DOM, criado uma vez e atualizado só no que mudou, no máximo 10 vezes por segundo. As contas (diferença para o líder,
// ordem, recorte) ficam em hud-torre.js. A diferença é a distância até o líder dividida pela velocidade de quem vem atrás
// (média suavizada de `gh.v`, o fantasma, ou de `race.car.v`, o meu carro); `prog` vem de `standings()`.
const LOGO_F1 = '<svg class="f1logo" viewBox="0 0 64 26" aria-label="F1"><path d="M0 26L9 0H64L55 26Z" fill="#e10600"/><text x="31" y="21" text-anchor="middle" font-family="Titillium Web,Arial,sans-serif" font-weight="900" font-style="italic" font-size="22" fill="#fff">F1</text></svg>';
// a torre mostra só os 5 carros perto de você (compacta, como no jogo da EA) ou todos; a escolha fica guardada (corrida:torre) e muda
// pelo botão do cabeçalho, pelo toque no cabeçalho ou pela linha "Torre" da página Ajustes do MFD
const COMPACTA_N = 5;
const torreCompacta = () => (race.torreCompacta == null ? (race.torreCompacta = store.get("corrida:torre") !== "completa") : race.torreCompacta);
function alternarTorre() { race.torreCompacta = !torreCompacta(); try { store.set("corrida:torre", race.torreCompacta ? "compacta" : "completa"); } catch (e) {} race.hudF1T = 0; }
// o Jeff (voz.js, mfd.js `executarJeff`): o nome e a diferença do carro da frente, do de trás e do companheiro de equipe, para o texto da resposta
acoes.infoRival = (lado) => {
  const x = race && race.radioCtx, HM = window.HudMfd; if (!x || !HM) return null;
  const iv = HM.intervalos(x.cors, x.m.id, race.hudEsc, 22, x.cron, x.agoraS), r = iv[lado], c = r && x.cors.find((q) => q.id === r.id);
  return c ? { nome: c.nomeRadio || c.nome, seg: r.seg, pneu: c.pneu, desg: c.desg } : null;
};
acoes.infoCompanheiro = () => {
  const x = race && race.radioCtx, m = x && x.m; if (!m || !m.equipe) return null;
  const p = E.S.players.find((q) => q.id !== m.id && q.equipe === m.equipe && !q.dnf), eu = x.cors.find((q) => q.id === m.id), ele = p && x.cors.find((q) => q.id === p.id);
  if (!eu || !ele || !x.cron) return null;
  const frente = ele.prog > eu.prog, seg = frente ? x.cron.atraso(ele.id, eu.prog, x.agoraS) : x.cron.atraso(eu.id, ele.prog, x.agoraS);
  return { nome: ele.nomeRadio || ele.nome, seg: Number.isFinite(seg) ? seg : null, frente };
};
acoes.radioRival = (lado) => { const x = race && race.radioCtx; return x ? radioRivais(x.cors, x.m, x.cron, x.agoraS, lado) : null; }; // (o pedido do MFD: frente ou trás)
acoes.torreCompacta = () => (race ? torreCompacta() : true); acoes.torreAlternar = () => { if (race) alternarTorre(); };
// o minimapa da corrida de F1: a pista inteira (padrão) ou perto, girando com o carro no meio (o mesmo da classificação). Muda no MFD
// (Ajustes → Mapa) ou tocando no mapa; fica guardado em `corrida:mapa`.
let mapaPerto = (() => { try { return store.get("corrida:mapa") === "perto"; } catch (e) { return false; } })();
function alternarMapa() { mapaPerto = !mapaPerto; try { store.set("corrida:mapa", mapaPerto ? "perto" : "inteiro"); } catch (e) {} }
acoes.mapaPerto = () => mapaPerto; acoes.mapaAlternar = alternarMapa;
document.addEventListener("click", (ev) => { if (ev.target && ev.target.id === "mini") alternarMapa(); });
const ICONE_RELOGIO = '<svg class="vr" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="13.5" r="7.5"/><path d="M12 9.5v4l2.5 1.5M9.5 2.5h5"/></svg>';
function montarTorre() {
  const el = $("hTorre"); if (el.dataset.ok) return; el.dataset.ok = 1;
  el.innerHTML = `<div class="tt-topo">${LOGO_F1}<b class="tt-modo">RACE</b><button type="button" class="tt-alt" id="tAlt" aria-label="Alternar torre compacta e completa" title="Torre: compacta ou completa"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg></button></div><div class="tt-volta"><span id="tVoltaRot">VOLTA</span> <b id="tVolta">1</b><span id="tVoltaTot"> / 1</span></div><div class="tt-flag" id="tFlag" hidden><b id="tFlagTit"></b><small id="tFlagSub"></small></div><div id="tLinhas"></div>`;
  const box = $("tLinhas");
  for (let i = 0; i < 22; i++) { const d = document.createElement("div"); d.className = "tl hidden"; d.innerHTML = `<span class="n"></span><i class="eq"><img alt="" decoding="async"></i><b class="sg"></b><u class="pn"></u><small class="ic"></small><em class="df"></em><span class="vrx">${ICONE_RELOGIO}</span><span class="troca" role="img"></span>`; box.appendChild(d); }
  $("tAlt").addEventListener("click", alternarTorre);
  montarCentro(); montarTempo(); montarCrono(); montarMfd();
}
// o engenheiro no rádio (radio.js): só nas regras de F1
const radioF1 = (situacao, op) => { if (window.Radio && E.S && E.S.config && E.S.config.regras === "f1") window.Radio.dizer(situacao, op); };
// ---------- os avisos no estilo da transmissão de F1 (avisos-f1.js tem as regras: tipos, cores, fila) ----------
// Faixas retas com a cor da bandeira, o ícone, o cabeçalho ("DIREÇÃO DE PROVA · RACE CONTROL" ou o tipo do aviso) e o texto. A fila
// mostra até 3 de uma vez e os outros esperam; o DOM só muda quando a fila muda (versao) ou o texto de uma faixa muda.
const LOGO_AVISO = LOGO_F1.replace('class="f1logo"', 'class="f1logo av-logo"');
const NOS_AVISOS = new Map();
let FILA_AVISOS = null;
const filaAvisos = () => FILA_AVISOS || (FILA_AVISOS = window.AvisosF1.criarFila({ max: 1, ttl: 3000, tipos: window.AvisosF1.NA_TORRE })); // um aviso por vez (pedido do Thiago, 2026-11-11); os outros esperam a vez
export function htmlAviso(tipo, texto) {
  const A = window.AvisosF1, t = A.tipoDe(tipo);
  const cab = t.direcao ? '<b>DIREÇÃO DE PROVA</b><small>RACE CONTROL</small>' : `<b>${t.rotulo}</b>`;
  return `<span class="av-bloco">${A.iconeDe(tipo)}</span><span class="av-corpo"><span class="av-cab">${cab}${LOGO_AVISO}</span><span class="av-txt">${h(texto)}</span></span>`;
}
// ---------- (2026-11-23, o Thiago, com a imagem dos cards da transmissão) o card do topo esquerdo ----------
// A faixa preta com o logo e "RACE" (ou RACE CONTROL), o corpo na cor do aviso com o título grande, a frase e o ícone. A entrada em três tempos
// (hud-f1.css: o card cai, a cor varre da esquerda, o título sobe e o ícone salta); a batalha pela liderança troca só o número, rolando.
const SVGC = (d, extra = "") => `<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" ${extra}>${d}</svg>`;
const ICONE_CARD = {
  bandeira: SVGC('<path d="M5 22V3"/><path d="M5 4h12l-2.5 4L17 12H5" fill="currentColor"/>'),
  sc: '<svg viewBox="0 0 48 20" aria-hidden="true"><path fill="currentColor" d="M4 13c0-2 1-3 3-3.4L13 8l6-4h12c2 0 3 .6 4.4 2l3.6 3.4 4 .8c1.4.3 2 1.3 2 2.6V15h-3.2a4 4 0 0 0-7.6 0H14.8a4 4 0 0 0-7.6 0H4z"/><circle cx="11" cy="15.5" r="3" fill="currentColor"/><circle cx="34.6" cy="15.5" r="3" fill="currentColor"/></svg>',
  pare: SVGC('<circle cx="12" cy="12" r="9"/><path d="M5.6 5.6l12.8 12.8"/>'),
};
function iconeCard(tipo) {
  const A = window.AvisosF1, t = A.tipoDe(tipo);
  if (tipo === "vermelha" || tipo === "preta") return ICONE_CARD.pare;
  if (tipo === "sc") return ICONE_CARD.sc;
  if (t.card && t.icone === "bandeira") return ICONE_CARD.bandeira;
  return A.iconeDe(tipo);
}
// o retrato do piloto da sala pela sigla da torre (e a equipe, para desempatar)
function fotoPorSigla(sigla, equipe) {
  const T = window.HudTorre, ps = (E.S && E.S.players) || [], p = ps.find((q) => (q.sigla || (T && T.siglaDe ? T.siglaDe(q) : "")) === sigla && (!equipe || !q.equipe || q.equipe === equipe));
  const eq = p && p.equipe && window.F1Pilotos && window.F1Pilotos.EQUIPES[p.equipe];
  return p ? retratoDoJogador(p, (eq && eq.cor) || p.color) : "";
}
export function htmlCard(tipo, texto) {
  const A = window.AvisosF1, t = A.tipoDe(tipo), fase = E.S && E.S.phase === "quali" ? "QUALI" : "RACE";
  const topo = `<div class="avc-topo">${LOGO_F1}<b>${t.direcao ? "RACE CONTROL" : fase}</b></div>`;
  if (tipo === "batalha") {
    const [s1, e1, s2, e2, gap, p1 = 1, p2 = 2, rot = "Gap"] = String(texto).split("|");
    // (2026-11-25) o retrato em pixel art de cada um em cima do logo da equipe (pixel-piloto.js)
    const foto = (s, e) => { const u = fotoPorSigla(s, e); return u ? `<img class="avc-foto" src="${u}" alt="">` : ""; };
    return `${topo}<div class="avc-cor avc-bat"><span class="avc-p">${foto(s1, e1)}${logoEquipe({ equipe: e1, color: "#888" }, "avc-logo")}<b>${h(p1)}. ${h(s1)}</b></span><span class="avc-meio"><small>${h(rot)}</small><b class="avc-gap">+${h(gap)}</b></span><span class="avc-p">${foto(s2, e2)}${logoEquipe({ equipe: e2, color: "#888" }, "avc-logo")}<b>${h(p2)}. ${h(s2)}</b></span></div>`;
  }
  const corpo = tipo === "vmr" ? '<i class="avc-setas" aria-hidden="true"></i>' : "";
  return `${topo}<div class="avc-cor">${corpo}<span class="avc-txt"><b class="avc-tit">${h(t.titulo || t.rotulo)}</b><small class="avc-sub">${h(texto)}</small></span><span class="avc-ic">${iconeCard(tipo)}</span></div>`;
}
function estiloCard(el, tipo) { const t = window.AvisosF1.tipoDe(tipo); el.dataset.tipo = tipo; el.classList.toggle("escuro", !t.card); el.style.setProperty("--card", t.card || "#1a1d24"); el.style.setProperty("--card-txt", t.cardTxt || "#fff"); el.style.setProperty("--card-ic", t.card ? "currentColor" : t.bloco); }
function estiloAviso(el, tipo) { const t = window.AvisosF1.tipoDe(tipo); el.style.setProperty("--fundo", t.fundo); el.style.setProperty("--txt", t.txt); el.style.setProperty("--bloco", t.bloco); }
// um aviso de fora (toast, tela de fim): vira uma faixa da fila
E.avisarF1 = (texto, ms) => { const A = window.AvisosF1, l = A.limpar(texto); if (l && window.Radio && (A.tipoDoTexto(texto) !== "vmr" || (me() && texto.includes(me().name)))) window.Radio.avisoF1(A.tipoDoTexto(texto)); if (l && A.tipoDoTexto(texto) !== "vmr") filaAvisos().empurrar({ tipo: A.tipoDoTexto(texto), texto: l, ttl: Math.max(2400, Math.min(3600, ms || 3000)) }, Date.now()); }; // (2026-11-23: no máximo 3,6 s; antes chegava a 10 s)
// o aviso que dura enquanto a situação dura (bandeira, box, perda total...): uma faixa só, troca o texto no lugar
function estadoF1(texto) {
  const A = window.AvisosF1, f = filaAvisos(), l = A.limpar(texto);
  if (l && window.Radio) { const t = A.tipoDoTexto(texto); window.Radio.avisoF1(t); if (/perda total/i.test(texto)) window.Radio.uma("dnf:" + (E.S && E.S.startAt), () => window.Radio.fim(0, 0, true)); }
  // (2026-11-23, o Thiago: "tem uns avisos que duram muito tempo na tela") bandeira vermelha, preta, amarela e safety car ficam enquanto durarem;
  // o resto (bandeira azul, limites da pista, box, perda total...) aparece por 5 s e só volta se o texto mudar
  const tipo = l ? A.tipoDoTexto(texto) : null, grave = tipo === "vermelha" || tipo === "preta" || tipo === "sc" || tipo === "amarela", agora = Date.now();
  if (l !== race.estTxt) { race.estTxt = l; race.estAte = agora + 5000; }
  if (!l || (!grave && agora > race.estAte)) f.remover("estado", agora); else f.empurrar({ chave: "estado", tipo, texto: l, fixo: true }, agora);
}
function desenharAvisos() {
  const box = $("avisosF1"); if (!box) return;
  const f = filaAvisos(), lista = f.visiveis(Date.now());
  if (box._versao === f.versao) return; box._versao = f.versao;
  const vivos = new Set();
  for (const a of lista) {
    vivos.add(a.id);
    let n = NOS_AVISOS.get(a.id);
    if (!n) { n = document.createElement("div"); n.className = "avc" + (a.fixo ? " fixo" : ""); n._tipo = a.tipo; n._txt = a.texto; estiloCard(n, a.tipo); n.innerHTML = htmlCard(a.tipo, a.texto); NOS_AVISOS.set(a.id, n); box.appendChild(n); }
    else if (n._tipo === "batalha" && a.tipo === "batalha" && n._txt !== a.texto) { // a batalha: só o número muda, rolando (sem refazer o card)
      n._txt = a.texto; const g = n.querySelector(".avc-gap"), novo = "+" + String(a.texto).split("|")[4];
      if (g && g.textContent !== novo) { const sobe = parseFloat(novo) > parseFloat(g.textContent); g.textContent = novo; g.classList.remove("rola", "abre", "fecha"); void g.offsetWidth; g.classList.add("rola", sobe ? "abre" : "fecha"); }
    }
    else if (n._tipo !== a.tipo || n._txt !== a.texto) { const trocou = n._tipo !== a.tipo; n._tipo = a.tipo; n._txt = a.texto; estiloCard(n, a.tipo); n.innerHTML = htmlCard(a.tipo, a.texto); if (trocou) { n.classList.remove("troca"); void n.offsetWidth; n.classList.add("troca"); } }
  }
  for (const [id, n] of NOS_AVISOS) if (!vivos.has(id)) { NOS_AVISOS.delete(id); n.classList.add("sai"); setTimeout(() => n.remove(), 420); } // sai com a animação (CSS) e só então some do DOM
  // (2026-11-23, o Thiago: "o cabeçalho não fica maior e desloca as posições para baixo, aí cobre o nome do primeiro") o card abre sobre o
  // cabeçalho da torre e as linhas descem o tanto que ele cresceu (hud-cards.css: --av-h no #hTorre); quando ele fecha, sobem de volta
  const torre = $("hTorre"), ativo = [...NOS_AVISOS.values()].pop();
  if (torre) { const topo = ativo && ativo.querySelector(".avc-topo"), cresce = ativo ? Math.max(0, ativo.offsetHeight - (topo ? topo.offsetHeight : 38)) : 0; torre.style.setProperty("--av-h", cresce + "px"); }
}
// (2026-11-24, o Thiago: "só aparece a distância do 2º para o 1º, e uma vez por corrida") o card de distância é do SEU carro, em qualquer posição:
// a diferença para o carro da frente (ou, liderando, para o de trás), 3 vezes por corrida, quando você completa 1/4, 2/4 e 3/4 das voltas.
// Fica 6 s na tela, com o número do momento em que abriu. O texto: sigla|equipe da frente|sigla|equipe de trás|segundos|posição|posição|legenda
function gapF1(linhas, cors, m, cron, agoraS) {
  const f = filaAvisos(), S = E.S, HM = window.HudMfd, agora = Date.now();
  if (!S || S.phase !== "race" || !HM || !m || !m.started || m.dnf || m.finish != null) { f.remover("batalha", agora); race.gapAte = 0; return; }
  if (race.gapCorrida !== S.startAt) {
    const n = Math.max(1, (S.config && S.config.voltas) || 1);
    race.gapCorrida = S.startAt; race.gapVolta = null; race.gapAte = 0;
    race.gapAlvos = [...new Set([1, 2, 3].map((k) => Math.max(1, Math.round((n * k) / 4))))].filter((v) => v < n);
  }
  const v = m.laps || 0;
  if (v !== race.gapVolta && race.gapAlvos.includes(v)) { race.gapVolta = v; race.gapAte = agora + 6000; race.gapTexto = null; }
  if (agora >= (race.gapAte || 0)) { f.remover("batalha", agora); return; }
  const iv = HM.intervalos(cors, m.id, race.hudEsc, 22, cron, agoraS), porId = new Map(linhas.map((l) => [l.id, l])), eu = porId.get(m.id);
  let a = null, b = null, seg = null;
  if (iv.frente && iv.frente.seg != null && porId.get(iv.frente.id)) { a = porId.get(iv.frente.id); b = eu; seg = iv.frente.seg; }
  else if (iv.tras && iv.tras.seg != null && porId.get(iv.tras.id)) { a = eu; b = porId.get(iv.tras.id); seg = iv.tras.seg; }
  if (!a || !b) return;
  const texto = [a.sigla, a.equipe, b.sigla, b.equipe, seg.toFixed(3), a.pos, b.pos, a === eu ? "Gap to car behind" : "Gap to car ahead"].join("|");
  // (2026-11-25, o Thiago: "o card do carro da frente fica atualizando a cada segundo; deve ser fixo no momento que ele saiu") a diferença é a do
  // momento em que o card abre e fica assim os 6 s
  if (!race.gapTexto) race.gapTexto = texto;
  f.empurrar({ chave: "batalha", tipo: "batalha", texto: race.gapTexto, fixo: true }, agora);
}
// o que vira aviso a cada quadro: as linhas novas do log da direção de prova, o DRS liberado, a volta mais rápida, a largada e a bandeirada
function avisosF1(m, left, now) {
  const A = window.AvisosF1, f = filaAvisos(), agora = Date.now();
  if (!race.avIni) { race.avIni = true; f.limpar(); NOS_AVISOS.clear(); const box = $("avisosF1"); if (box) { box.innerHTML = ""; box._versao = -1; } race.logVisto = null; }
  const S = E.S, nome = m && m.name;
  const lg = A.novosDoLog(S.log, race.logVisto, sNow()); race.logVisto = lg.visto;
  for (const l of lg.novos) { const a = A.deLinha(l.text, nome); if (a) { f.empurrar(a, agora); if (S.phase === "race") window.Narrador?.falarEvento(a.tipo); } }
  if (S.phase === "race") {
    // as luzes: aviso fixo até apagarem, e a largada
    if (race.luzes && left > 0) f.empurrar({ chave: "luzes", tipo: "largada", texto: "Largada: pé fora do acelerador até as luzes apagarem", fixo: true }, agora);
    else { f.remover("luzes", agora); if (race.luzes && left <= 0 && left > -2 && !race.avLargou) { race.avLargou = true; f.empurrar({ tipo: "largada", texto: "Luzes apagadas: é largada!", ttl: 3000 }, agora); } }
    // o DRS liberado para mim
    const z = m && m.drsZona >= 0 ? m.drsZona : -1;
    if (z >= 0 && race.avDrs !== z) f.empurrar({ tipo: "drs", texto: "DRS liberado: ataque na zona de detecção", ttl: 3200 }, agora);
    race.avDrs = z;
    // a volta mais rápida da corrida: muda quando alguém baixa o tempo
    let melhor = null; for (const p of S.players) if (p.best != null && (!melhor || p.best < melhor.best)) melhor = p;
    if (melhor && (race.avVmr == null || melhor.best < race.avVmr - 1e-6)) { if (m && melhor.id === m.id) f.empurrar({ tipo: "vmr", texto: `Você · ${fmt(melhor.best)}`, ttl: 3200 }, agora); race.avVmr = melhor.best; } // (só a sua)
    // o stop-and-go pendente: faixa fixa até cumprir (as voltas que restam mudam no lugar)
    // (2026-11-23: não fica mais fixo; aparece 5 s e de novo a cada volta que muda)
    const sg = m && m.stopGo && !m.dnf ? `Stop-and-go ${m.stopGo.s} s: cumpra em ${m.stopGo.v} volta${m.stopGo.v > 1 ? "s" : ""} · B pede o box` : null;
    if (sg && race.avSG !== sg) { race.avSG = sg; f.empurrar({ chave: "stopgo", tipo: "punicao", texto: sg, ttl: 5000 }, agora); }
    else if (!sg) { race.avSG = null; f.remover("stopgo", agora); }
    // minha bandeirada
    if (m && m.finish != null && !race.avFim) { race.avFim = true; f.empurrar({ tipo: "chegada", texto: "Bandeirada! Você cruzou a linha de chegada", ttl: 4000 }, agora); window.Narrador?.falarEvento("chegada"); Sound.tocar("chegada", 0.75); }
  }
  desenharAvisos();
}
// o que não é mensagem de corrida mas a direção de prova manda: a bandeira azul e os limites da pista
function bandeiraF1(m) {
  if (m && m.azul) return "BANDEIRA AZUL: deixe passar";
  // os limites da pista só aparecem enquanto o carro está fora da pista, ou por 4 s quando chega uma advertência nova (antes ficava fixo)
  if (m && m.avisosLimite) {
    const agora = performance.now();
    if (m.avisosLimite !== race.limAnt) { if (race.limAnt != null) race.limAte = agora + 4000; race.limAnt = m.avisosLimite; }
    if (race.offroad || agora < (race.limAte || 0)) return `LIMITES DA PISTA ${m.avisosLimite}/4`;
  }
  return "";
}
// O engenheiro avisa uma volta antes (no mínimo AVISO_S segundos) que a chuva vai chegar ou parar: a fala no rádio (radio.js, sem o
// mp3 fica em silêncio) e um aviso na tela. Uma vez por mudança do roteiro (a hora dela entra na chave).
const AVISO_CHUVA = { comeca: ["chuvachegando", "🌧️ Rádio: chuva chegando em uma volta"], para: ["chuvaparando", "🌤️ Rádio: a chuva está parando, a pista vai secar"] };
function avisoDeChuva(m) {
  const S = E.S, F = window.F1Regras;
  if (!m || m.finish != null || S.phase !== "race" || !S.clima || !S.clima.chove || !F.proximaMudanca || !(clima.t >= 0)) return;
  const mud = F.proximaMudanca(S.clima, clima.t), aviso = mud && AVISO_CHUVA[mud.tipo];
  if (!aviso || mud.em > Math.max(F.AVISO_S, m.last || m.best || 0) || (mud.tipo === "para" && !(clima.chuva > 0))) return;
  const vistos = race.chuvaAvisada || (race.chuvaAvisada = new Set()), chave = S.startAt + ":" + mud.quando;
  if (vistos.has(chave)) return; vistos.add(chave);
  radioF1(aviso[0], { forcar: true }); toast(aviso[1], 4200);
}
// O estrategista contratado na carreira (`S.estrategistas`, nível por equipe) diz em que volta a chuva vem, e o de elite também em que volta ela para. É uma estimativa pelo
// roteiro do clima e pela volta de referência de quem joga: refeita a cada volta, ele só fala de novo se a volta mudar.
function estrategistaDaChuva(m) {
  const S = E.S, F = window.F1Regras, ref = m && (m.best || m.last), nivel = (m && S.estrategistas && S.estrategistas[m.equipe]) || 0;
  if (!nivel || !ref || m.finish != null || S.phase !== "race" || !S.clima || !S.clima.chove || !F.proximaMudanca || !(clima.t >= 0)) return;
  const mud = F.proximaMudanca(S.clima, clima.t); if (!mud || (mud.tipo !== "comeca" && !(mud.tipo === "para" && nivel >= 2))) return;
  const vistos = race.chuvaPrevista || (race.chuvaPrevista = new Set()), volta = (m.laps || 0) + 1 + Math.floor(mud.em / ref), chave = S.startAt + ":" + mud.quando + ":" + volta; if (vistos.has(chave)) return;
  if (volta > (S.config.voltas || 0)) return; // só depois do fim da corrida: não interessa
  vistos.add(chave);
  window.Radio?.frase?.([mud.tipo === "comeca" ? "chuvavolta" : "secavolta", `volta-${volta}`], "estrategista", { forcar: true });
  toast(mud.tipo === "comeca" ? `🌧️ Estrategista: chuva prevista na volta ${volta}` : `🌤️ Estrategista: a chuva deve parar na volta ${volta}`, 6000);
}
// Na penúltima volta o engenheiro diz como a equipe vê a corrida (pedido do Thiago, 2026-11-13): contra a meta do GP na carreira
// (corrida:objetivoGP, a mesma do `objetivoDaCorrida`) ou, sem meta, contra o grid: pódio é ótimo, terço de cima é bom, o resto é ruim.
function balancoDaCorrida() {
  const pos = race.minhaPos, total = race.totalPos || 0; if (!(pos >= 1) || !total) return;
  let o = null; try { o = JSON.parse(localStorage.getItem("corrida:objetivoGP")); } catch { /* sem armazenamento */ }
  const meta = o && o.gp >= 1 && Date.now() - o.em <= 3 * 60 * 60 * 1000 ? o.gp : null;
  const sit = meta ? (pos < meta || pos === 1 ? "penultimaboa" : pos <= meta ? "penultimaok" : "penultimaruim")
    : pos <= 3 ? "penultimaboa" : pos <= Math.ceil(total / 2) ? "penultimaok" : "penultimaruim";
  radioF1(sit, { forcar: true });
}
// (2026-11-16, o Thiago: "falas na metade da corrida de acordo com as nossas decisões") Na volta do meio, o engenheiro fala do que o Paddock da
// carreira decidiu (sede.js guarda em corrida:paddockGP ao abrir a Central): primeiro o ultimato e a promessa ao patrocinador (contra a posição
// de agora), depois o companheiro (moral e lealdade), a ordem de corrida (agressividade) e a torcida e o patrocinador nos extremos. Uma fala só,
// e o texto aparece também na tela (as falas novas só tocam depois de gerar o áudio: GERAR-VOZES-CORRIDA.bat).
function meioDaCorrida() {
  let p = null; try { p = JSON.parse(localStorage.getItem("corrida:paddockGP")); } catch { /* sem armazenamento */ }
  if (!p || Date.now() - p.em > 3 * 60 * 60 * 1000) return;
  const pos = race.minhaPos;
  const sit = p.ultimato && pos >= 1 ? (pos <= p.ultimato ? "meioultimatook" : "meioultimatoruim")
    : p.promessa && pos >= 1 && p.meta ? (pos <= p.meta ? "meiopromessaok" : "meiopromessaruim")
    : p.moral <= 30 ? "meiocompanheirotenso" : p.moral >= 75 && p.lealdade >= 65 ? "meiocompanheirofiel"
    : p.agressividade >= 70 ? "meioataque" : p.agressividade <= 30 ? "meiolimpa"
    : p.torcida >= 75 ? "meiotorcida" : p.patrocinador >= 75 ? "meiopatrocinio" : null;
  if (!sit || !window.Radio || !E.S || E.S.config.regras !== "f1") return;
  const f = window.Radio.dizer(sit, { forcar: true }); if (f && f.texto) toast("📻 " + f.texto, 7000);
}
// (2026-11-16, a memória do Paddock) Na volta 2, o engenheiro lembra o que você disse nos últimos GPs (sede.js guarda a mais recente em
// corrida:paddockGP.memoria): culpou o carro, defendeu a equipe ou disse que o foco é você.
function memoriaDoPaddock() {
  let p = null; try { p = JSON.parse(localStorage.getItem("corrida:paddockGP")); } catch { /* sem armazenamento */ }
  if (!p || !p.memoria || Date.now() - p.em > 3 * 60 * 60 * 1000 || !window.Radio || !E.S || E.S.config.regras !== "f1") return;
  const f = window.Radio.dizer(p.memoria, { forcar: true }); if (f && f.texto) toast("📻 " + f.texto, 7000);
}
// O engenheiro diz o objetivo desta corrida na largada (na carreira: sede.js e grupo.js guardam a meta do GP ao abrir a Central).
function objetivoDaCorrida() {
  if (race.objetivoDito) return; race.objetivoDito = true;
  { // (2026-11-16) o plano da corrida que você escolheu no Paddock (sede.js: corrida:paddockGP)
    let p = null; try { p = JSON.parse(localStorage.getItem("corrida:paddockGP")); } catch { /* sem armazenamento */ }
    if (p && Date.now() - p.em <= 3 * 60 * 60 * 1000 && p.rixa > 0) setTimeout(() => { const f = window.Radio?.dizer("rivalrixa", { forcar: true }); if (f && f.texto) toast("📻 " + f.texto, 6000); }, 20000); // (a rivalidade: as batidas de antes)
    // (2026-11-21) os eventos do fim de semana (paddock.js): o engenheiro conta como o carro está, e o pneu da pista (o pneu por distância)
    const ev = p && Date.now() - p.em <= 3 * 60 * 60 * 1000 && p.eventos ? p.eventos : {}, falaEv = ev.motorNoLimite === "trocar" ? "evmotornovo" : ev.motorNoLimite === "seguir" ? "evmotorvelho"
      : ev.pacoteNovo === "tunel" || ev.pacoteOk === true ? "evpacoteok" : ev.pacoteOk === false ? "evpacoteruim" : ev.chassiReserva === "reserva" ? "evchassi" : ev.calor === "poupar" ? "evcalorpoupar" : ev.calor === "manter" ? "evcalormanter" : null;
    if (falaEv) setTimeout(() => { const f = window.Radio?.dizer(falaEv, { forcar: true }); if (f && f.texto) toast("📻 " + f.texto, 6000); }, 15000);
    if (ev.desafio || ev.apostaPatrocinador === "aceitar") setTimeout(() => { const f = window.Radio?.dizer(ev.desafio ? "evdesafio" : "evaposta", { forcar: true }); if (f && f.texto) toast("📻 " + f.texto, 6000); }, 26000);
    { const rel = window.F1Regras?.relDaPista ? window.F1Regras.relDaPista(E.S?.config?.pista) : 1; if (E.S?.config?.regras === "f1" && (rel >= 1.15 || rel <= 0.95)) setTimeout(() => { const f = window.Radio?.dizer(rel >= 1.15 ? "pistalonga" : "pistacurta"); if (f && f.texto) toast("📻 " + f.texto, 6000); }, 34000); }
    if (p && Date.now() - p.em <= 3 * 60 * 60 * 1000 && ["arriscar", "seguro", "largada", "final", "pneu"].includes(p.plano)) setTimeout(() => { const f = window.Radio?.dizer({ arriscar: "riscoarriscar", seguro: "riscoseguro", largada: "riscolargada", final: "riscofinal", pneu: "riscopneu" }[p.plano], { forcar: true }); if (f && f.texto) toast("📻 " + f.texto, 6000); }, 9000);
  }
  let o = null; try { o = JSON.parse(localStorage.getItem("corrida:objetivoGP")); } catch { /* sem armazenamento */ }
  if (!o || !(o.gp >= 1) || Date.now() - o.em > 3 * 60 * 60 * 1000) return;
  window.Radio?.frase?.(o.gp === 1 ? ["objetivovencer", "objetivofim"] : ["objetivo", `top-${Math.min(20, o.gp)}`], "objetivo", { forcar: true });
}
// (2026-11-23, o Thiago: "a torre de troca de posições precisa ser mais animada") os efeitos de uma vez só em cada linha, quando algo muda para o
// mesmo piloto: o brilho que atravessa a linha (verde subiu, vermelho caiu) com o número girando como placar, a etiqueta (BOX, DNF, punição)
// deslizando, o roxo da volta mais rápida piscando e a sua linha com um anel. hud-f1.css: .tl::after e os @keyframes tt*.
const MOVE_OK = () => !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
function ic0(l) { return l.dif.tipo === "out" ? (l.dsq ? "DSQ" : "DNF") : l.noBox ? "BOX" : l.acabou ? "FIM" : l.sg ? "SG" : l.penal > 0 ? `+${l.penal}s` : ""; }
// (num atributo data-*, não na classe: a linha troca de classe a cada mudança e cortaria o efeito no meio)
function reanimar(el, nome) { const at = "data-" + nome; el.removeAttribute(at); void el.offsetWidth; el.setAttribute(at, ""); clearTimeout(el["_t" + nome]); el["_t" + nome] = setTimeout(() => el.removeAttribute(at), 1400); }
function animarLinhaTorre(d, c, l, aviso, ic) {
  if (!MOVE_OK()) { d._ic = ic; d._vmr = !!l.volta; d._pos = l.pos; return; }
  if (d._pos != null && d._pos !== l.pos && E.S.phase === "race") {
    reanimar(d, l.pos < d._pos ? "tt-ganhou" : "tt-perdeu");
    c[0].animate([{ transform: "rotateX(90deg)", opacity: 0 }, { transform: "none", opacity: 1 }], { duration: 320, easing: "cubic-bezier(.2,.9,.3,1)" });
    if (l.eu) reanimar(d, "tt-eu");
  }
  if (ic && ic !== d._ic) c[4].animate([{ transform: "translateX(16px)", opacity: 0 }, { transform: "none", opacity: 1 }], { duration: 300, easing: "cubic-bezier(.2,1.3,.4,1)" });
  if ((ic === "DNF" || ic === "DSQ") && d._ic !== ic) reanimar(d, "tt-fora");
  if (l.volta && !d._vmr) reanimar(d, "tt-roxo");
  d._ic = ic; d._vmr = !!l.volta; d._pos = l.pos;
}
function hudF1(m, st, now) {
  estrategistaDaChuva(m);
  const t0 = performance.now(); // (chamado 2 vezes por segundo pelo hud(); o mostrador é o instrumentos(), a cada quadro)
  avisoDeChuva(m);
  if (race.pneu && m && m.finish == null && m.started && race.pneu.desgaste > window.F1Regras.PENHASCO * 0.75 && race.pneu.desgaste <= window.F1Regras.PENHASCO) radioF1("pneu");
  montarTorre();
  const T = window.HudTorre, F = window.F1Regras, HM = window.HudMfd, tr = race.tr, cfg = E.S.config;
  if (!race.hudEsc) { let L = 0; for (let i = 0; i < tr.n; i++) { const a = tr.pts[i], b = tr.pts[(i + 1) % tr.n]; L += Math.hypot(b.x - a.x, b.y - a.y); } race.hudEsc = L / tr.n; } // unidades de pista por índice
  const vs = race.hudV || (race.hudV = {}), eqs = window.F1Pilotos ? window.F1Pilotos.EQUIPES : {};
  const cors = st.map((r) => {
    const p = r.p, gh = race.ghosts.get(r.id), v = m && r.id === m.id ? Math.abs(race.car.v) : gh && gh.v ? Math.abs(gh.v) : 0;
    vs[r.id] = vs[r.id] == null ? v : vs[r.id] + (v - vs[r.id]) * 0.3;
    return { id: r.id, prog: r.prog, v: vs[r.id], dnf: !!p.dnf, dsq: !!p.dsq, sg: !!p.stopGo, noBox: !!p.noBox, penal: p.penal || 0, done: r.done, best: p.best, pneu: p.pneuAtual || p.pneu, sigla: T.siglaDe(p), nome: p.name, equipe: p.equipe || "", cor: (eqs[p.equipe] || {}).cor || p.color, bot: p.bot, nomeRadio: p.nomeCompleto ? String(p.nomeCompleto).split(" ").pop() : p.name, desg: p.desg || 0, paradas: p.paradas || 0 };
  });
  race.hudCors = cors;
  // a cronometragem: cada carro registra (progresso, hora) a cada tick; o intervalo é o tempo medido entre dois carros (hud-torre.js)
  const cron = race.cron || (race.cron = T.criarCronometragem()), agoraS = t0 / 1000;
  for (const c of cors) cron.registrar(c.id, c.prog, agoraS, tr.n);
  let linhas = T.torre(cors, { n: tr.n, meuId: m && m.id, esc: race.hudEsc, atraso: (c, lid) => cron.atraso(lid.id, c.prog, agoraS) });
  const q = E.S.phase === "quali" && E.S.quali;
  if (q) { // na classificação a torre é a tabela de tempos da sessão: a pole com o tempo, os outros com a diferença para ela
    const pole = q.tabela[0], tempos = new Map(q.tabela.map((x) => [x.id, x.tempo]));
    const ids = [...q.tabela.map((x) => x.id), ...cors.filter((c) => !tempos.has(c.id) && q.ativos.includes(c.id)).map((c) => c.id)];
    const cq = ids.map((id) => cors.find((c) => c.id === id)).filter(Boolean);
    linhas = T.torre(cq, { n: tr.n, meuId: m && m.id, esc: race.hudEsc }).map((l) => ({ ...l, volta: !!pole && l.id === pole.id,
      dif: !tempos.has(l.id) ? { tipo: "m", texto: "Sem tempo" } : pole && l.id === pole.id ? { tipo: "lider", texto: tempo3(tempos.get(l.id)) } : { tipo: "seg", texto: `+${(tempos.get(l.id) - pole.tempo).toFixed(3)}` } }));
  }
  if (!q) gapF1(linhas, cors, m, cron, agoraS);
  set(document.querySelector("#hTorre .tt-modo"), "t", q ? "QUALI" : "RACE"); set($("tVoltaRot"), "t", q ? "SESSÃO" : "VOLTA");
  // (2026-11-25, a imagem do Thiago) a faixa da bandeira embaixo da volta: "BANDEIRA AMARELA" e o setor dela (a direção de prova: corrida-f1-direcao.js), ou o safety car
  { const d = E.S.direcao, am = d && d.amarelo, sc = d && d.safety, fl = $("tFlag");
    if (fl) { const tit = sc ? "SAFETY CAR" : am ? "BANDEIRA AMARELA" : "", sub = sc ? "MANTENHA A POSIÇÃO" : am ? `SETOR ${(am.setor | 0) + 1}` : "";
      set(fl, "d", tit ? "" : "none"); if (tit && fl.hidden) fl.hidden = false; set($("tFlagTit"), "t", tit); set($("tFlagSub"), "t", sub); set(fl, "c", "tt-flag" + (sc ? " sc" : "")); } }
  // a volta no topo: a do SEU carro enquanto você corre (2026-11-21, o Thiago: "quando eu ainda estou atrás da linha, aparece uma volta a mais quando o
  // primeiro já passou": era a do líder, como na TV); de quem só assiste, ou depois da sua chegada, a do líder. Na classificação, a sessão e o tempo que falta
  const lid = st[0] && st[0].p, euNaPista = !!m && m.finish == null && !m.dnf, ref = euNaPista ? m : lid;
  const volta = ref ? Math.max(1, Math.min(cfg.voltas, (ref.started ? ref.laps : 0) + 1)) : 1, acabou = euNaPista ? false : !!lid && lid.finish != null;
  if (q) { const resta = Math.max(0, (q.fimAt - now) / 1000); set($("tVolta"), "t", q.nome); set($("tVoltaTot"), "t", q.pausa ? " · fim" : now < q.startAt ? "" : ` · ${resta > 0 ? mmss(resta) : "bandeirada"}`); }
  else { set($("tVolta"), "t", acabou ? "BANDEIRADA" : volta); set($("tVoltaTot"), "t", acabou ? "" : ` / ${cfg.voltas}`); }
  const compacta = torreCompacta(), peq = innerWidth < 700;
  // compacta: o líder e os vizinhos (5 linhas); completa: todos que cabem, sem passar do minimapa e do clima embaixo
  const max = compacta ? COMPACTA_N : Math.max(6, Math.min(22, Math.floor((innerHeight - (peq ? 200 : 250)) / (peq ? 22 : 28)))), eu = linhas.findIndex((l) => l.eu);
  set($("hTorre"), "c", "hud" + (compacta ? " compacta" : " completa")); set($("tAlt"), "aria-pressed", String(!compacta));
  if (E.S.phase === "race" && eu >= 0 && window.Radio && m && m.started && !m.dnf && m.finish == null) { window.Radio.posicao(linhas[eu].pos, String(race.startAt)); race.minhaPos = linhas[eu].pos; race.totalPos = linhas.length; race.radioCtx = { cors, m, cron, agoraS }; radioRivais(cors, m, cron, agoraS); }
  const ver = T.recortar(linhas.length, eu, max), box = $("tLinhas").children;
  // Guarda a posição visual anterior antes de reutilizar as linhas da torre.
  const posAnt = race.torrePos, indicacoes = race.torreIndicacoes || (race.torreIndicacoes = new Map());
  const anterior = new Map(), mudou = !!posAnt && [...box].some((d, k) => (d._piloto || null) !== (ver[k] != null ? linhas[ver[k]].id : null));
  if (mudou) for (const d of box) {
    if (d._piloto) anterior.set(d._piloto, { y: d.getBoundingClientRect().top, altura: d.getBoundingClientRect().height });
    if (d._movimento) { d._movimento.cancel(); d._movimento = null; }
  }
  if (posAnt && E.S.phase === "race" && now >= race.startAt) for (const l of linhas) {
    const antes = posAnt.get(l.id);
    if (antes != null && antes !== l.pos) indicacoes.set(l.id, { subiu: l.pos < antes, ate: t0 + 2600 });
  }
  race.torrePos = new Map(linhas.map((l) => [l.id, l.pos]));
  for (const [id, aviso] of indicacoes) if (aviso.ate <= t0) indicacoes.delete(id);
  for (let k = 0; k < box.length; k++) {
    const d = box[k], l = ver[k] != null ? linhas[ver[k]] : null;
    const aviso = l && indicacoes.get(l.id);
    set(d, "c", l ? "tl" + (l.eu ? " eu" : "") + (l.pos === 1 ? " p1" : "") + (l.volta ? " vmr" : "") + (l.dif.tipo === "out" ? " out" : "") + (aviso ? " trocou" : "") : "tl hidden");
    const prevId = d._piloto; d._piloto = l ? l.id : null;
    if (!l) continue;
    const c = d.children; // n, eq, sg, pn, ic, df, vrx
    set(c[0], "t", l.pos); logoNaTorre(c[1], l); set(c[2], "t", l.sigla);
    if (prevId === l.id) animarLinhaTorre(d, c, l, aviso, ic0(l)); else { d._ic = ic0(l); d._vmr = !!l.volta; d._pos = l.pos; }
    set(c[3], "t", l.letra); set(c[3], "col", (F.PNEUS[l.pneu] || F.PNEUS.medio).cor);
    const ic = l.dif.tipo === "out" ? (l.dsq ? "DSQ" : "DNF") : l.noBox ? "BOX" : l.acabou ? "FIM" : l.sg ? "SG" : l.penal > 0 ? `+${l.penal}s` : ""; // fora (ou desclassificado), no box, bandeirado, com stop-and-go a cumprir ou punido
    set(c[4], "t", ic); set(c[4], "c", "ic" + (ic === "DNF" || ic === "DSQ" ? " dnf" : ic === "BOX" ? " box" : ic === "FIM" ? " fim" : ic ? " pen" : ""));
    set(c[5], "t", l.dif.texto); set(c[5], "c", "df " + l.dif.tipo); set(c[6], "d", l.volta ? "" : "none");
    set(c[7], "t", aviso ? (aviso.subiu ? "▲" : "▼") : "");
    set(c[7], "c", "troca" + (aviso ? (aviso.subiu ? " sobe" : " desce") : ""));
    set(c[7], "aria-label", aviso ? (aviso.subiu ? "Subiu de posição" : "Perdeu posição") : "");
    set(c[7], "aria-hidden", String(!aviso));
  }
  // FLIP: o piloto vai da posição anterior à nova; mudanças rápidas começam da posição visível.
  if (mudou && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) for (let k = 0; k < box.length; k++) {
    const d = box[k], l = ver[k] != null ? linhas[ver[k]] : null, antiga = l && anterior.get(l.id);
    if (!antiga || !posAnt.has(l.id) || posAnt.get(l.id) === l.pos) continue;
    let deslocamento = antiga.y - d.getBoundingClientRect().top;
    if (!deslocamento && l.eu) deslocamento = Math.sign(posAnt.get(l.id) - l.pos) * antiga.altura;
    if (deslocamento) d._movimento = d.animate([{ transform: `translateY(${deslocamento}px)` }, { transform: "translateY(0)" }], { duration: 260, easing: "cubic-bezier(0.77, 0, 0.175, 1)" });
  }
  // o mostrador central: bateria, marcha, velocidade, rotação e o modo do ERS
  const kmh = race.hudKmh || 0, modoErs = race.hudModoErs || HM.modoDoErs({ ativo: false, carga: 0, subindo: false }), carga = race.ers ? race.ers.carga : 0;
  // o estilo "Transmissão (TV)" (hud-tv.js): a batalha dentro da torre, o cartão do piloto, o novo líder e a caixa de marcha
  hudTv({ linhas, ver, m, compacta, fase: E.S.phase, batalha: (filaAvisos().visiveis(Date.now()).find((a) => a.tipo === "batalha") || {}).texto || null, kmh, marcha: !m ? "" : (kmh < 1 && !race.marcha ? "N" : race.marcha || 1), carga, ersAtivo: !!race.ersAtivo });
  atualizarTempo(m, st, now); // o quadro do alto à direita (setores, posição, volta atual, melhor)
  // o MFD e as punições
  const est = estrategia(m, cors, race.hudEsc);
  atualizarMfd({ m, st, cors, linhas, compacta, modoErs, tp: est.tp, janela: est.janela, perda: est.perda, retorno: est.retorno, int: m ? HM.intervalos(cors, m.id, race.hudEsc, undefined, cron, agoraS) : {}, vr: HM.donoDaVoltaRapida(E.S.players) });
  desenharBanner(m, t0); desenharCrono(t0); atualizarMenuBox();
}
// o logo da equipe na linha da torre (2026-11-15, pela imagem do Thiago: logos no lugar das barrinhas); sem logo, ou se a imagem falhar,
// volta a barrinha na cor da equipe. A imagem só é trocada quando a equipe da linha muda (as linhas são reaproveitadas a cada quadro).
function logoNaTorre(el, l) {
  const e = l.equipe && window.EQUIPES_F1 && window.EQUIPES_F1[l.equipe], src = e && e.arquivo ? (window.logoF1 || ((i) => "/api/corrida/logo/" + i))(l.equipe) : "";
  if (el._src !== src) {
    el._src = src; const img = el.firstChild;
    el.classList.toggle("logo", !!src); el.classList.remove("falhou");
    if (src) { img.onerror = () => el.classList.add("falhou"); img.src = src; img.title = e.nome || ""; } else img.removeAttribute("src");
  }
  set(el, "bg", src && !el.classList.contains("falhou") ? "transparent" : l.cor);
}
// ---------- as cinco luzes da largada (regras de F1) ----------
// Uma acende por segundo e as cinco apagam juntas depois da espera sorteada pelo servidor (`luzes.espera`): a largada
// é quando apagam. Mostra a fileira no alto da tela (a do pórtico fica lá longe, na frente do grid) e acende também o pórtico.
function luzesDaLargada(left) {
  const l = race.luzes, el = $("hLuzes"); if (!el) return;
  const n = !l || left <= 0 || left > l.espera + 4 ? 0 : Math.min(5, Math.floor(l.espera + 5 - left));
  el.classList.toggle("hidden", !l || left <= -1.2 || (race.tvAte > 0 && sNow() < race.tvAte)); // (durante a transmissão de TV as luzes não aparecem)
  if (race.luzN === n) return;
  if (n > race.luzN) Sound.beep(false);
  race.luzN = n; el.querySelectorAll("i").forEach((i, k) => i.classList.toggle("on", k < n)); if (race.tr.luzes) race.tr.luzes.set(n);
}
// ---------- a classificação (regras de F1) ----------
const tempo3 = (s) => (s == null ? "—" : `${Math.floor(s / 60)}:${(s % 60).toFixed(3).padStart(6, "0")}`);
const mmss = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
const pilotoNome = (p) => (p && (p.nomeCompleto || p.name)) || "?";
// o logo da equipe na tabela da classificação (passar o mouse dá o nome); sem equipe ou sem arquivo, fica a faixa na cor (a sigla entra pelo menus.js se a imagem falhar)
function logoEquipe(p, cls) {
  const e = p && p.equipe && window.EQUIPES_F1 && window.EQUIPES_F1[p.equipe], nome = p && p.equipe && window.F1Pilotos && window.F1Pilotos.EQUIPES[p.equipe];
  if (!e || !e.arquivo) return `<i class="faixa-eq" style="background:${p ? p.color : "#999"}"></i>`;
  return `<span class="equipe-marca ${cls}" style="--equipe:${e.cor}" title="${h((nome && nome.nome) || e.nome)}"><img data-logo-f1 src="${(window.logoF1 || ((i) => "/api/corrida/logo/" + i))(p.equipe)}" alt="${h((nome && nome.nome) || e.nome)}" data-sigla="${h(e.sigla)}"></span>`;
}
// o lugar no grid de quem foi eliminado na sessão `i` (quem passa tem `sessoes[i + 1]` carros): depois dos que seguem
const lugarDoEliminado = (q, i, id) => { const f = q.fechadas[i], passam = f.ordem.length - f.eliminados.length; return passam + f.eliminados.indexOf(id) + 1; };
// (2026-11-23, o Thiago: "não temos falas específicas para os qualifies") o engenheiro na classificação: a sessão abrindo, a volta melhorada, a zona de
// eliminação perto do fim, o último minuto, e no fim da sessão se passou ou caiu (o resultado final segue em Radio.classificacao). Cada uma uma vez só.
function radioDaClassificacao(q, m, dentro, meu, pos, restante, now) {
  const R = window.Radio; if (!R || !m || !E.S) return;
  const k = `${E.S.startAt}:${q.nome}`, passam = q.sessoes && q.sessoes[q.i + 1], diga = (sit) => () => R.dizer(sit, { forcar: true });
  if (q.pausa) {
    if (q.grid) return; const f = q.fechadas[q.fechadas.length - 1]; if (!f || !f.ordem.some((x) => x.id === m.id)) return;
    R.uma("qfim:" + k, diga(f.eliminados.includes(m.id) ? "qualieliminado" : "qualipassou")); return;
  }
  if (!dentro || now < q.startAt) return;
  R.uma("qabre:" + k, diga("qualiabre"));
  if (meu && Number.isFinite(meu.tempo)) { if (race.qMeu && race.qMeu.k === k && meu.tempo < race.qMeu.t - 0.0005) R.uma(`qmelhor:${k}:${meu.tempo}`, diga("qualimelhorou")); race.qMeu = { k, t: meu.tempo }; }
  if (passam && pos > passam && restante > 0 && restante <= 90) R.uma("qcorte:" + k, diga("qualicorte"));
  if (restante > 0 && restante <= 60) R.uma("qultimo:" + k, diga("qualiultimo"));
}
function hudClassificacao(m, now) {
  const q = E.S.quali; if (!q) return;
  const tab = q.tabela, dentro = !!m && q.ativos.includes(m.id), pos = dentro ? tab.findIndex((x) => x.id === m.id) + 1 : 0, restante = Math.max(0, (q.fimAt - now) / 1000);
  const meu = m && tab.find((x) => x.id === m.id), pole = tab[0];
  $("hProg").textContent = q.nome; const frac = Math.max(0, Math.min(1, 1 - restante / Math.max(1, (q.fimAt - q.startAt) / 1000))); $("hBarra").style.width = Math.round(q.pausa ? 100 : frac * 100) + "%";
  $("hPos").innerHTML = dentro ? `${pos ? pos + "º" : "—"}<small>/${q.ativos.length}</small>` : "👀";
  $("hLap").textContent = q.pausa ? `${q.nome} encerrado` : now < q.startAt ? q.nome : restante > 0 ? `${q.nome} · ${mmss(restante)}` : `${q.nome} · bandeirada`;
  $("hTime").textContent = meu ? `melhor ${tempo3(meu.tempo)}` : dentro ? "sem tempo" : "";
  const el = $("hDelta"); el.textContent = meu && pole && pole.id !== m.id ? `+${(meu.tempo - pole.tempo).toFixed(3)} s da pole` : ""; el.className = "time num behind";
  const linhas = tab.slice(0, 8).map((x, i) => { const p = P(x.id); return `<div class="${m && x.id === m.id ? "eu" : ""}"><span>${i + 1}</span>${logoEquipe(p, "q-marca")}${h(p ? p.name : "?")}<em>${tempo3(x.tempo)}</em></div>`; });
  if (meu && pos > 8) linhas.push(`<div class="eu"><span>${pos}</span>${logoEquipe(m, "q-marca")}${h(m.name)} <em>${tempo3(meu.tempo)}</em></div>`);
  const quadro = linhas.join(""); if (race.hudQuadro !== quadro) { race.hudQuadro = quadro; $("hBoard").innerHTML = quadro; }
  const eliminado = m && !dentro ? q.fechadas.findIndex((f) => f.eliminados.includes(m.id)) : -1;
  let msg = "";
  if (q.pausa) msg = q.grid ? "🏁 Escolha o pneu e confirme a largada" : `🔴 ${q.nome} encerrado`;
  else if (eliminado >= 0) msg = `🔴 Eliminado no ${q.fechadas[eliminado].nome}: largará em ${lugarDoEliminado(q, eliminado, m.id)}º`;
  else if (dentro && now < q.startAt) msg = "⏱️ Classificação: faça a sua melhor volta lançada";
  else if (dentro && restante <= 0) msg = "🏁 Bandeirada: termine a volta";
  else if (dentro && !meu) msg = "⏱️ A volta conta na linha de chegada";
  if (E.S.config.regras === "f1") estadoF1(msg); else $("hMsg").textContent = msg;
  radioDaClassificacao(q, m, dentro, meu, pos, restante, now);
  const bp = $("bPronto"); if (bp) { bp.classList.toggle("hidden", !dentro || q.pausa); bp.disabled = q.pronto.includes(m && m.id); }
}
// a tela das pausas da classificação (o resultado de cada Q e os ajustes do carro): pos-quali.js
export { renderQuali } from "./pos-quali.js";
// minimapa redondo que gira com o carro (a frente é para cima): a pista em cinza e o caminho à frente em azul-claro
function minimapa(st, m) {
  $("mini")?.classList.toggle("perto", !!(race.hudF1 && mapaPerto));
  if (race.hudF1) return mapaPerto ? minimapaPertoF1(st, m) : minimapaF1(st, m); // nas regras de F1: o traçado inteiro ou o de perto (hud-painel.js)
  const cv = $("mini"), c = cv.getContext("2d"), S = cv.width, tr = race.tr, eu = m ? race.car : (st[0] && race.ghosts.get(st[0].id)) || race.car;
  const esc = S / 2 / 900, idx = m ? race.idx : eu.idx || 0;
  c.clearRect(0, 0, S, S); c.save();
  const fd = c.createRadialGradient(S / 2, S / 2, S * 0.1, S / 2, S / 2, S / 2); fd.addColorStop(0, "#1a2230ee"); fd.addColorStop(1, "#080b11ee");
  c.beginPath(); c.arc(S / 2, S / 2, S / 2 - 3, 0, 7); c.fillStyle = fd; c.fill(); c.clip();
  c.translate(S / 2, S / 2 + S * 0.12); c.rotate(-eu.a - Math.PI / 2); c.scale(esc, esc); c.translate(-eu.x, -eu.y);
  c.lineCap = c.lineJoin = "round";
  c.beginPath(); for (let i = 0; i <= tr.n; i += 3) { const p = tr.pts[i % tr.n]; i ? c.lineTo(p.x, p.y) : c.moveTo(p.x, p.y); }
  c.strokeStyle = "#8d97a6"; c.lineWidth = 34 / esc / 6; c.stroke();
  c.beginPath(); for (let k = 0; k <= 260; k += 2) { const p = tr.pts[(idx + k) % tr.n]; k ? c.lineTo(p.x, p.y) : c.moveTo(p.x, p.y); }
  c.strokeStyle = "#5fe6ff"; c.lineWidth = 34 / esc / 6; c.stroke();
  for (const r of st) {
    if (m && r.id === m.id) continue; const gh = race.ghosts.get(r.id); if (!gh) continue;
    c.beginPath(); c.arc(gh.x, gh.y, 7 / esc / 1.4, 0, 7); c.fillStyle = r.p.color; c.fill(); c.lineWidth = 2.2 / esc; c.strokeStyle = "#fff"; c.stroke();
  }
  c.restore();
  // eu: a setinha no meio, e o "N" do norte girando na borda
  c.save(); c.translate(S / 2, S / 2 + S * 0.12); c.beginPath(); c.moveTo(0, -11); c.lineTo(8, 8); c.lineTo(0, 4); c.lineTo(-8, 8); c.closePath(); c.fillStyle = "#fff"; c.fill(); c.lineWidth = 2; c.strokeStyle = "#0b1016"; c.stroke(); c.restore();
  const na = -eu.a - Math.PI / 2 - Math.PI / 2, nr = S / 2 - 16;
  c.font = "800 15px Figtree, sans-serif"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillStyle = "#fff"; c.fillText("N", S / 2 + Math.cos(na) * nr, S / 2 + Math.sin(na) * nr);
  c.beginPath(); c.arc(S / 2, S / 2, S / 2 - 3, 0, 7); c.lineWidth = 3; c.strokeStyle = "#ffffffcc"; c.stroke();
}
// velocímetro em arco: risquinhos, a faixa vermelha no fim, o arco aceso até a velocidade, a marcha e o número grande
// o que vai a cada quadro: o mostrador da F1 (marcha, velocidade, luzes de rotação, ERS, DRS), a caixa de marcha do estilo TV e o
// velocímetro do arcade (com a marcha). Quem só assiste vê o do líder (o id guardado pela parte lenta).
function instrumentos(m) {
  const vg = m ? race.car.v : (race.hudLiderId != null && race.ghosts.get(race.hudLiderId)?.v) || 0;
  if (!race.hudF1) { velocimetro(Math.abs(vg)); return; }
  const T = window.HudTorre, HM = window.HudMfd; if (!T || !HM) return;
  montarTorre(); // (o painel nasce aqui: o mostrador roda antes da parte lenta, e sem ele o hud() quebrava todo quadro)
  const t0 = performance.now(), kmh = Math.round(Math.abs(vg) * T.KMH_POR_U), carga = race.ers ? race.ers.carga : 0;
  if (carga > (race.hudCargaAnt == null ? carga : race.hudCargaAnt) + 0.0004) race.hudHarv = t0; race.hudCargaAnt = carga; // recarregando (frear ou tirar o pé)
  const modoErs = HM.modoDoErs({ ativo: !!race.ersAtivo, carga, subindo: t0 - (race.hudHarv || -1e9) < 400 });
  race.hudKmh = kmh; race.hudModoErs = modoErs;
  atualizarCentro({ m, kmh, modoErs });
  hudTvMarcha({ kmh, marcha: !m ? "" : (kmh < 1 && !race.marcha ? "N" : race.marcha || 1), carga, ersAtivo: !!race.ersAtivo });
}
function velocimetro(v) {
  if (race.hudF1) return; // nas regras de F1 quem mostra a velocidade é o painel (hudF1)
  const cv = $("velo"), c = cv.getContext("2d"), W = cv.width, H = cv.height, kmh = Math.round(v * 0.75);
  const marcha = race.marcha || 1, manual = E.S.config.cambio === "manual", pn = race.pneu;
  const dano = pn && me() ? Math.round(me().dano || 0) : 0;
  const chave = kmh + ":" + marcha + (pn ? ":" + pn.composto + Math.round(pn.desgaste * 100) + window.F1Regras.frio(pn) + ":" + dano : ""); if (race.hudVelo === chave) return; race.hudVelo = chave;
  const cx = W * 0.56, cy = H * 0.5, r = H * 0.4, a0 = Math.PI * 0.8, a1 = Math.PI * 2.2, max = 300, ang = (k) => a0 + (a1 - a0) * Math.min(1, k / max);
  c.clearRect(0, 0, W, H); c.lineCap = "round";
  c.beginPath(); c.arc(cx, cy, r, a0, a1); c.lineWidth = 3; c.strokeStyle = "#ffffff55"; c.stroke();
  c.beginPath(); c.arc(cx, cy, r, ang(250), a1); c.lineWidth = 6; c.strokeStyle = "#ff3d6e"; c.stroke();
  for (let k = 0; k <= max; k += 20) { const a = ang(k), big = k % 60 === 0; c.beginPath(); c.moveTo(cx + Math.cos(a) * (r - (big ? 14 : 8)), cy + Math.sin(a) * (r - (big ? 14 : 8))); c.lineTo(cx + Math.cos(a) * (r - 2), cy + Math.sin(a) * (r - 2)); c.lineWidth = big ? 3 : 1.5; c.strokeStyle = "#ffffffcc"; c.stroke(); }
  c.beginPath(); c.arc(cx, cy, r - 6, a0, ang(kmh)); c.lineWidth = 5; c.strokeStyle = kmh > 250 ? "#ff3d6e" : "#ffffff"; c.shadowColor = "#fff"; c.shadowBlur = 8; c.stroke(); c.shadowBlur = 0;
  // a marcha num círculo no meio do arco, e embaixo (no vão do arco) a velocidade grande e "KM/H"
  c.beginPath(); c.arc(cx, cy - 4, 17, 0, 7); c.fillStyle = "#0b1016aa"; c.fill(); c.lineWidth = 2; c.strokeStyle = "#ffffff99"; c.stroke();
  c.fillStyle = "#fff"; c.textAlign = "center"; c.textBaseline = "middle"; c.font = "800 20px Figtree, sans-serif"; c.fillText(String(marcha), cx, cy - 3);
  if (manual) { c.font = "800 9px Figtree, sans-serif"; c.fillStyle = "#ffd23f"; c.fillText("MANUAL", cx, cy + 22); }
  { const rpm = Math.min(1, race.rpm || 0); for (let k = 0; k < 10; k++) { c.fillStyle = k / 10 < rpm ? (k < 6 ? "#2ecc71" : k < 8 ? "#ff3d6e" : "#5fc8ff") : "#ffffff22"; c.fillRect(cx - 50 + k * 10.4, cy - r - 12, 8, 5); } } // luzes de troca, como no volante do F1
  c.shadowColor = "#000a"; c.shadowBlur = 6;
  c.fillStyle = "#fff"; c.font = "500 58px Figtree, sans-serif"; c.textBaseline = "alphabetic"; c.fillText(String(kmh), cx, cy + r + 18);
  c.font = "800 12px Figtree, sans-serif"; c.fillStyle = "#ffffffcc"; c.textAlign = "left"; c.fillText("KM/H", cx + r * 0.78, cy + r + 16); c.shadowBlur = 0;
  if (pn) { pneuHud(c, pn, 30, H - 46); danoHud(c, dano, 6, H - 80); }
}
// a barra de dano do carro (regras de F1), em cima do pneu: enche de verde a vermelho conforme as batidas; em 100% é perda total
function danoHud(c, dano, x, y) {
  const w = 72, cor = dano >= 66 ? "#ff3d6e" : dano >= 33 ? "#ffb02e" : "#2ecc71";
  c.fillStyle = "#0b1016cc"; c.fillRect(x, y, w, 9);
  c.fillStyle = cor; c.fillRect(x, y, w * Math.min(1, dano / 100), 9);
  c.lineWidth = 1; c.strokeStyle = "#ffffff66"; c.strokeRect(x + 0.5, y + 0.5, w - 1, 8);
  c.fillStyle = "#fff"; c.textAlign = "left"; c.textBaseline = "bottom"; c.font = "800 9px Figtree, sans-serif"; c.fillText(`DANO ${dano}%`, x, y - 2);
}
// O engenheiro fala de quem está perto (radio.js `frase`, os pedaços de radio/falas.js), de 35 a 70 s, sorteado: o carro da frente (nome,
// distância e o pneu dele, ou se estamos chegando ou ele está abrindo) ou o de trás (chegando ou com margem). `forcar`: o pedido do MFD.
export function radioRivais(cors, m, cron, agoraS, pedido = null) {
  const R = window.Radio, F = window.RadioFalas, HM = window.HudMfd; if (!R || !F || !F.pecaDoGap || !HM || !m) return null;
  const agora = performance.now();
  if (!pedido && agora < (race.radioRivT || (race.radioRivT = agora + 25000))) return null;
  race.radioRivT = agora + 35000 + Math.random() * 35000;
  const iv = HM.intervalos(cors, m.id, race.hudEsc, 22, cron, agoraS), porId = new Map(cors.map((c) => [c.id, c]));
  const ant = race.radioGap || (race.radioGap = {}), nome = (c) => F.pecaDoNome(c.nomeRadio || c.nome);
  const fr = iv.frente && porId.get(iv.frente.id), tr = iv.tras && porId.get(iv.tras.id);
  const sobre = (c, seg, chave) => { const a = ant[chave]; ant[chave] = { id: c.id, seg }; return a && a.id === c.id ? seg - a.seg : 0; };
  if (fr && iv.frente.seg != null && (pedido === "frente" || (!pedido && iv.frente.seg < 3.2))) {
    const d = sobre(fr, iv.frente.seg, "f"), pneu = String(fr.pneu || "medio");
    const comentario = fr.desg >= 60 ? "rivalgasto" : fr.desg <= 8 && fr.paradas > 0 ? "rivalnovo" : d < -0.3 ? "alcancando" : d > 0.3 ? "afastando" : "rival" + pneu;
    return R.frase([R.pedaco("frente"), nome(fr), F.pecaDoGap(iv.frente.seg), R.pedaco(comentario)], "rival", { forcar: !!pedido });
  }
  if (tr && iv.tras.seg != null && (pedido === "tras" || (!pedido && iv.tras.seg < 1.6))) {
    const d = sobre(tr, iv.tras.seg, "t");
    return R.frase([...(fr ? [] : [R.pedaco("lider")]), R.pedaco("tras"), nome(tr), F.pecaDoGap(iv.tras.seg), R.pedaco(d < -0.2 || iv.tras.seg < 0.8 ? "chegando" : "margem")], "rival", { forcar: !!pedido });
  }
  if (pedido === "frente" && !fr) return R.frase([R.pedaco("lider"), ...(tr && iv.tras.seg != null ? [R.pedaco("tras"), nome(tr), F.pecaDoGap(iv.tras.seg)] : [])], "rival", { forcar: true });
  return null;
}
// o dano de uma batida nova: aparece na hora, uma vez só
function avisoDeBatida(m) {
  const b = m && m.ultimaBatida;
  if (!b || race.batidaVista === b.at) return;
  race.batidaVista = b.at;
  if (sNow() - b.at > 4000) return; // uma batida velha, de antes de eu abrir a tela
  const nome = b.nivel === "media" ? "média" : b.nivel === "forte" ? "forte" : b.nivel;
  toast(`💥 Batida ${nome}${b.batido ? " (você foi atingido: sem punição)" : ""}: ${b.dano ? "dano +" + (Math.round(b.dano * 10) / 10) + "%" : "sem dano"}`, 2800);
}
// o pneu (regras de F1), à esquerda do velocímetro: o anel da cor do composto esvazia com o desgaste até 0% no penhasco (o fim
// da vida: dali o pneu despenca) e fica vermelho; com o pneu frio, o miolo fica azul. Embaixo, o nome do composto; no meio, quanto ainda resta.
function pneuHud(c, pn, x, y) {
  const F = window.F1Regras, tipo = F.PNEUS[pn.composto] || F.PNEUS[F.COMPOSTO_PADRAO], resta = F.vidaRestante(pn), r = 21;
  c.beginPath(); c.arc(x, y, r, 0, 7); c.fillStyle = F.frio(pn) ? "#1d5fa8dd" : "#0b1016cc"; c.fill();
  c.lineWidth = 6; c.beginPath(); c.arc(x, y, r - 4, 0, 7); c.strokeStyle = "#ffffff22"; c.stroke();
  c.beginPath(); c.arc(x, y, r - 4, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * resta); c.strokeStyle = pn.desgaste > F.PENHASCO ? "#ff3d6e" : tipo.cor; c.stroke();
  c.fillStyle = "#fff"; c.textAlign = "center"; c.textBaseline = "middle"; c.font = "800 11px Figtree, sans-serif"; c.fillText(Math.round(resta * 100) + "%", x, y + 1);
  c.font = "800 10px Figtree, sans-serif"; c.fillStyle = "#ffffffcc"; c.fillText(tipo.nome.toUpperCase(), x, y + r + 11);
}
// volta nova: bipe e "última volta"
export function checkMyLap(old) {
  const m = me(), o = old && E.ME && old.players.find((p) => p.id === E.ME.id);
  if (!m || !o || !race) return;
  // (2026-11-16, o Thiago: "meu carro no meio da corrida limitou a 122 km/h") a quebra (corrida.js verificarFalhas, pela peça Confiabilidade) só aparecia numa
  // linha do registro: agora o aviso é grande, o engenheiro fala e diz o porquê
  if (m.quebrou && !o.quebrou) { toast("🔧 O seu carro quebrou: modo de emergência, 35% da velocidade. Pare no box para consertar (+12 s na garagem) ou abandone pelo MFD.", 9000); radioF1("dano", { forcar: true }); }
  if (m.laps > o.laps) { lapDone(m); if (m.finish != null) Sound.finish(); else { Sound.lap(); race.lastLapMsg = sNow(); if (m.laps === E.S.config.voltas - 1 && E.S.config.voltas > 1) radioF1("ultima"); else if (E.S.config.voltas >= 5 && m.laps === Math.floor(E.S.config.voltas / 2)) meioDaCorrida(); else if (E.S.config.voltas >= 4 && m.laps === 2) memoriaDoPaddock(); else if (m.laps === E.S.config.voltas - 2 && E.S.config.voltas > 3) balancoDaCorrida(); } }
}
// a tela do GP (regras de F1): o pódio, e a tabela com tempo ou diferença, grid, paradas, penalidades e os pontos oficiais
function resultadoGP(el, m, isHost) {
  { const R0 = E.S.resultado, meu = m && R0.find((r) => r.id === m.id); if (meu && window.Radio) window.Radio.uma("fim:" + E.S.startAt, () => window.Radio.fim(meu.pos, meu.pontos || 0, !!(meu.dnf || meu.nc))); }
  const S = E.S, R = S.resultado;
  const punidos = S.players.filter((p) => (p.acrescimo || 0) > 0).length;
  if (!resultadoMudou(el, S, m, isHost)) { el.classList.remove("hidden"); return; } // o servidor manda o estado várias vezes por segundo: não refaz a tela (nem o carro girando) sem mudança
  el.classList.remove("hidden");
  el.innerHTML = htmlResultado(S, m, isHost, htmlAviso("chegada", R.some((r) => r.estimado) ? "Resultado do GP com tempos estimados para os robôs" : punidos ? `Resultado do GP, com acréscimos de tempo para ${punidos} piloto${punidos > 1 ? "s" : ""}` : "Resultado oficial do GP"));
  if ($("rSede")) $("rSede").onclick = () => { location.href = "/corrida/temporada/" + (S.salaTemporada ? "?sala=" + S.salaTemporada : ""); };
  if ($("rAgain")) $("rAgain").onclick = () => act("start");
  if ($("rLobby")) $("rLobby").onclick = () => act("lobby");
  aposResultado(el, S, m);
}
export function renderResults() {
  const el = $("results");
  if (!E.S || E.S.phase !== "results") { el.classList.add("hidden"); limparResultado(); return; }
  const m = me(), isHost = m && E.S.host === m.id, rows = standings();
  if (E.S.config.regras === "f1" && E.S.resultado) {
    // a cinemática da chegada (cinematica.js) antes da tela de resultado, uma vez por corrida: a posição e depois o tempo total
    const chave = E.S.startAt + ":" + (m && m.id);
    if (cine.chave !== chave) {
      cine.chave = chave; const r = m && E.S.resultado.find((x) => x.id === m.id);
      if (r && race?.kart) {
        const textos = [r.dnf ? "ABANDONO" : r.dsq ? "DESCLASSIFICADO" : r.nc ? "NÃO CLASSIFICADO" : "P" + r.pos]; if (r.tempo != null) { const t = r.tempo, hh = Math.floor(t / 3600), mm = Math.floor((t % 3600) / 60), ss = (t % 60).toFixed(3).padStart(6, "0"); textos.push(hh ? `${hh}:${String(mm).padStart(2, "0")}:${ss}` : `${mm}:${ss}`); }
        cine.tocando = true; el.classList.add("hidden");
        tocarCinematica(race.kart, textos, () => { cine.tocando = false; renderResults(); });
      }
    }
    if (cine.tocando) return;
    return resultadoGP(el, m, isHost);
  }
  el.classList.remove("hidden");
  const html = `<div class="placa"><div class="chk"></div><div class="in"><h2 style="font-size:28px;margin-bottom:10px">🏆 Resultado · ${h(PISTAS[E.S.config.pista].name)}</h2>
    <table>${rows.map((r, i) => `<tr><td>${r.done != null ? i + 1 + "º" : "—"}</td><td>${r.p.pawn} <b style="color:${r.p.color}">${h(r.p.name)}</b>${E.S.config.regras === "f1" ? ` <small class="muted">${h(r.p.pneuAtual || r.p.pneu)} · ${r.p.paradas}P</small>` : ""}</td><td class="num">${r.done != null ? fmt(r.done) : "não terminou"}${r.p.acrescimo ? ` <small class="muted">(+${r.p.acrescimo} s)</small>` : ""}</td><td class="num muted">${r.p.best != null ? "melhor " + fmt(r.p.best) : ""}</td></tr>`).join("")}</table>
    <div class="row" style="margin-top:14px;justify-content:center">${isHost ? `<button class="primary" id="rAgain">🏁 Correr de novo</button><button id="rLobby">Trocar pista</button>` : `<span class="muted">Esperando o organizador…</span>`}<button class="ghost" onclick="location.href='/'">🏠 Vila</button></div></div></div>`;
  if (el._h === html) return; el._h = html; el.innerHTML = html; // (2026-11-15: o estado chega várias vezes por segundo; refazer sempre atrapalhava quem estava na tela)
  if ($("rAgain")) $("rAgain").onclick = () => act("start");
  if ($("rLobby")) $("rLobby").onclick = () => act("lobby");
}
