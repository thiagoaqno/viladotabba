/* Valores iniciais do sistema de classes. Os multiplicadores de vantagem e
   acessório são relativos aos valores da arma original. */
const TIRO_CLASSES_CONFIG = {
  pontos: 10,
  quantidade: 5,
  limiteNome: 24,
  limiteCuringas: 2,
  battleRoyale: { chanceVantagem: 0.2, maxVantagens: 2, raioUso: 1.7, intervaloRede: 3 },
  limites: { principal: 2, secundaria: 1, vantagens: 2 },
  equipamentos: { quantidadeLetal: 1, quantidadeTatica: 1 },
  curingas: {
    maoCheia: { nome: 'Mão Cheia', descricao: 'Libera o terceiro acessório da arma principal.' },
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
    luneta3: { nome: 'Luneta 3x', grupo: 'optica', categorias: ['ar'], descricao: 'Amplia a visão, mas torna a mira mais lenta.', aumento: 3, tempoMira: 1.16 },
    xmag: { nome: 'Carregador Estendido', grupo: 'carregador', categorias: ['ar', 'smg', 'sniper', 'shotgun', 'pistol'], descricao: 'Mais munição por carregador; recarga mais lenta.', capacidade: 1.5, tempoRecarga: 1.15 },
    vgrip: { nome: 'Empunhadura', grupo: 'empunhadura', categorias: ['ar', 'smg'], descricao: 'Reduz o recuo vertical; mira um pouco mais lenta.', recuoVertical: 0.7, tempoMira: 1.05 },
    sil: { nome: 'Supressor', grupo: 'boca', categorias: ['ar', 'smg', 'sniper', 'pistol'], descricao: 'Disparo discreto, com alcance reduzido.', alcance: 0.85 },
    laser: { nome: 'Laser', grupo: 'laser', categorias: ['ar', 'smg', 'shotgun', 'pistol'], descricao: 'Melhora o tiro sem mirar; feixe visível.', dispersaoQuadril: 0.68, alcanceFeixe: 30 },
    nostock: { nome: 'Coronha Leve', grupo: 'coronha', categorias: ['ar', 'smg'], descricao: 'Anda mais rápido mirando, com mais recuo.', velocidadeMirando: 1.1, recuo: 1.12 },
  },
  armas: {
    m4: 'ar', ak47: 'ar', scarh: 'ar', famas: 'ar', trinca: 'ar', muralha: 'ar',
    mp5: 'smg', mp7: 'smg', ump45: 'smg', vector: 'smg', vespa: 'smg',
    m1014: 'shotgun', rem870: 'shotgun', aa12: 'shotgun', bacamarte: 'shotgun',
    l96: 'sniper', svd: 'sniper', m82: 'sniper', m9: 'pistol', usp: 'pistol', glock18: 'pistol', deagle: 'pistol',
  },
  novasArmas: {
    trinca: { nome: 'Trinca', base: 'm4', timbre: 0.92, mecanica: 1850, dano: [33, 24], alcance: [22, 55], rpm: 780, rajada: 3, intervaloRajada: 0.24, pente: 30, reserva: 120, recarga: 2.15, recargaVazia: 2.65, recuo: { v: 0.009, h: 0.004, kick: 0.025, rot: 0.038 }, mira: 0.22, movimento: 0.95, pesoLoot: 2.5 },
    vespa: { nome: 'Vespa', base: 'vector', timbre: 1.18, mecanica: 2450, dano: [24, 13], alcance: [9, 25], rpm: 1150, pente: 22, reserva: 132, recarga: 1.8, recargaVazia: 2.2, recuo: { v: 0.011, h: 0.009, kick: 0.022, rot: 0.04 }, mira: 0.16, movimento: 1.07, pesoLoot: 2.5 },
    bacamarte: { nome: 'Bacamarte', base: 'm1014', timbre: 0.8, mecanica: 1320, dano: [29, 6], alcance: [6, 19], rpm: 210, pente: 2, reserva: 24, recarga: 2.5, recargaVazia: 2.7, recuo: { v: 0.055, h: 0.019, kick: 0.09, rot: 0.13 }, mira: 0.24, movimento: 0.99, pesoLoot: 1.5 },
    muralha: { nome: 'Muralha', base: 'm4', timbre: 0.84, mecanica: 1580, dano: [31, 22], alcance: [23, 60], rpm: 620, pente: 90, reserva: 180, recarga: 4.2, recargaVazia: 4.7, recuo: { v: 0.013, h: 0.006, kick: 0.035, rot: 0.05 }, mira: 0.42, movimento: 0.78, pesoLoot: 0.5 },
  },
};

// Uma lista por arma, pronta para receber exceções específicas sem alterar o
// código de seleção ou os modelos. Os encaixes físicos continuam valendo.
TIRO_CLASSES_CONFIG.compatibilidade = {};
for (const [arma, categoria] of Object.entries(TIRO_CLASSES_CONFIG.armas)) {
  TIRO_CLASSES_CONFIG.compatibilidade[arma] = Object.keys(TIRO_CLASSES_CONFIG.acessorios).filter((id) => TIRO_CLASSES_CONFIG.acessorios[id].categorias.includes(categoria));
}
