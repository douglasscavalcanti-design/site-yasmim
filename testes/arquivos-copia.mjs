// V31 — Cópia de segurança do painel e comprovantes no armazenamento de arquivos (R2), com banco simulado e R2 simulado.
// Uso: node testes/arquivos-copia.mjs
import { makeD1 } from './d1shim.mjs';
import fs from 'node:fs';
const ROOT=new URL('../',import.meta.url).pathname,TMP=fs.mkdtempSync('/tmp/yasmim-arq-');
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
let pass=0,fail=0;const ck=(n,v,info)=>{console.log((v?'OK ':'FALHA ')+n+(v||info===undefined?'':' → '+JSON.stringify(info).slice(0,300)));v?pass++:fail++};
const same=(a,b)=>a.length===b.length&&a.every((x,i)=>x===b[i]);
const pdf=new Uint8Array([...enc.encode('%PDF-1.4\n1 0 obj<<>>endobj\n%%EOF\n'),0,255,128,7,200]);
const png=new Uint8Array([137,80,78,71,13,10,26,10,0,0,0,13,73,72,68,82,255,0,1,2,3]);
const jpg=new Uint8Array([255,216,255,224,0,16,74,70,73,70,0,1,9,8,7]);
// R2 simulado (mesma interface usada pelo site: put/get/head/delete)
const store=new Map();const R2={async put(k,v,o){const u=new Uint8Array(v instanceof ArrayBuffer?v:v.buffer?v.buffer.slice(v.byteOffset,v.byteOffset+v.byteLength):v);store.set(k,{b:u,t:o&&o.httpMetadata&&o.httpMetadata.contentType});return {key:k}},async get(k){const x=store.get(k);return x?{arrayBuffer:async()=>x.b.slice().buffer}:null},async head(k){return store.has(k)?{key:k}:null},async delete(k){store.delete(k)}};
const q1=(s,...a)=>db.raw.prepare(s).get(...a);
const p=await call('POST','/api/admin/paciente',{admin:true,body:{nome:'Paciente Cópia',whatsapp:'5581977770001'}}),pid=p.json.id;
const inv=await call('POST','/api/admin/convite',{admin:true,body:{paciente_id:pid}}),act=await call('POST','/api/paciente/ativar',{body:{token:inv.json.url.split('ativar=')[1],senha:'SenhaSegura#2026'}}),cookie=act.cookie;
const mk=async(d,v)=>{const x=await call('POST','/api/admin/lancamento',{admin:true,body:{criar:1,paciente_id:pid,descricao:d,tipo:'avulso',valor:v,sessoes:1}});return x.json.id||q1('SELECT id FROM lancamentos ORDER BY id DESC LIMIT 1').id};
const up=async(lid,bytes,type,name,as='paciente',tambem)=>{const f=new FormData();f.append('lancamento_id',String(lid));if(tambem)f.append('tambem',String(tambem));f.append('arquivo',new Blob([bytes],{type}),name);return as==='paciente'?call('POST','/api/paciente/comprovante',{cookie,form:f}):call('POST','/api/admin/comprovante',{admin:true,form:f})};
const lerPac=async id=>{const r=await raw('GET','/api/paciente/comprovante/'+id,{cookie});return {s:r.status,b:new Uint8Array(await r.arrayBuffer())}};

// 1) Sem armazenamento de arquivos: tudo como antes (dentro do banco)
const la=await mk('Sessão A',60);
let r=await up(la,pdf,'application/pdf','pix.pdf');const idA=q1('SELECT id FROM comprovantes ORDER BY id DESC LIMIT 1').id;
let row=q1('SELECT chave,arquivo_b64 FROM comprovantes WHERE id=?',idA);
ck('sem R2: comprovante continua sendo gravado no banco',r.status===200&&row.chave===''&&row.arquivo_b64.length>10,row);
let s=await call('POST','/api/admin/arquivos',{admin:true,body:{acao:'situacao'}});
ck('situação mostra armazenamento desligado e 1 comprovante no banco',s.status===200&&s.json.armazenamento===false&&s.json.no_banco===1&&s.json.total===1,s.json);
s=await call('POST','/api/admin/arquivos',{admin:true,body:{acao:'mover'}});ck('sem R2, "mover" recusa com aviso claro (409)',s.status===409&&s.json.erro==='armazenamento_nao_configurado');

