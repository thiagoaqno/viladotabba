# Habitats: pontos das cartas pelo esforço medido (borboleta e vaga-lume consertados)

Pedido do Thiago: "a borboleta parece meio quebrada... tal qual o vagalume; o jacaré é maior esforço pra fazer e pontua meio pouco".

**O que estava quebrado:** a borboleta pedia 3 campos, o vaga-lume 2 árvores baixas e o coelho 2 campos. Cada animal pousado servia de habitat para o próximo, então 3 peças amarelas davam 3 borboletas e 18 pontos.

**Habitats novos:**
- Borboleta: campo + árvore baixa + água.
- Vaga-lume: árvore baixa + água + campo, e agora 4 animais em vez de 5.
- Coelho: 2 campos + árvore baixa.

**Pontos de todas as 32 cartas, por medida e não por chute:**
- Para cada carta, a ferramenta procura a forma mais barata de pousar 1, 2, 3... animais num tabuleiro vazio, aproveitando as casas já montadas.
- O esforço é o total de peças gastas, com peso pela raridade de cada cor: vermelha 1,4; verde 1,15; cinza e marrom 1; azul 0,9; amarela 0,8.
- Pontos = 1,3 × esforço + bônus que cresce a cada animal + 0,8 por casa a mais no habitat, por animal (habitat grande é mais difícil de encaixar).
- A média continua na mesma escala: 14,9 pontos por carta completa, contra 14,5 antes.

Exemplos:
- Borboleta: 5/11/18 → 5/10/15.
- Vaga-lume: 2/5/9/13/17 → 5/10/16/22.
- Jacaré: 4/9/14/18 → 7/12/17/24.
- Javali: 4/9/14 → 7/13/20.
- Urso: 9/20 → 9/14 (as duas árvores e montanhas altas de 3 servem para os dois ursos).

Conferido: `node --check`; 4 partidas de 3 robôs até o fim, sem erro: 84 pontos de média por jogador.
