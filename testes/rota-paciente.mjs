import fs from 'node:fs';
// Teste de regressão: emula o "URLs bonitas" do Cloudflare Pages (que a suíte principal não emula) e garante que /paciente nunca entra em loop.
const ROOT=new URL('../',import.meta.url).pathname,TMP=fs.mkdtempSync('/tmp/yasmim-rota-');fs.copyFileSync(ROOT+'_worker.js',TMP+'/worker.mjs');const worker=(await import(TMP+'/worker.mjs')).default;
const files=new Set(['index.html','admin.html','paciente.html','privacidade.html','js/main.js']);
// Emula o "URLs bonitas" do Cloudflare Pages: .html redireciona para sem extensão
const ASSETS={fetch:async(req)=>{const u=new URL(req.url);let p=u.pathname;
 if(p==='/index.html')return new Response(null,{status:308,headers:{location:'/'+u.search}});
 if(p.endsWith('.html')&&files.has(p.slice(1)))return new Response(null,{status:308,headers:{location:p.slice(0,-5)+u.search}});
 if(p.length>1&&p.endsWith('/')&&files.has(p.slice(1,-1)+'.html'))return new Response(null,{status:308,headers:{location:p.slice(0,-1)+u.search}});
 if(p==='/')return new Response('<home>');
 if(files.has(p.slice(1)+'.html'))return new Response('<pagina '+p+'>');
 if(files.has(p.slice(1)))return new Response('<arquivo '+p+'>');
 return new Response('nf',{status:404})}};
const env={ASSETS};
async function navegar(path){let url='https://yasmimaraujointegrativa.com.br'+path,hops=0;
 while(hops<=10){const r=await worker.fetch(new Request(url),env,{waitUntil(){}});
  if([301,302,303,307,308].includes(r.status)){url=new URL(r.headers.get('location'),url).href;hops++;continue}
  return {status:r.status,body:await r.text(),hops,url}}
 return {status:'LOOP',hops,url}}
const tok='042dcc77425ff49c915dcea8579f1ce5d8a1f76a44151b2f6faf8d260ca07973';
for(const p of ['/paciente?ativar='+tok,'/paciente','/paciente/','/paciente.html?ativar='+tok,'/admin','/admin.html','/','/privacidade.html']){
 const r=await navegar(p);console.log((r.status===200?'OK   ':'FALHA')+' '+p.slice(0,44).padEnd(44)+' → '+r.status+' ('+r.hops+' redirecionamentos) '+(r.status===200?r.body.slice(0,28):''));if(r.status!==200)process.exitCode=1}
