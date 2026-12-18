// V33: no navegador, o paciente vê o Pix copia e cola com o valor certo e o QR code de cada pagamento (dados fictícios).
// Uso: node testes/e2e-pix.mjs [pasta-de-capturas]  (a leitura do QR usa o pacote jsqr, se estiver instalado; sem ele, essa checagem é pulada)
import { makeD1 } from './d1shim.mjs';
import fs from 'node:fs';import http from 'node:http';import path from 'node:path';import { createRequire } from 'node:module';
const require=createRequire(import.meta.url);const { chromium }=require('playwright');
const ROOT=new URL('../',import.meta.url).pathname,TMP=fs.mkdtempSync('/tmp/yasmim-e2e-pix-');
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
  if(q.headers.origin)h.set('origin','http://localhost:8795');
  const r=await worker.fetch(new Request('http://localhost:8795'+q.url,{method:q.method,headers:h,body:['GET','HEAD'].includes(q.method)?undefined:Buffer.concat(ch)}),env,{waitUntil(){}});
  const hd={};r.headers.forEach((v,k)=>{hd[k]=v});s.writeHead(r.status,hd);s.end(Buffer.from(await r.arrayBuffer()))}).listen(8795);
// o Worker valida a origem pelo host; usamos https simulado via cabeçalho x-forwarded? não: confiamos em origin==url.origin (http://localhost:8795)
const addDias=n=>new Date(Date.now()+n*86400000-3*3600e3).toISOString().slice(0,10);
await realFetch('http://localhost:8795/api/public');
const ins=db.raw.prepare('INSERT OR IGNORE INTO horarios(dia,hora,criado) VALUES(?,?,?)');
for(let n=2;n<=16;n++){const d=new Date(Date.now()+n*86400000-3*3600e3),w=d.getUTCDay();if(w===0)continue;for(const h of (w===6?['08:00','09:30']:['08:00','09:30','14:00','15:30','17:00','18:30']))ins.run(d.toISOString().slice(0,10),h,Date.now())}
let ok=0,bad=0;const ck=(n,v,x='')=>{console.log((v?'OK    ':'FALHA ')+n+(v?'':'  '+x));v?ok++:bad++};
const br=await chromium.launch();
const stub=`window.__tsTema={};window.turnstile={render:function(el,o){window.__tsTema[el.getAttribute('data-for')]=o.theme+'/'+el.style.colorScheme;return 1},getResponse:function(){return 'tok'},reset:function(){}}`;
async function ctx(vp,mobile){const c=await br.newContext({viewport:vp,deviceScaleFactor:2,isMobile:!!mobile,hasTouch:!!mobile,locale:'pt-BR',timezoneId:'America/Recife'});await c.grantPermissions(['notifications'],{origin:'http://localhost:8795'}).catch(()=>{});await c.route('**/challenges.cloudflare.com/**',r=>r.fulfill({contentType:'text/javascript',body:stub}));await c.route(/fonts\.(googleapis|gstatic)\.com/,r=>r.abort());return c}
const B='http://localhost:8795';
const VID=process.env.VIDEO?OUT+'/video':null;
const api=async(u,b)=>{const r=await realFetch(B+u,{method:b?'POST':'GET',headers:{'content-type':'application/json',origin:B,...(u.startsWith('/api/admin/')?{cookie:ADM}:{})},body:b?JSON.stringify(b):undefined});return {status:r.status,json:await r.json().catch(()=>({})),headers:r.headers}};
const q1=(sql,...a)=>db.raw.prepare(sql).get(...a);
let jsQR=null;try{jsQR=require('jsqr')}catch{try{jsQR=createRequire(process.env.JSQR_DIR?process.env.JSQR_DIR+'/x.js':import.meta.url)('jsqr')}catch{}}
// leitura independente do código Pix (TLV + CRC16-CCITT por tabela)
const T16=[...Array(256)].map((_,n)=>{let c=n<<8;for(let k=0;k<8;k++)c=c&0x8000?((c<<1)^0x1021)&0xffff:(c<<1)&0xffff;return c});
const crcT=s=>{let c=0xffff;for(const b of Buffer.from(s,'utf8'))c=((c<<8)&0xffff)^T16[((c>>8)^b)&0xff];return c.toString(16).toUpperCase().padStart(4,'0')};
const tlv=s=>{const o={};let i=0;while(i<s.length){const id=s.slice(i,i+2),n=Number(s.slice(i+2,i+4));o[id]=s.slice(i+4,i+4+n);i+=4+n}return o};
const PID=(await api('/api/admin/paciente',{nome:'Paciente Pix',whatsapp:'5581944440001'})).json.id;
const inv=await api('/api/admin/convite',{paciente_id:PID});const at=await api('/api/paciente/ativar',{token:inv.json.url.split('ativar=')[1],senha:'SenhaPix#2026xx'});PC=(at.headers.get('set-cookie')||'').split(';')[0];
const L1=(await api('/api/admin/lancamento',{criar:1,paciente_id:PID,descricao:'Sessão avulsa',tipo:'avulso',servico:'Liberação miofascial + Ventosaterapia',valor:80,sessoes:1})).json.id||q1('SELECT id FROM lancamentos ORDER BY id DESC LIMIT 1').id;
const L2=(await api('/api/admin/lancamento',{criar:1,paciente_id:PID,descricao:'Deslocamento',tipo:'avulso',valor:15.5,sessoes:0})).json.id||q1('SELECT id FROM lancamentos ORDER BY id DESC LIMIT 1').id;
db.raw.prepare("UPDATE lancamentos SET status='comprovante_enviado' WHERE id=?").run(L2);
for(const fase of ['sem-chave','com-chave'])for(const [nome,vp,mob] of [['computador',{width:1280,height:900},false],['celular',{width:390,height:844},true]]){
  if(fase==='com-chave'&&nome==='computador'){const r=await api('/api/admin/pix',{chave:'+5581999990000',nome:'Yasmim Araújo'});ck('chave Pix cadastrada pelo painel',r.status===200,JSON.stringify(r.json))}
  if(fase==='sem-chave'&&nome==='celular')continue;
  const c=await br.newContext({viewport:vp,deviceScaleFactor:1,isMobile:mob,hasTouch:mob,locale:'pt-BR',timezoneId:'America/Recife'});await c.grantPermissions(['clipboard-read','clipboard-write'],{origin:B}).catch(()=>{});
  const a=await c.newPage();const errs=[];a.on('pageerror',e=>errs.push(String(e)));
  await a.goto(B+'/paciente');await a.waitForSelector('[data-page=finance]');await a.click('[data-page=finance]');await a.waitForSelector('#page-finance .fin-row');
  if(fase==='sem-chave'){ck('sem chave Pix cadastrada, nada de código Pix (só o comprovante, como antes)',(await a.locator('.pix-pagar').count())===0&&(await a.locator('#page-finance button',{hasText:'Anexar comprovante'}).count())>=1);ck('sem erros de JavaScript (sem chave)',errs.length===0,errs.join('|'));await c.close();continue}
  const box=a.locator('.pix-pagar');ck(nome+': só a cobrança em aberto mostra o Pix (a que está em conferência não)',(await box.count())===1);
  const tx=await box.innerText();ck(nome+': passo 1 com o valor e passo 2 do comprovante',/1\. Pague R\$ 80,00 com Pix/.test(tx)&&/2\. Depois, anexe o comprovante/.test(tx),tx);
  const cod=await box.locator('button',{hasText:'Copiar código Pix'}).getAttribute('data-pix');const t=tlv(cod),m=tlv(t['26']||''),ad=tlv(t['62']||'');
  ck(nome+': código Pix válido (CRC confere por outro cálculo)',cod.slice(-4)===crcT(cod.slice(0,-4)),cod);
  ck(nome+': código leva a chave, o valor 80.00, BRL, Brasil e o nome YASMIM ARAUJO',m['00']==='br.gov.bcb.pix'&&m['01']==='+5581999990000'&&t['54']==='80.00'&&t['53']==='986'&&t['58']==='BR'&&t['59']==='YASMIM ARAUJO'&&t['60']==='RECIFE',JSON.stringify(t));
  ck(nome+': identificador da cobrança no Pix (YA'+L1+')',ad['05']==='YA'+L1,ad['05']);
  await box.locator('button',{hasText:'Copiar código Pix'}).click();await a.waitForFunction(()=>/Código copiado/.test(document.querySelector('.pix-pagar').innerText),null,{timeout:4000}).catch(()=>{});
  const clip=await a.evaluate(()=>navigator.clipboard.readText().catch(()=>''));ck(nome+': botão copia o código inteiro',clip===cod&&/Código copiado/.test(await box.innerText()),clip.slice(0,30));
  const aberto=await a.locator('.pix-qrbox').evaluate(d=>d.open);ck(nome+(mob?': no celular o QR fica recolhido (o paciente já está no aparelho do banco)':': no computador o QR já aparece aberto'),aberto===!mob);
  if(!aberto)await a.click('.pix-qrbox summary');await a.waitForSelector('.pix-qr');
  if(jsQR){const img=await a.evaluate(()=>{const c=document.querySelector('.pix-qr'),d=c.getContext('2d').getImageData(0,0,c.width,c.height);return {w:c.width,h:c.height,d:Array.from(d.data)}});const r=jsQR(Uint8ClampedArray.from(img.d),img.w,img.h);ck(nome+': QR code lido pela câmera traz exatamente o mesmo código Pix',r&&r.data===cod,r&&r.data)}else console.log('(jsqr não instalado: leitura do QR pulada)');
  await box.screenshot({path:OUT+'/pix-'+nome+'.png'});await a.screenshot({path:OUT+'/financeiro-'+nome+'.png',fullPage:true});
  ck(nome+': o botão de comprovante continua lá',(await a.locator('#page-finance button',{hasText:'Anexar comprovante'}).count())>=1);
  ck(nome+': sem erros de JavaScript',errs.length===0,errs.join('|'));
  await c.close()}
await br.close();srv.close();console.log(`\n${ok} passaram; ${bad} falharam. Capturas em ${OUT}`);process.exit(bad?1:0);
