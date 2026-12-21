// Teste ponta a ponta no navegador real (Chromium) contra o Worker + D1 simulado. Dados fictícios.
// V42: revisão de uso (UX/UI): sem quadro por cima do topo, botões com o mesmo nome, avaliações sem repetir, Área do Paciente mais limpa. Uso: node testes/e2e-v42.mjs
import { makeD1 } from './d1shim.mjs';
import fs from 'node:fs';import http from 'node:http';import path from 'node:path';import { createRequire } from 'node:module';
const require=createRequire(import.meta.url);const { chromium }=require('playwright');
const ROOT=new URL('../',import.meta.url).pathname,TMP=fs.mkdtempSync('/tmp/yasmim-v42-');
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
  if(q.headers.origin)h.set('origin','http://localhost:8844');
  const r=await worker.fetch(new Request('http://localhost:8844'+q.url,{method:q.method,headers:h,body:['GET','HEAD'].includes(q.method)?undefined:Buffer.concat(ch)}),env,{waitUntil(){}});
  const hd={};r.headers.forEach((v,k)=>{hd[k]=v});s.writeHead(r.status,hd);s.end(Buffer.from(await r.arrayBuffer()))}).listen(8844);
let ok=0,bad=0;const ck=(n,v,x='')=>{console.log((v?'OK    ':'FALHA ')+n+(v?'':'  '+x));v?ok++:bad++};
const br=await chromium.launch();const errs=[];
const abre=async(vp,extra={})=>{const c=await br.newContext({viewport:vp,...extra});const pg=await c.newPage();pg.on('pageerror',e=>errs.push(e.message));await pg.goto('http://localhost:8844/');await pg.waitForTimeout(800);return {c,pg}};
async function api(p,body){const h={'content-type':'application/json',origin:'http://localhost:8844','sec-fetch-site':'same-origin'};const r=await fetch('http://localhost:8844'+p,{method:body?'POST':'GET',headers:h,body:body?JSON.stringify(body):undefined});let j={};try{j=await r.json()}catch{};return {s:r.status,j,c:r.headers.get('set-cookie')}}
await api('/api/public');
// 1) o quadro "Como você conheceu" não aparece mais por cima do topo
let {c,pg}=await abre({width:390,height:844});
await pg.waitForTimeout(6800);
ck('nenhum quadro aparece por cima do topo depois de 7 segundos',await pg.locator('#po').count()===0&&await pg.locator('[role=dialog]:visible').count()===0);
const alvo=await pg.evaluate(()=>{const b=document.querySelector('.topo a.btn.ouro[href="#solicitar"]:not(.nav a)')||[...document.querySelectorAll('header.topo a.btn')].find(a=>/Agendar horário/.test(a.textContent));const r=b.getBoundingClientRect();const e=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2);return b.contains(e)});
ck('o botão principal do topo está livre para tocar',alvo);
ck('a pergunta "Como conheceu a Yasmim?" continua no formulário',await pg.locator('#lorg').count()===1);
await pg.evaluate(()=>{const s=document.getElementById('lorg');s.value='Instagram';s.dispatchEvent(new Event('change'))});
await pg.reload();await pg.waitForTimeout(600);
ck('a resposta fica lembrada na próxima visita',(await pg.locator('#lorg option:checked').textContent())==='Instagram');
// 2) botões com o mesmo nome
const body=await pg.textContent('body');
ck('topo com "Agendar horário" e "Conversar no WhatsApp"',/Agendar horário/.test(await pg.textContent('header.topo'))&&/Conversar no WhatsApp/.test(await pg.textContent('header.topo')));
ck('sem os nomes antigos de botão',!/Ver horários livres|Quero este pacote|Ir ao WhatsApp|Conversar pelo WhatsApp|Solicitar este atendimento/.test(body));
ck('pacotes com "Agendar este pacote"',/Agendar este pacote/.test(body));
// 3) celular mais curto; computador igual
ck('celular: faixa repetida de informações e as letras "YA" saíram',await pg.locator('#domiciliar .fatos').isHidden()&&await pg.locator('.sobre-foto').isHidden());
await c.close();
({c,pg}=await abre({width:1280,height:800}));
ck('computador: faixa de informações e "YA" continuam',await pg.locator('#domiciliar .fatos').isVisible()&&await pg.locator('.sobre-foto').isVisible());
await c.close();
// 4) avaliações sem repetir
const R=(n,nm,t)=>db.raw.prepare("INSERT INTO reviews(criado,nota,nome,atendimento,comentario,aprovada) VALUES(?,?,?,?,?,1)").run(Date.now()-n,5,nm,'Massagem relaxante + Ventosaterapia',t);
R(1,'Ana T.','Comentário um de teste');R(2,'Bia T.','Comentário dois de teste');
({c,pg}=await abre({width:390,height:844}));
ck('com 2 avaliações: aparecem só no resumo do começo',await pg.locator('#aval-mini').isVisible()&&await pg.locator('#deps').isHidden());
ck('com 2 avaliações: a seção de baixo fica só com a nota e o botão de avaliar',await pg.locator('#avaliacoes').isVisible()&&await pg.locator('#avb').isVisible());
ck('link do resumo vira "Avaliar meu atendimento"',(await pg.textContent('#aval-mini .lnk')).trim()==='Avaliar meu atendimento');
await c.close();
R(3,'Cris T.','Comentário três de teste');R(4,'Duda T.','Comentário quatro de teste');R(5,'Eva T.','Comentário cinco de teste');
({c,pg}=await abre({width:390,height:844}));
const dep=await pg.textContent('#deps'),mini=await pg.textContent('#am-lista');
const W=['um','dois','três','quatro','cinco'],emDep=W.filter(w=>dep.includes('Comentário '+w)),emMini=W.filter(w=>mini.includes('Comentário '+w));
ck('com 5 avaliações: 3 no resumo e embaixo só as outras 2, sem repetir',(await pg.locator('#deps .dep').count())===2&&emMini.length===3&&emDep.length===2&&!emDep.some(w=>emMini.includes(w)),dep);
ck('link do resumo: "Ver todas e avaliar"',(await pg.textContent('#aval-mini .lnk')).trim()==='Ver todas e avaliar');
await c.close();
// 5) Área do Paciente
const P=await api('/api/admin/paciente',{nome:'Paciente Teste',whatsapp:'5581990000009',endereco:'Rua Exemplo, 9',bairro:'Casa Amarela'});
const inv=await api('/api/admin/convite',{paciente_id:P.j.id});const tok=inv.j.url.split('ativar=')[1];
const act=await api('/api/paciente/ativar',{token:tok,senha:'SenhaTeste#2026x'});PC=(act.c||'').match(/__Host-yp=[a-f0-9]{64}/)?.[0]||'';
ck('(preparo) paciente de teste entrou',!!PC);
c=await br.newContext({viewport:{width:390,height:844}});pg=await c.newPage();pg.on('pageerror',e=>errs.push(e.message));
await pg.goto('http://localhost:8844/paciente');await pg.waitForSelector('#page-home .hero, #page-home h1',{timeout:8000}).catch(()=>{});await pg.waitForTimeout(800);
const sair=await pg.locator('#logout').boundingBox();
ck('"Sair" pequeno, na mesma linha do nome',sair&&sair.height<=40&&sair.y<60,JSON.stringify(sair));
const tabs=await pg.evaluate(()=>[...document.querySelectorAll('.nav button')].map(b=>{const r=b.getBoundingClientRect();return r.left>=0&&r.right<=innerWidth&&r.width>40}));
ck('as 6 abas aparecem inteiras, sem corte',tabs.length===6&&tabs.every(Boolean),JSON.stringify(tabs));
ck('quadrinhos com zero não aparecem',await pg.locator('#page-home .stat').count()===0);
ck('títulos com a mesma letra do site',/Newsreader/.test(await pg.evaluate(()=>getComputedStyle(document.querySelector('.brand b')).fontFamily)));
const lp=await pg.evaluate(()=>document.documentElement.scrollWidth);ck('nada passa da largura do celular',lp<=390,String(lp));
await pg.screenshot({path:OUT+'/v42-paciente.png',fullPage:true});
await c.close();
ck('nenhum erro de JavaScript',errs.length===0,errs.join(' | '));
await br.close();srv.close();console.log('\n'+ok+' passaram; '+bad+' falharam.');process.exit(bad?1:0);
