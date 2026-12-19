// V38 "cliente fiel": 2 pessoas, lista de espera, avaliação, agendar de novo, ficha de saúde (só no painel) e pacientes sumidos. Worker + D1 simulado, dados fictícios.
// Uso: node testes/e2e-v38.mjs [pasta-de-capturas]
import { makeD1 } from './d1shim.mjs';
import fs from 'node:fs';import http from 'node:http';import path from 'node:path';import { createRequire } from 'node:module';
const require=createRequire(import.meta.url);const { chromium }=require('playwright');
const ROOT=new URL('../',import.meta.url).pathname,TMP=fs.mkdtempSync('/tmp/yasmim-e2e-v38-');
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
  if(q.headers.origin)h.set('origin','http://localhost:8836');
  const r=await worker.fetch(new Request('http://localhost:8836'+q.url,{method:q.method,headers:h,body:['GET','HEAD'].includes(q.method)?undefined:Buffer.concat(ch)}),env,{waitUntil(){}});
  const hd={};r.headers.forEach((v,k)=>{hd[k]=v});s.writeHead(r.status,hd);s.end(Buffer.from(await r.arrayBuffer()))}).listen(8836);
// o Worker valida a origem pelo host; usamos https simulado via cabeçalho x-forwarded? não: confiamos em origin==url.origin (http://localhost:8836)
const addDias=n=>new Date(Date.now()+n*86400000-3*3600e3).toISOString().slice(0,10);
await realFetch('http://localhost:8836/api/public');
const ins=db.raw.prepare('INSERT OR IGNORE INTO horarios(dia,hora,criado) VALUES(?,?,?)');
for(let n=2;n<=16;n++){const d=new Date(Date.now()+n*86400000-3*3600e3),w=d.getUTCDay();if(w===0)continue;for(const h of (w===6?['08:00','09:30']:['08:00','09:30','14:00','15:30','17:00','18:30']))ins.run(d.toISOString().slice(0,10),h,Date.now())}
let ok=0,bad=0;const ck=(n,v,x='')=>{console.log((v?'OK    ':'FALHA ')+n+(v?'':'  '+x));v?ok++:bad++};
const br=await chromium.launch();
const stub=`window.__tsTema={};window.turnstile={render:function(el,o){window.__tsTema[el.getAttribute('data-for')]=o.theme+'/'+el.style.colorScheme;return 1},getResponse:function(){return 'tok'},reset:function(){}}`;
async function ctx(vp,mobile){const c=await br.newContext({viewport:vp,deviceScaleFactor:2,isMobile:!!mobile,hasTouch:!!mobile,locale:'pt-BR',timezoneId:'America/Recife'});await c.grantPermissions(['notifications'],{origin:'http://localhost:8836'}).catch(()=>{});await c.route('**/challenges.cloudflare.com/**',r=>r.fulfill({contentType:'text/javascript',body:stub}));await c.route(/fonts\.(googleapis|gstatic)\.com/,r=>r.abort());return c}
const B='http://localhost:8836';
const VID=process.env.VIDEO?OUT+'/video':null;
const api=async(u,b)=>{const r=await realFetch(B+u,{method:b?'POST':'GET',headers:{'content-type':'application/json',origin:B,...(u.startsWith('/api/admin/')?{cookie:ADM}:{})},body:b?JSON.stringify(b):undefined});return {status:r.status,json:await r.json().catch(()=>({})),headers:r.headers}};
const q1=(sql,...a)=>db.raw.prepare(sql).get(...a);
async function ctxV(vp,mobile){const c=await br.newContext({viewport:vp,deviceScaleFactor:1,isMobile:!!mobile,hasTouch:!!mobile,locale:'pt-BR',timezoneId:'America/Recife',...(VID?{recordVideo:{dir:VID,size:vp}}:{})});await c.route('**/challenges.cloudflare.com/**',r=>r.fulfill({contentType:'text/javascript',body:stub}));await c.route(/fonts\.(googleapis|gstatic)\.com/,r=>r.abort());return c}
const errs=[];const vigia=p=>{p.on('pageerror',e=>errs.push(p.url()+' '+String(e)))};
const PNG=Buffer.from('89504E470D0A1A0A0000000D49484452000000010000000108060000001F15C4890000000A49444154789C63000100000500010D0A2DB40000000049454E44AE426082','hex');
let c;const pausa=ms=>new Promise(r=>setTimeout(r,Math.min(ms,400)));
const shot=(pg,n)=>pg.screenshot({path:OUT+'/'+n+'.png',fullPage:false});
const D1=addDias(5);
// ===== Site público: 2 pessoas e lista de espera =====
c=await ctx({width:390,height:844},true);await c.addInitScript(()=>{try{localStorage.setItem('ya_org','x')}catch(e){}});let p=await c.newPage();vigia(p);
await p.goto(B+'/');await p.waitForSelector('#l2p',{state:'attached'});
await p.locator('#ls').selectOption('Liberação miofascial + Ventosaterapia');
await p.locator('#l2p').scrollIntoViewIfNeeded();await p.locator('#l2p').check();await pausa(500);
ck('site: "2 pessoas" mostra o nome da 2ª pessoa e o preço x2',await p.locator('#l2n').isVisible()&&/2 × R\$ 80(,00)? = R\$ 160/.test(await p.locator('#lmh').innerText()),await p.locator('#lmh').innerText());
ck('site: com 2 pessoas, "Pacote" fica desativado',await p.locator('#lmp').isDisabled());
await p.waitForFunction(()=>document.querySelectorAll('#agc .ag-d').length>0,null,{timeout:6000}).catch(()=>{});
await p.locator('#agc .ag-d').first().click();await pausa(300);const hs=await p.locator('#ags .ag-hr').allInnerTexts();
await p.locator('#ags .ag-hr').first().click();
await p.fill('#ln','Marina Teste');await p.fill('#lw','81988887777');await p.fill('#le','Rua das Flores, 10');await p.fill('#lb','Casa Amarela');await p.fill('#l2n','Paulo Teste');await p.check('#lc');
await p.locator('#l2w').scrollIntoViewIfNeeded();await shot(p,'v38-site-2pessoas');
await p.locator('#fl button[type=submit]').click();await p.waitForFunction(()=>/Pedido enviado|Solicitação enviada|Não foi/.test(document.getElementById('lm').textContent),null,{timeout:8000}).catch(()=>{});
const L2=q1("SELECT * FROM leads WHERE whatsapp LIKE '%988887777'");
ck('site: pedido de 2 pessoas chega com R$ 160 e o nome da 2ª pessoa',L2&&L2.pessoas===2&&L2.pessoa2==='Paulo Teste'&&L2.valor===160,JSON.stringify(L2||{}));
ck('site: depois de enviar, "2 pessoas" volta a ficar desmarcado',!(await p.locator('#l2p').isChecked())&&!(await p.locator('#lmp').isDisabled()));
// lista de espera
await p.fill('#ln','Bianca Espera');await p.fill('#lw','81977776666');await p.check('#lc');
await p.locator('#lesp').scrollIntoViewIfNeeded();await p.locator('#lesp').click();await p.waitForFunction(()=>/Pronto|Não foi|Aguarde|Confira|Marque/.test(document.getElementById('lespm').textContent),null,{timeout:6000}).catch(()=>{});
ck('site: "Entrar na lista de espera" usa os dados do formulário',/Pronto! Você está na lista de espera/.test(await p.locator('#lespm').innerText())&&!!q1("SELECT 1 FROM lista_espera WHERE whatsapp='81977776666' AND status='aguardando'"),await p.locator('#lespm').innerText());
await shot(p,'v38-site-espera');await c.close();

