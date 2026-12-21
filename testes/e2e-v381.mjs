// Teste ponta a ponta no navegador real (Chromium) contra o Worker + D1 simulado. Dados fictícios.
// V38.1: confirmar e recusar pedidos de paciente com acesso direto na ficha. Uso: node testes/e2e-v381.mjs [pasta-de-capturas]
import { makeD1 } from './d1shim.mjs';
import fs from 'node:fs';import http from 'node:http';import path from 'node:path';import { createRequire } from 'node:module';
const require=createRequire(import.meta.url);const { chromium }=require('playwright');
const ROOT=new URL('../',import.meta.url).pathname,TMP=fs.mkdtempSync('/tmp/yasmim-v381-');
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
  if(q.headers.origin)h.set('origin','http://localhost:8841');
  const r=await worker.fetch(new Request('http://localhost:8841'+q.url,{method:q.method,headers:h,body:['GET','HEAD'].includes(q.method)?undefined:Buffer.concat(ch)}),env,{waitUntil(){}});
  const hd={};r.headers.forEach((v,k)=>{hd[k]=v});s.writeHead(r.status,hd);s.end(Buffer.from(await r.arrayBuffer()))}).listen(8841);
// o Worker valida a origem pelo host; usamos https simulado via cabeçalho x-forwarded? não: confiamos em origin==url.origin (http://localhost:8841)
const addDias=n=>new Date(Date.now()+n*86400000-3*3600e3).toISOString().slice(0,10);
await realFetch('http://localhost:8841/api/public');
const ins=db.raw.prepare('INSERT OR IGNORE INTO horarios(dia,hora,criado) VALUES(?,?,?)');
for(let n=2;n<=16;n++){const d=new Date(Date.now()+n*86400000-3*3600e3),w=d.getUTCDay();if(w===0)continue;for(const h of (w===6?['08:00','09:30']:['08:00','09:30','14:00','15:30','17:00','18:30']))ins.run(d.toISOString().slice(0,10),h,Date.now())}
let ok=0,bad=0;const ck=(n,v,x='')=>{console.log((v?'OK    ':'FALHA ')+n+(v?'':'  '+x));v?ok++:bad++};
const br=await chromium.launch();
const stub=`window.turnstile={render:function(){return 1},getResponse:function(){return 'tok'},reset:function(){}}`;
async function ctx(vp,mobile){const c=await br.newContext({viewport:vp,deviceScaleFactor:2,isMobile:!!mobile,hasTouch:!!mobile,locale:'pt-BR',timezoneId:'America/Recife'});await c.grantPermissions(['notifications'],{origin:'http://localhost:8841'}).catch(()=>{});await c.route('**/challenges.cloudflare.com/**',r=>r.fulfill({contentType:'text/javascript',body:stub}));await c.route(/fonts\.(googleapis|gstatic)\.com/,r=>r.abort());return c}
const B='http://localhost:8841';
const now=Date.now(),v=addDias(80);
const P=db.raw.prepare("INSERT INTO pacientes(nome,whatsapp,endereco,bairro,criado) VALUES(?,?,?,?,?)").run('Paciente Com Acesso','81999990022','Rua X, 1','Casa Forte',now).lastInsertRowid;
db.raw.prepare("INSERT INTO portal_contas(paciente_id,salt,senha_hash,criado,alterado) VALUES(?,?,?,?,?)").run(P,'a'.repeat(32),'b'.repeat(64),now,now);
const K6=db.raw.prepare("INSERT INTO pacotes(paciente_id,criado,nome,total,valor,ativo,servico,status,vence,validade,pago_em,plano) VALUES(?,?,?,?,?,?,?,?,?,?,?,?)").run(P,now,'Integrada 12',12,1320,1,'Ventosa + Liberação + Dry needling','ativo',v,120,now,'premium').lastInsertRowid;
const LI=db.raw.prepare("INSERT INTO lancamentos(paciente_id,criado,descricao,tipo,valor,status,pacote_id,referencia) VALUES(?,?,?,?,?,?,?,?)");
LI.run(P,now,'Pacote 12','pacote',1320,'pago',K6,'pacote:'+K6);
const NL=db.raw.prepare("INSERT INTO leads(criado,nome,whatsapp,servico,status,origem,paciente_id,hdia,hhora,agendado,pacote_id,valor,pessoas) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?)");
const L1=NL.run(now,'Paciente Com Acesso','81999990022','Ventosa + Liberação + Dry needling','Novo','Área do paciente',P,addDias(3),'09:30',addDias(3)+'T09:30',K6,0,1).lastInsertRowid;
LI.run(P,now,'Sessão do pacote','pacote_sessao',0,'incluido_no_pacote',K6,'lead:'+L1);
const L2=NL.run(now+1,'Paciente Com Acesso','81999990022','Massagem relaxante + Ventosaterapia','Novo','Área do paciente',P,addDias(5),'14:00',addDias(5)+'T14:00',null,60,1).lastInsertRowid;
const c=await ctx({width:1366,height:900});await c.route(/wa\.me|whatsapp/,r=>r.fulfill({contentType:'text/html',body:'ok'}));const pg=await c.newPage();const errs=[];pg.on('pageerror',e=>errs.push(e.message));
await pg.goto(B+'/admin');await pg.waitForSelector('#app:not([hidden])');await pg.click('[data-t=s]');await pg.waitForSelector('.l');
const card=pg.locator('.l.sol',{hasText:'Recuperação Integrada'});
ck('pedido de quem tem acesso: "Já é paciente e tem acesso" e botão "Confirmar atendimento"',/Já é paciente e tem acesso/.test(await card.innerText())&&await card.getByRole('button',{name:'Confirmar atendimento'}).isVisible());
await card.getByRole('button',{name:'Ficha do paciente'}).click();await pg.waitForTimeout(500);
const fic=pg.locator('#app');
ck('"Ficha do paciente" abre a ficha (aba Pacientes)',(await pg.locator('[data-t].on').innerText())==='Pacientes'&&/Paciente Com Acesso/.test(await fic.innerText())&&/Precisa de atenção/.test(await fic.innerText()));
const att=pg.locator('.att',{hasText:'Pedido aguardando confirmação (Recuperação Integrada'});
ck('ficha mostra o pedido com Confirmar e Recusar',await att.getByRole('button',{name:'Confirmar'}).isVisible()&&await att.getByRole('button',{name:'Recusar'}).isVisible());
if(process.argv[2])await pg.screenshot({path:OUT+'/v381-ficha-confirmar.png'});
await att.getByRole('button',{name:'Confirmar'}).click();const m=pg.locator('.mdl-box');await m.waitFor();
ck('janela avisa que não gera convite novo',/nenhum convite novo/.test(await m.innerText()));
const [pop]=await Promise.all([c.waitForEvent('page'),m.getByRole('button',{name:'Confirmar e abrir o WhatsApp'}).click()]);
await pop.waitForURL(/wa\.me|whatsapp/,{timeout:10000}).catch(()=>{});const wa=decodeURIComponent(pop.url());await pop.close();await pg.waitForTimeout(600);
ck('WhatsApp com o endereço da área, sem convite',/\/paciente/.test(wa)&&!/ativar=/.test(wa),wa);
ck('pedido confirmado (Agendado)',db.raw.prepare('SELECT status FROM leads WHERE id=?').get(L1).status==='Agendado');
ck('continua na ficha do paciente depois de confirmar',(await pg.locator('[data-t].on').innerText())==='Pacientes'&&/Paciente Com Acesso/.test(await fic.innerText()));
ck('ficha atualizada: pedido da Integrada passa a mostrar "Concluir atendimento"',await pg.locator('#app .l.sol',{hasText:'Recuperação Integrada'}).getByRole('button',{name:'Concluir atendimento'}).isVisible());
const att2=pg.locator('.att',{hasText:'Pedido aguardando confirmação (Relaxamento'});
await att2.getByRole('button',{name:'Recusar'}).click();const m2=pg.locator('.mdl-box');await m2.waitFor();
await m2.getByRole('button',{name:'Recusar pedido'}).click();await pg.waitForTimeout(700);
ck('Recusar na ficha cancela o pedido',db.raw.prepare('SELECT status FROM leads WHERE id=?').get(L2).status==='Cancelado');
ck('continua na ficha depois de recusar e o pedido some de "aguardando"',(await pg.locator('[data-t].on').innerText())==='Pacientes'&&!/aguardando confirmação \(Relaxamento/.test(await fic.innerText()));
const fc=pg.locator('#app .l.sol',{hasText:'Recuperação Integrada'});
ck('ficha mostra o cartão completo do pedido (sem botão "Ficha do paciente")',await fc.count()===1&&await fc.getByRole('button',{name:'Concluir atendimento'}).isVisible()&&!(await fc.getByRole('button',{name:'Ficha do paciente'}).count()));
await fc.getByRole('button',{name:'Mais ações'}).click();const mn=await pg.locator('.mnu').innerText();
ck('menu ⋯ na ficha: lembrar, não compareceu e cancelar',/Lembrar pelo WhatsApp/.test(mn)&&/não compareceu/.test(mn)&&/Cancelar atendimento/.test(mn),mn);
await pg.keyboard.press('Escape');await pg.mouse.click(5,5);
await fc.getByRole('button',{name:'Concluir atendimento'}).click();await pg.waitForTimeout(300);
const mc=pg.locator('.yc, .mdl-box').last();if(await mc.count())await mc.getByRole('button',{name:/Concluir/}).last().click();await pg.waitForTimeout(800);
ck('Concluir atendimento direto na ficha',db.raw.prepare('SELECT status FROM leads WHERE id=?').get(L1).status==='Concluído'&&(await pg.locator('[data-t].on').innerText())==='Pacientes');
ck('ficha mostra o último atendimento concluído com "Pedir avaliação"',/Último atendimento concluído/.test(await fic.innerText())&&await pg.locator('#app .l.sol',{hasText:'Recuperação Integrada'}).getByRole('link',{name:'Pedir avaliação'}).isVisible());
if(process.argv[2])await pg.screenshot({path:OUT+'/v381-ficha-concluido.png',fullPage:true});
ck('nenhum erro de JavaScript',!errs.length,errs.join(' | '));
await br.close();srv.close();console.log(`\n${ok} passaram; ${bad} falharam.`);process.exit(bad?1:0)
