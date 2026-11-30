# Mercadores: devolução no fim do turno, robôs sem emoji e banco em 3D

- **Devolução obrigatória em janela própria**: a regra já valia no fim do turno (dá para pegar 3 tendo 8; o servidor segura a vez até a devolução e só então passa para o próximo). O que mudou é a tela: no lugar do painel lateral, que podia passar despercebido, abre no meio a janela "Limite de fichas excedido", sem como fechar. Ela mostra o total (11/10, em vermelho até chegar a 10), quantas faltam devolver e as suas fichas, ouro incluído. Cada toque devolve uma ficha daquela cor e o "−N" desfaz. "Confirmar devolução" só libera com a conta certa.
- **Robôs sem emoji no nome**: agora são Robozão, Tchuco e Parafuso (o avatar continua sendo a engrenagem).
- **Pilhas do banco em 3D**: cada pilha empilha uma ficha para cada unidade que sobra (até 7), com a pedra na de cima. Dá para ver de longe quando a cor está baixa (com menos de 4, não dá para pegar 2 iguais).

Conferido no navegador do app: com 11 fichas abriu a janela, devolvi 1, voltou a 10/10 e a vez passou para o robô.
- **Animações mais suaves** (`ui/animacoes.js`): a peça voa numa curva de verdade (bezier acima da reta), mais devagar (fichas em 0,6 s e cartas em 0,8 s), uma ficha depois da outra com folga. Ela levanta um pouco ao sair, com sombra que cresce no meio do voo, e chega no tamanho do destino em vez de encolher para um borrão. Fica opaca até encostar. Quando pousa, o destino dá um pulo e abre um anel de luz na cor da pedra. A carta que repõe a mesa vira no lugar depois que a outra saiu, e os números pulam com brilho dourado.
