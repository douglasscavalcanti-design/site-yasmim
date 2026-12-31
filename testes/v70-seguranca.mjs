// V70 (revisão de 30/12/2026, itens 21 a 24): passkey pede a senha e cai quando a senha muda; lista de espera não é
// sobrescrita por visitante; formulário não revela atendimento de outra pessoa; limites para a cota do banco. Dados fictícios.
// Uso: node testes/v70-seguranca.mjs
import { makeD1 } from './d1shim.mjs';
import fs from 'node:fs';import http from 'node:http';import path from 'node:path';import { createRequire } from 'node:module';

const ROOT=new URL('../',import.meta.url).pathname,TMP=fs.mkdtempSync('/tmp/yasmim-v70-');
const OUT=process.argv[2]||TMP+'/capturas';fs.mkdirSync(OUT,{recursive:true});
fs.copyFileSync(ROOT+'_worker.js',TMP+'/worker.mjs');const worker=(await import(TMP+'/worker.mjs')).default;
const db=makeD1(TMP+'/db.sqlite');const SECRET='s'.repeat(40);
const MIME={'.html':'text/html; charset=utf-8','.js':'text/javascript','.css':'text/css','.png':'image/png','.svg':'image/svg+xml','.ico':'image/x-icon','.xml':'application/xml','.txt':'text/plain','.webmanifest':'application/manifest+json'};
const env={DB:db,ADMIN_USER:'admin',ADMIN_KEY:'k'.repeat(20),SESSION_SECRET:SECRET,TURNSTILE_SECRET:'x',TURNSTILE_SITEKEY:'y',ASSETS:{fetch:async(r)=>{let p=new URL(r.url).pathname;if(p==='/')p='/index.html';if(p==='/admin')p='/admin.html';if(p==='/paciente')p='/paciente.html';if(p==='/privacidade')p='/privacidade.html';const f=ROOT+p.slice(1);if(!fs.existsSync(f)||fs.statSync(f).isDirectory())return new Response('nf',{status:404});return new Response(fs.readFileSync(f),{headers:{'content-type':MIME[path.extname(f)]||'application/octet-stream'}})}}};
const realFetch=globalThis.fetch;globalThis.fetch=async(u,o)=>String(u).includes('siteverify')?new Response(JSON.stringify({success:true,hostname:'localhost'}),{status:200}):realFetch(u,o);
const enc=new TextEncoder();async function hmac(key,msg){const k=await crypto.subtle.importKey('raw',enc.encode(key),{name:'HMAC',hash:'SHA-256'},false,['sign']);return [...new Uint8Array(await crypto.subtle.sign('HMAC',k,enc.encode(msg)))].map(x=>x.toString(16).padStart(2,'0')).join('')}
const i0=Date.now(),e0=i0+8*3600000,ADM='__Host-ya='+i0+'.'+e0+'.'+await hmac(SECRET,'adm|'+i0+'|'+e0);
let seq=0,PC='',ADMC=ADM,FIXIP='';
const srv=http.createServer(async(q,s)=>{const ch=[];for await(const c of q)ch.push(c);const h=new Headers();for(const[k,v]of Object.entries(q.headers))h.set(k,String(v));h.set('cf-connecting-ip',FIXIP||('10.5.'+Math.floor(++seq/250)+'.'+(seq%250)));
  if(ADMC&&(q.url.startsWith('/api/admin/')))h.set('cookie',ADMC);
  if(PC&&q.url.startsWith('/api/paciente/'))h.set('cookie',PC);
  if(q.headers.origin)h.set('origin','http://localhost:8870');
  const r=await worker.fetch(new Request('http://localhost:8870'+q.url,{method:q.method,headers:h,body:['GET','HEAD'].includes(q.method)?undefined:Buffer.concat(ch)}),env,{waitUntil(){}});
  const hd={};r.headers.forEach((v,k)=>{hd[k]=v});s.writeHead(r.status,hd);s.end(Buffer.from(await r.arrayBuffer()))}).listen(8870);
let ok=0,bad=0;const ck=(n,v,x='')=>{console.log((v?'OK    ':'FALHA ')+n+(v?'':'  '+x));v?ok++:bad++};

