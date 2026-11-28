/* HUD do battle royale e dos outros modos (2026-11-28, pelas referências do Thiago).
   Nos outros modos (classe "mphud"): bússola no topo, o placar (números, barras, nome do modo e tempo) embaixo do minimapa
   e a vida sempre à mostra com um +. Na dominação, A-B-C em losangos embaixo da bússola e, no mundo,
   cada ponto com DEFENDER/CAPTURAR/EM DISPUTA em cima (azul é seu, vermelho do outro time, amarelo em disputa).
   Só vale com BR.on: a classe "brhud" no #hud troca o visual, e fora do BR tudo volta como era.
   - topo, centro: bússola com o rumo em graus (o placar de times some no BR; vivos e zona foram para os cantos)
   - topo, direita: vivos (duplas, no modo em dupla) e os seus abates
   - embaixo do minimapa: número da fase da zona e o tempo (vermelho enquanto fecha)
   - embaixo, esquerda: nome, vida e colete, com as placas e curas que estão na bolsa
   - embaixo, direita: nome da arma em cima da munição
   - meio: o aviso de pegar vira um cartão escuro
   Nenhum número inventado: tudo vem do estado do jogo (BR.z, brVivos, PL.ent). */
const BRH = { on: false, raiz: null, rumo: null, faixa: null, grau: null, vivos: null, abates: null, zona: null, zonaN: null, zonaT: null, nome: null, bolsa: null, arma: null, cache: {} };
const BRH_PX = 3.2; // pixels por grau na bússola
function brhCss() {
  const s = document.createElement('style'); s.textContent = `
#hud.brhud .score{display:none}
#hud.mphud .score{position:static;transform:none;margin-top:8px;display:grid;grid-template-columns:auto auto;grid-template-areas:"a m" "b t" "l l";column-gap:14px;row-gap:2px;align-items:center;justify-content:start}
#hud.mphud .score .row{display:flex;align-items:center;gap:8px;font:800 24px/1 var(--hud,system-ui)}
#hud.mphud .score .row.a{grid-area:a}#hud.mphud .score .row.b{grid-area:b}
#hud.mphud .score .row span{display:none}
#hud.mphud .score .row b{order:-1;min-width:1.6em;text-align:right;text-shadow:0 1px 3px #000d}
#hud.mphud .score .track2{width:86px;height:6px;background:#0008}
#hud.mphud .score .row.a i{background:#3aa0ff}#hud.mphud .score .row.b i{background:#ff4d4d}
#hud.mphud #timer{grid-area:t;font:700 16px/1 var(--hud,system-ui);text-shadow:0 1px 3px #000d}
#hud.mphud .score .lim{grid-area:l;font-size:11px;opacity:.75}
#hud.mphud #domRow{position:fixed;left:50%;top:calc(var(--hud-top) + 50px);transform:translateX(-50%);margin:0;gap:22px;padding:0 4px;
  background:linear-gradient(#ffffff80,#ffffff80) center/100% 2px no-repeat}
#hud.mphud #domRow span,#hud.mphud .dpm b{width:30px;height:30px;border:0;border-radius:0;clip-path:polygon(50% 0,100% 50%,50% 100%,0 50%);background:#1d2128;color:#fff;font:800 14px/1 var(--hud,system-ui);text-shadow:none;animation:none}
#hud.mphud #domRow span.ally,#hud.mphud .dpm.ally b{background:#2f8fff;color:#fff}
#hud.mphud #domRow span.enemy,#hud.mphud .dpm.enemy b{background:#e0413a;color:#fff}
#hud.mphud #domRow span.hot,#hud.mphud .dpm.hot b{background:#ffc43d;color:#1b1406}
#hud.mphud .dpm{filter:drop-shadow(0 1px 2px #000c)}
#hud.mphud .dpm b{width:34px;height:34px;font-size:16px}
#hud.mphud .dpm::before{display:block;margin-bottom:4px;font:800 12px/1 var(--hud,system-ui);letter-spacing:.06em;color:#fff;content:"CAPTURAR"}
#hud.mphud .dpm.ally::before{content:"DEFENDER"}
#hud.mphud .dpm.hot::before{content:"EM DISPUTA";color:#ffc43d}
#hud.mphud .dpm i{color:#fff;font-weight:700}
#brhModo{grid-area:m;font:700 12px/1 var(--hud,system-ui);letter-spacing:.05em;text-transform:uppercase;text-shadow:0 1px 3px #000d}
#hud.mphud #hp{opacity:1!important}
#hud.mphud #hp::before{content:"+";font:900 22px/1 var(--hud,system-ui);text-shadow:0 1px 2px #000c}
#brhRumo{position:absolute;left:50%;top:calc(var(--hud-top) + 2px);transform:translateX(-50%);width:min(46vw,620px);height:42px;overflow:hidden;pointer-events:none;
  -webkit-mask-image:linear-gradient(90deg,transparent,#000 18%,#000 82%,transparent);mask-image:linear-gradient(90deg,transparent,#000 18%,#000 82%,transparent);font:600 13px/1 var(--hud,system-ui);color:#e9ecef;text-shadow:0 1px 2px #000c}
#brhRumo .faixa{position:absolute;left:50%;top:0;height:100%;will-change:transform}
#brhRumo .t{position:absolute;top:4px;width:1px;height:7px;background:#e9ecefaa}
#brhRumo .t.g{height:11px;background:#fff}
#brhRumo .r{position:absolute;top:17px;transform:translateX(-50%);opacity:.8}
#brhRumo .r.c{opacity:1;font-weight:800}
#brhGrau{position:absolute;left:50%;top:calc(var(--hud-top) + 2px);transform:translateX(-50%);pointer-events:none;padding:2px 9px 3px;font:800 19px/1.1 var(--hud,system-ui);color:#ffc43d;text-shadow:0 1px 2px #000c;
  border-left:1px solid #fff8;border-right:1px solid #fff8;background:#0007}
#brhCanto{position:absolute;right:var(--hx,18px);top:var(--hud-top);display:flex;gap:16px;pointer-events:none;font:700 20px/1 var(--hud,system-ui);color:#fff;text-shadow:0 1px 3px #000d}
#brhCanto span{display:flex;align-items:center;gap:6px}
#brhCanto svg{width:22px;height:22px;fill:#fff;filter:drop-shadow(0 1px 2px #000c)}
#brhZona{display:flex;align-items:center;gap:8px;margin-top:6px;font:700 17px/1 var(--hud,system-ui);color:#fff;text-shadow:0 1px 3px #000d;pointer-events:none}
#brhZona b{display:grid;place-items:center;width:24px;height:24px;border:2px solid #ff4d4d;border-radius:50%;font-size:13px;color:#fff;background:#0008}
#brhZona.fecha i{color:#ff6b6b}
#brhZona.fim{display:none}
#hud.brhud #hp{opacity:1!important;flex-direction:column;align-items:flex-start;gap:4px;min-width:min(30vw,240px)}
#hud.brhud #hp .hpbar{width:100%}
#brhNome{font:700 15px/1.1 var(--hud,system-ui);color:#fff;text-shadow:0 1px 2px #000c;display:flex;align-items:center;gap:7px}
#brhNome i{font-style:normal;display:inline-grid;place-items:center;min-width:17px;height:17px;padding:0 3px;border-radius:3px;background:#ffc43d;color:#1b1406;font-size:12px}
#brhBolsa{display:flex;gap:12px;margin-top:3px;font:700 15px/1 var(--hud,system-ui);color:#fff;text-shadow:0 1px 2px #000c}
#brhBolsa span{display:flex;align-items:center;gap:5px}
#brhBolsa svg{width:17px;height:17px}
#brhBolsa .zero{opacity:.4}
#hud.brhud #pickup{padding:9px 16px 10px;background:linear-gradient(90deg,#14171cf2,#14171cd9);border:1px solid #ffffff22;border-left:3px solid #ffc43d;border-radius:4px;box-shadow:0 6px 24px #0008;text-shadow:none}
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
  // bússola: duas voltas de marcas, para o rumo nunca chegar na ponta da faixa
  const rumo = document.createElement('div'); rumo.id = 'brhRumo';
  const faixa = document.createElement('div'); faixa.className = 'faixa';
  const nomes = { 0: 'N', 45: 'NE', 90: 'L', 135: 'SE', 180: 'S', 225: 'SO', 270: 'O', 315: 'NO' };
  let html = '';
  for (let g = -360; g <= 360; g += 15) {
    const x = g * BRH_PX, n = ((g % 360) + 360) % 360, card = nomes[n];
    html += `<i class="t${card ? ' g' : ''}" style="left:${x}px"></i><b class="r${card ? ' c' : ''}" style="left:${x}px">${card || n}</b>`;
  }
  faixa.innerHTML = html; rumo.appendChild(faixa);
  const grau = document.createElement('div'); grau.id = 'brhGrau';
  const canto = document.createElement('div'); canto.id = 'brhCanto';
  canto.innerHTML = `<span title="Vivos">${brhSvg(BRH_ICONE.vivos)}<em></em></span><span title="Seus abates">${brhSvg(BRH_ICONE.abates)}<em></em></span>`;
  hud.append(rumo, grau, canto);
  const zona = document.createElement('div'); zona.id = 'brhZona'; zona.innerHTML = '<b></b><i></i>';
  const mm = hud.querySelector('.mm'); (mm || hud).appendChild(zona);
  const nome = document.createElement('div'); nome.id = 'brhNome';
  const bolsa = document.createElement('div'); bolsa.id = 'brhBolsa';
  bolsa.innerHTML = `<span title="Placas na bolsa">${brhSvg(BRH_ICONE.placa, '#4aa3ff')}<em></em></span><span title="Curas na bolsa">${brhSvg(BRH_ICONE.cura, '#5fd38a')}<em></em></span>`;
  const hp = $('hp'); if (hp) { hp.prepend(nome); hp.append(bolsa); }
  Object.assign(BRH, { raiz: hud, rumo, faixa, grau, canto, vivos: canto.children[0].lastChild, abates: canto.children[1].lastChild, zona, zonaN: zona.firstChild, zonaT: zona.lastChild, nome, bolsa, placar: hud.querySelector('.score'), modo: undefined });
  return true;
}
function brhTxt(el, chave, v) { if (BRH.cache[chave] !== v) { BRH.cache[chave] = v; el.textContent = v; } }
function brhLiga(modo) {
  if (BRH.modo === modo) return; BRH.modo = modo; BRH.on = modo === 'br'; BRH.cache = {};
  BRH.raiz.classList.toggle('brhud', modo === 'br'); BRH.raiz.classList.toggle('mphud', modo === 'mp');
  for (const el of [BRH.canto, BRH.zona, BRH.nome, BRH.bolsa]) if (el) el.style.display = modo === 'br' ? '' : 'none';
  for (const el of [BRH.rumo, BRH.grau]) if (el) el.style.display = modo ? '' : 'none';
  // nos outros modos o placar vai para debaixo do minimapa (e volta para o lugar dele fora disso)
  const P = BRH.placar, mm = BRH.raiz.querySelector('.mm');
  if (P && mm) {
    if (!BRH.placarCasa) BRH.placarCasa = { pai: P.parentElement, depois: P.nextSibling };
    if (modo === 'mp') mm.appendChild(P); else if (P.parentElement !== BRH.placarCasa.pai) BRH.placarCasa.pai.insertBefore(P, BRH.placarCasa.depois);
    if (!BRH.modoEl) { BRH.modoEl = document.createElement('div'); BRH.modoEl.id = 'brhModo'; P.appendChild(BRH.modoEl); }
    BRH.modoEl.style.display = modo === 'mp' ? '' : 'none';
  }
}
function brhPasso() {
  if (!brhMonta()) return;
  const e = PL.ent, jogando = !!(e && (MATCH.state === 'playing' || MATCH.state === 'paused'));
  brhLiga(!jogando ? null : BR.on ? 'br' : 'mp'); if (!jogando) return;
  // rumo: yaw 0 olha para -z (norte); virar à direita diminui o yaw
  const g = ((-e.yaw * 180 / Math.PI) % 360 + 360) % 360, gi = Math.round(g) % 360;
  BRH.faixa.style.transform = `translateX(${(-g * BRH_PX).toFixed(1)}px)`;
  brhTxt(BRH.grau, 'g', String(gi));
  if (!BR.on) { const M = typeof MODES !== 'undefined' && MODES[MATCH.mode]; if (BRH.modoEl) brhTxt(BRH.modoEl, 'm', M ? M.name : ''); return; }
  const vivos = BR.duo && typeof brDupla === 'function' ? new Set(brVivos().map(brDupla)).size : brVivos().length;
  brhTxt(BRH.vivos, 'v', String(vivos)); brhTxt(BRH.abates, 'k', String(e.kills || 0));
  const z = BR.z;
  if (z) {
    BRH.zona.classList.toggle('fecha', z.estado === 'fechando'); BRH.zona.classList.toggle('fim', z.estado === 'fim');
    brhTxt(BRH.zonaN, 'zn', String(z.fase + 1)); brhTxt(BRH.zonaT, 'zt', z.estado === 'fim' ? '' : (z.estado === 'fechando' ? 'fechando ' : '') + fmtTime(z.falta));
  }
  const nome = e.name || (typeof NET !== 'undefined' && NET.name) || 'Você';
  if (BRH.cache.n !== nome) { BRH.cache.n = nome; BRH.nome.innerHTML = `<i>${BR.duo ? 'D' : '1'}</i>${esc(nome)}`; }
  const b = e.brBolsa || {}, pl = b.colete || 0, cu = b.cura || 0;
  brhTxt(BRH.bolsa.children[0].lastChild, 'bp', String(pl)); BRH.bolsa.children[0].classList.toggle('zero', !pl);
  brhTxt(BRH.bolsa.children[1].lastChild, 'bc', String(cu)); BRH.bolsa.children[1].classList.toggle('zero', !cu);
}
{
  const hud0 = updateHud;
  updateHud = function (...args) { const r = hud0(...args); try { brhPasso(); } catch (_) { /* o HUD do BR nunca derruba o jogo */ } return r; };
}
