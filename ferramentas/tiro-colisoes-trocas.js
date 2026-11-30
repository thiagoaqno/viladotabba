// As trocas das colisões do avião caído do Simoun (smPlane), usadas por ferramentas/tiro-frontline.js. O porquê está no
// ferramentas/tiro-colisoes.js (2026-11-30, as hitboxes do mapa do deserto). Cada par: [nome, texto do Riposte, texto novo].
module.exports = [
  // cauda: caixas quadradas de 0,8 do raio a cada 1,9 m deixavam 40 cm do casco sem colisão dos lados (o tiro e o soldado entravam
  // no cone); agora a cada 0,94 m, em três degraus que seguem o casco redondo
  ["avião do Simoun: cauda",
    "for(let t=0;t<1;t+=0.25){const a=ts(t),b=ts(t+0.25),r=Math.min(a.r,b.r)*0.8;DECOR.col(b.x,a.x,Math.min(a.y,b.y)-r,Math.max(a.y,b.y)+r,Z(-r),Z(r),'metal');}",
    "for(let t=0;t<1-1e-6;t+=0.125){const a=ts(t),b=ts(t+0.125),r=Math.min(a.r,b.r),yc=(a.y+b.y)/2;for(const[kw,kh]of[[0.97,0.4],[0.8,0.65],[0.5,0.9]])DECOR.col(b.x,a.x,yc-kh*r,yc+kh*r,Z(-kw*r),Z(kw*r),'metal');}"],
  // estabilizadores: 3 caixas por lado, cada uma com a altura da peça inteira (ela sobe 40 cm da raiz até a ponta); agora 8,
  // cada uma na altura do seu pedaço
  ["avião do Simoun: estabilizadores",
    "for(let k=0;k<3;k++){const f0=k/3,f1=(k+1)/3,la=lerp(r0[0],t0[0],f1),tb=lerp(r1[0],t1[0],f0);DECOR.col(tb,la,r0[1]-0.14,t0[1],",
    "for(let k=0;k<8;k++){const f0=k/8,f1=(k+1)/8,la=lerp(r0[0],t0[0],f1),tb=lerp(r1[0],t1[0],f0);DECOR.col(tb,la,lerp(r0[1],t0[1],f0)-lerp(0.14,0.06,f0),lerp(r0[1],t0[1],f1),"],
  // deriva: uma caixa do tamanho do retângulo em volta dela (a borda da frente recua 3,6 m de baixo até em cima: no alto sobrava
  // 3,6 m de parede invisível na frente); agora 12 faixas na altura, cada uma entre as bordas da frente e de trás naquela altura
  ["avião do Simoun: deriva",
    "DECOR.col(F[2][0],F[0][0],fy(fb),fy(fa)+5.6,Z(-0.18),Z(0.18),'metal');",
    "for(let k=0;k<12;k++){const w0=k/12,w1=(k+1)/12,wm=(w0+w1)/2;DECOR.col(lerp(F[1][0],F[2][0],wm),lerp(F[0][0],F[3][0],wm),lerp(Math.min(F[0][1],F[1][1]),F[3][1],w0),lerp(Math.max(F[0][1],F[1][1]),F[3][1],w1),Z(-0.18),Z(0.18),'metal');}"],
  // asa: pedaços de 1 m com a parte comum das bordas (a asa é enflechada: sobravam triângulos de 54 cm sem colisão a cada metro);
  // agora pedaços de 0,5 m nas bordas do meio do pedaço, e o winglet da ponta (1,6 m de altura) ganha colisão
  ["avião do Simoun: asa e winglet",
    "for(let d=W0;d<W1-0.01;d+=1){const d1=Math.min(W1,d+1),y=WY((d+d1)/2);DECOR.col(Math.max(TE(d),TE(d1)),Math.min(LE(d),LE(d1)),y-WT(d),y,Math.min(Z(s*d),Z(s*d1)),Math.max(Z(s*d),Z(s*d1)),'metal');}",
    "for(let d=W0;d<W1-0.01;d+=0.5){const d1=Math.min(W1,d+0.5),dm=(d+d1)/2,y=WY(dm);DECOR.col(TE(dm),LE(dm),y-WT(dm),y,Math.min(Z(s*d),Z(s*d1)),Math.max(Z(s*d),Z(s*d1)),'metal');}for(let k=0;k<4;k++){const t=(k+0.5)/4,dz=lerp(wa[2],wd[2],t);DECOR.col(lerp(wb[0],wc[0],t),lerp(wa[0],wd[0],t),lerp(wa[1],wd[1],k/4),lerp(wa[1],wd[1],(k+1)/4),Math.min(Z(s*dz),Z(s*(dz+0.001)))-0.06,Math.max(Z(s*dz),Z(s*(dz+0.001)))+0.06,'metal');}"],
];