async function api(p,body){const h={'content-type':'application/json',origin:'http://localhost:8870','sec-fetch-site':'same-origin'};const r=await fetch('http://localhost:8870'+p,{method:body?'POST':'GET',headers:h,body:body?JSON.stringify(body):undefined});let j={};try{j=await r.json()}catch{};return {s:r.status,j,c:r.headers.get('set-cookie')}}
const ORIG='http://localhost:8870';
const b64u=b=>Buffer.from(b).toString('base64url');
const sha=async b=>new Uint8Array(await crypto.subtle.digest('SHA-256',b));
// CBOR mínimo para montar o que um aparelho mandaria
function cb(v){const hd=(mt,n)=>n<24?[mt<<5|n]:n<256?[mt<<5|24,n]:n<65536?[mt<<5|25,n>>8,n&255]:[mt<<5|26,n>>>24,(n>>16)&255,(n>>8)&255,n&255];
  if(typeof v==='number')return v>=0?hd(0,v):hd(1,-1-v);if(typeof v==='string'){const b=[...enc.encode(v)];return [...hd(3,b.length),...b]}
  if(v instanceof Uint8Array)return [...hd(2,v.length),...v];if(v instanceof Map){let o=hd(5,v.size);for(const[k,x]of v)o=o.concat(cb(k),cb(x));return o}throw 0}
async function novaChave(){const k=await crypto.subtle.generateKey({name:'ECDSA',namedCurve:'P-256'},true,['sign','verify']);const j=await crypto.subtle.exportKey('jwk',k.publicKey);
  return {k,cose:new Map([[1,2],[3,-7],[-1,1],[-2,new Uint8Array(Buffer.from(j.x,'base64url'))],[-3,new Uint8Array(Buffer.from(j.y,'base64url'))]]),id:crypto.getRandomValues(new Uint8Array(32))}}
async function authData(flags,cont,extra=[]){const h=await sha(enc.encode('localhost'));return new Uint8Array([...h,flags,(cont>>>24)&255,(cont>>16)&255,(cont>>8)&255,cont&255,...extra])}
async function criar(area,ch,K,o={},uh){if(uh)UH[b64u(K.id)]=uh;const cd=enc.encode(JSON.stringify({type:'webauthn.create',challenge:ch,origin:o.origin||ORIG}));
  const ad=await authData(o.flags??0x45,0,[...new Uint8Array(16),0,K.id.length,...K.id,...cb(K.cose)]);
  const ao=new Uint8Array(cb(new Map([['fmt','none'],['attStmt',new Map()],['authData',ad]])));
  return api('/api/'+area+'/passkey/criar',{id:b64u(K.id),clientDataJSON:b64u(cd),attestationObject:b64u(ao),nome:'Teste'})}
function der(raw){const p=x=>{let i=0;while(i<31&&x[i]===0)i++;x=x.slice(i);if(x[0]&128)x=new Uint8Array([0,...x]);return [2,x.length,...x]};const r=p(raw.slice(0,32)),s=p(raw.slice(32));return new Uint8Array([0x30,r.length+s.length,...r,...s])}
const UH={};async function assinar(area,K,o={}){const ch=o.ch||(await api('/api/'+area+'/passkey/opcoes-entrar',{})).j.desafio;
  const cd=enc.encode(JSON.stringify({type:'webauthn.get',challenge:ch,origin:o.origin||ORIG})),ad=await authData(o.flags??0x05,o.cont??0);
  const dados=new Uint8Array([...ad,...await sha(cd)]);let sig=new Uint8Array(await crypto.subtle.sign({name:'ECDSA',hash:'SHA-256'},(o.K2||K).k.privateKey,dados));
  return {id:b64u(K.id),clientDataJSON:b64u(cd),authenticatorData:b64u(ad),signature:b64u(der(sig)),userHandle:o.uh!==undefined?o.uh:(UH[b64u(K.id)]||''),ch}}
await api('/api/public');

