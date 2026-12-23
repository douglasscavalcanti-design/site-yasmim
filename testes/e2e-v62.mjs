// Teste ponta a ponta no navegador real (Chromium) contra o Worker + D1 simulado. Dados fictícios.
// V62: Novo lançamento com opções combinadas (sessão + deslocamento + outro) numa cobrança só. Uso: node testes/e2e-v62.mjs [pasta-prints]
import { makeD1 } from './d1shim.mjs';
import fs from 'node:fs';import http from 'node:http';import path from 'node:path';import { createRequire } from 'node:module';
const require=createRequire(import.meta.url);const { chromium }=require('playwright');
const ROOT=new URL('../',import.meta.url).pathname,TMP=fs.mkdtempSync('/tmp/yasmim-v62-');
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
  if(q.headers.origin)h.set('origin','http://localhost:8862');
  const r=await worker.fetch(new Request('http://localhost:8862'+q.url,{method:q.method,headers:h,body:['GET','HEAD'].includes(q.method)?undefined:Buffer.concat(ch)}),env,{waitUntil(){}});
  const hd={};r.headers.forEach((v,k)=>{hd[k]=v});s.writeHead(r.status,hd);s.end(Buffer.from(await r.arrayBuffer()))}).listen(8862);
let ok=0,bad=0;const ck=(n,v,x='')=>{console.log((v?'OK    ':'FALHA ')+n+(v?'':'  '+x));v?ok++:bad++};
const br=await chromium.launch();const errs=[];
async function api(p,body){const h={'content-type':'application/json',origin:'http://localhost:8862','sec-fetch-site':'same-origin'};const r=await fetch('http://localhost:8862'+p,{method:body?'POST':'GET',headers:h,body:body?JSON.stringify(body):undefined});let j={};try{j=await r.json()}catch{};return {s:r.status,j,c:r.headers.get('set-cookie')}}
async function pagina(vp){const c=await br.newContext({viewport:vp,locale:'pt-BR',timezoneId:'America/Recife',deviceScaleFactor:2});const p=await c.newPage();p.on('pageerror',e=>errs.push(e.message));return {c,p}}
await api('/api/public');
const P=(await api('/api/admin/paciente',{nome:'Lucas Exemplo',whatsapp:'5581988887777'})).j||{};
const pid=db.raw.prepare("SELECT id FROM pacientes WHERE nome='Lucas Exemplo'").get().id;
const {c,p}=await pagina({width:1280,height:900});
await p.goto('http://localhost:8862/admin');await p.waitForSelector('#app:not([hidden])');
async function abre(){await p.click('[data-t=f]');await p.getByRole('button',{name:'+ Novo lançamento'}).click();const m=p.locator('.mdl-box');await m.waitFor();await m.locator('select').first().selectOption(String(pid));return m}
let m=await abre();
ck('a janela explica que dá para marcar mais de um',/Pode marcar mais de um/.test(await m.innerText()));
const tot=()=>m.locator('input[type=number]').last().inputValue(),dsc=()=>m.locator('input.lc-desc').inputValue();
await m.locator('input[type=number]').last().fill('45');
await m.getByRole('button',{name:/Deslocamento/}).click();
ck('sessão + deslocamento: as duas opções ficam marcadas',(await m.locator('.opc-b.on').count())===2);
ck('o valor da sessão já digitado (R$ 45) acompanha',(await m.locator('.cmb-l:not([hidden]) input[type=number]').first().inputValue())==='45');
ck('o total fica bloqueado e pede o deslocamento',await m.locator('input[type=number]').last().evaluate(x=>x.readOnly)&&/Preencha o valor de cada parte/.test(await m.innerText()));
await m.locator('.cmb-l:not([hidden]) input[type=number]').nth(1).fill('20');
ck('total soma sozinho: 45 + 20 = 65',(await tot())==='65',await tot());
ck('descrição mostra cada parte com o valor',(await dsc())==='Sessão – Relaxamento Terapêutico (R$ 45,00) + Deslocamento (R$ 20,00)',await dsc());
ck('avisa que é uma única cobrança Pix',/uma única cobrança Pix de R\$\s65,00/.test(await m.innerText()));
await m.screenshot({path:OUT+'/v62-combinado.png'});
await m.getByRole('button',{name:'Salvar lançamento'}).click();await p.waitForSelector('.mdl-box',{state:'detached'});
let L=db.raw.prepare('SELECT * FROM lancamentos WHERE paciente_id=? ORDER BY id DESC').all(pid);
ck('salva UM lançamento de R$ 65 (uma transação para o paciente)',L.length===1&&L[0].valor===65&&L[0].status==='pendente'&&L[0].sessoes===1&&L[0].servico==='Relaxamento Terapêutico'||L.length===1&&L[0].valor===65&&L[0].status==='pendente'&&L[0].sessoes===1&&/Relax|Massagem/.test(L[0].servico),JSON.stringify(L));
// três partes, validação e desmarcar
m=await abre();
await m.getByRole('button',{name:/Deslocamento/}).click();await m.getByRole('button',{name:/Outro valor/}).click();
ck('três partes marcadas',(await m.locator('.opc-b.on').count())===3);
await m.getByRole('button',{name:'Salvar lançamento'}).click();await p.waitForTimeout(300);
ck('sem o valor do deslocamento não salva',await m.isVisible()&&db.raw.prepare('SELECT COUNT(*) n FROM lancamentos WHERE paciente_id=?').get(pid).n===1);
const ins=m.locator('.cmb-l:not([hidden]) input');
await ins.nth(1).fill('15');await ins.nth(2).fill('Óleo essencial');await ins.nth(3).fill('10');
ck('total: 50 + 15 + 10 = 75',(await tot())==='75',await tot());
await m.getByRole('button',{name:/Relaxamento/}).click();
ck('desmarcar a sessão: fica deslocamento + outro = 25',(await tot())==='25'&&(await dsc())==='Deslocamento (R$ 15,00) + Óleo essencial (R$ 10,00)',(await tot())+' '+(await dsc()));
await m.getByRole('button',{name:'Salvar lançamento'}).click();await p.waitForSelector('.mdl-box',{state:'detached'});
L=db.raw.prepare('SELECT * FROM lancamentos WHERE paciente_id=? ORDER BY id DESC').all(pid);
ck('sem sessão: não conta sessão e fica como deslocamento',L[0].valor===25&&L[0].sessoes===0&&L[0].servico==='Deslocamento',JSON.stringify(L[0]));
// pacote continua sozinho
m=await abre();await m.getByRole('button',{name:/Deslocamento/}).click();await m.getByRole('button',{name:/Pacote de sessões/}).click();
ck('pacote é cobrado sozinho (desmarca o resto)',(await m.locator('.opc-b.on').count())===1&&await m.locator('.opc-pk').isVisible());
await m.getByRole('button',{name:'Cancelar'}).click();
const {c:c2,p:p2}=await pagina({width:390,height:844});
await p2.goto('http://localhost:8862/admin');await p2.waitForSelector('#app:not([hidden])');await p2.click('[data-t=f]').catch(()=>{});
const nb=p2.getByRole('button',{name:'+ Novo lançamento'});if(await nb.count()){await nb.first().click();const m2=p2.locator('.mdl-box');await m2.waitFor();await m2.getByRole('button',{name:/Deslocamento/}).click();await m2.locator('.cmb-l:not([hidden]) input[type=number]').nth(1).fill('20');await m2.screenshot({path:OUT+'/v62-celular.png'});
ck('no celular, as partes cabem na tela',await m2.evaluate(x=>x.scrollWidth<=x.clientWidth+1))}
await c2.close();
// Área do Paciente: atendimento + deslocamento do mesmo pedido = um cartão, um Pix
{const inv=await api('/api/admin/convite',{paciente_id:pid});const at=await api('/api/paciente/ativar',{token:inv.j.url.split('ativar=')[1],senha:'SenhaLucas#2026'});PC=(at.c||'').split(';')[0];
db.raw.prepare("UPDATE lancamentos SET status='cancelado' WHERE paciente_id=?").run(pid);
const d=new Date(Date.now()+3*864e5).toISOString().slice(0,10);
const lid=db.raw.prepare("INSERT INTO leads(criado,nome,whatsapp,endereco,bairro,servico,turno,status,paciente_id,valor,hdia,hhora,agendado) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?)").run(Date.now(),'Lucas Exemplo','5581988887777','Rua C, 3','Várzea','Massagem relaxante + Ventosaterapia','Manhã','Agendado',pid,50,d,'09:00',d+'T09:00').lastInsertRowid;
const iL=db.raw.prepare("INSERT INTO lancamentos(paciente_id,criado,descricao,tipo,valor,status,servico,sessoes,referencia,origem,atualizado) VALUES(?,?,?,?,?,?,?,?,?,?,?)");
iL.run(pid,Date.now(),'Relaxamento Terapêutico – '+d,'avulso',50,'pendente','Massagem relaxante + Ventosaterapia',1,'lead:'+lid,'admin',Date.now());
iL.run(pid,Date.now(),'Deslocamento','deslocamento',20,'pendente','Deslocamento',0,'desl:'+lid,'admin',Date.now());
const {c:c3,p:pp}=await pagina({width:390,height:844});
await pp.goto('http://localhost:8862/paciente');await pp.waitForSelector('[data-page=finance]',{timeout:10000});await pp.click('[data-page=finance]');
const gr=pp.locator('.fin-grupo');await gr.first().waitFor({timeout:10000});const gt=await gr.first().innerText();
ck('paciente vê UM cartão "Atendimento + deslocamento" com total de R$ 70,00',(await gr.count())===1&&/Atendimento \+ deslocamento/.test(gt)&&/Total a pagar: R\$\s70,00/.test(gt),gt);
ck('pede um único Pix e um comprovante para os dois',/Faça um único Pix de R\$\s70,00/.test(gt)&&/quita o atendimento e o deslocamento/.test(gt));
const soltas=await pp.locator('.fin-row:not(.fin-grupo)').allInnerTexts();ck('as duas cobranças não aparecem de novo separadas',!soltas.some(t=>/A pagar|Pendente|Pagar/i.test(t)&&/R\$\s(20|50),00/.test(t)),JSON.stringify(soltas));
await gr.first().screenshot({path:OUT+'/v62-paciente.png'});
const fc=await pp.locator('input[type=file]').count();
await pp.locator('.fin-grupo input[type=file]').setInputFiles({name:'pix.png',mimeType:'image/png',buffer:Buffer.from([137,80,78,71,13,10,26,10,0,0,0,13,73,72,68,82,0,0,0,1,0,0,0,1,8,6,0,0,0,31,21,196,137,0,0,0,13,73,68,65,84,120,156,99,248,15,0,0,1,1,1,0,24,221,141,176,0,0,0,0,73,69,78,68,174,66,96,130])});
await pp.waitForFunction(()=>/Comprovante enviado/.test(document.body.innerText),null,{timeout:10000}).catch(()=>{});
const st=db.raw.prepare("SELECT status FROM lancamentos WHERE referencia IN (?,?)").all('lead:'+lid,'desl:'+lid).map(x=>x.status);
ck('um comprovante quita os dois (ficam em conferência juntos)',st.length===2&&st.every(x=>x==='comprovante_enviado'),JSON.stringify(st));
await c3.close();PC='';}
ck('nenhum erro de JavaScript no painel',errs.length===0,errs.join(' | '));
await c.close();await br.close();srv.close();console.log('\n'+ok+' passaram; '+bad+' falharam.');process.exit(bad?1:0);
