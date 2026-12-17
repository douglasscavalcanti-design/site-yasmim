import { makeD1 } from "./d1shim.mjs";
import fs from "node:fs";
const ROOT = new URL("../", import.meta.url).pathname;
const TMP = fs.mkdtempSync("/tmp/yasmim-pacote-");
fs.copyFileSync(ROOT + "_worker.js", TMP + "/worker.mjs");
const worker = (await import(TMP + "/worker.mjs")).default;
const SECRET = "s".repeat(40), ORIGIN = "https://yasmim.test";
const db = makeD1(TMP + "/teste.db");
const env = { DB: db, ADMIN_USER:"admin", ADMIN_KEY:"k".repeat(20), SESSION_SECRET:SECRET,
  ASSETS:{fetch:async()=>new Response("nf",{status:404})}};
const enc=new TextEncoder();
async function hmacHex(key,msg){
 const k=await crypto.subtle.importKey("raw",enc.encode(key),{name:"HMAC",hash:"SHA-256"},false,["sign"]);
 return [...new Uint8Array(await crypto.subtle.sign("HMAC",k,enc.encode(msg)))].map(x=>x.toString(16).padStart(2,"0")).join("");
}
const i=Date.now(),e=i+3600000,ADM="__Host-ya="+i+"."+e+"."+await hmacHex(SECRET,"adm|"+i+"|"+e);
async function call(body){
 const req=new Request(ORIGIN+"/api/admin/pacote",{method:"POST",headers:{"content-type":"application/json","origin":ORIGIN,"sec-fetch-site":"same-origin","cookie":ADM},body:JSON.stringify(body)});
 const r=await worker.fetch(req,env,{waitUntil(){}});return {status:r.status,json:await r.json()};
}
const initReq=new Request(ORIGIN+"/api/admin/paciente",{method:"POST",headers:{"content-type":"application/json","origin":ORIGIN,"sec-fetch-site":"same-origin","cookie":ADM},body:JSON.stringify({nome:"Paciente Teste",whatsapp:"5581999990001"})});
const initRes=await worker.fetch(initReq,env,{waitUntil(){}});
const patient=await initRes.json();
const id=patient.id;
db.raw.prepare("INSERT INTO pacotes(paciente_id,criado,nome,total,valor,ativo) VALUES(?,?,?,?,?,1)").run(id,Date.now(),"Pacote sem uso",10,500);
const semUso=db.raw.prepare("SELECT last_insert_rowid() id").get().id;
db.raw.prepare("INSERT INTO pacotes(paciente_id,criado,nome,total,valor,ativo) VALUES(?,?,?,?,?,1)").run(id,Date.now(),"Pacote com histórico",10,500);
const comUso=db.raw.prepare("SELECT last_insert_rowid() id").get().id;
db.raw.prepare("INSERT INTO sessoes(paciente_id,pacote_id,data,servico,valor,pago,criado) VALUES(?,?,?,?,?,?,?)").run(id,comUso,"2026-12-01","Massagem",50,1,Date.now());
const a=await call({id:semUso,apagar:1});
const b=await call({id:comUso,apagar:1});
const deleted=!db.raw.prepare("SELECT id FROM pacotes WHERE id=?").get(semUso);
const archived=db.raw.prepare("SELECT ativo FROM pacotes WHERE id=?").get(comUso);
const preserved=!!db.raw.prepare("SELECT id FROM sessoes WHERE pacote_id=?").get(comUso);
console.log(a.status===200&&a.json.acao==="excluido"&&deleted?"OK exclusão definitiva de pacote sem sessões":"FALHA exclusão definitiva");
console.log(b.status===200&&b.json.acao==="arquivado"&&archived&&archived.ativo===0&&preserved?"OK arquivamento preserva histórico":"FALHA arquivamento/histórico");
if(!(a.status===200&&a.json.acao==="excluido"&&deleted&&b.status===200&&b.json.acao==="arquivado"&&archived&&archived.ativo===0&&preserved))process.exit(1);
