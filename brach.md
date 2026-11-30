# Mercadores: cartas e patronos com atributos fixos (dados.js) e testes

- **`public/mercadores/dados.js`**: as 90 cartas e os 10 patronos agora são uma tabela fixa, cada um com id, nível, cor, pontos e custo (ou pedido). Antes, os custos saíam de um sorteio com semente. Só a ordem dos montes e os patronos da mesa são sorteados a cada partida (`regras.js`).
- **Composição** (a do jogo de mesa clássico):
  - Nível I: 40 cartas, 8 de cada cor, 35 de 0 ponto e 5 de 1 ponto, com custos de 3 a 5.
  - Nível II: 30 cartas, 6 de cada cor, 10 de 1 ponto, 15 de 2 e 5 de 3, com custos de 5 a 8.
  - Nível III: 20 cartas, 4 de cada cor, 5 de 3 pontos, 10 de 4 e 5 de 5, com custos de 7 a 14.
- **Equilíbrio**: cada cor usa o mesmo conjunto de custos, girado na roda diamante → safira → esmeralda → rubi → ônix, então nenhuma cor sai mais barata. Carta de mais pontos pede mais de uma cor só (o nível II segue a lógica clássica: a de 2 pontos pode custar menos no total, mas pede 5 de uma cor).
- **Os custos não foram copiados da tabela do jogo original**: a tabela é nossa, com a mesma composição e faixas de custo.
- **Patronos**: os mesmos 10 (3 pontos cada, 5 de 4+4 e 5 de 3+3+3, sem pedido repetido), agora também no arquivo de dados. Já valia que só entra um patrono por turno (com escolha), que o patrono que saiu não volta e que a conquista não gasta nada.
- **Testes** (`tests/mercadores-dados.test.js`, pedido do Thiago): conferem a quantidade de cartas, as cores, os pontos, os custos (faixa por nível, mesma soma por cor, dificuldade crescendo com os pontos) e os patronos (composição, sem repetir, n+1 na mesa, um por turno, não voltam, não gastam nada).
- A interface, as ilustrações e o resto das regras não mudaram. As artes continuam escolhidas pela posição da carta no grupo (nível + cor).

Conferido: os 8 testes novos passam, e 300 partidas de robôs (2, 3 e 4 jogadores) terminaram sem travar.
