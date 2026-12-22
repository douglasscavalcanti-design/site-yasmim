// Teste ponta a ponta no navegador real (Chromium) contra o Worker + D1 simulado. Dados fictícios.
// Uso: node testes/e2e-local.mjs [pasta-de-capturas]
import { makeD1 } from './d1shim.mjs';
import fs from 'node:fs';import http from 'node:http';import path from 'node:path';import { createRequire } from 'node:module';
const require=createRequire(import.meta.url);const { chromium }=require('playwright');
const ROOT=new URL('../',import.meta.url).pathname,TMP=fs.mkdtempSync('/tmp/yasmim-acesso-');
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
  if(q.headers.origin)h.set('origin','http://localhost:8798');
  const r=await worker.fetch(new Request('http://localhost:8798'+q.url,{method:q.method,headers:h,body:['GET','HEAD'].includes(q.method)?undefined:Buffer.concat(ch)}),env,{waitUntil(){}});
  const hd={};r.headers.forEach((v,k)=>{hd[k]=v});s.writeHead(r.status,hd);s.end(Buffer.from(await r.arrayBuffer()))}).listen(8798);
// o Worker valida a origem pelo host; usamos https simulado via cabeçalho x-forwarded? não: confiamos em origin==url.origin (http://localhost:8798)
const addDias=n=>new Date(Date.now()+n*86400000-3*3600e3).toISOString().slice(0,10);
await realFetch('http://localhost:8798/api/public');
const ins=db.raw.prepare('INSERT OR IGNORE INTO horarios(dia,hora,criado) VALUES(?,?,?)');
for(let n=2;n<=16;n++){const d=new Date(Date.now()+n*86400000-3*3600e3),w=d.getUTCDay();if(w===0)continue;for(const h of (w===6?['08:00','09:30']:['08:00','09:30','14:00','15:30','17:00','18:30']))ins.run(d.toISOString().slice(0,10),h,Date.now())}
let ok=0,bad=0;const ck=(n,v,x='')=>{console.log((v?'OK    ':'FALHA ')+n+(v?'':'  '+x));v?ok++:bad++};
const br=await chromium.launch();
const stub=`window.turnstile={render:function(){return 1},getResponse:function(){return 'tok'},reset:function(){}}`;
async function ctx(vp,mobile){const c=await br.newContext({viewport:vp,deviceScaleFactor:2,isMobile:!!mobile,hasTouch:!!mobile,locale:'pt-BR',timezoneId:'America/Recife'});await c.grantPermissions(['notifications'],{origin:'http://localhost:8798'}).catch(()=>{});await c.route('**/challenges.cloudflare.com/**',r=>r.fulfill({contentType:'text/javascript',body:stub}));await c.route(/fonts\.(googleapis|gstatic)\.com/,r=>r.abort());return c}
const B='http://localhost:8798';
// ===== Botão "Confirmar e enviar acesso" (solicitação → paciente com acesso) =====
const D5=addDias(5),D6=addDias(6);
db.raw.prepare('INSERT OR IGNORE INTO horarios(dia,hora,criado) VALUES(?,?,?)').run(D5,'10:00',Date.now());
const api=(u,b)=>realFetch(B+u,{method:b?'POST':'GET',headers:{'content-type':'application/json',origin:B},body:b?JSON.stringify(b):undefined}).then(r=>r.json().then(j=>({status:r.status,json:j})));
const pedido=(nome,w,extra={})=>api('/api/lead',{nome,whatsapp:w,endereco:'Rua Exemplo, 5',bairro:'Casa Amarela',servico:'Massagem relaxante + Ventosaterapia',turno:'Tarde',consent:true,cf:'tok',...extra});
await pedido('Visitante Novo Souza','81999990011',{horario:D5+'T10:00'});
const L1=db.raw.prepare("SELECT * FROM leads WHERE whatsapp='81999990011'").get();
let c2=await ctx({width:1280,height:900});await c2.route(/wa\.me/,r=>r.fulfill({contentType:'text/html',body:'<p>WhatsApp (simulado)</p>'}));const adm=await c2.newPage();const aerr=[];adm.on('pageerror',e=>aerr.push(String(e)));
let dlg=[];adm.on('dialog',d=>{dlg.push(d.message());d.accept()});
await adm.goto(B+'/admin');await adm.waitForSelector('#app:not([hidden])');await adm.click('[data-t=s]');await adm.waitForSelector('.l');
let card=adm.locator('.l',{hasText:'Visitante Novo Souza'});
ck('V38.1: pedido de pessoa nova mostra "Paciente novo"',/Paciente novo/.test(await card.innerText()));
ck('pedido novo mostra o botão "Confirmar e enviar acesso"',await card.getByRole('button',{name:'Confirmar e enviar acesso'}).isVisible());
await card.screenshot({path:OUT+'/doc-painel-solicitacao.png'});
await card.getByRole('button',{name:'Confirmar e enviar acesso'}).click();const mdl=adm.locator('.mdl-box');await mdl.waitFor();
const mtx=await mdl.innerText();
ck('janela de confirmação já traz o horário escolhido pelo paciente',(await mdl.locator('input[type=datetime-local]').inputValue())===D5+'T10:00');
const dlI=mdl.locator('input[type=number]');await dlI.fill('15');let refil=0;for(let i=0;i<30&&(await dlI.inputValue())!=='15';i++){refil++;await dlI.fill('15')}if(refil)console.log('nota: o deslocamento precisou ser digitado de novo '+refil+'x');await mdl.screenshot({path:OUT+'/doc-painel-acesso.png'});
let [pop]=await Promise.all([c2.waitForEvent('page'),mdl.getByRole('button',{name:'Confirmar e abrir o WhatsApp'}).click()]);
await pop.waitForURL(/wa\.me|whatsapp/,{timeout:10000}).catch(()=>{});
let wa=decodeURIComponent(pop.url());await pop.close();
ck('pede confirmação antes, dizendo o que vai fazer',/Confirma o pedido/.test(mtx)&&/Cria a ficha/.test(mtx)&&/convite/.test(mtx),mtx);
ck('abre o WhatsApp do paciente (com 55)',/wa\.me\/5581999990011/.test(wa),wa.slice(0,60));
ck('mensagem traz confirmação, data/hora e total (R$ 60 + R$ 15)',/confirmado para \d\d\/\d\d\/\d{4} às 10:00/.test(wa)&&/R\$ 75,00/.test(wa),wa);
ck('mensagem traz o link de criação de senha',/\/paciente\?ativar=[a-f0-9]+/.test(wa));
const P1=db.raw.prepare("SELECT * FROM pacientes WHERE whatsapp='81999990011'").get(),L1b=db.raw.prepare('SELECT * FROM leads WHERE id=?').get(L1.id);
ck('ficha criada com os dados do pedido',P1&&P1.nome==='Visitante Novo Souza'&&P1.endereco==='Rua Exemplo, 5'&&P1.bairro==='Casa Amarela');
ck('pedido confirmado e ligado à ficha',L1b.status==='Agendado'&&L1b.paciente_id===P1.id&&L1b.deslocamento===15);
ck('cobranças geradas: atendimento e deslocamento',db.raw.prepare("SELECT COUNT(*) n FROM lancamentos WHERE paciente_id=? AND status='pendente' AND referencia IN (?,?)").get(P1.id,'lead:'+L1.id,'desl:'+L1.id).n===2);
// paciente usa o link
const tok=wa.match(/ativar=([a-f0-9]+)/)[1];
const at=await realFetch(B+'/api/paciente/ativar',{method:'POST',headers:{'content-type':'application/json',origin:B},body:JSON.stringify({token:tok,senha:'SenhaAcesso#2026'})});
ck('o link do convite cria a senha',at.status===200);
PC=(at.headers.get('set-cookie')||'').split(';')[0];
const dd=await (await realFetch(B+'/api/paciente/dados')).json();
ck('Área do Paciente mostra o pedido confirmado e as duas cobranças',dd.solicitacoes.some(x=>x.id===L1.id&&x.status==='Agendado')&&dd.lancamentos.filter(x=>x.status==='pendente').length===2);
PC='';
await adm.reload();await adm.waitForSelector('#app:not([hidden])');await adm.click('[data-t=s]');await adm.getByRole('tab',{name:/Confirmados/}).click();await adm.waitForSelector('.l.sol');
card=adm.locator('.l',{hasText:'Visitante Novo Souza'});
ck('pedido confirmado aparece na aba Confirmados',await card.count()===1);
ck('com senha criada e pedido confirmado, o botão some',!(await card.getByRole('button',{name:/enviar acesso/i}).count()));
ck('e "Cadastrar paciente" não aparece (paciente já tem ficha)',!(await card.getByRole('button',{name:'Cadastrar paciente'}).count()));
await card.getByRole('button',{name:'Mais ações'}).click();const mn=await adm.locator('.mnu').innerText();
ck('menu ⋯ do confirmado tem Não compareceu, Cancelar e Apagar (sem cadastrar)',/não compareceu/.test(mn)&&/Cancelar atendimento/.test(mn)&&/Apagar pedido/.test(mn)&&!/cadastrar/i.test(mn),mn);
await adm.keyboard.press('Escape');await adm.mouse.click(5,5);

