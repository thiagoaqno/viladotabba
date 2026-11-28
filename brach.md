# Tiro: construções entráveis com escadas e janelas

O editor ganha oito prefabs no grupo **Bairros**: casa, apartamentos, sobrado com terraço, comércio, pousada, clínica, depósito com mezanino e escola. Todos têm interior no térreo, entradas na frente e nos fundos, janelas com vidros quebráveis e acesso ao piso superior.

A casa e os apartamentos têm escada interna e abertura na laje; os demais usam escada lateral com patamar. Sobrado e pousada têm terraços; o depósito tem um mezanino sobre parte do salão. Algumas peças também incluem divisórias, balcão ou armários para dar cobertura no interior.

As escadas são registradas para a navegação de jogadores e robôs, e devem ser giradas de 90 em 90 graus. O guia do editor lista as medidas. As peças são independentes do pacote de conjunto habitacional do PR #1106 e não alteram mapas existentes.

Conferido com a montagem do jogo e `node --check` nos arquivos alterados e no script montado. Não abri o editor nem joguei: aparência, colisões, subida das escadas e navegação dos robôs ainda precisam ser conferidas no jogo.
