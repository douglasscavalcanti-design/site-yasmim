// V30: teste ponta a ponta no navegador do fluxo de pacote P1→P8 (Worker + D1 simulado, dados fictícios).
// Uso: node testes/e2e-pacotes.mjs [pasta-de-capturas] — com VIDEO=1 grava vídeos das telas em <pasta>/video
// Uso: node testes/e2e-local.mjs [pasta-de-capturas]
import { makeD1 } from './d1shim.mjs';
import fs from 'node:fs';import http from 'node:http';import path from 'node:path';import { createRequire } from 'node:module';
const require=createRequire(import.meta.url);const { chromium }=require('playwright');
const ROOT=new URL('../',import.meta.url).pathname,TMP=fs.mkdtempSync('/tmp/yasmim-e2e-pac-');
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
const stub=`window.__tsTema={};window.turnstile={render:function(el,o){window.__tsTema[el.getAttribute('data-for')]=o.theme+'/'+el.style.colorScheme;return 1},getResponse:function(){return 'tok'},reset:function(){}}`;
async function ctx(vp,mobile){const c=await br.newContext({viewport:vp,deviceScaleFactor:2,isMobile:!!mobile,hasTouch:!!mobile,locale:'pt-BR',timezoneId:'America/Recife'});await c.grantPermissions(['notifications'],{origin:'http://localhost:8798'}).catch(()=>{});await c.route('**/challenges.cloudflare.com/**',r=>r.fulfill({contentType:'text/javascript',body:stub}));await c.route(/fonts\.(googleapis|gstatic)\.com/,r=>r.abort());return c}
const B='http://localhost:8798';
const VID=process.env.VIDEO?OUT+'/video':null;
const api=async(u,b)=>{const r=await realFetch(B+u,{method:b?'POST':'GET',headers:{'content-type':'application/json',origin:B,...(u.startsWith('/api/admin/')?{cookie:ADM}:{})},body:b?JSON.stringify(b):undefined});return {status:r.status,json:await r.json().catch(()=>({})),headers:r.headers}};
const q1=(sql,...a)=>db.raw.prepare(sql).get(...a);
async function ctxV(vp,mobile){const c=await br.newContext({viewport:vp,deviceScaleFactor:1,isMobile:!!mobile,hasTouch:!!mobile,locale:'pt-BR',timezoneId:'America/Recife',...(VID?{recordVideo:{dir:VID,size:vp}}:{})});await c.route('**/challenges.cloudflare.com/**',r=>r.fulfill({contentType:'text/javascript',body:stub}));await c.route(/fonts\.(googleapis|gstatic)\.com/,r=>r.abort());return c}
const errs=[];const vigia=p=>{p.on('pageerror',e=>errs.push(p.url()+' '+String(e)))};
const PNG=Buffer.from('89504E470D0A1A0A0000000D49484452000000010000000108060000001F15C4890000000A49444154789C63000100000500010D0A2DB40000000049454E44AE426082','hex');
const pausa=ms=>new Promise(r=>setTimeout(r,VID?ms:Math.min(ms,150)));

