/* O tecido já simula em passos de 1/60 s. Em telas acima de 75 Hz, junta os
   intervalos e atualiza no passo seguinte, sem alterar a física do soldado. */
{
  const passo = clothUpdate;
  let acumulado = 0;
  clothUpdate = function (dt) {
    if (!(dt > 0)) return;
    acumulado += dt;
    if (acumulado < CLOTH_H * 0.8) return;
    const t = acumulado; acumulado = 0;
    return passo(t);
  };
}

/* Tablets (iPad, Mi Pad): na qualidade baixa e mínima o gargalo é a geometria (1,1-1,3 milhão de triângulos no Sable),
   não os pixels. As sombras só eram decididas na abertura, então quando a escada automática descia para o mínimo
   elas continuavam ligadas e desenhavam a cena de novo. Aqui: no toque, baixa/mínima sem sombras, e LOD e detalhes
   mais curtos para cortar triângulos. */
if (COARSE) {
  for (const k of ['low', 'ultra']) {
    const q = QUALITY[k]; if (!q) continue;
    q.lodPx = Math.round(q.lodPx * 1.8); q.detail = Math.round(q.detail * 0.6); q.scatter = Math.round(q.scatter * 0.5);
  }
  const aplica = applyQuality;
  applyQuality = function () {
    const r = aplica.apply(this, arguments);
    const leve = !!(RQ.q && RQ.q.lean);
    const sombra = SHADOWS.on && !leve;
    if (renderer.shadowMap.enabled !== sombra) {
      renderer.shadowMap.enabled = sombra;
      if (csm) for (const l of csm.lights) { l.castShadow = sombra; if (!sombra && l.shadow.map) { l.shadow.map.dispose(); l.shadow.map = null; } }
    }
    return r;
  };
}
