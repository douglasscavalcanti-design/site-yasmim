// Confere que dois arquivos JavaScript são o MESMO programa (só muda espaço, quebra de linha e aspas).
// Compara a árvore do código (AST) ignorando posições e a forma escrita dos textos.
// Uso: node ferramentas/mesmo-codigo.mjs antigo.js novo.js [module|script]
import fs from 'node:fs';import { createRequire } from 'node:module';
const require=createRequire(import.meta.url);let acorn;try{acorn=require('acorn')}catch{acorn=require('/opt/node-tools/node_modules/acorn')}
const [a,b,tipo='script']=process.argv.slice(2);
const limpa=n=>{if(Array.isArray(n))return n.map(limpa);if(n&&typeof n==='object'){const o={};for(const k of Object.keys(n)){if(['start','end','loc','range','raw'].includes(k))continue;if(k==='value'&&n.type==='TemplateElement'){o.value={cooked:n.value.cooked};continue}o[k]=limpa(n[k])}return o}return n};
const ast=f=>limpa(acorn.parse(fs.readFileSync(f,'utf8'),{ecmaVersion:'latest',sourceType:tipo,allowHashBang:true}));
const x=JSON.stringify(ast(a)),y=JSON.stringify(ast(b));
if(x===y){console.log('IGUAL  '+b);process.exit(0)}
let i=0;while(x[i]===y[i])i++;console.log('DIFERENTE  '+b+'\n  antes: '+x.slice(i-80,i+80)+'\n  depois: '+y.slice(i-80,i+80));process.exit(1);
