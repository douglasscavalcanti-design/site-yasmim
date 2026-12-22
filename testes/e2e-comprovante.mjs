// Teste ponta a ponta no navegador real (Chromium) contra o Worker + D1 simulado. Dados fictícios.
// Uso: node testes/e2e-local.mjs [pasta-de-capturas]
import { makeD1 } from './d1shim.mjs';
import fs from 'node:fs';import http from 'node:http';import path from 'node:path';import { createRequire } from 'node:module';
const require=createRequire(import.meta.url);const { chromium }=require('playwright');
const ROOT=new URL('../',import.meta.url).pathname,TMP=fs.mkdtempSync('/tmp/yasmim-comprov-');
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
const stub=`window.turnstile={render:function(){return 1},getResponse:function(){return 'tok'},reset:function(){}}`;
async function ctx(vp,mobile){const c=await br.newContext({viewport:vp,deviceScaleFactor:2,isMobile:!!mobile,hasTouch:!!mobile,locale:'pt-BR',timezoneId:'America/Recife'});await c.grantPermissions(['notifications'],{origin:'http://localhost:8797'}).catch(()=>{});await c.route('**/challenges.cloudflare.com/**',r=>r.fulfill({contentType:'text/javascript',body:stub}));await c.route(/fonts\.(googleapis|gstatic)\.com/,r=>r.abort());return c}
const B='http://localhost:8797';
// ===== Comprovante: foto/print grande do celular é reduzido e chega ao painel =====
// Uso: node testes/e2e-comprovante.mjs  (gera as imagens de teste sozinho)
const zlib=await import('node:zlib');
function pngRuido(w,h){const raw=Buffer.alloc((w*3+1)*h);let s=7;for(let i=0;i<raw.length;i++){s=(s*1103515245+12345)&0x7fffffff;raw[i]=(i%(w*3+1)===0)?0:(s>>16)&255}
 const crc=(b)=>{let c,t=[];for(let n=0;n<256;n++){c=n;for(let k=0;k<8;k++)c=c&1?0xedb88320^(c>>>1):c>>>1;t[n]=c>>>0}let x=0xffffffff;for(const v of b)x=t[(x^v)&255]^(x>>>8);return (x^0xffffffff)>>>0};
 const ch=(tp,d)=>{const l=Buffer.alloc(4);l.writeUInt32BE(d.length);const td=Buffer.concat([Buffer.from(tp),d]);const c=Buffer.alloc(4);c.writeUInt32BE(crc(td));return Buffer.concat([l,td,c])};
 const ih=Buffer.alloc(13);ih.writeUInt32BE(w,0);ih.writeUInt32BE(h,4);ih[8]=8;ih[9]=2;ih[10]=0;ih[11]=0;ih[12]=0;
 return Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),ch('IHDR',ih),ch('IDAT',zlib.deflateSync(raw,{level:1})),ch('IEND',Buffer.alloc(0))])}
const PRINT=pngRuido(1290,2796);
const api=(u,b)=>realFetch(B+u,{method:b?'POST':'GET',headers:{'content-type':'application/json',origin:B},body:b?JSON.stringify(b):undefined}).then(async r=>({status:r.status,json:await r.json().catch(()=>({})),headers:r.headers}));
const pac=await api('/api/admin/paciente',{nome:'Paciente Comprovante',whatsapp:'81999990021'});
const inv=await api('/api/admin/convite',{paciente_id:pac.json.id});
const at=await api('/api/paciente/ativar',{token:inv.json.url.split('ativar=')[1],senha:'SenhaComprov#2026'});
PC=(at.headers.get('set-cookie')||'').split(';')[0];
await api('/api/lead',{nome:'Paciente Comprovante',whatsapp:'81999990021',endereco:'Rua Exemplo, 9',bairro:'Casa Amarela',servico:'Massagem relaxante + Ventosaterapia',turno:'Tarde',consent:true,cf:'tok'});
const L=db.raw.prepare("SELECT id FROM leads WHERE whatsapp='81999990021'").get();
await api('/api/admin/lead',{id:L.id,status:'Agendado',agendado:addDias(4)+'T15:00',notas:'',deslocamento:''});
const lan=db.raw.prepare("SELECT id FROM lancamentos WHERE referencia=?").get('lead:'+L.id);
ck('cobrança de R$ 50 pronta para receber comprovante',!!lan);
const c=await ctx({width:390,height:844},true),pp=await c.newPage();const perr=[];pp.on('pageerror',e=>perr.push(String(e)));
await pp.goto(B+'/paciente');await pp.waitForSelector('[data-page=finance]',{timeout:8000});await pp.click('[data-page=finance]');await pp.waitForTimeout(300);
ck('print de tela de teste é maior que o limite ('+Math.round(PRINT.length/1024)+' KB)',PRINT.length>900000);
await pp.locator('#page-finance input[type=file]').first().setInputFiles({name:'Screenshot_pix.png',mimeType:'image/png',buffer:PRINT});
await pp.waitForFunction(()=>/Enviar outro comprovante|Não foi possível/.test(document.getElementById('page-finance').innerText),null,{timeout:15000}).catch(()=>{});
const txt=await pp.locator('#page-finance').innerText();
ck('celular: print grande é aceito e fica "Em conferência"',/Em conferência\s*R\$\s?50,00/.test(txt)&&/Enviar outro comprovante/.test(txt),txt.slice(0,900));
const z=db.raw.prepare('SELECT id,mime,tamanho,nome FROM comprovantes WHERE lancamento_id=?').get(lan.id);
ck('arquivo gravado reduzido, como JPG, abaixo de 900 KB',z&&z.mime==='image/jpeg'&&z.tamanho<=900000&&/\.jpg$/.test(z.nome),JSON.stringify(z));
ck('cobrança passa a "comprovante enviado"',db.raw.prepare('SELECT status FROM lancamentos WHERE id=?').get(lan.id).status==='comprovante_enviado');
// PDF grande demais: mensagem clara, nada enviado
await pp.locator('#page-finance input[type=file]').nth(0).setInputFiles({name:'extrato.pdf',mimeType:'application/pdf',buffer:Buffer.concat([Buffer.from('%PDF-1.4\n'),Buffer.alloc(950000,32)])}).catch(()=>{});
await pp.waitForTimeout(800);
ck('PDF acima de 900 KB: pede um print, sem erro técnico',/Envie um print/.test(await pp.locator('#page-finance').innerText()));
// painel: Yasmim abre o comprovante
PC='';
const r=await realFetch(B+'/api/admin/comprovante/'+z.id);const bytes=Buffer.from(await r.arrayBuffer());
ck('painel abre o comprovante (imagem JPG válida)',r.status===200&&/image\/jpeg/.test(r.headers.get('content-type'))&&bytes[0]===0xff&&bytes[1]===0xd8);
const pa=await (await ctx({width:1280,height:900})).newPage();pa.on('pageerror',e=>perr.push('admin: '+e));
await pa.goto(B+'/admin');await pa.waitForSelector('#app:not([hidden])');await pa.click('[data-t=s]');await pa.getByRole('tab',{name:/Confirmados/}).click();await pa.waitForSelector('.l.sol');
ck('painel: solicitação (aba Confirmados) mostra "Conferir comprovante"',(await pa.getByRole('button',{name:'Conferir comprovante'}).count())>=1);
ck('nenhum erro de JavaScript',!perr.length,perr.join(' | '));
await br.close();srv.close();
console.log('\n'+ok+' passaram; '+bad+' falharam.');process.exit(bad?1:0);
