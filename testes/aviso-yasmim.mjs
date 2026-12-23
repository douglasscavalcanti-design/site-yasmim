import { makeD1 } from './d1shim.mjs';
import fs from 'node:fs';
const ROOT=new URL('../',import.meta.url).pathname,TMP=fs.mkdtempSync('/tmp/yasmim-avisoy-');
fs.copyFileSync(ROOT+'_worker.js',TMP+'/worker.mjs');const worker=(await import(TMP+'/worker.mjs')).default;
const ORIGIN='https://yasmim.test',SECRET='f'.repeat(40),db=makeD1(TMP+'/db.sqlite'),env={DB:db,ADMIN_USER:'admin',ADMIN_KEY:'k'.repeat(20),SESSION_SECRET:SECRET,TURNSTILE_SECRET:'x',TURNSTILE_SITEKEY:'y',ASSETS:{fetch:async()=>new Response('nf',{status:404})}};
const enc=new TextEncoder();async function hmac(key,msg){const k=await crypto.subtle.importKey('raw',enc.encode(key),{name:'HMAC',hash:'SHA-256'},false,['sign']);return [...new Uint8Array(await crypto.subtle.sign('HMAC',k,enc.encode(msg)))].map(x=>x.toString(16).padStart(2,'0')).join('')}
const i=Date.now(),e=i+3600000,ADM='__Host-ya='+i+'.'+e+'.'+await hmac(SECRET,'adm|'+i+'|'+e);let seq=0;
async function call(method,path,{body,cookie,admin=false}={}){const headers={'cf-connecting-ip':'10.2.0.'+(++seq)};let reqBody;if(body instanceof FormData){const rr=new Response(body);headers['content-type']=rr.headers.get('content-type');reqBody=new Uint8Array(await rr.arrayBuffer());headers['content-length']=String(reqBody.length);headers.origin=ORIGIN;headers['sec-fetch-site']='same-origin'}else if(body!==undefined){headers['content-type']='application/json';headers.origin=ORIGIN;headers['sec-fetch-site']='same-origin';reqBody=JSON.stringify(body)}if(cookie)headers.cookie=cookie;if(admin)headers.cookie=ADM;const r=await worker.fetch(new Request(ORIGIN+path,{method,headers,body:reqBody}),env,CTX);let json={};if((r.headers.get('content-type')||'').includes('json'))try{json=await r.json()}catch{};const sc=r.headers.get('set-cookie')||'',m=sc.match(/__Host-yp=([a-f0-9]{64})/);return {status:r.status,json,cookie:m?'__Host-yp='+m[1]:cookie,response:r}}
const PUSHES=[];globalThis.fetch=async(u,o)=>{u=String(u);if(/push|fcm/.test(u)){PUSHES.push({url:u,headers:o&&o.headers,body:o&&o.body});return new Response('',{status:/expirado/.test(u)?410:201})}return new Response(JSON.stringify({success:true,hostname:'yasmim.test'}),{status:200})};
const PEND=[];const CTX={waitUntil(p){PEND.push(p)}};const flush=async()=>{while(PEND.length)await PEND.shift()};
let pass=0,fail=0;function ck(n,v,x=''){console.log((v?'OK    ':'FALHA ')+n+(v?'':'  '+x));if(v)pass++;else fail++}
const avisos=async()=>{await flush();return (await call('GET','/api/admin/avisos',{admin:true})).json.novos||[]};
// V61: notificações no celular da Yasmim
const lead={nome:'Marina Teste da Silva',whatsapp:'81999991111',endereco:'Rua A, 1',bairro:'Graças',servico:'Massagem relaxante + Ventosaterapia',turno:'Tarde',obs:'',consent:true,cf:'t'};
let r=await call('POST','/api/lead',{body:lead});await flush();
ck('sem aparelho cadastrado: pedido funciona e nenhuma notificação sai',r.status===200&&PUSHES.length===0&&db.raw.prepare('SELECT COUNT(*) n FROM admin_avisos').get().n===0);
ck('aparelho: sem sessão do painel → 401',(await call('GET','/api/admin/push')).status===401&&(await call('POST','/api/admin/push',{body:{endpoint:'https://fcm.googleapis.com/fcm/send/x',ativo:true}})).status===401);
ck('avisos do painel: sem sessão → 401',(await call('GET','/api/admin/avisos')).status===401);
r=await call('GET','/api/admin/push',{admin:true});ck('painel recebe a chave pública para ativar',r.status===200&&typeof r.json.chave==='string'&&r.json.chave.length>40&&r.json.inscricoes===0);
ck('endereço de aviso fora do Google/Apple/Mozilla é recusado',(await call('POST','/api/admin/push',{admin:true,body:{endpoint:'https://evil.example/x',ativo:true}})).status===400);
r=await call('POST','/api/admin/push',{admin:true,body:{endpoint:'https://fcm.googleapis.com/fcm/send/celularYasmim',ativo:true}});
ck('ativar guarda o aparelho da Yasmim',r.status===200&&(await call('GET','/api/admin/push',{admin:true})).json.inscricoes===1);
let nv=await avisos();ck('primeiro aviso confirma a ativação',nv.length===1&&/Notificações ativadas/.test(nv[0].texto),JSON.stringify(nv));
PUSHES.length=0;
r=await call('POST','/api/lead',{body:{...lead,whatsapp:'81999992222'}});await flush();
ck('pedido novo pelo site manda notificação ao aparelho da Yasmim',r.status===200&&PUSHES.some(x=>x.url.includes('celularYasmim')),JSON.stringify(PUSHES.map(x=>x.url)));
const ph=PUSHES.find(x=>x.url.includes('celularYasmim'));ck('a notificação vai sem conteúdo (nada passa pelo Google/Apple)',ph&&!ph.body&&ph.headers['Content-Length']==='0');
nv=await avisos();ck('o aparelho busca o texto: primeiro nome, atendimento e turno (sem sobrenome, telefone ou endereço)',nv.length===1&&nv[0].texto==='Novo pedido: Marina · Relaxamento Terapêutico · Tarde'&&!/Silva|9999|Rua/.test(nv[0].texto),JSON.stringify(nv));
ck('aviso já buscado não repete',(await avisos()).length===0);
r=await call('GET','/api/admin/avisos?push=1',{admin:true});ck('segundo celular da Yasmim (logo depois) ainda recebe o mesmo texto',r.json.novos.length===1&&/^Novo pedido: Marina/.test(r.json.novos[0].texto));
ck('resposta dos avisos não fica guardada em cache',r.response.headers.get('cache-control')==='no-store');
r=await call('POST','/api/espera',{body:{nome:'Joana Espera',whatsapp:'81990008888',servico:'Liberação miofascial + Ventosaterapia',turno:'Manhã',consent:true,cf:'t'}});
nv=await avisos();ck('lista de espera avisa a Yasmim',r.status===200&&nv.length===1&&nv[0].texto==='Lista de espera: Joana · Alívio e Recuperação',JSON.stringify(nv));
r=await call('POST','/api/contato',{body:{nome:'Carla Contato',contato:'81990009999',mensagem:'Olá, tenho uma dúvida',consent:true,cf:'t'}});
nv=await avisos();ck('mensagem pelo site avisa a Yasmim',r.status===200&&nv.length===1&&nv[0].texto==='Nova mensagem de Carla pelo site',JSON.stringify([r.status,nv]));
// Área do Paciente: pedido e comprovante
const p=await call('POST','/api/admin/paciente',{admin:true,body:{nome:'Paula Paciente',whatsapp:'5581988880002'}}),pid=p.json.id;
const inv=await call('POST','/api/admin/convite',{admin:true,body:{paciente_id:pid}});
const cookie=(await call('POST','/api/paciente/ativar',{body:{token:inv.json.url.split('ativar=')[1],senha:'SenhaAvisos#2026'}})).cookie;
await avisos();
const dd=new Date(Date.now()+6*86400000).toISOString().slice(0,10);
r=await call('POST','/api/paciente/agendar',{cookie,body:{servico:'Ventosa + Liberação + Dry needling',data:dd,turno:'Manhã'}});
nv=await avisos();ck('pedido pela Área do Paciente avisa a Yasmim',r.status===200&&nv.length===1&&/^Novo pedido \(Área do Paciente\): Paula · Recuperação Integrada · /.test(nv[0].texto),JSON.stringify([r.json,nv]));
const L=db.raw.prepare('SELECT id FROM leads WHERE paciente_id=? ORDER BY id DESC LIMIT 1').get(pid);
await call('POST','/api/admin/lead',{admin:true,body:{id:L.id,status:'Agendado',agendado:'',notas:''}});await avisos();
const ch=db.raw.prepare("SELECT id FROM lancamentos WHERE referencia=?").get('lead:'+L.id);
const fd=new FormData();fd.append('lancamento_id',String(ch.id));fd.append('arquivo',new Blob([new Uint8Array([137,80,78,71,13,10,26,10])],{type:'image/png'}),'pix.png');
r=await call('POST','/api/paciente/comprovante',{cookie,body:fd});
nv=await avisos();ck('comprovante enviado avisa a Yasmim com o valor',r.status===200&&nv.length===1&&nv[0].texto==='Comprovante recebido: Paula · R$ 100,00. Confira no Financeiro.',JSON.stringify([r.status,r.json,nv]));
// aparelho trocado/expirado e desativar
db.raw.prepare("INSERT INTO admin_push(endpoint,criado,ultimo) VALUES('https://fcm.googleapis.com/fcm/send/expirado',1,0)").run();
PUSHES.length=0;await call('POST','/api/lead',{body:{...lead,whatsapp:'81999993333'}});await flush();
ck('aparelho que não existe mais é esquecido sozinho',!db.raw.prepare("SELECT id FROM admin_push WHERE endpoint LIKE '%expirado'").get()&&PUSHES.some(x=>x.url.includes('celularYasmim')));
r=await call('POST','/api/admin/push',{admin:true,body:{endpoint:'https://fcm.googleapis.com/fcm/send/celularYasmim',ativo:false}});
PUSHES.length=0;await avisos();await call('POST','/api/lead',{body:{...lead,whatsapp:'81999994444'}});await flush();
ck('desativar: nenhum aviso sai e nada fica guardado',r.status===200&&PUSHES.length===0&&(await avisos()).length===0);
ck('pacientes não recebem os avisos da Yasmim',(await call('GET','/api/paciente/avisos',{cookie})).json.novos.every(x=>!/Novo pedido|Comprovante recebido|Lista de espera/.test(x.texto)));
// O arquivo do celular (sw-admin.js): busca o texto com a sessão do painel e abre o painel ao tocar
{const L={};const shown=[];let fetched='';const self={addEventListener:(t,f)=>{L[t]=f},skipWaiting(){},registration:{showNotification:async(t,o)=>shown.push([t,o])},clients:{claim:async()=>{},matchAll:async()=>[],openWindow:async(u)=>shown.push(['abriu',u])}};
const fk=async(u,o)=>{fetched=u+'|'+(o&&o.credentials);return new Response(JSON.stringify({novos:[{texto:'Novo pedido: Ana · Relaxamento Terapêutico · Manhã'},{texto:'x'}]}),{status:200})};
new Function('self','fetch',fs.readFileSync(ROOT+'sw-admin.js','utf8'))(self,fk);
let w;L.push({waitUntil:(p)=>{w=p}});await w;
ck('celular mostra "Painel · Yasmim Araújo" com o texto e "+1 novidade"',shown[0]&&shown[0][0]==='Painel · Yasmim Araújo'&&shown[0][1].body==='Novo pedido: Ana · Relaxamento Terapêutico · Manhã (+1 novidade)'&&fetched==='/api/admin/avisos?push=1|same-origin',JSON.stringify([shown,fetched]));
const sem=new Function('self','fetch',fs.readFileSync(ROOT+'sw-admin.js','utf8'));const L2={};const sh2=[];sem({addEventListener:(t,f)=>{L2[t]=f},registration:{showNotification:async(t,o)=>sh2.push(o.body)},clients:{}},async()=>new Response('{}',{status:401}));
L2.push({waitUntil:(p)=>{w=p}});await w;ck('sessão do painel vencida: aviso genérico, sem dados',sh2[0]==='Você tem novidades no painel.');
L.notificationclick({notification:{close(){}},waitUntil:(p)=>{w=p}});await w;ck('tocar no aviso abre o painel',shown.some(x=>x[0]==='abriu'&&x[1]==='/admin'));}
console.log('\n'+pass+' passaram; '+fail+' falharam.');process.exit(fail?1:0);
