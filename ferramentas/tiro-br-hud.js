/* HUD novo do Tiro (2026-11-28, refeito pelas referências do Thiago: "tá MUITO diferente da referência").
   Desempenho (2026-11-28, o Thiago: "quando eu pulo fica leve, quando caio volta o fps ruim", só na versão de hoje): a
   bússola tinha máscara (mask-image) e era redesenhada quase todo quadro no chão (o balanço muda o rumo em frações); na
   placa de vídeo dele a máscara refeita a cada quadro pesava. Agora: sem máscara e sem filtros de sombra no HUD, e a
   bússola usa uma régua em cache e é redesenhada quando o rumo muda, no lugar de ~300 elementos andando com o mouse.
   Vale em toda partida no computador (classe "hn" no #hud; no celular só a bússola e a dominação, o resto do celular
   fica como era). Tudo é o HUD do jogo reorganizado por CSS; os números vêm do próprio jogo (nada inventado).
   - topo, centro: bússola larga, marcas a cada 5°, números a cada 15°, o rumo em amarelo entre dois traços;
   - embaixo do minimapa (modos normais): emblema, os dois placares grandes empilhados, as barras azul e vermelha
     ao lado, e na frente o nome do modo e o tempo;
   - meio da esquerda: lista de abates sem fundo, nomes em azul (seu time) e vermelho (o outro), silhueta da arma no meio;
   - embaixo, esquerda: "+" e a barra de vida branca em dois gomos;
   - embaixo, direita: silhueta da arma, o pente grande em cima da reserva, um traço, e as granadas;
   - dominação: A-B-C em losangos embaixo da bússola, e DEFENDER/CAPTURAR/EM DISPUTA em cima de cada ponto;
   - battle royale: vivos e abates no canto de cima, fase e tempo da zona embaixo do minimapa, nome, vida, colete e
     a bolsa (placas e curas, com as teclas 5 e 4) embaixo à esquerda. Os avisos de pegar (acessório, vantagem e mochila
     de inimigo) são um cartão só, embaixo da mira (.brPega).
   (2026-11-28) a mochila e as marcações do canto de cima saíram do computador: confundiam com itens do chão. */
const BRH = { modo: undefined, raiz: null, cache: {} };
const BRH_PX = 4.2; // pixels por grau na bússola
const BRH_ARMA = { // silhuetas (viewBox 0 0 64 20), uma por tipo de arma
  ar: 'M1 8h11V6h3l1-2h9l1 2h12v1h13v2h12v2H51v1H39l-1 1h-4l-2 6h-5l2-6h-6l-1 2h-3l-1-2H12v1H2z',
  smg: 'M6 8h9V5h3l1-1h8l1 1h10v2h8v2h7v2h-7v1H35l-1 1h-3l-1 6h-4l1-6h-6l-1 2h-3l-1-3H15v2H7z',
  shotgun: 'M1 9h12V7h22v1h27v3H40v2H28l-1 1h-3l-1 3h-4l1-3h-7v-1H2z',
  sniper: 'M1 8h10V7h4V5h2l1-2h12l1 2h1v2h31v2H40v2H30l-1 1h-3l-1 5h-4l1-5h-6l-1 1H12v1H2z',
  pistol: 'M18 5h26v5H30l-1 2h-2l-2 6h-6l2-7h-3z',
  lmg: 'M1 8h11V6h3l1-2h9l1 2h12v1h15v2h10v2H52v1H40l-1 1h-2v4h-9v-4h-2l-1 2h-4l-1-2H12v1H2z',
  faca: 'M14 9h20l14-3 8 2-8 4H34v1H14z',
};
function brhSvgArma(cat) { return `<svg viewBox="0 0 64 20" aria-hidden="true"><path d="${BRH_ARMA[cat] || BRH_ARMA.ar}"/></svg>`; }
/* Silhuetas de verdade (2026-11-28, o Thiago: "ícone meio feio"): cada arma é fotografada de lado uma vez, no menu, com o
   mesmo estúdio das fotos da oficina, mas com o fundo transparente; o que é arma vira branco. Enquanto a foto não existe,
   fica o desenho simples acima. */
