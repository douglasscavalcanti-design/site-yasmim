// V48: registro numerado de mudanças do banco (tabela "migracoes").
// Confere: banco novo, banco antigo (sem registro), reinício sem refazer tudo, e a correção da cobrança duplicada.
import { makeD1 } from "./d1shim.mjs";
import fs from "node:fs";
import crypto from "node:crypto";
const ROOT = new URL("../", import.meta.url).pathname;
const TMP = fs.mkdtempSync("/tmp/yasmim-migr-");
let ok = 0,
  bad = 0;
const ck = (n, v, x = "") => {
  console.log((v ? "OK    " : "FALHA ") + n + (v ? "" : "  " + x));
  v ? ok++ : bad++;
};
console.error = () => {};
const db = makeD1(TMP + "/db.sqlite");
const comandos = [];
const dbContado = { ...db, prepare: (sql) => (comandos.push(sql), db.prepare(sql)), batch: (l) => db.batch(l) };
const SECRET = "s".repeat(40);
const env = { DB: dbContado, ADMIN_USER: "admin", ADMIN_KEY: "k".repeat(20), SESSION_SECRET: SECRET, ASSETS: { fetch: async () => new Response("") } };
const i0 = Date.now(),
  e0 = i0 + 8 * 36e5,
  ADM = "__Host-ya=" + i0 + "." + e0 + "." + crypto.createHmac("sha256", SECRET).update("adm|" + i0 + "|" + e0).digest("hex");
let n = 0;
// Cada "início" do servidor é uma cópia nova do módulo (como um isolate novo no Cloudflare).
async function iniciar() {
  fs.copyFileSync(ROOT + "_worker.js", TMP + "/w" + ++n + ".mjs");
  return (await import(TMP + "/w" + n + ".mjs")).default;
}
async function pede(W, met, cam, corpo) {
  const t = corpo ? JSON.stringify(corpo) : undefined;
  const h = { "cf-connecting-ip": "10.0.0." + (n % 250), origin: "https://x.com", "sec-fetch-site": "same-origin", cookie: ADM };
  if (t) Object.assign(h, { "content-type": "application/json", "content-length": String(Buffer.byteLength(t)) });
  const r = await W.fetch(new Request("https://x.com" + cam, { method: met, headers: h, body: t }), env, { waitUntil() {} });
  return { s: r.status, j: await r.json().catch(() => ({})) };
}
const tabelas = () => db.raw.prepare("SELECT name FROM sqlite_master WHERE type='table'").all().map((r) => r.name);
const contagens = () => Object.fromEntries(tabelas().filter((t) => t !== "migracoes").map((t) => [t, db.raw.prepare('SELECT COUNT(*) n FROM "' + t + '"').get().n]));

// 1) banco novo
let W = await iniciar();
ck("banco novo: primeira resposta normal", (await pede(W, "GET", "/api/public")).s === 200);
const reg = db.raw.prepare("SELECT id,nome FROM migracoes").all();
ck("banco novo: todas as migrações anotadas em ordem (1, 2...)", reg.length >= 2 && reg.every((r, i) => r.id === i + 1), JSON.stringify(reg));
ck("banco novo: tabelas principais criadas", ["leads", "pacientes", "lancamentos", "pacotes", "sessoes", "config"].every((t) => tabelas().includes(t)));
ck("banco novo: coluna acrescentada depois existe (reviews.paciente_id)", db.raw.prepare("PRAGMA table_info(reviews)").all().some((c) => c.name === "paciente_id"));

// 2) reinício: não refaz as mudanças
comandos.length = 0;
W = await iniciar();
await pede(W, "GET", "/api/public");
const estrutura = comandos.filter((s) => /^\s*(CREATE|ALTER|INSERT OR IGNORE INTO lancamentos|UPDATE leads SET valor)/i.test(s));
ck("reinício: só confere o registro (1 comando de estrutura, antes eram mais de 70)", estrutura.length === 1, JSON.stringify(estrutura).slice(0, 300));

