// V30 — Pacotes: cada passo (P1–P11), cada seta das 4 máquinas de estado e cada bloqueio. Dados fictícios.
// Uso: node testes/pacotes.mjs
import { makeD1 } from './d1shim.mjs';
import fs from 'node:fs';
const ROOT = new URL('../', import.meta.url).pathname, TMP = fs.mkdtempSync('/tmp/yasmim-pacotes-');
fs.copyFileSync(ROOT + '_worker.js', TMP + '/worker.mjs');
const worker = (await import(TMP + '/worker.mjs')).default;
const ORIGIN = 'https://yasmim.test', SECRET = 'p'.repeat(40), db = makeD1(TMP + '/db.sqlite');
const env = { DB: db, ADMIN_USER: 'admin', ADMIN_KEY: 'k'.repeat(20), SESSION_SECRET: SECRET, TURNSTILE_SECRET: 'x', TURNSTILE_SITEKEY: 'y', ASSETS: { fetch: async () => new Response('nf', { status: 404 }) } };
const realFetch = globalThis.fetch;
globalThis.fetch = async (u, o) => String(u).includes('siteverify') ? new Response(JSON.stringify({ success: true, hostname: 'yasmim.test' })) : (String(u).includes('push') ? new Response('', { status: 201 }) : realFetch(u, o));
const enc = new TextEncoder();
async function hmac(key, msg) { const k = await crypto.subtle.importKey('raw', enc.encode(key), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']); return [...new Uint8Array(await crypto.subtle.sign('HMAC', k, enc.encode(msg)))].map(x => x.toString(16).padStart(2, '0')).join(''); }
const i0 = Date.now(), e0 = i0 + 3600000, ADM = '__Host-ya=' + i0 + '.' + e0 + '.' + await hmac(SECRET, 'adm|' + i0 + '|' + e0);
let seq = 0;
async function call(method, path, { body, form, cookie, admin = false } = {}) {
  const headers = { 'cf-connecting-ip': '10.30.' + Math.floor(++seq / 250) + '.' + (seq % 250), origin: ORIGIN, 'sec-fetch-site': 'same-origin' };
  let b;
  if (body !== undefined) { headers['content-type'] = 'application/json'; b = JSON.stringify(body); }
  if (form) { const rr = new Response(form); headers['content-type'] = rr.headers.get('content-type'); b = new Uint8Array(await rr.arrayBuffer()); headers['content-length'] = String(b.length); }
  if (cookie) headers.cookie = cookie;
  if (admin) headers.cookie = ADM;
  const r = await worker.fetch(new Request(ORIGIN + path, { method, headers, body: b }), env, { waitUntil() {} });
  let json = {};
  if ((r.headers.get('content-type') || '').includes('json')) try { json = await r.json(); } catch {}
  const sc = r.headers.get('set-cookie') || '', m = sc.match(/__Host-yp=([a-f0-9]{64})/);
  return { status: r.status, json, cookie: m ? '__Host-yp=' + m[1] : cookie };
}
let pass = 0, fail = 0;
const ck = (n, v, x = '') => { console.log((v ? 'OK    ' : 'FALHA ') + n + (v ? '' : '  ' + (typeof x === 'string' ? x : JSON.stringify(x)))); v ? pass++ : fail++; };
const sec = t => console.log('\n— ' + t);
const q1 = (sql, ...a) => db.raw.prepare(sql).get(...a);
const qa = (sql, ...a) => db.raw.prepare(sql).all(...a);
const RELAX = 'Massagem relaxante + Ventosaterapia', ALIVIO = 'Liberação miofascial + Ventosaterapia', INTEG = 'Ventosa + Liberação + Dry needling';
const recife = (ms = Date.now()) => new Date(ms - 3 * 3600e3).toISOString().slice(0, 10);
const dia = n => recife(Date.now() + n * 864e5);
const png = new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10, 0, 0, 0, 13, 73, 72, 68, 82, 255, 0, 1, 2, 3]);
const pedido = (whatsapp, extra = {}) => call('POST', '/api/lead', { body: { nome: 'Paciente ' + whatsapp.slice(-4), whatsapp, endereco: 'Rua Exemplo, 10', bairro: 'Casa Amarela', servico: RELAX, consent: true, cf: 'tok', ...extra } });
const leadDe = w => q1('SELECT * FROM leads WHERE whatsapp=? ORDER BY id DESC LIMIT 1', w);
const pk = id => q1('SELECT * FROM pacotes WHERE id=?', id);
const lanc = ref => q1('SELECT * FROM lancamentos WHERE referencia=?', ref);
const dadosAdm = async () => (await call('GET', '/api/admin/dados', { admin: true })).json;
const pkAdm = async id => (await dadosAdm()).pacotes.find(x => x.id === id);
const confirmar = (id, extra = {}) => call('POST', '/api/admin/lead', { admin: true, body: { id, status: 'Agendado', notas: '', deslocamento: 15, ...extra } });
const mudarLead = (id, status, extra = {}) => call('POST', '/api/admin/lead', { admin: true, body: { id, status, notas: '', ...extra } });
const enviarComprovante = (cookie, id, tambem = []) => { const f = new FormData(); f.append('lancamento_id', String(id)); if (tambem.length) f.append('tambem', tambem.join(',')); f.append('arquivo', new Blob([png], { type: 'image/png' }), 'pix.png'); return call('POST', '/api/paciente/comprovante', { cookie, form: f }); };
const avisosTxt = pid => qa('SELECT texto FROM portal_avisos WHERE paciente_id=? ORDER BY id', pid).map(x => x.texto).join(' | ');
async function contaPaciente(pid, senha = 'SenhaPacote#2026') { const inv = await call('POST', '/api/admin/convite', { admin: true, body: { paciente_id: pid } }); const a = await call('POST', '/api/paciente/ativar', { body: { token: inv.json.url.split('ativar=')[1], senha } }); return a.cookie; }

