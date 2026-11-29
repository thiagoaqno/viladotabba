# Tiro: progressão das armas e dos acessórios

O editor de classes estava liberando os acessórios do sistema novo no nível 1 e as armas novas não tinham pré-requisito. Agora os acessórios originais voltam a usar os níveis próprios de cada arma; a Luneta 3x é liberada no nível 6 da arma. As outras miras mantêm seus níveis e compatibilidades existentes.

As armas adicionadas têm os seguintes pré-requisitos no editor:

- M16A4: M4A1 no nível 5.
- HK416: M4A1 no nível 8.
- G36: HK416 no nível 6.
- MAC-10: MP7 no nível 6.
- Coach Gun: M1014 no nível 5.
- M249: SCAR-H no nível 7.
- Python .357: Desert Eagle no nível 5.

Os níveis escolhidos são a configuração inicial de progressão e podem ser ajustados em `ferramentas/tiro-classes/config.js`. No BR, armas e acessórios encontrados no chão continuam sujeitos às regras próprias do saque.

O arsenal salvo passa a ser carregado depois do cadastro das novas armas e miras. Assim, o leitor reconhece seus IDs e preserva XP, abates e configurações que ainda estejam no perfil ou no aparelho. O XP já perdido por versões anteriores não pode ser recuperado por esta mudança. Como no restante do arsenal, ao carregar uma classe com arma ou acessório ainda bloqueado, o jogo retira o item da configuração equipada; o progresso obtido continua salvo.

## Como conferir

1. Em **Editar classe**, veja os requisitos de cada arma nova e tente selecionar uma que ainda não foi liberada. Evolua a arma indicada e confira a liberação.
2. Em uma arma no nível 1, confira que Ponto Vermelho, Holográfica, carregador estendido, supressor e as demais peças informam seus níveis, e que só podem ser equipados após o progresso necessário. Confira também as miras novas e a compatibilidade com a arma.
3. Faça abates com uma arma nova, feche e abra o jogo e confira seu XP. Com perfil, confira em outro aparelho; no programa offline, confira a persistência local.
4. No BR, encontre arma e acessório no mapa e confira que a coleta manual continua funcionando independentemente do desbloqueio para classes.

Validação: montagem do jogo e `node --check` dos arquivos alterados e do script montado. Não foi criada nem executada suíte de testes, e a conferência em partida fica para o Thiago.
