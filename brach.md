# Habitats: 32 cartas de animais (8 novas, fauna brasileira)

Pedido do Thiago: "sinto que a gente tem poucas cartas de animais". A referência comunitária que ele mandou (a-poor/game-room) diz que o jogo base tem 32 cartas, de 2 a 5 animais, com o máximo da trilha entre 9 e 18. Os padrões oficiais não estão lá e **não foram copiados**: as cartas continuam nossas.

- **8 cartas novas**, cada uma com habitat e miniatura low poly próprios:
  | Carta | O animal fica em | Ao lado | Trilha |
  |---|---|---|---|
  | Capivara | campo | 2 águas | 3 · 7 · 12 |
  | Tucano | árvore de 3 | árvore de 2 | 7 · 15 |
  | Tamanduá | campo | árvore de 1 e outro campo | 3 · 7 · 11 |
  | Tatu | campo | montanha de 1 | 2 · 5 · 9 · 14 · 18 |
  | Vaga-lume | árvore de 1 | árvore de 1 | 2 · 5 · 9 · 13 · 17 |
  | Quero-quero | campo | outro campo e uma construção | 4 · 9 · 15 |
  | Mico-leão | árvore de 2 | árvore de 3 | 6 · 13 |
  | Jacaré | água | 2 águas e montanha de 1 | 4 · 9 · 14 · 18 |
- **Mais variedade de trilhas**: Martim-pescador, Castor, Andorinha, Gato-do-mato, Morcego, Tartaruga e Javali passaram de 2 para 3 animais; Sapo e Ouriço de 3 para 4. Agora: 8 cartas de 2 animais, 18 de 3, 4 de 4 e 2 de 5.
- A máscara do tabuleiro (23 casas, colunas 5/4/5/4/5) bate com a mesma referência; a nota no código diz isso, e que ainda falta conferir com o tabuleiro físico.

Conferido: `node --check`; as 32 cartas têm miniatura e retrato, todo padrão é conexo e toda trilha cresce; 200 partidas simuladas sem erro (peças conservadas, turnos iguais, marcadores batendo); robôs em 12 partidas de 3: 8,7 animais, 5,7 cartas e 78 pontos por robô, jogada mais lenta 0,9 s.
