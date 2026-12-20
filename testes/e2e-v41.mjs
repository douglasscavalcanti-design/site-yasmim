// Teste ponta a ponta no navegador real (Chromium) contra o Worker + D1 simulado. Dados fictícios.
// V41: fundo do topo com profundidade e avaliações abaixo do topo. Uso: node testes/e2e-v41.mjs
import { makeD1 } from './d1shim.mjs';
import fs from 'node:fs';import http from 'node:http';import path from 'node:path';import { createRequire } from 'node:module';
const require=createRequire(import.meta.url);const { chromium }=require('playwright');
const ROOT=new URL('../',import.meta.url).pathname,TMP=fs.mkdtempSync('/tmp/yasmim-v41-');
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
  if(q.headers.origin)h.set('origin','http://localhost:8843');
  const r=await worker.fetch(new Request('http://localhost:8843'+q.url,{method:q.method,headers:h,body:['GET','HEAD'].includes(q.method)?undefined:Buffer.concat(ch)}),env,{waitUntil(){}});
  const hd={};r.headers.forEach((v,k)=>{hd[k]=v});s.writeHead(r.status,hd);s.end(Buffer.from(await r.arrayBuffer()))}).listen(8843);
let ok=0,bad=0;const ck=(n,v,x='')=>{console.log((v?'OK    ':'FALHA ')+n+(v?'':'  '+x));v?ok++:bad++};
const br=await chromium.launch();const errs=[];
const abre=async(vp,extra={})=>{const c=await br.newContext({viewport:vp,...extra});const pg=await c.newPage();pg.on('pageerror',e=>errs.push(e.message));await pg.goto('http://localhost:8843/');await pg.waitForTimeout(800);return {c,pg}};
// sem avaliações: nada aparece (nunca inventar avaliações)
let {c,pg}=await abre({width:1280,height:800});
ck('topo usa a imagem de fundo das ventosas',await pg.locator('.topo-fundo img[src*="fundo-ventosas"]').count()===1);
ck('foto antiga da direita saiu do topo',await pg.locator('.topo-foto').count()===0);
ck('sem avaliação aprovada, o resumo não aparece',await pg.locator('#aval-mini').isHidden());
await pg.mouse.move(1100,200);await pg.waitForTimeout(300);
const tx=await pg.evaluate(()=>document.querySelector('.topo-fundo').style.getPropertyValue('--tx'));
ck('no computador a imagem acompanha o mouse',/^-?\d/.test(tx)&&tx!=='0px',tx);
await c.close();
// quem pediu menos movimento não vê animação
({c,pg}=await abre({width:1280,height:800},{reducedMotion:'reduce'}));
await pg.mouse.move(1100,200);await pg.waitForTimeout(300);
ck('com "reduzir movimento" a imagem fica parada',await pg.evaluate(()=>document.querySelector('.topo-fundo').style.getPropertyValue('--tx'))==='');
await c.close();
// com 1 avaliação aprovada (texto com tentativa de HTML), aparece como texto
db.raw.prepare("INSERT INTO reviews(criado,nota,nome,atendimento,comentario,aprovada) VALUES(?,?,?,?,?,1)").run(Date.now(),5,'<b>Ana</b>','Massagem relaxante + Ventosaterapia','<img src=x onerror="window.__xss=1">Ótimo atendimento');
db.raw.prepare("INSERT INTO reviews(criado,nota,nome,atendimento,comentario,aprovada) VALUES(?,?,?,?,?,0)").run(Date.now(),1,'Não aprovada','Massagem relaxante + Ventosaterapia','não deve aparecer');
({c,pg}=await abre({width:390,height:844}));
ck('com 1 avaliação aprovada, o resumo aparece abaixo do topo',await pg.locator('#aval-mini').isVisible());
ck('mostra a nota e a quantidade',/5,0/.test(await pg.textContent('#am-nota'))&&/1 avaliação de paciente/.test(await pg.textContent('#am-qtd')));
ck('avaliação não aprovada não aparece',!(await pg.textContent('body')).includes('não deve aparecer'));
ck('comentário com HTML aparece só como texto',await pg.evaluate(()=>!window.__xss&&!document.querySelector('#am-lista img'))&&(await pg.textContent('#am-lista')).includes('<img'));
ck('seção completa de avaliações também aparece com 1',await pg.locator('#avaliacoes').isVisible());
ck('selo do topo mostra "1 avaliação"',/1 avaliação\b/.test(await pg.textContent('#bdg')));
const larg=await pg.evaluate(()=>document.documentElement.scrollWidth);ck('nada passa da largura do celular',larg<=390,String(larg));
await c.close();
ck('nenhum erro de JavaScript',errs.length===0,errs.join(' | '));
await br.close();srv.close();console.log('\n'+ok+' passaram; '+bad+' falharam.');process.exit(bad?1:0);
