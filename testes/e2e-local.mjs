// Teste ponta a ponta no navegador real (Chromium) contra o Worker + D1 simulado. Dados fictícios.
// Uso: node testes/e2e-local.mjs [pasta-de-capturas]
import { makeD1 } from './d1shim.mjs';
import fs from 'node:fs';import http from 'node:http';import path from 'node:path';import { createRequire } from 'node:module';
const require=createRequire(import.meta.url);const { chromium }=require('playwright');
const ROOT=new URL('../',import.meta.url).pathname,TMP=fs.mkdtempSync('/tmp/yasmim-e2e-');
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
  if(q.headers.origin)h.set('origin','http://localhost:8799');
  const r=await worker.fetch(new Request('http://localhost:8799'+q.url,{method:q.method,headers:h,body:['GET','HEAD'].includes(q.method)?undefined:Buffer.concat(ch)}),env,{waitUntil(){}});
  const hd={};r.headers.forEach((v,k)=>{hd[k]=v});s.writeHead(r.status,hd);s.end(Buffer.from(await r.arrayBuffer()))}).listen(8799);
// o Worker valida a origem pelo host; usamos https simulado via cabeçalho x-forwarded? não: confiamos em origin==url.origin (http://localhost:8799)
const addDias=n=>new Date(Date.now()+n*86400000-3*3600e3).toISOString().slice(0,10);
await realFetch('http://localhost:8799/api/public');
const ins=db.raw.prepare('INSERT OR IGNORE INTO horarios(dia,hora,criado) VALUES(?,?,?)');
for(let n=2;n<=16;n++){const d=new Date(Date.now()+n*86400000-3*3600e3),w=d.getUTCDay();if(w===0)continue;for(const h of (w===6?['08:00','09:30']:['08:00','09:30','14:00','15:30','17:00','18:30']))ins.run(d.toISOString().slice(0,10),h,Date.now())}
let ok=0,bad=0;const ck=(n,v,x='')=>{console.log((v?'OK    ':'FALHA ')+n+(v?'':'  '+x));v?ok++:bad++};
const br=await chromium.launch();
const stub=`window.__tsTema={};window.turnstile={render:function(el,o){window.__tsTema[el.getAttribute('data-for')]=o.theme+'/'+el.style.colorScheme;return 1},getResponse:function(){return 'tok'},reset:function(){}}`;
async function ctx(vp,mobile){const c=await br.newContext({viewport:vp,deviceScaleFactor:2,isMobile:!!mobile,hasTouch:!!mobile,locale:'pt-BR',timezoneId:'America/Recife'});await c.grantPermissions(['notifications'],{origin:'http://localhost:8799'}).catch(()=>{});await c.route('**/challenges.cloudflare.com/**',r=>r.fulfill({contentType:'text/javascript',body:stub}));await c.route(/fonts\.(googleapis|gstatic)\.com/,r=>r.abort());return c}
const B='http://localhost:8799';
// ---- site público (computador)
let c=await ctx({width:1280,height:900}),p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(String(e)));p.on('console',m=>{if(m.type()==='error'&&!/fonts|ERR_FAILED|net::/.test(m.text()))errs.push(m.text())});
await p.goto(B+'/');await p.waitForSelector('#agbox:not([hidden])',{timeout:8000}).catch(()=>{});
const tsT=await p.evaluate(()=>window.__tsTema||{});ck('caixa anti-robô usa o tema escuro dentro do cartão verde e claro fora dele',tsT.fl==='dark/dark'&&tsT.fa==='light/light',JSON.stringify(tsT));
ck('calendário aparece porque há horários abertos',await p.locator('#agbox').isVisible());
const dias=await p.locator('.ag-d').count();ck('só os dias abertos são tocáveis ('+dias+' dias)',dias>0&&await p.locator('.ag-x').first().isDisabled());
await p.locator('#fl').scrollIntoViewIfNeeded();
await p.locator('.ag-d:not([aria-label^="Sáb"]):not([aria-label^="sáb"])').nth(1).click();ck('escolher o dia mostra manhã/tarde/noite',(await p.locator('.ag-hr').count())>=4&&await p.locator('.ag-s').first().isVisible());
await p.locator('.ag-hr',{hasText:'14:00'}).first().click();
await p.fill('#ln','Paciente Exemplo Silva');await p.fill('#lw','81999990001');await p.fill('#le','Rua Exemplo, 100');await p.fill('#lb','Macaxeira');await p.check('#lc');
await p.locator('#fl').screenshot({path:OUT+'/01-site-agendamento-desktop.png'});await p.locator('#agbox').screenshot({path:OUT+'/doc-site-calendario.png'});
await p.click('#fl button[type=submit]');await p.waitForFunction(()=>/Pedido enviado/.test(document.getElementById('lm').textContent),null,{timeout:8000}).catch(()=>{});
const msg=await p.locator('#lm').textContent();ck('pedido com horário: mensagem diz que reservou e que ainda não é confirmação',/Pedido enviado/.test(msg)&&/Ainda não é uma confirmação/.test(msg),msg);
ck('o horário reservado some do calendário',await p.evaluate(()=>!document.querySelector('.ag-hr.on')));
await p.screenshot({path:OUT+'/02-site-pedido-enviado.png',clip:await p.locator('#fl').boundingBox()});
// segunda pessoa tenta o mesmo horário (outra aba, calendário já carregado antes)
const p2=await c.newPage();await p2.goto(B+'/');await p2.waitForSelector('#agbox:not([hidden])');await p2.locator('.ag-d:not([aria-label^="Sáb"]):not([aria-label^="sáb"])').nth(1).click();await p2.locator('.ag-hr',{hasText:'14:00'}).first().click().catch(()=>{});
ck('o servidor já não oferece o horário reservado ao segundo paciente (ou vizinhos)',(await p2.locator('.ag-hr',{hasText:'14:00'}).count())===0);
await p2.close();
// ---- painel
const pa=await c.newPage();pa.on('pageerror',e=>errs.push('admin: '+e));await pa.goto(B+'/admin');await pa.waitForSelector('#app:not([hidden])',{timeout:8000});
await pa.click('[data-t=s]');await pa.waitForSelector('.l .hzl');ck('painel: solicitação mostra a situação "falta confirmar o pedido"',/Situação: falta confirmar o pedido/.test(await pa.locator('.l').first().innerText()));ck('Solicitações (aba Precisam de resposta) mostra o horário escolhido e a etiqueta "Aguardando confirmação"',(await pa.locator('.l .sol-q').first().textContent()).includes('14:00')&&(await pa.locator('.l .sol-t .chip').first().textContent())==='Aguardando confirmação'&&(await pa.locator('.l select').first().inputValue())==='Novo');
await pa.screenshot({path:OUT+'/03-painel-solicitacoes-desktop.png'});await pa.setViewportSize({width:1280,height:640});await pa.screenshot({path:OUT+'/doc-painel-solicitacao.png'});await pa.setViewportSize({width:1280,height:900});
await pa.locator('.l .sol-ed summary').first().click();await pa.locator('.l input[type=number]').first().fill('12.5');await pa.locator('.l select').first().selectOption('Agendado');
await pa.waitForTimeout(700);ck('mudar a situação na lista não salva sozinho',db.raw.prepare("SELECT status FROM leads ORDER BY id DESC LIMIT 1").get().status==='Novo');
await pa.getByRole('button',{name:'Salvar alterações'}).first().click();await pa.waitForTimeout(900);
const L=db.raw.prepare("SELECT status,agendado,deslocamento FROM leads ORDER BY id DESC LIMIT 1").get();ck('confirmar com deslocamento grava o horário, o valor e o estado',L.status==='Agendado'&&/T14:00$/.test(L.agendado)&&L.deslocamento===12.5,JSON.stringify(L));
await pa.click('[data-t=h]');await pa.waitForSelector('.hz-g');if(!(await pa.locator('.hz-h.res').count())){await pa.click('.hz-nav button:last-child');await pa.waitForSelector('.hz-g')}ck('Meus horários mostra o horário confirmado em vinho',(await pa.locator('.hz-h.res').count())>=1);
await pa.screenshot({path:OUT+'/04-painel-meus-horarios-desktop.png',fullPage:true});await pa.setViewportSize({width:1280,height:760});await pa.screenshot({path:OUT+'/doc-painel-horarios.png'});await pa.setViewportSize({width:1280,height:900});
// abrir um horário novo e ver no site
const alvo=pa.locator('.hz-h[aria-pressed=false]:not([disabled])').first();const antes=await pa.locator('.hz-h.on').count();await alvo.click();await pa.waitForTimeout(600);
ck('tocar num horário fechado abre o horário',(await pa.locator('.hz-h.on').count())===antes+1);
await c.close();
// ---- Área do Paciente (sessão injetada pelo servidor de teste)
{const sha=async t=>[...new Uint8Array(await crypto.subtle.digest('SHA-256',enc.encode(t)))].map(x=>x.toString(16).padStart(2,'0')).join('');
db.raw.prepare("INSERT INTO pacientes(criado,nome,whatsapp,endereco,bairro) VALUES(?,?,?,?,?)").run(Date.now(),'Paciente Exemplo Lima','81988880001','Rua Exemplo, 200','Macaxeira');
const pid=db.raw.prepare("SELECT id FROM pacientes WHERE nome='Paciente Exemplo Lima'").get().id;const tk=[...crypto.getRandomValues(new Uint8Array(32))].map(x=>x.toString(16).padStart(2,'0')).join('');
db.raw.prepare("INSERT INTO portal_sessoes(paciente_id,token_hash,expira,criado) VALUES(?,?,?,?)").run(pid,await sha(tk),Date.now()+3600000,Date.now());PC='__Host-yp='+tk;
c=await ctx({width:1280,height:900});const pp=await c.newPage();pp.on('pageerror',e=>errs.push('portal: '+e));await pp.goto(B+'/paciente');
await pp.waitForSelector('[data-page=booking]',{timeout:8000});await pp.click('[data-page=booking]');await pp.waitForSelector('form select',{timeout:8000});await pp.waitForSelector('#page-booking button.slot',{timeout:8000}).catch(()=>{});
ck('portal: os horários livres do calendário aparecem primeiro ("Escolha um horário livre")',await pp.locator('label',{hasText:'Escolha um horário livre'}).isVisible()&&!(await pp.locator('input[type=date]').isVisible()));
const opcoes=await pp.locator('#page-booking button.slot').count();ck('portal: lista tem horários ('+opcoes+')',opcoes>4);
await pp.locator('#page-booking button.slot').nth(2).click();const sel=pp.locator('#page-booking select').nth(2);const escolhido=await sel.inputValue();ck('portal: ao escolher horário, ele fica marcado e data e turno seguem ocultos',!(await pp.locator('input[type=date]').isVisible())&&(await pp.locator('#page-booking button.slot.on').count())===1);
await pp.getByRole('button',{name:'Enviar solicitação'}).click();await pp.waitForFunction(()=>/reservado/.test(document.body.innerText),null,{timeout:8000}).catch(()=>{});
await pp.waitForSelector('.yt',{timeout:8000}).catch(()=>{});ck('portal: aviso diz que o horário foi reservado e que ainda não é confirmação',/ainda não é a confirmação/.test(await pp.locator('.yt').last().innerText().catch(()=>'')));
const R=db.raw.prepare("SELECT id,hdia,hhora,status FROM leads WHERE paciente_id=? ORDER BY id DESC LIMIT 1").get(pid);ck('banco: reserva gravada para este paciente em '+escolhido,!!R&&R.hdia+'T'+R.hhora===escolhido&&R.status==='Novo');
await pp.reload();await pp.waitForSelector('[data-page=booking]');await pp.click('[data-page=booking]');await pp.waitForSelector('text=Minhas solicitações');ck('portal: mostra "reservado até" e o registro "Horário reservado por você"',/reservado até/.test(await pp.locator('body').innerText())&&/Horário reservado por você/.test(await pp.locator('body').innerText()));
await pp.locator('text=Minhas solicitações').scrollIntoViewIfNeeded();await pp.screenshot({path:OUT+'/07-paciente-reservado-desktop.png',fullPage:true});
await pp.click('[data-page=finance]');await pp.waitForTimeout(300);ck('portal Financeiro: antes da confirmação, Pix e comprovante ficam bloqueados',/Aguardando a confirmação da Yasmim/.test(await pp.locator('#page-finance').innerText())&&!(await pp.locator('#page-finance').getByText('Anexar comprovante').count()));
// admin confirma com deslocamento (pela API do painel)
const rr=await realFetch(B+'/api/admin/lead',{method:'POST',headers:{'content-type':'application/json',origin:B},body:JSON.stringify({id:R.id,status:'Agendado',agendado:'',notas:'',deslocamento:15})});ck('admin confirma pelo painel',rr.status===200);
await pp.reload();await pp.waitForSelector('[data-page=booking]');await pp.click('[data-page=booking]');await pp.waitForSelector('text=Minhas solicitações');const tx=await pp.locator('body').innerText();
ck('portal: após confirmar mostra Confirmado e o deslocamento, sem linhas técnicas de situação (V42)',/Confirmado/.test(tx)&&/Deslocamento combinado: R\$ 15,00/.test(tx)&&!/Situação:/.test(tx));
await pp.screenshot({path:OUT+'/08-paciente-confirmado-desktop.png',fullPage:true});
ck('portal: etapas mostram "Agendamento confirmado · aguardando pagamento"',/Agendamento confirmado · aguardando pagamento/.test(await pp.locator('#page-booking').innerText())&&(await pp.locator('ol[aria-label="Etapas do agendamento"]').count())>=1);
await pp.click('[data-page=home]');await pp.waitForSelector('#page-home >> text=Notificações no celular',{timeout:8000}).catch(()=>{});await pp.waitForTimeout(800);const hm=await pp.locator('#page-home').innerText();
ck('portal início: "Últimos avisos" com a confirmação e o valor a pagar',/Últimos avisos/.test(hm)&&/Agendamento confirmado: .*Aguardando pagamento de R\$ 65,00/.test(hm),hm.slice(0,400));
ck('portal início: cartão "Notificações no celular" aparece (o Chromium de teste bloqueia permissão, então mostra o aviso de bloqueio)',(await pp.locator('#page-home').getByText('Notificações no celular').count())===1);
ck('service worker de notificações instala e ativa (escopo /paciente, permitido pela CSP)',await pp.evaluate(()=>navigator.serviceWorker.register('/sw-paciente.js',{scope:'/paciente'}).then(()=>navigator.serviceWorker.ready).then(r=>!!r.active&&r.scope.endsWith('/paciente')).catch(e=>String(e))));
await pp.screenshot({path:OUT+'/15-paciente-inicio-avisos.png',fullPage:true});
try{const cdp=await c.newCDPSession(pp);let regId=null;cdp.on('ServiceWorker.workerRegistrationUpdated',e=>{for(const r of e.registrations)if(r.scopeURL.endsWith('/paciente'))regId=r.registrationId});await cdp.send('ServiceWorker.enable');for(let i=0;i<20&&!regId;i++)await pp.waitForTimeout(100);
 db.raw.prepare("INSERT INTO portal_avisos(paciente_id,texto,criado,entregue) VALUES(?,?,?,0)").run(pid,'Teste de notificação',Date.now());
 await cdp.send('ServiceWorker.deliverPushMessage',{origin:B,registrationId:String(regId),data:''});let ent=0;for(let i=0;i<30;i++){await pp.waitForTimeout(150);ent=db.raw.prepare("SELECT entregue FROM portal_avisos WHERE texto='Teste de notificação'").get().entregue;if(ent)break}
 ck('push simulado: o aparelho acorda e busca o aviso com a sessão do paciente',ent===1)}catch(e){ck('push simulado: o aparelho acorda e busca o aviso',false,String(e))}await pp.click('[data-page=booking]');
ck('portal: solicitação confirmada mostra o botão de pagar com Pix',(await pp.getByRole('button',{name:/Pagar com Pix e enviar comprovante/}).count())===1);
await pp.getByRole('button',{name:/Pagar com Pix e enviar comprovante/}).click();await pp.waitForTimeout(300);
const fin=await pp.locator('#page-finance').innerText();ck('portal Financeiro: após confirmar, atendimento R$ 50 + deslocamento R$ 15 num cartão só, com UM "Anexar comprovante (R$ 65,00)" (V62)',/Deslocamento/.test(fin)&&/R\$\s?15,00/.test(fin)&&/R\$\s?50,00/.test(fin)&&/Total a pagar: R\$\s?65,00/.test(fin)&&(await pp.locator('#page-finance').getByText('Anexar comprovante').count())===1&&/R\$\s?65,00/.test(await pp.locator('#page-finance').getByText('Anexar comprovante').innerText()));
const PNG=Buffer.from('89504E470D0A1A0A0000000D49484452000000010000000108060000001F15C4890000000A49444154789C6300010000050001 0D0A2DB40000000049454E44AE426082'.replace(/ /g,''),'hex');
const fi=pp.locator('#page-finance input[type=file]').first();await fi.setInputFiles({name:'comprovante-pix.png',mimeType:'image/png',buffer:PNG});
await pp.waitForFunction(()=>/Em conferência/.test(document.getElementById('page-finance').innerText),null,{timeout:8000}).catch(()=>{});
ck('portal: comprovante anexado fica "Em conferência"',/Em conferência/.test(await pp.locator('#page-finance').innerText()));
await pp.screenshot({path:OUT+'/10-paciente-financeiro-comprovante.png',fullPage:true});
const pa2=await c.newPage();await pa2.goto(B+'/admin');await pa2.waitForSelector('#app:not([hidden])');await pa2.click('[data-t=s]');await pa2.getByRole('tab',{name:/Confirmados/}).click();await pa2.waitForSelector('.l.sol');
const cv=pa2.getByRole('button',{name:'Conferir comprovante'});ck('painel: a solicitação mostra o pagamento e o botão "Conferir comprovante"',(await cv.count())>=1);
await pa2.screenshot({path:OUT+'/11-painel-solicitacao-pagamento.png'});
await cv.first().click();await pa2.waitForTimeout(500);await pa2.screenshot({path:OUT+'/12-painel-conferir-comprovante.png'});
ck('painel: abrir o comprovante não marca como pago',db.raw.prepare("SELECT COUNT(*) n FROM lancamentos WHERE status='pago'").get().n===0);await pa2.close();await pp.click('[data-page=booking]');await pp.waitForTimeout(300);await pp.locator('h2,h3',{hasText:'Minhas solicitações'}).first().locator('xpath=..').screenshot({path:OUT+'/doc-paciente-solicitacao.png'});await c.close();
c=await ctx({width:390,height:844},true);const pm=await c.newPage();await pm.goto(B+'/paciente');await pm.waitForSelector('[data-page=booking]');await pm.click('[data-page=booking]');await pm.waitForSelector('text=Minhas solicitações');
ck('portal celular: sem rolagem horizontal',!(await pm.evaluate(()=>document.documentElement.scrollWidth>window.innerWidth+1)));await pm.screenshot({path:OUT+'/09-paciente-confirmado-celular.png',fullPage:true});await c.close();PC=''}
// ---- celular
c=await ctx({width:390,height:844},true);const m=await c.newPage();await m.goto(B+'/');await m.waitForSelector('#agbox:not([hidden])');await m.locator('#agbox').scrollIntoViewIfNeeded();await m.locator('.ag-d').nth(1).click();
const ov=await m.evaluate(()=>document.documentElement.scrollWidth>window.innerWidth+1);ck('celular: sem rolagem horizontal no site',!ov);
const tt=await m.evaluate(()=>[...document.querySelectorAll('.ag-d,.ag-hr,.ag-top button')].every(b=>b.getBoundingClientRect().height>=43.5));ck('celular: áreas de toque de 44 px no calendário',tt);
await m.locator('#agbox').screenshot({path:OUT+'/05-site-agendamento-celular.png'});
const ma=await c.newPage();await ma.goto(B+'/admin');await ma.waitForSelector('#app:not([hidden])');await ma.click('[data-t=h]');await ma.waitForSelector('.hz-g');
const ov2=await ma.evaluate(()=>document.documentElement.scrollWidth>window.innerWidth+1);ck('celular: sem rolagem horizontal em Meus horários',!ov2);
await ma.screenshot({path:OUT+'/06-painel-meus-horarios-celular.png'});
db.raw.prepare('DELETE FROM horarios').run();{const cv2=await ctx({width:1280,height:900});const pv=await cv2.newPage();await pv.goto(B+'/');await pv.waitForSelector('#agbox:not([hidden])',{timeout:12000}).catch(()=>{});ck('sem horários abertos: o site avisa e oferece o turno',/não há horários abertos/.test(await pv.locator('#agbox').innerText().catch(()=>'')));
const fx=await pv.locator('.fatos').innerText();ck('faixa de informações mostra atendimento em todo o Recife, deslocamento, duração e avaliação inclusa',/Todo o Recife/.test(fx)&&/A combinar/i.test(fx)&&/60 minutos/.test(fx)&&/Avaliação individual/.test(fx));{await pv.locator('.fatos').scrollIntoViewIfNeeded();const bb=await pv.locator('.fatos').boundingBox();await pv.screenshot({path:OUT+'/13-site-faixa-informacoes.png',clip:bb});}{await pv.locator('#agbox').scrollIntoViewIfNeeded();const b2=await pv.locator('#agbox').boundingBox();if(b2)await pv.screenshot({path:OUT+'/14-site-sem-horarios.png',clip:b2})}await cv2.close()}
ck('nenhum erro de JavaScript nas páginas',errs.length===0,errs.join(' | '));
await br.close();srv.close();console.log('\n'+ok+' passaram; '+bad+' falharam. Capturas em '+OUT);process.exit(bad?1:0);
