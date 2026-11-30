# Mercadores da Vila: interface nova (mesa de jogo comercial)

Refeito o visual e a tela da partida a partir da imagem de referência do Thiago, com nome e arte nossos.

- **Design system** (`public/mercadores/estilo.css`): tokens de cor (a paleta pedida), tipografia (Cinzel nos títulos, Inter no resto), espaços, raios, sombras e tempos. Fundo de mármore escuro bem discreto.
- **Layout 16:9 sem rolagem** (conferido em 1366×768 e 1280×720): adversários à esquerda, patronos + mercado + banco no centro, painel de contexto à direita (dá para recolher) e o patrimônio fixo embaixo. Em tablet e celular, tudo fica numa coluna só e o painel vira uma gaveta que sobe de baixo.
- **Cartas**: pontos e pedra de bônus no alto, cena ilustrada (mina, oficina, mercado, caravana, joalheria, porto, navio, palácio, castelo, cidade, em SVG nosso) e custo na vertical. Estados: comprável (contorno verde + ✓), selecionada (dourado), passar o mouse, carta nova entrando a partir do monte. Para trocar as cenas pelas ilustrações definitivas, basta pôr os arquivos em `/mercadores/arte/<tema>.webp` e listar o tema em `ARTE_PRONTA` (`ui/arte.js`).
- **Pedras com formato próprio** (não dependem só da cor): diamante facetado, safira oval, esmeralda retangular, rubi redondo, ônix hexagonal e ouro em moeda.
- **Conta da compra** no painel: custo, desconto, a pagar, o que você tem, o que falta, e o ouro usado como coringa. Quando não dá para comprar, a mensagem diz exatamente o que falta.
- **Patronos** com retrato, pontos e progresso de cada pedido (2/3, ✓). Ficam destacados quando faltam até 2 descontos. Quando dois ou mais podem visitar, o jogador escolhe (regra nova em `regras.js`, robô pega o primeiro).
- **Patrimônio**: cinco grupos por cor, cada um com a pilha de cartas e o desconto (+N, retangular) separados das fichas (circulares). Mais o ouro, o total de fichas (x/10) e três vagas de reserva tracejadas. Tocar num grupo mostra as cartas dele.
- **Adversários**: descontos e fichas por cor, reservas (só o nível das escondidas) e patronos. Tocar abre tudo no painel.
- **Banco** em pilhas pseudo-3D. A escolha de pedras explica o que falta ou por que não vale (ouro, 2 iguais sem 4 no banco, máximo de 3).
- **Barra de cima**: rodada (contada pelo servidor agora), de quem é a vez, o líder até 15, "Última rodada", histórico, regras, configurações (animações e painel) e sair.
- **Menu** (contra robôs com um toque, criar, entrar, assistir, como jogar), **sala** (avatares, conectado, **pronto**, robôs, tempo) e **resultado** (classificação com desempate, cartas, patronos, rodadas e estatísticas).
- **Animações** de 160 a 450 ms (`ui/animacoes.js`): fichas, cartas compradas e reservadas, patrono, pontos, carta nova e faixa de troca de turno. Desligam com o movimento reduzido do sistema ou na configuração.
- O código saiu de um arquivo só: `ui/arte.js` (SVG), `ui/componentes.js` (HTML de cada peça), `ui/animacoes.js` e `jogo.js` (estado e toques).

Conferido com `node --check` e no navegador do app: partida contra 3 robôs, sem erro no console e sem rolagem nas resoluções acima. 300 partidas entre robôs com as regras novas terminaram sem travar.

## Ilustrações das cartas

- As 150 artes do Thiago (três folhas, uma fileira por cor) foram recortadas em `public/mercadores/arte/cartas/<cor>-<folha>-<coluna>.webp` (300×360, 2,7 MB no total).
- O nível I usa as colunas de extração (mina, pedra bruta), o nível II as de ofício e caravana (lapidário, joia, aqueduto) e o nível III as de palácio e cidade. Cada carta tem a sua, e o nome do lugar aparece no painel.
- A cena em SVG continua atrás, para quando a imagem não carregar.

