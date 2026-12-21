// V37: conferir comprovante pelo painel (ficha do paciente: Pacotes e Financeiro; Financeiro geral), com Aprovar e Recusar direto na janela do lançamento. Worker + D1 simulado, dados fictícios.
// Uso: node testes/e2e-pacotes.mjs [pasta-de-capturas] — com VIDEO=1 grava vídeos das telas em <pasta>/video
// Uso: node testes/e2e-local.mjs [pasta-de-capturas]
import { makeD1 } from './d1shim.mjs';
import fs from 'node:fs';import http from 'node:http';import path from 'node:path';import { createRequire } from 'node:module';
const require=createRequire(import.meta.url);const { chromium }=require('playwright');
const ROOT=new URL('../',import.meta.url).pathname,TMP=fs.mkdtempSync('/tmp/yasmim-e2e-v37p-');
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
  if(q.headers.origin)h.set('origin','http://localhost:8797');
  const r=await worker.fetch(new Request('http://localhost:8797'+q.url,{method:q.method,headers:h,body:['GET','HEAD'].includes(q.method)?undefined:Buffer.concat(ch)}),env,{waitUntil(){}});
  const hd={};r.headers.forEach((v,k)=>{hd[k]=v});s.writeHead(r.status,hd);s.end(Buffer.from(await r.arrayBuffer()))}).listen(8797);