const BRH_SIL = { img: {}, fila: null, rt: null, px: null, cv: null, w: 360, h: 112 };
function brhSilFaz(id) {
  const r = renderer, W = BRH_SIL.w, H = BRH_SIL.h, S = vwScene(), live = VW.model && VW.model.visible ? VW.model : null;
  const { info, size } = vwModel(id);
  if (live) live.visible = false; S.scene.add(info.group);
  const keep = { rt: r.getRenderTarget(), cc: r.getClearColor(new THREE.Color()).clone(), ca: r.getClearAlpha(), tm: r.toneMapping };
  try {
    S.cam.aspect = W / H; S.cam.updateProjectionMatrix();
    vwCamPlace(S.cam, 0, 0, vwFit(size, W / H, 1.04), new V3()); vwFrame(S.cam, vwScreenBox(info.group, S.cam), 0.97);
    if (!BRH_SIL.rt) { BRH_SIL.rt = new THREE.WebGLRenderTarget(W, H); BRH_SIL.px = new Uint8Array(W * H * 4); }
    r.setRenderTarget(BRH_SIL.rt); r.setClearColor(0x000000, 0); r.clear(); r.render(S.scene, S.cam);
    r.readRenderTargetPixels(BRH_SIL.rt, 0, 0, W, H, BRH_SIL.px);
  } finally { r.setRenderTarget(keep.rt); r.setClearColor(keep.cc, keep.ca); r.toneMapping = keep.tm; S.scene.remove(info.group); if (live) live.visible = true; }
  if (!BRH_SIL.cv) { BRH_SIL.cv = document.createElement('canvas'); BRH_SIL.cv.width = W; BRH_SIL.cv.height = H; }
  const g = BRH_SIL.cv.getContext('2d'), im = g.createImageData(W, H), P = BRH_SIL.px;
  let algum = false;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const a = P[((H - 1 - y) * W + x) * 4 + 3], k = (y * W + x) * 4;
    if (a > 8) { im.data[k] = im.data[k + 1] = im.data[k + 2] = 255; im.data[k + 3] = Math.min(255, a * 1.4); algum = true; }
  }
  if (!algum) return null; // o fundo não veio transparente: fica o desenho simples
  g.putImageData(im, 0, 0); return BRH_SIL.cv.toDataURL('image/png');
}
function brhSilPasso() {
  if (!BRH_SIL.fila) BRH_SIL.fila = Object.keys(WEAPONS).filter((id) => GUN_MODELS[id]);
  if (!BRH_SIL.fila.length) return;
  try { if (typeof thumbsAllowed === 'function' && !thumbsAllowed()) return; } catch (_) { return; }
  const id = BRH_SIL.fila.shift();
  try { const url = brhSilFaz(id); if (url) BRH_SIL.img[id] = url; } catch (_) { /* fica o desenho */ }
}
setInterval(brhSilPasso, 350);
function brhIconeArma(def, cat) {
  const id = def && (def.model || (def.base && def.base.id) || def.id), url = id && BRH_SIL.img[id];
  return url ? `<img src="${url}" alt="" draggable="false">` : brhSvgArma(cat);
}
function brhCatDe(def) {
  if (!def) return 'ar';
  if (def.id === 'muralha' || (def.base && def.base.id === 'muralha')) return 'lmg'; // a M249
  const c = (def.base && def.base.cat) || def.cat || '';
  return c === 'ar' || c === 'smg' || c === 'shotgun' || c === 'sniper' || c === 'pistol' || c === 'lmg' ? c : 'ar';
}
function brhCss() {
  const s = document.createElement('style'); s.textContent = `
/* ---------- bússola (todos) ---------- */
#brhRumo{position:absolute;left:50%;top:calc(var(--hud-top) - 4px);transform:translateX(-50%);width:min(44vw,700px);height:42px;pointer-events:none}
/* ---------- placar embaixo do minimapa (modos normais, computador) ---------- */
#hud.hn.mphud #zone{display:none}
#hud.hn.mphud .score{left:var(--hx);top:calc(var(--hud-top) + 184 * var(--hu) + 16px);transform:none;grid-template-columns:auto auto auto auto;grid-template-areas:"em sa ba mo" "em sb bb ti";column-gap:12px;row-gap:4px;align-items:center;justify-items:start}
#hud.hn.mphud .score::before{content:"";grid-area:em;width:46px;height:46px;margin-right:4px;background:center/contain no-repeat url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 48 48'%3E%3Cpath d='M24 4 30 18 44 10 36 30 24 44 12 30 4 10 18 18z' fill='none' stroke='white' stroke-width='2.4' stroke-linejoin='round'/%3E%3Cpath d='M24 14 28 24 24 36 20 24z' fill='white'/%3E%3C/svg%3E")}
#hud.hn.mphud .score .row{display:contents}
#hud.hn.mphud .score .row span{display:none}
#hud.hn.mphud .score .row b{font:800 32px/1 var(--hud,system-ui);color:#fff;text-shadow:0 1px 3px #000c;justify-self:end;min-width:1.4em;text-align:right}
#hud.hn.mphud .score .row.a b{grid-area:sa}#hud.hn.mphud .score .row.b b{grid-area:sb}
#hud.hn.mphud .score .track2{width:96px;height:7px;margin:0;background:#00000080;box-shadow:none}
#hud.hn.mphud .score .row.a .track2{grid-area:ba}#hud.hn.mphud .score .row.b .track2{grid-area:bb}
#hud.hn.mphud .score .row.a i{background:#2f8fff;transform-origin:left}#hud.hn.mphud .score .row.b i{background:#e0413a;transform-origin:left}
#hud.hn.mphud #timer{grid-area:ti;display:block;min-width:0;padding:0;background:none;font:700 17px/1 var(--hud,system-ui);color:#fff;text-shadow:0 1px 3px #000c}
#hud.hn.mphud .score .lim{display:none}
#brhModo{grid-area:mo;font:700 13px/1 var(--hud,system-ui);letter-spacing:.04em;text-transform:uppercase;color:#fff;text-shadow:0 1px 3px #000c}
/* ---------- lista de abates (computador) ---------- */
#hud.hn #killfeed{top:auto;bottom:34vh;gap:6px}
#hud.hn .kf{background:none;box-shadow:none;padding:0;gap:10px;align-items:center;font:600 15px/1.2 var(--hud,system-ui);text-shadow:0 1px 2px #000}
#hud.hn .kf span{color:#fff}#hud.hn .kf span.ally{color:#3aa0ff}#hud.hn .kf span.enemy{color:#ff4d4d}
#hud.hn .kf.me span.ally,#hud.hn .kf.me span.enemy{font-weight:800}
#hud.hn .kf i{display:flex;align-items:center;gap:6px;color:#fff}
#hud.hn .kf i svg{width:44px;height:14px;fill:#fff}
#hud.hn .kf i img{display:block;width:52px;height:16px;object-fit:contain}
#hud.hn .kf em{color:#ffc43d;font-size:12px}
/* ---------- vida (computador) ---------- */
#hud.hn #hp{opacity:1!important;gap:10px}
#hud.hn #hp::before{content:"+";font:900 26px/1 var(--hud,system-ui);color:#fff;text-shadow:0 1px 2px #000c}
#hud.hn #hpN{display:none}
#hud.hn .hpbar{width:210px;height:7px;background:#ffffff2e;box-shadow:0 1px 3px #0008}
#hud.hn .hpbar::after{background:linear-gradient(90deg,transparent calc(50% - 2px),#000c calc(50% - 2px),#000c calc(50% + 2px),transparent calc(50% + 2px))}
#hud.hn #hpFill{background:#fff}
#hud.hn #hp.crit #hpFill{background:#ff4d4d}
/* ---------- munição (computador) ---------- */
#hud.hn .ammo{display:flex;align-items:center;gap:18px;background:none;padding:0 4px 0 0;margin:0}
#hud.hn #wname,#hud.hn #pips{display:none}
#brhIcone{display:none}
#hud.hn #brhIcone{display:block}
#hud.hn #brhIcone svg{width:150px;height:46px;fill:#fff}
#hud.hn #brhIcone img{display:block;width:150px;height:47px;object-fit:contain}
#hud.hn .ammo .nums{flex-direction:column;align-items:center;gap:2px}
#hud.hn #mag{font:800 40px/1 var(--hud,system-ui);text-shadow:0 1px 3px #000c}
#hud.hn #reserve{font:700 24px/1 var(--hud,system-ui);color:#ffffffa8;text-shadow:0 1px 3px #000c}
#hud.hn #reserve::before{display:none}
#hud.hn #nades{padding:4px 0 4px 18px;border-left:2px solid #ffffff99;gap:10px;min-height:44px;align-items:center}
#hud.hn #nades:empty{display:none}
/* ---------- dominação (todos) ---------- */
#hud.mphud #domRow{position:fixed;left:50%;top:calc(var(--hud-top) + 46px);transform:translateX(-50%);margin:0;gap:26px;padding:0 4px;
  background:linear-gradient(#ffffff90,#ffffff90) center/100% 2px no-repeat}
#hud.mphud #domRow span,#hud.mphud .dpm b{position:relative;isolation:isolate;width:32px;height:32px;border:0;border-radius:0;clip-path:polygon(50% 0,100% 50%,50% 100%,0 50%);background:#fff;color:#fff;font:800 14px/1 var(--hud,system-ui);text-shadow:none;animation:none;box-shadow:none}
#hud.mphud #domRow span::before,#hud.mphud .dpm b::before{content:"";position:absolute;inset:2px;clip-path:polygon(50% 0,100% 50%,50% 100%,0 50%);background:#1d2128;z-index:-1}
#hud.mphud #domRow span.ally::before,#hud.mphud .dpm.ally b::before{background:#2f8fff}
#hud.mphud #domRow span.enemy::before,#hud.mphud .dpm.enemy b::before{background:#e0413a}
#hud.mphud #domRow span.hot::before,#hud.mphud .dpm.hot b::before{background:#ffc43d}
#hud.mphud #domRow span.hot,#hud.mphud .dpm.hot b{color:#1b1406}

#hud.mphud .dpm b{width:36px;height:36px;font-size:17px}
#hud.mphud .dpm::before{display:block;margin-bottom:5px;font:800 13px/1 var(--hud,system-ui);letter-spacing:.05em;color:#fff;content:"CAPTURAR"}
#hud.mphud .dpm.ally::before{content:"DEFENDER"}
#hud.mphud .dpm.hot::before{content:"EM DISPUTA";color:#ffc43d}
#hud.mphud .dpm i{margin-top:5px;color:#fff;font:700 14px/1 var(--hud,system-ui)}
/* ---------- battle royale ---------- */
#hud.brhud .score,#hud.brhud #zone{display:none}
#brhCanto{position:absolute;right:var(--hxr,var(--hx,18px));top:var(--hud-top);display:flex;gap:20px;pointer-events:none;font:800 22px/1 var(--hud,system-ui);color:#fff;text-shadow:0 1px 3px #000d}
#brhCanto span{display:flex;align-items:center;gap:7px}
#brhCanto svg{width:24px;height:24px;fill:#fff}
#brhZona{display:flex;align-items:center;gap:9px;margin-top:10px;font:700 19px/1 var(--hud,system-ui);color:#fff;text-shadow:0 1px 3px #000d;pointer-events:none}
#brhZona b{display:grid;place-items:center;width:26px;height:26px;border:2px solid #ff4d4d;border-radius:50%;font-size:14px;color:#fff;background:#0009}
#brhZona.fecha i{color:#ff6b6b}
#brhZona.fim{display:none}
#hud.brhud #hp{flex-direction:column;align-items:flex-start;gap:5px}
#hud.brhud #hp::before{display:none}
#hud.brhud .hpbar{width:220px}
#hud.brhud .hpbar+.hpbar{height:5px;background:#ffffff26}
#brhNome{font:700 16px/1.1 var(--hud,system-ui);color:#fff;text-shadow:0 1px 2px #000c;display:flex;align-items:center;gap:8px}
#brhNome i{font-style:normal;display:inline-grid;place-items:center;min-width:18px;height:18px;padding:0 3px;border-radius:3px;background:#ffc43d;color:#1b1406;font-size:12px}
#brhBolsa{display:flex;gap:14px;margin-top:4px;font:700 16px/1 var(--hud,system-ui);color:#fff;text-shadow:0 1px 2px #000c}
#brhBolsa span{display:flex;align-items:center;gap:6px}
#brhBolsa svg{width:20px;height:20px}
#brhBolsa .zero{opacity:.4}
/* bolsa: placa e cura com a tecla de usar, junto da vida (no computador os botões do canto somem) */
#brhBolsa kbd{display:inline-grid;place-items:center;min-width:17px;height:17px;padding:0 3px;border:1px solid #ffffff80;border-radius:3px;font:800 11px/1 var(--hud,system-ui);color:#fff;background:#0007}
body:not(.touch) #brTatBolsa,body:not(.touch) #brTatPings,#brTatLegenda{display:none!important}
/* cartão de pegar (acessório, vantagem, mochila de inimigo): embaixo da mira, como na referência */
.brPega{position:fixed;left:50%;top:calc(50% + 150px);right:auto;transform:translateX(-50%);z-index:41;display:grid;grid-template-columns:auto 1fr;grid-template-areas:"img txt" "acao acao";align-items:center;gap:8px 12px;
  width:min(360px,86vw);max-width:none;box-sizing:border-box;padding:10px 14px;background:linear-gradient(90deg,#111418f2,#111418d6);border:1px solid #ffffff1f;border-left:3px solid #ffc43d;border-radius:3px;
  color:#fff;font:13px/1.3 var(--hud,system-ui);box-shadow:0 6px 24px #0009;pointer-events:none}
.brPega .brPegaImg{grid-area:img;display:block;width:96px;height:52px;object-fit:contain;background:none;border-radius:3px;filter:brightness(1.7) contrast(1.08)}
.brPega svg.brPegaImg{width:48px;height:48px}
.brPega .brPegaTexto{grid-area:txt;min-width:0}
.brPega .brPegaTexto b{display:block;font:800 16px/1.1 var(--hud,system-ui);letter-spacing:.03em;text-transform:uppercase;overflow-wrap:anywhere}
.brPega .brPegaTexto small{display:flex;align-items:center;gap:8px;margin-top:3px;color:#ffffffa0;font:700 11px/1 var(--hud,system-ui);text-transform:uppercase;letter-spacing:.04em}
.brPega .brPegaTexto p{margin:5px 0 0;color:#d6dbe0;font-size:12px}
.brPega .brPegaAcao{grid-area:acao;font:700 13px/1.2 var(--hud,system-ui);color:#fff}
.brPega kbd{display:inline-grid;place-items:center;min-width:20px;height:20px;margin-right:7px;padding:0 4px;background:#fff;color:#111;border-radius:3px;font:800 12px/1 system-ui}
.brPega .raro{display:inline-block;width:38px;height:7px;background:repeating-linear-gradient(90deg,#ffffff33 0 8px,transparent 8px 10px)}
.brPega .raro.r2{background:repeating-linear-gradient(90deg,#5fd38a 0 8px,transparent 8px 10px) 0 0/20px 100% no-repeat,repeating-linear-gradient(90deg,#ffffff33 0 8px,transparent 8px 10px)}
#tcVantagemEscolha{pointer-events:auto}
#tcVantagemEscolha button{margin:6px 6px 0 0;padding:6px 10px;border:1px solid #ffffff55;border-radius:3px;background:#ffffff14;color:#fff;font:700 12px system-ui;cursor:pointer}
#tcVantagemEscolha p:not(.brPegaTexto p){grid-column:1/-1;margin:4px 0 0}
#brTatMala.brPega{grid-template-columns:none;grid-template-areas:none;flex-wrap:wrap;gap:6px;pointer-events:auto}
#brTatMala.brPega>span{width:100%;background:none!important;padding:0!important;font:800 14px/1.2 var(--hud,system-ui);text-transform:uppercase;color:#fff!important}
#brTatMala.brPega>button{background:#ffffff14!important;border:1px solid #ffffff55!important;border-radius:3px!important}
#hud.brhud #pickup{padding:10px 18px 11px;background:linear-gradient(90deg,#14171cf2,#14171cd9);border:1px solid #ffffff22;border-left:3px solid #ffc43d;border-radius:3px;box-shadow:0 6px 24px #0008;text-shadow:none}
#hud.brhud #pickup::after{left:3px;bottom:0;height:3px}
`; document.head.appendChild(s);
}
function brhSvg(d, cor) { return `<svg viewBox="0 0 24 24" style="fill:${cor || '#fff'}">${d}</svg>`; }
const BRH_ICONE = {
  vivos: '<circle cx="9" cy="8" r="3.4"/><path d="M2.5 19c.6-4 3.2-6 6.5-6s5.9 2 6.5 6z"/><circle cx="16.5" cy="7.5" r="2.7"/><path d="M15.6 12.3c3.2-.4 5.4 1.6 5.9 5.7h-4.3c-.2-2.3-.8-4.1-1.6-5.7z"/>',
  abates: '<path d="M12 2.5c-4.7 0-8 3.2-8 7.6 0 2.6 1.1 4.4 2.8 5.5V19c0 .9.7 1.6 1.6 1.6h.9v-2h1.6v2h2.2v-2h1.6v2h.9c.9 0 1.6-.7 1.6-1.6v-3.4c1.7-1.1 2.8-2.9 2.8-5.5 0-4.4-3.3-7.6-8-7.6zM8.6 13.4a2 2 0 1 1 0-4 2 2 0 0 1 0 4zm6.8 0a2 2 0 1 1 0-4 2 2 0 0 1 0 4z"/>',
  placa: '<path d="M5 4h14l-1 11c-.3 3-3 5-6 6-3-1-5.7-3-6-6z"/>',
  cura: '<path d="M9 3h6v6h6v6h-6v6H9v-6H3V9h6z"/>',
};
function brhMonta() {
  if (BRH.raiz) return true;
  const hud = $('hud'); if (!hud) return false;
  brhCss();
  // bússola: um canvas só, redesenhado quando o rumo muda (antes eram ~300 elementos andando a cada movimento do mouse)
  const rumo = document.createElement('canvas'); rumo.id = 'brhRumo';
  const grau = document.createElement('div'); grau.id = 'brhGrau'; grau.style.display = 'none';
  const canto = document.createElement('div'); canto.id = 'brhCanto';
  canto.innerHTML = `<span title="Vivos">${brhSvg(BRH_ICONE.vivos)}<em></em></span><span title="Seus abates">${brhSvg(BRH_ICONE.abates)}<em></em></span>`;
  hud.append(rumo, grau, canto);
  const zona = document.createElement('div'); zona.id = 'brhZona'; zona.innerHTML = '<b></b><i></i>';
  const mm = hud.querySelector('.mm'); (mm || hud).appendChild(zona);
  const nome = document.createElement('div'); nome.id = 'brhNome';
  const bolsa = document.createElement('div'); bolsa.id = 'brhBolsa';
  bolsa.innerHTML = `<span title="Placas na bolsa (tecla 5)">${brhSvg(BRH_ICONE.placa, '#4aa3ff')}<em></em><kbd>5</kbd></span><span title="Curas na bolsa (tecla 4)">${brhSvg(BRH_ICONE.cura, '#5fd38a')}<em></em><kbd>4</kbd></span>`;
  const hp = $('hp'); if (hp) { hp.prepend(nome); hp.append(bolsa); }
  const icone = document.createElement('div'); icone.id = 'brhIcone';
  const ammo = hud.querySelector('.ammo'); if (ammo) ammo.prepend(icone);
  const placar = hud.querySelector('.score'), modo = document.createElement('div'); modo.id = 'brhModo'; if (placar) placar.appendChild(modo);
  Object.assign(BRH, { raiz: hud, rumo, grau, canto, vivos: canto.children[0].lastChild, abates: canto.children[1].lastChild, zona, zonaN: zona.firstChild, zonaT: zona.lastChild, nome, bolsa, icone, modoEl: modo });
  return true;
}
/* Bússola em canvas (2026-11-28, o Thiago: "mouse parado o desempenho é bom; mexendo a cabeça cai para 72 e às vezes 40").
   Desenha só a parte visível: marcas a cada 5°, números a cada 15°, pontos cardeais em negrito, as pontas somem aos poucos
   e o rumo fica em amarelo no meio, entre dois traços. Custa uma fração de milissegundo e a página só recompõe um canvas. */
