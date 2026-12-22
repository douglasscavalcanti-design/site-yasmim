// "Contrato" do servidor (_worker.js): faz uma sequência fixa de pedidos com relógio e sorteios
// controlados, e compara TODAS as respostas da API (situação, cabeçalhos, conteúdo) e o banco no fim
// com a gravação em testes/contrato.json. Serve para provar que uma reorganização do código não mudou nada.
//
// Uso: node testes/contrato.mjs            (compara com a gravação)
//      node testes/contrato.mjs --gravar   (grava de novo — só quando a mudança de comportamento é de propósito)
import { makeD1 } from "./d1shim.mjs";
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";

const ROOT = new URL("../", import.meta.url).pathname;
const GRAVACAO = new URL("./contrato.json", import.meta.url).pathname;
const gravar = process.argv.includes("--gravar");

// ---------- relógio e sorteios controlados (iguais em toda execução) ----------
let AGORA = Date.UTC(2026, 11, 21, 15, 0, 0); // 21/12/2026 12:00 no Recife
const RealDate = Date;
class DataFixa extends RealDate {
  constructor(...a) {
    if (a.length) super(...a);
    else super(AGORA);
  }
  static now() {
    return AGORA;
  }
}
globalThis.Date = DataFixa;
let semente = 12345;
const sorteio = () => {
  semente = (semente + 0x6d2b79f5) | 0;
  let t = Math.imul(semente ^ (semente >>> 15), 1 | semente);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
Math.random = sorteio;
globalThis.crypto.getRandomValues = (arr) => {
  const b = new Uint8Array(arr.buffer, arr.byteOffset, arr.byteLength);
  for (let i = 0; i < b.length; i++) b[i] = Math.floor(sorteio() * 256);
  return arr;
};
globalThis.crypto.randomUUID = () => {
  const h = [...Array(32)].map(() => Math.floor(sorteio() * 16).toString(16)).join("");
  return h.slice(0, 8) + "-" + h.slice(8, 12) + "-4" + h.slice(13, 16) + "-a" + h.slice(17, 20) + "-" + h.slice(20, 32);
};
const realFetch = globalThis.fetch;
globalThis.fetch = async (u, o) =>
  String(u).includes("siteverify")
    ? new Response(JSON.stringify({ success: true, hostname: "yasmimaraujointegrativa.com.br" }), { status: 200 })
    : new Response("{}", { status: 201 });
console.error = () => {}; // o servidor registra erros esperados (pedidos inválidos de propósito)

// ---------- servidor + banco simulado ----------
const TMP = fs.mkdtempSync("/tmp/yasmim-contrato-");
fs.copyFileSync(ROOT + "_worker.js", TMP + "/worker.mjs");
const worker = (await import(TMP + "/worker.mjs")).default;
const db = makeD1(TMP + "/db.sqlite");
const SECRET = "s".repeat(40);
const env = {
  DB: db,
  ADMIN_USER: "admin",
  ADMIN_KEY: "k".repeat(20),
  SESSION_SECRET: SECRET,
  TURNSTILE_SECRET: "x",
  TURNSTILE_SITEKEY: "y",
  LEMBRETES_TOKEN: "t".repeat(32),
  ASSETS: {
    fetch: async (r) => {
      let p = new URL(r.url).pathname;
      if (p === "/") p = "/index.html";
      if (p === "/admin") p = "/admin.html";
      if (p === "/paciente") p = "/paciente.html";
      const f = ROOT + p.slice(1);
      if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) return new Response("nf", { status: 404 });
      return new Response("arquivo " + p, { headers: { "content-type": "text/plain" } });
    }
  }
};
const hmac = (k, m) => crypto.createHmac("sha256", k).update(m).digest("hex");
const i0 = AGORA,
  e0 = i0 + 8 * 3600000;
