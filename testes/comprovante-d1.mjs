// Regressão do "comprovante abre em branco": o D1 real devolve colunas BLOB como array de números,
// o shim padrão devolve Uint8Array e por isso a falha não aparecia nos testes.
import { makeD1 } from './d1shim.mjs';
import fs from 'node:fs';
const ROOT=new URL('../',import.meta.url).pathname,TMP=fs.mkdtempSync('/tmp/yasmim-comp-');
fs.copyFileSync(ROOT+'_worker.js',TMP+'/worker.mjs');const worker=(await import(TMP+'/worker.mjs')).default;
const base=makeD1(TMP+'/db.sqlite');
const conv=r=>{if(r&&typeof r==='object')for(const k of Object.keys(r))if(r[k] instanceof Uint8Array)r[k]=Array.from(r[k]);return r};
const wrap=s=>({_s:s,bind:(...a)=>wrap(s.bind(...a)),run:()=>s.run(),first:async()=>conv(await s.first()),all:async()=>{const x=await s.all();x.results=x.results.map(conv);return x}});
const db={raw:base.raw,prepare:q=>wrap(base.prepare(q)),batch:l=>base.batch(l.map(w=>w._s))};
const ORIGIN='https://yasmim.test',SECRET='s'.repeat(40),env={DB:db,ADMIN_USER:'admin',ADMIN_KEY:'k'.repeat(20),SESSION_SECRET:SECRET,ASSETS:{fetch:async()=>new Response('nf',{status:404})}};
const enc=new TextEncoder();async function hmac(key,msg){const k=await crypto.subtle.importKey('raw',enc.encode(key),{name:'HMAC',hash:'SHA-256'},false,['sign']);return [...new Uint8Array(await crypto.subtle.sign('HMAC',k,enc.encode(msg)))].map(x=>x.toString(16).padStart(2,'0')).join('')}
const i=Date.now(),e=i+3600000,ADM='__Host-ya='+i+'.'+e+'.'+await hmac(SECRET,'adm|'+i+'|'+e);let seq=0;
async function raw(method,path,{body,form,cookie,admin=false}={}){const headers={'cf-connecting-ip':'10.2.0.'+(++seq),origin:ORIGIN,'sec-fetch-site':'same-origin'};let b;if(body!==undefined){headers['content-type']='application/json';b=JSON.stringify(body)}if(form){const rr=new Response(form);headers['content-type']=rr.headers.get('content-type');b=new Uint8Array(await rr.arrayBuffer());headers['content-length']=String(b.length)}if(cookie)headers.cookie=cookie;if(admin)headers.cookie=ADM;return worker.fetch(new Request(ORIGIN+path,{method,headers,body:b}),env,{waitUntil(){}})}
async function call(method,path,o={}){const r=await raw(method,path,o);let json={};try{json=await r.clone().json()}catch{}const sc=r.headers.get('set-cookie')||'',m=sc.match(/__Host-yp=([a-f0-9]{64})/);return {status:r.status,json,cookie:m?'__Host-yp='+m[1]:o.cookie,res:r}}
let pass=0,fail=0;const ck=(n,v)=>{console.log((v?'OK ':'FALHA ')+n);v?pass++:fail++};
const same=(a,b)=>a.length===b.length&&a.every((x,i)=>x===b[i]);
const pdf=new Uint8Array([...enc.encode('%PDF-1.4\n1 0 obj<<>>endobj\n%%EOF\n'),0,255,128,7,200]);
const png=new Uint8Array([137,80,78,71,13,10,26,10,0,0,0,13,73,72,68,82,255,0,1,2,3]);
const p=await call('POST','/api/admin/paciente',{admin:true,body:{nome:'Paciente Comprovante',whatsapp:'5581988880001'}}),pid=p.json.id;
const inv=await call('POST','/api/admin/convite',{admin:true,body:{paciente_id:pid}}),act=await call('POST','/api/paciente/ativar',{body:{token:inv.json.url.split('ativar=')[1],senha:'SenhaSegura#2026'}}),cookie=act.cookie;
const l1=await call('POST','/api/admin/lancamento',{admin:true,body:{criar:1,paciente_id:pid,descricao:'Sessão avulsa',tipo:'avulso',valor:50,sessoes:1}});
const l1id=l1.json.id||db.raw.prepare('SELECT id FROM lancamentos ORDER BY id DESC LIMIT 1').get().id;
const up=async(bytes,type,name,as='paciente')=>{const f=new FormData();f.append('lancamento_id',String(l1id));f.append('arquivo',new Blob([bytes],{type}),name);return as==='paciente'?call('POST','/api/paciente/comprovante',{cookie,form:f}):call('POST','/api/admin/comprovante',{admin:true,form:f})};
const u1=await up(pdf,'application/pdf','pix.pdf');ck('paciente anexa PDF',u1.status===200);
const id1=db.raw.prepare('SELECT id FROM comprovantes ORDER BY id DESC LIMIT 1').get().id;
let r=await raw('GET','/api/paciente/comprovante/'+id1,{cookie});let got=new Uint8Array(await r.arrayBuffer());
ck('PDF devolvido byte a byte (com D1 que entrega BLOB como array)',r.status===200&&same(got,pdf));
ck('Content-Type e inline corretos',r.headers.get('content-type')==='application/pdf'&&/^inline/.test(r.headers.get('content-disposition')));
const csp=r.headers.get('content-security-policy')||'';ck('CSP do arquivo não bloqueia o visualizador de PDF',!/object-src|default-src|sandbox/.test(csp)&&/frame-ancestors 'none'/.test(csp));
ck('arquivo não pode ser incorporado em outro site (X-Frame-Options)',(r.headers.get('x-frame-options')||'')==='DENY');
r=await raw('GET','/api/paciente/comprovante/'+id1+'?baixar=1',{cookie});ck('?baixar=1 força download',/^attachment/.test(r.headers.get('content-disposition')));
const u2=await up(png,'image/png','foto.png','admin');const id2=db.raw.prepare('SELECT id FROM comprovantes ORDER BY id DESC LIMIT 1').get().id;
r=await raw('GET','/api/admin/comprovante/'+id2,{admin:true});got=new Uint8Array(await r.arrayBuffer());ck('administração anexa e abre PNG corretamente',u2.status===200&&r.status===200&&same(got,png)&&r.headers.get('content-type')==='image/png');
// legado: linha antiga com BLOB e sem base64
db.raw.prepare("INSERT INTO comprovantes(lancamento_id,paciente_id,nome,mime,tamanho,arquivo,enviado_por,criado) VALUES(?,?,?,?,?,?,?,?)").run(l1id,pid,'antigo.pdf','application/pdf',pdf.length,pdf,'paciente',Date.now());
const idOld=db.raw.prepare('SELECT id FROM comprovantes ORDER BY id DESC LIMIT 1').get().id;
r=await raw('GET','/api/paciente/comprovante/'+idOld,{cookie});got=new Uint8Array(await r.arrayBuffer());ck('arquivo antigo (BLOB) continua abrindo',r.status===200&&same(got,pdf));
db.raw.prepare("INSERT INTO comprovantes(lancamento_id,paciente_id,nome,mime,tamanho,arquivo,enviado_por,criado) VALUES(?,?,?,?,?,?,?,?)").run(l1id,pid,'ruim.pdf','application/pdf',10,'texto qualquer','paciente',Date.now());
const idBad=db.raw.prepare('SELECT id FROM comprovantes ORDER BY id DESC LIMIT 1').get().id;
r=await raw('GET','/api/paciente/comprovante/'+idBad,{cookie});ck('arquivo corrompido devolve erro claro (não página branca)',r.status===422);
const other=await call('POST','/api/admin/paciente',{admin:true,body:{nome:'Outro',whatsapp:'5581988880002'}}),inv2=await call('POST','/api/admin/convite',{admin:true,body:{paciente_id:other.json.id}}),act2=await call('POST','/api/paciente/ativar',{body:{token:inv2.json.url.split('ativar=')[1],senha:'SenhaSegura#2026'}});
r=await raw('GET','/api/paciente/comprovante/'+id1,{cookie:act2.cookie});ck('outro paciente não acessa o comprovante',r.status===404);
r=await raw('GET','/api/paciente/comprovante/'+id1);ck('sem login não acessa',r.status===401);
// exclusão de lançamento
const mk=async(d,v,pago)=>{const x=await call('POST','/api/admin/lancamento',{admin:true,body:{criar:1,paciente_id:pid,descricao:d,tipo:'outro',valor:v,pago}});return x.json.id||db.raw.prepare('SELECT id FROM lancamentos ORDER BY id DESC LIMIT 1').get().id};
const lp=await mk('Pendente',10,false),lg=await mk('Pago',20,true);
let d=await call('POST','/api/admin/lancamento',{admin:true,body:{id:lp,apagar:1}});ck('exclui lançamento pendente',d.status===200&&!db.raw.prepare('SELECT id FROM lancamentos WHERE id=?').get(lp));
d=await call('POST','/api/admin/lancamento',{admin:true,body:{id:lg,apagar:1}});ck('lançamento pago exige confirmação extra (409)',d.status===409&&!!db.raw.prepare('SELECT id FROM lancamentos WHERE id=?').get(lg));
d=await call('POST','/api/admin/lancamento',{admin:true,body:{id:lg,apagar:1,confirmar_pago:true}});ck('lançamento pago excluído com confirmação',d.status===200&&!db.raw.prepare('SELECT id FROM lancamentos WHERE id=?').get(lg));
d=await call('POST','/api/admin/lancamento',{admin:true,body:{id:l1id,apagar:1,confirmar_pago:true}});ck('exclusão apaga também os comprovantes do lançamento',d.status===200&&db.raw.prepare('SELECT COUNT(*) n FROM comprovantes WHERE lancamento_id=?').get(l1id).n===0);
await call('POST','/api/admin/pacote',{admin:true,body:{paciente_id:pid,nome:'Pacote X',total:4,valor:200}});
const lpk=db.raw.prepare("SELECT id FROM lancamentos WHERE tipo='pacote' ORDER BY id DESC LIMIT 1").get().id;
d=await call('POST','/api/admin/lancamento',{admin:true,body:{id:lpk,apagar:1}});ck('lançamento de pacote ativo não pode ser excluído isoladamente (409)',d.status===409);
d=await call('POST','/api/admin/lancamento',{body:{id:lpk,apagar:1}});ck('sem login não exclui (401)',d.status===401);
console.log(`\n${pass} ok / ${fail} falhas`);process.exitCode=fail?1:0;
