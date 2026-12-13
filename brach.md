# Fly: porta certa no fly.toml

O `fly.toml` gerado pelo Fly Launch (#1164) mandava o tráfego para a porta 8080, mas o servidor escuta na 3000 (`ENV PORT=3000` no `Dockerfile`, `process.env.PORT || 3000` no `server.js`). O deploy dava sucesso, mas o proxy do Fly não chegava no jogo, então nenhuma página abria, inclusive a `/estudo/`.

Mudança: `internal_port = 3000` no `[http_service]`.

Verificação: conferida a porta no `Dockerfile` e no `server.js`; o resto do `fly.toml` ficou como o Fly gerou.
