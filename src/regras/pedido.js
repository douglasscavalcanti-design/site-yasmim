/* V67: decisões sobre pedidos, sem banco de dados (fáceis de testar). */

/**
 * A paciente pode cancelar este pedido pela Área do Paciente?
 * @param {{ status: string }} pedido
 * @param {number} inicio horário de início em ms (0 = sem horário)
 * @param {number} agora
 * @returns {string|null} motivo da recusa, ou null se pode
 */
export function bloqueioCancelarPaciente(pedido, inicio, agora) {
  if (!["Novo", "Em contato", "Agendado"].includes(pedido.status)) return "solicitacao_nao_pode_ser_cancelada";
  /* atendimento confirmado que já começou (ou já passou) não se cancela pela Área do Paciente: fala com a Yasmim */
  if (pedido.status === "Agendado" && inicio && inicio <= agora) return "atendimento_ja_passou";
  return null;
}

/**
 * A paciente pode cancelar este pacote?
 * @param {{ status: string }} pacote
 * @param {number} usadas sessões já registradas no pacote
 */
export function bloqueioCancelarPacote(pacote, usadas) {
  if (pacote.status !== "aguardando_pagamento") return "transicao_invalida";
  if (usadas > 0) return "pacote_ja_usado";
  return null;
}
