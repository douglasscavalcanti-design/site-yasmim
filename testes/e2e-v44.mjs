// Teste ponta a ponta no navegador real (Chromium) contra o Worker + D1 simulado. Dados fictícios.
// V44: janelas de confirmação nas ações delicadas, avisos rápidos (toast) e esqueletos de carregamento. Uso: node testes/e2e-v44.mjs
import { makeD1 } from './d1shim.mjs';
import fs from 'node:fs';import http from 'node:http';import path from 'node:path';import { createRequire } from 'node:module';
const require=createRequire(import.meta.url);const { chromium }=require('playwright');
const ROOT=new URL('../',import.meta.url).pathname,TMP=fs.mkdtempSync('/tmp/yasmim-v44-');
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
  if(q.headers.origin)h.set('origin','http://localhost:8845');
  const r=await worker.fetch(new Request('http://localhost:8845'+q.url,{method:q.method,headers:h,body:['GET','HEAD'].includes(q.method)?undefined:Buffer.concat(ch)}),env,{waitUntil(){}});
  const hd={};r.headers.forEach((v,k)=>{hd[k]=v});s.writeHead(r.status,hd);s.end(Buffer.from(await r.arrayBuffer()))}).listen(8845);
let ok=0,bad=0;const ck=(n,v,x='')=>{console.log((v?'OK    ':'FALHA ')+n+(v?'':'  '+x));v?ok++:bad++};
const br=await chromium.launch();const errs=[],nativos=[];
async function api(p,body,ck2){const h={'content-type':'application/json',origin:'http://localhost:8845','sec-fetch-site':'same-origin'};const r=await fetch('http://localhost:8845'+p,{method:body?'POST':'GET',headers:h,body:body?JSON.stringify(body):undefined});let j={};try{j=await r.json()}catch{};return {s:r.status,j,c:r.headers.get('set-cookie')}}
const pausa=ms=>new Promise(r=>setTimeout(r,ms));
async function pagina(vp,extra={}){const c=await br.newContext({viewport:vp,...extra});const p=await c.newPage();p.on('pageerror',e=>errs.push(e.message));p.on('dialog',d=>{nativos.push(d.type()+': '+d.message());d.dismiss()});return {c,p}}
const addDias=n=>new Date(Date.now()+n*864e5-3*3600e3).toISOString().slice(0,10);
await api('/api/public');
for(let n=2;n<=6;n++)for(const hh of ['09:00','14:00'])db.raw.prepare("INSERT OR IGNORE INTO horarios(dia,hora,criado) VALUES(?,?,?)").run(addDias(n),hh,Date.now());
const P=await api('/api/admin/paciente',{nome:'Paula Teste',whatsapp:'5581990001111',endereco:'Rua Fictícia, 1',bairro:'Bairro Teste'});const PID=P.j.id;
await api('/api/admin/lancamento',{criar:1,paciente_id:PID,descricao:'Relaxamento Terapêutico',tipo:'avulso',servico:'Massagem relaxante + Ventosaterapia',valor:60,sessoes:1,pago:false,forma_pagamento:''});
await api('/api/admin/lancamento',{criar:1,paciente_id:PID,descricao:'Deslocamento',tipo:'avulso',servico:'Deslocamento',valor:15,sessoes:0,pago:true,forma_pagamento:'Pix'});
const LP=db.raw.prepare("SELECT id FROM lancamentos WHERE valor=60").get().id,LQ=db.raw.prepare("SELECT id FROM lancamentos WHERE valor=15").get().id;
db.raw.prepare("INSERT INTO reviews(criado,nota,nome,atendimento,comentario,aprovada) VALUES(?,?,?,?,?,0)").run(Date.now(),5,'Renata Teste','Massagem relaxante + Ventosaterapia','Comentário fictício');
const RID=db.raw.prepare("SELECT id FROM reviews").get().id;
const st=id=>db.raw.prepare('SELECT status FROM lancamentos WHERE id=?').get(id).status;