const ADM = "__Host-ya=" + i0 + "." + e0 + "." + hmac(SECRET, "adm|" + i0 + "|" + e0);
let PC = "";
const registro = [];
let ip = 0;
async function pede(metodo, caminho, corpo, op = {}) {
  AGORA += 1000;
  const h = new Headers({ "cf-connecting-ip": "10.9." + Math.floor(++ip / 200) + "." + (ip % 200) });
  if (corpo !== undefined) h.set("content-type", "application/json");
  if (caminho.startsWith("/api/admin/") && !op.semLogin) h.set("cookie", ADM);
  if (caminho.startsWith("/api/paciente/") && PC) h.set("cookie", PC);
  if (metodo !== "GET") {
    h.set("origin", "https://yasmimaraujointegrativa.com.br");
    h.set("sec-fetch-site", "same-origin");
  }
  const txt = corpo === undefined ? undefined : typeof corpo === "string" ? corpo : JSON.stringify(corpo);
  if (txt !== undefined) h.set("content-length", String(Buffer.byteLength(txt)));
  for (const [k, v] of Object.entries(op.cab || {})) h.set(k, v);
  const pend = [];
  const r = await worker.fetch(
    new Request("https://yasmimaraujointegrativa.com.br" + caminho, {
      method: metodo,
      headers: h,
      body: txt
    }),
    env,
    { waitUntil: (x) => pend.push(x) }
  );
  await Promise.allSettled(pend);
  const buf = Buffer.from(await r.arrayBuffer());
  const tipo = r.headers.get("content-type") || "";
  const texto = /json|text|calendar/.test(tipo) ? buf.toString("utf8") : "sha256:" + crypto.createHash("sha256").update(buf).digest("hex");
  let json = null;
  try {
    json = JSON.parse(texto);
  } catch {}
  registro.push({ pedido: metodo + " " + caminho, situacao: r.status, cabecalhos: [...r.headers].sort(), corpo: texto });
  return { s: r.status, j: json || {}, c: r.headers.get("set-cookie") || "" };
}

// ---------- preparo: horários abertos ----------
const dia = (n) => new RealDate(Date.UTC(2026, 11, 21) + n * 864e5).toISOString().slice(0, 10);
await pede("GET", "/api/public");
for (let n = 2; n <= 8; n++)
  for (const hh of ["09:00", "14:00", "16:30"])
    db.raw.prepare("INSERT OR IGNORE INTO horarios(dia,hora,criado) VALUES(?,?,?)").run(dia(n), hh, AGORA);

// ---------- páginas e proteção de arquivos ----------
for (const p of ["/", "/admin", "/paciente", "/massagem-relaxante-recife", "/robots.txt", "/llms.txt", "/sitemap.xml", "/favicon.ico", "/CLAUDE.md", "/docs/README.md", "/testes/test.mjs", "/package.json", "/.git/config", "/%2e%2e/_worker.js", "/LEIA-ME-V30-PACOTES.txt", "/nao-existe"])
  await pede("GET", p);
await pede("GET", "/admin", undefined, { cab: { host: "yasmim-araujo.pages.dev" } });

// ---------- API pública ----------
await pede("GET", "/api/public");
await pede("GET", "/api/agenda?mes=2026-12");
await pede("GET", "/api/agenda?mes=2027-01");
await pede("GET", "/api/agenda?mes=2026-12&pessoas=2");
await pede("GET", "/api/agenda?mes=lixo");
await pede("POST", "/api/track", { p: "/", ref: "", origem: "instagram" });
await pede("GET", "/api/reviews");
await pede("POST", "/api/reviews", { nota: 5, nome: "Renata Teste", atendimento: "Massagem relaxante + Ventosaterapia", comentario: "Comentário fictício", consent: true, cf: "tok" });
await pede("POST", "/api/reviews", { nota: 9 });
const lead = { nome: "Paula Teste", whatsapp: "81990001111", endereco: "Rua Fictícia, 1", bairro: "Bairro Teste", servico: "Massagem relaxante + Ventosaterapia", consent: true, cf: "tok" };
await pede("POST", "/api/lead", { ...lead, horario: dia(3) + "T14:00" });
await pede("POST", "/api/lead", { ...lead, horario: dia(3) + "T14:00" });
await pede("POST", "/api/lead", { ...lead, nome: "Outra Pessoa", whatsapp: "81990004444", horario: dia(3) + "T14:00" });
await pede("POST", "/api/lead", { ...lead, nome: "Pessoa Turno", whatsapp: "81990005555", turno: "Tarde" });
await pede("POST", "/api/lead", { ...lead, nome: "Pacote Site", whatsapp: "81990006666", horario: dia(4) + "T09:00", pacote: "relaxamento|equilibrio" });
await pede("POST", "/api/lead", { ...lead, nome: "Duas Pessoas", whatsapp: "81990007777", horario: dia(5) + "T09:00", pessoas: 2, pessoa2: "Acompanhante" });
await pede("POST", "/api/lead", { nome: "" });
await pede("POST", "/api/lead", "não é json");
await pede("POST", "/api/espera", { nome: "Espera Teste", whatsapp: "81990008888", servico: "Massagem relaxante + Ventosaterapia", turno: "Manhã", consent: true, cf: "tok" });
await pede("POST", "/api/contato", { nome: "Contato", whatsapp: "81990009999", mensagem: "Olá", consent: true, cf: "tok" });
await pede("GET", "/api/lembretes");
await pede("POST", "/api/lembretes", {}, { cab: { authorization: "Bearer " + "t".repeat(32) } });
await pede("PUT", "/api/public");
await pede("GET", "/api/nada");

