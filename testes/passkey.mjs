// Teste do servidor (sem navegador): passkeys com chave gerada aqui. Dados fictícios.
// V65: cria e confere passkeys; recusa repetição, outra origem, sem verificação do usuário, assinatura trocada, contador voltando e área errada. Uso: node testes/passkey.mjs
import { makeD1 } from './d1shim.mjs';
import fs from 'node:fs';import http from 'node:http';import path from 'node:path';import { createRequire } from 'node:module';

const ROOT=new URL('../',import.meta.url).pathname,TMP=fs.mkdtempSync('/tmp/yasmim-pk-');
const OUT=process.argv[2]||TMP+'/capturas';fs.mkdirSync(OUT,{recursive:true});
fs.copyFileSync(ROOT+'_worker.js',TMP+'/worker.mjs');const worker=(await import(TMP+'/worker.mjs')).default;
const db=makeD1(TMP+'/db.sqlite');const SECRET='s'.repeat(40);
const MIME={'.html':'text/html; charset=utf-8','.js':'text/javascript','.css':'text/css','.png':'image/png','.svg':'image/svg+xml','.ico':'image/x-icon','.xml':'application/xml','.txt':'text/plain','.webmanifest':'application/manifest+json'};
const env={DB:db,ADMIN_USER:'admin',ADMIN_KEY:'k'.repeat(20),SESSION_SECRET:SECRET,TURNSTILE_SECRET:'x',TURNSTILE_SITEKEY:'y',ASSETS:{fetch:async(r)=>{let p=new URL(r.url).pathname;if(p==='/')p='/index.html';if(p==='/admin')p='/admin.html';if(p==='/paciente')p='/paciente.html';if(p==='/privacidade')p='/privacidade.html';const f=ROOT+p.slice(1);if(!fs.existsSync(f)||fs.statSync(f).isDirectory())return new Response('nf',{status:404});return new Response(fs.readFileSync(f),{headers:{'content-type':MIME[path.extname(f)]||'application/octet-stream'}})}}};
const realFetch=globalThis.fetch;globalThis.fetch=async(u,o)=>String(u).includes('siteverify')?new Response(JSON.stringify({success:true,hostname:'localhost'}),{status:200}):realFetch(u,o);
const enc=new TextEncoder();async function hmac(key,msg){const k=await crypto.subtle.importKey('raw',enc.encode(key),{name:'HMAC',hash:'SHA-256'},false,['sign']);return [...new Uint8Array(await crypto.subtle.sign('HMAC',k,enc.encode(msg)))].map(x=>x.toString(16).padStart(2,'0')).join('')}
const i0=Date.now(),e0=i0+8*3600000,ADM='__Host-ya='+i0+'.'+e0+'.'+await hmac(SECRET,'adm|'+i0+'|'+e0);
let seq=0,PC='',ADMC=ADM;
const srv=http.createServer(async(q,s)=>{const ch=[];for await(const c of q)ch.push(c);const h=new Headers();for(const[k,v]of Object.entries(q.headers))h.set(k,String(v));h.set('cf-connecting-ip','10.5.'+Math.floor(++seq/250)+'.'+(seq%250));
  if(ADMC&&(q.url.startsWith('/api/admin/')))h.set('cookie',ADMC);
  if(PC&&q.url.startsWith('/api/paciente/'))h.set('cookie',PC);
  if(q.headers.origin)h.set('origin','http://localhost:8866');
  const r=await worker.fetch(new Request('http://localhost:8866'+q.url,{method:q.method,headers:h,body:['GET','HEAD'].includes(q.method)?undefined:Buffer.concat(ch)}),env,{waitUntil(){}});
  const hd={};r.headers.forEach((v,k)=>{hd[k]=v});s.writeHead(r.status,hd);s.end(Buffer.from(await r.arrayBuffer()))}).listen(8866);
let ok=0,bad=0;const ck=(n,v,x='')=>{console.log((v?'OK    ':'FALHA ')+n+(v?'':'  '+x));v?ok++:bad++};

