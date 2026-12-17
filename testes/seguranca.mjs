// Auditoria de segurança (V27): ataques simulados contra o Worker real com D1 simulado (SQLite).
// Cada verificação é um ataque ou abuso concreto; "ACHADO" = vulnerabilidade encontrada na V26.6 e corrigida na V27.
import { makeD1 } from './d1shim.mjs';
import fs from 'node:fs';
const ROOT=new URL('../',import.meta.url).pathname,TMP=fs.mkdtempSync('/tmp/yasmim-sec-');
fs.copyFileSync(ROOT+'_worker.js',TMP+'/worker.mjs');const worker=(await import(TMP+'/worker.mjs')).default;
const base=makeD1(TMP+'/db.sqlite');let QUERIES=0;
const wrap=s=>({_s:s,bind:(...a)=>wrap(s.bind(...a)),run:()=>{QUERIES++;return s.run()},first:()=>{QUERIES++;return s.first()},all:()=>{QUERIES++;return s.all()}});
const db={raw:base.raw,prepare:q=>wrap(base.prepare(q)),batch:l=>{QUERIES++;return base.batch(l.map(w=>w._s))}};
const ORIGIN='https://yasmim.test',SECRET='s'.repeat(40),KEY='k'.repeat(20);
const env={DB:db,ADMIN_USER:'admin',ADMIN_KEY:KEY,SESSION_SECRET:SECRET,ASSETS:{fetch:async(r)=>new Response('conteudo-estatico',{status:200})}};
const enc=new TextEncoder();
async function hmac(key,msg){const k=await crypto.subtle.importKey('raw',enc.encode(key),{name:'HMAC',hash:'SHA-256'},false,['sign']);return [...new Uint8Array(await crypto.subtle.sign('HMAC',k,enc.encode(msg)))].map(x=>x.toString(16).padStart(2,'0')).join('')}
const mkAdm=async(i=Date.now(),e=i+3600000)=>'__Host-ya='+i+'.'+e+'.'+await hmac(SECRET,'adm|'+i+'|'+e);
let ADM=await mkAdm();let seq=0;
async function raw(method,path,{body,form,cookie,admin=false,headers:hh={},ip,json=true,stream}={}){
  const headers={'cf-connecting-ip':ip||('10.9.'+(Math.floor(++seq/250))+'.'+(seq%250)),...hh};
  let b;if(body!==undefined){if(json)headers['content-type']='application/json';b=typeof body==='string'?body:JSON.stringify(body);if(!('origin' in hh))headers.origin=ORIGIN;if(!('sec-fetch-site' in hh))headers['sec-fetch-site']='same-origin'}
  if(form){const rr=new Response(form);headers['content-type']=rr.headers.get('content-type');b=new Uint8Array(await rr.arrayBuffer());headers['content-length']=String(b.length);headers.origin=ORIGIN;headers['sec-fetch-site']='same-origin'}
  if(stream){b=stream;headers.origin=ORIGIN;headers['sec-fetch-site']='same-origin'}
  if(cookie)headers.cookie=cookie;if(admin)headers.cookie=ADM;
  return worker.fetch(new Request(ORIGIN+path,{method,headers,body:b,...(stream?{duplex:'half'}:{})}),env,{waitUntil(){}});
}
async function call(method,path,o={}){const r=await raw(method,path,o);let j={};let t='';try{t=await r.clone().text();j=JSON.parse(t)}catch{}const sc=r.headers.get('set-cookie')||'',m=sc.match(/__Host-yp=([a-f0-9]{64})/);return{status:r.status,json:j,text:t,cookie:m?'__Host-yp='+m[1]:o.cookie,res:r}}
let pass=0,fail=0;const ck=(n,v,extra='')=>{console.log((v?'OK    ':'FALHA ')+n+(v?'':'  '+extra));v?pass++:fail++};
const sec=t=>console.log('\n— '+t);