// ---------- Painel: esqueleto enquanto carrega ----------
let {c,p}=await pagina({width:1366,height:860});
await p.route('**/api/admin/dados',async r=>{await pausa(1500);await r.continue()});
await p.goto('http://localhost:8845/admin');await pausa(400);await p.screenshot({path:OUT+'/v44-esqueleto-painel.png'});
ck('painel: esqueleto aparece enquanto os dados carregam',await p.locator('#boot .bk').isVisible()&&(await p.getAttribute('#boot','aria-busy'))==='true');
await p.waitForSelector('#app:not([hidden])',{timeout:10000});
ck('painel: esqueleto some quando os dados chegam',await p.locator('#boot').isHidden());
await p.unroute('**/api/admin/dados');

// ---------- Confirmar pagamento (dinheiro) ----------
await p.evaluate(id=>window.__ui.receberModal(id),LP);await p.locator('.mdl').waitFor();
await p.locator('.mdl select').selectOption('Pix').catch(()=>{});
await p.locator('.mdl').getByRole('button',{name:'Confirmar pagamento'}).click();
const yc=p.locator('.yc');await yc.waitFor();await pausa(400);await p.screenshot({path:OUT+'/v44-confirmar-pagamento.png'});const t1=await yc.innerText();
ck('confirmar pagamento: abre janela de confirmação com paciente, valor e forma',/Confirmar recebimento/.test(t1)&&/Paula Teste/.test(t1)&&/R\$\s?60,00/.test(t1)&&/Pix/.test(t1),t1);
ck('a janela é acessível (alertdialog, título e descrição ligados)',(await yc.getAttribute('role'))==='alertdialog'&&!!(await yc.getAttribute('aria-labelledby'))&&!!(await yc.getAttribute('aria-describedby')));
ck('o foco começa em "Voltar" (um Enter sem querer não confirma)',await p.evaluate(()=>document.activeElement&&document.activeElement.textContent==='Voltar'));
await p.keyboard.press('Tab');await p.keyboard.press('Tab');await p.keyboard.press('Tab');
ck('Tab não sai da janela',await p.evaluate(()=>!!document.activeElement.closest('.yc')));
await p.keyboard.press('Escape');await pausa(200);
ck('Esc fecha só a confirmação: nada muda e a janela de baixo continua',await p.locator('.yc').count()===0&&await p.locator('.mdl').count()===1&&st(LP)==='pendente');
await p.locator('.mdl').getByRole('button',{name:'Confirmar pagamento'}).click();await yc.waitFor();
await yc.getByRole('button',{name:'Voltar'}).click();await pausa(200);
ck('"Voltar" não muda nada',st(LP)==='pendente');
await p.locator('.mdl').getByRole('button',{name:'Confirmar pagamento'}).click();await yc.waitFor();
await yc.getByRole('button',{name:'Sim, recebi'}).click();await p.locator('.yt-ok').waitFor({timeout:5000});
ck('"Sim, recebi" confirma o pagamento',st(LP)==='pago');await pausa(500);await p.screenshot({path:OUT+'/v44-aviso.png'});
ck('aviso rápido de sucesso aparece (role status)',/Pagamento confirmado/.test(await p.locator('.yt-ok').last().innerText())&&(await p.locator('.yt-ok').last().getAttribute('role'))==='status');
await p.locator('.yt-ok .yt-x').last().click();await pausa(400);
ck('o aviso tem botão de fechar',await p.locator('.yt-ok',{hasText:'Pagamento confirmado'}).count()===0);

