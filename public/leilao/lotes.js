// Leilão dos sem dono: um formulário para os até cinco jogadores da rodada.
let loteDesenhado = "";
function renderLote() {
  const el = $("lotePanel"), lote = S.lote, visivel = lote && (S.phase === "lote" || S.phase === "lote_reveal");
  el.classList.toggle("hidden", !visivel);
  if (!visivel) { loteDesenhado = ""; return; }
  const mine = me.capId && capById(me.capId), acabou = S.phase === "lote_reveal", enviado = mine && lote.enviados.includes(me.capId);
  const chave = `${lote.id}|${S.phase}|${me.capId || ""}|${!!enviado}`;
  if (loteDesenhado === chave) {
    const estado = el.querySelector("[data-lote-status]");
    if (estado) estado.textContent = `${lote.enviados.length} participante(s) já enviaram.`;
    return;
  }
  loteDesenhado = chave;
  if (acabou) {
    el.innerHTML = `<h3>Resultado do lote</h3><div class="lote-lista">${lote.resultados.map((r) => {
      const ganhador = r.winner && capById(r.winner);
      return `<div class="lote-linha"><b>${esc(r.player)}</b><span>${ganhador ? `${esc(ganhador.name)} · ${r.amount} moedas${r.tie ? " · empate sorteado" : ""}` : "Sem lance"}</span></div>`;
    }).join("")}</div>${lote.finalizado ? `<h3>Sorteio para completar os times</h3><div class="lote-lista">${lote.sorteios.length ? lote.sorteios.map((r) => `<div class="lote-linha"><b>${esc(r.player)}</b><span>${esc(capById(r.winner)?.name || "?")} · grátis</span></div>`).join("") : `<p class="hint">Não houve jogadores para sortear.</p>`}</div><p class="hint">${S.captains.some((c) => c.team.length < S.config.perTeam) ? "Restaram vagas sem jogadores compatíveis." : "Todos os times estão completos."}</p>` : `<p class="hint">O organizador pode abrir o próximo lote ou encerrar o leilão.</p>`}`;
    return;
  }
  if (!mine || mine.team.length >= S.config.perTeam) {
    el.innerHTML = `<h3>Leilão dos sem dono</h3><p>${mine ? "Seu time já está completo." : "Você está assistindo."}</p><div class="lote-lista">${lote.items.map((p) => `<div class="lote-linha"><b>${esc(p)}</b></div>`).join("")}</div><p class="hint" data-lote-status></p>`;
  } else if (enviado) {
    el.innerHTML = `<h3>Lances enviados</h3><p>Seus valores estão guardados em segredo.</p><div class="lote-lista">${lote.items.map((p, i) => `<div class="lote-linha"><b>${esc(p)}</b><span>${lote.meu[i] == null ? "Sem lance" : `${lote.meu[i]} moedas`}</span></div>`).join("")}</div><p class="hint" data-lote-status></p>`;
  } else {
    el.innerHTML = `<h3>Leilão dos sem dono</h3><p class="hint">Dê lances secretos em quantos quiser. A soma não pode passar de ${mine.coins} moedas. Deixe em branco os que não quiser.</p><div class="lote-lista">${lote.items.map((p, i) => `<label class="lote-linha"><b>${esc(p)}</b><input type="number" inputmode="numeric" min="${S.config.minBid}" max="${mine.coins}" data-lote-i="${i}" aria-label="Lance para ${escA(p)}" placeholder="—" ${lote.aptos[i] ? "" : "disabled title=\"Não cabe na composição do seu time\""}></label>`).join("")}</div><p class="hint">Lance mínimo: ${S.config.minBid}. Os jogadores são resolvidos na ordem da lista, respeitando as vagas.</p><button type="button" class="primary" id="loteEnviar">Enviar lances secretos</button><p class="hint" data-lote-status></p>`;
    $("loteEnviar").onclick = () => {
      const valores = lote.items.map((_, i) => el.querySelector(`[data-lote-i="${i}"]`)?.value || "");
      $("loteEnviar").disabled = true;
      socket.emit("loteBid", { id: lote.id, lances: valores }, (r) => {
        if (!r?.ok) { toast(r?.error || "Não foi possível enviar os lances."); const b = $("loteEnviar"); if (b) b.disabled = false; }
        else toast("Lances guardados em segredo!");
      });
    };
  }
  const estado = el.querySelector("[data-lote-status]"); if (estado) estado.textContent = `${lote.enviados.length} participante(s) já enviaram.`;
}
