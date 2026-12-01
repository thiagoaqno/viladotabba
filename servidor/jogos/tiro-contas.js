// Contas do Tiro (2026-12-01, o Thiago: "quero manter esse perfil aqui que eles tinham"): o servidor das contas do Riposte
// (api/ deles, na Vercel) não existe aqui; este arquivo responde às mesmas chamadas do jogo (09j-compte.js, 09p-avatar.js,
// 06r-arsenal.js), em /tiro/api/<nome> (o tiro-frontline.js troca o '/api/' do jogo, que aqui é da Vila).
// Nome de usuário + senha (scrypt) + código de recuperação de 20 letras (só o hash fica no banco), sessão num cookie HttpOnly.
// Tabelas: migracoes/058-tiro-contas.sql. Amigos, comunidade, notificações e moderação não existem: respondem 404 e o jogo segue.
const express = require("express");
const crypto = require("crypto");

const COOKIE = "tiro_sessao";
const SESSAO_MS = 180 * 24 * 3600 * 1000;
const LETRAS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const USUARIO = /^[A-Za-z0-9_]{3,16}$/;
const MAX_AVATAR = 300 * 1024;
const MAX_ARSENAL = 200 * 1024;

const hash = (t) => crypto.createHash("sha256").update(String(t)).digest("hex");
const limparNome = (n) => String(n || "").replace(/[\u0000-\u001f<>]/g, "").replace(/\s+/g, " ").trim().slice(0, 16);
const limparCodigo = (c) => String(c || "").toUpperCase().replace(/[^A-Z0-9]/g, "");
function novoCodigo() {
  const b = crypto.randomBytes(20), s = Array.from(b, (x) => LETRAS[x % LETRAS.length]).join("");
  return s.match(/.{5}/g).join("-");
}
function senhaHash(p) {
  const sal = crypto.randomBytes(16);
  return "s1$" + sal.toString("hex") + "$" + crypto.scryptSync(String(p), sal, 32).toString("hex");
}
function senhaConfere(p, h) {
  if (!h || !h.startsWith("s1$")) return false;
  const [, sal, dig] = h.split("$"), d = crypto.scryptSync(String(p), Buffer.from(sal, "hex"), 32);
  return crypto.timingSafeEqual(d, Buffer.from(dig, "hex"));
}

// nível: o 1 pede 274 XP e cada nível 209 a mais (o mesmo passo das contas de lá: nível 3 com 517/692 e 1275 no total)
function nivel(xp) {
  let level = 1, resto = xp;
  for (;;) {
    if (level >= 100) return { level, into: 0, need: 0, xp };
    const need = 274 + 209 * (level - 1);
    if (resto < need) return { level, into: resto, need, xp };
    resto -= need; level++;
  }
}
const STATS0 = { matches: 0, wins: 0, kills: 0, deaths: 0, assists: 0, shots: 0, hits: 0, headshots: 0, bestStreak: 0, seconds: 0 };
const int = (v, max) => Math.max(0, Math.min(max, Math.floor(Number(v) || 0)));

