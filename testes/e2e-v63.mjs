// Teste ponta a ponta no navegador real (Chromium) contra o Worker + D1 simulado. Dados fictícios.
// V63: Registrar atendimento com deslocamento, espelhado no Financeiro e na Área do Paciente. Uso: node testes/e2e-v63.mjs [pasta-prints]
import { makeD1 } from './d1shim.mjs';
import fs from 'node:fs';import http from 'node:http';import path from 'node:path';import { createRequire } from 'node:module';
const require=createRequire(import.meta.url);const { chromium }=require('playwright');
const ROOT=new URL('../',import.meta.url).pathname,TMP=fs.mkdtempSync('/tmp/yasmim-v63-');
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
  if(q.headers.origin)h.set('origin','http://localhost:8863');
  const r=await worker.fetch(new Request('http://localhost:8863'+q.url,{method:q.method,headers:h,body:['GET','HEAD'].includes(q.method)?undefined:Buffer.concat(ch)}),env,{waitUntil(){}});
  const hd={};r.headers.forEach((v,k)=>{hd[k]=v});s.writeHead(r.status,hd);s.end(Buffer.from(await r.arrayBuffer()))}).listen(8863);
let ok=0,bad=0;const ck=(n,v,x='')=>{console.log((v?'OK    ':'FALHA ')+n+(v?'':'  '+x));v?ok++:bad++};
const br=await chromium.launch();const errs=[];
async function api(p,body){const h={'content-type':'application/json',origin:'http://localhost:8863','sec-fetch-site':'same-origin'};const r=await fetch('http://localhost:8863'+p,{method:body?'POST':'GET',headers:h,body:body?JSON.stringify(body):undefined});let j={};try{j=await r.json()}catch{};return {s:r.status,j,c:r.headers.get('set-cookie')}}
async function pagina(vp){const c=await br.newContext({viewport:vp,locale:'pt-BR',timezoneId:'America/Recife',deviceScaleFactor:2});const p=await c.newPage();p.on('pageerror',e=>errs.push(e.message));return {c,p}}
await api('/api/public');
await api('/api/admin/paciente',{nome:'Lucas Exemplo',whatsapp:'5581988887777'});
const pid=db.raw.prepare("SELECT id FROM pacientes WHERE nome='Lucas Exemplo'").get().id;
const {c,p}=await pagina({width:1280,height:900});
await p.goto('http://localhost:8863/admin');await p.waitForSelector('#app:not([hidden])');
async function registrar(){await p.evaluate(id=>window.__ui&&window.__ui.ficha?window.__ui.ficha(id):null,pid);}
async function abreFicha(){await p.click('[data-t=c]');await p.locator('.pt-item',{hasText:'Lucas Exemplo'}).first().click();await p.waitForSelector('.pt-ficha h2');}
await abreFicha();
async function abreReg(){await p.getByRole('button',{name:/Registrar atendimento/}).first().click();const m=p.locator('.mdl-box',{hasText:'Registrar atendimento'});await m.waitFor();return m}
let m=await abreReg();
ck('o registro tem a caixinha "Teve deslocamento"',await m.getByText('Teve deslocamento').isVisible());
await m.locator('select').first().selectOption({index:0});
await m.getByText('Teve deslocamento').click();
const dl=m.locator('input[placeholder="A combinar"]');await dl.fill('20');
const v=await m.locator('input[type=number]').first().inputValue();
ck('mostra que vira uma cobrança só (sessão + deslocamento)',new RegExp('uma cobrança só de R\\$\\s'+(Number(v)+20)+',00').test(await m.innerText()),await m.innerText());
await m.screenshot({path:OUT+'/v63-registro.png'});
await m.getByRole('button',{name:'Registrar',exact:true}).click();await p.waitForSelector('.mdl-box',{state:'detached'});
let S=db.raw.prepare('SELECT * FROM sessoes WHERE paciente_id=?').all(pid),L=db.raw.prepare('SELECT * FROM lancamentos WHERE paciente_id=?').all(pid);
ck('atendimento guarda o deslocamento',S.length===1&&S[0].deslocamento===20);
ck('Financeiro recebe UMA cobrança com sessão + deslocamento',L.length===1&&L[0].valor===Number(v)+20&&/\+ Deslocamento \(R\$\s20,00\)/.test(L[0].descricao)&&L[0].status==='pendente',JSON.stringify(L));
await p.getByRole('tab',{name:/Histórico/}).first().click().catch(()=>p.getByText('Histórico',{exact:true}).first().click());await p.waitForFunction(()=>/deslocamento R\$\s20,00/.test(document.body.innerText),null,{timeout:8000}).catch(()=>{});
ck('a ficha mostra o deslocamento no atendimento',/deslocamento R\$\s20,00/.test(await p.locator('body').innerText()));
// pagar no Financeiro espelha no atendimento
await api('/api/admin/lancamento',{id:L[0].id,status:'pago',forma_pagamento:'Pix'});
ck('marcar pago no Financeiro deixa o atendimento pago',db.raw.prepare('SELECT pago FROM sessoes WHERE id=?').get(S[0].id).pago===1);
// pacote: a sessão é do pacote, o deslocamento vira cobrança
const pk=(await api('/api/admin/pacote',{paciente_id:pid,nome:'Pacote 4 sessões',total:4,valor:160,servico:'Massagem relaxante + Ventosaterapia'})).j;
const plc=db.raw.prepare("SELECT id FROM lancamentos WHERE tipo='pacote' AND paciente_id=?").get(pid);await api('/api/admin/lancamento',{id:plc.id,status:'pago',forma_pagamento:'Pix'});
await p.reload();await p.waitForSelector('#app:not([hidden])');await abreFicha();
m=await abreReg();
await m.locator('select').nth(1).selectOption({index:1});
ck('com pacote, o valor da sessão fica 0',(await m.locator('input[type=number]').first().inputValue())==='0');
await m.getByText('Teve deslocamento').click();await m.locator('input[placeholder="A combinar"]').fill('15');
ck('explica que o pacote cobre a sessão e só o deslocamento é cobrado',/O pacote cobre a sessão/.test(await m.innerText())&&/R\$\s15,00/.test(await m.innerText()));
await m.getByRole('button',{name:'Registrar',exact:true}).click();await p.waitForSelector('.mdl-box',{state:'detached'});
const ld=db.raw.prepare("SELECT * FROM lancamentos WHERE paciente_id=? AND tipo='deslocamento'").get(pid);
ck('Financeiro recebe a cobrança do deslocamento do atendimento do pacote (R$ 15)',ld&&ld.valor===15&&ld.status==='pendente'&&/atendimento do pacote/.test(ld.descricao),JSON.stringify(ld));
const s2=db.raw.prepare('SELECT * FROM sessoes WHERE paciente_id=? AND pacote_id IS NOT NULL').get(pid);
ck('o pacote consome a sessão normalmente',s2&&s2.deslocamento===15);
// excluir o atendimento tira a cobrança do Financeiro
await api('/api/admin/sessao',{id:s2.id,apagar:1});
ck('excluir o atendimento tira a cobrança do deslocamento',!db.raw.prepare("SELECT id FROM lancamentos WHERE tipo='deslocamento' AND paciente_id=?").get(pid));
// sem deslocamento: igual a antes
m=await abreReg();await m.getByRole('button',{name:'Registrar',exact:true}).click();await p.waitForSelector('.mdl-box',{state:'detached'});
const l3=db.raw.prepare("SELECT * FROM lancamentos WHERE paciente_id=? ORDER BY id DESC").get(pid);
ck('sem deslocamento, a cobrança é só a sessão (como antes)',l3&&!/Deslocamento/.test(l3.descricao)&&l3.sessoes===1);
// Financeiro → histórico de atendimentos (espelho)
await p.reload();await p.waitForSelector('#app:not([hidden])');
const antes=db.raw.prepare('SELECT COUNT(*) n FROM sessoes WHERE paciente_id=?').get(pid).n;
await p.click('[data-t=f]');await p.getByRole('button',{name:'+ Novo lançamento'}).click();m=p.locator('.mdl-box');await m.waitFor();
await m.locator('select').first().selectOption(String(pid));
ck('Novo lançamento de sessão vem com "Lançar também no histórico de atendimentos" marcado',await m.getByText('Lançar também no histórico de atendimentos').isVisible()&&await m.locator('.at-esp input[type=checkbox]').isChecked());
await m.getByRole('button',{name:/Deslocamento/}).click();await m.locator('.cmb-l:not([hidden]) input[type=number]').nth(1).fill('20');
await m.screenshot({path:OUT+'/v63-financeiro.png'});
await m.getByRole('button',{name:'Salvar lançamento'}).click();await p.waitForSelector('.mdl-box',{state:'detached'});
const sn=db.raw.prepare('SELECT * FROM sessoes WHERE paciente_id=? ORDER BY id DESC').get(pid),ln=db.raw.prepare('SELECT * FROM lancamentos WHERE paciente_id=? ORDER BY id DESC').get(pid);
ck('cobrança feita no Financeiro cria o atendimento no histórico (com o deslocamento)',db.raw.prepare('SELECT COUNT(*) n FROM sessoes WHERE paciente_id=?').get(pid).n===antes+1&&sn.valor===50&&sn.deslocamento===20&&sn.pacote_id===null,JSON.stringify(sn));
ck('atendimento e cobrança ficam ligados (uma cobrança de R$ 70)',ln.referencia==='sessao:'+sn.id&&ln.valor===70,JSON.stringify(ln));
await api('/api/admin/lancamento',{id:ln.id,status:'pago',forma_pagamento:'Pix'});
ck('receber no Financeiro marca o atendimento como pago',db.raw.prepare('SELECT pago FROM sessoes WHERE id=?').get(sn.id).pago===1);
// V67: cobrança já paga só sai com confirmação
const semConf=await api('/api/admin/sessao',{id:sn.id,apagar:1}).catch(e=>e);
ck('excluir atendimento com cobrança paga pede confirmação',!!db.raw.prepare('SELECT id FROM lancamentos WHERE id=?').get(ln.id));
await api('/api/admin/sessao',{id:sn.id,apagar:1,confirmar_pago:true});
ck('excluir o atendimento tira a cobrança ligada',!db.raw.prepare('SELECT id FROM lancamentos WHERE id=?').get(ln.id));
await p.click('[data-t=f]');await p.getByRole('button',{name:'+ Novo lançamento'}).click();m=p.locator('.mdl-box');await m.waitFor();
await m.getByRole('button',{name:/Outro valor/}).click();await m.getByRole('button',{name:/Relaxamento/}).click();
ck('cobrança que não é sessão não oferece o histórico',!(await m.locator('.at-esp').isVisible()));
await m.getByRole('button',{name:'Cancelar'}).click();
ck('nenhum erro de JavaScript no painel',errs.length===0,errs.join(' | '));
await c.close();await br.close();srv.close();console.log('\n'+ok+' passaram; '+bad+' falharam.');process.exit(bad?1:0);
