// V31: no navegador, a Yasmim baixa a cópia de segurança e os comprovantes do mês pelo painel (dados fictícios).
// Uso: node testes/e2e-copia.mjs [pasta-de-capturas]
import { makeD1 } from './d1shim.mjs';
import fs from 'node:fs';import http from 'node:http';import path from 'node:path';import { createRequire } from 'node:module';
const require=createRequire(import.meta.url);const { chromium }=require('playwright');
const ROOT=new URL('../',import.meta.url).pathname,TMP=fs.mkdtempSync('/tmp/yasmim-e2e-copia-');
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
await realFetch('http://localhost:8797/api/public');
let ok=0,bad=0;const ck=(n,v,x='')=>{console.log((v?'OK    ':'FALHA ')+n+(v?'':'  '+x));v?ok++:bad++};
const br=await chromium.launch();
const B='http://localhost:8797';
const api=async(u,b)=>{const r=await realFetch(B+u,{method:b?'POST':'GET',headers:{'content-type':'application/json',origin:B,...(u.startsWith('/api/admin/')?{cookie:ADM}:{})},body:b?JSON.stringify(b):undefined});return {status:r.status,json:await r.json().catch(()=>({})),headers:r.headers}};
const q1=(sql,...a)=>db.raw.prepare(sql).get(...a);
const PNG=Buffer.from('89504E470D0A1A0A0000000D49484452000000010000000108060000001F15C4890000000A49444154789C63000100000500010D0A2DB40000000049454E44AE426082','hex');
const pid=(await api('/api/admin/paciente',{nome:'Paciente Cópia E2E',whatsapp:'5581966660001'})).json.id;
const lid=(await api('/api/admin/lancamento',{criar:1,paciente_id:pid,descricao:'Sessão',tipo:'avulso',valor:60,sessoes:1})).json.id||q1('SELECT id FROM lancamentos ORDER BY id DESC LIMIT 1').id;
db.raw.prepare("INSERT INTO comprovantes(lancamento_id,paciente_id,nome,mime,tamanho,arquivo,arquivo_b64,enviado_por,criado) VALUES(?,?,?,?,?,X'',?,?,?)").run(lid,pid,'pix.png','image/png',PNG.length,PNG.toString('base64'),'paciente',Date.now());
for(const [nome,vp,mob] of [['computador',{width:1366,height:900},false],['celular',{width:390,height:844},true]]){
  const c=await br.newContext({viewport:vp,deviceScaleFactor:1,isMobile:mob,hasTouch:mob,locale:'pt-BR',timezoneId:'America/Recife',acceptDownloads:true});const a=await c.newPage();const errs=[];a.on('pageerror',e=>errs.push(String(e)));
  await a.goto(B+'/admin');await a.waitForSelector('#app:not([hidden])');
  if(mob){const m=a.locator('button.menu, #menu, [aria-label*="menu" i]').first();if(await m.isVisible().catch(()=>false))await m.click()}
  await a.click('[data-t=f]');const bt=a.locator('button',{hasText:'Cópia de segurança'}).first();await bt.waitFor();
  ck(nome+': botão mostra alerta quando nunca houve cópia',/⚠/.test(await bt.textContent()));
  await bt.click();await a.waitForSelector('.mdl .copia-sit p');await a.waitForFunction(()=>!/Consultando/.test(document.querySelector('.copia-sit').textContent));
  const sit=await a.locator('.copia-sit').textContent();ck(nome+': mostra onde ficam os comprovantes e o tamanho',/dentro do banco de dados/.test(sit)&&/1 comprovante\)/.test(sit),sit);
  await a.screenshot({path:OUT+'/copia-'+nome+'.png'});
  const [dl]=await Promise.all([a.waitForEvent('download'),a.click('text=Baixar cópia dos dados')]);const f=await dl.path(),j=JSON.parse(fs.readFileSync(f,'utf8'));
  ck(nome+': arquivo da cópia baixado com nome e dados certos',/^copia-yasmim-\d{4}-\d\d-\d\d\.json$/.test(dl.suggestedFilename())&&j.tipo==='copia-yasmim'&&j.tabelas.pacientes.some(p=>p.nome==='Paciente Cópia E2E')&&!j.tabelas.portal_contas,dl.suggestedFilename());
  await a.waitForFunction(()=>/\(hoje\)/.test(document.querySelector('.copia-ult').textContent));ck(nome+': mostra "Última cópia: … (hoje)"',true);
  const [d2]=await Promise.all([a.waitForEvent('download'),a.click('text=Baixar comprovantes do mês')]);const j2=JSON.parse(fs.readFileSync(await d2.path(),'utf8'));
  ck(nome+': comprovantes do mês baixados e idênticos',j2.arquivos.length===1&&Buffer.from(j2.arquivos[0].dados,'base64').equals(PNG),j2.arquivos.length);
  await a.screenshot({path:OUT+'/copia-'+nome+'-depois.png'});
  await a.click('.mdl-ac button:has-text("Fechar")');await a.click('[data-t=s]');await a.click('[data-t=f]');
  ck(nome+': depois da cópia, o botão perde o alerta',!/⚠/.test(await a.locator('button',{hasText:'Cópia de segurança'}).first().textContent()));
  ck(nome+': sem erros de JavaScript',errs.length===0,errs.join(' | '));
  db.raw.prepare("DELETE FROM config WHERE k='copia_ultima'").run();await c.close()}
await br.close();srv.close();console.log(`\n${ok} passaram; ${bad} falharam. Capturas em ${OUT}`);process.exit(bad?1:0);
