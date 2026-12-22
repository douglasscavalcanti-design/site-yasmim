// Teste ponta a ponta no navegador real (Chromium) contra o Worker + D1 simulado. Dados fictícios.
// V53: formulário de pedido sem repetição — o menu de atendimento não mostra preço; o preço aparece uma vez, na escolha (Sessão avulsa · R$ X ou Ver pacotes, com cartões); um único resumo "Seu pedido". Uso: node testes/e2e-v53.mjs [pasta-prints]
import { makeD1 } from './d1shim.mjs';
import fs from 'node:fs';import http from 'node:http';import path from 'node:path';import { createRequire } from 'node:module';
const require=createRequire(import.meta.url);const { chromium }=require('playwright');
const ROOT=new URL('../',import.meta.url).pathname,TMP=fs.mkdtempSync('/tmp/yasmim-v53-');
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
  if(q.headers.origin)h.set('origin','http://localhost:8854');
  const r=await worker.fetch(new Request('http://localhost:8854'+q.url,{method:q.method,headers:h,body:['GET','HEAD'].includes(q.method)?undefined:Buffer.concat(ch)}),env,{waitUntil(){}});
  const hd={};r.headers.forEach((v,k)=>{hd[k]=v});s.writeHead(r.status,hd);s.end(Buffer.from(await r.arrayBuffer()))}).listen(8854);
let ok=0,bad=0;const ck=(n,v,x='')=>{console.log((v?'OK    ':'FALHA ')+n+(v?'':'  '+x));v?ok++:bad++};
const br=await chromium.launch();const errs=[];
async function api(p,body){const h={'content-type':'application/json',origin:'http://localhost:8854','sec-fetch-site':'same-origin'};const r=await fetch('http://localhost:8854'+p,{method:body?'POST':'GET',headers:h,body:body?JSON.stringify(body):undefined});let j={};try{j=await r.json()}catch{};return {s:r.status,j,c:r.headers.get('set-cookie')}}
async function pagina(vp){const c=await br.newContext({viewport:vp,locale:'pt-BR',timezoneId:'America/Recife',deviceScaleFactor:2});const p=await c.newPage();p.on('pageerror',e=>errs.push(e.message));return {c,p}}
await api('/api/public');const now=Date.now();
await api('/api/public');
const c=await br.newContext({viewport:{width:390,height:844},locale:'pt-BR',deviceScaleFactor:2});const p=await c.newPage();p.on('pageerror',e=>errs.push(e.message));
await p.addInitScript(()=>localStorage.setItem('ya_aviso','1'));
await p.goto('http://localhost:8854/?servico=relaxamento');await p.locator('#agd').waitFor({state:'visible',timeout:10000}).catch(()=>{});
if(!(await p.locator('#agd').evaluate(x=>x.open).catch(()=>false))){await p.goto('http://localhost:8854/#solicitar');}
const opts=await p.locator('#ls option').allInnerTexts();
ck('menu de atendimento sem preço',opts.every(t=>!/R\$/.test(t)),opts.join(' | '));
await p.locator('#ls').selectOption('Massagem relaxante + Ventosaterapia');
ck('botão avulsa mostra o preço uma vez: "Sessão avulsa · R$ 50"',(await p.locator('#lmat').innerText()).trim()==='Sessão avulsa · R$ 50');
ck('resumo único da sessão avulsa',/^Seu pedido: Relaxamento Terapêutico, sessão avulsa · R\$ 50 \+ deslocamento\.$/.test((await p.locator('#lmh').innerText()).trim()),await p.locator('#lmh').innerText());
ck('pacotes escondidos enquanto for avulsa',await p.locator('#lpkw').isHidden());
await p.locator('#lmh').scrollIntoViewIfNeeded();await p.screenshot({path:OUT+'/v53-avulsa.png'});
await p.locator('label:has(#lmp)').click();
ck('"Ver pacotes" mostra 3 cartões só deste atendimento',(await p.locator('#lpkl label').count())===3&&/Equilíbrio/.test(await p.locator('#lpkl').innerText()));
ck('menu de pacote antigo não aparece (sem lista repetida)',await p.locator('#lpk').isHidden());
await p.locator('#lpkl label',{hasText:'Completo'}).click();
ck('tocar num cartão escolhe o pacote',(await p.locator('#lpk').inputValue())==='s1-completo');
ck('resumo único do pacote',/^Seu pedido: Relaxamento Terapêutico, pacote Completo \(12 sessões\) · R\$ 480 \+ deslocamento\.$/.test((await p.locator('#lmh').innerText()).trim()),await p.locator('#lmh').innerText());
ck('detalhe curto: economia, validade, nada cobrado agora',/economiza R\$ 120.*Validade de 120 dias.*Nada é cobrado agora/.test(await p.locator('#lpki').innerText()),await p.locator('#lpki').innerText());
await p.locator('#lpkw').scrollIntoViewIfNeeded();await p.screenshot({path:OUT+'/v53-pacote.png'});
await p.locator('#ls').selectOption('Quero mais informações');
ck('"Quero mais informações": sem escolha de avulsa/pacote, só o aviso',await p.locator('#lmf').isHidden()&&/A Yasmim responde com os valores/.test(await p.locator('#lmh').innerText()));
await p.locator('#ls').selectOption('Liberação miofascial + Ventosaterapia');
ck('trocar de atendimento atualiza o preço do botão',(await p.locator('#lmat').innerText()).trim()==='Sessão avulsa · R$ 75');
ck('nenhum erro de JavaScript',errs.length===0,errs.join(' | '));
await br.close();srv.close();console.log('\n'+ok+' passaram; '+bad+' falharam.');process.exit(bad?1:0);