const BRH_CARD = { 0: 'N', 45: 'NE', 90: 'L', 135: 'SE', 180: 'S', 225: 'SO', 270: 'O', 315: 'NO' };
// A régua é desenhada uma vez. Cada atualização só copia o trecho visível,
// evitando medir layout e redesenhar dezenas de textos ao mover a câmera.
function brhRegua(dpr) {
  const passo = 360 * BRH_PX, cv = document.createElement('canvas');
  cv.width = Math.ceil(passo * 3 * dpr); cv.height = Math.round(42 * dpr);
  const q = cv.getContext('2d'); q.setTransform(dpr, 0, 0, dpr, 0, 0); q.textAlign = 'center'; q.textBaseline = 'top'; q.shadowColor = '#000'; q.shadowBlur = 2; q.shadowOffsetY = 1;
  for (let volta = 0; volta < 3; volta++) for (let n = 0; n < 360; n += 5) {
    const x = volta * passo + n * BRH_PX, card = BRH_CARD[n], quinze = n % 15 === 0;
    q.globalAlpha = quinze ? 1 : 0.7; q.fillStyle = '#fff'; q.fillRect(Math.round(x), 2, 1, quinze ? 8 : 5);
    if (card || quinze) { q.globalAlpha = card ? 1 : 0.85; q.font = (card ? '800 14px ' : '600 13px ') + BRH.fonte; q.fillText(card || String(n), x, 16); }
  }
  q.globalAlpha = 1; BRH.regua = cv; BRH.reguaDpr = dpr;
}
function brhBussola(g) {
  const cv = BRH.rumo; if (!cv) return;
  const W = BRH.largura || (BRH.largura = Math.max(200, Math.round(cv.clientWidth || 700))), H = 42, dpr = Math.min(2, window.devicePixelRatio || 1);
  if (cv.width !== Math.round(W * dpr) || cv.height !== Math.round(H * dpr)) { cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); BRH.regua = null; BRH.gradCentro = null; }
  if (!BRH.fonte) BRH.fonte = getComputedStyle(BRH.raiz).getPropertyValue('--hud').trim() || 'system-ui';
  if (!BRH.regua || BRH.reguaDpr !== dpr) brhRegua(dpr);
  const q = cv.getContext('2d'), cx = W / 2, x0 = (360 * BRH_PX + g * BRH_PX - cx) * dpr;
  q.setTransform(dpr, 0, 0, dpr, 0, 0); q.clearRect(0, 0, W, H);
  q.drawImage(BRH.regua, x0, 0, W * dpr, H * dpr, 0, 0, W, H);
  if (!BRH.gradCentro) { const gr = q.createLinearGradient(cx - 44, 0, cx + 44, 0); gr.addColorStop(0, '#0000'); gr.addColorStop(0.18, '#000c'); gr.addColorStop(0.82, '#000c'); gr.addColorStop(1, '#0000'); BRH.gradCentro = gr; }
  q.fillStyle = BRH.gradCentro; q.fillRect(cx - 44, 0, 88, H); q.fillStyle = '#fff'; q.fillRect(cx - 38, 4, 2, H - 6); q.fillRect(cx + 36, 4, 2, H - 6);
  q.textAlign = 'center'; q.textBaseline = 'top'; q.fillStyle = '#ffc43d'; q.font = '800 24px ' + BRH.fonte; q.strokeStyle = '#000'; q.lineWidth = 2; q.strokeText(String(Math.round(g) % 360), cx, 8); q.fillText(String(Math.round(g) % 360), cx, 8);
}
addEventListener('resize', () => { BRH.largura = 0; BRH.cache.gq = null; });
function brhTxt(el, chave, v) { if (BRH.cache[chave] !== v) { BRH.cache[chave] = v; el.textContent = v; } }
function brhLiga(modo, pc) {
  const chave = modo + '|' + pc; if (BRH.modo === chave) return; BRH.modo = chave; BRH.cache = {};
  const R = BRH.raiz;
  R.classList.toggle('brhud', modo === 'br'); R.classList.toggle('mphud', modo === 'mp'); R.classList.toggle('hn', !!modo && pc);
  for (const el of [BRH.canto, BRH.zona, BRH.nome, BRH.bolsa]) el.style.display = modo === 'br' ? '' : 'none';
  BRH.rumo.style.display = modo ? '' : 'none'; BRH.cache.gq = null; BRH.largura = 0; BRH.proximaBussola = 0;
  BRH.modoEl.style.display = modo === 'mp' && pc ? '' : 'none';
}
function brhPasso() {
  if (!brhMonta()) return;
  const e = PL.ent, jogando = !!(e && (MATCH.state === 'playing' || MATCH.state === 'paused'));
  const pc = !document.body.classList.contains('touch');
  // (2026-12-01, o Thiago: "tem algo no HUD novo que faz cair o FPS") fora do battle royale volta o HUD antigo do jogo
  brhLiga(jogando && BR.on ? 'br' : null, pc); if (!jogando || !BR.on) return;
  // rumo: yaw 0 olha para -z (norte); virar à direita diminui o yaw
  const g = ((-e.yaw * 180 / Math.PI) % 360 + 360) % 360;
  const gq = Math.round(g * 4) / 4, agoraBussola = performance.now(); if (BRH.cache.gq !== gq && agoraBussola >= (BRH.proximaBussola || 0)) { BRH.cache.gq = gq; BRH.proximaBussola = agoraBussola + 33; brhBussola(gq); }

  // silhueta da arma na mão
  const w = e.arms && typeof armsW === 'function' ? armsW(e) : null, cat = PL.knifeOut ? 'faca' : brhCatDe(w && w.def);
  const chaveIcone = PL.knifeOut ? 'faca' : (w && w.def ? (w.def.model || w.def.id) + (BRH_SIL.img[w.def.model || w.def.id] ? '+' : '') : cat);
  if (BRH.cache.cat !== chaveIcone) { BRH.cache.cat = chaveIcone; BRH.icone.innerHTML = PL.knifeOut ? brhSvgArma('faca') : brhIconeArma(w && w.def, cat); }
  if (!BR.on) { const M = typeof MODES !== 'undefined' && MODES[MATCH.mode]; brhTxt(BRH.modoEl, 'm', M ? M.name : ''); return; }
  // (otimização) o resto do BR muda devagar: 4 vezes por segundo bastam
  const agora = performance.now(); if (agora - (BRH.lento || 0) < 250) return; BRH.lento = agora;
  const vivos = BR.duo && typeof brDupla === 'function' ? new Set(brVivos().map(brDupla)).size : brVivos().length;
  brhTxt(BRH.vivos, 'v', String(vivos)); brhTxt(BRH.abates, 'k', String(e.kills || 0));
  const z = BR.z;
  if (z) {
    BRH.zona.classList.toggle('fecha', z.estado === 'fechando'); BRH.zona.classList.toggle('fim', z.estado === 'fim');
    brhTxt(BRH.zonaN, 'zn', String(z.fase + 1)); brhTxt(BRH.zonaT, 'zt', z.estado === 'fim' ? '' : fmtTime(z.falta));
  }
  const nome = e.name || 'Você';
  if (BRH.cache.n !== nome) { BRH.cache.n = nome; BRH.nome.innerHTML = `<i>${BR.duo ? 'D' : '1'}</i>${esc(nome)}`; }
  const b = e.brBolsa || {}, pl = b.colete || 0, cu = b.cura || 0;
  brhTxt(BRH.bolsa.children[0].querySelector('em'), 'bp', String(pl)); BRH.bolsa.children[0].classList.toggle('zero', !pl);
  brhTxt(BRH.bolsa.children[1].querySelector('em'), 'bc', String(cu)); BRH.bolsa.children[1].classList.toggle('zero', !cu);
}
{
  const hud0 = updateHud;
  updateHud = function (...args) { const r = hud0(...args); try { brhPasso(); } catch (_) { /* o HUD novo nunca derruba o jogo */ } return r; };
  // a lista de abates: a silhueta da arma no lugar do nome (o nome fica no title, para quem passar o mouse)
  const kf0 = addKillfeed;
  addKillfeed = function (a, v, weapon, head) {
    const r = kf0(a, v, weapon, head);
    try {
      const el = $('killfeed').lastElementChild, i = el && el.querySelector('i');
      const id = typeof WEAPON_ID_BY_NAME !== 'undefined' && WEAPON_ID_BY_NAME[weapon], def = id && WEAPONS[id];
      if (i && def) { const em = i.querySelector('em'); i.title = weapon; i.innerHTML = brhIconeArma(def, brhCatDe(def)) + (em ? em.outerHTML : ''); }
    } catch (_) { /* fica o nome */ }
    return r;
  };
}

