import { makeD1 } from "./d1shim.mjs";
import fs from "node:fs";

const ROOT = new URL("../", import.meta.url).pathname;
const SRC = fs.readFileSync(ROOT + "_worker.js", "utf8");
// O Worker é ES module e o projeto não tem package.json: copiamos para .mjs temporário.
const TMP = fs.mkdtempSync("/tmp/yasmim-");
fs.copyFileSync(ROOT + "_worker.js", TMP + "/worker.mjs");
const worker = (await import(TMP + "/worker.mjs")).default;
const ORIGIN = "https://yasmim.test";
const SECRET = "s".repeat(40);
const ADMIN_KEY = "k".repeat(20);
const DBFILE = TMP + "/teste.db";
const db = makeD1(DBFILE);
const env = { DB: db, ADMIN_USER: "admin", ADMIN_KEY, SESSION_SECRET: SECRET,
  ASSETS: { fetch: async () => new Response("nf", { status: 404 }) } };

let ipSeq = 0;
const enc = new TextEncoder();
async function hmacHex(key, msg) {
  const k = await crypto.subtle.importKey("raw", enc.encode(key), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return [...new Uint8Array(await crypto.subtle.sign("HMAC", k, enc.encode(msg)))].map(x => x.toString(16).padStart(2, "0")).join("");
}
// Cookie de admin idêntico ao que o Worker emite (emitir/autorizado)
async function adminCookie() {
  const i = Date.now(), e = i + 8 * 3600e3;
  return "__Host-ya=" + i + "." + e + "." + await hmacHex(SECRET, "adm|" + i + "|" + e);
}
const ADM = await adminCookie();

async function call(method, path, { body, cookie, origin = ORIGIN, ip, admin = false, headers = {} } = {}) {
  const h = { "cf-connecting-ip": ip || ("10.0.0." + (++ipSeq)), ...headers };
  if (body !== undefined) { h["content-type"] = "application/json"; h["origin"] = origin; h["sec-fetch-site"] = origin === ORIGIN ? "same-origin" : "cross-site"; }
  if (cookie) h["cookie"] = cookie;
  if (admin) h["cookie"] = ADM;
  const req = new Request(ORIGIN + path, { method, headers: h, body: body !== undefined ? JSON.stringify(body) : undefined });
  const r = await worker.fetch(req, env, { waitUntil() {} });
  const text = await r.text();
  let json = null; try { json = JSON.parse(text); } catch {}
  const sc = r.headers.get("set-cookie") || "";
  const m = sc.match(/__Host-yp=([a-f0-9]{64})/);
  return { status: r.status, json, text, pcookie: m ? "__Host-yp=" + m[1] : null };
}
const tokenOf = url => url.split("ativar=")[1];

let pass = 0, fail = 0;
const results = [];
function check(name, cond, extra = "") {
  if (cond) pass++; else fail++;
  results.push((cond ? "  OK  " : "  FALHA ") + name + (cond ? "" : "  -> " + extra));
}
const q = (sql, ...a) => db.raw.prepare(sql).get(...a);
const qa = (sql, ...a) => db.raw.prepare(sql).all(...a);

// ---------- 0. ambiente
check("PBKDF2 em 100.000 iterações (limite do Workers)", /iterations:\s*(100000|1e5)\b/.test(SRC) && !/iterations:\s*(210000|21e4)\b/.test(SRC));

// ---------- 1. cenário base: paciente com conta ativa
const p1 = await call("POST", "/api/admin/paciente", { admin: true, body: { nome: "Maria Teste", whatsapp: "5581999990001", endereco: "Rua A, 10", bairro: "Boa Viagem", obs: "NOTA INTERNA SECRETA" } });
const id1 = p1.json.id;
check("admin cadastra paciente", p1.status === 200 && id1 > 0, JSON.stringify(p1.json));
check("tabela portal_eventos criada", !!q("SELECT name FROM sqlite_master WHERE name='portal_eventos'"));
check("índice portal_eventos(paciente_id) criado", !!q("SELECT name FROM sqlite_master WHERE name='idx_portal_eventos_pac'"));

const inv1 = await call("POST", "/api/admin/convite", { admin: true, body: { paciente_id: id1 } });
check("convite inicial gerado", inv1.status === 200 && /\/paciente\?ativar=[a-f0-9]{64}$/.test(inv1.json.url), JSON.stringify(inv1));
const tokInicial = tokenOf(inv1.json.url);

const at1 = await call("POST", "/api/paciente/ativar", { body: { token: tokInicial, senha: "SenhaAntiga#2026" } });
check("ativação do convite inicial cria sessão", at1.status === 200 && !!at1.pcookie);
const oldCookie = at1.pcookie;

const dados1 = await call("GET", "/api/paciente/dados", { cookie: oldCookie });
check("paciente acessa seus dados", dados1.status === 200 && dados1.json.paciente.nome === "Maria Teste");
check("dados do paciente não trazem a nota interna", !/NOTA INTERNA SECRETA/.test(dados1.text));

const login1 = await call("POST", "/api/paciente/login", { body: { whatsapp: "81999990001", senha: "SenhaAntiga#2026" } });
check("login sem o 55 funciona com senha antiga", login1.status === 200);

const conv409 = await call("POST", "/api/admin/convite", { admin: true, body: { paciente_id: id1 } });
check("convite comum é recusado quando já há senha (409)", conv409.status === 409 && conv409.json.erro === "conta_ja_ativa");

const dadosAdm1 = await call("GET", "/api/admin/dados", { admin: true });
check("painel recebe lista de pacientes com senha (sem hash)", Array.isArray(dadosAdm1.json.contas) && dadosAdm1.json.contas.includes(id1) && !/senha_hash|salt/.test(dadosAdm1.text));

// dados de sessões/pacote para provar que a redefinição não apaga histórico
db.raw.prepare("INSERT INTO pacotes(paciente_id,criado,nome,total,valor,ativo) VALUES(?,?,?,?,?,1)").run(id1, Date.now(), "Pacote 5", 5, 500);
const pac = q("SELECT id FROM pacotes WHERE paciente_id=?", id1).id;
db.raw.prepare("INSERT INTO sessoes(paciente_id,pacote_id,data,servico,valor,pago,criado) VALUES(?,?,?,?,?,1,?)").run(id1, pac, "2026-12-01", "Massagem", 100, Date.now());
const cont = () => ({ pac: q("SELECT COUNT(*) n FROM pacotes WHERE paciente_id=?", id1).n, ses: q("SELECT COUNT(*) n FROM sessoes WHERE paciente_id=?", id1).n, pa: q("SELECT COUNT(*) n FROM pacientes WHERE id=?", id1).n });
const antes = cont();

// ---------- 2. redefinição de senha
const rs = await call("POST", "/api/admin/redefinir-senha", { admin: true, body: { paciente_id: id1 } });
check("redefinição responde 200 com novo link", rs.status === 200 && /\/paciente\?ativar=[a-f0-9]{64}$/.test(rs.json.url), JSON.stringify(rs.json));
check("redefinição informa que havia senha", rs.json.redefinido === true);
const tokReset1 = rs.json.url ? tokenOf(rs.json.url) : "";
check("redefinição: senha antiga deixa de existir (portal_contas)", !q("SELECT 1 x FROM portal_contas WHERE paciente_id=?", id1));
check("redefinição: sessões abertas são encerradas", !q("SELECT 1 x FROM portal_sessoes WHERE paciente_id=?", id1));
const dadosAposReset = await call("GET", "/api/paciente/dados", { cookie: oldCookie });
check("cookie antigo não acessa mais a área", dadosAposReset.status === 401);
const loginOld = await call("POST", "/api/paciente/login", { body: { whatsapp: "5581999990001", senha: "SenhaAntiga#2026" } });
check("login com senha antiga é recusado após redefinição", loginOld.status === 401 && loginOld.json.erro === "credenciais_invalidas");
check("redefinição não apaga pacotes, sessões nem cadastro", JSON.stringify(cont()) === JSON.stringify(antes), JSON.stringify([antes, cont()]));
check("redefinição registra auditoria", !!q("SELECT 1 x FROM portal_eventos WHERE paciente_id=? AND acao='redefinicao_senha'", id1));
const convitesValidos = q("SELECT COUNT(*) n FROM portal_convites WHERE paciente_id=? AND usado=0 AND expira>?", id1, Date.now()).n;
check("exatamente um convite válido após redefinição", convitesValidos === 1, String(convitesValidos));

const ativaAntigo = await call("POST", "/api/paciente/ativar", { body: { token: tokInicial, senha: "OutraSenha#2026" } });
check("convite antigo (já usado) não reativa", ativaAntigo.status === 400);

// ---------- 3. convite pendente é cancelado por uma nova redefinição
const rs2 = await call("POST", "/api/admin/redefinir-senha", { admin: true, body: { paciente_id: id1 } });
const tokReset2 = tokenOf(rs2.json.url);
const ativaPendente = await call("POST", "/api/paciente/ativar", { body: { token: tokReset1, senha: "NovaSenha#2026" } });
check("convite da redefinição anterior foi cancelado", ativaPendente.status === 400, JSON.stringify(ativaPendente.json));

// ---------- 4. ativação do novo convite
const ativaNovo = await call("POST", "/api/paciente/ativar", { body: { token: tokReset2, senha: "NovaSenha#2026" } });
check("novo convite ativa nova senha", ativaNovo.status === 200 && !!ativaNovo.pcookie);
const reuso = await call("POST", "/api/paciente/ativar", { body: { token: tokReset2, senha: "TerceiraSenha#2026" } });
check("convite é de uso único", reuso.status === 400);
const loginNovo = await call("POST", "/api/paciente/login", { body: { whatsapp: "5581999990001", senha: "NovaSenha#2026" } });
check("login com a nova senha funciona", loginNovo.status === 200);
const loginAntigoDepois = await call("POST", "/api/paciente/login", { body: { whatsapp: "5581999990001", senha: "SenhaAntiga#2026" } });
check("senha antiga segue inválida depois da nova ativação", loginAntigoDepois.status === 401);
const dadosNovos = await call("GET", "/api/paciente/dados", { cookie: ativaNovo.pcookie });
check("histórico preservado após redefinição", dadosNovos.status === 200 && dadosNovos.json.sessoes.length === 1 && dadosNovos.json.pacotes.length === 1);

// ---------- 5. redefinir de novo (já com senha) e convite expirado
const rs3 = await call("POST", "/api/admin/redefinir-senha", { admin: true, body: { paciente_id: id1 } });
db.raw.prepare("UPDATE portal_convites SET expira=? WHERE token_hash=?").run(Date.now() - 1000, (await sha256Hex(tokenOf(rs3.json.url))));
const expirado = await call("POST", "/api/paciente/ativar", { body: { token: tokenOf(rs3.json.url), senha: "QuartaSenha#2026" } });
check("convite de redefinição expirado é recusado", expirado.status === 400);
async function sha256Hex(s) { return [...new Uint8Array(await crypto.subtle.digest("SHA-256", enc.encode(s)))].map(x => x.toString(16).padStart(2, "0")).join(""); }

// ---------- 6. paciente sem conta: redefinição vira convite novo
const p2 = await call("POST", "/api/admin/paciente", { admin: true, body: { nome: "Ana Sem Senha", whatsapp: "81999990002" } });
const id2 = p2.json.id;
const rsNovo = await call("POST", "/api/admin/redefinir-senha", { admin: true, body: { paciente_id: id2 } });
check("paciente sem senha recebe convite pela redefinição", rsNovo.status === 200 && rsNovo.json.redefinido === false);
check("auditoria registra 'novo_convite' nesse caso", !!q("SELECT 1 x FROM portal_eventos WHERE paciente_id=? AND acao='novo_convite'", id2));
const at2 = await call("POST", "/api/paciente/ativar", { body: { token: tokenOf(rsNovo.json.url), senha: "AnaSenha#2026" } });
check("paciente sem senha ativa com o convite", at2.status === 200);

// ---------- 7. segurança da rota
const semAdmin = await call("POST", "/api/admin/redefinir-senha", { body: { paciente_id: id1 } });
check("redefinição exige sessão de admin (401)", semAdmin.status === 401);
const cross = await call("POST", "/api/admin/redefinir-senha", { admin: true, origin: "https://evil.test", body: { paciente_id: id1 } });
check("redefinição bloqueia origem cruzada (403)", cross.status === 403);
const metodo = await call("GET", "/api/admin/redefinir-senha", { admin: true });
check("redefinição só aceita POST (405)", metodo.status === 405);
const ruim = await call("POST", "/api/admin/redefinir-senha", { admin: true, body: { paciente_id: "abc" } });
check("id inválido é recusado (400)", ruim.status === 400);
const inexistente = await call("POST", "/api/admin/redefinir-senha", { admin: true, body: { paciente_id: 999999 } });
check("paciente inexistente é recusado (404)", inexistente.status === 404);
check("falhas de redefinição não criam convite", !q("SELECT 1 x FROM portal_eventos WHERE paciente_id=999999"));

// ---------- 8. corrida: dois clientes ativam o mesmo convite de redefinição
const rsR = await call("POST", "/api/admin/redefinir-senha", { admin: true, body: { paciente_id: id1 } });
const tRace = tokenOf(rsR.json.url);
const [ra, rb] = await Promise.all([
  call("POST", "/api/paciente/ativar", { body: { token: tRace, senha: "CorridaSenha#1" } }),
  call("POST", "/api/paciente/ativar", { body: { token: tRace, senha: "CorridaSenha#2" } }),
]);
check("ativação simultânea: exatamente um vencedor", [ra.status, rb.status].sort().join() === "200,400", `${ra.status},${rb.status}`);

// ---------- 9. limite por conta mesmo trocando de IP
const rsL = await call("POST", "/api/admin/redefinir-senha", { admin: true, body: { paciente_id: id1 } });
const tL = tokenOf(rsL.json.url);
await call("POST", "/api/paciente/ativar", { body: { token: tL, senha: "LimiteSenha#1" } });
let bloqueado = false;
for (let i = 0; i < 10; i++) {
  await call("POST", "/api/paciente/login", { ip: "192.168." + i + ".1", body: { whatsapp: "5581999990001", senha: "errada" + i } });
}
const certaBloqueada = await call("POST", "/api/paciente/login", { ip: "203.0.113.9", body: { whatsapp: "5581999990001", senha: "LimiteSenha#1" } });
check("10 falhas por hora bloqueiam a conta mesmo trocando de IP", certaBloqueada.status === 429);

// ---------- 10. WhatsApp duplicado: cada senha entra na própria conta; ambiguidade nunca autentica
const p3 = await call("POST", "/api/admin/paciente", { admin: true, body: { nome: "Dup Com 55", whatsapp: "5581988880003" } });
// O painel não cria mais ficha duplicada (com/sem 55); simula uma duplicata antiga gravada direto no banco.
const p4dup = await call("POST", "/api/admin/paciente", { admin: true, body: { nome: "Dup Sem 55", whatsapp: "81988880003" } });
check("painel não cria segunda ficha para o mesmo número com/sem 55", p4dup.json.id === p3.json.id);
const p4 = { json: { id: Number(db.raw.prepare("INSERT INTO pacientes(criado,nome,whatsapp) VALUES(?,?,?)").run(Date.now(), "Dup Sem 55", "81988880003").lastInsertRowid) } };
const ia = await call("POST", "/api/admin/convite", { admin: true, body: { paciente_id: p3.json.id } });
const ib = await call("POST", "/api/admin/convite", { admin: true, body: { paciente_id: p4.json.id } });
await call("POST", "/api/paciente/ativar", { body: { token: tokenOf(ia.json.url), senha: "MesmaSenha#99" } });
await call("POST", "/api/paciente/ativar", { body: { token: tokenOf(ib.json.url), senha: "MesmaSenha#99" } });
const amb = await call("POST", "/api/paciente/login", { body: { whatsapp: "81988880003", senha: "MesmaSenha#99" } });
check("mesma senha em duas contas com o mesmo número: ambiguidade não autentica", amb.status === 401);

// ---------- 11. limpeza automática de auditoria antiga (a cada 100 chamadas de rate)
db.raw.prepare("INSERT INTO portal_eventos(paciente_id,acao,criado) VALUES(?,?,?)").run(id1, "antigo", Date.now() - 400 * 864e5);
for (let i = 0; i < 101; i++) await call("POST", "/api/track", { ip: "172.16.0." + (i % 200), body: { uid: "abcdefgh" + i, tipo: "visit" } });
check("auditoria com mais de 12 meses é apagada na limpeza", !q("SELECT 1 x FROM portal_eventos WHERE acao='antigo'"));
check("auditoria recente é mantida", !!q("SELECT 1 x FROM portal_eventos WHERE paciente_id=? AND acao='redefinicao_senha'", id1));

// ---------- resultado
console.log(results.join("\n"));
console.log(`\nTotal: ${pass + fail} checagens — ${pass} passaram, ${fail} falharam`);
fs.rmSync(TMP, { recursive: true, force: true });
process.exit(fail ? 1 : 0);
