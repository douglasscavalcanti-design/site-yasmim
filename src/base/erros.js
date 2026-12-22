// V51: registro de erros do servidor (para a Yasmim ver um aviso no Início do painel).
// Guarda só onde e o quê deu errado — nunca dados de pacientes: números longos e e-mails são mascarados,
// e o endereço não leva a parte depois do "?". Erros iguais viram uma linha só ("vezes").
const limpar = (t, n) =>
  String(t || "")
    .replace(/[^\s@]+@[^\s@]+/g, "[e-mail]")
    .replace(/\d{6,}/g, "#")
    .slice(0, n);

export const rotaDe = (p) =>
  limpar(
    String(p || "/")
      .split("?")[0]
      .replace(/\/\d+(?=\/|$)/g, "/:n")
      .replace(/\/[A-Za-z0-9_-]{20,}(?=\/|\.|$)/g, "/:t"),
    120
  );

export async function registrarErro(db, metodo, caminho, e) {
  if (!db) return;
  try {
    const rota = rotaDe(caminho),
      msg =
        limpar((e && (e.message || (e.toString && e.toString()))) || "erro desconhecido", 300) || "erro desconhecido",
      agora = Date.now(),
      met = String(metodo || "").slice(0, 8);
    await db
      .prepare(
        "INSERT INTO erros(chave,rota,metodo,msg,vezes,primeiro,ultimo,visto) VALUES(?,?,?,?,1,?,?,0) ON CONFLICT(chave) DO UPDATE SET vezes=vezes+1,ultimo=excluded.ultimo,visto=0"
      )
      .bind(met + " " + rota + " " + msg, rota, met, msg, agora, agora)
      .run();
    await db
      .prepare("DELETE FROM erros WHERE ultimo<?")
      .bind(agora - 60 * 864e5)
      .run();
  } catch (_) {
    /* registrar o erro nunca pode causar outro erro */
  }
}