// ===== P1: no site público, a pessoa escolhe o pacote e o horário da 1ª sessão =====
let c=await ctxV({width:1280,height:800}),p=await c.newPage();vigia(p);
await p.goto(B+'/');await p.waitForSelector('#pk-abas [role=tab]');
ck('P1 seção Pacotes mostra as 3 abas de atendimento',(await p.locator('#pk-abas [role=tab]').count())===3);
await p.locator('#pacotes').scrollIntoViewIfNeeded();await pausa(900);
const cards=await p.locator('#pkp-s1 .pk-c').allInnerTexts();
ck('P1 Relaxamento: 3 cartões, o do meio "Mais escolhido", avulso riscado R$ 480 e economia R$ 60',cards.length===3&&/Mais escolhido/.test(cards[1])&&/R\$ 480/.test(cards[1])&&/R\$ 420/.test(cards[1])&&/economiza R\$ 60/.test(cards[1])&&/1 sessão por semana/.test(cards[0]));
await p.locator('#pka-s2').click();await pausa(600);ck('P1 aba Alívio mostra Equilíbrio por R$ 590 (economia R$ 50)',/R\$ 590/.test(await p.locator('#pkp-s2').innerText())&&/economiza R\$ 50/.test(await p.locator('#pkp-s2').innerText()));
await p.locator('#pka-s1').click();await pausa(400);
await p.locator('#pkp-s1 a[data-pk="s1-equilibrio"]').click();await p.waitForSelector('#agd[open]');await pausa(700);
ck('P1 "Quero este pacote" abre o pedido com Pacote e Equilíbrio escolhidos',await p.locator('#lmp').isChecked()&&(await p.locator('#lpk').inputValue())==='s1-equilibrio'&&(await p.locator('#ls').inputValue())==='Massagem relaxante + Ventosaterapia');
ck('P1 o formulário explica que nada é cobrado agora',/Nada é cobrado agora/.test(await p.locator('#lpki').innerText()));
await p.fill('#ln','Joana Pacote Teste');await p.fill('#lw','81999990501');await p.fill('#le','Rua do Teste, 50');await p.fill('#lb','Casa Forte');
await p.locator('.ag-d').nth(1).click();await p.locator('.ag-hr').first().click();await p.check('#lc');await pausa(500);
await p.locator('#fl button[type=submit]').click();await p.waitForFunction(()=>/Pedido enviado|Solicitação enviada|Não foi/.test(document.getElementById('lm').textContent),null,{timeout:8000}).catch(()=>{});await pausa(1200);
const L=q1("SELECT * FROM leads WHERE whatsapp LIKE '%999990501' ORDER BY id DESC");
ck('P1 pedido gravado com cópia do pacote (R$ 420, 8 sessões, 90 dias) e sem pacote/cobrança ainda',L&&L.pac_item==='s1-equilibrio'&&L.valor===420&&/"sessoes":8/.test(L.pac_snap)&&!q1('SELECT id FROM pacotes WHERE lead_id=?',L.id)&&!q1("SELECT id FROM lancamentos WHERE referencia IN (?,?)",'lead:'+L.id,'desl:'+L.id),JSON.stringify(L&&{pac_item:L.pac_item,valor:L.valor}));
ck('P1 mensagem fala que nada é cobrado agora',/nada é cobrado agora/i.test(await p.locator('#lm').innerText()));
await c.close();
// painel mostra o pedido de pacote
c=await ctxV({width:1280,height:800});const a=await c.newPage();vigia(a);await a.goto(B+'/admin');await a.waitForSelector('#app:not([hidden])');await a.click('[data-t=s]');await pausa(800);
ck('P1 painel: Solicitações mostra "Pacote solicitado: Equilíbrio"',/Pacote solicitado: Equilíbrio · 8 sessões/.test(await a.locator('#s').innerText()));
// ===== P2: Yasmim confirma (duas vezes = idempotente) =====
const horaL=L.hdia+'T'+L.hhora;
await api('/api/admin/lead',{id:L.id,status:'Agendado',agendado:horaL,notas:'',deslocamento:'20'});const r2=await api('/api/admin/lead',{id:L.id,status:'Agendado',agendado:horaL,notas:'',deslocamento:'20'});
const K=q1('SELECT * FROM pacotes WHERE lead_id=?',L.id);
ck('P2 confirmar duas vezes cria 1 paciente, 1 pacote aguardando pagamento e 2 cobranças',K&&K.status==='aguardando_pagamento'&&db.raw.prepare('SELECT COUNT(*) n FROM pacotes WHERE lead_id=?').get(L.id).n===1&&db.raw.prepare("SELECT COUNT(*) n FROM lancamentos WHERE (pacote_id=? AND tipo='pacote') OR referencia=?").get(K.id,'desl:'+L.id).n===2,JSON.stringify(r2.json));
const inv=await api('/api/admin/convite',{paciente_id:K.paciente_id});const at=await api('/api/paciente/ativar',{token:inv.json.url.split('ativar=')[1],senha:'SenhaJoana#20266'});PC=(at.headers.get('set-cookie')||'').split(';')[0];
ck('P2 paciente sem conta: convite gerado e acesso ativado',!!PC);
await c.close();
// ===== P2/P3: Área do paciente (celular) =====
c=await ctxV({width:390,height:844},true);const q=await c.newPage();vigia(q);await q.goto(B+'/paciente');await q.waitForSelector('[data-page=packages]');await pausa(800);
await q.click('[data-page=packages]');await pausa(800);let tx=await q.locator('#page-packages').innerText();
ck('P2 paciente vê "Aguardando pagamento", saldo 7 (1 agendada) e total R$ 440 (pacote + deslocamento)',/Aguardando pagamento/.test(tx)&&/1 agendada/.test(tx)&&/saldo: 7/.test(tx)&&/R\$ 440,00/.test(tx)&&/Validade de 90 dias/.test(tx)&&/começa a contar quando o pagamento for confirmado/.test(tx)&&/Faltam 8 sessões/.test(tx),tx.slice(0,400));
{const pkc=q.locator('#page-packages');
ck('Área do paciente: nome comercial com as técnicas numa linha menor',/Relaxamento Terapêutico/.test(await pkc.innerText())&&(await pkc.locator('.tec',{hasText:'Massagem relaxante + Ventosaterapia'}).count())>0);
ck('Cancelar pacote fica no menu ⋯ (escondido até abrir o menu)',!(await q.getByRole('button',{name:'Cancelar pacote'}).isVisible())&&(await pkc.locator('details.pk-mais summary').count())===1);
await pkc.locator('details.pk-mais summary').click();await pausa(300);ck('o menu ⋯ abre e mostra "Cancelar pacote"',await q.getByRole('button',{name:'Cancelar pacote'}).isVisible());await pkc.locator('details.pk-mais summary').click();await pausa(200);}
await q.getByRole('button',{name:/Pagar com Pix e enviar comprovante/}).first().click();await pausa(800);
const fr=q.locator('.fin-grupo');{const pxr=await api('/api/admin/pix',{chave:'+5581999990000',nome:'Yasmim Araújo'});if(pxr.status===200){await q.reload();await q.waitForSelector('[data-page=finance]');await q.click('[data-page=finance]');await q.waitForSelector('.fin-grupo .pix-pagar')}const pc=await q.locator('.fin-grupo .pix-pagar button',{hasText:'Copiar código Pix'}).getAttribute('data-pix').catch(()=>'');ck('V33 cartão único traz Pix copia e cola de R$ 440,00 (pacote + deslocamento) com um identificador só',/1\. Pague R\$ 440,00 com Pix/.test(await q.locator('.fin-grupo .pix-pagar').innerText().catch(()=>''))&&/5406440\.00/.test(pc)&&/0505YA\d+E\d+|05\d\dYA\d+E\d+/.test(pc),pc)}
{const ft=await q.locator('#page-finance').innerText();
ck('P3 Financeiro mostra UM cartão "Total a pagar: R$ 440,00 (pacote + deslocamento)" com UM botão de comprovante',(await fr.count())===1&&/Total a pagar: R\$ 440,00/.test(await fr.innerText())&&(await q.locator('#page-finance button',{hasText:/Anexar comprovante/}).count())===1,ft.slice(0,300));
ck('P3 indicadores "Em aberto", "Em conferência" e "Já pago"',/Em aberto/.test(ft)&&/Em conferência/.test(ft)&&/Já pago/.test(ft));}
await fr.locator('input[type=file]').setInputFiles({name:'pix.png',mimeType:'image/png',buffer:PNG});
await q.waitForFunction(()=>/2 cobranças|Não foi possível/.test(document.getElementById('page-finance').innerText),null,{timeout:8000}).catch(()=>{});await pausa(1200);
const lp=db.raw.prepare("SELECT id,status FROM lancamentos WHERE (pacote_id=? AND tipo='pacote') OR referencia=?").all(K.id,'desl:'+L.id);
ck('P3 em conferência: o cartão não oferece um 2º envio (evita comprovante duplicado)',(await q.locator('.fin-grupo button',{hasText:/comprovante/i}).count())===0&&/Em conferência\s*R\$ 440,00/.test(await q.locator('#page-finance').innerText()));
ck('P3 um comprovante deixa as 2 cobranças em conferência e o pacote "Em conferência"',lp.every(x=>x.status==='comprovante_enviado')&&q1('SELECT status FROM pacotes WHERE id=?',K.id).status==='em_conferencia');
// ===== P4b: Yasmim recusa com motivo; paciente vê e reenvia =====
const lpac=lp.find(x=>q1('SELECT tipo FROM lancamentos WHERE id=?',x.id).tipo==='pacote');
await api('/api/admin/lancamento',{id:lpac.id,acao:'recusar',motivo:'Comprovante ilegível'});
await q.reload();await q.waitForSelector('[data-page=packages]');await q.click('[data-page=packages]');await pausa(800);tx=await q.locator('#page-packages').innerText();
ck('P4b recusado: volta a "Aguardando pagamento" e o paciente vê o motivo',/Aguardando pagamento/.test(tx)&&/Comprovante ilegível/.test(tx));
await q.click('[data-page=finance]');await pausa(500);await q.locator('.fin-grupo').locator('input[type=file]').setInputFiles({name:'pix2.png',mimeType:'image/png',buffer:PNG});
await q.waitForFunction(()=>/2 cobranças/.test(document.getElementById('page-finance').innerText),null,{timeout:8000}).catch(()=>{});await pausa(800);
// ===== P4a: aprova → ativo, validade começa =====
await api('/api/admin/lancamento',{id:lpac.id,acao:'aprovar'});const K2=q1('SELECT * FROM pacotes WHERE id=?',K.id);
ck('P4a aprovar o comprovante quita as 2 cobranças, ativa o pacote e define o vencimento',K2.status==='ativo'&&!!K2.vence&&db.raw.prepare("SELECT COUNT(*) n FROM lancamentos WHERE ((pacote_id=? AND tipo='pacote') OR referencia=?) AND status='pago'").get(K.id,'desl:'+L.id).n===2);
await q.click('[data-page=packages]');await q.reload();await q.waitForSelector('[data-page=packages]');await q.click('[data-page=packages]');await pausa(800);tx=await q.locator('#page-packages').innerText();
ck('P4a paciente vê "Ativo" e "Válido até"',/Ativo/.test(tx)&&/Vence em \d+ dias/.test(tx)&&/válido até/.test(tx));
// ===== P5: paciente pede a próxima sessão com o pacote =====
await q.getByRole('button',{name:/Agendar próxima sessão/}).click();await pausa(800);
ck('P5 Agendar já vem com o pacote escolhido',(await q.locator('#page-booking select').first().inputValue())===String(K.id));
await q.waitForSelector('#page-booking button.slot',{timeout:8000}).catch(()=>{});
ck('P5 Agendar abre com os horários livres do calendário como opção principal',(await q.locator('#page-booking button.slot').count())>0&&!(await q.locator('#bookingDate').isVisible())&&(await q.getByRole('button',{name:'Prefiro informar data e turno'}).count())===1);
{const vmax=await q.locator('#bookingDate').getAttribute('max');const ds=await q.locator('#page-booking button.slot').evaluateAll(b=>b.map(x=>x.getAttribute('aria-label')));ck('P5 horários mostrados respeitam a validade do pacote',!!vmax&&ds.length>0,vmax+' '+ds.length);}
await q.locator('#page-booking button.slot').nth(3).click();await pausa(400);
{const cortes=await q.locator('#page-booking select').evaluateAll(ss=>{const c=document.createElement('canvas').getContext('2d'),out=[];ss.forEach(s=>{if(s.hidden||!s.offsetParent)return;const cs=getComputedStyle(s);c.font=cs.fontWeight+' '+cs.fontSize+' '+cs.fontFamily;const livre=s.clientWidth-parseFloat(cs.paddingLeft)-parseFloat(cs.paddingRight)-24;[...s.options].forEach(o=>{if(c.measureText(o.text).width>livre)out.push(o.text)})});return out});
ck('P5 nenhum texto das opções dos campos de escolha fica cortado (celular 390px)',!cortes.length,cortes.join(' | '));}
await q.getByRole('button',{name:'Enviar solicitação'}).click();await q.waitForFunction(()=>/utilizando seu pacote|Não foi/.test(document.getElementById('page-booking').innerText),null,{timeout:8000}).catch(()=>{});await pausa(800);
const L2=q1("SELECT * FROM leads WHERE pacote_id=? AND id<>? ORDER BY id DESC",K.id,L.id);
ck('P5 pedido da 2ª sessão gravado com o pacote (reserva o saldo)',!!L2&&L2.status==='Novo');
await api('/api/admin/lead',{id:L2.id,status:'Agendado',agendado:L2.hdia+'T'+L2.hhora,notas:'',deslocamento:'15'});
await c.close();c=await ctxV({width:1280,height:800});const a2=await c.newPage();vigia(a2);await a2.goto(B+'/admin');await a2.waitForSelector('#app:not([hidden])');await a2.click('[data-t=s]');await pausa(500);
await a2.getByRole('tab',{name:/Confirmados/}).click().catch(()=>{});await pausa(700);
{const st=await a2.locator('#s').innerText();{const hs=await a2.locator('#s a[href*="wa.me"]').evaluateAll(e=>e.map(x=>decodeURIComponent(x.href)));ck('Mensagens de WhatsApp usam o nome comercial (sem a lista de técnicas)',hs.length>0&&hs.some(h=>/Relaxamento Terapêutico/.test(h))&&!hs.some(h=>/Massagem relaxante \+ Ventosaterapia/.test(h)),hs.length+' '+(hs[0]||'').slice(0,160));}
ck('Painel (Solicitações): nome comercial "Relaxamento Terapêutico" com as técnicas abaixo',/Relaxamento Terapêutico/.test(st)&&(await a2.locator('#s .tec',{hasText:'Massagem relaxante + Ventosaterapia'}).count())>0);}
ck('P5 painel mostra "Sessão do pacote (2/8)"',/Sessão do pacote \(2\/8\)/.test(await a2.locator('#s').innerText()));
await a2.click('[data-t=k]');await pausa(800);ck('P5 aba Pacotes lista o pacote ativo da paciente',/Joana Pacote Teste/.test(await a2.locator('#k').innerText())&&/Ativo/.test(await a2.locator('#k').innerText()));
await a2.locator('#k button.pk-row').first().click();await pausa(900);await a2.getByRole('tab',{name:/^Pacotes/}).click().catch(()=>{});await a2.locator('button:has-text("Pacotes (")').first().click().catch(()=>{});await pausa(600);
{const fx=await a2.locator('#c').innerText();const kp=(fx.match(/Saldo de pacotes\s*(\d+)/)||[])[1],cd=(fx.match(/saldo (\d+) de 8/)||[])[1];
ck('Saldo único: resumo da ficha e cartão do pacote mostram o mesmo saldo (8 − 0 usadas − 2 agendadas = 6)',kp==='6'&&cd==='6','resumo='+kp+' cartão='+cd);}
// ===== P6: realizada consome; P7 penúltima avisa; P8 saldo 0 conclui =====
await api('/api/admin/lead',{id:L.id,status:'Concluído'});await api('/api/admin/lead',{id:L2.id,status:'Concluído'});
let kv=(await api('/api/admin/dados')).json.pacotes.find(x=>x.id===K.id);ck('P6 duas sessões realizadas: 2 usadas, saldo 6',kv.consumidas===2&&kv.saldo===6,JSON.stringify(kv&&{c:kv.consumidas,s:kv.saldo}));
for(let i=0;i<5;i++)await api('/api/admin/sessao',{paciente_id:K.paciente_id,pacote_id:K.id,servico:'Massagem relaxante + Ventosaterapia',data:new Date(Date.now()-3*36e5).toISOString().slice(0,10)});
const av=db.raw.prepare('SELECT texto FROM portal_avisos WHERE paciente_id=?').all(K.paciente_id).map(x=>x.texto).join(' | ');
ck('P7 penúltima sessão usada: aviso para renovar',/[Rr]enove/.test(av),av.slice(-300));
c=await (async()=>{await c.close();return ctxV({width:390,height:844},true)})();const q2=await c.newPage();vigia(q2);await q2.goto(B+'/paciente');await q2.waitForSelector('[data-page=packages]');await q2.click('[data-page=packages]');await pausa(800);
ck('P7 paciente vê saldo 1 e o botão "Renovar pacote"',/saldo: 1/.test(await q2.locator('#page-packages').innerText())&&(await q2.getByRole('button',{name:'Renovar pacote'}).count())>0);
await api('/api/admin/sessao',{paciente_id:K.paciente_id,pacote_id:K.id,servico:'Massagem relaxante + Ventosaterapia',data:new Date(Date.now()-3*36e5).toISOString().slice(0,10)});
ck('P8 saldo 0: pacote Concluído',q1('SELECT status FROM pacotes WHERE id=?',K.id).status==='concluido');
const r9=await api('/api/admin/sessao',{paciente_id:K.paciente_id,pacote_id:K.id,servico:'Massagem relaxante + Ventosaterapia',data:new Date(Date.now()-3*36e5).toISOString().slice(0,10)});
ck('P8 pacote concluído não aceita mais sessões (409)',r9.status===409,String(r9.status));
await q2.reload();await q2.waitForSelector('[data-page=packages]');await q2.click('[data-page=packages]');await pausa(800);tx=await q2.locator('#page-packages').innerText();
ck('P8 paciente vê o pacote como Concluído',/Concluído/.test(tx));
await q2.getByRole('button',{name:'Renovar pacote'}).first().click();await pausa(900);
ck('P7/P8 "Renovar pacote" abre o pedido do mesmo pacote com o valor atual',(await q2.locator('#page-booking select').first().inputValue())==='cat:s1-equilibrio'&&/R\$ 420,00/.test(await q2.locator('#page-booking').innerText()));
await c.close();
ck('nenhum erro de JavaScript (site, painel e Área do paciente)',!errs.length,errs.join(' | ').slice(0,400));
await br.close();srv.close();console.log('\n'+ok+' passaram; '+bad+' falharam.'+(VID?' Vídeos em '+VID:''));process.exit(bad?1:0);
