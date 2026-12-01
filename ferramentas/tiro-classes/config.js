/* Valores iniciais do sistema de classes. Os multiplicadores de vantagem e
   acessório são relativos aos valores da arma original. */
const TIRO_CLASSES_CONFIG = {
  pontos: 999, // (2026-12-01) sem o limite de 10 pontos por classe, a pedido do Thiago
  quantidade: 5,
  limiteNome: 24,
  limiteCuringas: 2,
  battleRoyale: { chanceVantagem: 0.2, maxVantagens: 2, raioUso: 1.7, intervaloRede: 3 },
  limites: { principal: 3, secundaria: 1, vantagens: 2 }, // (2026-11-29, o Thiago: "só 2/2 é foda, deixa o padrão ser 3/3")
  equipamentos: { quantidadeLetal: 1, quantidadeTatica: 1 },
  curingas: {
    maoCheia: { nome: 'Mão Cheia', descricao: 'Libera o quarto acessório da arma principal (4/4).' },
    arsenalCompleto: { nome: 'Arsenal Completo', descricao: 'Libera o quarto e o quinto acessório da arma principal (5/5).' },
    vantagemExtra: { nome: 'Vantagem Extra', descricao: 'Libera a terceira vantagem.' },
    pistoleiro: { nome: 'Pistoleiro', descricao: 'Libera o segundo acessório da arma secundária.' },
  },
  vantagens: {
    maosRapidas: { nome: 'Mãos Rápidas', descricao: 'Troca, recarga e equipamentos mais rápidos.', velocidade: 1.3 },
    passosLeves: { nome: 'Passos Leves', descricao: 'Passos mais discretos.', volume: 0.4, alcance: 0.4, alcanceOriginal: 28 },
    catador: { nome: 'Catador', descricao: 'Recupera munição dos inimigos eliminados.', municaoPentes: 0.5, abatesPorGranada: 3, raioColeta: 1.3, duracaoPacote: 45 },
    socorrista: { nome: 'Socorrista', descricao: 'Reanima e usa cura mais depressa.', velocidadeReanimar: 1.4, velocidadeCura: 1.4, duracaoCura: 2 },
    olhoAguia: { nome: 'Olho de Águia', descricao: 'Aponta óticas mais rápido e reduz o balanço.', velocidadeMira: 1.25, balanco: 0.75 },
    resistente: { nome: 'Resistente', descricao: 'Reduz o balanço da mira ao receber tiros.', balancoDano: 0.5 },
  },
  restricoesExistentes: { acog: ['ar'] },
  acessorios: {
    red: { nome: 'Ponto Vermelho', grupo: 'optica', categorias: ['ar', 'smg', 'shotgun', 'pistol'], descricao: 'Mira limpa para distâncias curtas.' },
    holo: { nome: 'Holográfica', grupo: 'optica', categorias: ['ar', 'smg', 'shotgun'], descricao: 'Janela ampla para mirar.' },
    luneta3: { nome: 'Luneta 3x', nivel: 6, grupo: 'optica', categorias: ['ar'], descricao: 'Amplia a visão, mas torna a mira mais lenta.', aumento: 3, tempoMira: 1.16 },
    xmag: { nome: 'Carregador Estendido', grupo: 'carregador', categorias: ['ar', 'smg', 'sniper', 'shotgun', 'pistol'], descricao: 'Mais munição por carregador; recarga mais lenta.', capacidade: 1.5, tempoRecarga: 1.15 },
    vgrip: { nome: 'Empunhadura', grupo: 'empunhadura', categorias: ['ar', 'smg'], descricao: 'Reduz o recuo vertical; mira um pouco mais lenta.', recuoVertical: 0.7, tempoMira: 1.05 },
    sil: { nome: 'Supressor', grupo: 'boca', categorias: ['ar', 'smg', 'sniper', 'pistol'], descricao: 'Disparo discreto, com alcance reduzido.', alcance: 0.85 },
    laser: { nome: 'Laser', grupo: 'laser', categorias: ['ar', 'smg', 'shotgun', 'pistol'], descricao: 'Melhora o tiro sem mirar; feixe visível.', dispersaoQuadril: 0.68, alcanceFeixe: 30 },
    nostock: { nome: 'Coronha Leve', grupo: 'coronha', categorias: ['ar', 'smg'], descricao: 'Anda mais rápido mirando, com mais recuo.', velocidadeMirando: 1.1, recuo: 1.12 },
  },
  armas: {
    m4: 'ar', ak47: 'ar', scarh: 'ar', famas: 'ar', trinca: 'ar', muralha: 'ar', hk416: 'ar', g36: 'ar',
    mp5: 'smg', mp7: 'smg', ump45: 'smg', vector: 'smg', vespa: 'smg',
    m1014: 'shotgun', rem870: 'shotgun', aa12: 'shotgun', bacamarte: 'shotgun',
    l96: 'sniper', svd: 'sniper', m82: 'sniper', m9: 'pistol', usp: 'pistol', glock18: 'pistol', deagle: 'pistol', python: 'pistol',
  },
  novasArmas: {
    // (2026-11-28) armas reais no lugar dos nomes genéricos; os ids ficam (são o que está salvo nas classes)
    trinca: { nome: 'M16A4', desbloqueio: { from: 'm4', level: 5 }, base: 'm4', timbre: 0.92, mecanica: 1850, dano: [34, 25], alcance: [25, 60], rpm: 800, rajada: 3, intervaloRajada: 0.22, pente: 30, reserva: 120, recarga: 2.3, recargaVazia: 2.8, recuo: { v: 0.009, h: 0.004, kick: 0.026, rot: 0.038 }, mira: 0.24, movimento: 0.94, pesoLoot: 2.5 },
    vespa: { nome: 'MAC-10', desbloqueio: { from: 'mp7', level: 6 }, base: 'vector', timbre: 1.18, mecanica: 2450, dano: [24, 13], alcance: [8, 22], rpm: 1090, pente: 30, reserva: 150, recarga: 1.9, recargaVazia: 2.3, recuo: { v: 0.012, h: 0.01, kick: 0.022, rot: 0.042 }, mira: 0.15, movimento: 1.07, pesoLoot: 2.5 },
    bacamarte: { nome: 'Coach Gun', desbloqueio: { from: 'm1014', level: 5 }, base: 'm1014', timbre: 0.8, mecanica: 1320, dano: [29, 6], alcance: [6, 19], rpm: 210, pente: 2, reserva: 24, recarga: 2.5, recargaVazia: 2.7, recuo: { v: 0.055, h: 0.019, kick: 0.09, rot: 0.13 }, mira: 0.24, movimento: 0.99, pesoLoot: 1.5 },
    // (2026-11-28) armas famosas pedidas pelo Thiago
    hk416: { nome: 'HK416', desbloqueio: { from: 'm4', level: 8 }, base: 'm4', timbre: 0.95, mecanica: 1900, dano: [31, 23], alcance: [22, 55], rpm: 850, pente: 30, reserva: 150, recarga: 2.2, recargaVazia: 2.7, recuo: { v: 0.008, h: 0.004, kick: 0.024, rot: 0.036 }, mira: 0.22, movimento: 0.97, pesoLoot: 2 },
    g36: { nome: 'G36', desbloqueio: { from: 'hk416', level: 6 }, base: 'm4', timbre: 0.9, mecanica: 1750, dano: [30, 22], alcance: [24, 58], rpm: 750, pente: 30, reserva: 150, recarga: 2.4, recargaVazia: 2.9, recuo: { v: 0.0075, h: 0.0035, kick: 0.024, rot: 0.034 }, mira: 0.25, movimento: 0.95, pesoLoot: 2 },
    python: { nome: 'Python .357', desbloqueio: { from: 'deagle', level: 5 }, base: 'deagle', timbre: 0.85, mecanica: 1500, dano: [62, 40], alcance: [14, 32], rpm: 170, pente: 6, reserva: 36, recarga: 3.0, recargaVazia: 3.0, recuo: { v: 0.05, h: 0.012, kick: 0.08, rot: 0.12 }, mira: 0.2, movimento: 1.02, pesoLoot: 1.5 },
    muralha: { nome: 'M249', desbloqueio: { from: 'scarh', level: 7 }, base: 'm4', timbre: 0.84, mecanica: 1580, dano: [30, 22], alcance: [25, 60], rpm: 750, pente: 100, reserva: 200, recarga: 6.0, recargaVazia: 6.8, recuo: { v: 0.012, h: 0.006, kick: 0.034, rot: 0.05 }, mira: 0.45, movimento: 0.8, pesoLoot: 0.5 },
  },
};