// ---------- Voltar pagamento para pendente (perigo) ----------
await p.evaluate(id=>window.__ui.lancModal(id),LQ);await p.locator('.mdl').waitFor();
await p.locator('.mdl').last().getByRole('button',{name:'Marcar pendente'}).click();await yc.waitFor();
ck('voltar para pendente: janela de alerta (vermelha) com o valor',await p.locator('.yc.yc-perigo').count()===1&&/R\$\s?15,00/.test(await yc.innerText()));
await yc.getByRole('button',{name:'Marcar como pendente'}).click();await pausa(1200);
ck('confirmado: volta para pendente',st(LQ)==='pendente');

// ---------- Avaliação: publicar no site ----------
await p.click('[data-t=a]');await p.getByRole('button',{name:'Aprovar e publicar'}).click();await yc.waitFor();
ck('publicar avaliação pede confirmação',/vai aparecer no site/.test(await yc.innerText()));
await yc.getByRole('button',{name:'Voltar'}).click();await pausa(200);
ck('sem confirmar, a avaliação não é publicada',db.raw.prepare('SELECT aprovada FROM reviews WHERE id=?').get(RID).aprovada===0);
await p.getByRole('button',{name:'Aprovar e publicar'}).click();await yc.waitFor();await yc.getByRole('button',{name:'Publicar no site'}).click();await pausa(1200);
ck('confirmando, a avaliação é publicada e aparece o aviso',db.raw.prepare('SELECT aprovada FROM reviews WHERE id=?').get(RID).aprovada===1&&/publicada/.test(await p.locator('.yt').last().innerText()));

// ---------- Aviso de erro ----------
await p.route('**/api/admin/review',r=>r.fulfill({status:500,contentType:'application/json',body:'{"erro":"falha"}'}));
await p.getByRole('button',{name:'Ocultar do site'}).click();await yc.waitFor();await yc.getByRole('button',{name:'Ocultar'}).click();
await p.locator('.yt-err').waitFor({timeout:5000});
ck('erro vira aviso vermelho com role alert',(await p.locator('.yt-err').last().getAttribute('role'))==='alert');
await p.unroute('**/api/admin/review');
await p.evaluate(()=>{for(let i=0;i<5;i++)window.__ui.toast('Aviso '+i,'ok')});
ck('no máximo 3 avisos ao mesmo tempo',await p.locator('.yt').count()<=3);
await c.close();

// ---------- Celular: janela como folha de baixo, sem estourar a largura ----------
({c,p}=await pagina({width:390,height:844}));await p.goto('http://localhost:8845/admin');await p.waitForSelector('#app:not([hidden])');
await p.evaluate(id=>window.__ui.lancModal(id),LP);await p.locator('.mdl').waitFor();await p.locator('.mdl').last().getByRole('button',{name:'Marcar pendente'}).click();await p.locator('.yc').waitFor();await pausa(600);
const bx=await p.locator('.yc').boundingBox(),bs=await p.locator('.yc-sim').boundingBox();
ck('celular: janela presa embaixo, botões largos e fáceis de tocar',bx&&Math.abs(bx.y+bx.height-844)<2&&bs.width>300&&bs.height>=44,JSON.stringify({bx,bs}));
await p.screenshot({path:OUT+'/v44-confirmacao-celular.png'});
await p.locator('.yc').getByRole('button',{name:'Voltar'}).click();
ck('celular: nada passa da largura',await p.evaluate(()=>document.documentElement.scrollWidth)<=390);
await c.close();

// ---------- "Reduzir movimento": esqueleto parado ----------
({c,p}=await pagina({width:1366,height:860},{reducedMotion:'reduce'}));
await p.route('**/api/admin/dados',async r=>{await pausa(1200);await r.continue()});await p.goto('http://localhost:8845/admin');await pausa(300);
ck('com "reduzir movimento" o esqueleto fica parado',await p.evaluate(()=>getComputedStyle(document.querySelector('.bk-c')).animationName)==='none');
await c.close();

