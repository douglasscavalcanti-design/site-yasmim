// V67: dinheiro e exclusão (itens 1 a 6 da revisão de 30/12/2026, mais 13 e 17). Dados fictícios, banco simulado.
// Uso: node testes/v67-dinheiro.mjs
import { makeD1 } from './d1shim.mjs';
import fs from 'node:fs';
const ROOT = new URL('../', import.meta.url).pathname, TMP = fs.mkdtempSync('/tmp/yasmim-v67-');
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
  const a = await call('POST', '/api/paciente/ativar', { body: { token: inv.json.url.split('ativar=')[1], senha: 'SenhaV67#2026x' } });
  return { id: p.json.id, cookie: a.cookie };
}
await call('GET', '/api/public');
db.raw.prepare("INSERT INTO admin_push(endpoint,criado,ultimo) VALUES('https://fcm.googleapis.com/fcm/send/teste',1,1)").run();

// 1. Atendimento de ontem ainda "Agendado": a paciente não consegue cancelar e a dívida continua.
const A = await pacienteComConta('Ana Teste', '5581966660001');
const l1 = novoLead(A.id, '5581966660001');
await call('POST', '/api/admin/lead', { admin: true, body: { id: l1, status: 'Agendado', agendado: dia(-1) + 'T10:00', deslocamento: '10' } });
ck('1. pedido confirmado gerou atendimento + deslocamento pendentes', st('lead:' + l1) === 'pendente' && st('desl:' + l1) === 'pendente');
const c1 = await call('POST', '/api/paciente/solicitacao', { cookie: A.cookie, body: { id: l1 } });
ck('1. cancelar atendimento que já passou é recusado', c1.status === 409 && c1.json.erro === 'atendimento_ja_passou', c1.status + ' ' + JSON.stringify(c1.json));
ck('1. as cobranças continuam pendentes', st('lead:' + l1) === 'pendente' && st('desl:' + l1) === 'pendente');

// 1b. Atendimento futuro com comprovante enviado: cancelar não apaga a cobrança com comprovante.
const l1b = novoLead(A.id, '5581966660001');
await call('POST', '/api/admin/lead', { admin: true, body: { id: l1b, status: 'Agendado', agendado: dia(5) + 'T10:00', deslocamento: '10' } });
db.raw.prepare("UPDATE lancamentos SET status='comprovante_enviado' WHERE referencia=?").run('lead:' + l1b);
const avAntes = q('SELECT COUNT(*) n FROM admin_avisos').n;
const c1b = await call('POST', '/api/paciente/solicitacao', { cookie: A.cookie, body: { id: l1b } });
ck('1b. cancelar atendimento futuro funciona', c1b.status === 200, c1b.status);
ck('1b. cobrança com comprovante fica para a Yasmim conferir; a pendente é cancelada', st('lead:' + l1b) === 'comprovante_enviado' && st('desl:' + l1b) === 'cancelado', st('lead:' + l1b) + '/' + st('desl:' + l1b));
const av = q('SELECT texto FROM admin_avisos ORDER BY id DESC LIMIT 1');
ck('13. a Yasmim recebe o aviso do cancelamento', q('SELECT COUNT(*) n FROM admin_avisos').n === avAntes + 1 && /^Cancelamento: Ana/.test(av && av.texto), av && av.texto);

// 2. Reserva expira: pedido cancelado e cobrança também.
const B = await pacienteComConta('Bia Teste', '5581966660002');
const l2 = novoLead(B.id, '5581966660002', { status: 'Em contato', hdia: dia(3), hhora: '09:00', reserva_expira: Date.now() - 1000 });
db.raw.prepare("INSERT INTO lancamentos(paciente_id,criado,descricao,tipo,valor,status,servico,sessoes,referencia,origem,atualizado) VALUES(?,?,?,?,?,?,?,?,?,?,?)").run(B.id, Date.now(), 'Teste', 'avulso', 50, 'pendente', 'x', 1, 'lead:' + l2, 'admin', Date.now());
const l2o = novoLead(B.id, '5581966660002', { status: 'Cancelado' });
db.raw.prepare("INSERT INTO lancamentos(paciente_id,criado,descricao,tipo,valor,status,servico,sessoes,referencia,origem,atualizado) VALUES(?,?,?,?,?,?,?,?,?,?,?)").run(B.id, Date.now(), 'Órfã', 'avulso', 10, 'pendente', 'Deslocamento', 0, 'desl:' + l2o, 'admin', Date.now());
await call('GET', '/api/admin/dados', { admin: true });
ck('2. reserva expirada cancela o pedido', q('SELECT status FROM leads WHERE id=?', l2).status === 'Cancelado');
ck('2. e cancela a cobrança dele junto', st('lead:' + l2) === 'cancelado', st('lead:' + l2));
ck('2. cobrança que já tinha ficado aberta em pedido cancelado é consertada', st('desl:' + l2o) === 'cancelado', st('desl:' + l2o));

