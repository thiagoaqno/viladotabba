# Mercadores da Vila (jogo novo)

Jogo de mesa novo, de 2 a 4 com robôs: junte pedras, compre cartas que dão desconto permanente e atraia patronos. Quem chegar a 15 pontos fecha a rodada.

- `public/mercadores/regras.js`: regras (servidor e navegador usam as mesmas), 90 cartas e 10 patronos nossos, gerados por semente fixa, e o robô.
- `servidor/jogos/mercadores.js`: sala no canal `/mercadores`, no molde do Rumi (entrar, assistir, convite, tempo por vez; quando o tempo acaba, o robô joga pela pessoa).
- `public/mercadores/index.html` + `jogo.js`: a mesa, com pedras e cartas desenhadas em CSS, sem imagens.
- Prédio na Vila (`index.html` e `vila/gp-mapa.js`), rota `/mercadores` e placar da Noite.

Conferido com `node --check`. 200 partidas entre robôs terminaram sem travar, com cerca de 28 vezes por jogador.