const KEY='k'.repeat(20);
// ---- 21. passkey do painel
let r=await api('/api/admin/passkey/opcoes-criar',{});
ck('21. criar passkey do painel sem a senha é recusado',r.s===400&&r.j.erro==='senha_necessaria',JSON.stringify(r.j));
r=await api('/api/admin/passkey/opcoes-criar',{senha:'errada-errada-1'});
ck('21. com a senha errada é recusado',r.s===401&&r.j.erro==='senha_incorreta',JSON.stringify(r.j));
r=await api('/api/admin/passkey/opcoes-criar',{senha:KEY});const KA=await novaChave();
ck('21. com a senha certa cria',r.s===200&&(await criar('admin',r.j.desafio,KA,{},r.j.usuario.id)).s===200);
ADMC='';
ck('21. a passkey criada entra no painel',(await api('/api/admin/passkey/entrar',await assinar('admin',KA))).s===200);
env.ADMIN_KEY='j'.repeat(20);
r=await api('/api/admin/passkey/entrar',await assinar('admin',KA,{cont:1}));
ck('21. depois de trocar a senha do painel, a passkey antiga não entra',r.s===401&&r.j.erro==='passkey_senha_trocada',JSON.stringify(r.j));
env.ADMIN_KEY=KEY;
db.raw.prepare("UPDATE passkeys SET marca=NULL WHERE area='admin'").run();
ck('21. passkey antiga (sem marca) continua entrando',(await api('/api/admin/passkey/entrar',await assinar('admin',KA,{cont:2}))).s===200);
ck('21. e passa a ficar presa à senha atual',!!db.raw.prepare("SELECT marca FROM passkeys WHERE area='admin'").get().marca);
// muitas tentativas de senha
ADMC=ADM;let n429=0;for(let i=0;i<8;i++){FIXIP='10.9.9.9';const x=await api('/api/admin/passkey/opcoes-criar',{senha:'chute-'+i+'-xxxxx'});if(x.s===429)n429++}FIXIP='';
ck('21. chutar a senha várias vezes é bloqueado',n429>=2,'bloqueios='+n429);
// ---- 21. passkey da paciente
await api('/api/admin/paciente',{nome:'Bia Exemplo',whatsapp:'5581955554444',bairro:'Torre',endereco:'Rua B, 2'});
const pid=db.raw.prepare("SELECT id FROM pacientes WHERE nome='Bia Exemplo'").get().id;
const inv=await api('/api/admin/convite',{paciente_id:pid});const at=await api('/api/paciente/ativar',{token:inv.j.url.split('ativar=')[1],senha:'SenhaBia#2026x'});PC=(at.c||'').split(';')[0];
ck('21. paciente sem a senha não cria passkey',(await api('/api/paciente/passkey/opcoes-criar',{})).s===400);
r=await api('/api/paciente/passkey/opcoes-criar',{senha:'SenhaBia#2026x'});const KP=await novaChave();
ck('21. paciente com a senha cria',r.s===200&&(await criar('paciente',r.j.desafio,KP,{},r.j.usuario.id)).s===200);
r=await api('/api/paciente/senha',{atual:'SenhaBia#2026x',nova:'SenhaNova#2026y'});
ck('21. paciente troca a senha',r.s===200,JSON.stringify(r.j));
ck('21. trocar a senha apaga as passkeys dela',db.raw.prepare("SELECT COUNT(*) n FROM passkeys WHERE area='paciente'").get().n===0);
r=await api('/api/paciente/passkey/opcoes-criar',{senha:'SenhaNova#2026y'});const KP2=await novaChave();await criar('paciente',r.j.desafio,KP2,{},r.j.usuario.id);
db.raw.prepare("UPDATE portal_contas SET senha_hash='outra' WHERE paciente_id=?").run(pid);
const sPC=PC;PC='';
r=await api('/api/paciente/passkey/entrar',await assinar('paciente',KP2));
ck('21. senha redefinida pela Yasmim: passkey antiga não entra',r.s===401&&r.j.erro==='passkey_senha_trocada',JSON.stringify(r.j));
PC=sPC;

