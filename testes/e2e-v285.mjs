// Teste ponta a ponta no navegador real (Chromium) contra o Worker + D1 simulado. Dados fictícios.
// Uso: node testes/e2e-v285.mjs [pasta-de-capturas]
import { makeD1 } from './d1shim.mjs';
import fs from 'node:fs';import http from 'node:http';import path from 'node:path';import { createRequire } from 'node:module';
const require=createRequire(import.meta.url);const { chromium }=require('playwright');
const ROOT=new URL('../',import.meta.url).pathname,TMP=fs.mkdtempSync('/tmp/yasmim-v285-');
const OUT=process.argv[2]||TMP+'/capturas';fs.mkdirSync(OUT,{recursive:true});
fs.copyFileSync(ROOT+'_worker.js',TMP+'/worker.mjs');const worker=(await import(TMP+'/worker.mjs')).default;
const db=makeD1(TMP+'/db.sqlite');const SECRET='s'.repeat(40);
const MIME={'.html':'text/html; charset=utf-8','.js':'text/javascript','.css':'text/css','.png':'image/png','.svg':'image/svg+xml','.ico':'image/x-icon','.xml':'application/xml','.txt':'text/plain','.webmanifest':'application/manifest+json'};
const env={DB:db,ADMIN_USER:'admin',ADMIN_KEY:'k'.repeat(20),SESSION_SECRET:SECRET,TURNSTILE_SECRET:'x',TURNSTILE_SITEKEY:'y',ASSETS:{fetch:async(r)=>{let p=new URL(r.url).pathname;if(p==='/')p='/index.html';if(p==='/admin')p='/admin.html';if(p==='/paciente')p='/paciente.html';if(p==='/privacidade')p='/privacidade.html';const f=ROOT+p.slice(1);if(!fs.existsSync(f)||fs.statSync(f).isDirectory())return new Response('nf',{status:404});return new Response(fs.readFileSync(f),{headers:{'content-type':MIME[path.extname(f)]||'application/octet-stream'}})}}};
const realFetch=globalThis.fetch;globalThis.fetch=async(u,o)=>String(u).includes('siteverify')?new Response(JSON.stringify({success:true,hostname:'localhost'}),{status:200}):String(u).startsWith('https://fcm.googleapis.com')?new Response('',{status:201}):realFetch(u,o);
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
const stub=`window.turnstile={render:function(){return 1},getResponse:function(){return 'tok'},reset:function(){}}`;
async function ctx(vp,mobile){const c=await br.newContext({viewport:vp,deviceScaleFactor:2,isMobile:!!mobile,hasTouch:!!mobile,locale:'pt-BR',timezoneId:'America/Recife'});await c.grantPermissions(['notifications'],{origin:'http://localhost:8799'}).catch(()=>{});await c.route('**/challenges.cloudflare.com/**',r=>r.fulfill({contentType:'text/javascript',body:stub}));await c.route(/fonts\.(googleapis|gstatic)\.com/,r=>r.abort());return c}
const B='http://localhost:8799';
// ===== V28.5: Novo lançamento com opções, lembretes automáticos, agenda no celular, ligações entre telas =====
const api=(u,b)=>realFetch(B+u,{method:b?'POST':'GET',headers:{'content-type':'application/json',origin:B},body:b?JSON.stringify(b):undefined}).then(r=>r.json().then(j=>({status:r.status,json:j})));
const T20=new Date(Date.now()+20*3600e3-3*3600e3).toISOString(),D1=T20.slice(0,10),H1=T20.slice(11,13)+':00',D5=addDias(5);
db.raw.prepare('INSERT OR IGNORE INTO horarios(dia,hora,criado) VALUES(?,?,?)').run(D1,H1,Date.now());
// paciente com pedido confirmado para amanhã e outro para daqui a 5 dias
await api('/api/lead',{nome:'Paciente Lembrete Silva',whatsapp:'81999995551',endereco:'Rua Exemplo, 9',bairro:'Graças',servico:'Liberação miofascial + Ventosaterapia',turno:'Noite',consent:true,cf:'tok',horario:D1+'T'+H1});
const LA=db.raw.prepare("SELECT * FROM leads WHERE whatsapp='81999995551'").get();
const pc=await api('/api/admin/paciente',{nome:'Paciente Lembrete Silva',whatsapp:'81999995551',endereco:'Rua Exemplo, 9',bairro:'Graças'});
const P=db.raw.prepare("SELECT * FROM pacientes WHERE whatsapp='81999995551'").get();
ck('ficha criada para o teste',!!P,JSON.stringify(pc));
let r=await api('/api/admin/lead',{id:LA.id,status:'Agendado',notas:''});
ck('pedido confirmado',r.status===200,JSON.stringify(r));
let L=db.raw.prepare('SELECT * FROM leads WHERE id=?').get(LA.id);
ck('confirmado a menos de 26 h: a própria confirmação já vale como lembrete (não repete)',Number(L.lembrete)>0);
db.raw.prepare('UPDATE leads SET lembrete=0 WHERE id=?').run(LA.id);
db.raw.prepare("DELETE FROM config WHERE k='lembretes_ultimo'").run();
// V71: o lembrete só conta como enviado se chegar a um celular; a paciente tem as notificações ligadas
db.raw.prepare("INSERT INTO push_inscricoes(paciente_id,endpoint,criado) VALUES(?,'https://fcm.googleapis.com/fcm/send/v285',1)").run(P.id);
r=await api('/api/lembretes');
ck('agendador envia o lembrete no prazo',r.status===200&&r.json.enviados===1,JSON.stringify(r));
ck('resposta do agendador não traz dados pessoais',Object.keys(r.json).sort().join()==='enviados,ok');
const av=db.raw.prepare('SELECT texto FROM portal_avisos WHERE paciente_id=? ORDER BY id DESC').get(P.id);
ck('aviso de lembrete fica na Área do Paciente',av&&/^Lembrete: seu atendimento de Alívio e Recuperação é (hoje|amanhã \(\d\d\/\d\d\)) às \d\d:00/.test(av.texto),av&&av.texto);
db.raw.prepare("DELETE FROM config WHERE k='lembretes_ultimo'").run();
r=await api('/api/lembretes');ck('chamar de novo não repete o lembrete',r.json.enviados===0);
r=await api('/api/lembretes');ck('chamadas seguidas são ignoradas (no máximo a cada 5 min)',r.json.enviados===0);
// atendimento daqui a 5 dias: ainda não lembra
db.raw.prepare('INSERT OR IGNORE INTO horarios(dia,hora,criado) VALUES(?,?,?)').run(D5,'09:00',Date.now());
await api('/api/lead',{nome:'Paciente Lembrete Silva',whatsapp:'81999995551',endereco:'Rua Exemplo, 9',bairro:'Graças',servico:'Massagem relaxante + Ventosaterapia',turno:'Manhã',consent:true,cf:'tok',horario:D5+'T09:00'});
const LB_=db.raw.prepare("SELECT * FROM leads WHERE whatsapp='81999995551' AND hdia=?").get(D5);
await api('/api/admin/lead',{id:LB_.id,status:'Agendado',notas:''});
db.raw.prepare("DELETE FROM config WHERE k='lembretes_ultimo'").run();
r=await api('/api/lembretes');ck('atendimento daqui a 5 dias ainda não recebe lembrete',r.json.enviados===0&&Number(db.raw.prepare('SELECT lembrete FROM leads WHERE id=?').get(LB_.id).lembrete)===0);
// remarcar para amanhã zera e o lembrete sai de novo
// agenda no celular (Yasmim)
r=await api('/api/admin/agenda-celular',{gerar:1});
ck('gera o link secreto da agenda',r.status===200&&/\/api\/agenda-celular\/[0-9a-f]{64}\.ics$/.test(r.json.link),JSON.stringify(r));
const link=r.json.link.replace(/^https?:\/\/[^/]+/,B);
let ics=await (await realFetch(link)).text();
ck('agenda traz os 2 atendimentos confirmados com aviso 1 dia e 2 h antes',(ics.match(/BEGIN:VEVENT/g)||[]).length===2&&/TRIGGER:-P1D/.test(ics)&&/TRIGGER:-PT2H/.test(ics)&&/SUMMARY:Atendimento: Paciente Lembrete/.test(ics),ics.slice(0,400));
ck('link errado não mostra nada',(await realFetch(B+'/api/agenda-celular/'+'0'.repeat(64)+'.ics')).status===404);
const old=link;r=await api('/api/admin/agenda-celular',{gerar:1});
ck('trocar o link desativa o antigo',(await realFetch(old)).status===404);
// ===== Painel (navegador) =====
const c2=await ctx({width:1280,height:900});await c2.route(/wa\.me|calendar\.google/,q=>q.fulfill({contentType:'text/html',body:'<p>simulado</p>'}));const adm=await c2.newPage();const aerr=[];adm.on('pageerror',e=>aerr.push(String(e)));
await adm.goto(B+'/admin');await adm.waitForSelector('#app:not([hidden])');
const prox=adm.locator('.prox');await prox.waitFor();
const ptx=await prox.innerText();
ck('Início mostra Próximos atendimentos com o lembrete enviado',/(hoje|amanhã) às \d\d:00/.test(ptx)&&/Lembrete automático enviado/.test(ptx),ptx);
ck('Início tem "Lembrar pelo WhatsApp" com mensagem pronta',/wa\.me\/5581999995551\?text=Ol%C3%A1%2C%20Paciente/.test(await prox.locator('a',{hasText:'Lembrar pelo WhatsApp'}).first().getAttribute('href')));
await prox.screenshot({path:OUT+'/doc-inicio-proximos.png'});
await prox.getByRole('button',{name:/agenda.*celular/i}).click();let mdl=adm.locator('.mdl-box');await mdl.waitFor();
ck('janela da agenda no celular oferece iPhone e Google Agenda',/Adicionar no iPhone/.test(await mdl.innerText())&&/Adicionar no Google Agenda/.test(await mdl.innerText()));
await mdl.screenshot({path:OUT+'/doc-agenda-celular.png'});
await mdl.getByRole('button',{name:'Fechar'}).last().click();
await prox.getByRole('button',{name:'Ver pedido'}).first().click();await adm.waitForSelector('.l.sol');
ck('"Ver pedido" abre Solicitações na aba Confirmados com o pedido',/true/.test(await adm.getByRole('tab',{name:/Confirmados/}).getAttribute('aria-selected'))&&(await adm.locator('.l.sol',{hasText:'Paciente Lembrete Silva'}).count())>=1);
const card=adm.locator('.l.sol',{hasText:'Paciente Lembrete Silva'}).first();
ck('cartão confirmado mostra o lembrete e o botão Ficha do paciente',/Lembrete automático/.test(await card.innerText())&&await card.getByRole('button',{name:'Ficha do paciente'}).isVisible());
await card.getByRole('button',{name:'Mais ações'}).click();const mn=await adm.locator('.mnu').innerText();
ck('menu ⋯ tem Lembrar, Pôr na agenda e Nova cobrança',/Lembrar pelo WhatsApp/.test(mn)&&/Pôr na minha agenda/.test(mn)&&/Nova cobrança/.test(mn),mn);
await adm.locator('.mnu').getByText('Nova cobrança para este paciente').click();mdl=adm.locator('.mdl-box');await mdl.waitFor();
ck('Nova cobrança já vem com o paciente e o serviço do pedido (R$ 75)',(await mdl.locator('select').first().inputValue())===String(P.id)&&(await mdl.locator('input[type=number]').last().inputValue())==='75',await mdl.locator('input[type=number]').last().inputValue());
await mdl.getByRole('button',{name:/Relaxamento/}).click();
ck('trocar para Relaxamento preenche R$ 50 e a descrição',(await mdl.locator('input[type=number]').last().inputValue())==='50'&&(await mdl.locator('input.lc-desc').inputValue())==='Sessão – Relaxamento Terapêutico');
await mdl.locator('input[type=number]').last().fill('45');await mdl.getByRole('button',{name:/Integrada/}).click();
ck('escolher outra opção atualiza descrição e valor sugeridos',(await mdl.locator('input[type=number]').last().inputValue())==='100');
await mdl.getByRole('button',{name:/Pacote de sessões/}).click();
const pqt=mdl.locator('.opc-pk input[type=number]');await pqt.fill('4');await mdl.locator('.opc-pk select').selectOption('Liberação miofascial + Ventosaterapia');
ck('pacote calcula 4 × R$ 75 = R$ 300',(await mdl.locator('input[type=number]').last().inputValue())==='300'&&/Pacote 4 sessões – Alívio e Recuperação/.test(await mdl.locator('input.lc-desc').inputValue()));
await mdl.screenshot({path:OUT+'/doc-novo-lancamento.png'});
await mdl.getByRole('button',{name:'Salvar lançamento'}).click();await adm.waitForSelector('.mdl-box',{state:'detached'});
const pk=db.raw.prepare('SELECT * FROM pacotes WHERE paciente_id=?').get(P.id),pl=pk&&db.raw.prepare("SELECT * FROM lancamentos WHERE pacote_id=? AND tipo='pacote'").get(pk.id);
ck('pacote criado na ficha com cobrança de R$ 300 pendente',pk&&pk.total===4&&pk.servico==='Liberação miofascial + Ventosaterapia'&&pl&&pl.valor===300&&pl.status==='pendente');
// lançamento avulso de deslocamento
await adm.click('[data-t=f]');await adm.getByRole('button',{name:'+ Novo lançamento'}).click();mdl=adm.locator('.mdl-box');await mdl.waitFor();
await mdl.locator('select').first().selectOption(String(P.id));await mdl.getByRole('button',{name:/Relaxamento/}).click();await mdl.getByRole('button',{name:/Deslocamento/}).click();
ck('Deslocamento pede o valor (a combinar, sem preço fixo)',(await mdl.locator('input[type=number]').last().inputValue())===''&&(await mdl.locator('input[type=number]').last().getAttribute('placeholder'))==='A combinar');
await mdl.locator('input[type=number]').last().fill('12,5'.replace(',','.'));await mdl.getByRole('button',{name:'Salvar lançamento'}).click();await adm.waitForSelector('.mdl-box',{state:'detached'});
const dl=db.raw.prepare("SELECT * FROM lancamentos WHERE paciente_id=? AND descricao='Deslocamento' AND origem='administracao'").get(P.id);
ck('deslocamento lançado como cobrança pendente de R$ 12,50',dl&&dl.valor===12.5&&dl.status==='pendente'&&dl.servico==='Deslocamento');
// Financeiro → ficha do paciente
await adm.locator('.lpac',{hasText:'Paciente Lembrete Silva'}).first().click();await adm.waitForSelector('.pt-ficha h2');
ck('nome do paciente no Financeiro abre a ficha',/Paciente Lembrete Silva/.test(await adm.locator('.pt-ficha h2').innerText()));
await adm.getByRole('button',{name:'Resumo'}).click().catch(()=>{});
const rs=await adm.locator('.pt-body').innerText();
ck('ficha mostra os pedidos do site em andamento',/Pedidos e atendimentos/.test(rs)&&/Concluir atendimento/.test(rs),rs.slice(0,500));
// confirmar pedido novo leva à aba Confirmados
db.raw.prepare('INSERT OR IGNORE INTO horarios(dia,hora,criado) VALUES(?,?,?)').run(D5,'15:00',Date.now());
await api('/api/lead',{nome:'Pessoa Nova Teste',whatsapp:'81999995552',endereco:'Rua B, 1',bairro:'Boa Vista',servico:'Massagem relaxante + Ventosaterapia',turno:'Tarde',consent:true,cf:'tok',horario:D5+'T15:00'});
await adm.reload();await adm.waitForSelector('#app:not([hidden])');await adm.click('[data-t=s]');await adm.waitForSelector('.l.sol');
const cn=adm.locator('.l.sol',{hasText:'Pessoa Nova Teste'});await cn.getByRole('button',{name:'Confirmar e enviar acesso'}).click();mdl=adm.locator('.mdl-box');await mdl.waitFor();
const dli=mdl.locator('input[type=number]');ck('deslocamento vem vazio, editável e marcado "A combinar"',(await dli.inputValue())===''&&(await dli.getAttribute('placeholder'))==='A combinar'&&await dli.isEditable());
const [pop]=await Promise.all([c2.waitForEvent('page'),mdl.getByRole('button',{name:'Confirmar e abrir o WhatsApp'}).click()]);await pop.close();
await adm.waitForTimeout(800);
ck('depois de confirmar, o painel mostra a aba Confirmados',/true/.test(await adm.getByRole('tab',{name:/Confirmados/}).getAttribute('aria-selected'))&&(await adm.locator('.l.sol',{hasText:'Pessoa Nova Teste'}).count())===1);
ck('aviso diz que foi para a aba Confirmados',/aba Confirmados/.test(await adm.locator('body').innerText()));
// Área do Paciente: botão de agenda
const tok=(await api('/api/admin/convite',{paciente_id:P.id})).json;
const tk=tok.token||(String(tok.link||tok.url||'').match(/ativar=([a-f0-9]+)/)||[])[1];
const at=await realFetch(B+'/api/paciente/ativar',{method:'POST',headers:{'content-type':'application/json',origin:B},body:JSON.stringify({token:tk,senha:'SenhaLembrete#2026'})});
PC=(at.headers.get('set-cookie')||'').split(';')[0];
const c3=await ctx({width:390,height:844},true);const pp=await c3.newPage();const perr=[];pp.on('pageerror',e=>perr.push(String(e)));
await pp.goto(B+'/paciente');await pp.waitForTimeout(1500);
const ptx2=await pp.locator('body').innerText();
ck('Área do Paciente oferece "Salvar na agenda do celular"',/Salvar na agenda do celular/.test(ptx2)&&/Google Agenda/.test(ptx2),ptx2.slice(0,600));
const [dw]=await Promise.all([pp.waitForEvent('download'),pp.getByRole('button',{name:'Salvar na agenda do celular'}).first().click()]);
const icsP=fs.readFileSync(await dw.path(),'utf8');
ck('arquivo de agenda do paciente tem o atendimento e os 2 avisos',/BEGIN:VEVENT/.test(icsP)&&/TRIGGER:-P1D/.test(icsP)&&/TRIGGER:-PT2H/.test(icsP));
await pp.locator('.agenda-add').first().screenshot({path:OUT+'/doc-paciente-agenda.png'}).catch(()=>{});
ck('nenhum erro de JavaScript (painel e Área do Paciente)',!aerr.length&&!perr.length,aerr.concat(perr).join(' | '));
await br.close();srv.close();console.log('\n'+ok+' passaram; '+bad+' falharam. Capturas em '+OUT);process.exit(bad?1:0);
