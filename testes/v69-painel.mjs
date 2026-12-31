// Teste ponta a ponta no navegador real (Chromium) contra o Worker + D1 simulado. Dados fictícios.
// V69 (revisão de 30/12/2026, itens 9 a 12): janela não fecha quando a gravação falha; 2 pessoas = 2 horas na agenda;
// 2º pedido do mesmo WhatsApp para outro atendimento não some; publicação só pela main. Uso: node testes/v69-painel.mjs
import { makeD1 } from './d1shim.mjs';
import fs from 'node:fs';import http from 'node:http';import path from 'node:path';import { createRequire } from 'node:module';
const require=createRequire(import.meta.url);const { chromium }=require('playwright');
const ROOT=new URL('../',import.meta.url).pathname,TMP=fs.mkdtempSync('/tmp/yasmim-v69-');
const OUT=process.argv[2]||TMP+'/capturas';fs.mkdirSync(OUT,{recursive:true});
fs.copyFileSync(ROOT+'_worker.js',TMP+'/worker.mjs');const worker=(await import(TMP+'/worker.mjs')).default;
const db=makeD1(TMP+'/db.sqlite');const SECRET='s'.repeat(40);
const MIME={'.html':'text/html; charset=utf-8','.js':'text/javascript','.css':'text/css','.png':'image/png','.svg':'image/svg+xml','.ico':'image/x-icon','.xml':'application/xml','.txt':'text/plain','.webmanifest':'application/manifest+json'};
const env={DB:db,ADMIN_USER:'admin',ADMIN_KEY:'k'.repeat(20),SESSION_SECRET:SECRET,TURNSTILE_SECRET:'x',TURNSTILE_SITEKEY:'y',ASSETS:{fetch:async(r)=>{let p=new URL(r.url).pathname;if(p==='/')p='/index.html';if(p==='/admin')p='/admin.html';if(p==='/paciente')p='/paciente.html';if(p==='/privacidade')p='/privacidade.html';const f=ROOT+p.slice(1);if(!fs.existsSync(f)||fs.statSync(f).isDirectory())return new Response('nf',{status:404});return new Response(fs.readFileSync(f),{headers:{'content-type':MIME[path.extname(f)]||'application/octet-stream'}})}}};
const realFetch=globalThis.fetch;globalThis.fetch=async(u,o)=>String(u).includes('siteverify')?new Response(JSON.stringify({success:true,hostname:'localhost'}),{status:200}):realFetch(u,o);
const enc=new TextEncoder();async function hmac(key,msg){const k=await crypto.subtle.importKey('raw',enc.encode(key),{name:'HMAC',hash:'SHA-256'},false,['sign']);return [...new Uint8Array(await crypto.subtle.sign('HMAC',k,enc.encode(msg)))].map(x=>x.toString(16).padStart(2,'0')).join('')}
const i0=Date.now(),e0=i0+8*3600000,ADM='__Host-ya='+i0+'.'+e0+'.'+await hmac(SECRET,'adm|'+i0+'|'+e0);
let seq=0;
const srv=http.createServer(async(q,s)=>{const ch=[];for await(const c of q)ch.push(c);const h=new Headers();for(const[k,v]of Object.entries(q.headers))h.set(k,String(v));h.set('cf-connecting-ip','10.6.'+Math.floor(++seq/250)+'.'+(seq%250));
  if(q.url.startsWith('/api/admin/')||q.url==='/admin'){h.set('cookie',ADM)}
  if(q.headers.origin)h.set('origin','http://localhost:8869');
  const r=await worker.fetch(new Request('http://localhost:8869'+q.url,{method:q.method,headers:h,body:['GET','HEAD'].includes(q.method)?undefined:Buffer.concat(ch)}),env,{waitUntil(){}});
  const hd={};r.headers.forEach((v,k)=>{hd[k]=v});s.writeHead(r.status,hd);s.end(Buffer.from(await r.arrayBuffer()))}).listen(8869);
let ok=0,bad=0;const ck=(n,v,x='')=>{console.log((v?'OK    ':'FALHA ')+n+(v?'':'  '+x));v?ok++:bad++};
async function api(p,body){const h={'content-type':'application/json',origin:'http://localhost:8869','sec-fetch-site':'same-origin'};const r=await fetch('http://localhost:8869'+p,{method:body?'POST':'GET',headers:h,body:body?JSON.stringify(body):undefined});let j={};try{j=await r.json()}catch{};return {s:r.status,j}}
await api('/api/public');
const addD=n=>new Date(Date.now()+n*864e5-3*36e5).toISOString().slice(0,10);

