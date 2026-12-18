// V30 — Migração: um banco no formato da versão anterior (dados como os de hoje) passa a rodar com o código novo
// sem perder nada. Só adiciona colunas/tabelas. Dados fictícios.
// Uso: node testes/migracao-v30.mjs   (precisa do git para ler a versão anterior do _worker.js)
import { makeD1 } from './d1shim.mjs';
import fs from 'node:fs';
import { execSync } from 'node:child_process';
const ROOT = new URL('../', import.meta.url).pathname, TMP = fs.mkdtempSync('/tmp/yasmim-mig30-');
let antigo = '';
for (const ref of ['7a408dc', 'origin/main', 'main']) { try { antigo = execSync('git show ' + ref + ':_worker.js', { cwd: ROOT, stdio: ['ignore', 'pipe', 'ignore'] }).toString(); if (!antigo.includes('pacote_historico')) break; antigo = ''; } catch { antigo = ''; } }
if (!antigo) { console.log('Versão anterior do _worker.js indisponível (sem git). Teste ignorado.'); process.exit(0); }
fs.writeFileSync(TMP + '/antigo.mjs', antigo); fs.copyFileSync(ROOT + '_worker.js', TMP + '/novo.mjs');
const velho = (await import(TMP + '/antigo.mjs')).default, novo = (await import(TMP + '/novo.mjs')).default;
const ORIGIN = 'https://yasmim.test', SECRET = 'm'.repeat(40), db = makeD1(TMP + '/db.sqlite');
const env = { DB: db, ADMIN_USER: 'admin', ADMIN_KEY: 'k'.repeat(20), SESSION_SECRET: SECRET, TURNSTILE_SECRET: 'x', TURNSTILE_SITEKEY: 'y', ASSETS: { fetch: async () => new Response('nf', { status: 404 }) } };
globalThis.fetch = async () => new Response(JSON.stringify({ success: true, hostname: 'yasmim.test' }));
const enc = new TextEncoder();
const hm = async (k, m) => [...new Uint8Array(await crypto.subtle.sign('HMAC', await crypto.subtle.importKey('raw', enc.encode(k), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']), enc.encode(m)))].map(x => x.toString(16).padStart(2, '0')).join('');
const i = Date.now(), e = i + 3600000, ADM = '__Host-ya=' + i + '.' + e + '.' + await hm(SECRET, 'adm|' + i + '|' + e);
let seq = 0;
const call = async (w, method, path, { body, admin } = {}) => { const h = { 'cf-connecting-ip': '10.9.0.' + (++seq), origin: ORIGIN, 'sec-fetch-site': 'same-origin' }; if (body) h['content-type'] = 'application/json'; if (admin) h.cookie = ADM; const r = await w.fetch(new Request(ORIGIN + path, { method, headers: h, body: body ? JSON.stringify(body) : undefined }), env, { waitUntil() {} }); let j = {}; try { j = await r.json(); } catch {} return { status: r.status, json: j }; };
let pass = 0, fail = 0; const ck = (n, v, x = '') => { console.log((v ? 'OK    ' : 'FALHA ') + n + (v ? '' : '  ' + x)); v ? pass++ : fail++; };
const RELAX = 'Massagem relaxante + Ventosaterapia';
// 1) Banco criado e usado pela versão ANTERIOR.
await call(velho, 'GET', '/api/public');
const pc = await call(velho, 'POST', '/api/admin/paciente', { admin: true, body: { nome: 'Paciente Antigo', whatsapp: '81991110000' } });
const pk = await call(velho, 'POST', '/api/admin/pacote', { admin: true, body: { paciente_id: pc.json.id, nome: 'Pacote antigo 10', total: 10, valor: 450, servico: RELAX } });
await call(velho, 'POST', '/api/lead', { body: { nome: 'Pedido Antigo', whatsapp: '81991110001', endereco: 'Rua A', bairro: 'Centro', servico: RELAX, turno: 'Tarde', consent: true, cf: 't' } });
const conta = t => db.raw.prepare('SELECT COUNT(*) n FROM ' + t).get().n;
const antes = Object.fromEntries(['leads', 'pacientes', 'pacotes', 'lancamentos', 'sessoes'].map(t => [t, conta(t)]));
ck('banco antigo montado (paciente, pacote livre e pedido avulso pendente sem valor)', antes.pacientes === 1 && antes.pacotes === 1 && db.raw.prepare("SELECT valor FROM leads WHERE whatsapp='81991110001'").get().valor === 0);
// 2) Código novo sobre o mesmo banco.
const pub = await call(novo, 'GET', '/api/public');
ck('código novo sobe sem erro no banco antigo', pub.status === 200 && pub.json.precos[RELAX] === 60);
const depois = Object.fromEntries(['leads', 'pacientes', 'pacotes', 'lancamentos', 'sessoes'].map(t => [t, conta(t)]));
ck('nenhuma linha foi apagada ou duplicada', JSON.stringify(antes) === JSON.stringify(depois), JSON.stringify([antes, depois]));
const cols = t => db.raw.prepare('PRAGMA table_info(' + t + ')').all().map(c => c.name);
ck('colunas novas adicionadas (só ALTER ADD)', ['status', 'validade', 'vence', 'prorrogado', 'ref'].every(c => cols('pacotes').includes(c)) && ['pac_snap', 'pac_item', 'consome', 'motivo'].every(c => cols('leads').includes(c)) && cols('comprovantes').includes('lote'));
ck('tabela nova de histórico do pacote criada', !!db.raw.prepare("SELECT name FROM sqlite_master WHERE name='pacote_historico'").get());
ck('pedido antigo guarda o preço antigo (R$ 50) — não sobe para R$ 60', db.raw.prepare("SELECT valor FROM leads WHERE whatsapp='81991110001'").get().valor === 50);
const d = await call(novo, 'GET', '/api/admin/dados', { admin: true });
const P = d.json.pacotes.find(x => x.id === pk.json.id);
ck('pacote antigo continua com as regras antigas ("legado"), valor e sessões intactos', P && P.situacao === 'legado' && P.valor === 450 && P.total === 10 && P.saldo === 10);
ck('arquivar/reativar do pacote antigo continua funcionando', (await call(novo, 'POST', '/api/admin/pacote', { admin: true, body: { id: P.id, ativo: 0 } })).status === 200 && (await call(novo, 'POST', '/api/admin/pacote', { admin: true, body: { id: P.id, ativo: 1 } })).status === 200);
await call(novo, 'GET', '/api/public');
ck('rodar de novo não repete a migração', db.raw.prepare("SELECT valor FROM leads WHERE whatsapp='81991110001'").get().valor === 50 && conta('leads') === antes.leads);
console.log(`\n${pass} passaram; ${fail} falharam.`); process.exit(fail ? 1 : 0);
