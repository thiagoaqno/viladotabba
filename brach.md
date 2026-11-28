# Tiro: classes, vantagens, acessórios e armas próprias

O salão ganha cinco classes editáveis com orçamento de dez pontos, três curingas, equipamentos separados e seleção que entra no próximo renascimento. As classes ficam no armazenamento local e são sincronizadas pela mesma conta do perfil quando disponível.

O catálogo inclui seis vantagens, oito acessórios com compatibilidade e quatro armas próprias: Trinca, Vespa, Bacamarte e Muralha. As armas usam modelos leves, materiais de camuflagem, recarga e perfis de som sintetizados. No Battle Royale, vantagens aparecem como saque incomum; o jogador escolhe equipar e, ao atingir o limite, escolhe qual substituir. Acessórios usam a arma em mãos e indicam quando não servem nela. A configuração inicial fica em `ferramentas/tiro-classes/config.js`.

## Como testar

1. No salão, abra **Classes**, renomeie uma das cinco e experimente armas, acessórios, vantagens, curingas e equipamentos. Confira a pontuação, os limites e os avisos; selecione a classe e comece uma partida normal.
2. Durante uma partida, morra, abra **Classes** e escolha outra. Confira o equipamento e as vantagens no próximo nascimento. Selecione uma classe sem armas e confira a faca.
3. Experimente cada vantagem: recarregue e troque de arma com Mãos Rápidas; ouça Passos Leves em outro aparelho; elimine adversários e passe pelos pacotes com Catador; compare a mira com Olho de Águia e Resistente; reanime e use cura com Socorrista no BR em dupla.
4. Equipe cada acessório em uma arma compatível e confira a peça no modelo, a mira, o pente, o recuo, o radar e o laser visto por outro jogador. Tente colocar uma luneta numa arma incompatível. No BR, aproxime-se da peça e use E ou o botão do tablet para decidir.
5. No BR, encontre uma vantagem verde, use E ou o botão do tablet para equipá-la e equipe outras duas. Ao alcançar o limite, escolha qual substituir com 1/2 ou tocando na opção; confira que a antiga cai no chão e que outros jogadores veem a alteração.
6. Experimente as quatro armas, inclusive rajadas de três tiros da Trinca, os dois tiros e a recarga da Bacamarte, e a Muralha rara no saque. A granada tática da classe usa H no teclado ou o botão **Tática** no tablet.
7. Com um perfil conectado, edite uma classe, reabra em outro aparelho com o código e confira a sincronização. No programa de PC, edite sem internet, reabra localmente e confira a sincronização quando a conexão retornar.

Verificados a montagem e `node --check` dos arquivos JavaScript alterados e do script montado; a suíte não foi executada. A aparência, as animações, o equilíbrio, os controles e a sincronização em uma partida real ainda precisam ser conferidos jogando.

## HUD do battle royale

No BR, o placar do topo dá lugar a uma bússola com o rumo em graus. Vivos e abates ficam no canto de cima, a fase e o tempo da zona embaixo do minimapa, e nome, vida, colete, placas e curas embaixo à esquerda. O nome da arma aparece em cima da munição, e o aviso de pegar virou um cartão escuro. O código fica em `ferramentas/tiro-br-hud.js`.