await call('GET', '/api/public');
// Agenda aberta nos próximos 60 dias, de hora em hora, para os testes.
{ const itens = []; for (let n = 2; n <= 60; n++) for (const h of ['08:00', '10:00', '12:00', '14:00', '16:00', '18:00', '20:00']) itens.push({ dia: dia(n), hora: h });
  for (let k = 0; k < itens.length; k += 290) await call('POST', '/api/admin/horarios', { admin: true, body: { acao: 'abrir', itens: itens.slice(k, k + 290) } }); }

sec('1. Preços e catálogo');
let pub = (await call('GET', '/api/public')).json;
ck('preço avulso do Relaxamento agora é R$ 60 (Alívio 80, Integrada 120)', pub.precos[RELAX] === 60 && pub.precos[ALIVIO] === 80 && pub.precos[INTEG] === 120, pub.precos);
ck('catálogo padrão tem 9 pacotes (3 atendimentos × Essencial/Equilíbrio/Completo)', pub.catalogo.length === 9);
const tabela = { [RELAX]: [228, 440, 630], [ALIVIO]: [300, 570, 820], [INTEG]: [380, 720, 1020] };
ck('valores da tabela batem com o pedido', Object.entries(tabela).every(([s, v]) => ['essencial', 'equilibrio', 'completo'].every((p, j) => pub.catalogo.find(x => x.servico === s && x.plano === p).valor === v[j])));
ck('sessões 4/8/12 e validades 45/90/120 dias', ['essencial', 'equilibrio', 'completo'].every((p, j) => pub.catalogo.filter(x => x.plano === p).every(x => x.sessoes === [4, 8, 12][j] && x.validade === [45, 90, 120][j])));
ck('Equilíbrio é o destaque ("Mais escolhido")', pub.catalogo.filter(x => x.destaque).every(x => x.plano === 'equilibrio') && pub.catalogo.filter(x => x.destaque).length === 3);
ck('cada item traz o preço avulso para mostrar riscado e calcular a economia', pub.catalogo.every(x => x.avulso === pub.precos[x.servico]));
let r = await call('POST', '/api/admin/catalogo', { admin: true, body: { itens: [{ id: 's1-essencial', valor: -5, sessoes: 4, validade: 45, ativo: 1 }] } });
ck('catálogo recusa valor inválido (400)', r.status === 400);
r = await call('POST', '/api/admin/catalogo', { admin: true, body: { itens: [{ id: 'inventado', valor: 10, sessoes: 4, validade: 45, ativo: 1 }] } });
ck('catálogo recusa item que não existe (400)', r.status === 400);
r = await call('POST', '/api/admin/catalogo', { body: { itens: [] } });
ck('catálogo só pode ser editado com login da Yasmim (401)', r.status === 401);

sec('2. P1 — pedido de pacote pelo site (cria só o pedido)');
// Pedido feito ANTES de mudar o catálogo: deve manter a cópia antiga.
r = await pedido('81990000001', { pacote: 's1-essencial', horario: dia(3) + 'T10:00' });
const LA = leadDe('81990000001');
ck('pedido com pacote é aceito e reserva o horário', r.status === 200 && LA.hdia === dia(3) && LA.status === 'Novo');
const snapA = JSON.parse(LA.pac_snap);
ck('o pedido guarda uma cópia do pacote (preço, sessões, validade)', snapA.valor === 228 && snapA.sessoes === 4 && snapA.validade === 45 && snapA.avulso === 60);
ck('P1 NÃO cria pacote nem cobrança', !q1('SELECT id FROM pacotes WHERE lead_id=?', LA.id) && !q1("SELECT id FROM lancamentos WHERE referencia LIKE ?", '%:' + LA.id));
r = await pedido('81990000002', { pacote: 's2-equilibrio', horario: dia(3) + 'T14:00' });
ck('pacote de outro atendimento é recusado (400)', r.status === 400 && r.json.erro === 'pacote_indisponivel');
r = await pedido('81990000003', { pacote: 's9-nada', horario: dia(3) + 'T14:00' });
ck('pacote inexistente é recusado (400)', r.status === 400);
// Muda o catálogo: Essencial do Relaxamento passa a R$ 240 e o Completo do Alívio sai do ar.
r = await call('POST', '/api/admin/catalogo', { admin: true, body: { itens: [{ id: 's1-essencial', valor: 240, sessoes: 4, validade: 45, ativo: 1 }, { id: 's2-completo', valor: 820, sessoes: 12, validade: 120, ativo: 0 }] } });
pub = (await call('GET', '/api/public')).json;
ck('catálogo editado no painel vale para o site', r.status === 200 && pub.catalogo.find(x => x.id === 's1-essencial').valor === 240 && !pub.catalogo.find(x => x.id === 's2-completo'));
r = await pedido('81990000004', { servico: ALIVIO, pacote: 's2-completo', horario: dia(3) + 'T16:00' });
ck('pacote desativado não pode ser pedido (400)', r.status === 400);

