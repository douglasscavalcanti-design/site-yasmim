// V68: ensaio completo de restauração da cópia de segurança (itens 7, 8 e 25 da revisão de 30/12/2026).
// Banco simulado, dados fictícios. Uso: node testes/v68-restauracao.mjs
import { makeD1 } from './d1shim.mjs';
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';
const ROOT = new URL('../', import.meta.url).pathname, TMP = fs.mkdtempSync('/tmp/yasmim-v68-');
fs.copyFileSync(ROOT + '_worker.js', TMP + '/worker.mjs');
const worker = (await import(TMP + '/worker.mjs')).default;
const ORIGIN = 'https://yasmim.test', SECRET = 'f'.repeat(40), db = makeD1(TMP + '/db.sqlite');
const env = { DB: db, ADMIN_USER: 'admin', ADMIN_KEY: 'k'.repeat(20), SESSION_SECRET: SECRET, TURNSTILE_SECRET: 'x', TURNSTILE_SITEKEY: 'y', ASSETS: { fetch: async () => new Response('nf', { status: 404 }) } };
const enc = new TextEncoder();
async function hmac(key, msg) { const k = await crypto.subtle.importKey('raw', enc.encode(key), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']); return [...new Uint8Array(await crypto.subtle.sign('HMAC', k, enc.encode(msg)))].map(x => x.toString(16).padStart(2, '0')).join(''); }
const i0 = Date.now(), e0 = i0 + 3600000, ADM = '__Host-ya=' + i0 + '.' + e0 + '.' + await hmac(SECRET, 'adm|' + i0 + '|' + e0);
let seq = 0;
async function call(w, envX, method, path, body) {
  const headers = { 'cf-connecting-ip': '10.9.0.' + (++seq % 250), cookie: ADM };
  if (body) { headers['content-type'] = 'application/json'; headers.origin = ORIGIN; headers['sec-fetch-site'] = 'same-origin'; }
  const r = await w.fetch(new Request(ORIGIN + path, { method, headers, body: body ? JSON.stringify(body) : undefined }), envX, { waitUntil() {} });
  const ct = r.headers.get('content-type') || '';
  return { status: r.status, json: ct.includes('json') ? await r.json() : null, bytes: ct.includes('json') ? null : new Uint8Array(await r.arrayBuffer()) };
}
let pass = 0, fail = 0;
function ck(n, v, x = '') { console.log((v ? 'OK    ' : 'FALHA ') + n + (v ? '' : '  ' + x)); v ? pass++ : fail++; }

await call(worker, env, 'GET', '/api/public');
const p = await call(worker, env, 'POST', '/api/admin/paciente', { nome: 'Paciente Cópia', whatsapp: '5581955550001' });
const pid = p.json.id;
db.raw.prepare("INSERT INTO fichas_saude(paciente_id,dados,aceite,criado,atualizado) VALUES(?,?,1,1,1)").run(pid, '{"obs":"' + 'x'.repeat(50000) + '"}');
const agora = Date.now();
const lid = Number(db.raw.prepare("INSERT INTO lancamentos(paciente_id,criado,descricao,tipo,valor,status,servico,sessoes,referencia,origem,atualizado) VALUES(?,?,?,?,?,?,?,?,?,?,?)").run(pid, agora, 'Sessão', 'avulso', 50, 'comprovante_enviado', 'x', 1, 'teste:1', 'admin', agora).lastInsertRowid);
// comprovante de ~300 KB guardado dentro do banco (o caso que estourava o limite de 100 mil bytes por comando)
const grande = new Uint8Array(300 * 1024); for (let i = 0; i < grande.length; i++) grande[i] = (i * 31 + 7) & 255; grande.set([37, 80, 68, 70, 45], 0); // começa com %PDF-
const b64 = Buffer.from(grande).toString('base64');
const cid = Number(db.raw.prepare("INSERT INTO comprovantes(lancamento_id,paciente_id,nome,mime,tamanho,arquivo,arquivo_b64,criado,enviado_por) VALUES(?,?,?,?,?,X'',?,?,?)").run(lid, pid, 'grande.pdf', 'application/pdf', grande.length, b64, agora, 'paciente').lastInsertRowid);
db.raw.prepare("INSERT INTO passkeys(id,area,dono,cred,chave,alg,contador,nome,criado,ultimo) VALUES(1,'paciente',?,'cred-teste','{}',-7,0,'x',1,1)").run('p:' + pid);

const dados = (await call(worker, env, 'POST', '/api/admin/copia', { parte: 'dados' })).json;
const mes = new Date(agora - 3 * 36e5).toISOString().slice(0, 7);
const comp = (await call(worker, env, 'POST', '/api/admin/copia', { parte: 'comprovantes', mes })).json;
ck('25. a cópia não leva as passkeys', dados && dados.tabelas && !('passkeys' in dados.tabelas) && !('passkey_desafios' in dados.tabelas));
ck('a cópia do mês traz o comprovante grande', comp && (comp.arquivos || []).some(x => x.id === cid && x.dados), JSON.stringify(comp && comp.arquivos && comp.arquivos.map(x => x.id)));

const { gerarSql, LIMITE_COMANDO, ehPrincipal } = await import(ROOT + 'ferramentas/restaurar-copia.mjs');
const sql = gerarSql(dados, [comp]);
const linhas = sql.split('\n').filter(Boolean);
const maior = Math.max(...linhas.map(l => Buffer.byteLength(l)));
ck('8. nenhum comando passa do limite do D1 (100 mil bytes)', maior < LIMITE_COMANDO, 'maior=' + maior);
// uma cópia antiga (feita antes da V68) que ainda tenha passkeys não as traz de volta
const sqlVelha = gerarSql({ ...dados, tabelas: { ...dados.tabelas, passkeys: [{ id: 9, area: 'paciente', dono: 'p:1', cred: 'velha' }] } }, [comp]);
ck('25. restaurar cópia antiga não revive passkey', !/(INTO|FROM) passkeys\b/.test(sqlVelha));

// Ensaio: banco novo, site abre uma vez (cria as tabelas), aplica comando por comando.
// outra cópia do programa (o site guarda na memória que já preparou o banco)
fs.copyFileSync(ROOT + '_worker.js', TMP + '/worker2.mjs');
const worker2 = (await import(TMP + '/worker2.mjs')).default;
const db2 = makeD1(TMP + '/novo.sqlite');
await call(worker2, { ...env, DB: db2 }, 'GET', '/api/public');
let erroAplicar = '';
for (const l of linhas) { if (l.startsWith('--')) continue; try { db2.raw.exec(l); } catch (e) { erroAplicar = e.message + ' :: ' + l.slice(0, 80); break; } }
ck('ensaio: todos os comandos aplicados no banco novo', !erroAplicar, erroAplicar);
const cont = (d, t) => d.raw.prepare('SELECT COUNT(*) n FROM ' + t).get().n;
ck('ensaio: mesmos pacientes, lançamentos e comprovantes', ['pacientes', 'lancamentos', 'comprovantes', 'fichas_saude'].every(t => cont(db2, t) === cont(db, t)));
ck('ensaio: ficha de saúde grande volta inteira', db2.raw.prepare('SELECT dados FROM fichas_saude WHERE paciente_id=?').get(pid).dados === db.raw.prepare('SELECT dados FROM fichas_saude WHERE paciente_id=?').get(pid).dados);
const r = await call(worker2, { ...env, DB: db2 }, 'GET', '/api/admin/comprovante/' + cid);
ck('ensaio: comprovante grande abre igual ao original no banco restaurado', r.status === 200 && r.bytes && r.bytes.length === grande.length && Buffer.compare(Buffer.from(r.bytes), Buffer.from(grande)) === 0, r.status + ' ' + (r.bytes && r.bytes.length));
ck('ensaio: passkey não volta', cont(db2, 'passkeys') === 0);

// 7. o script roda como programa (antes, no Windows, gerava arquivo vazio sem avisar)
ck('7. reconhece o próprio arquivo no Windows', ehPrincipal('file:///C:/Users/ya/site/ferramentas/restaurar-copia.mjs', 'C:\\Users\\ya\\site\\ferramentas\\restaurar-copia.mjs', 'win32') && !ehPrincipal('file:///C:/a/b.mjs', 'C:\\a\\outro.mjs', 'win32'));
fs.writeFileSync(TMP + '/copia.json', JSON.stringify(dados)); fs.writeFileSync(TMP + '/comp.json', JSON.stringify(comp));
const saida = execFileSync(process.execPath, ['../site/ferramentas/restaurar-copia.mjs'.replace('../site/', ROOT), TMP + '/copia.json', TMP + '/comp.json'], { cwd: TMP, maxBuffer: 64 * 1024 * 1024, stdio: ['ignore', 'pipe', 'pipe'] }).toString();
ck('7. rodando pelo terminal, gera o arquivo com os comandos', saida.length > 1000 && saida === sql, 'tamanho=' + saida.length);

console.log('\n' + pass + ' ok, ' + fail + ' falha(s)');
fs.rmSync(TMP, { recursive: true, force: true });
process.exit(fail ? 1 : 0);