// 3) atendimento avulso concluído + reinício: sem cobrança duplicada (erro corrigido na V48)
const dia = new Date(Date.now() + 3 * 864e5).toISOString().slice(0, 10);
await pede(W, "POST", "/api/admin/paciente", { nome: "Teste Avulso", whatsapp: "5581990001111", endereco: "R", bairro: "B" });
db.raw.prepare("INSERT INTO leads(criado,nome,whatsapp,endereco,bairro,servico,status,hdia,hhora,valor) VALUES(?,?,?,?,?,?,?,?,?,?)").run(Date.now(), "Teste Avulso", "81990001111", "R", "B", "Massagem relaxante + Ventosaterapia", "Novo", dia, "14:00", 60);
const L = db.raw.prepare("SELECT id FROM leads").get().id;
await pede(W, "POST", "/api/admin/lead", { id: L, status: "Agendado", agendado: dia + "T14:00", notas: "", deslocamento: "15" });
await pede(W, "POST", "/api/admin/lead", { id: L, status: "Concluído" });
ck("(preparo) atendimento concluído gerou a sessão", db.raw.prepare("SELECT COUNT(*) n FROM sessoes WHERE lead_id=?").get(L).n === 1);
const cobr = () => db.raw.prepare("SELECT referencia FROM lancamentos ORDER BY id").all().map((r) => r.referencia);
const antes = cobr();
W = await iniciar();
await pede(W, "GET", "/api/public");
ck("reinício depois de concluir: nenhuma cobrança nova", JSON.stringify(cobr()) === JSON.stringify(antes), JSON.stringify(cobr()));

// 4) banco antigo (de antes da V48, sem a tabela de registro): aplica tudo de novo sem estragar nada
db.raw.prepare("INSERT INTO sessoes(paciente_id,pacote_id,data,servico,valor,pago,criado) VALUES(1,NULL,?,?,50,1,?)").run("2026-01-10", "Massagem relaxante + Ventosaterapia", Date.now());
const SANT = db.raw.prepare("SELECT MAX(id) id FROM sessoes").get().id;
db.raw.exec("DROP TABLE migracoes");
const c0 = contagens();
W = await iniciar();
ck("banco antigo: responde normalmente", (await pede(W, "GET", "/api/public")).s === 200);
ck("banco antigo: registro criado com a migração 1", db.raw.prepare("SELECT COUNT(*) n FROM migracoes WHERE id=1").get().n === 1);
const c1 = contagens();
const mud = Object.keys(c1).filter((t) => c1[t] !== c0[t] && !["rate_events", "visitas"].includes(t));
ck("banco antigo: nada foi apagado", Object.keys(c0).every((t) => c1[t] >= c0[t]));
ck("banco antigo: só a sessão antiga ganhou cobrança (lançamentos +1)", JSON.stringify(mud) === '["lancamentos"]' && c1.lancamentos === c0.lancamentos + 1, JSON.stringify(mud));
ck("sessão antiga sem pedido continua sendo levada ao financeiro", db.raw.prepare("SELECT COUNT(*) n FROM lancamentos WHERE referencia=? AND origem='migracao'").get("sessao:" + SANT).n === 1);
ck("sessão do pedido concluído continua sem cobrança duplicada", db.raw.prepare("SELECT COUNT(*) n FROM lancamentos l JOIN sessoes s ON l.referencia='sessao:'||s.id WHERE s.lead_id IS NOT NULL").get().n === 0);

// 5) regra para quem mexer depois
const SRC = fs.readFileSync(ROOT + "src/banco.js", "utf8");
const ids = [...SRC.matchAll(/^\s{4}id:\s*(\d+),/gm)].map((m) => Number(m[1]));
ck("migrações numeradas em sequência (1, 2, 3...)", ids.length > 0 && ids.every((v, i) => v === i + 1), JSON.stringify(ids));
ck("nenhuma migração apaga ou renomeia (DROP, DELETE, RENAME)", !/\b(DROP\s+(TABLE|COLUMN|INDEX)|DELETE\s+FROM|RENAME\s+(TO|COLUMN))\b/i.test(SRC.slice(SRC.indexOf("const MIGRACOES"))));

console.log("\n" + ok + " passaram; " + bad + " falharam.");
process.exit(bad ? 1 : 0);