// ===== Paciente: histórico, avaliar, agendar de novo, 2 pessoas, lista de espera =====
const pac=await api('/api/admin/paciente',{nome:'Joana Exemplo',whatsapp:'81966665555',endereco:'Rua B, 2',bairro:'Graças'});const PID=pac.json.id;
db.raw.prepare("INSERT INTO leads(criado,nome,whatsapp,endereco,bairro,servico,turno,status,paciente_id,valor,hdia,hhora,agendado) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?)").run(Date.now()-40*864e5,'Joana Exemplo','81966665555','Rua B, 2','Graças','Liberação miofascial + Ventosaterapia','Tarde','Agendado',PID,80,'','', '2026-11-01T14:00');
const LJ=q1("SELECT id FROM leads WHERE paciente_id=?",PID).id;
await api('/api/admin/lead',{id:LJ,status:'Concluído',agendado:'2026-11-01T14:00'});
await api('/api/admin/google',{url:'https://g.page/r/EXEMPLO/review'});
const inv=await api('/api/admin/convite',{paciente_id:PID});const at=await api('/api/paciente/ativar',{token:inv.json.url.split('ativar=')[1],senha:'SenhaJoana#20266'});PC=(at.headers.get('set-cookie')||'').split(';')[0];
c=await ctx({width:390,height:844},true);let q=await c.newPage();vigia(q);await q.goto(B+'/paciente');await q.waitForSelector('[data-page=booking]');await pausa(500);
let ht=await q.locator('#page-home').innerText();
ck('paciente: início pede a avaliação do atendimento concluído',/Como foi seu atendimento\?/.test(ht));
ck('paciente: botão "Agendar de novo" com o último atendimento',await q.getByRole('button',{name:/Agendar de novo: Alívio e Recuperação/}).isVisible());
await q.locator('.stars-p .star').nth(4).click();await q.locator('#page-home textarea').fill('Muito bom, me senti leve.');await q.locator('#page-home .chk-p input').check();
await q.locator('#page-home .card',{hasText:'Como foi seu atendimento'}).scrollIntoViewIfNeeded();await shot(q,'v38-paciente-avaliar');
await q.getByRole('button',{name:'Enviar avaliação'}).click();await q.waitForSelector('text=Obrigada pela avaliação!',{timeout:6000}).catch(()=>{});
ck('paciente: nota 5 agradece e oferece avaliar no Google',await q.getByRole('link',{name:'Avaliar no Google'}).isVisible()&&(await q.getByRole('link',{name:'Avaliar no Google'}).getAttribute('href'))==='https://g.page/r/EXEMPLO/review');
const RV=q1('SELECT * FROM reviews WHERE lead_id=?',LJ);ck('paciente: avaliação entra para aprovação no painel',RV&&RV.aprovada===0&&RV.nota===5&&RV.nome==='Joana');
await shot(q,'v38-paciente-google');
await q.getByRole('button',{name:/Agendar de novo/}).click();await pausa(600);
ck('paciente: "Agendar de novo" abre o Agendar com o mesmo atendimento',await q.locator('#page-booking').isVisible()&&(await q.locator('#page-booking select').nth(1).inputValue())==='Liberação miofascial + Ventosaterapia');
await q.locator('#page-booking .chk-p input').check();await pausa(700);
ck('paciente: 2 pessoas mostra o nome da 2ª pessoa e R$ 160 com um deslocamento',/2 × R\$ 80,00 = R\$ 160,00/.test(await q.locator('#page-booking').innerText())&&await q.getByLabel('Nome da 2ª pessoa').isVisible());
await q.getByLabel('Nome da 2ª pessoa').fill('Pedro Exemplo');await q.waitForSelector('#page-booking .slot',{timeout:6000}).catch(()=>{});
await q.locator('#page-booking .chk-p').scrollIntoViewIfNeeded();await shot(q,'v38-paciente-2pessoas');
await q.locator('#page-booking .slot').first().click();await q.getByRole('button',{name:'Enviar solicitação'}).click();await pausa(1200);
const LP=q1("SELECT * FROM leads WHERE paciente_id=? AND status='Novo'",PID);
ck('paciente: pedido de 2 pessoas com R$ 160',LP&&LP.pessoas===2&&LP.pessoa2==='Pedro Exemplo'&&LP.valor===160,JSON.stringify(LP||{}));
await q.goto(B+'/paciente');await q.waitForSelector('[data-page=booking]');await q.click('[data-page=booking]');await pausa(500);
await q.getByRole('button',{name:'Entrar na lista de espera'}).click();await q.waitForSelector('text=Você está na lista de espera',{timeout:6000}).catch(()=>{});
ck('paciente: entra na lista de espera e vê a situação',/Você está na lista de espera desde/.test(await q.locator('#page-booking').innerText()));
await q.locator('.espera').scrollIntoViewIfNeeded();await shot(q,'v38-paciente-espera');
await c.close();

