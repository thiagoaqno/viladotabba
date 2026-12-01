# Tiro BR: pegar arma (e tudo mais) da caixa jogando em sala com amigos

Pedido do Thiago: "no BR não tá dando pra pegar arma quando abre a caixa" (no site, com a galera).

**Causa:** em rede, quem não é o anfitrião pede o item ao anfitrião (`cxPede`), e o anfitrião tira da caixa e avisa todo mundo (`cxTira`). Os dois avisos mandavam o código do item no campo `i`, mas o `netEvent` usa esse mesmo campo para o número de sequência dos eventos e escrevia por cima. Então o anfitrião recebia um número em vez do código e ignorava o pedido. Por isso nenhum convidado conseguia pegar nada da caixa. Além disso, quando o anfitrião pegava um item, ele continuava aparecendo na caixa para os outros. No jogo solo funcionava, porque lá ninguém pede nada a ninguém.

**Conserto:** o código do item vai no campo `item` (`ferramentas/tiro-br-caixas.js` e o mesmo trecho em `public/tiro/index.html`).

Conferido: `node --check`; no solo, abrir a caixa e pegar a arma com E continua funcionando (testado no navegador). A sala em rede não foi testada com duas pessoas.