// 11. dois pedidos do mesmo WhatsApp em 10 minutos
const ped=(extra)=>api('/api/lead',{nome:'Carla Exemplo',whatsapp:'81977771111',endereco:'Rua A, 1',bairro:'Torre',servico:'Massagem relaxante + Ventosaterapia',turno:'Tarde',consent:true,cf:'tok',...extra});
await ped();await ped();
const n1=db.raw.prepare("SELECT COUNT(*) n FROM leads WHERE whatsapp LIKE '%977771111'").get().n;
ck('11. o mesmo pedido enviado 2 vezes (clique duplo) continua virando 1 só',n1===1,'pedidos='+n1);
const r2=await ped({servico:'Liberação miofascial + Dry needling'});
const n2=db.raw.prepare("SELECT COUNT(*) n FROM leads WHERE whatsapp LIKE '%977771111'").get().n;
ck('11. 2º pedido do mesmo WhatsApp para outro atendimento é guardado (antes sumia)',r2.s===200&&n2===2,'pedidos='+n2+' status='+r2.s);
await ped({pessoas:2,pessoa2:'Mãe da Carla'});
ck('11. pedido para 2 pessoas logo depois também é guardado',db.raw.prepare("SELECT COUNT(*) n FROM leads WHERE whatsapp LIKE '%977771111'").get().n===3);

// 10. agenda do celular: 2 pessoas ocupa 2 horas
const D=addD(4);
db.raw.prepare("INSERT INTO leads(criado,nome,whatsapp,endereco,bairro,servico,turno,status,origem,aceite,hdia,hhora,agendado,pessoas) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?)").run(Date.now(),'Dupla Exemplo','81977772222','Rua B','Torre','Massagem relaxante + Ventosaterapia','','Agendado','Site',1,D,'10:00',D+'T10:00',2);
db.raw.prepare("INSERT INTO leads(criado,nome,whatsapp,endereco,bairro,servico,turno,status,origem,aceite,hdia,hhora,agendado,pessoas) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?)").run(Date.now(),'Solo Exemplo','81977773333','Rua C','Torre','Massagem relaxante + Ventosaterapia','','Agendado','Site',1,D,'15:00',D+'T15:00',1);
const tk='a'.repeat(64);db.raw.prepare("INSERT INTO config(k,v) VALUES('agenda_ics',?) ON CONFLICT(k) DO UPDATE SET v=excluded.v").run(JSON.stringify({t:tk}));
const ics=await (await fetch('http://localhost:8869/api/agenda-celular/'+tk+'.ics')).text();
const ev=ics.split('BEGIN:VEVENT').slice(1).map(x=>({s:(x.match(/DTSTART:(\d{8}T\d{6})Z/)||[])[1],e:(x.match(/DTEND:(\d{8}T\d{6})Z/)||[])[1],dupla:/Dupla/.test(x)}));
const dur=x=>(Date.parse(x.e.replace(/(\d{4})(\d\d)(\d\d)T(\d\d)(\d\d)(\d\d)/,'$1-$2-$3T$4:$5:$6Z'))-Date.parse(x.s.replace(/(\d{4})(\d\d)(\d\d)T(\d\d)(\d\d)(\d\d)/,'$1-$2-$3T$4:$5:$6Z')))/36e5;
const du=ev.find(x=>x.dupla),so=ev.find(x=>!x.dupla);
ck('10. atendimento para 2 pessoas aparece com 2 horas na agenda do celular',du&&dur(du)===2,du&&dur(du));
ck('10. atendimento de 1 pessoa continua com 1 hora',so&&dur(so)===1,so&&dur(so));

// 12. publicação só pela main
const wf=fs.readFileSync(ROOT+'.github/workflows/publicar.yml','utf8');
ck("12. o robô de publicação só publica a partir da main",/publicar:\s*\n(\s*#.*\n)*\s*if: github\.ref == 'refs\/heads\/main'/.test(wf));

// 9. janela não fecha quando a gravação falha (sem internet / erro do servidor)
const br=await chromium.launch();const errs=[];
const cx=await br.newContext({viewport:{width:1280,height:900},locale:'pt-BR',timezoneId:'America/Recife'});const p=await cx.newPage();p.on('pageerror',e=>errs.push(e.message));
await p.goto('http://localhost:8869/admin');await p.waitForSelector('#app:not([hidden])');
await p.click('[data-t=c]');await p.getByRole('button',{name:/^\+ Novo/}).first().click();
let m=p.locator('.mdl-box');await m.waitFor();
await m.locator('input[placeholder="Nome completo"]').fill('Paciente Sem Internet');await m.locator('input[placeholder="DDD + número"]').fill('81977774444');
await p.route('**/api/admin/paciente',r=>r.abort());
await m.getByRole('button',{name:'Cadastrar paciente'}).click();
await p.waitForTimeout(600);
ck('9. sem internet: a janela continua aberta',await m.isVisible());
ck('9. e o que foi digitado continua lá',(await m.locator('input[placeholder="Nome completo"]').inputValue())==='Paciente Sem Internet');
await p.unroute('**/api/admin/paciente');
await m.getByRole('button',{name:'Cadastrar paciente'}).click();
await p.waitForSelector('.mdl-box',{state:'detached',timeout:8000}).catch(()=>{});
ck('9. com a internet de volta, salva e fecha',!(await p.locator('.mdl-box').count())&&!!db.raw.prepare("SELECT id FROM pacientes WHERE nome='Paciente Sem Internet'").get());
ck('nenhum erro de JavaScript no painel',!errs.length,errs.join(' | '));
await br.close();srv.close();
console.log('\n'+ok+' passaram; '+bad+' falharam.');
process.exit(bad?1:0);
