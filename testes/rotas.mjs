// V43: confere as regras de _routes.json (o que sai direto do Cloudflare, sem passar pelo _worker.js).
// Tudo o que é excluído do Worker fica sem a proteção dele, então só pode haver arquivo público ali.
// Uso: node testes/rotas.mjs
import fs from 'node:fs';
const ROOT=new URL('../',import.meta.url).pathname;
let ok=0,bad=0;const ck=(n,v,x='')=>{console.log((v?'OK    ':'FALHA ')+n+(v?'':'  '+x));v?ok++:bad++};
let R=null;try{R=JSON.parse(fs.readFileSync(ROOT+'_routes.json','utf8'))}catch(e){}
ck('_routes.json existe e é válido',!!R&&R.version===1);
ck('tudo passa pelo Worker por padrão (include /*)',JSON.stringify(R.include)==='["/*"]');
const PERM=new Set(['/img/*','/fonts/*','/js/*','/css/*','/favicon.svg','/favicon.ico','/apple-touch-icon.png','/og.png']);
ck('só pastas e ícones públicos ficam fora do Worker',R.exclude.every(x=>PERM.has(x)),R.exclude.join(' '));
ck('limite do Cloudflare respeitado (até 100 regras, 100 caracteres)',R.include.length+R.exclude.length<=100&&[...R.include,...R.exclude].every(x=>x.length<=100));
const SENS=['/','/index.html','/api/lead','/api/public','/admin','/admin.js','/admin-ui.js','/paciente','/paciente-inline.js','/docs/01-manual-operacional.md','/testes/rotas.mjs','/CLAUDE.md','/_worker.js','/sw-paciente.js','/qrcode.js','/ferramentas/x'];
const casa=(p,r)=>r.endsWith('/*')?p.startsWith(r.slice(0,-1)):p===r;
const fora=SENS.filter(p=>R.exclude.some(r=>casa(p,r)));
ck('páginas, APIs, painel, Área do Paciente e arquivos internos continuam no Worker',fora.length===0,fora.join(' '));
const PUB=/\.(webp|avif|png|jpe?g|svg|ico|woff2?|js|css)$/i;const prob=[];
for(const r of R.exclude.filter(x=>x.endsWith('/*'))){const d=ROOT+r.slice(1,-2);if(!fs.existsSync(d))continue;
  (function walk(dir){for(const f of fs.readdirSync(dir,{withFileTypes:true})){const p=dir+'/'+f.name;if(f.isDirectory())walk(p);else if(!PUB.test(f.name)||f.name.startsWith('.'))prob.push(p.slice(ROOT.length))}})(d)}
ck('nas pastas fora do Worker só há fotos, letras, scripts e estilos',prob.length===0,prob.join(' '));
const H=fs.readFileSync(ROOT+'_headers','utf8');
ck('_headers mantém os cabeçalhos de segurança para tudo (/*)',/^\/\*\n(?:  .+\n)*?  Content-Security-Policy: default-src 'self'/m.test(H)&&/X-Content-Type-Options: nosniff/.test(H)&&/Strict-Transport-Security/.test(H)&&/X-Frame-Options: DENY/.test(H));
ck('fotos e scripts com tempo de cache',/\/img\/\*\n  Cache-Control: public/.test(H)&&/\/js\/\*\n  Cache-Control: public/.test(H));
console.log('\n'+ok+' passaram; '+bad+' falharam.');process.exit(bad?1:0);
