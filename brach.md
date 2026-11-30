# Habitats: cartas de animais no padrão das cartas ilustradas

Pedido do Thiago: as cartas dos animais seguem o padrão da imagem de referência (cena cheia, nome com patinha, trilha azul de pontos à direita, habitat embaixo). Elenco e pontos continuam os de hoje; a arte segue vetorial.

- **Carta nova** (`animalCardHTML` em `ui.js`), a mesma no mercado, nas cartas ativas, nas concluídas e no Como jogar:
  - **cena de fundo** do ambiente do animal (campo, água, montanha, floresta, construção), low poly, cobrindo a carta toda (`Animals.cardArt` em `animals.js`), com o animal grande em primeiro plano;
  - **etiqueta do nome** creme com patinha 🐾 no canto de cima;
  - **trilha azul** à direita, um cubo por animal, o maior valor em cima. Cada animal assentado tira o cubo de baixo (vira patinha) e o valor que vale agora fica destacado em branco; segue o esquema de valor acumulado das regras de referência (a-poor/game-room, `rules-harmonies.md`);
  - **habitat** embaixo, numa plaquinha clara sobre a cena.
- Mercado: o "★ máx" saiu (o topo da trilha já mostra); o botão Adquirir fica no canto de baixo à esquerda e a bolinha âmbar de "já tem habitat" ao lado da trilha.
- Cartas ativas: o "N restantes" saiu do corpo (os cubos que sobram mostram; continua no título).
- Como jogar: a carta da Raposa de exemplo é a carta nova, com a explicação da trilha.

Conferido: `node --check`; no navegador (1440×900, 1440×780 e 400 px), mercado, cartas ativas e Como jogar sem erro no console.
