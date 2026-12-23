// Teste ponta a ponta no navegador real (Chromium) contra o Worker + D1 simulado. Dados fictícios.
// V64: dois botões explícitos — Agendar atendimento (futuro) e Registrar atendimento realizado (passado). Uso: node testes/e2e-v64.mjs [pasta-prints]
import { makeD1 } from './d1shim.mjs';
import fs from 'node:fs';import http from 'node:http';import path from 'node:path';import { createRequire } from 'node:module';
const require=createRequire(import.meta.url);const { chromium }=require('playwright');
const ROOT=new URL('../',import.meta.url).pathname,TMP=fs.mkdtempSync('/tmp/yasmim-v64-');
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
  if(q.headers.origin)h.set('origin','http://localhost:8864');
  const r=await worker.fetch(new Request('http://localhost:8864'+q.url,{method:q.method,headers:h,body:['GET','HEAD'].includes(q.method)?undefined:Buffer.concat(ch)}),env,{waitUntil(){}});
  const hd={};r.headers.forEach((v,k)=>{hd[k]=v});s.writeHead(r.status,hd);s.end(Buffer.from(await r.arrayBuffer()))}).listen(8864);
let ok=0,bad=0;const ck=(n,v,x='')=>{console.log((v?'OK    ':'FALHA ')+n+(v?'':'  '+x));v?ok++:bad++};
const br=await chromium.launch();const errs=[];
async function api(p,body){const h={'content-type':'application/json',origin:'http://localhost:8864','sec-fetch-site':'same-origin'};const r=await fetch('http://localhost:8864'+p,{method:body?'POST':'GET',headers:h,body:body?JSON.stringify(body):undefined});let j={};try{j=await r.json()}catch{};return {s:r.status,j,c:r.headers.get('set-cookie')}}
async function pagina(vp){const c=await br.newContext({viewport:vp,locale:'pt-BR',timezoneId:'America/Recife',deviceScaleFactor:2});const p=await c.newPage();p.on('pageerror',e=>errs.push(e.message));return {c,p}}
await api('/api/public');
await api('/api/admin/paciente',{nome:'Lucas Exemplo',whatsapp:'5581988887777',bairro:'Várzea',endereco:'Rua C, 3'});
const pid=db.raw.prepare("SELECT id FROM pacientes WHERE nome='Lucas Exemplo'").get().id;
const addD=n=>new Date(Date.now()+n*864e5-3*36e5).toISOString().slice(0,10);const D3=addD(3),ONTEM=addD(-1);
db.raw.prepare('INSERT OR IGNORE INTO horarios(dia,hora,criado) VALUES(?,?,?)').run(D3,'10:00',Date.now());
db.raw.prepare('INSERT OR IGNORE INTO horarios(dia,hora,criado) VALUES(?,?,?)').run(D3,'15:00',Date.now());
const {c,p}=await pagina({width:1280,height:900});
await p.goto('http://localhost:8864/admin');await p.waitForSelector('#app:not([hidden])');
async function abreFicha(){await p.click('[data-t=c]');await p.locator('.pt-item',{hasText:'Lucas Exemplo'}).first().click();await p.waitForSelector('.pt-ficha h2');}
await abreFicha();
ck('ficha tem os dois botões com nomes claros',await p.getByRole('button',{name:'Agendar atendimento',exact:true}).isVisible()&&await p.getByRole('button',{name:'Registrar atendimento realizado',exact:true}).isVisible());
// registrar realizado não aceita data futura
await p.getByRole('button',{name:'Registrar atendimento realizado',exact:true}).click();let m=p.locator('.mdl-box');await m.waitFor();
ck('a janela de registro explica que é para o que JÁ ACONTECEU',/JÁ ACONTECEU/.test(await m.innerText())&&(await m.locator('input[type=date]').getAttribute('max'))!==null);
await m.locator('input[type=date]').fill(D3);await m.getByRole('button',{name:'Registrar',exact:true}).click();await p.waitForTimeout(400);
ck('data futura no registro de realizado é recusada (orienta usar Agendar)',await m.isVisible()&&db.raw.prepare('SELECT COUNT(*) n FROM sessoes').get().n===0&&/use Agendar atendimento/.test(await p.locator('.yt-pilha').last().innerText()));
await m.getByRole('button',{name:'Cancelar'}).click();
// agendar
await p.getByRole('button',{name:'Agendar atendimento',exact:true}).click();m=p.locator('.mdl-box');await m.waitFor();
ck('a janela de agendar explica que é para o que AINDA VAI ACONTECER',/AINDA VAI ACONTECER/.test(await m.innerText())&&(await m.locator('input[type=date]').getAttribute('min'))!==null);
await m.locator('input[type=date]').fill(D3);await m.locator('input[type=time]').fill('10:00');
await m.getByText('Tem deslocamento').click();await m.locator('input[placeholder="A combinar"]').fill('20');
ck('mostra a cobrança única: sessão + deslocamento',/R\$\s70,00 \(sessão R\$\s50,00 \+ deslocamento R\$\s20,00/.test(await m.innerText()),await m.innerText());
await m.screenshot({path:OUT+'/v64-agendar.png'});
await m.getByRole('button',{name:'Agendar',exact:true}).click();await p.waitForSelector('.mdl-box',{state:'detached'});
const L=db.raw.prepare('SELECT * FROM leads WHERE paciente_id=?').get(pid);
ck('vira atendimento Agendado no dia e hora, origem Painel',L&&L.status==='Agendado'&&L.hdia===D3&&L.hhora==='10:00'&&L.origem==='Painel'&&L.deslocamento===20,JSON.stringify(L));
const LC=db.raw.prepare("SELECT referencia,valor,status FROM lancamentos WHERE paciente_id=? ORDER BY id").all(pid);
ck('Financeiro: cobrança da sessão (R$ 50) e do deslocamento (R$ 20) do mesmo atendimento',LC.some(x=>x.referencia==='lead:'+L.id&&x.valor===50)&&LC.some(x=>x.referencia==='desl:'+L.id&&x.valor===20),JSON.stringify(LC));
ck('não entra no histórico como realizado',db.raw.prepare('SELECT COUNT(*) n FROM sessoes WHERE paciente_id=?').get(pid).n===0);
const ag=(await api('/api/agenda?mes='+D3.slice(0,7))).j;
ck('o horário some da agenda do site (ninguém marca em cima)',!(ag.dias[D3]||[]).includes('10:00')&&(ag.dias[D3]||[]).includes('15:00'),JSON.stringify(ag.dias[D3]));
await p.click('[data-t=p]');await p.waitForTimeout(500);
ck('aparece em Próximos atendimentos no Início',/Lucas Exemplo/.test(await p.locator('.k.prox').innerText()));
// mesmo horário de novo → recusado
await abreFicha();await p.getByRole('button',{name:'Agendar atendimento',exact:true}).click();m=p.locator('.mdl-box');await m.waitFor();
await m.locator('input[type=date]').fill(D3);await m.locator('input[type=time]').fill('10:30');await m.getByRole('button',{name:'Agendar',exact:true}).click();await p.waitForTimeout(600);
ck('horário que encosta em outro atendimento é recusado com aviso claro',await m.isVisible()&&/Já existe um atendimento nesse horário/.test(await p.locator('.yt-pilha').last().innerText())&&db.raw.prepare('SELECT COUNT(*) n FROM leads').get().n===1);
await m.getByRole('button',{name:'Cancelar'}).click();
ck('data no passado é recusada no servidor',(await api('/api/admin/agendar',{paciente_id:pid,data:ONTEM,hora:'10:00',servico:'Massagem relaxante + Ventosaterapia'})).j.erro==='data_no_passado');
// Área do Paciente
{const inv=await api('/api/admin/convite',{paciente_id:pid});const at=await api('/api/paciente/ativar',{token:inv.j.url.split('ativar=')[1],senha:'SenhaLucas#2026'});PC=(at.c||'').split(';')[0];
const {c:c3,p:pp}=await pagina({width:390,height:844});await pp.goto('http://localhost:8864/paciente');await pp.waitForSelector('[data-page=finance]',{timeout:10000});
const tx=await pp.locator('body').innerText();
ck('paciente vê o atendimento como agendado/confirmado, não como realizado',/Agendamento confirmado/.test(tx)&&!/Realizado/.test(tx),tx.slice(0,600));
await pp.click('[data-page=finance]');await pp.waitForTimeout(400);
ck('paciente paga sessão + deslocamento num Pix só (R$ 70)',/Total a pagar: R\$\s70,00/.test(await pp.locator('#page-finance').innerText()));
await pp.screenshot({path:OUT+'/v64-paciente.png'});await c3.close();PC='';}
// concluir → realizado
const r=await api('/api/admin/lead',{id:L.id,status:'Concluído',agendado:'',notas:''});
const S=db.raw.prepare('SELECT * FROM sessoes WHERE paciente_id=?').all(pid);
ck('ao marcar Concluído, entra no histórico como realizado (uma vez)',r.s===200&&S.length===1&&S[0].lead_id===L.id&&S[0].data===D3,JSON.stringify(S));
// pacote
await api('/api/admin/pacote',{paciente_id:pid,nome:'Pacote 4 sessões',total:4,valor:160,servico:'Massagem relaxante + Ventosaterapia'});
const plc=db.raw.prepare("SELECT id FROM lancamentos WHERE tipo='pacote' AND paciente_id=?").get(pid);await api('/api/admin/lancamento',{id:plc.id,status:'pago',forma_pagamento:'Pix'});
await p.reload();await p.waitForSelector('#app:not([hidden])');await abreFicha();await p.locator('.pt-ficha button,.pt-ficha [role=tab]',{hasText:/^Pacotes/}).first().click();
const bs=p.getByRole('button',{name:'Agendar sessão'}).first();await bs.waitFor({timeout:8000});
ck('o pacote tem "Agendar sessão" e "Registrar sessão realizada"',await bs.isVisible()&&await p.getByRole('button',{name:'Registrar sessão realizada'}).first().isVisible());
await bs.click();m=p.locator('.mdl-box');await m.waitFor();await m.locator('input[type=date]').fill(D3);await m.locator('input[type=time]').fill('15:00');
await m.getByRole('button',{name:'Agendar',exact:true}).click();await p.waitForSelector('.mdl-box',{state:'detached'});
const L2=db.raw.prepare('SELECT * FROM leads WHERE paciente_id=? ORDER BY id DESC').get(pid);
ck('sessão do pacote agendada: sem cobrança da sessão, reserva o saldo',L2.status==='Agendado'&&L2.pacote_id&&L2.valor===0&&!db.raw.prepare("SELECT id FROM lancamentos WHERE referencia=? AND valor>0").get('lead:'+L2.id));
ck('nenhum erro de JavaScript no painel',errs.length===0,errs.join(' | '));
await c.close();await br.close();srv.close();console.log('\n'+ok+' passaram; '+bad+' falharam.');process.exit(bad?1:0);
