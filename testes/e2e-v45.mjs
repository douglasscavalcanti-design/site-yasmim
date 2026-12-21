// Teste ponta a ponta no navegador real (Chromium) contra o Worker + D1 simulado. Dados fictícios.
// V45: quantas sessões faltam e quantos dias para o pacote vencer (Área do Paciente e painel). Uso: node testes/e2e-v45.mjs [pasta-prints]
import { makeD1 } from './d1shim.mjs';
import fs from 'node:fs';import http from 'node:http';import path from 'node:path';import { createRequire } from 'node:module';
const require=createRequire(import.meta.url);const { chromium }=require('playwright');
const ROOT=new URL('../',import.meta.url).pathname,TMP=fs.mkdtempSync('/tmp/yasmim-v45-');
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
  if(q.headers.origin)h.set('origin','http://localhost:8846');
  const r=await worker.fetch(new Request('http://localhost:8846'+q.url,{method:q.method,headers:h,body:['GET','HEAD'].includes(q.method)?undefined:Buffer.concat(ch)}),env,{waitUntil(){}});
  const hd={};r.headers.forEach((v,k)=>{hd[k]=v});s.writeHead(r.status,hd);s.end(Buffer.from(await r.arrayBuffer()))}).listen(8846);
let ok=0,bad=0;const ck=(n,v,x='')=>{console.log((v?'OK    ':'FALHA ')+n+(v?'':'  '+x));v?ok++:bad++};
const br=await chromium.launch();const errs=[];
async function api(p,body){const h={'content-type':'application/json',origin:'http://localhost:8846','sec-fetch-site':'same-origin'};const r=await fetch('http://localhost:8846'+p,{method:body?'POST':'GET',headers:h,body:body?JSON.stringify(body):undefined});let j={};try{j=await r.json()}catch{};return {s:r.status,j,c:r.headers.get('set-cookie')}}
const pausa=ms=>new Promise(r=>setTimeout(r,ms));
async function pagina(vp){const c=await br.newContext({viewport:vp,locale:'pt-BR',timezoneId:'America/Recife'});const p=await c.newPage();p.on('pageerror',e=>errs.push(e.message));return {c,p}}
const hoje=new Date(Date.now()-3*36e5).toISOString().slice(0,10);const addDias=n=>new Date(Date.parse(hoje)+n*864e5).toISOString().slice(0,10);const br2=d=>d.split('-').reverse().join('/');
await api('/api/public');const now=Date.now();
const A=(await api('/api/admin/paciente',{nome:'Ana Exemplo',whatsapp:'5581990002222',endereco:'Rua Fictícia, 2',bairro:'Bairro Teste'})).j.id;
const B=(await api('/api/admin/paciente',{nome:'Bia Exemplo',whatsapp:'5581990003333',endereco:'Rua Fictícia, 3',bairro:'Bairro Teste'})).j.id;
const PK=db.raw.prepare("INSERT INTO pacotes(paciente_id,criado,nome,total,valor,ativo,servico,status,vence,validade,pago_em,plano) VALUES(?,?,?,?,?,1,?,?,?,?,?,?)");
const K1=PK.run(A,now,'Essencial',4,220,'Massagem relaxante + Ventosaterapia','ativo',addDias(20),45,now,'essencial').lastInsertRowid;
const K2=PK.run(B,now,'Essencial',4,220,'Massagem relaxante + Ventosaterapia','ativo',addDias(3),45,now,'essencial').lastInsertRowid;
const K3=PK.run(B,now+1,'Equilíbrio',8,440,'Massagem relaxante + Ventosaterapia','aguardando_pagamento','',45,0,'equilibrio').lastInsertRowid;
db.raw.prepare("INSERT INTO sessoes(paciente_id,pacote_id,data,servico,valor,pago,criado) VALUES(?,?,?,?,0,1,?)").run(A,K1,addDias(-5),'Massagem relaxante + Ventosaterapia',now);
db.raw.prepare("INSERT INTO leads(criado,nome,whatsapp,servico,status,origem,paciente_id,hdia,hhora,agendado,pacote_id,valor,pessoas) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,1)").run(now,'Ana Exemplo','5581990002222','Massagem relaxante + Ventosaterapia','Agendado','Área do paciente',A,addDias(4),'14:00',addDias(4)+'T14:00',K1,0);