sec('3. P2b — Yasmim recusa a solicitação');
r = await pedido('81990000005', { pacote: 's1-completo', horario: dia(4) + 'T08:00' });
const LR = leadDe('81990000005');
r = await mudarLead(LR.id, 'Cancelado', { motivo: 'Sem agenda nesse bairro' });
ck('recusa: pedido Cancelado, horário liberado e nada cobrado', r.status === 200 && leadDe('81990000005').status === 'Cancelado' && !q1('SELECT id FROM pacotes WHERE lead_id=?', LR.id) && !q1("SELECT id FROM lancamentos WHERE referencia=?", 'lead:' + LR.id));
ck('recusa guarda o motivo', leadDe('81990000005').motivo === 'Sem agenda nesse bairro');
r = await pedido('81990000006', { pacote: 's1-essencial', horario: dia(4) + 'T08:00' });
ck('horário da recusa volta a ficar livre para outro pedido', r.status === 200);

sec('4. P2 — Yasmim confirma (paciente sem conta, ação idempotente)');
r = await confirmar(LA.id);
let L = leadDe('81990000001');
const P = pk(L.pacote_id);
ck('confirmar cria o paciente com os dados do pedido', r.status === 200 && L.paciente_id && q1('SELECT nome FROM pacientes WHERE id=?', L.paciente_id).nome === 'Paciente 0001');
ck('confirmar cria o pacote "Aguardando pagamento" com a CÓPIA antiga (R$ 228, não R$ 240)', P && P.status === 'aguardando_pagamento' && P.valor === 228 && P.total === 4 && P.validade === 45 && P.lead_id === LA.id);
ck('cria a cobrança do pacote (pendente, valor total)', lanc('pacote:' + P.id)?.status === 'pendente' && lanc('pacote:' + P.id).valor === 228);
ck('cria a cobrança do deslocamento da 1ª sessão (desl:)', lanc('desl:' + LA.id)?.status === 'pendente' && lanc('desl:' + LA.id).valor === 15);
ck('a 1ª sessão fica Agendada e reserva 1 do saldo', L.status === 'Agendado' && L.pacote_id === P.id);
let PA = await pkAdm(P.id);
ck('saldo calculado no servidor: 4 − 0 consumidas − 1 reservada = 3', PA.saldo === 3 && PA.reservadas === 1 && PA.consumidas === 0, PA);
ck('histórico do pacote registra a criação', qa('SELECT acao FROM pacote_historico WHERE pacote_id=?', P.id).some(x => x.acao === 'criado'));
await confirmar(LA.id); await confirmar(LA.id);
ck('duplo clique em Confirmar não duplica pacote nem cobranças', qa('SELECT id FROM pacotes WHERE lead_id=?', LA.id).length === 1 && qa("SELECT id FROM lancamentos WHERE referencia IN (?,?,?)", 'pacote:' + P.id, 'desl:' + LA.id, 'lead:' + LA.id).length === 3);
ck('paciente recebe o aviso de confirmação com o total a pagar (pacote + deslocamento)', /1ª sessão do pacote Essencial.*R\$ 243,00/.test(avisosTxt(L.paciente_id)), avisosTxt(L.paciente_id));
const PID = L.paciente_id;
ck('paciente sem conta: ainda não tem acesso (o painel oferece o convite)', !q1('SELECT 1 FROM portal_contas WHERE paciente_id=?', PID));
const CK = await contaPaciente(PID);
let PD = (await call('GET', '/api/paciente/dados', { cookie: CK })).json;
let PP = PD.pacotes.find(x => x.id === P.id);
ck('com o convite, o paciente vê o pacote aguardando pagamento e o saldo', PP && PP.situacao === 'aguardando_pagamento' && PP.saldo === 3 && PP.reservadas === 1);