// 2) Cópia de segurança dos dados
await db.raw.prepare("INSERT OR REPLACE INTO config(k,v) VALUES('vapid','{\"segredo\":1}')").run();
let c=await call('POST','/api/admin/copia',{admin:true,body:{parte:'dados'}});const T=c.json.tabelas||{};
ck('cópia dos dados baixa (200) com as tabelas principais',c.status===200&&c.json.tipo==='copia-yasmim'&&T.pacientes&&T.pacientes.length===1&&T.lancamentos.length>=1&&T.comprovantes.length===1,Object.keys(T));
ck('cópia NÃO leva senhas, sessões, convites, tentativas nem avisos de celular',!T.portal_contas&&!T.portal_sessoes&&!T.portal_convites&&!T.rate_events&&!T.tentativas&&!T.push_inscricoes&&!T.portal_rate);
ck('cópia NÃO leva chaves internas (vapid, totp)',!(T.config||[]).some(x=>['vapid','totp_last','sessions_revoked_before','agenda_ics'].includes(x.k)));
ck('cópia dos dados não leva a imagem do comprovante (só a ficha dele)',T.comprovantes.every(x=>!('arquivo_b64' in x)&&!('arquivo' in x)));
const d0=await call('GET','/api/admin/dados',{admin:true});ck('painel sabe a data da última cópia',Number(d0.json.copia_ultima)>0&&d0.json.armazenamento===false);
ck('sem login não baixa (401)',(await call('POST','/api/admin/copia',{body:{parte:'dados'}})).status===401);
ck('pedido vindo de outro site é bloqueado (403)',(await worker.fetch(new Request(ORIGIN+'/api/admin/copia',{method:'POST',headers:{'content-type':'application/json',cookie:ADM,origin:'https://malicioso.test','sec-fetch-site':'cross-site'},body:'{"parte":"dados"}'}),env,{waitUntil(){}})).status===403);
ck('GET não é aceito (405)',(await call('GET','/api/admin/copia',{admin:true})).status===405);
ck('paciente logado não acessa a cópia',(await call('POST','/api/admin/copia',{cookie,body:{parte:'dados'}})).status===401);
ck('parte desconhecida é recusada (400)',(await call('POST','/api/admin/copia',{admin:true,body:{parte:'tudo'}})).status===400);
ck('mês inválido é recusado (400)',(await call('POST','/api/admin/copia',{admin:true,body:{parte:'comprovantes',mes:'2026-13'}})).status===400);

// 3) Liga o armazenamento de arquivos (R2)
env.ARQ=R2;
const lb=await mk('Sessão B',60);
const lb_id=lb;await call('POST','/api/admin/lancamento',{admin:true,body:{id:lb_id,status:'pago'}}).catch(()=>{});
r=await up(lb,png,'image/png','foto.png','admin');const idB=q1('SELECT id FROM comprovantes ORDER BY id DESC LIMIT 1').id;row=q1('SELECT chave,arquivo_b64,length(arquivo) n FROM comprovantes WHERE id=?',idB);
ck('com R2: comprovante anexado pela Yasmim vai para o armazenamento de arquivos',r.status===200&&row.chave.startsWith('comprovantes/'+pid+'/')&&row.arquivo_b64===''&&store.has(row.chave),{status:r.status,row});
let ra=await raw('GET','/api/admin/comprovante/'+idB,{admin:true});ck('e abre igual, byte a byte',ra.status===200&&same(new Uint8Array(await ra.arrayBuffer()),png));
const lc1=await mk('Pacote',440),lc2=await mk('Deslocamento',20);
r=await up(lc1,jpg,'image/jpeg','pix.jpg','paciente',lc2);
const g=db.raw.prepare('SELECT id,chave FROM comprovantes WHERE lancamento_id IN (?,?) ORDER BY id').all(lc1,lc2);
ck('um comprovante para duas cobranças vira UM arquivo só no armazenamento',r.status===200&&g.length===2&&g[0].chave&&g[0].chave===g[1].chave&&store.size===2,{g,n:store.size});
let lp=await lerPac(g[1].id);ck('paciente abre o comprovante guardado no armazenamento',lp.s===200&&same(lp.b,jpg));
{const ry=await raw('GET','/api/admin/comprovante/'+g[0].id,{admin:true});ck('comprovante enviado pelo paciente aparece e abre no painel da Yasmim (com R2)',ry.status===200&&same(new Uint8Array(await ry.arrayBuffer()),jpg));const dd=await call('GET','/api/admin/dados',{admin:true});ck('painel lista o comprovante do paciente na cobrança',dd.json.comprovantes.some(x=>x.id===g[0].id&&x.enviado_por==='paciente'))}