// 3. Cancelar e confirmar de novo: a cobrança volta a valer; e não confirma em cima de outro atendimento.
const C = await pacienteComConta('Cris Teste', '5581966660003');
const l3 = novoLead(C.id, '5581966660003', { status: 'Em contato', hdia: dia(6), hhora: '10:00' });
await call('POST', '/api/admin/lead', { admin: true, body: { id: l3, status: 'Agendado', agendado: '' } });
await call('POST', '/api/admin/lead', { admin: true, body: { id: l3, status: 'Cancelado', agendado: '' } });
ck('3. cancelado: cobrança cancelada', st('lead:' + l3) === 'cancelado');
const r3 = await call('POST', '/api/admin/lead', { admin: true, body: { id: l3, status: 'Agendado', agendado: '' } });
ck('3. confirmado de novo: cobrança volta a pendente', r3.status === 200 && st('lead:' + l3) === 'pendente', r3.status + ' ' + st('lead:' + l3));
await call('POST', '/api/admin/lead', { admin: true, body: { id: l3, status: 'Cancelado', agendado: '' } });
novoLead(null, '5581966669999', { status: 'Agendado', hdia: dia(6), hhora: '10:30' });
const r3b = await call('POST', '/api/admin/lead', { admin: true, body: { id: l3, status: 'Agendado', agendado: '' } });
ck('3. reconfirmar quando outro atendimento ocupou o horário é recusado', r3b.status === 409 && r3b.json.erro === 'horario_indisponivel', r3b.status + ' ' + JSON.stringify(r3b.json));

// 4. Excluir atendimento com cobrança paga pede confirmação e leva o comprovante junto.
const s4 = await call('POST', '/api/admin/sessao', { admin: true, body: { paciente_id: C.id, data: dia(-2), servico: 'Massagem relaxante + Ventosaterapia', valor: 50, pago: true } });
const sid = s4.json.id || q('SELECT id FROM sessoes WHERE paciente_id=? ORDER BY id DESC', C.id).id;
const lc4 = q('SELECT id,status FROM lancamentos WHERE referencia=?', 'sessao:' + sid);
ck('4. atendimento pago gerou cobrança paga', lc4 && lc4.status === 'pago', JSON.stringify(lc4));
db.raw.prepare("INSERT INTO comprovantes(lancamento_id,paciente_id,nome,mime,tamanho,arquivo,arquivo_b64,criado,enviado_por) VALUES(?,?,?,?,3,X'00',?,?,?)").run(lc4.id, C.id, 'c.png', 'image/png', 'AAAA', Date.now(), 'admin');
const d4 = await call('POST', '/api/admin/sessao', { admin: true, body: { id: sid, apagar: 1 } });
ck('4. sem confirmação, a exclusão é recusada', d4.status === 409 && d4.json.erro === 'confirme_exclusao_de_pagamento' && q('SELECT COUNT(*) n FROM sessoes WHERE id=?', sid).n === 1, d4.status);
const d4b = await call('POST', '/api/admin/sessao', { admin: true, body: { id: sid, apagar: 1, confirmar_pago: true } });
ck('4. com confirmação, apaga atendimento, cobrança e comprovante', d4b.status === 200 && !q('SELECT id FROM lancamentos WHERE id=?', lc4.id) && q('SELECT COUNT(*) n FROM comprovantes WHERE lancamento_id=?', lc4.id).n === 0);

