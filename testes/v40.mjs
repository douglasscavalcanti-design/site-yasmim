// V40: as informações do pedido, da ficha e do financeiro ficam iguais. Dados fictícios.
// Uso: node testes/v40.mjs
import { makeD1 } from './d1shim.mjs';
import fs from 'node:fs';
const ROOT = new URL('../', import.meta.url).pathname, TMP = fs.mkdtempSync('/tmp/yasmim-v40-');
fs.copyFileSync(ROOT + '_worker.js', TMP + '/worker.mjs');
const worker = (await import(TMP + '/worker.mjs')).default;
const ORIGIN = 'https://yasmim.test', SECRET = 'f'.repeat(40), db = makeD1(TMP + '/db.sqlite');
const env = { DB: db, ADMIN_USER: 'admin', ADMIN_KEY: 'k'.repeat(20), SESSION_SECRET: SECRET, TURNSTILE_SECRET: 'x', TURNSTILE_SITEKEY: 'y', ASSETS: { fetch: async () => new Response('nf', { status: 404 }) } };
const realFetch = globalThis.fetch;
globalThis.fetch = async (u, o) => String(u).includes('siteverify') ? new Response(JSON.stringify({ success: true, hostname: 'yasmim.test' })) : realFetch(u, o);
const enc = new TextEncoder();
async function hmac(key, msg) { const k = await crypto.subtle.importKey('raw', enc.encode(key), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']); return [...new Uint8Array(await crypto.subtle.sign('HMAC', k, enc.encode(msg)))].map(x => x.toString(16).padStart(2, '0')).join(''); }
const i = Date.now(), e = i + 3600000, ADM = '__Host-ya=' + i + '.' + e + '.' + await hmac(SECRET, 'adm|' + i + '|' + e);
let seq = 0;
async function call(method, path, { body, cookie, admin = false } = {}) {
  const headers = { 'cf-connecting-ip': '10.7.' + Math.floor(++seq / 250) + '.' + (seq % 250) };
  let reqBody;
  if (body !== undefined) { headers['content-type'] = 'application/json'; headers.origin = ORIGIN; headers['sec-fetch-site'] = 'same-origin'; reqBody = JSON.stringify(body); }
  if (cookie) headers.cookie = cookie;
  if (admin) headers.cookie = ADM;
  const r = await worker.fetch(new Request(ORIGIN + path, { method, headers, body: reqBody }), env, { waitUntil() {} });
  let json = {};
  if ((r.headers.get('content-type') || '').includes('json')) try { json = await r.json(); } catch {}
  const sc = r.headers.get('set-cookie') || '', m = sc.match(/__Host-yp=([a-f0-9]{64})/);
  return { status: r.status, json, cookie: m ? '__Host-yp=' + m[1] : cookie };
}
let pass = 0, fail = 0;
function ck(n, v, x = '') { console.log((v ? 'OK    ' : 'FALHA ') + n + (v ? '' : '  ' + x)); v ? pass++ : fail++; }

const pedido = (nome, whatsapp) => call('POST', '/api/lead', { body: { nome, whatsapp, endereco: 'Rua Exemplo, 10', bairro: 'Casa Amarela', servico: 'Massagem relaxante + Ventosaterapia', turno: 'Tarde', consent: true, cf: 'tok' } });
const lead = (w) => db.raw.prepare('SELECT * FROM leads WHERE whatsapp=? ORDER BY id DESC LIMIT 1').get(w);
const lanc = (ref) => db.raw.prepare('SELECT * FROM lancamentos WHERE referencia=?').get(ref);
const addDias = n => new Date(Date.now() + n * 864e5 - 3 * 3600e3).toISOString().slice(0, 10);
const br = d => d.split('-').reverse().join('/');
await call('GET', '/api/public');
const D1 = addDias(6), D2 = addDias(8);
for (const d of [D1, D2]) db.raw.prepare("INSERT OR IGNORE INTO horarios(dia,hora,criado) VALUES(?,?,?)").run(d, '15:00', Date.now());

// 1. Remarcar um atendimento confirmado: a cobrança passa a mostrar a data nova.
const p1 = await call('POST', '/api/admin/paciente', { admin: true, body: { nome: 'Paciente Remarca', whatsapp: '5581966660001' } });
const inv = await call('POST', '/api/admin/convite', { admin: true, body: { paciente_id: p1.json.id } });
const act = await call('POST', '/api/paciente/ativar', { body: { token: inv.json.url.split('ativar=')[1], senha: 'SenhaV40#Teste2026' } });
await pedido('Paciente Remarca', '81966660001'); const l1 = lead('81966660001');
const conf = await call('POST', '/api/admin/lead', { admin: true, body: { id: l1.id, status: 'Agendado', horario: D1 + 'T15:00', deslocamento: '10' } });
ck('confirmar com horário cria cobrança e deslocamento com a data', conf.status === 200 && lanc('lead:' + l1.id)?.descricao.includes(br(D1)) && lanc('desl:' + l1.id)?.descricao.includes(br(D1)), JSON.stringify(conf.json));
const rem = await call('POST', '/api/admin/lead', { admin: true, body: { id: l1.id, status: 'Agendado', horario: D2 + 'T15:00', agendado: '', notas: '', deslocamento: '' } });
const a = lanc('lead:' + l1.id), b = lanc('desl:' + l1.id);
ck('remarcar atualiza a data na cobrança do atendimento', rem.status === 200 && a.descricao.includes(br(D2)) && !a.descricao.includes(br(D1)), a && a.descricao);
ck('remarcar atualiza a data na cobrança do deslocamento', b.descricao.includes(br(D2)), b && b.descricao);
const dd = await call('GET', '/api/paciente/dados', { cookie: act.cookie });
ck('a Área do Paciente mostra a data nova na cobrança', (dd.json.lancamentos || []).some(x => x.referencia === undefined ? String(x.descricao).includes(br(D2)) : x.referencia === 'lead:' + l1.id && String(x.descricao).includes(br(D2))));

// 2. Concluir: o atendimento fica com a data do pedido mesmo se o painel não mandar a data.
const c1 = await call('POST', '/api/admin/lead', { admin: true, body: { id: l1.id, status: 'Concluído', agendado: '', notas: '' } });
const s1 = db.raw.prepare('SELECT * FROM sessoes WHERE lead_id=?').get(l1.id);
ck('atendimento concluído fica com a data do pedido', c1.status === 200 && s1 && s1.data === D2, s1 && s1.data);

// 3. Marcar como pago na ficha: a cobrança do pedido também fica paga (Financeiro e Área do Paciente iguais à ficha).
const mp = await call('POST', '/api/admin/sessao', { admin: true, body: { id: s1.id, pago: 1 } });
ck('pago na ficha = pago no financeiro', mp.status === 200 && lanc('lead:' + l1.id).status === 'pago', lanc('lead:' + l1.id).status);
const av = db.raw.prepare("SELECT COUNT(*) n FROM portal_avisos WHERE paciente_id=? AND texto LIKE 'Pagamento de%confirmado%'").get(p1.json.id);
ck('paciente recebe aviso de pagamento confirmado', Number(av.n) >= 1);

// 4. Excluir um atendimento de pacote concluído devolve a sessão e reabre o pacote.
const p2 = await call('POST', '/api/admin/paciente', { admin: true, body: { nome: 'Paciente Pacote', whatsapp: '5581966660002' } });
const dad = await call('GET', '/api/admin/dados', { admin: true }), item = (dad.json.catalogo || []).find(x => x.ativo);
const pk = await call('POST', '/api/admin/pacote', { admin: true, body: { paciente_id: p2.json.id, item: item.id, nome: '' } }), pkId = pk.json.id;
const lp = db.raw.prepare("SELECT id FROM lancamentos WHERE pacote_id=? AND tipo='pacote'").get(pkId);
await call('POST', '/api/admin/lancamento', { admin: true, body: { id: lp.id, status: 'pago', forma_pagamento: 'Pix' } });
let ult = null; for (let n = 0; n < item.sessoes; n++) ult = await call('POST', '/api/admin/sessao', { admin: true, body: { paciente_id: p2.json.id, pacote_id: pkId, data: addDias(-1), servico: item.servico } });
const st1 = db.raw.prepare('SELECT status FROM pacotes WHERE id=?').get(pkId).status;
ck('pacote com todas as sessões usadas fica concluído', ult.status === 200 && st1 === 'concluido', st1 + ' ' + JSON.stringify(ult.json));
const del = await call('POST', '/api/admin/sessao', { admin: true, body: { id: ult.json.id, apagar: 1 } });
const st2 = db.raw.prepare('SELECT status FROM pacotes WHERE id=?').get(pkId).status;
ck('excluir um atendimento do pacote concluído reabre o pacote', del.status === 200 && st2 === 'ativo', st2);
const ok3 = await call('POST', '/api/admin/sessao', { admin: true, body: { paciente_id: p2.json.id, pacote_id: pkId, data: addDias(0), servico: item.servico } });
ck('depois de reaberto, a sessão devolvida pode ser usada de novo', ok3.status === 200 && db.raw.prepare('SELECT status FROM pacotes WHERE id=?').get(pkId).status === 'concluido');

console.log('\n' + pass + ' passaram; ' + fail + ' falharam.'); process.exit(fail ? 1 : 0);