// 4) Mudança dos comprovantes antigos (banco → armazenamento)
db.raw.prepare("INSERT INTO comprovantes(lancamento_id,paciente_id,nome,mime,tamanho,arquivo,enviado_por,criado) VALUES(?,?,?,?,?,?,?,?)").run(la,pid,'antigo.pdf','application/pdf',pdf.length,pdf,'paciente',Date.now());const idOld=q1('SELECT id FROM comprovantes ORDER BY id DESC LIMIT 1').id;
db.raw.prepare("INSERT INTO comprovantes(lancamento_id,paciente_id,nome,mime,tamanho,arquivo,enviado_por,criado) VALUES(?,?,?,?,?,?,?,?)").run(la,pid,'ruim.pdf','application/pdf',10,'texto qualquer','paciente',Date.now());const idBad=q1('SELECT id FROM comprovantes ORDER BY id DESC LIMIT 1').id;
s=await call('POST','/api/admin/arquivos',{admin:true,body:{acao:'situacao'}});ck('situação: 3 comprovantes ainda no banco',s.json.armazenamento===true&&s.json.no_banco===3,s.json);
let voltas=0,apos=0,mov=0,ileg=0;for(;voltas<10;voltas++){s=await call('POST','/api/admin/arquivos',{admin:true,body:{acao:'mover',apos}});if(s.status!==200)break;mov+=s.json.movidos;ileg+=s.json.ilegiveis;apos=s.json.apos;if(s.json.fim)break}
ck('mover: 2 antigos legíveis vão para o armazenamento, o corrompido fica e é avisado',s.status===200&&mov===2&&ileg===1&&s.json.no_banco===1,{mov,ileg,j:s.json});
row=q1('SELECT chave,arquivo_b64,length(arquivo) n FROM comprovantes WHERE id=?',idA);ck('depois de mover, o banco não guarda mais a imagem',row.chave&&row.arquivo_b64===''&&!row.n,row);
lp=await lerPac(idA);ck('comprovante movido (base64) abre igual',lp.s===200&&same(lp.b,pdf));
lp=await lerPac(idOld);ck('comprovante movido (formato antigo BLOB) abre igual',lp.s===200&&same(lp.b,pdf));
lp=await lerPac(idBad);ck('corrompido continua dando erro claro (422)',lp.s===422);
s=await call('POST','/api/admin/arquivos',{admin:true,body:{acao:'mover',apos:0}});ck('mover de novo não duplica nada',s.status===200&&s.json.movidos===0&&store.size===4,{j:s.json,n:store.size});
ck('outro paciente continua sem acesso ao arquivo',(await raw('GET','/api/paciente/comprovante/'+idA)).status===401);

// 5) Cópia dos comprovantes do mês
delete env.ARQ;const lx=await mk('Sessão X',60);await up(lx,png,'image/png','so-no-banco.png');const idX=q1('SELECT id FROM comprovantes ORDER BY id DESC LIMIT 1').id;env.ARQ=R2;
const mes=new Date(Date.now()-3*3600e3).toISOString().slice(0,7);
let todos=[];apos=0;for(let k=0;k<10;k++){c=await call('POST','/api/admin/copia',{admin:true,body:{parte:'comprovantes',mes,apos}});if(c.status!==200)break;todos.push(...c.json.arquivos);if(!c.json.proximo)break;apos=c.json.proximo}
const dec=b=>Uint8Array.from(Buffer.from(b,'base64'));const byId=Object.fromEntries(todos.map(x=>[x.id,x]));
ck('cópia do mês traz todos os comprovantes (do banco e do armazenamento)',c.status===200&&todos.length===7,todos.map(x=>x.id));
ck('arquivos da cópia são idênticos aos originais',same(dec(byId[idA].dados),pdf)&&same(dec(byId[idB].dados),png)&&same(dec(byId[g[0].id].dados),jpg)&&same(dec(byId[idOld].dados),pdf));
ck('corrompido aparece marcado como ilegível na cópia',byId[idBad].ilegivel===1&&byId[idBad].dados==='');
c=await call('POST','/api/admin/copia',{admin:true,body:{parte:'comprovantes',mes:'2001-01'}});ck('mês sem comprovantes devolve lista vazia',c.status===200&&c.json.arquivos.length===0&&!c.json.proximo);

