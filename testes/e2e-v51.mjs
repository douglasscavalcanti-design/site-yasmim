// Teste ponta a ponta no navegador real (Chromium) contra o Worker + D1 simulado. Dados fictícios.
// V51: aviso de erros do site no Início do painel (lista, sem dados de pacientes, "Marcar como visto"). Uso: node testes/e2e-v51.mjs [pasta-prints]
import { makeD1 } from './d1shim.mjs';
import fs from 'node:fs';import http from 'node:http';import path from 'node:path';import { createRequire } from 'node:module';
const require=createRequire(import.meta.url);const { chromium }=require('playwright');
const ROOT=new URL('../',import.meta.url).pathname,TMP=fs.mkdtempSync('/tmp/yasmim-v51-');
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
  if(q.headers.origin)h.set('origin','http://localhost:8851');
  const r=await worker.fetch(new Request('http://localhost:8851'+q.url,{method:q.method,headers:h,body:['GET','HEAD'].includes(q.method)?undefined:Buffer.concat(ch)}),env,{waitUntil(){}});
  const hd={};r.headers.forEach((v,k)=>{hd[k]=v});s.writeHead(r.status,hd);s.end(Buffer.from(await r.arrayBuffer()))}).listen(8851);
let ok=0,bad=0;const ck=(n,v,x='')=>{console.log((v?'OK    ':'FALHA ')+n+(v?'':'  '+x));v?ok++:bad++};
const br=await chromium.launch();const errs=[];
async function api(p,body){const h={'content-type':'application/json',origin:'http://localhost:8851','sec-fetch-site':'same-origin'};const r=await fetch('http://localhost:8851'+p,{method:body?'POST':'GET',headers:h,body:body?JSON.stringify(body):undefined});let j={};try{j=await r.json()}catch{};return {s:r.status,j,c:r.headers.get('set-cookie')}}
async function pagina(vp){const c=await br.newContext({viewport:vp,locale:'pt-BR',timezoneId:'America/Recife',deviceScaleFactor:2});const p=await c.newPage();p.on('pageerror',e=>errs.push(e.message));return {c,p}}
await api('/api/public');const now=Date.now();
const ins=db.raw.prepare("INSERT INTO erros(chave,rota,metodo,msg,vezes,primeiro,ultimo,visto) VALUES(?,?,?,?,?,?,?,0)");
ins.run('a','/api/lead','POST','D1_ERROR: database is locked',3,now-3*36e5,now-2*36e5);
ins.run('b','/api/paciente/dados','GET','TypeError: Cannot read properties of undefined',1,now-36e5,now-36e5);
const {c,p}=await pagina({width:1280,height:900});
await p.goto('http://localhost:8851/admin');await p.waitForSelector('#app:not([hidden])');
const av=p.locator('.atencao .att',{hasText:'O site teve'});await av.waitFor({timeout:10000});
ck('Início mostra o aviso com o total de erros (3 + 1 = 4)',/O site teve 4 erros/.test(await av.innerText()),await av.innerText());
ck('o aviso fica em destaque (vermelho/atenção)',(await av.getAttribute('class')).includes('attn'));
await p.locator('.atencao').screenshot({path:OUT+'/v51-inicio.png'});
await av.getByRole('button',{name:'Ver'}).click();const mdl=p.locator('.mdl-box');await mdl.waitFor();
const t=await mdl.innerText();
ck('a janela diz onde aconteceu, em palavras simples',/Agendamento pelo site/.test(t)&&/Área do Paciente/.test(t),t);
ck('mostra quantas vezes aconteceu',/3 vezes/.test(t));
ck('explica o que fazer (avisar quem cuida do site)',/avise quem cuida do site/.test(t));
await mdl.screenshot({path:OUT+'/v51-erros.png'});
await mdl.getByRole('button',{name:'Marcar como visto'}).click();
await p.locator('.mdl').waitFor({state:'detached',timeout:10000});
await p.waitForFunction(()=>!/O site teve/.test((document.querySelector('.atencao')||{}).innerText||''),null,{timeout:10000}).catch(()=>{});
ck('depois de "Marcar como visto", o aviso some',!/O site teve/.test(await p.locator('.atencao').innerText()));
ck('no banco, os erros ficam marcados como vistos',db.raw.prepare('SELECT COUNT(*) n FROM erros WHERE visto=0').get().n===0);
ck('nenhum erro de JavaScript no painel',errs.length===0,errs.join(' | '));
await c.close();
await br.close();srv.close();console.log('\n'+ok+' passaram; '+bad+' falharam.');process.exit(bad?1:0);
