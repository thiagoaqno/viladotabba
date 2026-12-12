# Estudo TJSP em /estudo/

Página de estudo para o concurso de escrevente do TJSP, em `public/estudo/`:

- `index.html`: contagem regressiva até a prova, plano do dia com checklist, registro de questões e acerto por matéria contra a meta de 85%, fila de assuntos com revisões espaçadas (D+1, 7, 21 e 45), dias estudados e backup em JSON. Os dados ficam no `localStorage` do aparelho.
- `sw.js`: service worker para a página abrir sem internet (escopo `/estudo/`; só registra em https).

O `express.static` da pasta `public` já serve a página em `/estudo/` e já redireciona `/estudo` para `/estudo/`. Mesmo assim, entrou no `server.js` um `app.get("/estudo", ...)` igual aos dos outros jogos.

Verificação: `node --check` no `sw.js` e no `server.js`. Com o Express 5 do projeto servindo `public/`: `/estudo` deu 301 para `/estudo/`, `/estudo?x=1` deu 301 para `/estudo/?x=1`, e `/estudo/` e `/estudo/sw.js` deram 200 (text/html e text/javascript).
