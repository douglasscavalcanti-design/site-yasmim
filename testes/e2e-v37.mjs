// V37: página mais curta. Atendimentos com "Ver detalhes" no celular, pacotes lado a lado começando no Equilíbrio,
// condições de saúde dentro de "Quem não pode fazer?", Avaliações só com 3 aprovadas e "Ficou com dúvida?" direto no WhatsApp.
// Rodar: NODE_PATH=$(npm root -g) node testes/e2e-v37.mjs
import http from 'node:http';import fs from 'node:fs';import path from 'node:path';import {createRequire} from 'node:module';import {fileURLToPath} from 'node:url';
const require=createRequire(import.meta.url);const {chromium}=require('playwright');
const ROOT=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..')+'/';
const M={'.html':'text/html','.js':'text/javascript','.css':'text/css','.woff2':'font/woff2','.avif':'image/avif','.webp':'image/webp','.svg':'image/svg+xml','.png':'image/png','.ico':'image/x-icon','.webmanifest':'application/json'};
let ok=0,bad=0;const ck=(n,c,d)=>{if(c){ok++;console.log('OK    '+n)}else{bad++;console.log('FALHA '+n+(d?'  '+d:''))}};
let REV=[];const TEC=['massagem-relaxante-recife','ventosaterapia-recife','liberacao-miofascial-recife','dry-needling-recife'];
const ag={};
const srv=http.createServer((q,r)=>{const u=new URL(q.url,'http://x');let p=u.pathname;if(p==='/')p='/index.html';
 if(p==='/api/agenda'){const k=u.searchParams.get('mes');ag[k]=(ag[k]||0)+1;r.writeHead(200,{'content-type':'application/json'});return r.end(JSON.stringify({dias:{}}))}
 if(p==='/api/reviews'){r.writeHead(200,{'content-type':'application/json'});return r.end(JSON.stringify(REV))}
 if(p.startsWith('/api/')){r.writeHead(200,{'content-type':'application/json'});return r.end('{}')}
 if(!path.extname(p)&&fs.existsSync(ROOT+p.slice(1)+'.html'))p+='.html';
 const f=ROOT+p.slice(1);if(!fs.existsSync(f)||fs.statSync(f).isDirectory()){r.writeHead(404);return r.end()}
 r.writeHead(200,{'content-type':M[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(r)});
await new Promise(ok=>srv.listen(8833,ok));const B='http://localhost:8833/';
const br=await chromium.launch();
const nova=async o=>{const c=await br.newContext(o);await c.route(/challenges\.cloudflare\.com/,r=>r.abort());const p=await c.newPage();const er=[];p.on('pageerror',e=>er.push(e.message));p.er=er;return p};
// celular
{const p=await nova({viewport:{width:390,height:844},deviceScaleFactor:1,isMobile:true,hasTouch:true,reducedMotion:'reduce'});await p.goto(B);await p.waitForTimeout(900);
 const h=await p.evaluate(()=>document.body.scrollHeight);ck('celular: página com menos de 10.200 px (era 12.110 na V36)',h<10200,h);
 ck('celular: sem rolagem lateral da página',await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
 const s1=p.locator('.serv').first();
 ck('celular: texto do atendimento começa recolhido',!(await s1.locator('.ds').isVisible())&&await s1.locator('.ds-d summary').isVisible());
 await s1.locator('.ds-d summary').click();ck('celular: "Ver detalhes" abre o texto do atendimento',await s1.locator('.ds').isVisible());
 ck('celular: preço e botões do atendimento continuam visíveis',await s1.locator('.preco').isVisible()&&await s1.locator('.ag').isVisible());
 const g=p.locator('#pkp-s1 .pk-g');await g.scrollIntoViewIfNeeded();await p.waitForTimeout(300);
 const pk=await g.evaluate(x=>{const c=x.querySelector('.pk-c.dest').getBoundingClientRect(),b=x.getBoundingClientRect();return {rol:x.scrollWidth>x.clientWidth,meio:Math.abs((c.left+c.right)/2-(b.left+b.right)/2),pt:[...x.parentNode.querySelectorAll('.pk-pts button')].map(i=>i.className)}});
 ck('celular: pacotes lado a lado, com rolagem para o lado',pk.rol,JSON.stringify(pk));
 ck('celular: a faixa começa no Equilíbrio, no meio da tela',pk.meio<6,JSON.stringify(pk));
 ck('celular: os pontos marcam o pacote do meio',JSON.stringify(pk.pt)==='["","on",""]',JSON.stringify(pk.pt));
 ck('celular: aviso com setas "Arraste para o lado e compare os 3 pacotes"',await p.locator('#pkp-s1 .pk-dica').isVisible()&&/Arraste para o lado/.test(await p.locator('#pkp-s1 .pk-dica').innerText()));
 await p.locator('#pkp-s1 .pk-pts button').nth(2).click();await p.waitForTimeout(700);
 ck('celular: tocar no 3º ponto leva ao Completo (o 3º ponto fica marcado e o cartão inteiro na tela)',await g.evaluate(x=>{const c=x.querySelectorAll('.pk-c')[2].getBoundingClientRect(),b=x.getBoundingClientRect(),pt=[...x.parentNode.querySelectorAll('.pk-pts button')].map(i=>i.className);return c.left>=b.left&&c.right<=b.right+1&&pt[2]==='on'}));
 await p.locator('#pka-s3').click();await p.waitForTimeout(200);
 const m3=await p.locator('#pkp-s3 .pk-g').evaluate(x=>{const c=x.querySelector('.pk-c.dest').getBoundingClientRect(),b=x.getBoundingClientRect();return Math.abs((c.left+c.right)/2-(b.left+b.right)/2)});
 ck('celular: ao trocar de aba, a faixa também começa no Equilíbrio',m3<6,m3);
 await g.evaluate(x=>x.scrollLeft=0);
 await p.locator('#pka-s1').click();await p.waitForTimeout(100);
 await p.locator('#pkp-s1 .pk-c').first().locator('a.btn').click();await p.waitForTimeout(300);
 ck('celular: "Quero este pacote" do Essencial continua funcionando',await p.locator('#lmp').isChecked()&&await p.locator('#lpk').inputValue()==='s1-essencial');
 ck('celular: sem erros de JavaScript',!p.er.length,p.er.join(' | '));
 await p.context().close()}
{const p=await nova({viewport:{width:390,height:844},isMobile:true,hasTouch:true});await p.goto(B);await p.waitForTimeout(600);
 const g=p.locator('#pkp-s1 .pk-g');const ini=await g.evaluate(x=>x.scrollLeft);const vals=[];
 await p.locator('#pacotes .pk-paineis').scrollIntoViewIfNeeded();for(let i=0;i<14;i++){await p.waitForTimeout(120);vals.push(await g.evaluate(x=>Math.round(x.scrollLeft)))}
 ck('celular: ao aparecer, a faixa de pacotes balança para o lado e volta ao Equilíbrio',Math.max(...vals)>ini+30&&Math.abs(vals[vals.length-1]-ini)<4,JSON.stringify({ini,vals}));
 await p.context().close()}
// computador
{const p=await nova({viewport:{width:1440,height:900},reducedMotion:'reduce'});await p.goto(B);await p.waitForTimeout(700);
 const h=await p.evaluate(()=>document.body.scrollHeight);ck('computador: página com menos de 10.000 px (era 10.955 na V36)',h<10000,h);
 ck('computador: 3 cartões de pacote lado a lado, sem rolagem',await p.locator('#pkp-s1 .pk-g').evaluate(x=>x.scrollWidth<=x.clientWidth&&getComputedStyle(x).display==='grid'));
 ck('computador: sem pontos nem aviso de deslizar',!(await p.locator('#pkp-s1 .pk-pts').isVisible())&&!(await p.locator('#pkp-s1 .pk-dica').isVisible()));
 ck('computador: texto dos atendimentos aberto, sem "Ver detalhes"',await p.locator('.serv .ds').first().isVisible()&&!(await p.locator('.ds-d summary').first().isVisible()));
 ck('computador: sem erros de JavaScript',!p.er.length,p.er.join(' | '));
 await p.context().close()}
// itens 3, 4 e 5
{const p=await nova({viewport:{width:1440,height:900}});await p.goto(B);await p.waitForTimeout(700);
 ck('a seção "Informações importantes" saiu (o conteúdo está no FAQ)',!(await p.locator('.mais .info').count())&&!(await p.getByRole('heading',{name:'Informações importantes'}).count()));
 const q=p.locator('#duvidas #cuidados');await q.locator('summary').click();
 ck('"Quem não pode fazer?" mostra as 10 condições',(await q.locator('.ck-faq li').count())===10&&await q.locator('.ck-faq li').first().isVisible());
 ck('"Quem não pode fazer?" avisa que não substitui a avaliação médica',/não substitui a avaliação médica/.test(await q.textContent()));
 const ld=await p.evaluate(()=>[...document.querySelectorAll('script[type="application/ld+json"]')].map(s=>s.textContent).join(''));
 ck('dados para o Google: resposta do FAQ sem citar "Informações importantes"',!/Informações importantes/.test(ld)&&/Está grávida|está grávida/.test(ld));
 ck('menu sem o link antigo "Informações importantes"',!(await p.locator('.nav-m a',{hasText:'Informações importantes'}).count()));
 ck('sem avaliações: a seção Avaliações fica escondida',!(await p.locator('#avaliacoes').isVisible()));
 ck('"Ficou com dúvida?" sem formulário, com botão do WhatsApp e e-mail',!(await p.locator('#fc').count())&&await p.locator('#contato a.btn[href*="wa.me"]').isVisible()&&await p.locator('#contato a[href^="mailto:"]').isVisible());
 ck('"Avaliar meu atendimento" continua no rodapé',await p.locator('#avb2').isVisible());
 await p.locator('#avb2').click();ck('o rodapé abre a janela de avaliação',await p.locator('#avd').isVisible());
 ck('sem erros de JavaScript',!p.er.length,p.er.join(' | '));
 await p.context().close()}
{REV=[1,2,3].map(i=>({nota:5,nome:'Cliente '+i,comentario:'Muito bom',atendimento:'Massagem relaxante + Ventosaterapia'}));
 const p=await nova({viewport:{width:1440,height:900}});await p.goto(B);await p.waitForTimeout(700);
 ck('com 3 avaliações aprovadas: a seção Avaliações aparece (V42: os 3 comentários ficam no resumo do começo, sem repetir embaixo)',await p.locator('#avaliacoes').isVisible()&&(await p.locator('#am-lista .am-dep').count())===3&&(await p.locator('#deps .dep').count())===0);
 await p.context().close()}
await br.close();srv.close();
console.log(`\n${ok} OK, ${bad} falha(s)`);process.exit(bad?1:0);
