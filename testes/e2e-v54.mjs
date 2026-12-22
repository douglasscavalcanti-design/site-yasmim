// Teste ponta a ponta no navegador real (Chromium) contra o Worker + D1 simulado. Dados fictícios.
// V54: topo do celular com a foto subindo até os botões (escurecido suave) e pacotes dizendo o que incluem (atendimento, técnicas, duração). Uso: node testes/e2e-v54.mjs [pasta-prints]
import { makeD1 } from './d1shim.mjs';
import fs from 'node:fs';import http from 'node:http';import path from 'node:path';import { createRequire } from 'node:module';
const require=createRequire(import.meta.url);const { chromium }=require('playwright');
const ROOT=new URL('../',import.meta.url).pathname,TMP=fs.mkdtempSync('/tmp/yasmim-v54-');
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
  if(q.headers.origin)h.set('origin','http://localhost:8855');
  const r=await worker.fetch(new Request('http://localhost:8855'+q.url,{method:q.method,headers:h,body:['GET','HEAD'].includes(q.method)?undefined:Buffer.concat(ch)}),env,{waitUntil(){}});
  const hd={};r.headers.forEach((v,k)=>{hd[k]=v});s.writeHead(r.status,hd);s.end(Buffer.from(await r.arrayBuffer()))}).listen(8855);
let ok=0,bad=0;const ck=(n,v,x='')=>{console.log((v?'OK    ':'FALHA ')+n+(v?'':'  '+x));v?ok++:bad++};
const br=await chromium.launch();const errs=[];
async function api(p,body){const h={'content-type':'application/json',origin:'http://localhost:8855','sec-fetch-site':'same-origin'};const r=await fetch('http://localhost:8855'+p,{method:body?'POST':'GET',headers:h,body:body?JSON.stringify(body):undefined});let j={};try{j=await r.json()}catch{};return {s:r.status,j,c:r.headers.get('set-cookie')}}
async function pagina(vp){const c=await br.newContext({viewport:vp,locale:'pt-BR',timezoneId:'America/Recife',deviceScaleFactor:2});const p=await c.newPage();p.on('pageerror',e=>errs.push(e.message));return {c,p}}
await api('/api/public');const now=Date.now();
await api('/api/public');
const c=await br.newContext({viewport:{width:390,height:844},locale:'pt-BR',deviceScaleFactor:2,colorScheme:'dark'});const p=await c.newPage();p.on('pageerror',e=>errs.push(e.message));
await p.addInitScript(()=>localStorage.setItem('ya_aviso','1'));
await p.goto('http://localhost:8855/');await p.waitForTimeout(800);
const g=await p.evaluate(()=>{const f=document.querySelector('.topo-fundo').getBoundingClientRect(),b=document.querySelector('.topo-acoes').getBoundingClientRect(),t=document.querySelector('.topo').getBoundingClientRect();return{fTop:f.top,bTop:b.top,fundoAbaixo:t.bottom-f.bottom}});
ck('celular: a foto começa antes dos botões (sobe até eles)',g.fTop<g.bTop,JSON.stringify(g));
ck('celular: a foto vai até o fim do topo',Math.abs(g.fundoAbaixo)<2,JSON.stringify(g));
await p.screenshot({path:OUT+'/v54-topo.png'});
await p.locator('#pacotes').scrollIntoViewIfNeeded();await p.waitForTimeout(400);
const cab=await p.locator('#pkp-s1 .pk-cab').innerText();
ck('aba Relaxamento diz o que é: nome, técnicas e preço avulso',/Relaxamento Terapêutico/.test(cab)&&/Massagem relaxante e ventosaterapia/.test(cab)&&/R\$ 60/.test(cab),cab);
const eq=await p.locator('#pkp-s1 .pk-c',{hasText:'Equilíbrio'}).innerText();
ck('cartão do pacote diz o que inclui (8 sessões de Relaxamento Terapêutico, técnicas, 60 minutos)',/8 sessões de Relaxamento Terapêutico/.test(eq)&&/Massagem relaxante e ventosaterapia · 60 minutos cada/.test(eq)&&/Validade de 90 dias/.test(eq),eq);
await p.locator('#pka-s3').click();
const it=await p.locator('#pkp-s3 .pk-c',{hasText:'Completo'}).innerText();
ck('aba Integrada: cartão com dry needling e avaliação individual',/12 sessões de Recuperação Integrada/.test(it)&&/dry needling, com avaliação individual/.test(it),it);
await p.locator('#pka-s1').click();await p.locator('#pacotes').scrollIntoViewIfNeeded();await p.screenshot({path:OUT+'/v54-pacotes.png'});
ck('nenhum erro de JavaScript',errs.length===0,errs.join(' | '));
await br.close();srv.close();console.log('\n'+ok+' passaram; '+bad+' falharam.');process.exit(bad?1:0);