async function api(p,body){const h={'content-type':'application/json',origin:'http://localhost:8866','sec-fetch-site':'same-origin'};const r=await fetch('http://localhost:8866'+p,{method:body?'POST':'GET',headers:h,body:body?JSON.stringify(body):undefined});let j={};try{j=await r.json()}catch{};return {s:r.status,j,c:r.headers.get('set-cookie')}}
const ORIG='http://localhost:8866';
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
// ---- painel
let r=await api('/api/admin/passkey/opcoes-criar',{senha:'k'.repeat(20)});ck('painel logado pede desafio para criar',r.s===200&&r.j.desafio&&r.j.rpId==='localhost',JSON.stringify(r));
const KA=await novaChave();
ck('cadastro com outra origem é recusado',(await criar('admin',r.j.desafio,KA,{origin:'https://site-falso.com'})).s===400);
r=await api('/api/admin/passkey/opcoes-criar',{senha:'k'.repeat(20)});
ck('cadastro sem verificação do usuário (digital/rosto/PIN) é recusado',(await criar('admin',r.j.desafio,KA,{flags:0x41})).s===400);
r=await api('/api/admin/passkey/opcoes-criar',{senha:'k'.repeat(20)});const chA=r.j.desafio;
ck('cadastro certo é aceito',(await criar('admin',chA,KA,{},r.j.usuario.id)).s===200);
ck('o mesmo desafio não serve de novo',(await criar('admin',chA,await novaChave())).s===400);
ck('lista mostra 1 passkey do painel',(await api('/api/admin/passkeys')).j.passkeys.length===1);
ADMC='';
ck('sem login não dá para criar passkey do painel',(await api('/api/admin/passkey/opcoes-criar',{senha:'k'.repeat(20)})).s===401);
let a=await assinar('admin',KA);r=await api('/api/admin/passkey/entrar',a);
ck('entrar com passkey abre o painel (cookie de sessão)',r.s===200&&/__Host-ya=/.test(r.c||''),JSON.stringify(r));
const ck2=(r.c||'').split(';')[0];ADMC=ck2;ck('a sessão aberta pela passkey funciona',(await api('/api/admin/dados')).s===200);ADMC='';
ck('repetir a mesma entrada é recusado (desafio de uso único)',(await api('/api/admin/passkey/entrar',a)).s===401);
ck('outra origem é recusada',(await api('/api/admin/passkey/entrar',await assinar('admin',KA,{origin:'https://site-falso.com'}))).s===401);
ck('sem verificação do usuário é recusado',(await api('/api/admin/passkey/entrar',await assinar('admin',KA,{flags:0x01}))).s===401);
ck('assinatura de outra chave é recusada',(await api('/api/admin/passkey/entrar',await assinar('admin',KA,{K2:await novaChave()}))).s===401);
a=await assinar('admin',KA);a.signature=b64u(Buffer.from(a.signature,'base64url').map((x,i)=>i===10?x^1:x));
ck('assinatura alterada é recusada',(await api('/api/admin/passkey/entrar',a)).s===401);
ck('desafio inventado é recusado',(await api('/api/admin/passkey/entrar',await assinar('admin',KA,{ch:b64u(crypto.getRandomValues(new Uint8Array(32)))}))).s===401);
ck('contador do aparelho subindo é aceito',(await api('/api/admin/passkey/entrar',await assinar('admin',KA,{cont:5}))).s===200);
ck('contador voltando (aparelho clonado) é recusado',(await api('/api/admin/passkey/entrar',await assinar('admin',KA,{cont:3}))).s===401);
ck('passkey desconhecida é recusada',(await api('/api/admin/passkey/entrar',await assinar('admin',await novaChave()))).j.erro==='passkey_desconhecida');
// ---- paciente
ADMC=ADM;await api('/api/admin/paciente',{nome:'Ana Exemplo',whatsapp:'5581977776666',bairro:'Boa Viagem',endereco:'Rua A, 1'});
const pid=db.raw.prepare("SELECT id FROM pacientes WHERE nome='Ana Exemplo'").get().id;
const inv=await api('/api/admin/convite',{paciente_id:pid});const at=await api('/api/paciente/ativar',{token:inv.j.url.split('ativar=')[1],senha:'SenhaAna#2026x'});PC=(at.c||'').split(';')[0];
r=await api('/api/paciente/passkey/opcoes-criar',{senha:'SenhaAna#2026x'});const KP=await novaChave();
ck('paciente cria passkey na sua área',r.s===200&&(await criar('paciente',r.j.desafio,KP,{},r.j.usuario.id)).s===200);
ck('nome no celular separa pessoas: primeiro nome, inicial e final do WhatsApp',r.j.usuario.nome==='Ana E. · final 6666 - Área do Paciente',r.j.usuario.nome);
PC='';
r=await api('/api/paciente/passkey/entrar',await assinar('paciente',KP));
ck('paciente entra com passkey e a resposta diz quem entrou',r.s===200&&/__Host-yp=/.test(r.c||'')&&r.j.nome==='Ana Exemplo');
PC=(r.c||'').split(';')[0];ck('a sessão da paciente funciona',(await api('/api/paciente/dados')).s===200);PC='';
// segunda paciente no mesmo aparelho: cada passkey só abre a própria conta
ADMC=ADM;await api('/api/admin/paciente',{nome:'Ana Teste',whatsapp:'5581955554444',bairro:'Pina',endereco:'Rua B, 2'});
const pid2=db.raw.prepare("SELECT id FROM pacientes WHERE nome='Ana Teste'").get().id;
const inv2=await api('/api/admin/convite',{paciente_id:pid2});const at2=await api('/api/paciente/ativar',{token:inv2.j.url.split('ativar=')[1],senha:'SenhaAna2#2026x'});PC=(at2.c||'').split(';')[0];
r=await api('/api/paciente/passkey/opcoes-criar',{senha:'SenhaAna2#2026x'});const KP2=await novaChave();await criar('paciente',r.j.desafio,KP2,{},r.j.usuario.id);
ck('duas "Ana" no mesmo aparelho aparecem diferentes na lista do celular',r.j.usuario.nome==='Ana T. · final 4444 - Área do Paciente',r.j.usuario.nome);
PC='';
for(let i=0;i<3;i++){const r1=await api('/api/paciente/passkey/entrar',await assinar('paciente',KP)),r2=await api('/api/paciente/passkey/entrar',await assinar('paciente',KP2));
  const s1=db.raw.prepare("SELECT paciente_id FROM portal_sessoes ORDER BY rowid DESC LIMIT 2").all();
  if(i===2)ck('cada passkey abre SEMPRE a conta da própria pessoa (3 vezes seguidas)',r1.j.nome==='Ana Exemplo'&&r2.j.nome==='Ana Teste'&&s1[0].paciente_id===pid2&&s1[1].paciente_id===pid,JSON.stringify([r1.j,r2.j,s1]));}