// ---- 22. lista de espera
const esp=(x)=>api('/api/espera',{whatsapp:'81944443333',servico:'Relaxamento',turno:'Noite',bairro:'Torre',consent:true,cf:'t',...x});
await esp({nome:'Carla Verdadeira',obs:'prefiro à noite'});
r=await esp({nome:'Nome Trocado',turno:'Manhã',obs:'alterado por outra pessoa'});
const le=db.raw.prepare("SELECT nome,turno,obs FROM lista_espera WHERE whatsapp='81944443333'").all();
ck('22. visitante com o WhatsApp de outra pessoa não altera os dados dela na lista',r.s===200&&le.length===1&&le[0].nome==='Carla Verdadeira'&&le[0].turno==='Noite'&&le[0].obs==='prefiro à noite',JSON.stringify(le));

// ---- 23. formulário não revela atendimento de outra pessoa
const addD=n=>new Date(Date.now()+n*864e5-3*36e5).toISOString().slice(0,10);
let D=addD(5);if(new Date(D+'T12:00:00Z').getUTCDay()===6)D=addD(6);
db.raw.prepare('INSERT OR IGNORE INTO horarios(dia,hora,criado) VALUES(?,?,?)').run(D,'10:00',Date.now());
const ped=(w,nome)=>api('/api/lead',{nome,whatsapp:w,endereco:'Rua C, 3',bairro:'Torre',servico:'Massagem relaxante + Ventosaterapia',horario:D+'T10:00',consent:true,cf:'t'});
r=await ped('81933332222','Dora Exemplo');ck('23. pedido com horário é aceito',r.s===200&&r.j.horario,JSON.stringify(r.j));
r=await ped('81933332222','Dora Exemplo');ck('23. reenvio logo em seguida (clique duplo) continua dando certo',r.s===200&&r.j.horario);
ck('23. e não duplica',db.raw.prepare("SELECT COUNT(*) n FROM leads WHERE whatsapp LIKE '%933332222'").get().n===1);
db.raw.prepare("UPDATE leads SET criado=criado-3600000 WHERE whatsapp LIKE '%933332222'").run();
const rx=await ped('81933332222','Curioso'),ry=await ped('81922221111','Estranho');
ck('23. depois, o WhatsApp da paciente recebe a mesma resposta que qualquer pessoa (não revela o atendimento)',rx.s===ry.s&&rx.j.erro===ry.j.erro&&rx.s===409,JSON.stringify([rx.s,rx.j,ry.s,ry.j]));

// ---- 24. cota do banco
const idx=db.raw.prepare("SELECT name FROM sqlite_master WHERE type='index'").all().map(x=>x.name);
ck('24. índices novos para as páginas públicas',['idx_leads_hdia','idx_leads_status','idx_reviews_aprovada'].every(x=>idx.includes(x)),idx.join(','));
const plano=db.raw.prepare("EXPLAIN QUERY PLAN SELECT dia,hora FROM horarios WHERE dia>=? AND dia<=? ORDER BY dia,hora LIMIT 800").all('2027-01-01','2027-01-31').map(x=>x.detail).join(' ');
ck('24. calendário lê só o mês pedido (usa o índice)',/USING/.test(plano)&&!/SCAN horarios$/.test(plano),plano);
db.raw.prepare('INSERT OR IGNORE INTO horarios(dia,hora,criado) VALUES(?,?,?)').run(D,'16:00',Date.now());
r=await api('/api/agenda?mes='+D.slice(0,7));ck('24. calendário continua mostrando o dia aberto',r.s===200&&JSON.stringify(r.j).includes(D),JSON.stringify(r.j).slice(0,200));
FIXIP='10.8.8.8';let ac=0;for(let i=0;i<40;i++){const x=await api('/api/track',{uid:'visitante0001',tipo:'visit'});if(x.s===200)ac++}FIXIP='';
const vw=db.raw.prepare("SELECT SUM(views) v FROM visitas WHERE uid='visitante0001'").get().v;
ck('24. uma pessoa só não grava visita sem limite (até 30 por minuto)',vw<=30&&ac<=30,'gravadas='+vw);
const wk=fs.readFileSync(ROOT+'src/rotas/publicas.js','utf8');
ck('24. limite diário de visitas por pessoa',/rate\("track_dia",\s*300,/.test(wk));

srv.close();console.log('\n'+ok+' passaram; '+bad+' falharam.');process.exit(bad?1:0);
