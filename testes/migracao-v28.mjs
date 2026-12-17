// Prova que a V28 abre um banco criado pela V27 sem perder dados e sem apagar tabelas.
import { makeD1 } from './d1shim.mjs';import fs from 'node:fs';
const ROOT=new URL('../',import.meta.url).pathname,TMP=fs.mkdtempSync('/tmp/yasmim-mig-');
fs.copyFileSync(ROOT+'_worker.js',TMP+'/novo.mjs');
const velho=ROOT+'../v266/_worker.js';
if(!fs.existsSync(velho)){console.log('V26.6/V27 de referência ausente: teste ignorado');process.exit(0)}
fs.copyFileSync(velho,TMP+'/velho.mjs');
const A=(await import(TMP+'/velho.mjs')).default,Bw=(await import(TMP+'/novo.mjs')).default;
const db=makeD1(TMP+'/db.sqlite');const env={DB:db,ADMIN_USER:'a',ADMIN_KEY:'k'.repeat(20),SESSION_SECRET:'s'.repeat(40),ASSETS:{fetch:async()=>new Response('x')}};
await A.fetch(new Request('https://x.test/api/public',{headers:{'cf-connecting-ip':'1.1.1.1'}}),env,{waitUntil(){}});
const st=['Novo','Em contato','Agendado','Concluído','Cancelado'];
st.forEach((s,i)=>db.raw.prepare("INSERT INTO leads(criado,nome,whatsapp,endereco,bairro,servico,turno,status,agendado) VALUES(?,?,?,?,?,?,?,?,?)").run(Date.now()-i*1000,'Paciente Exemplo '+i,'8199999000'+i,'Rua','Bairro','Ventosa','Manhã',s,s==='Agendado'?'2026-12-30T10:00':''));
db.raw.prepare("INSERT INTO pacientes(criado,nome,whatsapp) VALUES(1,'Paciente Exemplo','81999990000')").run();
db.raw.prepare("INSERT INTO pacotes(paciente_id,criado,nome,total,valor,ativo) VALUES(1,1,'Pacote 4',4,200,1)").run();
const antes={leads:db.raw.prepare('SELECT COUNT(*) n FROM leads').get().n,pac:db.raw.prepare('SELECT COUNT(*) n FROM pacotes').get().n};
await Bw.fetch(new Request('https://x.test/api/public',{headers:{'cf-connecting-ip':'1.1.1.2'}}),env,{waitUntil(){}});
await Bw.fetch(new Request('https://x.test/api/public',{headers:{'cf-connecting-ip':'1.1.1.3'}}),env,{waitUntil(){}});
const dep={leads:db.raw.prepare('SELECT COUNT(*) n FROM leads').get().n,pac:db.raw.prepare('SELECT COUNT(*) n FROM pacotes').get().n};
const cols=db.raw.prepare("PRAGMA table_info(leads)").all().map(c=>c.name);
const sts=db.raw.prepare("SELECT status FROM leads ORDER BY id").all().map(x=>x.status).join(',');
let ok=0,bad=0;const ck=(n,v)=>{console.log((v?'OK    ':'FALHA ')+n);v?ok++:bad++};
ck('mesmas solicitações e pacotes depois da migração',antes.leads===dep.leads&&antes.pac===dep.pac);
ck('estados antigos intactos (nada foi regravado)',sts===st.join(','));
ck('colunas novas criadas',['hdia','hhora','deslocamento','reserva_expira'].every(c=>cols.includes(c)));
ck('tabelas novas e índice único criados',!!db.raw.prepare("SELECT 1 FROM sqlite_master WHERE name IN ('horarios')").get()&&!!db.raw.prepare("SELECT 1 FROM sqlite_master WHERE name='ux_leads_horario'").get());
ck('solicitações antigas não prendem horário (hdia vazio)',db.raw.prepare("SELECT COUNT(*) n FROM leads WHERE hdia<>''").get().n===0);
console.log('\n'+ok+' passaram; '+bad+' falharam.');process.exit(bad?1:0);