sec('5. P3/P4 — comprovante (um Pix quita pacote + deslocamento), recusa e aprovação');
const LP = lanc('pacote:' + P.id), LD = lanc('desl:' + LA.id);
const outro = await pedido('81990000009', { horario: dia(5) + 'T20:00' });
const LX = leadDe('81990000009'); await call('POST', '/api/admin/paciente', { admin: true, body: { nome: 'Outro Paciente', whatsapp: '81990000009' } }); await confirmar(LX.id); const PIDX = leadDe('81990000009').paciente_id; const CKX = await contaPaciente(PIDX, 'OutraSenha#2026');
r = await enviarComprovante(CKX, lanc('desl:' + LX.id).id, [LP.id]);
ck('IDOR: paciente não consegue anexar comprovante na cobrança de outro (404)', r.status === 404 && lanc('pacote:' + P.id).status === 'pendente');
r = await enviarComprovante(CK, LP.id, [LD.id]);
ck('P3: um comprovante quita os dois lançamentos', r.status === 200 && r.json.quitando === 2 && lanc('pacote:' + P.id).status === 'comprovante_enviado' && lanc('desl:' + LA.id).status === 'comprovante_enviado');
ck('P3: pacote vai para "Em conferência"', pk(P.id).status === 'em_conferencia');
ck('os dois comprovantes ficam no mesmo lote', new Set(qa('SELECT lote FROM comprovantes WHERE lancamento_id IN (?,?)', LP.id, LD.id).map(x => x.lote)).size === 1);
r = await call('POST', '/api/admin/lancamento', { admin: true, body: { id: LP.id, acao: 'recusar', motivo: 'Valor diferente do total' } });
ck('P4b: recusar volta os dois para pendente e o pacote para "Aguardando pagamento"', r.status === 200 && lanc('pacote:' + P.id).status === 'pendente' && lanc('desl:' + LA.id).status === 'pendente' && pk(P.id).status === 'aguardando_pagamento');
PD = (await call('GET', '/api/paciente/dados', { cookie: CK })).json;
ck('P4b: o paciente vê o motivo da recusa', PD.pacotes.find(x => x.id === P.id).pagamento_motivo === 'Valor diferente do total' && /não foi aceito: Valor diferente/.test(avisosTxt(PID)));
r = await call('POST', '/api/admin/lancamento', { admin: true, body: { id: LP.id, acao: 'aprovar' } });
ck('aprovar sem comprovante em conferência é recusado (409)', r.status === 409);
r = await enviarComprovante(CK, LP.id, [LD.id]);
ck('P4b: paciente reenvia o comprovante', r.status === 200 && pk(P.id).status === 'em_conferencia');
r = await call('POST', '/api/admin/lancamento', { admin: true, body: { id: LD.id, acao: 'aprovar' } });
PA = await pkAdm(P.id);
ck('P4a: aprovar (por qualquer item do lote) quita os dois e ativa o pacote', r.status === 200 && r.json.itens === 2 && lanc('pacote:' + P.id).status === 'pago' && lanc('desl:' + LA.id).status === 'pago' && PA.status === 'ativo');
ck('P4a: a validade começa a contar no pagamento (hoje + 45 dias)', PA.vence === dia(45) && PA.pago_em > 0, PA.vence);
ck('P4a: aviso de pacote ativo com a validade', /pacote Essencial .* está ativo e vale até/.test(avisosTxt(PID)));
r = await enviarComprovante(CK, LP.id);
ck('cobrança já paga não aceita novo comprovante (409)', r.status === 409);

sec('6. Máquina do LANÇAMENTO — setas proibidas');
r = await call('POST', '/api/admin/lancamento', { admin: true, body: { id: LP.id, status: 'comprovante_enviado' } });
ck('pago → em conferência é recusado (409)', r.status === 409 && r.json.erro === 'transicao_invalida');
r = await call('POST', '/api/admin/lancamento', { admin: true, body: { id: LP.id, status: 'estornado' } });
ck('estorno do pacote só pelo "Encerrar com devolução" (409)', r.status === 409);
const LC = q1("SELECT id FROM lancamentos WHERE referencia=?", 'desl:' + LX.id);
await call('POST', '/api/admin/lancamento', { admin: true, body: { id: LC.id, status: 'cancelado' } });
r = await call('POST', '/api/admin/lancamento', { admin: true, body: { id: LC.id, status: 'pago' } });
ck('cancelado → pago é recusado (409)', r.status === 409);
r = await call('POST', '/api/admin/lancamento', { admin: true, body: { id: LC.id, status: 'pendente' } });
ck('cancelado → pendente é recusado (409)', r.status === 409);
const LM = (await call('POST', '/api/admin/lancamento', { admin: true, body: { criar: 1, paciente_id: PIDX, descricao: 'Teste estorno', valor: 30, pago: true } })).json.id;
r = await call('POST', '/api/admin/lancamento', { admin: true, body: { id: LM, status: 'estornado' } });
ck('pago → estornado é permitido', r.status === 200 && q1('SELECT status FROM lancamentos WHERE id=?', LM).status === 'estornado');
r = await call('POST', '/api/admin/lancamento', { admin: true, body: { id: LM, status: 'pendente' } });
ck('estornado → pendente é recusado (409)', r.status === 409);
r = await call('POST', '/api/admin/lancamento', { admin: true, body: { id: LP.id, status: 'pendente' } });
ck('desfazer o pagamento de pacote sem sessão usada volta para "Aguardando pagamento"', r.status === 200 && pk(P.id).status === 'aguardando_pagamento' && pk(P.id).vence === '');
r = await call('POST', '/api/admin/lancamento', { admin: true, body: { id: LP.id, status: 'pago' } });
ck('marcar pago de novo reativa o pacote', r.status === 200 && pk(P.id).status === 'ativo');

