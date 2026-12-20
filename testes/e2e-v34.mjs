// V34: seção Sobre, Perguntas frequentes visíveis, páginas de técnicas, página mais curta no celular,
// fotos com tamanho intermediário e um único pedido de agenda por mês.
// Rodar: NODE_PATH=$(npm root -g) node testes/e2e-v34.mjs
import http from 'node:http';import fs from 'node:fs';import path from 'node:path';import {createRequire} from 'node:module';import {fileURLToPath} from 'node:url';
const require=createRequire(import.meta.url);const {chromium}=require('playwright');
const ROOT=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..')+'/';
const M={'.html':'text/html','.js':'text/javascript','.css':'text/css','.woff2':'font/woff2','.avif':'image/avif','.webp':'image/webp','.svg':'image/svg+xml','.png':'image/png','.ico':'image/x-icon','.webmanifest':'application/json'};
let ok=0,bad=0;const ck=(n,c,d)=>{if(c){ok++;console.log('OK    '+n)}else{bad++;console.log('FALHA '+n+(d?'  '+d:''))}};
const TEC=['massagem-relaxante-recife','ventosaterapia-recife','liberacao-miofascial-recife','dry-needling-recife'];
const ag={};
const srv=http.createServer((q,r)=>{const u=new URL(q.url,'http://x');let p=u.pathname;if(p==='/')p='/index.html';
 if(p==='/api/agenda'){const k=u.searchParams.get('mes');ag[k]=(ag[k]||0)+1;r.writeHead(200,{'content-type':'application/json'});return r.end(JSON.stringify({dias:{}}))}
 if(p.startsWith('/api/')){r.writeHead(200,{'content-type':'application/json'});return r.end('{}')}
 if(!path.extname(p)&&fs.existsSync(ROOT+p.slice(1)+'.html'))p+='.html';
 const f=ROOT+p.slice(1);if(!fs.existsSync(f)||fs.statSync(f).isDirectory()){r.writeHead(404);return r.end()}
 r.writeHead(200,{'content-type':M[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(r)});
await new Promise(ok=>srv.listen(8834,ok));const B='http://localhost:8834/';
const br=await chromium.launch();
const nova=async o=>{const c=await br.newContext(o);await c.route(/challenges\.cloudflare\.com/,r=>r.abort());const p=await c.newPage();const er=[];p.on('pageerror',e=>er.push(e.message));p.er=er;return p};
// celular
{const p=await nova({viewport:{width:390,height:844},deviceScaleFactor:2,isMobile:true,hasTouch:true,reducedMotion:'reduce'});await p.goto(B);await p.waitForTimeout(800);
 ck('celular: seção Sobre e Perguntas frequentes visíveis',await p.locator('#sobre h2').isVisible()&&await p.locator('#duvidas h2').isVisible());
 const h=await p.evaluate(()=>document.body.scrollHeight);ck('celular: página mais curta que a V33 (12.210 px neste teste), mesmo com Sobre e Perguntas frequentes',h<12210,h);
 const d=await p.evaluate(()=>[...document.querySelectorAll('details.dobra')].map(x=>x.open));
 ck('celular: listas longas começam recolhidas (regras dos pacotes e textos dos 3 atendimentos)',d.length===4&&d.every(x=>!x),JSON.stringify(d));
 await p.locator('#cuidados summary').click();ck('celular: tocar em "Quem não pode fazer?" abre a lista de condições',await p.locator('#cuidados .ck-faq li').first().isVisible());
 const q=p.locator('#duvidas details').first();await q.locator('summary').click();ck('celular: pergunta frequente abre ao tocar',await q.locator('p').isVisible());
 ck('celular: sem rolagem lateral',await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
 ck('celular: foto decorativa de "O atendimento vai até você" oculta',await p.evaluate(()=>getComputedStyle(document.querySelector('#domiciliar .como-top picture')).display==='none'));
 const img=await p.evaluate(()=>document.querySelector('.serv .ilu').currentSrc);ck('celular: foto do atendimento usa versão com resolução suficiente (≥800px)',/-(800|1200)\.(avif|webp)/.test(img),img);
 ck('celular: um único pedido de agenda por mês (calendário + próximo horário)',Object.keys(ag).length>=1&&Object.values(ag).every(n=>n===1),JSON.stringify(ag));
 ck('celular: sem erros de JavaScript',!p.er.length,p.er.join(' | '));
 await p.context().close()}
// computador
{const p=await nova({viewport:{width:1366,height:900}});await p.goto(B);await p.waitForTimeout(600);
 const d=await p.evaluate(()=>[...document.querySelectorAll('details.dobra')].map(x=>x.open));ck('computador: nada recolhido (listas e formulário abertos)',d.every(Boolean),JSON.stringify(d));
 ck('computador: botão "Ver detalhes" não aparece (texto dos atendimentos já aberto)',!(await p.locator('.ds-d summary').first().isVisible())&&await p.locator('.serv .ds').first().isVisible());
 ck('computador: "Ficou com dúvida?" leva ao WhatsApp',await p.locator('#contato a[href*="wa.me"]').isVisible());
 ck('menu tem Sobre e Dúvidas',await p.locator('.nav-l a[href="#sobre"]').isVisible()&&await p.locator('.nav-l a[href="#duvidas"]').isVisible());
 await p.context().close()}
// ?servico= abre o pedido com o atendimento escolhido
for(const [s,v] of [['s1','Massagem relaxante + Ventosaterapia'],['s3','Ventosa + Liberação + Dry needling']]){const p=await nova({viewport:{width:390,height:844},isMobile:true});await p.goto(B+'?servico='+s+'#solicitar');await p.waitForTimeout(600);
 ck('/?servico='+s+' abre o pedido já com o atendimento certo',await p.locator('#agd').evaluate(x=>x.open)&&await p.locator('#ls').inputValue()===v);await p.context().close()}
// páginas de técnicas
for(const t of TEC){const p=await nova({viewport:{width:390,height:844},isMobile:true});const r=await p.goto(B+t);await p.waitForTimeout(300);
 ck(t+': abre, com h1 e sem erros',r.status()===200&&await p.locator('h1').count()===1&&!p.er.length);
 ck(t+': sem rolagem lateral no celular',await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
 const css=await p.evaluate(()=>getComputedStyle(document.body).fontFamily);ck(t+': usa as fontes do site',/Hanken/.test(css),css);
 const href=await p.locator('.hero .btn').first().getAttribute('href');await p.locator('.hero .btn').first().click();await p.waitForTimeout(700);
 ck(t+': "Agendar horário" leva ao pedido na página inicial ('+href+')',await p.locator('#agd').evaluate(x=>x.open).catch(()=>false)||(new URL(p.url()).hash==='#solicitar'));
 await p.context().close()}
await br.close();srv.close();console.log('\n'+ok+' passaram; '+bad+' falharam.');process.exit(bad?1:0);