// ---------- painel: login e proteção ----------
await pede("POST", "/api/admin/login", { usuario: "admin", senha: "errada", cf: "tok" }, { semLogin: true });
await pede("POST", "/api/admin/login", { usuario: "admin", senha: "k".repeat(20), cf: "tok" }, { semLogin: true });
await pede("GET", "/api/admin/dados", undefined, { semLogin: true });
await pede("POST", "/api/admin/paciente", { nome: "X" }, { cab: { origin: "https://malicioso.example" } });

// ---------- painel: rotina ----------
const P = await pede("POST", "/api/admin/paciente", { nome: "Ana Exemplo", whatsapp: "5581990002222", endereco: "Rua Fictícia, 2", bairro: "Bairro Teste" });
await pede("POST", "/api/admin/paciente", { nome: '=HYPERLINK("x")', whatsapp: "5581955550002", bairro: "Casa Forte" });
const PID = P.j.id;
let dados = (await pede("GET", "/api/admin/dados")).j;
const L = (dados.leads || []).find((l) => l.nome === "Paula Teste") || {};
await pede("POST", "/api/admin/lead", { id: L.id, status: "Agendado", agendado: dia(3) + "T14:00", notas: "", deslocamento: "15" });
await pede("POST", "/api/admin/lancamento", { criar: 1, paciente_id: PID, descricao: "Relaxamento Terapêutico", tipo: "avulso", servico: "Massagem relaxante + Ventosaterapia", valor: 60, sessoes: 1, pago: false, forma_pagamento: "" });
await pede("POST", "/api/admin/lancamento", { criar: 1, paciente_id: PID, descricao: "Deslocamento", tipo: "avulso", valor: 15.5, sessoes: 0 });
await pede("POST", "/api/admin/pacote", { paciente_id: PID, nome: "Equilíbrio", total: 8, valor: 440, servico: "Massagem relaxante + Ventosaterapia" });
dados = (await pede("GET", "/api/admin/dados")).j;
const K = (dados.pacotes || []).find((k) => Number(k.paciente_id) === Number(PID)) || {};
await pede("POST", "/api/admin/sessao", { paciente_id: PID, pacote_id: K.id, servico: "Massagem relaxante + Ventosaterapia", data: dia(-1) });
for (const l of dados.lancamentos || []) await pede("POST", "/api/admin/lancamento", { id: l.id, status: "pago", forma_pagamento: "Pix" });
await pede("POST", "/api/admin/sessao", { paciente_id: PID, pacote_id: K.id, servico: "Massagem relaxante + Ventosaterapia", data: dia(-1) });
await pede("POST", "/api/admin/lead", { id: L.id, status: "Concluído" });
for (const l of (dados.lancamentos || []).slice(0, 1)) await pede("POST", "/api/admin/lancamento", { id: l.id, status: "pendente" });
await pede("POST", "/api/admin/pix", { chave: "+5581999990000", nome: "Yasmim Araújo" });
await pede("POST", "/api/admin/pix", { chave: "x" });
await pede("POST", "/api/admin/google", { url: "https://g.page/r/EXEMPLO/review" });
await pede("POST", "/api/admin/agenda-celular", { gerar: 1 });
await pede("POST", "/api/admin/catalogo", { itens: [] });
await pede("POST", "/api/admin/horarios", { dia: dia(9), hora: "10:00", abrir: 1 });
await pede("POST", "/api/admin/ficha", { paciente_id: PID, alergias: "nenhuma" });
for (const r of ["indicacao", "beneficio", "msg", "espera", "review", "redefinir-senha", "copia", "arquivos", "comprovante"])
  await pede("POST", "/api/admin/" + r, { id: 999999 });
