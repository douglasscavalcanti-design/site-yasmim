// Teste ponta a ponta no navegador real (Chromium) contra o Worker + D1 simulado. Dados fictícios.
// V65: passkey no navegador (leitor de digital simulado do Chromium): criar no painel e na Área do Paciente e entrar sem senha. Uso: node testes/e2e-v65.mjs [pasta-prints]
import { makeD1 } from './d1shim.mjs';
import fs from 'node:fs';import http from 'node:http';import path from 'node:path';import { createRequire } from 'node:module';
const require=createRequire(import.meta.url);const { chromium }=require('playwright');
const ROOT=new URL('../',import.meta.url).pathname,TMP=fs.mkdtempSync('/tmp/yasmim-v65-');
const OUT=process.argv[2]||TMP+'/capturas';fs.mkdirSync(OUT,{recursive:true});
fs.copyFileSync(ROOT+'_worker.js',TMP+'/worker.mjs');const worker=(await import(TMP+'/worker.mjs')).default;
const db=makeD1(TMP+'/db.sqlite');const SECRET='s'.repeat(40);
const MIME={'.html':'text/html; charset=utf-8','.js':'text/javascript','.css':'text/css','.png':'image/png','.svg':'image/svg+xml','.ico':'image/x-icon','.xml':'application/xml','.txt':'text/plain','.webmanifest':'application/manifest+json'};
const env={DB:db,ADMIN_USER:'admin',ADMIN_KEY:'k'.repeat(20),SESSION_SECRET:SECRET,TURNSTILE_SECRET:'x',TURNSTILE_SITEKEY:'y',ASSETS:{fetch:async(r)=>{let p=new URL(r.url).pathname;if(p==='/')p='/index.html';if(p==='/admin')p='/admin.html';if(p==='/paciente')p='/paciente.html';if(p==='/privacidade')p='/privacidade.html';const f=ROOT+p.slice(1);if(!fs.existsSync(f)||fs.statSync(f).isDirectory())return new Response('nf',{status:404});return new Response(fs.readFileSync(f),{headers:{'content-type':MIME[path.extname(f)]||'application/octet-stream'}})}}};
const realFetch=globalThis.fetch;globalThis.fetch=async(u,o)=>String(u).includes('siteverify')?new Response(JSON.stringify({success:true,hostname:'localhost'}),{status:200}):realFetch(u,o);
const enc=new TextEncoder();async function hmac(key,msg){const k=await crypto.subtle.importKey('raw',enc.encode(key),{name:'HMAC',hash:'SHA-256'},false,['sign']);return [...new Uint8Array(await crypto.subtle.sign('HMAC',k,enc.encode(msg)))].map(x=>x.toString(16).padStart(2,'0')).join('')}
const i0=Date.now(),e0=i0+8*3600000,ADM='__Host-ya='+i0+'.'+e0+'.'+await hmac(SECRET,'adm|'+i0+'|'+e0);
let seq=0,PC='',FORCA=true;
const srv=http.createServer(async(q,s)=>{const ch=[];for await(const c of q)ch.push(c);const h=new Headers();for(const[k,v]of Object.entries(q.headers))h.set(k,String(v));h.set('cf-connecting-ip','10.5.'+Math.floor(++seq/250)+'.'+(seq%250));
  if(FORCA&&(q.url.startsWith('/api/admin/')||q.url==='/admin'))h.set('cookie',ADM);
  if(PC&&q.url.startsWith('/api/paciente/'))h.set('cookie',PC);
  if(q.headers.origin)h.set('origin','http://localhost:8867');
  const r=await worker.fetch(new Request('http://localhost:8867'+q.url,{method:q.method,headers:h,body:['GET','HEAD'].includes(q.method)?undefined:Buffer.concat(ch)}),env,{waitUntil(){}});
  const hd={};r.headers.forEach((v,k)=>{hd[k]=v});s.writeHead(r.status,hd);s.end(Buffer.from(await r.arrayBuffer()))}).listen(8867);