// ---------- Painel: aba Pacotes ----------
let {c,p}=await pagina({width:1366,height:860});
await p.goto('http://localhost:8846/admin');await p.waitForSelector('#app:not([hidden])',{timeout:10000});
const ini=await p.locator('#p').innerText();
ck('Início avisa o pacote que vence em poucos dias, com quantos dias faltam',/Bia Exemplo — vence em 3 dias/.test(ini)&&/faltam 4 sessões/.test(ini),ini.slice(0,600));
await p.click('[data-t=k]');await p.waitForSelector('.pk-row');
const rA=p.locator('.pk-row',{hasText:'Ana Exemplo'}),rB=p.locator('.pk-row',{hasText:'Bia Exemplo'});
const tA=await rA.innerText();
ck('Pacotes: mostra "Faltam 3 sessões" (4 − 1 usada)',/Faltam 3 sessões/.test(tA),tA);
ck('Pacotes: mostra "Vence em 20 dias" com a data',tA.includes('Vence em 20 dias ('+br2(addDias(20))+')'),tA);
ck('Pacotes: vencimento em 3 dias fica destacado',await rB.filter({hasText:'Vence em 3 dias'}).locator('.pk-pz.warn').count()===1);
ck('Pacotes: aguardando pagamento explica que a validade começa depois',/Validade de 45 dias após o pagamento/.test(await rB.filter({hasText:'Equilíbrio'}).innerText()));
await p.screenshot({path:OUT+'/v45-painel-pacotes.png'});
// ---------- Painel: ficha da paciente ----------
await rA.click();await p.waitForSelector('.pk-resumo');
const fz=await p.locator('.pk-resumo').first().innerText();
ck('Ficha: quadro com "Faltam 3 sessões" e "1 já agendada"',/Faltam 3 sessões/.test(fz)&&/de 4 sessões · 1 já agendada/.test(fz),fz);
ck('Ficha: quadro com "Vence em 20 dias" e "válido até"',/Vence em 20 dias/.test(fz)&&fz.includes('válido até '+br2(addDias(20))),fz);
await p.locator('.pk-resumo').first().scrollIntoViewIfNeeded();await p.screenshot({path:OUT+'/v45-painel-ficha.png'});
await p.evaluate(()=>document.documentElement.setAttribute('data-tema','escuro'));
ck('Tema escuro: quadro continua legível (texto claro)',await p.evaluate(()=>{const c=getComputedStyle(document.querySelector('.pk-num b')).color.match(/\d+/g).map(Number);return c[0]+c[1]+c[2]>400}));
await c.close();

// ---------- Área do Paciente ----------
const inv=await api('/api/admin/convite',{paciente_id:A});const tok=inv.j.url.split('ativar=')[1];
const act=await api('/api/paciente/ativar',{token:tok,senha:'SenhaTeste#2026x'});PC=(act.c||'').match(/__Host-yp=[a-f0-9]{64}/)?.[0]||'';
ck('(preparo) paciente entrou',!!PC);
({c,p}=await pagina({width:390,height:844}));
await p.goto('http://localhost:8846/paciente');await p.waitForSelector('.pk-home',{timeout:10000});
const hm=await p.locator('.pk-home').innerText();
ck('Início da paciente: "Meu pacote" com "Faltam 3 sessões"',/Faltam 3 sessões/.test(hm)&&/1 já agendada/.test(hm),hm);
ck('Início da paciente: "Vence em 20 dias" e a data',/Vence em 20 dias/.test(hm)&&hm.includes(br2(addDias(20))),hm);
ck('Início da paciente: botão para agendar a próxima sessão',await p.locator('.pk-home').getByRole('button',{name:'Agendar próxima sessão'}).count()===1);
await p.locator('.pk-home').scrollIntoViewIfNeeded();await p.screenshot({path:OUT+'/v45-paciente-inicio.png'});
await p.click('.nav button[data-page=packages]');await p.waitForSelector('#page-packages .pk-resumo');
const pg=await p.locator('#page-packages .pk-item').first().innerText();
ck('Meus pacotes: mesmo quadro (faltam e vence)',/Faltam 3 sessões/.test(pg)&&/Vence em 20 dias/.test(pg),pg);
await p.locator('#page-packages .pk-resumo').scrollIntoViewIfNeeded();await p.screenshot({path:OUT+'/v45-paciente-pacotes.png'});
ck('Celular: nada passa da largura',await p.evaluate(()=>document.documentElement.scrollWidth)<=390);
await c.close();
// pacote vencido
db.raw.prepare('UPDATE pacotes SET vence=?,status=? WHERE id=?').run(addDias(-2),'vencido',K1);
({c,p}=await pagina({width:390,height:844}));await p.goto('http://localhost:8846/paciente');await p.waitForSelector('.pk-home',{timeout:10000});
const hv=await p.locator('.pk-home').innerText();
ck('Pacote vencido: mostra "Venceu" e a data, em vermelho',/Venceu/.test(hv)&&hv.includes(br2(addDias(-2)))&&await p.locator('.pk-home .pk-num.err').count()===1,hv);
await c.close();

ck('nenhum erro de JavaScript',errs.length===0,errs.join(' | '));
await br.close();srv.close();console.log('\n'+ok+' passaram; '+bad+' falharam.');process.exit(bad?1:0);
