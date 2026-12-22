// V52: links enviados às pacientes (convite, nova senha, agenda do celular) saem do endereço oficial,
// nunca do endereço do pedido ("Trava 1" contra envenenamento do link de redefinição de senha).
import fs from "node:fs";
import os from "node:os";
const TMP = fs.mkdtempSync(os.tmpdir() + "/yasmim-link-");
fs.cpSync(new URL("../src/base", import.meta.url), TMP, { recursive: true });
fs.writeFileSync(TMP + "/package.json", '{"type":"module"}');
const { linkSite, SITE_URL } = await import(TMP + "/rede.js");
let ok = 0, bad = 0;
const ck = (n, c) => { console.log((c ? "OK    " : "FALHA ") + n); c ? ok++ : bad++; };
ck("endereço oficial é o domínio da Yasmim", SITE_URL === "https://yasmimaraujointegrativa.com.br");
for (const u of ["https://yasmim-araujo.pages.dev/x", "https://abc123.yasmim-araujo.pages.dev/x", "https://atacante.com/x", "https://www.yasmimaraujointegrativa.com.br/x"])
  ck("pedido de " + new URL(u).hostname + " gera link oficial", linkSite(new URL(u)) === SITE_URL);
ck("teste local (localhost) continua usando o próprio endereço", linkSite(new URL("http://localhost:8787/x")) === "http://localhost:8787");
const src = ["src/rotas/admin.js", "src/rotas/publicas.js", "src/rotas/paciente.js"].map((f) => fs.readFileSync(new URL("../" + f, import.meta.url), "utf8")).join("\n");
ck("nenhum link de convite/senha/agenda usa url.origin", !/url\.origin\s*\+\s*"\/(paciente\?ativar|api\/agenda-celular|admin)/.test(src));
ck("nenhum link usa cabeçalho Host/X-Forwarded-Host", !/headers\.get\(\s*"(host|x-forwarded-host)"/i.test(src));
console.log("\n" + ok + " passaram; " + bad + " falharam.");
process.exit(bad ? 1 : 0);