let ok=0,bad=0;const ck=(n,v,x='')=>{console.log((v?'OK    ':'FALHA ')+n+(v?'':'  '+x));v?ok++:bad++};
const br=await chromium.launch();const errs=[];
async function api(p,body){const h={'content-type':'application/json',origin:'http://localhost:8867','sec-fetch-site':'same-origin'};const r=await fetch('http://localhost:8867'+p,{method:body?'POST':'GET',headers:h,body:body?JSON.stringify(body):undefined});let j={};try{j=await r.json()}catch{};return {s:r.status,j,c:r.headers.get('set-cookie')}}
async function pagina(vp){const c=await br.newContext({viewport:vp,locale:'pt-BR',timezoneId:'America/Recife',deviceScaleFactor:2});const p=await c.newPage();p.on('pageerror',e=>errs.push(e.message));return {c,p}}
async function leitor(c,p){const s=await c.newCDPSession(p);await s.send('WebAuthn.enable');const {authenticatorId}=await s.send('WebAuthn.addVirtualAuthenticator',{options:{protocol:'ctap2',transport:'internal',hasResidentKey:true,hasUserVerification:true,isUserVerified:true,automaticPresenceSimulation:true}});return {s,authenticatorId}}
await api('/api/public');
// ---- painel: criar passkey logado
let {c,p}=await pagina({width:390,height:844});const L=await leitor(c,p);
await p.goto('http://localhost:8867/admin');await p.waitForSelector('#app:not([hidden])');
const dq=p.locator('.av-cel',{hasText:'Entre com a digital ou o rosto'});await dq.waitFor({timeout:10000});
ck('Início mostra o destaque "Entre com a digital ou o rosto"',await dq.getByRole('button',{name:'Criar passkey'}).isVisible());
await dq.screenshot({path:OUT+'/v65-destaque.png'});
await dq.getByRole('button',{name:'Criar passkey'}).click();const m=p.locator('.mdl-box');await m.waitFor();
await m.screenshot({path:OUT+'/v70-painel-pede-senha.png'});await m.locator('input[type=password]').fill('k'.repeat(20));await m.getByRole('button',{name:'Criar passkey neste aparelho'}).click();
await m.getByText('Pronto ✓').waitFor({timeout:10000});
ck('passkey do painel criada e listada',db.raw.prepare("SELECT COUNT(*) n FROM passkeys WHERE area='admin'").get().n===1&&/criada em/.test(await m.locator('.ps-lista').innerText()));
await m.screenshot({path:OUT+'/v65-painel-criada.png'});
await m.getByRole('button',{name:'Fechar'}).last().click();
ck('depois de criar, o destaque some',!(await dq.isVisible()));
// ---- painel: sair e entrar só com a passkey
FORCA=false;await c.clearCookies();await p.goto('http://localhost:8867/admin');await p.waitForSelector('#login:not([hidden])');
const pb=p.getByRole('button',{name:'Entrar com passkey (digital ou rosto)'});
ck('tela de entrada do painel tem "Entrar com passkey"',await pb.isVisible());
await p.locator('#lgf').screenshot({path:OUT+'/v65-login-painel.png'});
await pb.click();await p.waitForSelector('#app:not([hidden])',{timeout:10000});
ck('entrou no painel sem digitar usuário e senha',await p.locator('#app').isVisible()&&(await c.cookies()).some(x=>x.name==='__Host-ya'));
await c.close();
// ---- paciente
FORCA=true;await api('/api/admin/paciente',{nome:'Lucas Exemplo',whatsapp:'5581988887777',bairro:'Várzea',endereco:'Rua C, 3'});
const pid=db.raw.prepare("SELECT id FROM pacientes WHERE nome='Lucas Exemplo'").get().id;
const inv=await api('/api/admin/convite',{paciente_id:pid});const at=await api('/api/paciente/ativar',{token:inv.j.url.split('ativar=')[1],senha:'SenhaLucas#2026'});PC=(at.c||'').split(';')[0];
({c,p}=await pagina({width:390,height:844}));await leitor(c,p);
await p.goto('http://localhost:8867/paciente');await p.waitForSelector('[data-page=profile]',{timeout:10000});
await p.click('[data-page=profile]');const cp=p.locator('section.card',{hasText:'Entrar com digital ou rosto'});await cp.waitFor();
await cp.screenshot({path:OUT+'/v70-paciente-pede-senha.png'});await cp.locator('input.ps-senha').fill('SenhaLucas#2026');await cp.getByRole('button',{name:'Criar passkey neste aparelho'}).click();await cp.getByText('Pronto ✓').waitFor({timeout:10000});
ck('paciente cria passkey no Perfil',db.raw.prepare("SELECT COUNT(*) n FROM passkeys WHERE area='paciente' AND dono=?").get('p:'+pid).n===1&&/criada em/.test(await cp.innerText()));
await cp.screenshot({path:OUT+'/v65-perfil-paciente.png'});
PC='';await c.clearCookies();await p.goto('http://localhost:8867/paciente');
const pp=p.getByRole('button',{name:'Entrar com digital ou rosto (passkey)'});await pp.waitFor({timeout:10000});
ck('tela de entrada da Área do Paciente tem "Entrar com digital ou rosto"',await pp.isVisible());
await p.locator('#loginForm').screenshot({path:OUT+'/v65-login-paciente.png'});
await pp.click();await p.waitForSelector('#portal:not(.hidden)',{timeout:10000});
ck('mostra "Você entrou como Lucas Exemplo" (conferir que é a conta certa)',await p.getByText('Você entrou como Lucas Exemplo').first().isVisible().catch(()=>false));
ck('paciente entrou sem digitar WhatsApp e senha',await p.locator('#portal').isVisible()&&(await c.cookies()).some(x=>x.name==='__Host-yp'));
// remover
await p.click('[data-page=profile]');const cp2=p.locator('section.card',{hasText:'Entrar com digital ou rosto'});await cp2.waitFor();
await cp2.getByRole('button',{name:'Remover'}).click();await p.locator('.yc .yc-sim').click();await p.waitForTimeout(600);
ck('paciente remove a passkey',db.raw.prepare("SELECT COUNT(*) n FROM passkeys WHERE area='paciente'").get().n===0);
ck('nenhum erro de JavaScript',errs.length===0,errs.join(' | '));
await c.close();await br.close();srv.close();console.log('\n'+ok+' passaram; '+bad+' falharam.');process.exit(bad?1:0);