// ===== Painel =====
c=await ctx({width:1366,height:900});const a=await c.newPage();vigia(a);await a.goto(B+'/admin');await a.waitForSelector('#app:not([hidden])');await pausa(500);
let it=await a.locator('#p').innerText();
ck('painel: Início avisa a lista de espera (2 pessoas)',/2 pessoas na lista de espera/.test(it),it.slice(0,600));
await a.getByRole('button',{name:'Ver lista'}).click();await pausa(300);
ck('painel: lista de espera com WhatsApp e "Tirar da lista"',(await a.locator('.mdl .lrow').count())===2&&(await a.locator('.mdl a',{hasText:'WhatsApp'}).first().getAttribute('href')).includes('Abri%20novos%20hor%C3%A1rios'));
await shot(a,'v38-painel-espera');await a.locator('.mdl').getByRole('button',{name:'Fechar',exact:true}).last().click();
ck('painel: Pacientes sumidos mostra a Joana (40 dias)... agora com pedido em aberto, não aparece',!/Joana Exemplo\s*\d+ dias/.test(it));
// ficha de saúde
await a.evaluate(id=>abrirFicha(id,'resumo'),PID);await pausa(500);
ck('painel: Resumo da ficha lembra "Ficha de saúde ainda não preenchida"',/Ficha de saúde ainda não preenchida/.test(await a.locator('#c').innerText()));
await a.getByRole('button',{name:'Ficha de saúde',exact:true}).click();await a.waitForSelector('.ficha-s fieldset');
await a.locator('.ficha-s .chk',{hasText:'Pressão alta ou baixa'}).locator('input').check();await a.locator('.ficha-s .chk',{hasText:'Usa algum medicamento'}).locator('input').check();
await a.getByLabel('Queixa principal').fill('Dor na lombar ao acordar');await a.getByLabel('Medicamentos').fill('Losartana 50 mg');await a.getByLabel('Nível de dor (0 a 10)').selectOption('6');
await a.getByRole('button',{name:'Salvar ficha'}).click();await pausa(500);
ck('painel: salvar sem marcar a autorização é bloqueado',!q1('SELECT 1 FROM fichas_saude WHERE paciente_id=?',PID));
await a.locator('.ficha-ok input').check();await a.getByRole('button',{name:'Salvar ficha'}).click();await a.waitForFunction(()=>/Atualizada em/.test(document.getElementById('c').innerText),null,{timeout:6000}).catch(()=>{});
const FS=q1('SELECT dados FROM fichas_saude WHERE paciente_id=?',PID);
ck('painel: ficha salva com condições, queixa, remédio e dor',FS&&/"pressao","medicamento"/.test(FS.dados)&&/Losartana/.test(FS.dados)&&/"dor":6/.test(FS.dados));
ck('painel: aba mostra ✓ e os dados voltam preenchidos',await a.getByRole('button',{name:'Ficha de saúde ✓'}).isVisible()&&(await a.getByLabel('Medicamentos').inputValue())==='Losartana 50 mg');
await shot(a,'v38-painel-ficha');
// pedido de 2 pessoas
await a.click('[data-t=s]');await pausa(400);const st=await a.locator('#s').innerText();
ck('painel: pedido mostra "2 pessoas" com os dois nomes e o valor',/2 pessoas: Marina e Paulo Teste · R\$ 160,00 \+ 1 deslocamento/.test(st),st.slice(0,500));
await a.locator('.sol',{hasText:'Marina Teste'}).scrollIntoViewIfNeeded();await shot(a,'v38-painel-2pessoas');
// Google
await a.click('[data-t=a]');await pausa(300);
ck('painel: Avaliações mostra o link do Google salvo e a avaliação da Joana para aprovar',/Link salvo/.test(await a.locator('#a').innerText())&&/Joana/.test(await a.locator('#a').innerText()));
await a.getByRole('button',{name:'Trocar link do Google'}).click();await pausa(200);await shot(a,'v38-painel-google');
await a.locator('.mdl input').fill('https://exemplo.com/x');await a.locator('.mdl').getByRole('button',{name:'Salvar'}).click();await pausa(400);
ck('painel: link que não é do Google é recusado',q1("SELECT v FROM config WHERE k='google_avaliar'").v.includes('g.page'));
await c.close();
// sumidos: paciente com atendimento registrado há 70 dias
const p3=await api('/api/admin/paciente',{nome:'Carla Sumida',whatsapp:'81955554444',endereco:'Rua C',bairro:'Espinheiro'});
db.raw.prepare("INSERT INTO sessoes(paciente_id,data,servico,valor,pago,criado) VALUES(?,?,?,?,1,?)").run(p3.json.id,addDias(-70),'Massagem relaxante + Ventosaterapia',60,Date.now());
c=await ctx({width:1366,height:900});const a2=await c.newPage();vigia(a2);await a2.goto(B+'/admin');await a2.waitForSelector('#app:not([hidden])');await pausa(400);
const sc=a2.locator('.k',{hasText:'Pacientes sumidos'});
ck('painel: "Pacientes sumidos" separa mais de 60 dias e inclui atendimento registrado na ficha',/Há mais de 60 dias \(1\)/.test(await sc.innerText())&&/Carla Sumida\s*70 dias/.test(await sc.innerText()),await sc.innerText());
await sc.scrollIntoViewIfNeeded();await shot(a2,'v38-painel-sumidos');await c.close();
ck('nenhum erro de JavaScript nas páginas',errs.length===0,errs.join(' | '));
await br.close();srv.close();console.log('\n'+ok+' passaram; '+bad+' falharam.');process.exit(bad?1:0);
