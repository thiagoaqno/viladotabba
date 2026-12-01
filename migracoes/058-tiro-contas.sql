-- Contas do Tiro (a tela de Perfil original do Riposte: nome de usuário, senha, código de recuperação, nível, estatísticas,
-- últimas partidas, foto). Servidas por servidor/jogos/tiro-contas.js em /tiro/api/.
CREATE TABLE tiro_contas (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  usuario TEXT NOT NULL UNIQUE COLLATE NOCASE,
  nome TEXT NOT NULL,
  senha TEXT,
  recuperacao_hash TEXT,
  recuperacao_ok INTEGER NOT NULL DEFAULT 0,
  xp INTEGER NOT NULL DEFAULT 0,
  stats TEXT NOT NULL DEFAULT '{}',
  arsenal TEXT,
  avatar BLOB,
  avatar_tipo TEXT,
  avatar_v INTEGER NOT NULL DEFAULT 0,
  criada_em INTEGER NOT NULL,
  atualizada_em INTEGER NOT NULL
);
CREATE TABLE tiro_contas_sessoes (
  token_hash TEXT PRIMARY KEY,
  conta INTEGER NOT NULL REFERENCES tiro_contas(id) ON DELETE CASCADE,
  criada_em INTEGER NOT NULL,
  vista_em INTEGER NOT NULL
);
CREATE TABLE tiro_contas_partidas (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  conta INTEGER NOT NULL REFERENCES tiro_contas(id) ON DELETE CASCADE,
  mapa TEXT, modo TEXT, resultado TEXT, online INTEGER NOT NULL DEFAULT 0,
  abates INTEGER NOT NULL DEFAULT 0, mortes INTEGER NOT NULL DEFAULT 0, xp INTEGER NOT NULL DEFAULT 0,
  jogada_em INTEGER NOT NULL
);
CREATE INDEX tiro_contas_partidas_conta ON tiro_contas_partidas (conta, jogada_em);