/* Preparo de materiais (2026-11-28, otimização): o WebGL monta o programa de cada tipo de material na primeira vez que ele
   aparece, e isso trava um quadro. A fumaça do airdrop, os pacotes do Catador, as vantagens do chão, o laser e a placa e a
   seringa só apareciam no meio da partida; aqui eles são desenhados uma vez, escondidos, logo depois do começo. */
function tcPreparaMateriais() {
  try {
    const g = new THREE.Group(), itens = [];
    if (typeof brAirFumTex === 'function') itens.push(new THREE.Sprite(new THREE.SpriteMaterial({ map: brAirFumTex(), color: 0xd8282a, transparent: true, depthWrite: false })));
    itens.push(new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.1, 0.1), new THREE.MeshStandardMaterial({ color: 0x687c49, roughness: 0.8 })));
    itens.push(new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.1, 0.1), new THREE.MeshStandardMaterial({ color: 0x3eae6d, emissive: 0x11652f, emissiveIntensity: 0.2, roughness: 0.6 })));
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(6), 3));
    itens.push(new THREE.Line(geo, new THREE.LineBasicMaterial({ color: 0xff3535, transparent: true, opacity: 0.7, depthWrite: false })));
    for (const m of itens) { m.position.copy(camera.position); m.frustumCulled = false; g.add(m); }
    scene.add(g); renderer.compile(scene, camera); scene.remove(g);
    if (typeof brAnimModelos === 'function' && typeof vmScene !== 'undefined') { brAnimModelos(); const r = BR_ANIM.obj, v = r.visible; r.visible = true; BR_ANIM.placaM.visible = BR_ANIM.seringaM.visible = true; renderer.compile(vmScene, vmCamera); r.visible = v; }
    for (const m of itens) { m.geometry && m.geometry.dispose(); m.material.dispose(); }
  } catch (_) { /* só um preparo: se falhar, nada muda */ }
}
{
  const comeca0 = startMatch;
  startMatch = function (...args) { const r = comeca0(...args); setTimeout(tcPreparaMateriais, 0); return r; };
}

