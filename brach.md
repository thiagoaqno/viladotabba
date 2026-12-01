# Habitats: jogar com amigos pelo código da sala

Pedido do Thiago: "o Habitats precisa ser jogável com amigos por código da sala, igual todos os outros jogos".

- **Servidor** (`servidor/jogos/habitats.js`, canal `/habitats`, no molde do Mercadores): criar sala (código de 5 letras), entrar, assistir, voltar depois de cair (id + token guardados no navegador), organizador escolhe 0 a 3 robôs, tira gente e começa; "Nova partida na sala" volta para a espera. Aparece na lista de salas da Vila (`lobby.registrar`) e a vitória vai para a Noite (`noite.vitoria`).
- **O servidor é a autoridade**: usa as mesmas regras (`rules.js`) e o mesmo robô (`bot.js`) do navegador, só ele sorteia, recusa jogada fora da vez e clique repetido (versão do estado), e **nunca manda a ordem da bolsa, o baralho nem a semente** (o navegador recebe só quantas peças e cartas restam).
- **Robôs e quem saiu**: o robô joga um comando a cada 0,7 s; se uma pessoa ficar 45 s sem conexão na vez dela, o robô joga por ela até ela voltar.
- **Tela**: o menu ganhou "Jogar com amigos" (nome, Criar sala, código + Entrar/Assistir) em cima do jogo no mesmo aparelho, que continua igual. A sala de espera mostra o código, "Copiar convite" (link `/habitats/?sala=CÓDIGO`), quem está online, os robôs e o botão de começar. Na partida: "Sala XXXXX" no topo, "Sua vez" / "Vez de Fulano", "(você)" e "(saiu)" nos cartões; fora da sua vez a tela acompanha o tabuleiro de quem está jogando, com "Ver a minha". As jogadas aparecem na hora e o servidor confirma; quem errar recebe o estado certo de volta.
- Pela lista de salas da Vila (`?sala=CÓDIGO&entrar=1`), entra direto com o nome salvo.

Conferido: `node --check`; servidor de teste (`PORT=3341 DB_PATH=:memory:`) com dois clientes socket.io + 1 robô jogando uma partida inteira (8 rodadas, turnos iguais, "Beto venceu com 89 pontos"), bolsa/baralho nunca vazaram, jogada fora da vez e repetida recusadas, reconexão com token e volta para a sala funcionando; no navegador: criar sala, amigo entrando, começar, jogar um turno inteiro pela tela, a vez passar e a tela acompanhar o amigo, sem erro no console nem no servidor; o modo no mesmo aparelho continua funcionando.
