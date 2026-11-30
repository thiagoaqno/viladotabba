# Habitats: robôs para jogar junto

- **Menu**: cada vaga escolhe 👤 Pessoa ou 🤖 Robô (por padrão a vaga 1 é pessoa e as outras são robôs, com nomes de árvores: Ipê, Jatobá, Aroeira, Quaresmeira). Dá para montar uma partida só de robôs e assistir.
- **`public/habitats/bot.js`**: o robô usa só o estado público e os mesmos comandos de uma pessoa (`H.dispatch`); nunca olha a bolsa nem o baralho. Ele:
  - assenta todo animal que já tem habitat;
  - adquire carta enquanto tiver menos de 3 ativas, preferindo as que já combinam com o tabuleiro e as que pagam mais por animal;
  - escolhe o conjunto e a ordem/lugar das peças testando todas as ordens, sem deixar peça sem lugar, e dá valor também ao que ainda vai pontuar (troncos esperando copa, construção quase com 3 cores, pedaço de habitat das suas cartas).
- **No turno do robô** o tabuleiro dele aparece em modo de leitura, cada jogada sai com uma pausa (650 ms; 250 com animações reduzidas), com aviso quando ele adquire ou assenta. Os botões de jogada ficam travados até voltar a vez de uma pessoa.
- `rules.js`: `newGame` aceita `bots` e marca `bot` em cada jogador. As regras não mudaram.

Conferido: `node --check` nos arquivos; 30 partidas simuladas robô contra jogador aleatório (o robô venceu 30, média 57 x 18 pontos; a jogada mais lenta levou 0,8 s), uma de 4 robôs até o fim (75/67/64/60) e uma partida no navegador com 1 pessoa e 2 robôs sem erro no console.

## Habitats mais claros (pedido do Thiago: "não consigo pôr o Pato na água do lado da casa")

O motor estava certo: as 6 rotações valem (conferido com a construção em cada um dos 6 vizinhos da água). O problema era a tela: a peça vermelha **solta** (1 nível) era desenhada igual a uma construção, e o Pato pede construção **completa** (2 níveis).

- **Vermelho solto vira "obra"**: base de tijolos com o telhado só tracejado; a dica da célula diz "ainda não é construção: falta outra vermelha por cima". A casinha inteira só aparece na construção de 2 níveis.
- **Diagrama das cartas em mini-diorama 2.5D**: cada casa mostra as camadas pedidas (a montanha de 2 tem 2 rochas, a árvore de 3 tem 2 troncos e a copa, a construção tem a base listrada "qualquer base" e a casinha), e a casa onde o animal fica tem a miniatura dele em cima com contorno âmbar.
- **Aviso quando a carta escolhida ainda não tem habitat**: "Ainda não há habitat de Pato: o animal fica em água, com construção completa: 2 níveis (...) ao lado".

## Sem borda falsa e aviso de habitat espelhado (pedido do Thiago: "não consigo pôr a Garça naquela água")

- **Tirei os hexágonos decorativos da borda**: confundiam com casas de verdade. O tabuleiro desenha só as 23 casas jogáveis.
- **Habitat espelhado agora é avisado**: a Garça pede o campo em cima à direita da água; com o campo em cima à esquerda é a imagem espelhada, que não vale (as cartas giram, não viram). Antes o jogo só não aceitava; agora, com a carta selecionada, aponta "Seu habitat de Garça está espelhado..." e, passando o mouse na casa, mostra o padrão em vermelho. `findHabitatMatches(board, card, { mirror: true })` existe só para esse aviso; a regra não mudou.

## Tabela de pontos, painel da carta e robôs mais espertos

- **Pontuação sempre à vista** (coluna da esquerda, recolhível): cada categoria com a regra e quanto o jogador olhado faz nela (árvore 1·3·7, cordilheira 1·3·7 só tocando outra montanha, campo 5 por grupo, construção 5 com 3 cores, animais pela trilha) e a régua do rio (1 a 8 peças = 0·2·5·8·11·15·19·23, +4 por peça a mais), com o comprimento atual aceso e quanto vale a próxima água. Clicar numa categoria acende as casas dela no tabuleiro.
- **Painel da carta**: clicar numa carta (do mercado ou ativa) abre, no lugar da pontuação, a quantidade de animais e de restantes, a trilha, a lista de peças do habitat com a quantidade de cada uma (ex.: "2× Água") e todos os giros diferentes do padrão em mini-diorama, com "✓ dá agora" nos que já existem no seu tabuleiro. `findHabitatMatches` ganhou `{ rot }` para isso.
- **Cartas dos adversários** aparecem em miniatura no cartão de cada jogador, com os animais assentados (🐾).
- **Robôs**: pegavam 3 cartas difíceis (Coruja, Lobo) e travavam. Agora escolhem pelo esforço do habitat (peças e alturas pedidas), continuam pegando até 4 e dão peso maior a habitat quase pronto. Medido em 12 partidas de 3 robôs: de 4,5 para 10,5 animais e de 4,1 para 6,8 cartas por robô; pontos de 71,5 para 90,8.

CI: o único teste que falhou é da Corrida ("a pista molhada seca sem chuva"), sem relação com o Habitats.