ck('identidade do aparelho de OUTRA paciente é recusada',(await api('/api/paciente/passkey/entrar',await assinar('paciente',KP,{uh:UH[b64u(KP2.id)]}))).s===401);
ck('entrada sem a identidade do aparelho é recusada',(await api('/api/paciente/passkey/entrar',await assinar('paciente',KP,{uh:''}))).s===401);
ck('assinatura de uma paciente com o código da passkey da outra é recusada',(await api('/api/paciente/passkey/entrar',await assinar('paciente',KP2,{K2:KP}))).s===401);
ADMC=ADM;await api('/api/admin/paciente',{id:pid2,nome:'Ana Teste',whatsapp:'5581955554444',bairro:'Pina, Recife',endereco:'Rua B, 2'});
ck('editar a ficha sem trocar o WhatsApp mantém a passkey',db.raw.prepare("SELECT COUNT(*) n FROM passkeys WHERE dono=?").get('p:'+pid2).n===1);
await api('/api/admin/paciente',{id:pid2,nome:'Ana Teste',whatsapp:'81933332222',bairro:'Pina',endereco:'Rua B, 2'});
ck('trocar o WhatsApp da ficha apaga as passkeys dela',db.raw.prepare("SELECT COUNT(*) n FROM passkeys WHERE dono=?").get('p:'+pid2).n===0);
ADMC='';
ck('passkey da paciente NÃO entra no painel',(await api('/api/admin/passkey/entrar',await assinar('admin',KP))).s===401);
ck('passkey do painel NÃO entra na Área do Paciente',(await api('/api/paciente/passkey/entrar',await assinar('paciente',KA))).s===401);
ADMC=ADM;const rid=db.raw.prepare("SELECT id FROM passkeys WHERE area='admin'").get().id;
PC='';await api('/api/admin/redefinir-senha',{paciente_id:pid});
ck('redefinir a senha da paciente apaga as passkeys dela',db.raw.prepare("SELECT COUNT(*) n FROM passkeys WHERE area='paciente'").get().n===0);
ck('…e ela não entra mais com a passkey antiga',(await api('/api/paciente/passkey/entrar',await assinar('paciente',KP))).s===401);
ck('remover passkey do painel',(await api('/api/admin/passkey/remover',{id:rid})).s===200&&db.raw.prepare("SELECT COUNT(*) n FROM passkeys").get().n===0);
ck('passkey removida não entra mais',(ADMC='',(await api('/api/admin/passkey/entrar',await assinar('admin',KA))).s===401));
ck('pedido sem JSON (outro site) é recusado',(await fetch(ORIG+'/api/admin/passkey/opcoes-entrar',{method:'POST',headers:{'content-type':'text/plain'},body:'{}'})).status===403);
srv.close();console.log('\n'+ok+' passaram; '+bad+' falharam.');process.exit(bad?1:0);