// Acessórios da arma principal: 3 no padrão, 4 com Mão Cheia, 5 com Arsenal Completo (os dois juntos não somam).
TIRO_CLASSES_CONFIG.limitePrincipal = (curingas) => TIRO_CLASSES_CONFIG.limites.principal + (curingas.includes('arsenalCompleto') ? 2 : curingas.includes('maoCheia') ? 1 : 0);
// O teto do jogo era 4 por arma: passa a 5 para caber o Arsenal Completo. No battle royale (sem classes) continua 4.
ATT_MAX.primary = Math.max(ATT_MAX.primary, 5);
{
  const teto0 = attMax;
  attMax = function (base) { const n = teto0(base); return typeof BR !== 'undefined' && BR.on ? Math.min(n, 4) : n; };
}

// Uma lista por arma, pronta para receber exceções específicas sem alterar o
// código de seleção ou os modelos. Os encaixes físicos continuam valendo.
TIRO_CLASSES_CONFIG.compatibilidade = {};
for (const [arma, categoria] of Object.entries(TIRO_CLASSES_CONFIG.armas)) {
  TIRO_CLASSES_CONFIG.compatibilidade[arma] = Object.keys(TIRO_CLASSES_CONFIG.acessorios).filter((id) => TIRO_CLASSES_CONFIG.acessorios[id].categorias.includes(categoria));
}
