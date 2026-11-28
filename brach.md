# Tiro: novas miras inspiradas nas referências

O catálogo de acessórios ganha miras compactas, híbridas e lunetas inspiradas nas imagens enviadas pelo Thiago. Elas aparecem no armeiro e também no sorteio de acessórios do Battle Royale.

- As compactas servem a armas de curto alcance compatíveis; as variantes menores também podem ser usadas em pistolas.
- As híbridas são para fuzis de assalto e alternam entre a mira próxima e a ampliação. As lunetas de precisão indicadas como exclusivas ficam para L96, SVD e Barrett; outras lunetas também podem ser usadas em fuzis de assalto.
- As lunetas com dois aumentos e as híbridas alternam com **B** no teclado, configurável em Controles, ou pelo botão **Alternar mira** no tablet.
- A SZ Heatsource e a Drexsom destacam por calor os pontos visíveis de soldados. O destaque verifica paredes e fumaça e usa uma sobreposição 2D leve, sem outra câmera ou renderização da cena.

Os modelos usam as peças e materiais já existentes no jogo: as compactas variam em formato e retículo, e as híbridas combinam a ótica ampliada com um visor próximo. Nos fuzis de precisão, as novas lunetas mantêm o corpo físico da luneta original da arma e mudam a ampliação e o retículo; não são reproduções exatas dos modelos das fotos. O efeito térmico é uma representação aproximada de calor, não uma simulação térmica do cenário inteiro.

O PR separado [#1104](https://github.com/thiagoaqno/viladotabba/pull/1104) controla a escolha manual do acessório encontrado no chão. Até ele entrar na `main`, permanece o comportamento de equipar automaticamente ao passar pelo acessório.

Conferido com a montagem do jogo e `node --check` nos arquivos alterados e no script montado. As miras, a alternância e o efeito térmico ainda precisam ser conferidos jogando, inclusive no tablet e no salão.