sec('7. P5 — próximas sessões pela Área do paciente (saldo atômico)');
const agendarS = (cookie, horario, pacote_id = P.id, servico = RELAX) => call('POST', '/api/paciente/agendar', { cookie, body: { servico, horario, pacote_id } });
r = await agendarS(CK, dia(6) + 'T10:00');
const S2 = q1('SELECT * FROM leads WHERE paciente_id=? ORDER BY id DESC LIMIT 1', PID);
PA = await pkAdm(P.id);
ck('sessão do pacote solicitada reserva 1 do saldo (saldo 2)', r.status === 200 && S2.pacote_id === P.id && S2.status === 'Novo' && PA.saldo === 2 && PA.reservadas === 2, PA);
ck('pedido de sessão do pacote não gera cobrança de atendimento', lanc('lead:' + S2.id)?.status === 'incluido_no_pacote' && lanc('lead:' + S2.id).valor === 0);
r = await agendarS(CK, dia(6) + 'T14:00', P.id, ALIVIO);
ck('pacote não cobre outro atendimento (409)', r.status === 409 && r.json.erro === 'pacote_nao_cobre_servico');
r = await agendarS(CK, dia(50) + 'T10:00');
ck('data depois da validade é recusada (409)', r.status === 409 && r.json.erro === 'data_fora_da_validade');
r = await agendarS(CKX, dia(7) + 'T10:00');
ck('IDOR: outro paciente não usa este pacote', r.status === 400 && r.json.erro === 'pacote_indisponivel');
// Duas abas disputando o ÚLTIMO saldo: deixa 1 de saldo e manda dois pedidos ao mesmo tempo.
db.raw.prepare('UPDATE pacotes SET total=3 WHERE id=?').run(P.id);
const [a1, a2] = await Promise.all([agendarS(CK, dia(8) + 'T10:00'), agendarS(CK, dia(9) + 'T10:00')]);
ck('duas abas disputando o último saldo: só uma consegue', [a1.status, a2.status].sort().join(',') === '200,409', [a1.status, a2.status, a1.json, a2.json]);
PA = await pkAdm(P.id);
ck('saldo nunca fica negativo', PA.saldo === 0 && PA.reservadas === 3, PA);
r = await agendarS(CK, dia(10) + 'T10:00');
ck('sem saldo, novo pedido é recusado (409)', r.status === 409);
db.raw.prepare('UPDATE pacotes SET total=4 WHERE id=?').run(P.id);
const S3 = q1("SELECT * FROM leads WHERE paciente_id=? AND status='Novo' AND pacote_id=? AND id<>? ORDER BY id DESC LIMIT 1", PID, P.id, S2.id);
r = await mudarLead(S3.id, 'Cancelado', { motivo: 'Feriado' });
PA = await pkAdm(P.id);
ck('Yasmim recusa a sessão → saldo devolvido', r.status === 200 && PA.saldo === 2 && PA.reservadas === 2, PA);
r = await agendarS(CK, dia(11) + 'T10:00');
const S4 = q1('SELECT * FROM leads WHERE paciente_id=? ORDER BY id DESC LIMIT 1', PID);
db.raw.prepare('UPDATE leads SET reserva_expira=? WHERE id=?').run(Date.now() - 1000, S4.id);
await dadosAdm();
PA = await pkAdm(P.id);
ck('pedido de sessão que expira sem confirmação → Cancelado e saldo devolvido', leadDe(S4.whatsapp) && q1('SELECT status FROM leads WHERE id=?', S4.id).status === 'Cancelado' && PA.saldo === 2, PA);
r = await confirmar(S2.id, { deslocamento: 12 });
ck('Yasmim confirma a sessão 2 e informa o deslocamento daquela visita (cobrado à parte)', r.status === 200 && leadDe(S2.whatsapp) && q1('SELECT status FROM leads WHERE id=?', S2.id).status === 'Agendado' && lanc('desl:' + S2.id)?.valor === 12 && lanc('desl:' + S2.id).status === 'pendente');

sec('8. Máquina da SOLICITAÇÃO (pedido de pacote) — setas proibidas');
r = await mudarLead(S2.id, 'Novo');
ck('Confirmado → Aguardando confirmação é recusado (409)', r.status === 409 && r.json.erro === 'transicao_invalida');
r = await mudarLead(S3.id, 'Agendado');
ck('Cancelado → Confirmado é recusado (409)', r.status === 409);
r = await pedido('81990000010', { pacote: 's1-equilibrio', horario: dia(12) + 'T08:00' });
const LN = leadDe('81990000010');
r = await mudarLead(LN.id, 'Concluído');
ck('Aguardando confirmação → Concluído é recusado (409)', r.status === 409);
r = await mudarLead(LN.id, 'Não compareceu');
ck('Aguardando confirmação → Não compareceu é recusado (409)', r.status === 409);
r = await mudarLead(LN.id, 'Em contato');
ck('Aguardando confirmação → Em contato é permitido', r.status === 200);