// o Worker valida a origem pelo host; usamos https simulado via cabeçalho x-forwarded? não: confiamos em origin==url.origin (http://localhost:8797)
const addDias=n=>new Date(Date.now()+n*86400000-3*3600e3).toISOString().slice(0,10);
await realFetch('http://localhost:8797/api/public');
const ins=db.raw.prepare('INSERT OR IGNORE INTO horarios(dia,hora,criado) VALUES(?,?,?)');
for(let n=2;n<=16;n++){const d=new Date(Date.now()+n*86400000-3*3600e3),w=d.getUTCDay();if(w===0)continue;for(const h of (w===6?['08:00','09:30']:['08:00','09:30','14:00','15:30','17:00','18:30']))ins.run(d.toISOString().slice(0,10),h,Date.now())}
let ok=0,bad=0;const ck=(n,v,x='')=>{console.log((v?'OK    ':'FALHA ')+n+(v?'':'  '+x));v?ok++:bad++};
const br=await chromium.launch();
const stub=`window.__tsTema={};window.turnstile={render:function(el,o){window.__tsTema[el.getAttribute('data-for')]=o.theme+'/'+el.style.colorScheme;return 1},getResponse:function(){return 'tok'},reset:function(){}}`;
async function ctx(vp,mobile){const c=await br.newContext({viewport:vp,deviceScaleFactor:2,isMobile:!!mobile,hasTouch:!!mobile,locale:'pt-BR',timezoneId:'America/Recife'});await c.grantPermissions(['notifications'],{origin:'http://localhost:8797'}).catch(()=>{});await c.route('**/challenges.cloudflare.com/**',r=>r.fulfill({contentType:'text/javascript',body:stub}));await c.route(/fonts\.(googleapis|gstatic)\.com/,r=>r.abort());return c}
const B='http://localhost:8797';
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
// ===== V37: painel =====
const pacSt=()=>q1('SELECT status FROM pacotes WHERE id=?',K.id).status;
c=await ctxV({width:1366,height:900});const ad=await c.newPage();vigia(ad);
await ad.goto(B+'/admin');await ad.waitForSelector('#app:not([hidden])');
await ad.evaluate(id=>abrirFicha(id,'pacotes'),K.paciente_id);await pausa(800);
await ad.getByRole('button',{name:'Conferir comprovante'}).first().click();await pausa(500);
ck('ficha › Pacotes: "Conferir comprovante" abre a janela com Aprovar e Recusar',(await ad.locator('.mdl h3',{hasText:'Conferir comprovante'}).count())===1&&await ad.locator('.mdl').getByRole('button',{name:'Aprovar pagamento'}).isVisible()&&await ad.locator('.mdl').getByRole('button',{name:'Recusar comprovante'}).isVisible());
await ad.locator('.mdl').getByRole('button',{name:'Voltar'}).click();await pausa(300);
// Financeiro da ficha → Conferir → janela Lançamento com os dois botões
await ad.evaluate(id=>abrirFicha(id,'financeiro'),K.paciente_id);await pausa(800);
await ad.getByRole('button',{name:'Conferir',exact:true}).first().click();await pausa(500);
const lm=ad.locator('.mdl').last();
ck('ficha › Financeiro: "Conferir" abre o Lançamento com "Aprovar pagamento" e "Recusar comprovante"',await lm.getByRole('button',{name:'Aprovar pagamento'}).isVisible()&&await lm.getByRole('button',{name:'Recusar comprovante'}).isVisible()&&!(await lm.getByRole('button',{name:/Aprovar ou recusar/}).count()));
ck('Lançamento mostra que o comprovante paga 2 cobranças (pacote + deslocamento)',/paga 2 cobranças \(total R\$ 440,00\)/.test(await lm.innerText()));
await lm.screenshot({path:OUT+'/v37-lancamento.png'});await lm.getByRole('button',{name:'Recusar comprovante'}).click();await pausa(400);
const rm=ad.locator('.mdl').last();await rm.locator('input').fill('Valor diferente do total');await rm.getByRole('button',{name:'Recusar comprovante'}).click();await pausa(1200);
ck('Recusar: pacote volta a "Aguardando pagamento" e as cobranças ficam a receber',pacSt()==='aguardando_pagamento'&&db.raw.prepare("SELECT COUNT(*) n FROM lancamentos WHERE ((pacote_id=? AND tipo='pacote') OR referencia=?) AND status='pendente'").get(K.id,'desl:'+L.id).n===2);
ck('Recusar: a janela fecha',(await ad.locator('.mdl').count())===0);
// paciente vê o motivo e reenvia
await q.reload();await q.waitForSelector('[data-page=packages]');await q.click('[data-page=packages]');await pausa(600);
ck('Área do paciente: vê o motivo da recusa',/Valor diferente do total/.test(await q.locator('#page-packages').innerText()));
await q.click('[data-page=finance]');await pausa(500);await q.locator('.fin-grupo').locator('input[type=file]').setInputFiles({name:'pix2.png',mimeType:'image/png',buffer:PNG});
await q.waitForFunction(()=>/2 cobranças/.test(document.getElementById('page-finance').innerText),null,{timeout:8000}).catch(()=>{});await pausa(800);
ck('reenviado: pacote "Em conferência" de novo',pacSt()==='em_conferencia');
// Aprovar direto no Lançamento, a partir do Financeiro geral
await ad.reload();await ad.waitForSelector('#app:not([hidden])');await ad.click('[data-t=f]').catch(()=>{});await pausa(800);
await ad.evaluate(id=>abrirFicha(id,'financeiro'),K.paciente_id);await pausa(800);
await ad.getByRole('button',{name:'Conferir',exact:true}).first().click();await pausa(500);
await ad.locator('.mdl').last().getByRole('button',{name:'Aprovar pagamento'}).click();await ad.locator('.yc').waitFor();ck('Aprovar: pede confirmação com paciente e valor antes (V44)',/Confirmar recebimento/.test(await ad.locator('.yc').innerText())&&/R\$/.test(await ad.locator('.yc').innerText()));await ad.locator('.yc').getByRole('button',{name:'Sim, o Pix caiu'}).click();await ad.waitForFunction(()=>!document.querySelector('.mdl'),null,{timeout:10000}).catch(()=>{});await pausa(300);
const K3=q1('SELECT * FROM pacotes WHERE id=?',K.id);
ck('Aprovar: pacote ativo com vencimento e as 2 cobranças pagas',K3.status==='ativo'&&!!K3.vence&&db.raw.prepare("SELECT COUNT(*) n FROM lancamentos WHERE ((pacote_id=? AND tipo='pacote') OR referencia=?) AND status='pago'").get(K.id,'desl:'+L.id).n===2);
ck('Aprovar: a janela fecha',(await ad.locator('.mdl').count())===0);
await pausa(500);const fin=await ad.locator('#c').innerText().catch(()=>'');
ck('ficha › Financeiro atualiza sozinha: sem "Conferir" e com "Pago"',!(await ad.getByRole('button',{name:'Conferir',exact:true}).count())&&/Pago/.test(fin));
await ad.click('[data-t=f]');await pausa(800);const fg=await ad.locator('#f').innerText();
ck('Financeiro geral: nada para conferir deste paciente',!/Conferir/.test(fg.split('\n').filter(l=>/Joana/.test(l)).join(' ')));
await q.reload();await q.waitForSelector('[data-page=packages]');await q.click('[data-page=packages]');await pausa(600);
ck('Área do paciente: pacote "Ativo" com "Válido até"',/Ativo/.test(await q.locator('#page-packages').innerText())&&/Vence em \d+ dias/.test(await q.locator("#page-packages").innerText()));
// nomes mais claros na hora de agendar
await q.click('[data-page=booking]');await pausa(600);
const ops=await q.locator('#page-booking select').first().evaluate(s=>({o:[...s.options].map(o=>o.textContent),g:[...s.querySelectorAll('optgroup')].map(g=>g.label)}));
const lab=await q.locator('#page-booking label').first().innerText();
ck('Agendar: pergunta "Como você quer agendar?"',/Como você quer agendar\?/.test(lab),lab);
ck('Agendar: "Só esta sessão (sessão avulsa)"',ops.o[0]==='Só esta sessão (sessão avulsa)',ops.o[0]);
ck('Agendar: grupo "Usar um pacote que já tenho" com quantas sessões restam',ops.g.includes('Usar um pacote que já tenho')&&ops.o.includes('Equilíbrio · restam 7 sessões'),JSON.stringify(ops.o.slice(0,3)));
ck('Agendar: grupo "Comprar pacote novo" com sessões e preço',ops.g.includes('Comprar pacote novo · Relaxamento Terapêutico')&&ops.o.includes('Essencial · 4 sessões · R$ 220')&&ops.o.includes('Completo · 12 sessões · R$ 1.320'),JSON.stringify(ops.o.slice(-3)));
{const se=q.locator('#page-booking select').first();await se.evaluate(s=>{s.size=s.options.length+s.querySelectorAll('optgroup').length;s.style.height='auto'});await se.locator('xpath=ancestor::div[1]').screenshot({path:OUT+'/v37-agendar.png'});await se.evaluate(s=>{s.size=0;s.style.height=''})}
ck('sem erros de JavaScript nas telas',!errs.length,errs.join(' | '));
await br.close();srv.close();console.log('\n'+ok+' passaram; '+bad+' falharam.');process.exit(bad?1:0);