/* Detalhe no relatório de desempenho (2026-11-28): o relatório do Thiago mostrou o "prep" subindo de 0,11 para 1,72 ms
   (picos de 10 ms) só no PC dele; no navegador do Claude as duas versões deram igual. Com o gravador ligado, cada função
   do trecho "prep" do laço e cada função nova que roda por quadro tem o tempo médio e o pior quadro anotados, e o
   relatório ganha duas linhas com isso. Com o gravador desligado, o envoltório só chama a função original. */
const TC_PERF = { t: {}, n: {}, max: {}, t0: -1,
  prep: ['flashTick', 'smokeView', 'mapUpdate', 'updatePostFx', 'updateFx', 'updateFlashLights', 'updateListener', 'allyMarksUpdate', 'updateSoldierLods', 'clothUpdate', 'updateMapDetail', 'grassUpdate'],
  novos: ['updateHud', 'brUpdate', 'brhPasso', 'miraHud', 'brAnimPasso', 'tcVantagensHud', 'tcSacosPasso', 'tcTaticaPasso', 'tcLaserPasso', 'tcBrMostrar', 'brAcAtualiza', 'brTatAtualiza', 'brAirPasso'] };
function tcPerfEnvolve(nome) {
  const f = window[nome]; if (typeof f !== 'function') return;
  window[nome] = function (...a) {
    if (!PFR.on) return f.apply(this, a);
    if (TC_PERF.t0 !== PFR.t0) { TC_PERF.t0 = PFR.t0; TC_PERF.t = {}; TC_PERF.n = {}; TC_PERF.max = {}; }
    const t = performance.now();
    try { return f.apply(this, a); } finally {
      const d = performance.now() - t;
      TC_PERF.t[nome] = (TC_PERF.t[nome] || 0) + d; TC_PERF.n[nome] = (TC_PERF.n[nome] || 0) + 1;
      if (d > (TC_PERF.max[nome] || 0)) TC_PERF.max[nome] = d;
    }
  };
}
function tcPerfLinha(titulo, nomes) {
  const L = nomes.filter((n) => TC_PERF.n[n]).map((n) => [n, TC_PERF.t[n] / TC_PERF.n[n], TC_PERF.max[n]]).sort((a, b) => b[1] - a[1]);
  return `${titulo} (ms, average/worst): ` + (L.length ? L.map(([n, m, w]) => `${n} ${m.toFixed(3)}/${w.toFixed(1)}`).join(' · ') : 'no data');
}
setTimeout(() => {
  try {
    for (const n of [...TC_PERF.prep, ...TC_PERF.novos]) tcPerfEnvolve(n);
    const rel0 = window.pfrReport;
    if (typeof rel0 === 'function') window.pfrReport = function () {
      const txt = rel0(), L = txt.split('\n'), i = L.findIndex((l) => l.startsWith('events:'));
      L.splice(i >= 0 ? i + 1 : L.length, 0, tcPerfLinha('prep detail', TC_PERF.prep), tcPerfLinha('new code', TC_PERF.novos));
      return L.join('\n');
    };
  } catch (_) { /* sem o detalhe, o relatório fica como era */ }
}, 0);