sec('9. P6 — consumo: realizada, falta, cancelamento ≥12h e <12h');
r = await mudarLead(LA.id, 'Concluído', { agendado: dia(3) + 'T10:00' });
PA = await pkAdm(P.id);
ck('Concluído consome a sessão (consumidas 1)', r.status === 200 && PA.consumidas === 1 && PA.reservadas === 1 && PA.saldo === 2, PA);
r = await mudarLead(LA.id, 'Agendado');
ck('Concluído → Confirmado é recusado (409)', r.status === 409);
r = await call('POST', '/api/admin/lancamento', { admin: true, body: { id: LP.id, status: 'pendente' } });
ck('desfazer o pagamento de pacote já em uso é recusado (409)', r.status === 409 && pk(P.id).status === 'ativo');
r = await mudarLead(S2.id, 'Não compareceu');
PA = await pkAdm(P.id);
ck('Não compareceu consome a sessão (consumidas 2)', r.status === 200 && PA.consumidas === 2 && PA.saldo === 2, PA);
r = await agendarS(CK, dia(13) + 'T10:00');
const S5 = q1('SELECT * FROM leads WHERE paciente_id=? ORDER BY id DESC LIMIT 1', PID); await confirmar(S5.id, { deslocamento: 0 });
r = await call('POST', '/api/paciente/solicitacao', { cookie: CK, body: { id: S5.id } });
PA = await pkAdm(P.id);
ck('paciente cancela com ≥12h → saldo devolvido', r.status === 200 && PA.consumidas === 2 && PA.saldo === 2, PA);
r = await agendarS(CK, dia(14) + 'T10:00');
const S6 = q1('SELECT * FROM leads WHERE paciente_id=? ORDER BY id DESC LIMIT 1', PID); await confirmar(S6.id, { deslocamento: 0 });
{ const t = new Date(Date.now() + 5 * 3600e3 - 3 * 3600e3); db.raw.prepare('UPDATE leads SET hdia=?,hhora=? WHERE id=?').run(t.toISOString().slice(0, 10), t.toISOString().slice(11, 16), S6.id); }
r = await call('POST', '/api/paciente/solicitacao', { cookie: CK, body: { id: S6.id } });
ck('paciente cancela com <12h: o sistema AVISA antes (409 cancelamento_tardio) e não cancela', r.status === 409 && r.json.erro === 'cancelamento_tardio' && q1('SELECT status FROM leads WHERE id=?', S6.id).status === 'Agendado');
r = await call('POST', '/api/paciente/solicitacao', { cookie: CK, body: { id: S6.id, ciente: true } });
PA = await pkAdm(P.id);
ck('paciente confirma o cancelamento <12h → a sessão é consumida (consumidas 3)', r.status === 200 && PA.consumidas === 3 && PA.saldo === 1, PA);

sec('10. P7/P8 — penúltima sessão, renovação e saldo 0');
ck('P7: na penúltima sessão consumida, aviso "Renove agora e mantenha o mesmo valor"', /Renove agora e mantenha o mesmo valor/.test(avisosTxt(PID)));
ck('o aviso de renovação vai uma vez só', (avisosTxt(PID).match(/Renove agora/g) || []).length === 1);
r = await agendarS(CK, dia(15) + 'T10:00');
const S7 = q1('SELECT * FROM leads WHERE paciente_id=? ORDER BY id DESC LIMIT 1', PID); await confirmar(S7.id, { deslocamento: 0 });
r = await mudarLead(S7.id, 'Concluído', { agendado: dia(15) + 'T10:00' });
PA = await pkAdm(P.id);
ck('P8: saldo 0 → pacote Concluído', r.status === 200 && PA.status === 'concluido' && PA.saldo === 0 && PA.consumidas === 4, PA);
r = await agendarS(CK, dia(16) + 'T10:00');
ck('pacote concluído não aceita nova sessão (409)', r.status === 409 && r.json.erro === 'pacote_nao_ativo');
r = await call('POST', '/api/admin/pacote', { admin: true, body: { id: P.id, acao: 'prorrogar' } });
ck('Concluído → prorrogar é recusado (409)', r.status === 409);
r = await call('POST', '/api/admin/pacote', { admin: true, body: { id: P.id, acao: 'encerrar' } });
ck('Concluído → encerrar com devolução é recusado (409)', r.status === 409);
r = await pedido('81990000001', { pacote: 's1-essencial', horario: dia(17) + 'T10:00' });
ck('renovação (P7 → P1 do mesmo pacote) usa o preço ATUAL do catálogo', r.status === 200 && JSON.parse(leadDe('81990000001').pac_snap).valor === 240);