dados = (await pede("GET", "/api/admin/dados")).j;
for (const rv of dados.reviews || []) await pede("POST", "/api/admin/review", { id: rv.id, aprovada: 1 });
await pede("GET", "/api/reviews");
await pede("GET", "/api/admin/comprovante/999");

// ---------- Área do Paciente ----------
const inv = await pede("POST", "/api/admin/convite", { paciente_id: PID });
const tok = String((inv.j && inv.j.url) || "").split("ativar=")[1] || "";
await pede("POST", "/api/paciente/ativar", { token: "errado", senha: "SenhaTeste#2026x" });
const at = await pede("POST", "/api/paciente/ativar", { token: tok, senha: "SenhaTeste#2026x" });
PC = (at.c.match(/__Host-yp=[a-f0-9]{64}/) || [""])[0];
const pd = await pede("GET", "/api/paciente/dados");
await pede("GET", "/api/paciente/avisos");
await pede("POST", "/api/paciente/perfil", { endereco: "Rua Nova, 3", bairro: "Bairro Novo" });
await pede("POST", "/api/paciente/agendar", { servico: "Massagem relaxante + Ventosaterapia", horario: dia(6) + "T16:30" });
await pede("POST", "/api/paciente/espera", { servico: "Massagem relaxante + Ventosaterapia", turno: "Noite" });
await pede("POST", "/api/paciente/avaliacao", { nota: 5, comentario: "ok" });
await pede("POST", "/api/paciente/comprovante", { lancamento_id: 1 });
await pede("POST", "/api/paciente/pacote", { id: K.id, acao: "cancelar" });
for (const s of (pd.j && pd.j.solicitacoes) || []) await pede("POST", "/api/paciente/solicitacao", { id: s.id });
await pede("POST", "/api/paciente/senha", { atual: "SenhaTeste#2026x", nova: "OutraSenha#2027yy" });
await pede("POST", "/api/paciente/sair", {});
PC = "";
await pede("POST", "/api/paciente/login", { whatsapp: "81990002222", senha: "errada" });
await pede("POST", "/api/paciente/login", { whatsapp: "81990002222", senha: "OutraSenha#2027yy" });
await pede("GET", "/api/paciente/dados");
await pede("POST", "/api/admin/logout", {});

// ---------- arquivos de código e ferramentas nunca são públicos (V47) ----------
for (const p of ["/src/index.js", "/src/base/sessao.js", "/ferramentas/montar-worker.mjs", "/eslint.config.mjs", "/SRC/index.js", "/src/telas/montagem.json", "/tsconfig.json", "/src/telas/paciente/01-base.js"])
  await pede("GET", p);

// ---------- banco no fim ----------
const banco = {};
for (const { name } of db.raw.prepare("SELECT name FROM sqlite_master WHERE type='table' ORDER BY name").all())
  banco[name] = db.raw.prepare('SELECT * FROM "' + name + '" ORDER BY rowid').all();
const atual = { pedidos: registro, banco };

if (gravar) {
  fs.writeFileSync(GRAVACAO, JSON.stringify(atual, null, 1) + "\n");
  console.log("Gravado: " + registro.length + " pedidos e " + Object.keys(banco).length + " tabelas em testes/contrato.json");
  process.exit(0);
}
const antes = JSON.parse(fs.readFileSync(GRAVACAO, "utf8"));
const norm = (x) => JSON.parse(JSON.stringify(x));
let dif = 0;
const n = Math.max(antes.pedidos.length, registro.length);
for (let i = 0; i < n; i++) {
  const a = JSON.stringify(antes.pedidos[i]),
    b = JSON.stringify(norm(registro[i]));
  if (a !== b) {
    if (dif < 5) console.log("FALHA pedido " + (i + 1) + "\n  gravado: " + String(a).slice(0, 400) + "\n  agora:   " + String(b).slice(0, 400));
    dif++;
  }
}
for (const t of new Set([...Object.keys(antes.banco), ...Object.keys(banco)])) {
  if (JSON.stringify(antes.banco[t]) !== JSON.stringify(norm(banco[t]))) {
    console.log("FALHA tabela " + t + " ficou diferente");
    dif++;
  }
}
console.log((dif ? "" : "OK    ") + registro.length + " pedidos e " + Object.keys(banco).length + " tabelas conferidos; " + dif + " diferença(s).");
process.exit(dif ? 1 : 0);
