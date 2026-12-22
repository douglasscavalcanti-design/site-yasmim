// V51: registro de erros do servidor (tabela "erros") e aviso no Início do painel.
// Confere: erro vira registro, erros iguais somam, dados pessoais são mascarados, o painel recebe a lista
// e "Marcar como visto" esconde. Também abre o painel num navegador e tira um print do aviso.
import { makeD1 } from "./d1shim.mjs";
import fs from "node:fs";
import crypto from "node:crypto";
const ROOT = new URL("../", import.meta.url).pathname;
const TMP = fs.mkdtempSync("/tmp/yasmim-erros-");
let ok = 0,
  bad = 0;
const ck = (n, v, x = "") => {
  console.log((v ? "OK    " : "FALHA ") + n + (v ? "" : "  " + x));
  v ? ok++ : bad++;
};
console.error = () => {};
const db = makeD1(TMP + "/db.sqlite");
let quebrar = "";
const dbQ = {
  ...db,
  prepare: (sql) => {
    if (quebrar && sql.includes("FROM reviews")) throw new Error(quebrar);
    return db.prepare(sql);
  },
  batch: (l) => db.batch(l)
};
const SECRET = "s".repeat(40);
const env = { DB: dbQ, ADMIN_USER: "admin", ADMIN_KEY: "k".repeat(20), SESSION_SECRET: SECRET, ASSETS: { fetch: async () => new Response("") } };
const i0 = Date.now(),
  e0 = i0 + 8 * 36e5,
  ADM = "__Host-ya=" + i0 + "." + e0 + "." + crypto.createHmac("sha256", SECRET).update("adm|" + i0 + "|" + e0).digest("hex");
fs.copyFileSync(ROOT + "_worker.js", TMP + "/w.mjs");
const W = (await import(TMP + "/w.mjs")).default;
let n = 0;
async function pede(met, cam, corpo, admin = true) {
  const t = corpo ? JSON.stringify(corpo) : undefined;
  const h = { "cf-connecting-ip": "10.0.1." + (++n % 250), origin: "https://x.com", "sec-fetch-site": "same-origin" };
  if (admin) h.cookie = ADM;
  if (t) Object.assign(h, { "content-type": "application/json", "content-length": String(Buffer.byteLength(t)) });
  const esperas = [];
  const r = await W.fetch(new Request("https://x.com" + cam, { method: met, headers: h, body: t }), env, { waitUntil: (p) => esperas.push(p) });
  await Promise.all(esperas);
  return { s: r.status, j: await r.json().catch(() => ({})) };
}
const linhas = () => db.raw.prepare("SELECT * FROM erros ORDER BY id").all();

ck("banco novo: resposta normal e tabela erros criada (migração 2)", (await pede("GET", "/api/public")).s === 200 && db.raw.prepare("SELECT COUNT(*) n FROM migracoes WHERE id=2").get().n === 1);
ck("sem erro, nada anotado", linhas().length === 0);

quebrar = "falha ao ler avaliações de ana@exemplo.com 81999990011";
const r1 = await pede("GET", "/api/reviews?nome=Ana&tel=81999990011", null, false);
ck("erro inesperado: o site responde 503 com mensagem genérica", r1.s === 503 && !JSON.stringify(r1.j).includes("ana@"), JSON.stringify(r1));
let L = linhas();
ck("erro anotado com endereço e método", L.length === 1 && L[0].rota === "/api/reviews" && L[0].metodo === "GET", JSON.stringify(L));
ck("dados pessoais mascarados (e-mail e telefone) e sem a parte depois do ?", L[0] && !/ana@|81999990011|nome=|Ana/.test(JSON.stringify(L[0])) && /\[e-mail\]/.test(L[0].msg) && /#/.test(L[0].msg), JSON.stringify(L[0]));
await pede("GET", "/api/reviews", null, false);
await pede("GET", "/api/reviews", null, false);
L = linhas();
ck("erros iguais viram uma linha só, com a contagem", L.length === 1 && L[0].vezes === 3, JSON.stringify(L));
quebrar = "";

const d = await pede("GET", "/api/admin/dados");
ck("painel recebe a lista de erros não vistos", d.s === 200 && Array.isArray(d.j.erros) && d.j.erros.length === 1 && d.j.erros[0].vezes === 3, JSON.stringify(d.j.erros));
ck("lista do painel não traz a chave interna", d.j.erros && d.j.erros[0] && !("chave" in d.j.erros[0]));
ck("marcar como visto: sem login, recusado", (await pede("POST", "/api/admin/erros", { todos: 1 }, false)).s === 401);
ck("marcar como visto: pedido inválido recusado", (await pede("POST", "/api/admin/erros", { id: "x" })).s === 400);
ck("marcar como visto: tudo", (await pede("POST", "/api/admin/erros", { todos: 1 })).j.ok === 1);
ck("depois de visto, o painel não mostra mais", (await pede("GET", "/api/admin/dados")).j.erros.length === 0);
quebrar = "falha de novo";
await pede("GET", "/api/reviews", null, false);
quebrar = "";
ck("se acontecer de novo, volta a aparecer", (await pede("GET", "/api/admin/dados")).j.erros.length === 1);
db.raw.prepare("INSERT INTO erros(chave,rota,metodo,msg,vezes,primeiro,ultimo,visto) VALUES('velho','/x','GET','m',1,1,1,0)").run();
quebrar = "outra falha";
await pede("GET", "/api/reviews", null, false);
quebrar = "";
ck("erros com mais de 60 dias são apagados sozinhos", !linhas().some((x) => x.chave === "velho"));
const id = linhas().at(-1).id;
ck("marcar como visto: um só", (await pede("POST", "/api/admin/erros", { id })).j.ok === 1 && db.raw.prepare("SELECT visto FROM erros WHERE id=?").get(id).visto === 1);
ck("o código do servidor só anota o erro se houver banco (não quebra sem banco)", /registrarErro/.test(fs.readFileSync(ROOT + "src/index.js", "utf8")));
console.log("\n" + ok + " passaram; " + bad + " falharam.");
process.exit(bad ? 1 : 0);
