# Habitats: robôs para jogar junto

- **Menu**: cada vaga escolhe 👤 Pessoa ou 🤖 Robô (por padrão a vaga 1 é pessoa e as outras são robôs, com nomes de árvores: Ipê, Jatobá, Aroeira, Quaresmeira). Dá para montar uma partida só de robôs e assistir.
- **`public/habitats/bot.js`**: o robô usa só o estado público e os mesmos comandos de uma pessoa (`H.dispatch`); nunca olha a bolsa nem o baralho. Ele:
  - assenta todo animal que já tem habitat;
  - adquire carta enquanto tiver menos de 3 ativas, preferindo as que já combinam com o tabuleiro e as que pagam mais por animal;
  - escolhe o conjunto e a ordem/lugar das peças testando todas as ordens, sem deixar peça sem lugar, e dá valor também ao que ainda vai pontuar (troncos esperando copa, construção quase com 3 cores, pedaço de habitat das suas cartas).
- **No turno do robô** o tabuleiro dele aparece em modo de leitura, cada jogada sai com uma pausa (650 ms; 250 com animações reduzidas), com aviso quando ele adquire ou assenta. Os botões de jogada ficam travados até voltar a vez de uma pessoa.
- `rules.js`: `newGame` aceita `bots` e marca `bot` em cada jogador. As regras não mudaram.

Conferido: `node --check` nos arquivos; 30 partidas simuladas robô contra jogador aleatório (o robô venceu 30, média 57 x 18 pontos; a jogada mais lenta levou 0,8 s), uma de 4 robôs até o fim (75/67/64/60) e uma partida no navegador com 1 pessoa e 2 robôs sem erro no console.