// 6) Restaurar a cópia num banco novo
const {gerarSql}=await import(ROOT+'ferramentas/restaurar-copia.mjs');
const dados=(await call('POST','/api/admin/copia',{admin:true,body:{parte:'dados'}})).json;
const sql=gerarSql(dados,[{tipo:'copia-yasmim-comprovantes',arquivos:todos}]);
fs.copyFileSync(ROOT+'_worker.js',TMP+'/worker2.mjs');const worker2=(await import(TMP+'/worker2.mjs')).default;const db2=makeD1(TMP+'/novo.sqlite');
await worker2.fetch(new Request(ORIGIN+'/api/public'),{...env,DB:db2,ARQ:R2},{waitUntil(){}});
db2.raw.exec(sql);
const cont=(d,t)=>d.raw.prepare('SELECT COUNT(*) n FROM '+t).get().n;
ck('banco restaurado tem os mesmos pacientes, lançamentos e comprovantes',['pacientes','lancamentos','comprovantes','leads','pacotes'].every(t=>cont(db2,t)===cont(db,t)),['pacientes','lancamentos','comprovantes'].map(t=>[t,cont(db2,t),cont(db,t)]));
const env2={...env,DB:db2,ARQ:R2};const ra2=await worker2.fetch(new Request(ORIGIN+'/api/admin/comprovante/'+idA,{headers:{cookie:ADM,origin:ORIGIN,'sec-fetch-site':'same-origin'}}),env2,{waitUntil(){}});
{const rx=await worker2.fetch(new Request(ORIGIN+'/api/admin/comprovante/'+idX,{headers:{cookie:ADM,origin:ORIGIN,'sec-fetch-site':'same-origin'}}),{...env,DB:db2,ARQ:undefined},{waitUntil(){}});ck('comprovante que estava no banco volta pela cópia do mês',rx.status===200&&same(new Uint8Array(await rx.arrayBuffer()),png))}
ck('comprovante abre no banco restaurado',ra2.status===200&&same(new Uint8Array(await ra2.arrayBuffer()),pdf));
ck('restauração não traz senhas de acesso (paciente recebe novo convite)',cont(db2,'portal_contas')===0);
let erro='';try{gerarSql({tipo:'outra-coisa'})}catch(e){erro=e.message}ck('ferramenta recusa arquivo que não é cópia do painel',/não é uma cópia/.test(erro));

// 7) Exclusões liberam o armazenamento só quando nenhum lançamento usa mais o arquivo
const kGrupo=g[0].chave;
let d=await call('POST','/api/admin/lancamento',{admin:true,body:{id:lc2,apagar:1,confirmar_pago:true}});
ck('excluir 1 das 2 cobranças do mesmo comprovante mantém o arquivo',d.status===200&&store.has(kGrupo),d.json);
d=await call('POST','/api/admin/lancamento',{admin:true,body:{id:lc1,apagar:1,confirmar_pago:true}});
ck('excluir a última cobrança apaga o arquivo do armazenamento',d.status===200&&!store.has(kGrupo),d.json);
const antes=store.size;d=await call('POST','/api/admin/paciente',{admin:true,body:{apagar:1,id:pid}});
ck('excluir o paciente apaga os arquivos dele do armazenamento',d.status===200&&store.size===0&&antes>0,{antes,depois:store.size});

// 8) Ligação do armazenamento removida por engano: erro claro, sem quebrar
env.ARQ=R2;const p2=await call('POST','/api/admin/paciente',{admin:true,body:{nome:'Outra',whatsapp:'5581977770002'}});
const l9=(await call('POST','/api/admin/lancamento',{admin:true,body:{criar:1,paciente_id:p2.json.id,descricao:'X',tipo:'avulso',valor:60,sessoes:1}})).json.id||q1('SELECT id FROM lancamentos ORDER BY id DESC LIMIT 1').id;
{const f=new FormData();f.append('lancamento_id',String(l9));f.append('arquivo',new Blob([png],{type:'image/png'}),'a.png');await call('POST','/api/admin/comprovante',{admin:true,form:f})}
const id9=q1('SELECT id FROM comprovantes ORDER BY id DESC LIMIT 1').id;delete env.ARQ;
ra=await raw('GET','/api/admin/comprovante/'+id9,{admin:true});ck('sem a ligação, comprovante do armazenamento dá erro claro (422), não página quebrada',ra.status===422);
ck('ferramenta de restauração não é pública',(await raw('GET','/ferramentas/restaurar-copia.mjs')).status===404);
console.log(`\n${pass} ok / ${fail} falhas`);process.exitCode=fail?1:0;
