# Battle Royale: loot diferente a cada partida

No salão, o sorteio das armas e dos equipamentos usava apenas o código da sala e o mapa, fazendo os mesmos itens aparecerem nas partidas seguintes. O anfitrião agora sorteia uma semente nova a cada partida e a envia no início para todos os jogadores, inclusive para quem entrar depois. A semente é usada para armas, caixas de cura e colete, granadas, acessórios, vantagens e pontos de risco e recompensa. No solo, o sorteio continua diferente a cada partida.

Os marcadores de armas criados no editor continuam definindo os lugares: o tipo de arma sorteado neles muda. A zona e os pontos de entrada continuam usando suas regras atuais. Quem entra em andamento recebe a mesma distribuição inicial; a sincronização de itens já recolhidos não foi alterada neste PR.

A versão de rede do Tiro foi atualizada para evitar que uma versão antiga entre no mesmo salão com uma distribuição diferente. Os jogadores precisam atualizar a página ou o programa de PC para jogar juntos.

## Como conferir

1. No Battle Royale solo, inicie duas partidas no mesmo mapa e observe as armas e equipamentos encontrados.
2. No mesmo salão, inicie duas partidas no mesmo mapa; confira que o loot muda entre elas e que jogadores na mesma partida veem os mesmos itens nos mesmos lugares.
3. Confira a entrada de um jogador durante a partida e uma migração de anfitrião; o sorteio inicial deve usar a semente da partida já em andamento.
4. Verifique os marcadores fixos feitos no editor e os pontos de maior recompensa em ambos os mapas de BR.

Conferido com a montagem e `node --check` dos arquivos alterados e do script montado. A suíte não foi rodada e o jogo em rede precisa ser conferido em partida.
