// Mercadores da Vila — atualizar a tela sem redesenhar tudo. Antes cada estado do servidor (e cada toque) trocava o
// innerHTML inteiro: as imagens das cartas e dos retratos eram recriadas (piscavam) e os brilhos recomeçavam do zero,
// na tela de todo mundo. Aqui o HTML novo é comparado com o que já está na tela e só o que mudou é tocado: atributo
// diferente vira só um setAttribute, texto diferente só troca o texto, e um elemento só é recriado quando muda de tipo
// ou de identidade (outra carta, outro patrono, outra ficha). Uma carta que só ganhou "sel" fica com a mesma imagem.
(function (root) {
  const ID = ["data-card", "data-pat", "data-ficha", "data-monte", "data-adv", "data-grupo", "data-res", "data-inv", "data-bon"];
  const mesmo = (a, b) => a.nodeType === b.nodeType && a.nodeName === b.nodeName && (a.nodeType !== 1 || ID.every((k) => a.getAttribute(k) === b.getAttribute(k)));
  function atributos(de, para) {
    for (const { name } of [...de.attributes]) if (!para.hasAttribute(name)) de.removeAttribute(name);
    for (const { name, value } of [...para.attributes]) if (de.getAttribute(name) !== value) de.setAttribute(name, value);
  }
  function filhos(velho, novo) {
    const a = [...velho.childNodes], b = [...novo.childNodes];
    for (let i = 0; i < b.length; i++) {
      const v = a[i], n = b[i];
      if (!v) { velho.appendChild(n); continue; }
      if (!mesmo(v, n)) { velho.replaceChild(n, v); continue; }
      if (v.nodeType === 3 || v.nodeType === 8) { if (v.nodeValue !== n.nodeValue) v.nodeValue = n.nodeValue; continue; }
      atributos(v, n);
      // botão e campo: o estado vivo (disabled, value) acompanha o atributo
      if ("disabled" in v && v.disabled !== n.disabled) v.disabled = n.disabled;
      if (v.innerHTML !== n.innerHTML) filhos(v, n);
    }
    for (let i = a.length - 1; i >= b.length; i--) velho.removeChild(a[i]);
  }
  // põe "html" dentro de "el" mexendo só no que mudou
  function morph(el, html) {
    if (!el) return;
    if (el.__html === html) return; // nada mudou desde a última vez
    el.__html = html;
    const t = document.createElement(el.namespaceURI === "http://www.w3.org/2000/svg" ? "svg" : "template");
    t.innerHTML = html;
    filhos(el, t.content || t);
  }
  root.MercMorph = morph;
})(window);