// 5. Pacote não pago com sessão já feita: a paciente não cancela.
const D = await pacienteComConta('Duda Teste', '5581966660004');
const pk = Number(db.raw.prepare("INSERT INTO pacotes(paciente_id,criado,nome,total,valor,ativo,servico,status) VALUES(?,?,?,?,?,1,?,?)").run(D.id, Date.now(), 'Pacote 4', 4, 160, 'Massagem relaxante + Ventosaterapia', 'aguardando_pagamento').lastInsertRowid);
db.raw.prepare("INSERT INTO lancamentos(paciente_id,criado,descricao,tipo,valor,status,pacote_id,servico,sessoes,referencia,origem,atualizado) VALUES(?,?,?,?,?,?,?,?,?,?,?,?)").run(D.id, Date.now(), 'Pacote', 'pacote', 160, 'pendente', pk, 'x', 4, 'pacote:' + pk, 'admin', Date.now());
db.raw.prepare("INSERT INTO sessoes(paciente_id,pacote_id,data,servico,valor,pago,criado) VALUES(?,?,?,?,0,1,?)").run(D.id, pk, dia(-1), 'Massagem relaxante + Ventosaterapia', Date.now());
const c5 = await call('POST', '/api/paciente/pacote', { cookie: D.cookie, body: { id: pk, acao: 'cancelar' } });
ck('5. cancelar pacote com sessão feita é recusado', c5.status === 409 && c5.json.erro === 'pacote_ja_usado', c5.status + ' ' + JSON.stringify(c5.json));
ck('5. a cobrança do pacote continua', st('pacote:' + pk) === 'pendente', st('pacote:' + pk));

// 17. Apagar o pedido que criou um pacote não pago cancela pacote e cobrança.
const pk17 = Number(db.raw.prepare("INSERT INTO pacotes(paciente_id,criado,nome,total,valor,ativo,servico,status) VALUES(?,?,?,?,?,1,?,?)").run(D.id, Date.now(), 'Pacote 17', 4, 160, 'x', 'aguardando_pagamento').lastInsertRowid);
const l17 = novoLead(D.id, '5581966660004', { pacote_id: pk17 });
db.raw.prepare('UPDATE pacotes SET lead_id=? WHERE id=?').run(l17, pk17);
db.raw.prepare("INSERT INTO lancamentos(paciente_id,criado,descricao,tipo,valor,status,pacote_id,servico,sessoes,referencia,origem,atualizado) VALUES(?,?,?,?,?,?,?,?,?,?,?,?)").run(D.id, Date.now(), 'Pacote', 'pacote', 160, 'pendente', pk17, 'x', 4, 'pacote:' + pk17, 'admin', Date.now());
await call('POST', '/api/admin/lead', { admin: true, body: { id: l17, apagar: 1 } });
const k17 = q('SELECT status FROM pacotes WHERE id=?', pk17);
ck('17. apagar o pedido cancela o pacote não pago e a cobrança', k17 && k17.status === 'cancelado' && st('pacote:' + pk17) === 'cancelado', JSON.stringify(k17) + ' ' + st('pacote:' + pk17));

// 6. Excluir tudo apaga também ficha de saúde, lista de espera, histórico do portal e avaliação.
const E6 = await pacienteComConta('Eva Teste', '5581966660006');
db.raw.prepare("INSERT INTO fichas_saude(paciente_id,dados,aceite,criado,atualizado) VALUES(?,?,1,1,1)").run(E6.id, '{"alergia":"teste"}');
db.raw.prepare("INSERT INTO lista_espera(criado,nome,whatsapp,paciente_id) VALUES(1,'Eva','5581966660006',?)").run(E6.id);
db.raw.prepare("INSERT INTO lista_espera(criado,nome,whatsapp) VALUES(1,'Eva','81966660006')").run();
db.raw.prepare("INSERT INTO reviews(criado,nota,nome,atendimento,comentario,aprovada,paciente_id) VALUES(1,5,'Eva','x','ok',1,?)").run(E6.id);
const l6 = novoLead(E6.id, '5581966660006');
db.raw.prepare("INSERT INTO agenda_historico(lead_id,quem,acao,detalhe,ts) VALUES(?,'x','y','z',1)").run(l6);
const del = await call('POST', '/api/admin/paciente', { admin: true, body: { id: E6.id, apagar: 1 } });
const sobra = ['fichas_saude', 'portal_eventos', 'reviews', 'sessoes', 'lancamentos', 'pacotes'].map(t => [t, q('SELECT COUNT(*) n FROM ' + t + ' WHERE paciente_id=?', E6.id).n]).filter(x => x[1]);
const sobraW = q("SELECT COUNT(*) n FROM lista_espera WHERE whatsapp IN ('5581966660006','81966660006') OR paciente_id=?", E6.id).n + q('SELECT COUNT(*) n FROM agenda_historico WHERE lead_id=?', l6).n + q('SELECT COUNT(*) n FROM leads WHERE id=?', l6).n;
ck('6. excluir paciente não deixa nada dele no banco', del.status === 200 && !sobra.length && !sobraW, JSON.stringify(sobra) + ' outros=' + sobraW);

console.log('\n' + pass + ' ok, ' + fail + ' falha(s)');
fs.rmSync(TMP, { recursive: true, force: true });
process.exit(fail ? 1 : 0);
