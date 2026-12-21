// Roda todos os testes, um por vez, e mostra um resumo no fim.
// Uso: node testes/rodar.mjs                 (todos)
//      node testes/rodar.mjs --sem-navegador (pula os testes e2e, que precisam do Chromium)
//      node testes/rodar.mjs --so-navegador  (só os testes e2e)
import fs from 'node:fs';import { spawnSync } from 'node:child_process';import path from 'node:path';
const DIR=path.dirname(new URL(import.meta.url).pathname),arg=process.argv.slice(2);
const semNav=arg.includes('--sem-navegador'),soNav=arg.includes('--so-navegador');
const lista=fs.readdirSync(DIR).filter(f=>f.endsWith('.mjs')&&!['d1shim.mjs','rodar.mjs'].includes(f)).filter(f=>{const e2e=f.startsWith('e2e-');return semNav?!e2e:soNav?e2e:true}).sort();
const falhas=[];const t0=Date.now();
const roda=f=>spawnSync(process.execPath,[path.join(DIR,f)],{encoding:'utf8',timeout:600000,maxBuffer:64<<20});
const repetidos=[];
for(const f of lista){const t=Date.now();let r=roda(f);
  // Teste de navegador pode falhar por lentidão da máquina: tenta 1 vez mais e avisa no resumo.
  if(r.status!==0&&f.startsWith('e2e-')){const r2=roda(f);if(r2.status===0){repetidos.push(f);r=r2}}
  const ok=r.status===0,saida=(r.stdout||'')+(r.stderr||'');const fim=saida.trim().split('\n').filter(l=>l.trim()&&!/trace-warnings|ExperimentalWarning|^\s+at /.test(l)).pop()||'';
  console.log((ok?'OK    ':'FALHA ')+f.padEnd(34)+String(Math.round((Date.now()-t)/1000)).padStart(4)+'s  '+fim.slice(0,90));
  if(!ok){falhas.push(f);console.log(saida.split('\n').filter(l=>/FALHA|Error|erro/i.test(l)).slice(0,15).map(l=>'      '+l).join('\n'))}}
if(repetidos.length)console.log('\nATENÇÃO: passaram só na 2ª tentativa (conferir se há espera fixa no teste): '+repetidos.join(', '));
console.log('\n'+(lista.length-falhas.length)+' de '+lista.length+' arquivos de teste passaram em '+Math.round((Date.now()-t0)/1000)+'s.'+(falhas.length?' Falharam: '+falhas.join(', '):''));
process.exit(falhas.length?1:0);
