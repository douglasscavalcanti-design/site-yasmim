import fs from 'node:fs';
// Teste da documentação permanente (pasta docs/): não é pública, está completa e coerente entre si.
const ROOT=new URL('../',import.meta.url).pathname,TMP=fs.mkdtempSync('/tmp/yasmim-docs-');fs.copyFileSync(ROOT+'_worker.js',TMP+'/worker.mjs');const worker=(await import(TMP+'/worker.mjs')).default;
let fails=0;const ck=(n,c,x='')=>{console.log((c?'OK   ':'FALHA')+' '+n+(c?'':'  '+x));if(!c)fails++};
const env={ASSETS:{fetch:async()=>new Response('conteudo',{status:200})},DB:{}};
const get=async p=>worker.fetch(new Request('https://yasmimaraujointegrativa.com.br'+p),env,{waitUntil(){}});
console.log('— Bloqueio público de /docs');
for(const p of ['/docs','/docs/','/docs/README.md','/docs/pdf/01-manual-operacional.pdf','/docs/docx/01-manual-operacional.docx','/DOCS/README.md','/%64ocs/README.md','//docs/README.md','/docs/_gerar/lib.js','/docs.zip','/Docs/img/a01_login.png']){
  const r=await get(p);ck('404 em '+p,r.status===404,'status '+r.status)}
for(const p of ['/','/privacidade','/admin','/paciente','/robots.txt']){const r=await get(p);ck('site continua acessível em '+p,r.status===200,'status '+r.status)}
console.log('— Estrutura de docs/');
const need=['README.md','CHECKLIST-DE-ATUALIZACAO.md','01-manual-operacional.md','02-catalogo-de-funcionalidades.md','03-historico-de-versoes.md','pdf/01-manual-operacional.pdf','pdf/02-catalogo-de-funcionalidades.pdf','pdf/03-historico-de-versoes.pdf','docx/01-manual-operacional.docx','docx/02-catalogo-de-funcionalidades.docx','docx/03-historico-de-versoes.docx','_gerar/gerar_docs.js','_gerar/lib.js'];
need.forEach(f=>ck('existe docs/'+f,fs.existsSync(ROOT+'docs/'+f)));
const md=['01-manual-operacional','02-catalogo-de-funcionalidades','03-historico-de-versoes'].map(n=>fs.readFileSync(ROOT+'docs/'+n+'.md','utf8'));
const ver=md.map(t=>(t.match(/^versao: "([^"]+)"/m)||[])[1]);
ck('os 3 documentos têm a mesma versão ('+ver.join(', ')+')',ver[0]&&ver.every(v=>v===ver[0]));
ck('Histórico tem a ficha da versão atual',new RegExp('^## Versão '+ver[0].replace(/\./g,'\\.')+'$','m').test(md[2]));
const imgs=[...md[0].matchAll(/\]\((img\/[^ )]+)/g)].map(m=>m[1]);
ck('todas as imagens citadas no Manual existem ('+imgs.length+')',imgs.every(i=>fs.existsSync(ROOT+'docs/'+i)));
['01-manual-operacional','02-catalogo-de-funcionalidades','03-historico-de-versoes'].forEach(n=>{
  const m=fs.statSync(ROOT+'docs/'+n+'.md').mtimeMs;['pdf/'+n+'.pdf','docx/'+n+'.docx'].forEach(f=>ck(f+' não é mais antigo que o .md',fs.statSync(ROOT+'docs/'+f).mtimeMs>=m-1000,'rode: node docs/_gerar/gerar_docs.js'))});
console.log('— Segurança do conteúdo');
const all=md.join('\n');
ck('sem chave Pix, e-mail ou telefone reais',!/\+55\d{10,11}|\b\d{11}\b|@gmail\.|@hotmail\./.test(all));
ck('sem segredos (SECRET=, ADMIN_KEY=, base32 longo)',!/(SECRET|ADMIN_KEY|PASSWORD)\s*=/i.test(all)&&!/\b[A-Z2-7]{24,}\b/.test(all));
console.log(fails?`\n${fails} FALHA(S)`:'\nTudo certo.');process.exit(fails?1:0);
