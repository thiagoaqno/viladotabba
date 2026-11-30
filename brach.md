# Tiro: colisões do Simoun (turbinas e avião caído, postes, poltronas) e das peças giradas

O pedido: arrumar as hitboxes do mapa do deserto (Simoun), principalmente as turbinas do avião e os postes. Para achar os
problemas, cada mapa foi montado no navegador e a malha visível foi cruzada com as caixas de colisão: uma caixa com as faces
longe de tudo o que está desenhado é parede invisível; uma malha sem caixa por perto é atravessada por tiro e por gente.

## O que mudou

- **Peças giradas fora de 90°** (em todos os mapas): a caixa da peça virava fatias de 0,5 m, e cada fatia era trocada pela caixa
  alinhada aos eixos que a contém. Os cantos sobravam para fora. Agora a área girada é cortada em faixas finas (20 cm, até 48
  faixas), cada uma só onde a peça está, e o erro na borda fica em uns 10 cm. As peças alinhadas (0°, 90°...) não mudam.
- **Turbinas do avião caído:** a caixa única ia 0,8 m à frente da entrada de ar e cobria os cantos vazios em volta do casco
  redondo. Agora são degraus que seguem o cilindro, mais o cone do meio e o suporte de cima. Na auditoria, as 12 caixas da
  turbina que tinham de 5% a 52% da face perto do casco sumiram.
- **Resto do avião:** a cauda tinha 40 cm de casco sem colisão dos lados; os estabilizadores e a deriva tinham caixas do tamanho
  do retângulo em volta deles (no alto da deriva sobravam 3,6 m de parede invisível na frente); a asa tinha buracos a cada metro;
  o winglet não colidia. Tudo agora segue a forma.
- **Poltronas da cabine:** não tinham colisão; agora o assento e o encosto seguram gente e bala. O corredor continua com 1,2 m.
- **Postes das tendas beduínas:** os postes de madeira do meio e da frente não colidiam; agora colidem.

O código novo está em `ferramentas/tiro-colisoes.js` e as trocas do avião em `ferramentas/tiro-colisoes-trocas.js`, os dois
ligados pelo `ferramentas/tiro-frontline.js` e já aplicados no `public/tiro/index.html`.

## Como conferir

1. No Simoun, encoste na frente e nos lados das turbinas: o soldado para no casco, sem parede invisível na frente da entrada de ar.
2. Atire na cauda, na deriva, nos estabilizadores e no winglet: a bala para neles.
3. Ande pela cabine: as poltronas seguram, o corredor passa.
4. No acampamento beduíno, os postes das tendas seguram.

Conferido: Simoun, Khamsin, Aeroporto e Favela montam no navegador sem erro, com as rotas dos bots praticamente iguais (Simoun
14.439 → 14.386 pontos de rota, pelo espaço que poltronas e postes ocupam agora; os outros iguais). `node --check` nos arquivos
novos e no `tiro-frontline.js`. A suíte não foi rodada.
