// Uma única versão para o perfil no servidor e para o jogo, inclusive offline.
(function (raiz) {
  'use strict';
  const EPOCA = 1;
  function ler(texto) {
    if (typeof texto !== 'string') return null;
    try { const a = JSON.parse(texto); return a && typeof a === 'object' && !Array.isArray(a) ? a : null; }
    catch (_) { return null; }
  }
  function versao(texto) { const a = ler(texto); return a && Number.isInteger(a.epocaClasses) ? a.epocaClasses : 0; }
  function extrasVazios() {
    return JSON.stringify({ versao: 2, classes: Array.from({ length: 5 }, () => ({ vantagens: [], curingas: [], tatica: false, principalAtiva: true, secundariaAtiva: true, letal: true })) });
  }
  function atualizar(dados) {
    const d = { ...(dados || {}) }, texto = d.cod_arsenal, original = ler(texto);
    // Não substitui um arsenal ilegível: não seria possível preservar seu XP.
    if (texto != null && !original) return { dados: d, alterado: false, invalido: true };
    const a = original || { v: 4 };
    if (versao(texto) >= EPOCA) return { dados: d, alterado: false };
    a.cfg = {}; a.custom = []; a.lt = 0; a.epocaClasses = EPOCA;
    d.cod_arsenal = JSON.stringify(a); d.tiro_classes = extrasVazios();
    return { dados: d, alterado: true };
  }
  const api = { EPOCA, ler, versao, atualizar };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else raiz.TiroResetArsenal = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
