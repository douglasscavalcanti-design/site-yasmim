// Teste ponta a ponta no navegador real (Chromium) contra o Worker + D1 simulado. Dados fictícios.
// V52: aviso discreto de privacidade, privacidade sem fontes do Google e acessibilidade automática (axe-core, WCAG 2 A/AA) nas páginas públicas e na Área do Paciente. Uso: node testes/e2e-v52.mjs [pasta-prints]
import { makeD1 } from './d1shim.mjs';
import fs from 'node:fs';import http from 'node:http';import path from 'node:path';import { createRequire } from 'node:module';
const require=createRequire(import.meta.url);const { chromium }=require('playwright');
const ROOT=new URL('../',import.meta.url).pathname,TMP=fs.mkdtempSync('/tmp/yasmim-v52-');
const OUT=process.argv[2]||TMP+'/capturas';fs.mkdirSync(OUT,{recursive:true});
fs.copyFileSync(ROOT+'_worker.js',TMP+'/worker.mjs');const worker=(await import(TMP+'/worker.mjs')).default;
const db=makeD1(TMP+'/db.sqlite');const SECRET='s'.repeat(40);
const MIME={'.html':'text/html; charset=utf-8','.js':'text/javascript','.css':'text/css','.png':'image/png','.svg':'image/svg+xml','.ico':'image/x-icon','.xml':'application/xml','.txt':'text/plain','.webmanifest':'application/manifest+json'};
const env={DB:db,ADMIN_USER:'admin',ADMIN_KEY:'k'.repeat(20),SESSION_SECRET:SECRET,TURNSTILE_SECRET:'x',TURNSTILE_SITEKEY:'y',ASSETS:{fetch:async(r)=>{let p=new URL(r.url).pathname;if(p==='/')p='/index.html';if(p==='/admin')p='/admin.html';if(p==='/paciente')p='/paciente.html';if(p==='/privacidade')p='/privacidade.html';const f=ROOT+p.slice(1);if(!fs.existsSync(f)||fs.statSync(f).isDirectory())return new Response('nf',{status:404});return new Response(fs.readFileSync(f),{headers:{'content-type':MIME[path.extname(f)]||'application/octet-stream'}})}}};
const realFetch=globalThis.fetch;globalThis.fetch=async(u,o)=>String(u).includes('siteverify')?new Response(JSON.stringify({success:true,hostname:'localhost'}),{status:200}):realFetch(u,o);
const enc=new TextEncoder();async function hmac(key,msg){const k=await crypto.subtle.importKey('raw',enc.encode(key),{name:'HMAC',hash:'SHA-256'},false,['sign']);return [...new Uint8Array(await crypto.subtle.sign('HMAC',k,enc.encode(msg)))].map(x=>x.toString(16).padStart(2,'0')).join('')}
const i0=Date.now(),e0=i0+8*3600000,ADM='__Host-ya='+i0+'.'+e0+'.'+await hmac(SECRET,'adm|'+i0+'|'+e0);
let seq=0,PC='';
const srv=http.createServer(async(q,s)=>{const ch=[];for await(const c of q)ch.push(c);const h=new Headers();for(const[k,v]of Object.entries(q.headers))h.set(k,String(v));h.set('cf-connecting-ip','10.5.'+Math.floor(++seq/250)+'.'+(seq%250));
  if(q.url.startsWith('/api/admin/')||q.url==='/admin'){h.set('cookie',ADM)}
  if(PC&&q.url.startsWith('/api/paciente/'))h.set('cookie',PC);
  if(q.headers.origin)h.set('origin','http://localhost:8853');
  const r=await worker.fetch(new Request('http://localhost:8853'+q.url,{method:q.method,headers:h,body:['GET','HEAD'].includes(q.method)?undefined:Buffer.concat(ch)}),env,{waitUntil(){}});
  const hd={};r.headers.forEach((v,k)=>{hd[k]=v});s.writeHead(r.status,hd);s.end(Buffer.from(await r.arrayBuffer()))}).listen(8853);
