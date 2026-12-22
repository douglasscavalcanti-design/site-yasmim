// V49: o painel e a Área do Paciente são montados a partir de src/telas/ (ferramentas/montar-telas.mjs).
// Confere: toda parte está na lista de montagem, os arquivos montados estão em dia, cada parte é JavaScript válido
// e as partes ficam fora do site publicado.
// Uso: node testes/telas.mjs
import fs from 'node:fs';import { createRequire } from 'node:module';
const require=createRequire(import.meta.url);const acorn=require('acorn');
const ROOT=new URL('../',import.meta.url).pathname;
let ok=0,bad=0;const ck=(n,v,x='')=>{console.log((v?'OK    ':'FALHA ')+n+(v?'':'  '+x));v?ok++:bad++};
const M=JSON.parse(fs.readFileSync(ROOT+'src/telas/montagem.json','utf8'));
const listadas=Object.values(M).flat().flatMap(b=>b.partes);
const existentes=[];for(const d of fs.readdirSync(ROOT+'src/telas',{withFileTypes:true}))if(d.isDirectory())for(const f of fs.readdirSync(ROOT+'src/telas/'+d.name))if(f.endsWith('.js'))existentes.push(d.name+'/'+f);
ck('toda parte em src/telas está na lista de montagem',existentes.every(p=>listadas.includes(p)),existentes.filter(p=>!listadas.includes(p)).join(' '));
ck('toda parte da lista existe',listadas.every(p=>existentes.includes(p)),listadas.filter(p=>!existentes.includes(p)).join(' '));
ck('nenhuma parte repetida',new Set(listadas).size===listadas.length);
ck('monta os 3 arquivos (painel e Área do Paciente)',['admin.js','admin-ui.js','paciente-inline.js'].every(a=>M[a]));
const {montar}=await import(ROOT+'ferramentas/montar-telas.mjs');
for(const a of Object.keys(M)){
  const s=fs.readFileSync(ROOT+a,'utf8');
  ck(a+' está igual ao que src/telas gera',s===montar(a));
  ck(a+' avisa que é gerado',s.startsWith('/* ARQUIVO GERADO a partir de src/telas/'));
  let v=true;try{acorn.parse(s,{ecmaVersion:'latest',sourceType:'script'})}catch(e){v=false}
  ck(a+' é JavaScript válido',v);
}
const ruins=[];for(const p of listadas){try{acorn.parse(fs.readFileSync(ROOT+'src/telas/'+p,'utf8'),{ecmaVersion:'latest',sourceType:'script',allowReturnOutsideFunction:true})}catch(e){ruins.push(p+': '+e.message)}}
ck('cada parte é JavaScript válido sozinha',ruins.length===0,ruins.join('; '));
const W=fs.readFileSync(ROOT+'src/base/resposta.js','utf8');
ck('o servidor bloqueia /src (partes não ficam públicas)',/\|src\|/.test(W.slice(W.indexOf('const privado'))));
const P=fs.readFileSync(ROOT+'.github/workflows/publicar.yml','utf8');
ck('a publicação não envia src/ e confere a montagem',/--exclude='src'/.test(P)&&/montar-telas\.mjs --conferir/.test(P));
ck('V50: a publicação confere os tipos do servidor e não envia tsconfig.json',/npx tsc -p \./.test(P)&&/--exclude='tsconfig\.json'/.test(P));
ck('V51: a conferência de formato inclui as subpastas de src (rotas, base, telas)',/^!src\/\*\*\/$/m.test(fs.readFileSync(ROOT+'.prettierignore','utf8')));
console.log('\n'+ok+' passaram; '+bad+' falharam.');process.exit(bad?1:0);