sec('11. Pacote vencido, prorrogação (P9) e encerrar com devolução (P10)');
const CKB = CK;
let rb = await call('POST', '/api/paciente/agendar', { cookie: CKB, body: { servico: ALIVIO, horario: dia(18) + 'T10:00', pacote: 's2-equilibrio' } });
const LB = q1('SELECT * FROM leads WHERE paciente_id=? ORDER BY id DESC LIMIT 1', PID);
ck('P1 pela Área do paciente: pedido de pacote sem cobrança', rb.status === 200 && JSON.parse(LB.pac_snap).valor === 570 && !lanc('lead:' + LB.id));
await confirmar(LB.id, { deslocamento: 20 });
const PB = pk(q1('SELECT pacote_id FROM leads WHERE id=?', LB.id).pacote_id);
ck('paciente que já tem cadastro é vinculado pelo WhatsApp (não duplica)', PB.paciente_id === PID && qa("SELECT id FROM pacientes WHERE whatsapp LIKE '%990000001'").length === 1);
await call('POST', '/api/admin/lancamento', { admin: true, body: { id: lanc('pacote:' + PB.id).id, status: 'pago', forma_pagamento: 'Pix' } });
ck('pagamento marcado direto pela Yasmim também ativa o pacote', pk(PB.id).status === 'ativo' && pk(PB.id).vence === dia(90));
r = await call('POST', '/api/paciente/agendar', { cookie: CKB, body: { servico: ALIVIO, horario: dia(20) + 'T10:00', pacote_id: PB.id } });
const LB2 = q1('SELECT * FROM leads WHERE paciente_id=? ORDER BY id DESC LIMIT 1', PID); await confirmar(LB2.id, { deslocamento: 0 });
await mudarLead(LB.id, 'Concluído', { agendado: dia(18) + 'T10:00' });
db.raw.prepare('UPDATE pacotes SET vence=? WHERE id=?').run(dia(-1), PB.id);
PD = (await call('GET', '/api/paciente/dados', { cookie: CKB })).json;
ck('P8: validade passou → Vencido (checagem automática)', pk(PB.id).status === 'vencido' && PD.pacotes.find(x => x.id === PB.id).situacao === 'vencido');
ck('aviso de vencimento enviado ao paciente', /validade do seu pacote Equilíbrio terminou/.test(avisosTxt(PID)));
ck('sessão futura já confirmada continua mantida', q1('SELECT status FROM leads WHERE id=?', LB2.id).status === 'Agendado');
r = await call('POST', '/api/paciente/agendar', { cookie: CKB, body: { servico: ALIVIO, horario: dia(21) + 'T10:00', pacote_id: PB.id } });
ck('pacote vencido bloqueia novas sessões (409)', r.status === 409 && r.json.erro === 'pacote_vencido');
r = await call('POST', '/api/admin/pacote', { admin: true, body: { id: PB.id, acao: 'prorrogar' } });
ck('P9: prorrogar +15 dias reativa o pacote vencido', r.status === 200 && pk(PB.id).vence === dia(14) && pk(PB.id).status === 'ativo' && pk(PB.id).prorrogado === 1);
ck('P9: prorrogação fica no histórico e o paciente é avisado', qa('SELECT acao FROM pacote_historico WHERE pacote_id=?', PB.id).some(x => x.acao === 'prorrogado') && /prorrogou seu pacote/.test(avisosTxt(PID)));
r = await call('POST', '/api/admin/pacote', { admin: true, body: { id: PB.id, acao: 'prorrogar' } });
ck('P9: só pode prorrogar 1 vez (409)', r.status === 409 && r.json.erro === 'ja_prorrogado');
r = await call('POST', '/api/admin/pacote', { admin: true, body: { id: PB.id, acao: 'encerrar', previa: true } });
ck('P10: mostra o cálculo antes de confirmar (570 − 1 × 80 = 490)', r.status === 200 && r.json.pago === 570 && r.json.consumidas === 1 && r.json.avulso === 80 && r.json.devolucao === 490 && pk(PB.id).status === 'ativo', r.json);
r = await call('POST', '/api/admin/pacote', { admin: true, body: { id: PB.id, acao: 'encerrar' } });
ck('P10: encerra com devolução e registra o lançamento "estornado"', r.status === 200 && pk(PB.id).status === 'encerrado_devolucao' && lanc('devol:' + PB.id)?.status === 'estornado' && lanc('devol:' + PB.id).valor === 490);
ck('P10: libera os horários reservados do pacote', q1('SELECT status FROM leads WHERE id=?', LB2.id).status === 'Cancelado');
r = await call('POST', '/api/admin/pacote', { admin: true, body: { id: PB.id, acao: 'encerrar' } });
ck('encerrar duas vezes é recusado (409) e não duplica a devolução', r.status === 409 && qa("SELECT id FROM lancamentos WHERE referencia=?", 'devol:' + PB.id).length === 1);
r = await call('POST', '/api/admin/pacote', { admin: true, body: { id: PB.id, acao: 'prorrogar' } });
ck('Encerrado → prorrogar é recusado (409)', r.status === 409);
{ // devolução mínima R$ 0
  const p3 = (await call('POST', '/api/admin/pacote', { admin: true, body: { paciente_id: PID, item: 's1-essencial', valor: 100 } })).json.id;
  await call('POST', '/api/admin/lancamento', { admin: true, body: { id: lanc('pacote:' + p3).id, status: 'pago' } });
  for (let n = 0; n < 2; n++) await call('POST', '/api/admin/sessao', { admin: true, body: { paciente_id: PID, pacote_id: p3, servico: RELAX, data: dia(0) } });
  r = await call('POST', '/api/admin/pacote', { admin: true, body: { id: p3, acao: 'encerrar', previa: true } });
  ck('P10: devolução nunca fica negativa (100 − 2 × 60 → R$ 0)', r.json.devolucao === 0, r.json);
  ck('criação manual na ficha escolhendo do catálogo copia sessões e validade', pk(p3).total === 4 && pk(p3).validade === 45 && pk(p3).plano === 'essencial');
}