module.exports = function ligarContasTiro(app) {
  const db = () => require("../comum/bd.js").abrir();
  const r = express.Router();
  r.use(express.json({ limit: "512kb", type: ["application/json", "text/plain"] }));
  r.use((req, res, next) => { res.set("Cache-Control", "no-store"); next(); });

  const conta = (id) => db().prepare("SELECT * FROM tiro_contas WHERE id = ?").get(id);
  function lerCookie(req) {
    const m = /(?:^|;\s*)tiro_sessao=([a-f0-9]{48})/.exec(req.headers.cookie || "");
    return m ? m[1] : null;
  }
  function daSessao(req) {
    const t = lerCookie(req); if (!t) return null;
    const s = db().prepare("SELECT conta, vista_em FROM tiro_contas_sessoes WHERE token_hash = ?").get(hash(t));
    if (!s || Date.now() - Number(s.vista_em) > SESSAO_MS) return null;
    if (Date.now() - Number(s.vista_em) > 3600 * 1000) db().prepare("UPDATE tiro_contas_sessoes SET vista_em = ? WHERE token_hash = ?").run(Date.now(), hash(t));
    return conta(s.conta) || null;
  }
  function abrirSessao(req, res, id) {
    const t = crypto.randomBytes(24).toString("hex"), agora = Date.now();
    db().prepare("INSERT INTO tiro_contas_sessoes (token_hash, conta, criada_em, vista_em) VALUES (?, ?, ?, ?)").run(hash(t), id, agora, agora);
    const seguro = req.secure || req.get("x-forwarded-proto") === "https";
    res.append("Set-Cookie", `${COOKIE}=${t}; Path=/tiro; HttpOnly; SameSite=Lax; Max-Age=${SESSAO_MS / 1000}${seguro ? "; Secure" : ""}`);
  }
  function fecharSessao(req, res) {
    const t = lerCookie(req); if (t) db().prepare("DELETE FROM tiro_contas_sessoes WHERE token_hash = ?").run(hash(t));
    res.append("Set-Cookie", `${COOKIE}=; Path=/tiro; HttpOnly; SameSite=Lax; Max-Age=0`);
  }
  const statsDe = (c) => { try { return { ...STATS0, ...JSON.parse(c.stats || "{}") }; } catch { return { ...STATS0 }; } };
  function recentes(id) {
    return db().prepare("SELECT mapa, modo, resultado, online, abates, mortes, xp, jogada_em FROM tiro_contas_partidas WHERE conta = ? ORDER BY jogada_em DESC LIMIT 10").all(id)
      .map((p) => ({ map: p.mapa, mode: p.modo, result: p.resultado, online: !!p.online, kills: p.abates, deaths: p.mortes, xp: p.xp, played_at: new Date(Number(p.jogada_em)).toISOString() }));
  }
  function visao(c) {
    if (!c) return { user: null, level: null, stats: null, recent: [] };
    return {
      user: { username: c.usuario, displayName: c.nome, avatar: Number(c.avatar_v) || 0, hasPassword: !!c.senha, hasRecovery: !!c.recuperacao_ok },
      level: nivel(Number(c.xp) || 0), stats: statsDe(c), recent: recentes(c.id),
    };
  }
  const erro = (res, st, error) => res.status(st).json({ error });
  const logado = (req, res) => { const c = daSessao(req); if (!c) erro(res, 401, "Sessão expirada. Entre de novo."); return c; };
  const senhaValida = (p) => typeof p === "string" && p.length >= 8 && p.length <= 128;

  r.get("/me", (req, res) => res.json(visao(daSessao(req))));
  r.post("/me", (req, res) => res.json(visao(daSessao(req))));

  r.post("/register", (req, res) => {
    const b = req.body || {}, u = String(b.username || "").trim();
    if (!USUARIO.test(u)) return erro(res, 400, "Nome de usuário: 3 a 16 letras sem acento, números ou _.");
    if (!senhaValida(b.password)) return erro(res, 400, "A senha precisa de pelo menos 8 caracteres.");
    if (!b.accept) return erro(res, 400, "Aceite as condições para criar a conta.");
    if (db().prepare("SELECT 1 FROM tiro_contas WHERE usuario = ?").get(u)) return erro(res, 409, "Esse nome de usuário já existe.");
    const codigo = novoCodigo(), agora = Date.now();
    const id = Number(db().prepare("INSERT INTO tiro_contas (usuario, nome, senha, recuperacao_hash, criada_em, atualizada_em) VALUES (?, ?, ?, ?, ?, ?)")
      .run(u, u, senhaHash(b.password), hash(limparCodigo(codigo)), agora, agora).lastInsertRowid);
    abrirSessao(req, res, id);
    res.json({ ...visao(conta(id)), recoveryCode: codigo });
  });
  r.post("/login", (req, res) => {
    const b = req.body || {}, c = db().prepare("SELECT * FROM tiro_contas WHERE usuario = ?").get(String(b.login || "").trim());
    if (!c || !senhaConfere(b.password, c.senha)) return erro(res, 401, "Nome de usuário ou senha errados.");
    abrirSessao(req, res, c.id);
    let recoveryCode;
    if (!c.recuperacao_hash) { recoveryCode = novoCodigo(); db().prepare("UPDATE tiro_contas SET recuperacao_hash = ?, recuperacao_ok = 0 WHERE id = ?").run(hash(limparCodigo(recoveryCode)), c.id); }
    res.json({ ...visao(conta(c.id)), ...(recoveryCode ? { recoveryCode } : {}) });
  });
  r.post("/logout", (req, res) => { fecharSessao(req, res); res.json({ ok: true }); });
  r.post("/recovery-ok", (req, res) => {
    const c = logado(req, res); if (!c) return;
    if (c.recuperacao_hash !== hash(limparCodigo(req.body && req.body.code))) return erro(res, 422, "Esse código foi trocado por um mais novo.");
    db().prepare("UPDATE tiro_contas SET recuperacao_ok = 1 WHERE id = ?").run(c.id);
    res.json(visao(conta(c.id)));
  });
  r.post("/recovery-new", (req, res) => {
    const c = logado(req, res); if (!c) return;
    if (c.senha && !senhaConfere(req.body && req.body.password, c.senha)) return erro(res, 403, "Senha errada.");
    const codigo = novoCodigo();
    db().prepare("UPDATE tiro_contas SET recuperacao_hash = ?, recuperacao_ok = 0 WHERE id = ?").run(hash(limparCodigo(codigo)), c.id);
    res.json({ ...visao(conta(c.id)), recoveryCode: codigo });
  });
  r.post("/password-change", (req, res) => {
    const c = logado(req, res); if (!c) return; const b = req.body || {};
    if (c.senha && !senhaConfere(b.current, c.senha)) return erro(res, 403, "Senha atual errada.");
    if (!senhaValida(b.next)) return erro(res, 400, "A senha precisa de pelo menos 8 caracteres.");
    const codigo = novoCodigo();
    db().prepare("UPDATE tiro_contas SET senha = ?, recuperacao_hash = ?, recuperacao_ok = 0, atualizada_em = ? WHERE id = ?").run(senhaHash(b.next), hash(limparCodigo(codigo)), Date.now(), c.id);
    db().prepare("DELETE FROM tiro_contas_sessoes WHERE conta = ? AND token_hash != ?").run(c.id, hash(lerCookie(req)));
    res.json({ ...visao(conta(c.id)), recoveryCode: codigo });
  });
  r.post("/password-recover", (req, res) => {
    const b = req.body || {}, c = db().prepare("SELECT * FROM tiro_contas WHERE usuario = ?").get(String(b.username || "").trim());
    if (!c || !c.recuperacao_hash || c.recuperacao_hash !== hash(limparCodigo(b.code))) return erro(res, 403, "Nome de usuário ou código de recuperação errados.");
    if (!senhaValida(b.password)) return erro(res, 400, "A senha precisa de pelo menos 8 caracteres.");
    const codigo = novoCodigo();
    db().prepare("UPDATE tiro_contas SET senha = ?, recuperacao_hash = ?, recuperacao_ok = 0, atualizada_em = ? WHERE id = ?").run(senhaHash(b.password), hash(limparCodigo(codigo)), Date.now(), c.id);
    db().prepare("DELETE FROM tiro_contas_sessoes WHERE conta = ?").run(c.id);
    abrirSessao(req, res, c.id);
    res.json({ ...visao(conta(c.id)), recoveryCode: codigo });
  });
  r.post("/profile", (req, res) => {
    const c = logado(req, res); if (!c) return;
    const n = limparNome(req.body && req.body.displayName);
    if (n.length < 2) return erro(res, 400, "O nome precisa de pelo menos 2 letras.");
    db().prepare("UPDATE tiro_contas SET nome = ?, atualizada_em = ? WHERE id = ?").run(n, Date.now(), c.id);
    res.json(visao(conta(c.id)));
  });

  // foto: o jogo manda um data: URI já reduzido no navegador
  r.post("/avatar-set", (req, res) => {
    const c = logado(req, res); if (!c) return;
    const m = /^data:(image\/(?:webp|jpeg|png));base64,([A-Za-z0-9+/=]+)$/.exec(String(req.body && req.body.image || ""));
    if (!m) return erro(res, 400, "Imagem inválida.");
    const buf = Buffer.from(m[2], "base64"); if (buf.length > MAX_AVATAR) return erro(res, 413, "Imagem grande demais.");
    db().prepare("UPDATE tiro_contas SET avatar = ?, avatar_tipo = ?, avatar_v = avatar_v + 1 WHERE id = ?").run(buf, m[1], c.id);
    res.json(visao(conta(c.id)));
  });
  r.post("/avatar-delete", (req, res) => {
    const c = logado(req, res); if (!c) return;
    db().prepare("UPDATE tiro_contas SET avatar = NULL, avatar_tipo = NULL, avatar_v = 0 WHERE id = ?").run(c.id);
    res.json(visao(conta(c.id)));
  });
  r.get("/avatar", (req, res) => {
    const c = req.query.u ? db().prepare("SELECT avatar, avatar_tipo FROM tiro_contas WHERE usuario = ?").get(String(req.query.u)) : daSessao(req);
    if (!c || !c.avatar) return res.sendStatus(404);
    res.set({ "Content-Type": c.avatar_tipo || "image/webp", "Cache-Control": "private, max-age=86400" }).send(Buffer.from(c.avatar));
  });

  // partidas: um jeton (assinado com a hora) na abertura; o resumo é limitado pela duração real e o XP é calculado aqui
  const SEGREDO = crypto.randomBytes(16).toString("hex");
  const assinar = (s) => crypto.createHmac("sha256", SEGREDO).update(s).digest("hex").slice(0, 24);
  r.post("/match-start", (req, res) => {
    const c = logado(req, res); if (!c) return;
    const s = `${c.id}.${Date.now()}`; res.json({ token: `${s}.${assinar(s)}` });
  });
  r.post("/match-end", (req, res) => {
    const c = logado(req, res); if (!c) return;
    const [id, t0, sig] = String(req.body && req.body.token || "").split(".");
    if (Number(id) !== c.id || sig !== assinar(`${id}.${t0}`)) return erro(res, 400, "Partida desconhecida.");
    const real = Math.floor((Date.now() - Number(t0)) / 1000) + 5, s = (req.body && req.body.summary) || {};
    const dur = Math.min(int(s.duration, 7200), real), result = ["win", "loss", "draw", "quit"].includes(s.result) ? s.result : "quit";
    if (result === "quit" && dur < 30) return res.json(visao(c)); // abandono curto: não conta
    const teto = Math.max(1, Math.ceil(dur / 2)); // no máximo um abate a cada 2 s
    const kills = int(s.kills, teto), deaths = int(s.deaths, teto), assists = int(s.assists, teto), shots = int(s.shots, dur * 20);
    const P = { kills, deaths, assists, shots, hits: Math.min(int(s.hits, shots), shots), headshots: Math.min(int(s.headshots, kills), kills), streak: Math.min(int(s.streak, kills), kills) };
    let xp = P.kills * 25 + P.assists * 10 + Math.floor(dur / 60) * 15 + (result === "win" ? 150 : result === "loss" || result === "draw" ? 60 : 0);
    if (!s.online) xp = Math.floor(xp / 2);
    xp = Math.min(xp, 3000);
    const st = statsDe(c);
    st.matches++; if (result === "win") st.wins++;
    st.kills += P.kills; st.deaths += P.deaths; st.assists += P.assists; st.shots += P.shots; st.hits += P.hits; st.headshots += P.headshots;
    st.bestStreak = Math.max(st.bestStreak, P.streak); st.seconds += dur;
    const antes = nivel(Number(c.xp) || 0).level, agora = Date.now();
    db().prepare("UPDATE tiro_contas SET xp = xp + ?, stats = ?, atualizada_em = ? WHERE id = ?").run(xp, JSON.stringify(st), agora, c.id);
    db().prepare("INSERT INTO tiro_contas_partidas (conta, mapa, modo, resultado, online, abates, mortes, xp, jogada_em) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)")
      .run(c.id, String(s.map || "").slice(0, 32), String(s.mode || "tdm").slice(0, 16), result, s.online ? 1 : 0, P.kills, P.deaths, xp, agora);
    const v = visao(conta(c.id));
    res.json({ ...v, gained: xp, levelUp: v.level.level > antes });
  });

  // progressão das armas (o arsenal do jogo): {} lê, { data } grava
  r.post("/arsenal", (req, res) => {
    const c = logado(req, res); if (!c) return;
    const d = req.body && req.body.data;
    if (d !== undefined) {
      const txt = JSON.stringify(d); if (txt.length > MAX_ARSENAL) return erro(res, 413, "Arsenal grande demais.");
      db().prepare("UPDATE tiro_contas SET arsenal = ? WHERE id = ?").run(txt, c.id);
      return res.json({ ok: true });
    }
    let data = null; try { data = c.arsenal ? JSON.parse(c.arsenal) : null; } catch {}
    res.json({ data });
  });

  r.post("/account-export", (req, res) => {
    const c = logado(req, res); if (!c) return;
    const v = visao(c);
    res.set("Content-Disposition", 'attachment; filename="tiro-meus-dados.json"').json({ ...v, recent: db().prepare("SELECT mapa, modo, resultado, online, abates, mortes, xp, jogada_em FROM tiro_contas_partidas WHERE conta = ?").all(c.id), criadaEm: new Date(Number(c.criada_em)).toISOString() });
  });
  r.post("/account-delete", (req, res) => {
    const c = logado(req, res); if (!c) return; const b = req.body || {};
    if (String(b.confirm || "").trim().toLowerCase() !== c.usuario.toLowerCase()) return erro(res, 400, "Digite o seu nome de usuário para confirmar.");
    if (c.senha && !senhaConfere(b.password, c.senha)) return erro(res, 403, "Senha errada.");
    db().prepare("DELETE FROM tiro_contas WHERE id = ?").run(c.id);
    fecharSessao(req, res); res.json({ ok: true });
  });

  r.use((req, res) => erro(res, 404, "Não existe aqui."));
  app.use("/tiro/api", r);
};
