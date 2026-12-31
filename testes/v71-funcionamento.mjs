// V71: funcionamento (itens 15, 16, 18, 19 e 20 da revisão de 30/12/2026). Dados fictícios, banco simulado.
// Uso: node testes/v71-funcionamento.mjs
import { makeD1 } from './d1shim.mjs';
import fs from 'node:fs';
const ROOT = new URL('../', import.meta.url).pathname, TMP = fs.mkdtempSync('/tmp/yasmim-v71-');
fs.copyFileSync(ROOT + '_worker.js', TMP + '/worker.mjs');
const worker = (await import(TMP + '/worker.mjs')).default;
const ORIGIN = 'https://yasmim.test', SECRET = 'f'.repeat(40), db = makeD1(TMP + '/db.sqlite');
const env = { DB: db, ADMIN_USER: 'admin', ADMIN_KEY: 'k'.repeat(20), SESSION_SECRET: SECRET, TURNSTILE_SECRET: 'x', TURNSTILE_SITEKEY: 'y', ASSETS: { fetch: async () => new Response('nf', { status: 404 }) } };
const realFetch = globalThis.fetch;
globalThis.fetch = async (u, o) => String(u).includes('siteverify') ? new Response(JSON.stringify({ success: true, hostname: 'yasmim.test' })) : String(u).startsWith('https://fcm.googleapis.com') ? new Response('', { status: 201 }) : realFetch(u, o);
const enc = new TextEncoder();
async function hmac(key, msg) { const k = await crypto.subtle.importKey('raw', enc.encode(key), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']); return [...new Uint8Array(await crypto.subtle.sign('HMAC', k, enc.encode(msg)))].map(x => x.toString(16).padStart(2, '0')).join(''); }
const i = Date.now(), e = i + 3600000, ADM = '__Host-ya=' + i + '.' + e + '.' + await hmac(SECRET, 'adm|' + i + '|' + e);
let seq = 0;
async function call(method, path, { body, cookie, admin = false } = {}) {
  const headers = { 'cf-connecting-ip': '10.8.' + Math.floor(++seq / 250) + '.' + (seq % 250) };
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
const q = (sql, ...a) => db.raw.prepare(sql).get(...a);
const st = (ref) => (q('SELECT status FROM lancamentos WHERE referencia=?', ref) || {}).status;
const dia = (d) => new Date(Date.now() + d * 864e5 - 3 * 36e5).toISOString().slice(0, 10);
const novoLead = (pid, w, extra = {}) => {
  const c = { criado: Date.now(), nome: 'Paciente Teste', whatsapp: w, endereco: 'Rua Exemplo, 1', bairro: 'Graças', servico: 'Massagem relaxante + Ventosaterapia', turno: '', status: 'Novo', origem: 'Site', aceite: Date.now(), paciente_id: pid, hdia: '', hhora: '', ...extra };
  const k = Object.keys(c);
  return Number(db.raw.prepare('INSERT INTO leads(' + k.join(',') + ') VALUES(' + k.map(() => '?').join(',') + ')').run(...k.map(x => c[x])).lastInsertRowid);
};
async function pacienteComConta(nome, w) {
  const p = await call('POST', '/api/admin/paciente', { admin: true, body: { nome, whatsapp: w } });
  const inv = await call('POST', '/api/admin/convite', { admin: true, body: { paciente_id: p.json.id } });
  const a = await call('POST', '/api/paciente/ativar', { body: { token: inv.json.url.split('ativar=')[1], senha: 'SenhaV71#2026x' } });
  return { id: p.json.id, cookie: a.cookie };
}
await call('GET', '/api/public');
db.raw.prepare("INSERT INTO admin_push(endpoint,criado,ultimo) VALUES('https://fcm.googleapis.com/fcm/send/teste',1,1)").run();
const ver = (pid, extra) => call('POST', '/api/admin/lead', { admin: true, body: { ...extra } });

// 20. Datas impossíveis
const P = await pacienteComConta('Rita Teste', '5581955550001');
let r = await call('POST', '/api/admin/sessao', { admin: true, body: { paciente_id: P.id, data: '9999-99-99', servico: 'Massagem relaxante + Ventosaterapia', valor: 50 } });
ck('20. registrar atendimento com data 9999-99-99 é recusado', r.status === 400 && r.json.erro === 'data_invalida', JSON.stringify(r.json));
r = await call('POST', '/api/admin/sessao', { admin: true, body: { paciente_id: P.id, data: '2027-13-45', servico: 'Massagem relaxante + Ventosaterapia', valor: 50 } });
ck('20. data 2027-13-45 é recusada', r.status === 400);
r = await call('POST', '/api/admin/sessao', { admin: true, body: { paciente_id: P.id, data: '2027-02-30', servico: 'Massagem relaxante + Ventosaterapia', valor: 50 } });
ck('20. 30 de fevereiro é recusado', r.status === 400);
r = await call('POST', '/api/admin/lancamento', { admin: true, body: { criar: 1, paciente_id: P.id, descricao: 'Sessão', valor: 50, servico: 'Massagem relaxante + Ventosaterapia', atendimento: 1, data: '9999-12-31', valor_sessao: 50 } });
ck('20. lançamento com atendimento em 9999-12-31 é recusado', r.status === 400, JSON.stringify(r.json));
const lx = novoLead(P.id, '5581955550001');
r = await call('POST', '/api/admin/lead', { admin: true, body: { id: lx, status: 'Agendado', agendado: '2027-13-45T10:00' } });
ck('20. confirmar pedido com data impossível é recusado', r.status === 400 && r.json.erro === 'data_invalida');
r = await call('POST', '/api/admin/lead', { admin: true, body: { id: lx, status: 'Agendado', agendado: dia(3) + 'T25:00' } });
ck('20. hora 25:00 é recusada', r.status === 400);
r = await call('POST', '/api/paciente/agendar', { cookie: P.cookie, body: { servico: 'Massagem relaxante + Ventosaterapia', turno: 'Tarde', data: '9999-99-99' } });
ck('20. paciente pedindo data impossível é recusada', r.status === 400 && r.json.erro === 'data_invalida', JSON.stringify(r.json));
r = await call('POST', '/api/admin/sessao', { admin: true, body: { paciente_id: P.id, data: dia(-2), servico: 'Massagem relaxante + Ventosaterapia', valor: 50 } });
ck('20. data de verdade continua aceita', r.status === 200);

// 16. Concluir direto de "Novo"
const C = await pacienteComConta('Clara Teste', '5581955550002');
const lc = novoLead(null, '81955550002');
r = await call('POST', '/api/admin/lead', { admin: true, body: { id: lc, status: 'Concluído', agendado: dia(-1) + 'T10:00' } });
ck('16. pedido em "Novo" marcado como realizado é ligado à ficha da paciente', r.status === 200 && q('SELECT paciente_id FROM leads WHERE id=?', lc).paciente_id === C.id, JSON.stringify(r.json));
ck('16. e gera a cobrança do atendimento', st('lead:' + lc) === 'pendente');
ck('16. e entra no histórico de atendimentos', q('SELECT COUNT(*) n FROM sessoes WHERE lead_id=?', lc).n === 1);

// 15. Confirmado com dia/hora digitados ocupa a agenda; mudar a data refaz o lembrete
const D = await pacienteComConta('Duda Teste', '5581955550003');
const D4 = dia(4);
db.raw.prepare('INSERT OR IGNORE INTO horarios(dia,hora,criado) VALUES(?,?,?)').run(D4, '10:00', Date.now());
db.raw.prepare('INSERT OR IGNORE INTO horarios(dia,hora,criado) VALUES(?,?,?)').run(D4, '16:00', Date.now());
const ld = novoLead(D.id, '5581955550003');
r = await call('POST', '/api/admin/lead', { admin: true, body: { id: ld, status: 'Agendado', agendado: D4 + 'T10:00' } });
ck('15. confirmar com dia e hora digitados funciona', r.status === 200, JSON.stringify(r.json));
const ag = await call('GET', '/api/agenda?mes=' + D4.slice(0, 7));
const hrs = ((ag.json.dias || {})[D4] || []).map(x => x.hora || x);
ck('15. o site deixa de oferecer esse horário', !JSON.stringify(hrs).includes('10:00') && JSON.stringify(hrs).includes('16:00'), JSON.stringify(ag.json.dias && ag.json.dias[D4]));
const le = novoLead(C.id, '5581955550002');
r = await call('POST', '/api/admin/lead', { admin: true, body: { id: le, status: 'Agendado', agendado: D4 + 'T10:30' } });
ck('15. outro pedido no mesmo horário é recusado', r.status === 409 && r.json.erro === 'horario_indisponivel', JSON.stringify(r.json));
db.raw.prepare('UPDATE leads SET lembrete=123 WHERE id=?').run(ld);
r = await call('POST', '/api/admin/lead', { admin: true, body: { id: ld, status: 'Agendado', agendado: dia(6) + 'T14:00' } });
ck('15. mudar a data de um atendimento confirmado refaz o lembrete', r.status === 200 && Number(q('SELECT lembrete FROM leads WHERE id=?', ld).lembrete) === 0, JSON.stringify(r.json));
ck('15. e avisa a paciente do novo horário', /alterado/.test(q('SELECT texto FROM portal_avisos WHERE paciente_id=? ORDER BY id DESC LIMIT 1', D.id).texto));

// 19. Lembrete que não chega
const E1 = await pacienteComConta('Eva Teste', '5581955550004');
const F1 = await pacienteComConta('Fabi Teste', '5581955550005');
db.raw.prepare("INSERT INTO push_inscricoes(paciente_id,endpoint,criado) VALUES(?,'https://fcm.googleapis.com/fcm/send/fabi',1)").run(F1.id);
const amanha = new Date(Date.now() + 20 * 36e5 - 3 * 36e5).toISOString();
const le1 = novoLead(E1.id, '5581955550004', { status: 'Agendado', agendado: amanha.slice(0, 10) + 'T' + amanha.slice(11, 16) });
const lf1 = novoLead(F1.id, '5581955550005', { status: 'Agendado', agendado: amanha.slice(0, 10) + 'T' + amanha.slice(11, 16) });
const avA = q('SELECT COUNT(*) n FROM admin_avisos').n;
r = await call('GET', '/api/lembretes');
ck('19. lembrete para quem tem celular cadastrado fica como enviado', Number(q('SELECT lembrete FROM leads WHERE id=?', lf1).lembrete) > 0, JSON.stringify(r.json));
ck('19. lembrete que não chega a nenhum celular fica marcado como "não chegou"', Number(q('SELECT lembrete FROM leads WHERE id=?', le1).lembrete) === -2);
ck('19. e a Yasmim recebe o aviso para lembrar pelo WhatsApp', q('SELECT COUNT(*) n FROM admin_avisos').n > avA && /não chegou/.test(q('SELECT texto FROM admin_avisos ORDER BY id DESC LIMIT 1').texto));
const tela = fs.readFileSync(ROOT + 'src/telas/painel/a07-lembretes.js', 'utf8');
ck('19. o painel mostra "não chegou ao celular" em Próximos atendimentos', /lb === -2/.test(tela) && /não chegou ao celular/.test(tela));

// 18. Gravação junta e sem duplicar
const G = await pacienteComConta('Gil Teste', '5581955550006');
const corpo = { paciente_id: G.id, data: dia(-1), servico: 'Massagem relaxante + Ventosaterapia', valor: 50, deslocamento: 10, envio: 'abc123def456abc1' };
const s1 = await call('POST', '/api/admin/sessao', { admin: true, body: corpo });
const s2 = await call('POST', '/api/admin/sessao', { admin: true, body: corpo });
ck('18. salvar de novo o mesmo atendimento (mesma janela) não duplica', s1.status === 200 && s2.json.repetido === 1 && s2.json.id === s1.json.id && q('SELECT COUNT(*) n FROM sessoes WHERE paciente_id=?', G.id).n === 1);
ck('18. a cobrança aponta para o atendimento certo', st('sessao:' + s1.json.id) === 'pendente');
await call('POST', '/api/admin/sessao', { admin: true, body: { ...corpo, envio: 'outrajanela00001' } });
ck('18. outro atendimento igual, de outra janela, é registrado', q('SELECT COUNT(*) n FROM sessoes WHERE paciente_id=?', G.id).n === 2);
const lb = { criar: 1, paciente_id: G.id, descricao: 'Sessão + deslocamento', valor: 60, servico: 'Massagem relaxante + Ventosaterapia', atendimento: 1, data: dia(-3), valor_sessao: 50, deslocamento: 10, envio: 'lanc0000000000a1' };
const t1 = await call('POST', '/api/admin/lancamento', { admin: true, body: lb });
const t2 = await call('POST', '/api/admin/lancamento', { admin: true, body: lb });
const sl = q("SELECT referencia FROM lancamentos WHERE id=?", t1.json.id);
ck('18. lançamento com atendimento: os dois ficam ligados', t1.status === 200 && sl && /^sessao:\d+$/.test(sl.referencia) && q('SELECT COUNT(*) n FROM sessoes WHERE id=?', Number(sl.referencia.slice(7))).n === 1, JSON.stringify([t1.json, sl]));
ck('18. salvar de novo o mesmo lançamento não duplica', t2.json.repetido === 1 && q("SELECT COUNT(*) n FROM lancamentos WHERE descricao='Sessão + deslocamento'").n === 1);
// gravação que falha no meio não deixa metade
const nS = q('SELECT COUNT(*) n FROM sessoes').n;
db.raw.exec("CREATE TRIGGER falha_lanc BEFORE INSERT ON lancamentos WHEN NEW.descricao LIKE '%Falha%' OR NEW.valor=77 BEGIN SELECT RAISE(ABORT,'falha simulada'); END");
r = await call('POST', '/api/admin/sessao', { admin: true, body: { paciente_id: G.id, data: dia(-4), servico: 'Massagem relaxante + Ventosaterapia', valor: 77, envio: 'falha00000000001' } });
ck('18. se a cobrança falhar, o atendimento também não fica gravado pela metade', r.status >= 500 && q('SELECT COUNT(*) n FROM sessoes').n === nS, r.status + ' ' + q('SELECT COUNT(*) n FROM sessoes').n + '/' + nS);
db.raw.exec('DROP TRIGGER falha_lanc');

console.log('\n' + pass + ' passaram; ' + fail + ' falharam.');
process.exit(fail ? 1 : 0);