sec('Controle de acesso administrativo');
const adminGets=['/api/admin/dados','/api/admin/comprovante/1'];
const adminPosts=['lead','review','msg','indicacao','beneficio','paciente','pacote','sessao','pix','convite','redefinir-senha','lancamento','comprovante','logout'];
let open=[];for(const g of adminGets){const r=await call('GET',g);if(r.status!==401)open.push(g+' '+r.status)}
for(const x of adminPosts){const r=await call('POST','/api/admin/'+x,{body:{id:1}});if(r.status!==401)open.push(x+' '+r.status)}
ck('todas as rotas /api/admin/* exigem sessão (401 sem cookie)',open.length===0,open.join(', '));
const now=Date.now();
const forged=[
  ['assinatura inválida','__Host-ya='+now+'.'+(now+3600000)+'.'+'0'.repeat(64)],
  ['expiração adulterada para 10 anos',(await mkAdm(now,now+3600000)).replace(/\.\d+\./,'.'+(now+3650*86400000)+'.')],
  ['sessão já expirada',await mkAdm(now-7200000,now-3600000)],
  ['emitida no futuro',await mkAdm(now+86400000,now+86400000+3600000)],
  ['duração maior que 3 dias',await mkAdm(now,now+10*86400000)],
  ['cookie sem o prefixo __Host-',ADM.replace('__Host-','')],
  ['token de formato inválido','__Host-ya=aaaaaaaaaaaaaaaaaaaaaaaa'],
];
for(const [n,c] of forged){const r=await call('GET','/api/admin/dados',{cookie:c});ck('sessão forjada recusada: '+n,r.status===401,'status '+r.status)}
const okDados=await call('GET','/api/admin/dados',{admin:true});ck('sessão legítima continua funcionando',okDados.status===200);
// logout invalida
{const i=Date.now()-5,c=await mkAdm(i,i+3600000);const a1=await call('GET','/api/admin/dados',{cookie:c});const lo=await call('POST','/api/admin/logout',{cookie:c,body:{}});const a2=await call('GET','/api/admin/dados',{cookie:c});
 ck('logout invalida a sessão no servidor (não só apaga o cookie)',a1.status===200&&lo.status===200&&a2.status===401,[a1.status,lo.status,a2.status].join('/'));
 const sc=lo.res.headers.get('set-cookie')||'';ck('logout limpa o cookie',/Max-Age=0/.test(sc));
 ADM=await mkAdm(Date.now()+5,Date.now()+3600000+5);await new Promise(r=>setTimeout(r,20))}
const ADM2=ADM;
sec('ACHADO S1 — verificar a assinatura ANTES de consultar o banco');
{const q0=QUERIES;for(let k=0;k<30;k++)await call('GET','/api/admin/dados',{cookie:'__Host-ya='+(now+k)+'.'+(now+3600000+k)+'.'+'a'.repeat(64)});
 ck('30 cookies forjados não geram nenhuma consulta ao D1 ('+(QUERIES-q0)+' consultas)',QUERIES-q0===0);}

