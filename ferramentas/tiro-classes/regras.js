/* Regras sem efeitos de interface ou jogo. Uma alteração só é aplicada depois
   de validada, para nunca descartar automaticamente itens da classe. */
const TIRO_CLASSES_CHAVE = 'tiro_classes';
function tcClassePadrao(i) {
  return { nome: `Classe ${i + 1}`, principal: 'm4', secundaria: 'm9', acessoriosPrincipal: [], acessoriosSecundaria: [], vantagens: [], curingas: [], letal: true, tatica: false };
}
function tcEstadoPadrao() {
  return { versao: 1, selecionada: 0, classes: Array.from({ length: TIRO_CLASSES_CONFIG.quantidade }, (_, i) => tcClassePadrao(i)) };
}
function tcPontos(c) {
  return Number(!!c.principal) + Number(!!c.secundaria) + c.acessoriosPrincipal.length + c.acessoriosSecundaria.length + c.vantagens.length + c.curingas.length + Number(!!c.letal) + Number(!!c.tatica);
}
const tcTem = (o, k) => typeof k === 'string' && Object.prototype.hasOwnProperty.call(o, k);
function tcErroClasse(c) {
  const C = TIRO_CLASSES_CONFIG;
  if (!c || typeof c !== 'object' || typeof c.nome !== 'string' || !c.nome.trim() || c.nome.length > C.limiteNome) return 'Nome inválido.';
  const listas = ['acessoriosPrincipal', 'acessoriosSecundaria', 'vantagens', 'curingas'];
  if (listas.some((k) => !Array.isArray(c[k]) || new Set(c[k]).size !== c[k].length)) return 'Seleção inválida ou repetida.';
  if (typeof c.letal !== 'boolean' || typeof c.tatica !== 'boolean') return 'Equipamento inválido.';
  if (c.principal !== null && (!tcTem(C.armas, c.principal) || C.armas[c.principal] === 'pistol')) return 'Arma principal inválida.';
  if (c.secundaria !== null && (!tcTem(C.armas, c.secundaria) || C.armas[c.secundaria] !== 'pistol')) return 'Arma secundária inválida.';
  if (c.curingas.some((id) => !tcTem(C.curingas, id)) || c.curingas.length > C.limiteCuringas) return 'São permitidos até dois curingas diferentes.';
  if (c.vantagens.some((id) => !tcTem(C.vantagens, id)) || c.vantagens.length > C.limites.vantagens + Number(c.curingas.includes('vantagemExtra'))) return 'A classe excede o limite de vantagens.';
  for (const [arma, ids, limite] of [
    [c.principal, c.acessoriosPrincipal, C.limites.principal + Number(c.curingas.includes('maoCheia'))],
    [c.secundaria, c.acessoriosSecundaria, C.limites.secundaria + Number(c.curingas.includes('pistoleiro'))],
  ]) {
    if (ids.length > limite) return 'A classe excede o limite de acessórios.';
    const grupos = new Set();
    for (const id of ids) {
      const a = C.acessorios[id];
      if (!tcTem(C.acessorios, id) || !arma || !C.compatibilidade[arma].includes(id)) return 'Acessório incompatível com a arma.';
      if (grupos.has(a.grupo)) return 'Dois acessórios ocupam o mesmo encaixe.';
      grupos.add(a.grupo);
    }
  }
  if (tcPontos(c) > C.pontos) return 'A classe ultrapassa os 10 pontos.';
  return '';
}
function tcEstadoLer(texto) {
  if (!texto) return tcEstadoPadrao();
  let lido; try { lido = JSON.parse(texto); } catch (_) { return null; }
  if (!lido || lido.versao !== 1 || !Array.isArray(lido.classes) || lido.classes.length !== TIRO_CLASSES_CONFIG.quantidade) return null;
  if (lido.classes.some((c) => tcErroClasse(c))) return null;
  if (!Number.isInteger(lido.selecionada) || lido.selecionada < 0 || lido.selecionada >= lido.classes.length) return null;
  return lido;
}