let ok=0,bad=0;const ck=(n,v,x='')=>{console.log((v?'OK    ':'FALHA ')+n+(v?'':'  '+x));v?ok++:bad++};
const br=await chromium.launch();const errs=[];
async function api(p,body){const h={'content-type':'application/json',origin:'http://localhost:8853','sec-fetch-site':'same-origin'};const r=await fetch('http://localhost:8853'+p,{method:body?'POST':'GET',headers:h,body:body?JSON.stringify(body):undefined});let j={};try{j=await r.json()}catch{};return {s:r.status,j,c:r.headers.get('set-cookie')}}
async function pagina(vp){const c=await br.newContext({viewport:vp,locale:'pt-BR',timezoneId:'America/Recife',deviceScaleFactor:2});const p=await c.newPage();p.on('pageerror',e=>errs.push(e.message));return {c,p}}
await api('/api/public');const now=Date.now();
const AXE=fs.readFileSync(require.resolve('axe-core/axe.min.js'),'utf8');
await api('/api/public');
// 1) aviso de privacidade
{const c=await br.newContext({viewport:{width:390,height:844},locale:'pt-BR',deviceScaleFactor:2});const p=await c.newPage();p.on('pageerror',e=>errs.push(e.message));
await p.goto('http://localhost:8853/');const av=p.locator('.ya-aviso');await av.waitFor({timeout:10000});
ck('celular: aviso aparece na primeira visita',await av.isVisible());
ck('aviso explica e tem link para a política (#cookies)',/contagem anônima de visitas/.test(await av.innerText())&&(await av.locator('a').getAttribute('href'))==='/privacidade#cookies');
await p.evaluate(()=>scrollTo(0,1600));await p.waitForTimeout(400);
const ba=await p.locator('.barra').boundingBox().catch(()=>null),bv=await av.boundingBox();
ck('celular: aviso não cobre a barra de "Agendar"',!ba||bv.y+bv.height<=ba.y+1,JSON.stringify({ba,bv}));
await p.screenshot({path:OUT+'/v52-aviso-celular.png'});
await av.getByRole('button',{name:'Entendi'}).click();
ck('"Entendi" fecha o aviso',await p.locator('.ya-aviso').count()===0);
await p.reload();await p.waitForTimeout(800);
ck('depois de "Entendi", não aparece de novo',await p.locator('.ya-aviso').count()===0);
await c.close();}
ck('páginas de atendimento continuam sem nenhum script (regra das páginas leves)',['massagem-relaxante-recife','ventosaterapia-recife','liberacao-miofascial-recife','dry-needling-recife'].every(f=>!/<script(?![^>]*application\/ld\+json)/i.test(fs.readFileSync(ROOT+f+'.html','utf8'))));
// 2) privacidade
const PV=fs.readFileSync(ROOT+'privacidade.html','utf8');
ck('privacidade: sem fontes do Google',!/fonts\.googleapis|fonts\.gstatic/.test(PV));
ck('privacidade: explica o novo item ya_aviso e tem a seção #cookies',/ya_aviso/.test(PV)&&/id="cookies"/.test(PV));
ck('privacidade: texto sobre fontes corresponde ao site',/fontes tipográficas guardadas no próprio site/.test(PV));
for(const f of ['index.html','massagem-relaxante-recife.html','ventosaterapia-recife.html','liberacao-miofascial-recife.html','dry-needling-recife.html','paciente.html'])ck(f+': sem fontes do Google',!/fonts\.googleapis|fonts\.gstatic/.test(fs.readFileSync(ROOT+f,'utf8')));
// 3) acessibilidade automática
for(const u of ['/','/privacidade','/paciente','/massagem-relaxante-recife.html','/ventosaterapia-recife.html','/liberacao-miofascial-recife.html','/dry-needling-recife.html'])for(const w of [390,1280]){
  const c=await br.newContext({viewport:{width:w,height:900},bypassCSP:true,locale:'pt-BR'});const p=await c.newPage();
  await p.goto('http://localhost:8853'+u,{waitUntil:'networkidle'}).catch(()=>{});await p.waitForTimeout(600);await p.addScriptTag({content:AXE});
  const r=await p.evaluate(async()=>{const r=await axe.run(document,{runOnly:['wcag2a','wcag2aa']});return r.violations.flatMap(v=>v.nodes.map(x=>v.id+' '+x.target.join(' ')))});
  ck('acessibilidade (contraste, textos alternativos, rótulos, botões) '+u+' '+w+'px',r.length===0,r.slice(0,4).join(' | '));await c.close()}
ck('nenhum erro de JavaScript',errs.length===0,errs.join(' | '));
await br.close();srv.close();console.log('\n'+ok+' passaram; '+bad+' falharam.');process.exit(bad?1:0);