// paciente que já tem senha pede de novo (sem horário): exige data; depois manda o endereço da área, sem convite
await pedido('Visitante Novo Souza','5581999990011',{servico:'Liberação miofascial + Ventosaterapia',turno:'Manhã'});
db.raw.prepare("UPDATE leads SET criado=criado-700000 WHERE whatsapp='5581999990011'").run();
await adm.reload();await adm.waitForSelector('#app:not([hidden])');await adm.click('[data-t=s]');await adm.waitForSelector('.l');
card=adm.locator('.l',{hasText:'Liberação miofascial'});dlg=[];
ck('V38.1: pedido de quem já tem acesso mostra "Já é paciente e tem acesso"',/Já é paciente e tem acesso/.test(await card.innerText()));
ck('V38.1: botão vira "Confirmar atendimento" (sem "enviar acesso")',await card.getByRole('button',{name:'Confirmar atendimento'}).isVisible()&&!(await card.getByRole('button',{name:/enviar acesso/i}).count()));
if(process.argv[2])await card.screenshot({path:process.argv[2]+'/v381-ja-tem-acesso.png'});
await card.getByRole('button',{name:'Confirmar atendimento'}).click();let m2=adm.locator('.mdl-box');await m2.waitFor();
await m2.getByRole('button',{name:'Confirmar e abrir o WhatsApp'}).click();await m2.locator('.sol-err').waitFor({timeout:10000}).catch(()=>{});
const L2=db.raw.prepare("SELECT * FROM leads WHERE whatsapp='5581999990011'").get();
ck('sem data/hora: avisa e não muda nada',/data e a hora/.test(await m2.locator('.sol-err').innerText())&&L2.status==='Novo');
await m2.locator('input[type=datetime-local]').fill(D6+'T08:30');
[pop]=await Promise.all([c2.waitForEvent('page'),m2.getByRole('button',{name:'Confirmar e abrir o WhatsApp'}).click()]);
await pop.waitForURL(/wa\.me|whatsapp/,{timeout:10000}).catch(()=>{});wa=decodeURIComponent(pop.url());await pop.close();
ck('paciente com senha: mensagem leva o endereço da área, sem novo convite',/\/paciente(?!\?ativar)/.test(wa)&&!/ativar=/.test(wa)&&/às 08:30/.test(wa),wa);
ck('não cria segunda ficha (mesmo número com 55)',db.raw.prepare("SELECT COUNT(*) n FROM pacientes WHERE whatsapp LIKE '%999990011'").get().n===1);
ck('pedido ligado à mesma ficha e confirmado',(()=>{const x=db.raw.prepare('SELECT * FROM leads WHERE id=?').get(L2.id);return x.status==='Agendado'&&x.paciente_id===P1.id})());
// V38.1: mesmo paciente com o número digitado sem o 9 é reconhecido
db.raw.prepare("INSERT INTO leads(criado,nome,whatsapp,servico,status,origem) VALUES(?,?,?,?,?,?)").run(Date.now(),'Visitante Sem Nove','8199990011','Massagem relaxante + Ventosaterapia','Novo','site');
await adm.reload();await adm.waitForSelector('#app:not([hidden])');await adm.click('[data-t=s]');await adm.waitForSelector('.l');
{const c9=adm.locator('.l',{hasText:'Visitante Sem Nove'});ck('V38.1: número sem o 9 é reconhecido como o mesmo paciente com acesso',/Já é paciente e tem acesso/.test(await c9.innerText())&&await c9.getByRole('button',{name:'Confirmar atendimento'}).isVisible());}
db.raw.prepare("DELETE FROM leads WHERE nome='Visitante Sem Nove'").run();
// cancelar pelo menu ⋯ pede confirmação e só então cancela; Início usa números reais
await adm.reload();await adm.waitForSelector('#app:not([hidden])');
ck('Início mostra "O que fazer hoje" e o menu diz "Início"',/O que fazer hoje/.test(await adm.locator('#p').innerText())&&(await adm.locator('[data-t=p]').innerText())==='Início');
ck('Início não usa mais o "Financeiro estimado" (preços fixos)',!/Financeiro estimado/.test(await adm.locator('#p').innerText()));
await adm.click('[data-t=s]');await adm.getByRole('tab',{name:/Confirmados/}).click();card=adm.locator('.l',{hasText:'Liberação miofascial'});
await card.getByRole('button',{name:'Mais ações'}).click();await adm.locator('.mnu button',{hasText:'Cancelar atendimento'}).click();
const cx=adm.locator('.yc');await cx.waitFor();ck('cancelar pede confirmação antes',/cobranças ainda não pagas/.test(await cx.innerText())&&db.raw.prepare('SELECT status FROM leads WHERE id=?').get(L2.id).status==='Agendado');
await cx.getByRole('button',{name:'Cancelar pedido'}).click();for(let i=0;i<50&&db.raw.prepare('SELECT status FROM leads WHERE id=?').get(L2.id).status!=='Cancelado';i++)await adm.waitForTimeout(200);await adm.waitForTimeout(300);
ck('depois de confirmar, o pedido é cancelado e as cobranças dele também',db.raw.prepare('SELECT status FROM leads WHERE id=?').get(L2.id).status==='Cancelado'&&db.raw.prepare("SELECT COUNT(*) n FROM lancamentos WHERE referencia IN (?,?) AND status='pendente'").get('lead:'+L2.id,'desl:'+L2.id).n===0);
ck('nenhum erro de JavaScript no painel',!aerr.length,aerr.join(' | '));
await br.close();srv.close();
console.log('\n'+ok+' passaram; '+bad+' falharam.');process.exit(bad?1:0);
