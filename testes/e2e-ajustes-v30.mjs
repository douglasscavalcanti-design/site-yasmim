// Ajustes da versão 30 pedidos antes da publicação: site público (celular e computador) e textos do sistema.
// Rodar: NODE_PATH=$(npm root -g) node testes/e2e-ajustes-v30.mjs
import http from 'node:http';import fs from 'node:fs';import path from 'node:path';import {createRequire} from 'node:module';import {fileURLToPath} from 'node:url';
const require=createRequire(import.meta.url);const {chromium}=require('playwright');
const ROOT=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..')+'/';
const M={'.html':'text/html','.js':'text/javascript','.css':'text/css','.woff2':'font/woff2','.avif':'image/avif','.webp':'image/webp','.svg':'image/svg+xml','.png':'image/png','.ico':'image/x-icon','.webmanifest':'application/json'};
let ok=0,bad=0;const ck=(n,c,d)=>{if(c){ok++;console.log('OK    '+n)}else{bad++;console.log('FALHA '+n+(d?'  '+d:''))}};
// 7. plurais: nenhum "(s)" nem "(ões)" em textos mostrados
const UI=['admin.js','admin-ui.js','admin-pacotes.js','admin-horarios.js','paciente-inline.js','_worker.js','js/main.js','js/pacotes.js','js/servicos.js','index.html','paciente.html','admin.html'];
const achados=[];for(const f of UI){const s=fs.readFileSync(ROOT+f,'utf8');for(const m of s.matchAll(/[a-zçãõáéíóú]{2,}[aeoã]\((?:s|ões)\)(?!\s*\{)(?=[\s"'.·:])/gi))achados.push(f+': '+m[0])}
ck('7. nenhum texto com "(s)" ou "(ões)"',!achados.length,achados.slice(0,6).join(' | '));
const srv=http.createServer((q,r)=>{let p=new URL(q.url,'http://x').pathname;if(p==='/')p='/index.html';if(p.startsWith('/api/')){r.writeHead(200,{'content-type':'application/json'});return r.end('{}')}const f=ROOT+p.slice(1);if(!fs.existsSync(f)||fs.statSync(f).isDirectory()){r.writeHead(404);return r.end()}r.writeHead(200,{'content-type':M[path.extname(f)]||'application/octet-stream'});r.end(fs.readFileSync(f))});
await new Promise(ok=>srv.listen(8836,ok));const B='http://localhost:8836/';
const br=await chromium.launch();
// celular
{const p=await br.newPage({viewport:{width:360,height:780},isMobile:true,hasTouch:true});await p.goto(B);await p.waitForTimeout(600);
 const tops=await p.locator('#pk-abas [role=tab]').evaluateAll(e=>e.map(x=>Math.round(x.getBoundingClientRect().top)));
 ck('3. celular (360px): as 3 abas de pacotes ficam numa linha só',tops.length===3&&new Set(tops).size===1,JSON.stringify(tops));
 const mk=await p.locator('.conf li').evaluateAll(e=>e.map(x=>{const s=getComputedStyle(x,'::before');return [s.display,s.width,s.backgroundColor,Math.round(x.getBoundingClientRect().left)].join(' ')}));
 ck('4. celular: os 3 itens de confiança têm o mesmo marcador e alinhamento',mk.length===3&&new Set(mk).size===1&&!/none/.test(mk[0]),JSON.stringify(mk));
 await p.close()}
// computador
{const p=await br.newPage({viewport:{width:1440,height:900}});await p.goto(B);await p.waitForTimeout(600);
 const peq=await p.evaluate(()=>{const res=[];['#atendimentos','#pacotes','#solicitar'].forEach(sel=>{const root=document.querySelector(sel);const w=document.createTreeWalker(root,NodeFilter.SHOW_TEXT);let n;while(n=w.nextNode()){const t=n.textContent.trim();if(!t)continue;const e=n.parentElement;if(!e.offsetParent)continue;const fs=parseFloat(getComputedStyle(e).fontSize);const rot=e.closest('label,legend,.rot,small,.pk-selo')&&!e.closest('.chk,.turnos');if(fs<(rot?14:16))res.push(sel+' '+e.tagName+' '+fs+'px '+t.slice(0,30))}});return res});
 ck('9. computador: texto mínimo 16px (rótulos 14px) em Atendimentos, Pacotes e formulário',!peq.length,peq.slice(0,5).join(' | '));
 const g=await p.evaluate(()=>{const w=document.querySelector('#atendimentos .wrap').getBoundingClientRect(),s=document.querySelector('.servs').getBoundingClientRect(),cs=[...document.querySelectorAll('.serv')].map(x=>[Math.round(x.querySelector('.ds').getBoundingClientRect().left),Math.round(x.querySelector('.serv-ac').getBoundingClientRect().left),Math.round(x.querySelector('h3').getBoundingClientRect().left)]);return {w:Math.round(w.width),s:Math.round(s.width),cs}});
 ck('9. Atendimentos sem coluna vazia: a lista ocupa a largura toda',Math.abs(g.w-g.s)<4,JSON.stringify(g));
 ck('9. botões dos cards alinhados à esquerda com o texto',g.cs.every(c=>c[0]===c[1]&&c[1]===c[2]),JSON.stringify(g.cs));
 const bw=await p.evaluate(()=>[document.getElementById('lb').getBoundingClientRect().width,document.getElementById('le').getBoundingClientRect().width].map(Math.round));
 ck('9. formulário: Bairro em largura total (igual ao Endereço)',bw[0]===bw[1],JSON.stringify(bw));
 await p.close()}
await br.close();srv.close();console.log('\n'+ok+' passaram; '+bad+' falharam.');process.exit(bad?1:0);
