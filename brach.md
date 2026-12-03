# Dixit da Vila

O Dixit ocupa o lugar do Flip 7 na Vila, com salas para 3 a 6 pessoas. A cada rodada, o narrador dá uma pista; a galera envia cartas em segredo e vota na carta que acredita ser a dele. A rodada revela os votos e a pontuação, e vence quem alcançar 30 pontos.

O servidor sorteia as cartas, valida as jogadas e mantém as mãos, escolhas e votos privados até a revelação. As salas aceitam reconexão e espectadores; o organizador pode voltar à sala para remover alguém que saiu.

O baralho principal usa as 100 imagens do repositório de referência, que informa não possuir os direitos das ilustrações; o aviso e a fonte aparecem no jogo e no arquivo de crédito. As 64 ilustrações geradas para a Vila continuam disponíveis como baralho alternativo, selecionável na sala: https://github.com/jminuscula/dixit-online.

As salas aparecem no menu da Vila e na própria entrada do Dixit, com opção de entrar ou assistir, além do convite por código.

Verificação: `node --check` nos JavaScript alterados e `git diff --check`. A conferência visual e uma partida com a galera ficam pendentes; a suíte roda no CI conforme o `CLAUDE.md`.
