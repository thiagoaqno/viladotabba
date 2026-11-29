# Tiro: desempenho e vantagens no editor de classe

O relatório enviado para a Favela em mata-mata indicou custo no HUD (`brhPasso`: média de 0,368 ms e pior chamada de 13,7 ms) e no tecido (`clothUpdate`: média de 0,349 ms). Também houve uma tarefa longa de 565 ms, cuja origem o relatório não identifica. As leituras das vantagens e do laser ficaram muito menores. As medições do HUD incluem trabalho já contado dentro de `updateHud`.

- A bússola usa uma régua previamente desenhada, evita medir o layout a cada giro e limita os redesenhos durante o movimento. O tecido acumula intervalos em telas rápidas e continua usando os passos fixos de simulação do jogo. Os indicadores de vantagens evitam reconstruir os SVGs sem mudança e o laser reutiliza a lista de entidades visíveis.
- Com resolução dinâmica ligada, limite numérico acima de 60 FPS e GPU medida, o jogo também considera a meta escolhida, a frequência do monitor e a média recente dos quadros. Em queda persistente com GPU ocupada, pode reduzir a resolução; a opção desligada continua respeitada. Não se atribui a tarefa longa a uma causa específica e o efeito precisa ser medido em uma nova partida.
- O botão flutuante **Classes** e sua seleção separada foram removidos. No editor de classe original há uma aba **Vantagens**, com vantagens, curingas, os equipamentos e a contagem de pontos. As armas, acessórios e camuflagens continuam escolhidos no editor original; a classe selecionada ali é a que o jogador recebe. Os cinco espaços personalizados ficam disponíveis desde o começo.
- As vantagens e a tática continuam no perfil sincronizado. Os dados anteriores de `tiro_classes` são conservados ao serem convertidos para o novo formato; as vantagens anteriores são associadas ao mesmo número de espaço, sem substituir as armas e configurações do editor original. As opções para deixar arma ou equipamento fora da classe permanecem na aba de vantagens.

## Como conferir

1. Em **Editar classe**, crie ou escolha uma classe personalizada e abra **Vantagens**. Selecione poderes, curingas e equipamentos; confira a contagem, os limites de acessórios e os avisos de pontos. Troque a arma e a camuflagem no editor original e verifique que a arma escolhida é a que aparece na partida.
2. Escolha outra classe na tela do jogo e confira os poderes ao nascer, incluindo a troca na próxima aparição. Teste a classe sem arma principal, sem secundária e só com a faca. Salve, reabra o jogo e, com perfil conectado, confira também em outro aparelho; no PC offline, confira a persistência local.
3. No BR em dupla, confira o saque de vantagens e a reanimação com Socorrista. No tablet, confira a aba, a tática e os comandos de uso.
4. Repita a partida da Favela nas mesmas opções do relatório, com o gravador ligado, mexendo a câmera e combatendo. Compare `brhPasso`, `clothUpdate`, intervalos, GPU e a escala dinâmica; observe também a aparência da bússola e do tecido. A tarefa longa original ainda não tem causa identificada.

Conferido com a montagem e `node --check` dos arquivos JavaScript alterados e do script montado. Não foi rodada a suíte nem feita medição ou conferência visual no jogo.
