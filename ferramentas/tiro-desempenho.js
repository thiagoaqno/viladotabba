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
