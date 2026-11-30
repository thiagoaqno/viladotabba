# Mercadores da Vila: visual novo e animações

- **Visual novo** (`public/mercadores/estilo.css`, que saiu de dentro do `index.html`): fundo azul-petróleo com dourado, títulos em Cinzel, painéis de vidro e botões arredondados. As cartas agora são de pergaminho, com a faixa do nível, uma pedra grande e o custo em moedas coloridas. As fichas parecem fichas de cassino e os patronos são medalhões de bronze.
- **Fichas voam:** do banco para o jogador quando ele pega (num arco, girando, uma depois da outra) e de volta ao banco quando paga ou devolve. Os números que mudaram dão um pulo.
- **Cartas voam:** a carta comprada vai da mesa (ou da reserva) até o desconto da cor dela no painel do jogador. A reservada vai para a área de reservas, e a do topo do monte sai do próprio monte. A carta que repõe a mesa entra virando.
- **Patrono:** voa até os pontos de quem ele visitou, e os pontos pulam.
- **Transições:** as telas entram subindo, a janela do fim sobe com mola, a vez de cada jogador tem um brilho passando e o banco e as cartas reagem ao toque.
- **Cartas compráveis:** contorno verde que respira devagar e um ✓ no canto.
- Quem pede menos movimento no sistema (`prefers-reduced-motion`) não vê as animações.

Conferido com `node --check`, sem prints (o Thiago testa jogando).
