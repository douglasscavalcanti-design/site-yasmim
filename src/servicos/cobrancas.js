/* V67: o que acontece com o dinheiro quando um pedido muda de situação fica neste arquivo, num só lugar.
   Antes cada caminho (paciente cancela, reserva expira, Yasmim edita, Yasmim apaga) tratava a cobrança de um jeito. */

/** Referências das cobranças de um pedido: atendimento e deslocamento. */
export const refsDoPedido = (id) => ["lead:" + id, "desl:" + id];

/**
 * Comando que cancela as cobranças em aberto de um pedido.
 * @param {D1Database} db
 * @param {number} id pedido
 * @param {{ comComprovante?: boolean, seStatus?: string }} [op]
 *   comComprovante: também cancela cobrança com comprovante enviado (só quando a Yasmim decide).
 *   seStatus: só cancela se o pedido estiver nessa situação (para usar no mesmo batch da mudança).
 */
export function cancelarCobrancas(db, id, op = {}) {
  const st = op.comComprovante ? "('pendente','comprovante_enviado')" : "('pendente')";
  let sql = "UPDATE lancamentos SET status='cancelado',atualizado=? WHERE referencia IN (?,?) AND status IN " + st;
  const args = [Date.now(), ...refsDoPedido(id)];
  if (op.seStatus) {
    sql += " AND EXISTS(SELECT 1 FROM leads WHERE id=? AND status=?)";
    args.push(id, op.seStatus);
  }
  return db.prepare(sql).bind(...args);
}

/**
 * Pedido confirmado de novo depois de cancelado: a cobrança do atendimento, que tinha ficado cancelada, volta a valer.
 * @param {D1Database} db
 * @param {number} id
 * @param {number} valor valor do atendimento avulso (ignorado em sessão de pacote)
 */
export function reativarCobranca(db, id, valor) {
  return db
    .prepare(
      "UPDATE lancamentos SET status=CASE WHEN tipo='pacote_sessao' THEN 'incluido_no_pacote' ELSE 'pendente' END,valor=CASE WHEN tipo='pacote_sessao' OR ?<=0 THEN valor ELSE ? END,atualizado=? WHERE referencia=? AND status='cancelado'"
    )
    .bind(valor, valor, Date.now(), "lead:" + id);
}

/** Conserta cobranças que ficaram abertas em pedidos já cancelados (deixadas pela versão antiga da reserva expirada). */
export function cancelarCobrancasOrfas(db) {
  return db
    .prepare(
      "UPDATE lancamentos SET status='cancelado',atualizado=? WHERE status='pendente' AND (referencia LIKE 'lead:%' OR referencia LIKE 'desl:%') AND EXISTS(SELECT 1 FROM leads l WHERE l.id=CAST(substr(lancamentos.referencia,6) AS INTEGER) AND l.status='Cancelado')"
    )
    .bind(Date.now());
}
