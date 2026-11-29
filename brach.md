# Tiro: redefinir classes sem apagar o progresso

As mudanças do editor deixaram configurações antigas de classe incompatíveis. Este PR redefine uma vez as classes personalizadas, os acessórios configurados por arma, as vantagens e os curingas, para que cada pessoa possa montar suas classes novamente. Nível do jogador, XP e níveis das armas, abates, desafios, camuflagens desbloqueadas, perfil, elo e ajustes não são zerados.

- O perfil recebe a versão nova ao ser acessado no servidor; o jogo aplica a mesma atualização no navegador e no programa de PC offline, antes de ler o arsenal. Não existe exclusão em massa direta no banco: perfis sem acesso continuam guardados até serem abertos.
- O número da versão fica no arsenal, para que o reset aconteça uma única vez. A configuração padrão volta a estar disponível e a pessoa pode criar novas classes.
- Aparelhos com versão antiga podem sincronizar progresso, mas suas classes antigas não substituem as novas. Na sincronização, uma configuração de classe mais antiga também não substitui uma edição posterior; mudanças nas vantagens atualizam a data de edição junto com o arsenal.
- Um arsenal que não possa ser lido não é substituído automaticamente, pois não seria possível garantir a preservação do XP.

## Como conferir

1. Abra um perfil com classes antigas e XP. Confira o mesmo nível e os mesmos desbloqueios, crie classes novas e equipe vantagens e acessórios disponíveis.
2. Feche e abra novamente: as classes recém-criadas devem continuar lá, sem novo reset.
3. Entre no mesmo perfil em outro aparelho; confira as classes novas. Experimente também um aparelho com alterações pendentes antigas e depois retorne à internet.
4. No programa de PC, abra sem internet, crie uma classe, reabra e depois sincronize com o perfil.

Validação: montagem do Tiro e `node --check` nos arquivos JavaScript alterados e no script montado. A suíte não foi executada; os fluxos de jogo e sincronização precisam ser conferidos na prática.