sec('12. P11 — cancelamento antes do pagamento (paciente e Yasmim)');
r = await pedido('81990000020', { pacote: 's3-essencial', servico: INTEG, horario: dia(22) + 'T10:00' });
const LQ = leadDe('81990000020'); await confirmar(LQ.id);
const PQ = pk(leadDe('81990000020').pacote_id), PIDQ = leadDe('81990000020').paciente_id, CKQ = await contaPaciente(PIDQ, 'SenhaQ#2026xx');
r = await call('POST', '/api/paciente/pacote', { cookie: CKX, body: { id: PQ.id, acao: 'cancelar' } });
ck('IDOR: outro paciente não cancela este pacote (404)', r.status === 404 && pk(PQ.id).status === 'aguardando_pagamento');
r = await call('POST', '/api/paciente/pacote', { cookie: CKQ, body: { id: PQ.id, acao: 'cancelar' } });
ck('P11: paciente cancela antes de pagar → pacote e cobranças cancelados, horário liberado', r.status === 200 && pk(PQ.id).status === 'cancelado' && lanc('pacote:' + PQ.id).status === 'cancelado' && lanc('desl:' + LQ.id).status === 'cancelado' && leadDe('81990000020').status === 'Cancelado');
r = await call('POST', '/api/paciente/pacote', { cookie: CKQ, body: { id: PQ.id, acao: 'cancelar' } });
ck('Cancelado → cancelar de novo é recusado (409)', r.status === 409);
r = await pedido('81990000021', { pacote: 's3-completo', servico: INTEG, horario: dia(23) + 'T10:00' });
const LQ2 = leadDe('81990000021'); await confirmar(LQ2.id); const PQ2 = pk(leadDe('81990000021').pacote_id);
r = await mudarLead(LQ2.id, 'Cancelado', { motivo: 'Paciente desistiu' });
ck('P11: Yasmim cancela o pedido antes do pagamento → pacote cancelado', r.status === 200 && pk(PQ2.id).status === 'cancelado' && lanc('pacote:' + PQ2.id).status === 'cancelado');
r = await pedido('81990000022', { pacote: 's3-equilibrio', servico: INTEG, horario: dia(24) + 'T10:00' });
const LQ3 = leadDe('81990000022'); await confirmar(LQ3.id); const PQ3 = pk(leadDe('81990000022').pacote_id);
r = await call('POST', '/api/admin/pacote', { admin: true, body: { id: PQ3.id, acao: 'prorrogar' } });
ck('Aguardando pagamento → prorrogar é recusado (409)', r.status === 409);
r = await call('POST', '/api/admin/pacote', { admin: true, body: { id: PQ3.id, acao: 'encerrar' } });
ck('Aguardando pagamento → encerrar com devolução é recusado (409)', r.status === 409);
r = await call('POST', '/api/admin/pacote', { admin: true, body: { id: PQ3.id, acao: 'cancelar', motivo: 'Combinado' } });
ck('P11: Yasmim cancela o pacote no painel', r.status === 200 && pk(PQ3.id).status === 'cancelado' && q1('SELECT status FROM leads WHERE id=?', LQ3.id).status === 'Cancelado');
const PB2 = pk(PB.id);
r = await call('POST', '/api/admin/pacote', { admin: true, body: { id: PB2.id, acao: 'cancelar' } });
ck('Encerrado → cancelar é recusado (409)', r.status === 409);
r = await call('POST', '/api/paciente/pacote', { cookie: CK, body: { id: P.id, acao: 'cancelar' } });
ck('paciente não cancela pacote já pago (409)', r.status === 409);
r = await call('POST', '/api/admin/pacote', { admin: true, body: { id: PB.id, ativo: 0 } });
ck('pacote novo não usa o "arquivar" antigo: só as ações da máquina (409)', r.status === 409);

sec('13. P4c — pagamento pendente a 24h da 1ª sessão (a Yasmim decide; nada é cancelado sozinho)');
r = await pedido('81990000030', { pacote: 's1-equilibrio', horario: dia(2) + 'T20:00' });
const LW = leadDe('81990000030'); await confirmar(LW.id);
{ const t = new Date(Date.now() + 20 * 3600e3 - 3 * 3600e3); db.raw.prepare('UPDATE leads SET hdia=?,hhora=? WHERE id=?').run(t.toISOString().slice(0, 10), t.toISOString().slice(11, 16), LW.id); }
const DW = await dadosAdm(); const PW = DW.pacotes.find(x => x.lead_id === LW.id);
ck('painel recebe o pacote aguardando pagamento e a sessão em menos de 24h (alerta em Hoje)', PW.situacao === 'aguardando_pagamento' && DW.leads.find(x => x.id === LW.id).status === 'Agendado');
await dadosAdm();
ck('o sistema NÃO cancela sozinho', leadDe('81990000030').status === 'Agendado' && pk(PW.id).status === 'aguardando_pagamento');

sec('14. Pedido avulso continua existindo');
r = await pedido('81990000040', { horario: dia(25) + 'T10:00' });
const LV = leadDe('81990000040');
ck('pedido avulso grava o preço do momento (R$ 60)', r.status === 200 && LV.valor === 60 && !LV.pac_snap);
await call('POST', '/api/admin/paciente', { admin: true, body: { nome: 'Paciente Avulso', whatsapp: '81990000040' } }); await confirmar(LV.id, { deslocamento: 10 });
ck('avulso confirmado gera cobrança de R$ 60 + deslocamento, sem pacote', lanc('lead:' + LV.id)?.valor === 60 && lanc('desl:' + LV.id)?.valor === 10 && !leadDe('81990000040').pacote_id);

sec('15. Dados no painel');
const DF = await dadosAdm();
ck('painel recebe catálogo, preços, histórico e nomes dos status', DF.catalogo.length === 9 && DF.precos[RELAX] === 60 && DF.pacote_historico.length > 5 && DF.pacote_status.ativo === 'Ativo');
ck('cada pacote vem com saldo, consumidas, reservadas e situação calculados no servidor', DF.pacotes.every(x => typeof x.saldo === 'number' && typeof x.consumidas === 'number' && x.situacao));

console.log(`\n${pass} passaram; ${fail} falharam.`);
process.exit(fail ? 1 : 0);