## Pedras lapidadas e barra de ação

- **Pedras novas** (`ui/arte.js`): cada uma é lapidada de verdade, com contorno, mesa e facetas, e cada faceta recebe o tom da luz que vem do alto à esquerda, mais o brilho. Ficam num `<svg>` de símbolos e cada ícone só aponta para o símbolo. O ouro virou uma moeda serrilhada com estrela em relevo.
- **Barra de ação debaixo do mercado**: o que se está fazendo (Selecionar fichas / Pagamento / Monte), as pilhas do banco maiores com ✓ (nas escolhidas e nas que entram no pagamento), o resumo ("Fichas a pegar: 2/3", "Fichas a utilizar: 2", "Faltam 3 fichas") e os botões grandes (Pegar fichas, Comprar carta, Reservar, Cancelar).
- **Painel "Compra de carta"**: a ilustração com pontos e pedra, o nome do lugar e a tabela Gema / Custo / Bônus / A pagar, com as cinco pedras. O "a pagar" vem em caixinha verde (você tem) ou vermelha (falta), mais a linha do ouro usado e a mensagem com ✓ ou !.
- **Topo**: "Seu turno" em destaque dourado e os botões com nome (Histórico, Regras, Config.), que encolhem para ícone em telas menores.

## Limpeza e manual de regras

- **Saíram os textos de ensino repetidos**: as legendas da barra de ação, a explicação do motivo enquanto a escolha está incompleta, o passo a passo do "Seu turno" (agora o painel mostra só o histórico recente), as explicações nos painéis de monte, patrono, coleção e devolução, os nomes embaixo de cada grupo do patrimônio e o "livre" das vagas de reserva. As mensagens de erro continuam, mas só aparecem quando a jogada não vale.
- **Manual de regras** (`ui/manual.js`, nos botões "Regras" e "Como jogar"): duas páginas de pergaminho com as sete seções (visão geral, componentes, preparação com a tabela de patronos e uma mini mesa, como jogar com as ações A/B/C ilustradas, descontos e patronos, fim da partida, regras importantes e resumo do turno). As ilustrações usam as peças de verdade do jogo e as artes das cartas.
- **Retratos dos patronos**: os 10 retratos do Thiago foram recortados sem a moldura em `/mercadores/arte/patronos/<id>.webp` (240×320, 164 KB) e cada um foi para um patrono (Dona Cida, Seu Tabba, Prefeito Zé, Tia Lurdes, Coronel Bento, Madre Inês, Doutor Ivo, Dona Filó, Mestre Juca e Barão Lino). O desenho em SVG fica por baixo, caso a imagem falte. O 10º patrono virou "Barão Lino" para os retratos baterem com 6 homens e 4 mulheres.

## Fluxo do turno (telas de referência do Thiago)

- **Indicador de turno** com três estados: "Seu turno" (dourado cheio, com ícone de pessoa), "Aguardando…" (enquanto o servidor confirma a jogada, com a ampulheta girando) e "Turno de X" (contorno discreto).
- **Barra de ações**: ao lado do banco, três botões (Coletar fichas, Comprar carta com o número de cartas compráveis, Reservar carta). No modo comprar, as que não dá para comprar ficam apagadas. No modo reservar, cartas e montes ganham contorno dourado. Na coleta, a barra mostra só a contagem, Cancelar e Confirmar.
- **Janelas de compra e reserva**: tocar numa carta abre a carta grande com custo, bônus, prestígio, desconto e "Você paga" (ou "Faltam"), com Cancelar, Reservar e Comprar. Reservar (ou tocar num monte) abre "Reservar carta?", com o +1 ouro.
- **Avisos**: "Turno finalizado — Aguardando X…" no meio da tela quando a sua vez acaba, e "Patrono conquistado!" com o retrato quando um patrono visita alguém.
- **Fim de partida**: coroa e "Vitória" (ou "Fim de partida"), com Ver pontuação e Voltar ao menu. A classificação abre embaixo.
- **Painel lateral** fechado por padrão: abre só para patrono, adversário, coleção, histórico, devolver fichas e escolher patrono.
