// Teste ponta a ponta no navegador real (Chromium) contra o Worker + D1 simulado. Dados fictícios.
// V57: topo novo — faixa "Atendimento em domicílio no Recife", título pelo benefício, preço inicial, próximo horário acima do botão, faixa de confiança com Pix. Uso: node testes/e2e-v57.mjs [pasta-prints]
import { makeD1 } from './d1shim.mjs';
import fs from 'node:fs';import http from 'node:http';import path from 'node:path';import { createRequire } from 'node:module';
const require=createRequire(import.meta.url);const { chromium }=require('playwright');
const ROOT=new URL('../',import.meta.url).pathname,TMP=fs.mkdtempSync('/tmp/yasmim-v57-');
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
  if(q.headers.origin)h.set('origin','http://localhost:8858');
  const r=await worker.fetch(new Request('http://localhost:8858'+q.url,{method:q.method,headers:h,body:['GET','HEAD'].includes(q.method)?undefined:Buffer.concat(ch)}),env,{waitUntil(){}});
  const hd={};r.headers.forEach((v,k)=>{hd[k]=v});s.writeHead(r.status,hd);s.end(Buffer.from(await r.arrayBuffer()))}).listen(8858);
let ok=0,bad=0;const ck=(n,v,x='')=>{console.log((v?'OK    ':'FALHA ')+n+(v?'':'  '+x));v?ok++:bad++};
const br=await chromium.launch();const errs=[];
async function api(p,body){const h={'content-type':'application/json',origin:'http://localhost:8858','sec-fetch-site':'same-origin'};const r=await fetch('http://localhost:8858'+p,{method:body?'POST':'GET',headers:h,body:body?JSON.stringify(body):undefined});let j={};try{j=await r.json()}catch{};return {s:r.status,j,c:r.headers.get('set-cookie')}}
async function pagina(vp){const c=await br.newContext({viewport:vp,locale:'pt-BR',timezoneId:'America/Recife',deviceScaleFactor:2});const p=await c.newPage();p.on('pageerror',e=>errs.push(e.message));return {c,p}}
await api('/api/public');const now=Date.now();
await api('/api/public');
const H=fs.readFileSync(ROOT+'index.html','utf8');
ck('um único h1, com o título novo',(H.match(/<h1[ >]/g)||[]).length===1&&/<h1>Alívio para o corpo, sem sair de casa\.<\/h1>/.test(H));
ck('"Recife" continua no topo (faixa acima do título)',/<p class="topo-kick">Atendimento em domicílio no Recife<\/p>/.test(H));
ck('preço inicial igual ao menor preço avulso (R$ 50)',/a partir de <b>R\$&nbsp;50<\/b>/.test(H)&&/"Relaxamento Terapêutico",\s*"Relaxamento",\s*50[,\]]/.test(fs.readFileSync(ROOT+'js/pacotes.js','utf8')));
ck('V60: Pacotes e "Como funcionam os pacotes" dizem Pix ou cartão em até 12x',/pague uma vez \(Pix ou cartão em até 12x\)/.test(H)&&/pago integralmente antes da 1ª sessão, por Pix ou cartão em até 12x/.test(H)&&!/pague uma vez por Pix|integralmente por Pix/.test(H)&&/paga por Pix ou cartão em até 12x e a validade/.test(fs.readFileSync(ROOT+'js/main.js','utf8')));
ck('faixa de confiança com Pix e cartão em até 12x',/<li>Pix ou cartão em até 12x<\/li>/.test(H));
const c=await br.newContext({viewport:{width:390,height:664},locale:'pt-BR',deviceScaleFactor:2,isMobile:true,hasTouch:true,colorScheme:'dark'});const p=await c.newPage();p.on('pageerror',e=>errs.push(e.message));
await p.addInitScript(()=>localStorage.setItem('ya_aviso','1'));
await p.goto('http://localhost:8858/');await p.waitForTimeout(800);
ck('sem horário aberto, o quadro de próximo horário fica escondido',await p.locator('#prox').isHidden());
const b=await p.locator('.topo-acoes .btn.ouro').boundingBox();
ck('celular: botão "Agendar horário" aparece na primeira tela, sem rolar',b&&b.y+b.height<=664,JSON.stringify(b));
await p.evaluate(()=>{const x=document.getElementById('prox');x.hidden=false;document.getElementById('proxb').textContent='quinta, 8 de janeiro, às 14h'});
const pr=await p.locator('#prox').boundingBox(),bb=await p.locator('.topo-acoes').boundingBox();
ck('próximo horário fica logo acima dos botões',pr&&bb&&pr.y+pr.height<=bb.y&&bb.y-(pr.y+pr.height)<40,JSON.stringify({pr,bb}));
await p.screenshot({path:OUT+'/v57-topo-celular.png'});
await p.locator('#proxb').tap();await p.waitForTimeout(600);
ck('tocar no horário abre o pedido',await p.locator('#agd').evaluate(x=>x.open));
ck('nenhum erro de JavaScript',errs.length===0,errs.join(' | '));
await br.close();srv.close();console.log('\n'+ok+' passaram; '+bad+' falharam.');process.exit(bad?1:0);
