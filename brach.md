# Cenário do editor: placas com a mesma imagem dividem a textura

Medido em Mônaco (2026-12-01): depois de juntar, o cenário do editor ainda ficava em **392 malhas com 392 materiais**. As placas e painéis usam só 136 imagens, mas cada peça tinha o próprio objeto de textura (a repetição do ladrilho muda de peça para peça) e a junção compara a textura pelo objeto, então nada juntava.

- `unificarTexturas` (cenario-pista.js): passa repetição/deslocamento/giro da textura para as UVs da malha; as peças com a mesma imagem passam a usar uma textura só. Só mexe em material com `map` e nenhuma outra textura.
- Roda depois do `fundirEstaticos` (que separa as malhas de vários materiais) e antes do `enxugar`.
- Resultado medido em Mônaco: **392 → 263 malhas** no cenário do editor (texturas: 243 → 136). O editor (`__editorCenario`) não muda.
