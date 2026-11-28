# Tiro: escolher acessórios encontrados no Battle Royale

Os acessórios encontrados no chão não são mais equipados automaticamente. Ao chegar perto, aparece no canto superior direito uma janela pequena com imagem, nome e a arma que receberá a peça. O jogador escolhe equipar pela tecla de ação, **E**, ou pelo botão de usar no tablet. No controle, a mesma ação é feita segurando o botão de pegar.

As imagens das miras usam os próprios modelos do jogo e são preparadas no menu, sem renderizar outra cena durante a partida. Enquanto a imagem não está pronta, e para as demais peças, a janela mostra uma ilustração leve. A peça continua no chão se não houver encaixe compatível disponível.

O botão de ação também aparece no tablet quando o parceiro está caído. Se houver um parceiro caído e um acessório ao alcance, levantar o parceiro tem prioridade; no teclado, continua sendo necessário segurar E para reanimar.

No salão, o anfitrião decide a retirada do acessório, e a peça só desaparece das outras máquinas depois da confirmação. O acessório continua tentando a arma em mãos primeiro e, se necessário, a outra arma, sem substituir uma peça já equipada.

Conferido com a montagem do jogo e `node --check` nos arquivos alterados e no script montado. Não joguei a partida: a janela, o tablet e a interação em rede precisam ser conferidos jogando.