sec('Cookies e login administrativo');
{const r=await call('POST','/api/admin/login',{body:{usuario:'admin',senha:KEY,manter:true,cf:'x'}});ck('login exige Turnstile (falha fechada sem configuração)',r.status===403);
 const e2={...env,TURNSTILE_SECRET:'x',TURNSTILE_SITEKEY:'y'};
 const origFetch=globalThis.fetch;globalThis.fetch=async()=>new Response(JSON.stringify({success:true,hostname:'yasmim.test'}),{status:200});
 const call2=async b=>worker.fetch(new Request(ORIGIN+'/api/admin/login',{method:'POST',headers:{'content-type':'application/json',origin:ORIGIN,'sec-fetch-site':'same-origin','cf-connecting-ip':'172.16.'+(++seq%250)+'.1'},body:JSON.stringify(b)}),e2,{waitUntil(){}});
 const good=await call2({usuario:'admin',senha:KEY,cf:'t'});const sc=good.headers.get('set-cookie')||'';
 ck('cookie de sessão: __Host-, HttpOnly, Secure, SameSite=Strict',/^__Host-ya=/.test(sc)&&/HttpOnly/.test(sc)&&/Secure/.test(sc)&&/SameSite=Strict/.test(sc)&&/Path=\//.test(sc)&&!/Domain=/i.test(sc));
 const bad=await call2({usuario:'admin',senha:'errada',cf:'t'});ck('senha errada: 401 sem Set-Cookie',bad.status===401&&!bad.headers.get('set-cookie'));
 const sqli=await call2({usuario:"admin' OR '1'='1",senha:"' OR '1'='1",cf:'t'});ck('injeção SQL no login não autentica',sqli.status===401);
 const typeConf=await call2({usuario:['admin'],senha:{$ne:1},cf:'t'});ck('tipos inesperados no login (array/objeto) não autenticam',typeConf.status===401);
 const ip='203.0.113.77';let last=0;for(let k=0;k<14;k++){const r=await worker.fetch(new Request(ORIGIN+'/api/admin/login',{method:'POST',headers:{'content-type':'application/json',origin:ORIGIN,'sec-fetch-site':'same-origin','cf-connecting-ip':ip},body:JSON.stringify({usuario:'admin',senha:'x'+k,cf:'t'})}),e2,{waitUntil(){}});last=r.status}
 ck('força bruta: após poucas tentativas o IP é bloqueado (429)',last===429,'último status '+last);
 const okAfter=await worker.fetch(new Request(ORIGIN+'/api/admin/login',{method:'POST',headers:{'content-type':'application/json',origin:ORIGIN,'sec-fetch-site':'same-origin','cf-connecting-ip':ip},body:JSON.stringify({usuario:'admin',senha:KEY,cf:'t'})}),e2,{waitUntil(){}});ck('mesmo com a senha certa o IP bloqueado continua bloqueado',okAfter.status===429);
 const wrongHost=await (async()=>{globalThis.fetch=async()=>new Response(JSON.stringify({success:true,hostname:'outro.site'}),{status:200});return call2({usuario:'admin',senha:KEY,cf:'t'})})();ck('token Turnstile emitido para outro domínio é recusado',wrongHost.status===403);
 globalThis.fetch=origFetch}

sec('CSRF e validação de requisição');
{const a=await call('POST','/api/admin/review',{admin:true,body:{id:1,acao:'apagar'},headers:{origin:'https://evil.example','sec-fetch-site':'cross-site'}});ck('POST admin com Origin de outro site → 403',a.status===403);
 const b=await call('POST','/api/admin/review',{admin:true,body:'id=1&acao=apagar',json:false,headers:{'content-type':'application/x-www-form-urlencoded'}});ck('POST admin em formato de formulário (CSRF clássico) → 403',b.status===403);
 const c=await call('POST','/api/admin/review',{admin:true,body:'{"id":1}',json:false,headers:{'content-type':'text/plain'}});ck('POST admin como text/plain → 403',c.status===403);
 const d=await call('POST','/api/lead',{body:{nome:'x'},headers:{origin:'https://evil.example','sec-fetch-site':'cross-site'}});ck('formulário público com Origin externo → 403',d.status===403);
 const e=await call('GET','/api/admin/comprovante/1',{admin:true,headers:{'sec-fetch-site':'cross-site'}});ck('download de comprovante iniciado por outro site → 403',e.status===403);
 const f=await call('DELETE','/api/admin/dados',{admin:true});ck('método não permitido → 405',f.status===405);
 const g=await call('POST','/api/lead',{body:'x'.repeat(13000),json:true});ck('corpo JSON acima de 12 KB é recusado',g.status===400||g.status===403||g.status===429,'status '+g.status)}

sec('Injeção, XSS e dados armazenados');
{const evil=`<img src=x onerror=alert(1)><script>alert(1)</script>'); DROP TABLE leads;--`;
 const e2={...env,TURNSTILE_SECRET:'x',TURNSTILE_SITEKEY:'y'};const o=globalThis.fetch;globalThis.fetch=async()=>new Response(JSON.stringify({success:true,hostname:'yasmim.test'}),{status:200});
 const post=async(path,b)=>worker.fetch(new Request(ORIGIN+path,{method:'POST',headers:{'content-type':'application/json',origin:ORIGIN,'sec-fetch-site':'same-origin','cf-connecting-ip':'198.51.100.'+(++seq%250)},body:JSON.stringify(b)}),e2,{waitUntil(){}});
 const r1=await post('/api/lead',{nome:evil,whatsapp:'81999991111',endereco:evil,bairro:evil,servico:evil,turno:'Manhã',obs:evil,consent:true,cf:'t'});
 const r2=await post('/api/reviews',{nota:5,nome:evil,atendimento:evil,comentario:evil,consent:true,cf:'t'});
 const r3=await post('/api/contato',{nome:evil,contato:'81999992222',mensagem:evil+' mensagem',consent:true,cf:'t'});
 globalThis.fetch=o;
 ck('formulários aceitam o conteúdo malicioso sem erro e sem executar SQL',r1.status===200&&r2.status===200&&r3.status===200,[r1.status,r2.status,r3.status].join('/'));
 const L=base.raw.prepare('SELECT nome,endereco,obs FROM leads WHERE whatsapp=?').get('81999991111');
 ck('tabelas continuam íntegras (DROP TABLE não executado)',!!base.raw.prepare("SELECT name FROM sqlite_master WHERE name='leads'").get()&&!!L);
 ck('caracteres < e > removidos no servidor antes de gravar',L&&!/[<>]/.test(L.nome+L.endereco+L.obs));
 base.raw.prepare('UPDATE reviews SET aprovada=1').run();const pub=await call('GET','/api/reviews');ck('API pública de avaliações não devolve HTML ativo',!/[<>]/.test(pub.text));
 const nums=await call('POST','/api/admin/lead',{admin:true,body:{id:'1 OR 1=1',status:'Novo'}});ck('ID não numérico é recusado (sem injeção por parâmetro)',nums.status===400);
 const st=await call('POST','/api/admin/lead',{admin:true,body:{id:1,status:"Novo'; DROP TABLE leads;--"}});ck('status fora da lista é recusado',st.status===400)}

sec('ACHADO S2 — datas de agendamento');
{const id=base.raw.prepare('SELECT id FROM leads LIMIT 1').get().id;
 const bad=await call('POST','/api/admin/lead',{admin:true,body:{id,status:'Agendado',agendado:'<b>qualquer coisa</b> '+'x'.repeat(40),notas:''}});
 const ok=await call('POST','/api/admin/lead',{admin:true,body:{id,status:'Agendado',agendado:'2026-12-20T09:30',notas:'ok'}});
 const vazio=await call('POST','/api/admin/lead',{admin:true,body:{id,status:'Novo',agendado:'',notas:''}});
 ck('agendado com texto livre é recusado (400)',bad.status===400,'status '+bad.status);ck('data/hora válida é aceita',ok.status===200);ck('limpar o agendamento continua possível',vazio.status===200)}

sec('Autorização entre pacientes (IDOR)');
const mk=async(nome,wa)=>{const p=await call('POST','/api/admin/paciente',{admin:true,body:{nome,whatsapp:wa,endereco:'Rua X',bairro:'Y'}});const inv=await call('POST','/api/admin/convite',{admin:true,body:{paciente_id:p.json.id}});const act=await call('POST','/api/paciente/ativar',{body:{token:inv.json.url.split('ativar=')[1],senha:'SenhaSegura#2026'}});return{id:p.json.id,cookie:act.cookie}};
const A=await mk('Paciente A','5581977770001'),B=await mk('Paciente B','5581977770002');
const lA=await call('POST','/api/admin/lancamento',{admin:true,body:{criar:1,paciente_id:A.id,descricao:'Cobrança A',tipo:'avulso',valor:50,sessoes:1}});
const pdf=new Uint8Array([...enc.encode('%PDF-1.4\n%%EOF\n'),1,2,3]);
const up=async(who,lid,bytes=pdf,type='application/pdf',name='c.pdf')=>{const f=new FormData();f.append('lancamento_id',String(lid));f.append('arquivo',new Blob([bytes],{type}),name);return call('POST','/api/paciente/comprovante',{cookie:who.cookie,form:f})};
const upA=await up(A,lA.json.id);ck('paciente A anexa comprovante ao próprio lançamento',upA.status===200);
const fidA=base.raw.prepare('SELECT id FROM comprovantes ORDER BY id DESC LIMIT 1').get().id;
ck('paciente B NÃO baixa o comprovante do paciente A (404)',(await call('GET','/api/paciente/comprovante/'+fidA,{cookie:B.cookie})).status===404);
ck('paciente B NÃO anexa comprovante no lançamento de A (404)',(await up(B,lA.json.id)).status===404);
ck('paciente A baixa o próprio comprovante',(await call('GET','/api/paciente/comprovante/'+fidA,{cookie:A.cookie})).status===200);
const dB=await call('GET','/api/paciente/dados',{cookie:B.cookie});ck('dados de B não contêm registros de A',dB.json.lancamentos.length===0&&dB.json.comprovantes.length===0&&dB.json.paciente.id===B.id);
ck('API do paciente sem cookie → 401',(await call('GET','/api/paciente/dados')).status===401);
ck('API do paciente com cookie inventado → 401',(await call('GET','/api/paciente/dados',{cookie:'__Host-yp='+'a'.repeat(64)})).status===401);
ck('cookie de paciente não abre a API do painel',(await call('GET','/api/admin/dados',{cookie:A.cookie})).status===401);
{const r=await call('POST','/api/paciente/login',{body:{whatsapp:'81977770001',senha:'SenhaSegura#2026'}});const sc=r.res.headers.get('set-cookie')||'';ck('cookie do paciente: __Host-, HttpOnly, Secure, SameSite',/^__Host-yp=/.test(sc)&&/HttpOnly/.test(sc)&&/Secure/.test(sc)&&/SameSite=Lax/.test(sc))}

sec('Uploads');
ck('arquivo HTML com Content-Type de imagem é recusado (verificação do conteúdo)',(await up(A,lA.json.id,enc.encode('<html><script>alert(1)</script></html>'),'image/png','a.png')).status===400);
ck('SVG (pode conter script) é recusado',(await up(A,lA.json.id,enc.encode('<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>'),'image/svg+xml','a.svg')).status===400);
ck('arquivo acima de 900 KB é recusado',(await up(A,lA.json.id,new Uint8Array(950000).fill(37),'application/pdf','g.pdf')).status===400);
{const r=await call('GET','/api/paciente/comprovante/'+fidA,{cookie:A.cookie});ck('arquivo servido com nosniff, no-store e CSP restritiva',r.res.headers.get('x-content-type-options')==='nosniff'&&/no-store/.test(r.res.headers.get('cache-control')||'')&&/frame-ancestors 'none'/.test(r.res.headers.get('content-security-policy')||''))}

sec('ACHADO S3 — nome de arquivo com caracteres fora do Latin-1');
{const l=await call('POST','/api/admin/lancamento',{admin:true,body:{criar:1,paciente_id:B.id,descricao:'Cobrança B',tipo:'avulso',valor:50,sessoes:1}});
 const r=await up(B,l.json.id,pdf,'application/pdf','Comprovante – Pix 日本.pdf');const id=base.raw.prepare('SELECT id FROM comprovantes ORDER BY id DESC LIMIT 1').get().id;
 const g=await call('GET','/api/paciente/comprovante/'+id,{cookie:B.cookie});const cd=g.res.headers.get('content-disposition')||'';
 ck('comprovante com travessão/ideograma no nome abre normalmente (200, não 503)',r.status===200&&g.status===200,'upload '+r.status+' / abrir '+g.status);
 ck('nome aparece corretamente no cabeçalho (filename* UTF-8)',/filename\*=UTF-8''/.test(cd),cd)}

sec('ACHADO S4 — corpo de upload sem Content-Length');
{const f=new ReadableStream({start(c){c.enqueue(new Uint8Array(1500000).fill(65));c.close()}});
 const r=await raw('POST','/api/paciente/comprovante',{cookie:A.cookie,stream:f,headers:{'content-type':'multipart/form-data; boundary=x'}});
 ck('upload em partes (sem Content-Length) é recusado antes de ler o corpo (411/413)',r.status===411||r.status===413,'status '+r.status);}

sec('ACHADO S5 — abuso de upload e de troca de senha por paciente autenticado');
{const l=await call('POST','/api/admin/lancamento',{admin:true,body:{criar:1,paciente_id:A.id,descricao:'Cobrança A2',tipo:'avulso',valor:50,sessoes:1}});let codes=[];
 for(let k=0;k<8;k++)codes.push((await up(A,l.json.id)).status);
 ck('limite de comprovantes por lançamento ('+codes.join(',')+')',codes.filter(c=>c===200).length<=5&&codes.some(c=>c===429||c===409));
 let pw=[];for(let k=0;k<9;k++)pw.push((await call('POST','/api/paciente/senha',{cookie:A.cookie,ip:'192.0.2.50',body:{atual:'errada'+k,nova:'OutraSenha#2026xx'}})).status);
 ck('tentativas de "senha atual" são limitadas ('+pw.join(',')+')',pw.includes(429));}

sec('ACHADO S6 — arquivos internos não podem ser públicos');
for(const p of ['/testes/test.mjs','/testes/seguranca.mjs','/testes/d1shim.mjs','/LEIA-ME-SEGURANCA.txt','/LEIA-ME-V26.6-DOCUMENTACAO.txt','/docs/README.md','/docs/_gerar/lib.js','/_gerar/lib.js','/qualquer.mjs','/backup.zip','/dump.sql','/.env','/.git/config','/%74estes/test.mjs','/TESTES/test.mjs','/foo.map']){
  const r=await call('GET',p);ck('404 em '+p,r.status===404,'status '+r.status)}
for(const p of ['/','/index.html','/privacidade','/admin','/admin.js','/admin-ui.js','/admin-ui.css','/paciente','/paciente-inline.js','/js/main.js','/qrcode.js','/favicon.svg','/robots.txt','/sitemap.xml','/og.png','/apple-touch-icon.png','/favicon.ico']){
  const r=await call('GET',p);ck('site público continua acessível: '+p,r.status===200,'status '+r.status)}

sec('ACHADO S7 — proteção contra inundação antes do banco');
{const q0=QUERIES;let c429=0;for(let k=0;k<400;k++){const r=await call('GET','/api/paciente/dados',{cookie:'__Host-yp='+('b'.repeat(63))+(k%10),ip:'198.18.0.9'});if(r.status===429)c429++}
 ck('inundação de 400 requisições de um mesmo IP é cortada (429) sem ir ao banco ('+c429+' bloqueadas; '+(QUERIES-q0)+' consultas)',c429>=100&&(QUERIES-q0)<=300,'bloqueadas '+c429+' consultas '+(QUERIES-q0));
 const t0=QUERIES;let t429=0;for(let k=0;k<300;k++){const r=await call('POST','/api/track',{body:{uid:'abcdef'+k+'abcd',tipo:'visit'},ip:'198.18.0.10'});if(r.status===429||r.status===202)t429++}
 ck('inundação do /api/track também é contida',t429>=100,'contidas '+t429);
 const normal=await call('GET','/api/public',{ip:'198.18.0.11'});ck('tráfego normal de outro IP não é afetado',normal.status===200)}

sec('Cabeçalhos e vazamento de informação');
{const rs=[await call('GET','/'),await call('GET','/api/public'),await call('GET','/admin')];
 ck('CSP sem unsafe-inline/unsafe-eval em scripts; frame-ancestors none',rs.every(r=>{const c=r.res.headers.get('content-security-policy')||'';return /script-src 'self' https:\/\/challenges\.cloudflare\.com;/.test(c)&&!/script-src[^;]*unsafe/.test(c)&&/frame-ancestors 'none'/.test(c)&&/object-src 'none'/.test(c)}));
 ck('nosniff, Referrer-Policy, X-Frame-Options, HSTS, Permissions-Policy',rs.every(r=>r.res.headers.get('x-content-type-options')==='nosniff'&&r.res.headers.get('referrer-policy')&&r.res.headers.get('x-frame-options')==='DENY'&&/max-age=31536000/.test(r.res.headers.get('strict-transport-security')||'')&&r.res.headers.get('permissions-policy')));
 ck('painel e API: no-store e noindex',(await call('GET','/admin')).res.headers.get('cache-control')==='no-store'&&/noindex/.test((await call('GET','/api/public')).res.headers.get('x-robots-tag')||''));
 ck('sem CORS: nenhuma resposta libera origens externas',rs.every(r=>!r.res.headers.get('access-control-allow-origin')));
 const brk={...env,DB:{prepare:()=>{throw new Error('segredo interno: /home/x/senha.db')},batch:()=>{throw new Error('x')}}};
 const e=await worker.fetch(new Request(ORIGIN+'/api/public',{headers:{'cf-connecting-ip':'1.2.3.4'}}),brk,{waitUntil(){}});const t=await e.text();ck('erro interno devolve mensagem genérica (sem stack, caminho ou SQL)',e.status===503&&!/segredo|home|Error|at /.test(t))}

console.log(`\n${pass} passaram; ${fail} falharam.`);process.exit(fail?1:0);
