// V32: no navegador, a Yasmim baixa as planilhas de Pacientes e do Financeiro (dados fictícios).
// Uso: node testes/e2e-planilhas.mjs [pasta-de-capturas]
import { makeD1 } from './d1shim.mjs';
import fs from 'node:fs';import http from 'node:http';import path from 'node:path';import { createRequire } from 'node:module';
const require=createRequire(import.meta.url);const { chromium }=require('playwright');
const ROOT=new URL('../',import.meta.url).pathname,TMP=fs.mkdtempSync('/tmp/yasmim-e2e-plan-');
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
  if(q.headers.origin)h.set('origin','http://localhost:8796');
  const r=await worker.fetch(new Request('http://localhost:8796'+q.url,{method:q.method,headers:h,body:['GET','HEAD'].includes(q.method)?undefined:Buffer.concat(ch)}),env,{waitUntil(){}});
  const hd={};r.headers.forEach((v,k)=>{hd[k]=v});s.writeHead(r.status,hd);s.end(Buffer.from(await r.arrayBuffer()))}).listen(8796);
await realFetch('http://localhost:8796/api/public');
let ok=0,bad=0;const ck=(n,v,x='')=>{console.log((v?'OK    ':'FALHA ')+n+(v?'':'  '+x));v?ok++:bad++};
const br=await chromium.launch();
const B='http://localhost:8796';
const api=async(u,b)=>{const r=await realFetch(B+u,{method:b?'POST':'GET',headers:{'content-type':'application/json',origin:B,...(u.startsWith('/api/admin/')?{cookie:ADM}:{})},body:b?JSON.stringify(b):undefined});return {status:r.status,json:await r.json().catch(()=>({})),headers:r.headers}};
const q1=(sql,...a)=>db.raw.prepare(sql).get(...a);
const PNG=Buffer.from('89504E470D0A1A0A0000000D49484452000000010000000108060000001F15C4890000000A49444154789C63000100000500010D0A2DB40000000049454E44AE426082','hex');
const csvLer=t=>{t=t.replace(/^\ufeff/,'');const L=[];let row=[],cur='',q=false;for(let i=0;i<t.length;i++){const ch=t[i];if(q){if(ch==='"'&&t[i+1]==='"'){cur+='"';i++}else if(ch==='"')q=false;else cur+=ch}else if(ch==='"')q=true;else if(ch===';'){row.push(cur);cur=''}else if(ch==='\r'){}else if(ch==='\n'){row.push(cur);L.push(row);row=[];cur=''}else cur+=ch}row.push(cur);L.push(row);return L};
const P1=(await api('/api/admin/paciente',{nome:'Ana Planilha',whatsapp:'5581955550001',endereco:'Rua A, 10',bairro:'Boa Viagem'})).json.id;
const P2=(await api('/api/admin/paciente',{nome:'=HYPERLINK("x")',whatsapp:'5581955550002',bairro:'Casa Forte'})).json.id;
await api('/api/admin/pacote',{paciente_id:P1,nome:'Equilíbrio',total:8,valor:440,servico:'Massagem relaxante + Ventosaterapia'});
const K=q1('SELECT id FROM pacotes WHERE paciente_id=? ORDER BY id DESC LIMIT 1',P1);
db.raw.prepare("UPDATE pacotes SET status='ativo',pago_em=?,validade=90,vence=? WHERE id=?").run(Date.now(),new Date(Date.now()+80*86400000).toISOString().slice(0,10),K.id);db.raw.prepare("UPDATE lancamentos SET status='pago' WHERE pacote_id=? AND tipo='pacote'").run(K.id);
for(let n=1;n<=2;n++){const r=await api('/api/admin/sessao',{paciente_id:P1,pacote_id:K.id,servico:'Massagem relaxante + Ventosaterapia',data:new Date(Date.now()-n*86400000-3*3600e3).toISOString().slice(0,10)});if(r.status!==200)console.log('sessão não registrada',r.json)}
await api('/api/admin/lancamento',{criar:1,paciente_id:P2,descricao:'Sessão avulsa',tipo:'avulso',servico:'Liberação miofascial + Ventosaterapia',valor:80,sessoes:1,pago:true,forma_pagamento:'Pix'});
await api('/api/admin/lancamento',{criar:1,paciente_id:P2,descricao:'Deslocamento',tipo:'avulso',valor:20,sessoes:0});
const mesAtual=new Date(Date.now()-3*3600e3).toISOString().slice(0,7);
for(const [nome,vp,mob] of [['computador',{width:1366,height:900},false],['celular',{width:390,height:844},true]]){
  const c=await br.newContext({viewport:vp,deviceScaleFactor:1,isMobile:mob,hasTouch:mob,locale:'pt-BR',timezoneId:'America/Recife',acceptDownloads:true});const a=await c.newPage();const errs=[];a.on('pageerror',e=>errs.push(String(e)));const avisos=[];a.on('dialog',d=>{avisos.push(d.message());d.accept()});
  await a.goto(B+'/admin');await a.waitForSelector('#app:not([hidden])');
  await a.click('[data-t=c]');const bp=a.locator('button',{hasText:/^Planilha$/}).first();await bp.waitFor();await a.screenshot({path:OUT+'/1-pacientes-'+nome+'.png'});
  await bp.click();await a.locator('.yc').waitFor();avisos.push(await a.locator('.yc').innerText());const [d1]=await Promise.all([a.waitForEvent('download'),a.click('.yc .yc-sim')]);const T=csvLer(fs.readFileSync(await d1.path(),'utf8'));if(!mob)await d1.saveAs(OUT+'/'+d1.suggestedFilename());
  ck(nome+': aviso de dados pessoais antes de baixar',/dados pessoais/.test(avisos[0]||''));
  ck(nome+': planilha de pacientes com nome de arquivo e cabeçalho certos',/^pacientes-yasmim-\d{4}-\d\d-\d\d\.csv$/.test(d1.suggestedFilename())&&T[0][0]==='Nome'&&T[0].includes('Sessões disponíveis'),T[0]);
  const ana=T.find(r=>r[0]==='Ana Planilha')||[];const h=T[0];
  ck(nome+': WhatsApp sai como (81) 95555-0001, sem virar número científico no Excel',ana[1]==='(81) 95555-0001',ana[1]);
  ck(nome+': Ana: endereço, bairro, pacote, saldo 6, 2 atendimentos',ana[h.indexOf('Bairro')]==='Boa Viagem'&&/Equilíbrio · Relaxamento Terapêutico/.test(ana[h.indexOf('Pacotes em andamento')])&&ana[h.indexOf('Sessões disponíveis')]==='6'&&ana[h.indexOf('Atendimentos registrados')]==='2',ana);
  ck(nome+': texto que parece fórmula é neutralizado (segurança no Excel)',T.some(r=>r[0]==="'=HYPERLINK(\"x\")"),T.map(r=>r[0]));
  const outra=T.find(r=>/HYPERLINK/.test(r[0]))||[];ck(nome+': total pago e em aberto por paciente',outra[h.indexOf('Total pago (R$)')]==='80,00'&&outra[h.indexOf('Em aberto (R$)')]==='20,00',outra);
  await a.click('[data-t=f]');const bf=a.locator('.tbar button',{hasText:/^Planilha$/}).first();await bf.waitFor();await a.screenshot({path:OUT+'/2-financeiro-'+nome+'.png'});
  await bf.click();await a.waitForSelector('.mdl select');await a.screenshot({path:OUT+'/3-planilha-financeiro-'+nome+'.png'});
  ck(nome+': período começa no mês atual',await a.locator('.mdl select').inputValue()===mesAtual);
  await a.click('.mdl button:has-text("Baixar planilha")');await a.locator('.yc').waitFor();const [d2]=await Promise.all([a.waitForEvent('download'),a.click('.yc .yc-sim')]);const F=csvLer(fs.readFileSync(await d2.path(),'utf8'));if(!mob)await d2.saveAs(OUT+'/'+d2.suggestedFilename());
  ck(nome+': planilha do financeiro do mês',d2.suggestedFilename()==='financeiro-yasmim-'+mesAtual+'.csv'&&F[0][0]==='Data'&&F[0].includes('Situação'),d2.suggestedFilename());
  const fh=F[0],av=F.find(r=>/Liberação|Sessão avulsa/.test(r[fh.indexOf('Descrição')])&&r[fh.indexOf('Valor (R$)')]==='80,00')||[];
  ck(nome+': lançamento com paciente, nome comercial, valor e situação',/HYPERLINK/.test(av[1]||'')&&av[fh.indexOf('Atendimento')]==='Alívio e Recuperação'&&av[fh.indexOf('Situação')]==='Pago'&&av[fh.indexOf('Forma de pagamento')]==='Pix',av);
  const tot=k=>(F.find(r=>r[2]===k)||[])[5];ck(nome+': totais no fim (pago 520, a receber 20)',tot('Total pago')==='520,00'&&tot('Total a receber')==='20,00',[tot('Total pago'),tot('Total a receber'),tot('Total em conferência')]);
  await a.click('[data-t=f]');await a.locator('.tbar button',{hasText:/^Planilha$/}).first().click();await a.selectOption('.mdl select','2001-01').catch(async()=>{await a.evaluate(()=>{const s=document.querySelector('.mdl select');const o=document.createElement('option');o.value='2001-01';s.appendChild(o);s.value='2001-01'})});await a.click('.mdl button:has-text("Baixar planilha")');
  await a.waitForFunction(()=>/Nenhum lançamento nesse período/.test(document.body.innerText),null,{timeout:5000}).then(()=>ck(nome+': mês sem lançamentos avisa em vez de baixar arquivo vazio',true),()=>ck(nome+': mês sem lançamentos avisa em vez de baixar arquivo vazio',false));
  ck(nome+': sem erros de JavaScript',errs.length===0,errs.join(' | '));
  await c.close()}
await br.close();srv.close();console.log(`\n${ok} passaram; ${bad} falharam. Capturas em ${OUT}`);process.exit(bad?1:0);
