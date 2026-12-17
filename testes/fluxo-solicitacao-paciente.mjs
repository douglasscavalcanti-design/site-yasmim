// Fluxo Solicitação (site) → Paciente (painel) → Área do Paciente. Dados fictícios.
// Uso: node testes/fluxo-solicitacao-paciente.mjs
import { makeD1 } from './d1shim.mjs';
import fs from 'node:fs';
const ROOT = new URL('../', import.meta.url).pathname, TMP = fs.mkdtempSync('/tmp/yasmim-fluxo-');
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
const pedido = (nome, whatsapp, extra = {}) => call('POST', '/api/lead', { body: { nome, whatsapp, endereco: 'Rua Exemplo, 10', bairro: 'Casa Amarela', servico: 'Massagem relaxante + Ventosaterapia', turno: 'Tarde', consent: true, cf: 'tok', ...extra } });
const lead = (w) => db.raw.prepare('SELECT * FROM leads WHERE whatsapp=? ORDER BY id DESC LIMIT 1').get(w);

await call('GET', '/api/public');

// 1. Paciente já cadastrado e com acesso pede pelo site: o pedido aparece na Área do Paciente.
const p1 = await call('POST', '/api/admin/paciente', { admin: true, body: { nome: 'Paciente Um', whatsapp: '5581977770001' } });
const inv = await call('POST', '/api/admin/convite', { admin: true, body: { paciente_id: p1.json.id } });
const act = await call('POST', '/api/paciente/ativar', { body: { token: inv.json.url.split('ativar=')[1], senha: 'SenhaFluxo#2026' } });
const r1 = await pedido('Paciente Um', '81977770001');
const l1 = lead('81977770001');
ck('pedido pelo site não entra sozinho na conta do paciente (qualquer um pode digitar o número)', r1.status === 200 && l1 && l1.paciente_id === null);
const d1 = await call('GET', '/api/paciente/dados', { cookie: act.cookie });
ck('antes da Yasmim agir, o pedido não aparece na Área do Paciente', !(d1.json.solicitacoes || []).some(x => x.id === l1.id));

// 2. Concluir direto (sem passar por Confirmado) registra o atendimento no histórico do paciente.
const c1 = await call('POST', '/api/admin/lead', { admin: true, body: { id: l1.id, status: 'Concluído', agendado: '2026-12-20T15:00' } });
const s1 = db.raw.prepare('SELECT COUNT(*) n FROM sessoes WHERE lead_id=?').get(l1.id).n;
ck('concluir direto liga à ficha (mesmo sem o 55) e gera o atendimento no histórico', c1.status === 200 && s1 === 1 && lead('81977770001').paciente_id === p1.json.id, 'sessoes=' + s1);
const d1b = await call('GET', '/api/paciente/dados', { cookie: act.cookie });
ck('depois de concluído, o pedido aparece na Área do Paciente', (d1b.json.solicitacoes || []).some(x => x.id === l1.id));
await call('POST', '/api/admin/paciente', { admin: true, body: { nome: 'Paciente Cinco', whatsapp: '5581977770005' } });
await pedido('Paciente Cinco', '81977770005');
const l5 = lead('81977770005');
await call('POST', '/api/admin/lead', { admin: true, body: { id: l5.id, status: 'Em contato', agendado: '' } });
ck('marcar "Em contato" ainda não liga o pedido à conta', l5 && lead('81977770005').paciente_id === null);

// 3. "Cadastrar paciente" numa solicitação com o número em outro formato não duplica a ficha.
await pedido('Paciente Dois', '81977770002');
const p2a = await call('POST', '/api/admin/paciente', { admin: true, body: { nome: 'Paciente Dois', whatsapp: '5581977770002' } });
const p2b = await call('POST', '/api/admin/paciente', { admin: true, body: { nome: 'Paciente Dois', whatsapp: '81977770002' } });
const n2 = db.raw.prepare("SELECT COUNT(*) n FROM pacientes WHERE whatsapp IN ('81977770002','5581977770002')").get().n;
ck('mesmo WhatsApp com e sem 55 não cria ficha duplicada', p2a.json.id === p2b.json.id && n2 === 1, 'fichas=' + n2);

// 4. Confirmar antes de cadastrar: ao cadastrar, a cobrança é gerada sozinha e o pedido é ligado.
await pedido('Paciente Tres', '81977770003');
const l3 = lead('81977770003');
await call('POST', '/api/admin/lead', { admin: true, body: { id: l3.id, status: 'Agendado', agendado: '2026-12-22T09:00', deslocamento: '10' } });
const antes = db.raw.prepare("SELECT COUNT(*) n FROM lancamentos WHERE referencia IN (?,?)").get('lead:' + l3.id, 'desl:' + l3.id).n;
const p3 = await call('POST', '/api/admin/paciente', { admin: true, body: { nome: 'Paciente Tres', whatsapp: '81977770003' } });
const depois = db.raw.prepare("SELECT COUNT(*) n FROM lancamentos WHERE referencia IN (?,?) AND paciente_id=?").get('lead:' + l3.id, 'desl:' + l3.id, p3.json.id).n;
ck('confirmado sem ficha: nenhuma cobrança solta', antes === 0, 'antes=' + antes);
ck('ao cadastrar o paciente, o pedido é ligado e gera atendimento + deslocamento', lead('81977770003').paciente_id === p3.json.id && depois === 2, 'depois=' + depois);

// 5. Alterar o WhatsApp de uma ficha para o de outra ficha é recusado (evita misturar dados).
const p4 = await call('POST', '/api/admin/paciente', { admin: true, body: { nome: 'Paciente Quatro', whatsapp: '81977770004' } });
const ed = await call('POST', '/api/admin/paciente', { admin: true, body: { id: p4.json.id, nome: 'Paciente Quatro', whatsapp: '5581977770001' } });
ck('editar WhatsApp para o de outro paciente é recusado', ed.status === 409, 'status=' + ed.status);

// 6. Pedido de número sem ficha continua sem ficha (nada é criado sem a Yasmim).
await pedido('Visitante Novo', '81977770009');
ck('pedido de quem não é paciente não cria ficha sozinho', lead('81977770009').paciente_id === null && !db.raw.prepare("SELECT 1 FROM pacientes WHERE whatsapp LIKE '%977770009'").get());

console.log('\n' + pass + ' passaram; ' + fail + ' falharam.');
process.exit(fail ? 1 : 0);
