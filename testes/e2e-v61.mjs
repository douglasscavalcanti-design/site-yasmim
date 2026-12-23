// Teste ponta a ponta no navegador real (Chromium) contra o Worker + D1 simulado. Dados fictícios.
// V61: avisos no celular da Yasmim (botão no Início, ativar/desativar, iPhone). Uso: node testes/e2e-v61.mjs [pasta-prints]
import { makeD1 } from './d1shim.mjs';
import fs from 'node:fs';import http from 'node:http';import path from 'node:path';import { createRequire } from 'node:module';
const require=createRequire(import.meta.url);const { chromium }=require('playwright');
const ROOT=new URL('../',import.meta.url).pathname,TMP=fs.mkdtempSync('/tmp/yasmim-v61-');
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
  if(q.headers.origin)h.set('origin','http://localhost:8861');
  const r=await worker.fetch(new Request('http://localhost:8861'+q.url,{method:q.method,headers:h,body:['GET','HEAD'].includes(q.method)?undefined:Buffer.concat(ch)}),env,{waitUntil(){}});
  const hd={};r.headers.forEach((v,k)=>{hd[k]=v});s.writeHead(r.status,hd);s.end(Buffer.from(await r.arrayBuffer()))}).listen(8861);
let ok=0,bad=0;const ck=(n,v,x='')=>{console.log((v?'OK    ':'FALHA ')+n+(v?'':'  '+x));v?ok++:bad++};
const br=await chromium.launch();const errs=[];
async function api(p,body){const h={'content-type':'application/json',origin:'http://localhost:8861','sec-fetch-site':'same-origin'};const r=await fetch('http://localhost:8861'+p,{method:body?'POST':'GET',headers:h,body:body?JSON.stringify(body):undefined});let j={};try{j=await r.json()}catch{};return {s:r.status,j,c:r.headers.get('set-cookie')}}
async function pagina(vp){const c=await br.newContext({viewport:vp,locale:'pt-BR',timezoneId:'America/Recife',deviceScaleFactor:2});const p=await c.newPage();p.on('pageerror',e=>errs.push(e.message));return {c,p}}
await api('/api/public');
// O Chromium de teste não tem serviço de push nem pergunta de permissão: simulamos só a assinatura e o "Permitir" do navegador (o resto é o código real).
const FALSO=()=>{const mk=()=>({endpoint:'https://fcm.googleapis.com/fcm/send/e2eYasmim',unsubscribe:async()=>{localStorage.removeItem('fakesub');return true}});
  Object.defineProperty(Notification,'permission',{get:()=>'granted'});Notification.requestPermission=async()=>'granted';
  PushManager.prototype.getSubscription=async function(){return localStorage.getItem('fakesub')?mk():null};PushManager.prototype.subscribe=async function(o){if(!o||!o.applicationServerKey||o.applicationServerKey.length!==65)throw new Error('chave');localStorage.setItem('fakesub','1');return mk()};};
const {c,p}=await pagina({width:390,height:844});
await c.grantPermissions(['notifications'],{origin:'http://localhost:8861'});await c.addInitScript(FALSO);
await p.goto('http://localhost:8861/admin');await p.waitForSelector('#app:not([hidden])');
const dq=p.locator('.av-cel',{hasText:'Receba os pedidos'});await dq.waitFor({timeout:10000});
ck('V64: Início mostra o destaque "Receba os pedidos no celular" com "Ativar avisos"',/Receba os pedidos no celular/.test(await dq.innerText())&&await dq.getByRole('button',{name:'Ativar avisos'}).isVisible());
await dq.screenshot({path:OUT+'/v64-destaque.png'});
const bt=p.getByRole('button',{name:'Avisos no celular'});await bt.waitFor({timeout:10000});
ck('Início tem o botão "Avisos no celular" junto de "Próximos atendimentos"',await bt.isVisible());
await bt.click();const mdl=p.locator('.mdl-box');await mdl.waitFor();
const at=mdl.getByRole('button',{name:'Ativar neste celular'});await at.waitFor({timeout:10000});
ck('a janela explica o que chega (pedido, comprovante, mensagem, lista de espera)',/pedido novo/.test(await mdl.innerText())&&/comprovante/.test(await mdl.innerText())&&/lista de espera/.test(await mdl.innerText()));
await mdl.screenshot({path:OUT+'/v61-antes.png'});
await at.click();
await mdl.getByRole('button',{name:'Desativar neste celular'}).waitFor({timeout:10000});
ck('ativar guarda este celular no servidor',db.raw.prepare("SELECT COUNT(*) n FROM admin_push WHERE endpoint LIKE '%e2eYasmim'").get().n===1);
ck('mostra que está ativado e que o aviso traz só um resumo',/Ativado neste aparelho/.test(await mdl.innerText())&&/só um resumo/.test(await mdl.innerText()));
ck('o arquivo de avisos do painel (sw-admin.js) instala no escopo /admin',await p.evaluate(async()=>{const r=await navigator.serviceWorker.getRegistration('/admin');return !!r&&/sw-admin\.js$/.test((r.active||r.waiting||r.installing).scriptURL)}));
await mdl.screenshot({path:OUT+'/v61-ativado.png'});
await mdl.getByRole('button',{name:'Fechar'}).last().click();await p.reload();await p.waitForSelector('#app:not([hidden])');await p.waitForTimeout(800);
ck('V64: com o celular ativado, o destaque some',!(await p.locator('.av-cel',{hasText:'Receba os pedidos'}).isVisible()));
await p.getByRole('button',{name:'Avisos no celular'}).click();await mdl.waitFor();await mdl.getByRole('button',{name:'Desativar neste celular'}).click();await mdl.getByRole('button',{name:'Ativar neste celular'}).waitFor({timeout:10000});
ck('desativar tira este celular do servidor',db.raw.prepare('SELECT COUNT(*) n FROM admin_push').get().n===0);
const mf=await p.evaluate(async()=>{const l=document.querySelector('link[rel=manifest]');if(!l)return null;const r=await fetch(l.href);return {st:r.status,j:await r.json().catch(()=>null)}});
ck('painel tem cartão de aplicativo próprio (iPhone precisa para avisos): abre no /admin, em tela cheia',mf&&mf.st===200&&mf.j&&mf.j.start_url==='/admin'&&mf.j.scope==='/admin'&&mf.j.display==='standalone',JSON.stringify(mf));
await c.close();
// iPhone fora da Tela de Início: o Safari não oferece notificações → passo a passo
const ip=await br.newContext({viewport:{width:390,height:844},locale:'pt-BR',userAgent:'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1',deviceScaleFactor:2});
await ip.addInitScript(()=>{delete window.PushManager});const q=await ip.newPage();q.on('pageerror',e=>errs.push(e.message));
await q.goto('http://localhost:8861/admin');await q.waitForSelector('#app:not([hidden])');
await q.getByRole('button',{name:'Avisos no celular'}).click();const m2=q.locator('.mdl-box');await m2.waitFor();
await q.waitForFunction(()=>/Tela de Início/.test(document.querySelector('.mdl-box').innerText));
ck('no iPhone, explica "Adicionar à Tela de Início"',/Compartilhar/.test(await m2.innerText())&&/Adicionar à Tela de Início/.test(await m2.innerText()));
await m2.screenshot({path:OUT+'/v61-iphone.png'});
await ip.close();
ck('nenhum erro de JavaScript no painel',errs.length===0,errs.join(' | '));
await br.close();srv.close();console.log('\n'+ok+' passaram; '+bad+' falharam.');process.exit(bad?1:0);
