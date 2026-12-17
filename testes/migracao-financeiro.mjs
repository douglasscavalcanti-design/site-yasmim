import { makeD1 } from './d1shim.mjs';
import fs from 'node:fs';
const ROOT=new URL('../',import.meta.url).pathname,TMP=fs.mkdtempSync('/tmp/yasmim-migracao-fin-');
fs.copyFileSync(ROOT+'_worker.js',TMP+'/worker.mjs');const worker=(await import(TMP+'/worker.mjs')).default;
const db=makeD1(TMP+'/db.sqlite');
// Simula as tabelas antigas antes da primeira execução do Worker.
db.raw.exec("CREATE TABLE pacientes(id INTEGER PRIMARY KEY AUTOINCREMENT,criado INTEGER,nome TEXT,whatsapp TEXT,endereco TEXT,bairro TEXT,obs TEXT); CREATE TABLE pacotes(id INTEGER PRIMARY KEY AUTOINCREMENT,paciente_id INTEGER,criado INTEGER,nome TEXT,total INTEGER,valor REAL,ativo INTEGER DEFAULT 1); CREATE TABLE sessoes(id INTEGER PRIMARY KEY AUTOINCREMENT,paciente_id INTEGER,pacote_id INTEGER,data TEXT,servico TEXT,valor REAL,pago INTEGER DEFAULT 0,criado INTEGER);");
db.raw.prepare('INSERT INTO pacientes(criado,nome,whatsapp) VALUES(?,?,?)').run(Date.now(),'Paciente legado','5581999990000');
db.raw.prepare('INSERT INTO pacotes(paciente_id,criado,nome,total,valor,ativo) VALUES(1,?,?,?,?,1)').run(Date.now(),'Pacote antigo',8,560);
const env={DB:db,SESSION_SECRET:'m'.repeat(40),ASSETS:{fetch:async()=>new Response('nf',{status:404})}};
const r=await worker.fetch(new Request('https://yasmim.test/api/public'),env,{waitUntil(){}}),j=await r.json();
const launch=db.raw.prepare("SELECT descricao,valor,status,sessoes FROM lancamentos WHERE referencia='pacote:1'").get();
console.log((r.status===200&&launch&&launch.status==='sem_status'&&launch.valor===560&&launch.sessoes===8?'OK ':'FALHA ')+'pacotes antigos migram para o financeiro sem presumir pagamento');
if(!(r.status===200&&launch&&launch.status==='sem_status'&&launch.valor===560&&launch.sessoes===8))process.exit(1);