// ---------- Área do Paciente ----------
await api('/api/lead',{nome:'Paula Teste',whatsapp:'81990001111',endereco:'Rua Fictícia, 1',bairro:'Bairro Teste',servico:'Massagem relaxante + Ventosaterapia',horario:addDias(3)+'T14:00',consent:true,cf:'tok'});
const LID=db.raw.prepare("SELECT id FROM leads ORDER BY id DESC").get().id;db.raw.prepare('UPDATE leads SET paciente_id=? WHERE id=?').run(PID,LID);
const inv=await api('/api/admin/convite',{paciente_id:PID});const tok=inv.j.url.split('ativar=')[1];
const act=await api('/api/paciente/ativar',{token:tok,senha:'SenhaTeste#2026x'});PC=(act.c||'').match(/__Host-yp=[a-f0-9]{64}/)?.[0]||'';
ck('(preparo) paciente entrou',!!PC);
({c,p}=await pagina({width:390,height:844}));
await p.route('**/api/paciente/dados',async r=>{await pausa(1500);await r.continue()});
await p.goto('http://localhost:8845/paciente');await pausa(400);
ck('Área do Paciente: esqueleto enquanto carrega',await p.locator('#boot .pk-esq').isVisible());
await p.screenshot({path:OUT+'/v44-esqueleto-paciente.png'});
await p.waitForSelector('.nav button[data-page=booking]',{state:'visible',timeout:10000});await p.unroute('**/api/paciente/dados');await p.click('.nav button[data-page=booking]');
const cancelar=p.getByRole('button',{name:'Solicitar cancelamento'}).first();await cancelar.waitFor({timeout:8000});await cancelar.click();
await p.locator('.yc').waitFor();const t2=await p.locator('.yc').innerText();
ck('cancelar atendimento: janela com o atendimento e botão "Manter"',/Cancelar atendimento/.test(t2)&&/Relaxamento|Massagem/.test(t2)&&/Manter/.test(t2),t2);
await pausa(600);await p.screenshot({path:OUT+'/v44-cancelar-paciente.png'});
await p.locator('.yc').getByRole('button',{name:'Manter'}).click();await pausa(300);
ck('"Manter" não cancela',db.raw.prepare('SELECT status FROM leads WHERE id=?').get(LID).status!=='Cancelado');
await cancelar.click();await p.locator('.yc').getByRole('button',{name:'Cancelar atendimento'}).click();await p.locator('.yt').waitFor({timeout:6000});
ck('confirmando, cancela e mostra aviso',db.raw.prepare('SELECT status FROM leads WHERE id=?').get(LID).status==='Cancelado'&&/cancelado/i.test(await p.locator('.yt').last().innerText()));
await c.close();

// ---------- Site: calendário carregando ----------
({c,p}=await pagina({width:390,height:844}));
await p.goto('http://localhost:8845/');await p.waitForSelector('#agc .ag-d',{timeout:8000});
let atrasa=true;await p.route('**/api/agenda**',async r=>{if(atrasa)await pausa(1500);await r.continue()});
await p.locator('#agbox').scrollIntoViewIfNeeded();await p.click('#agn');await pausa(300);
ck('site: ao trocar de mês, o calendário mostra blocos "carregando"',await p.locator('#agc .ag-sk').count()>=28&&(await p.getAttribute('#agc','aria-busy'))==='true');
await p.screenshot({path:OUT+'/v44-calendario-carregando.png'});
await p.waitForFunction(()=>!document.querySelector('#agc .ag-sk'),null,{timeout:8000});
ck('site: depois os blocos somem e o mês aparece',await p.locator('#agc .ag-sk').count()===0&&!(await p.getAttribute('#agc','aria-busy')));
await c.close();

ck('nenhuma caixa do navegador (alert/confirm/prompt) apareceu',nativos.length===0,nativos.join(' | '));
ck('nenhum erro de JavaScript',errs.length===0,errs.join(' | '));
await br.close();srv.close();console.log('\n'+ok+' passaram; '+bad+' falharam.');process.exit(bad?1:0);
