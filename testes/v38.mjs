// V38 "cliente fiel": ficha de saúde, avaliação depois do atendimento, lista de espera e sessão para 2 pessoas.
import { makeD1 } from './d1shim.mjs';
import fs from 'node:fs';
const ROOT=new URL('../',import.meta.url).pathname,TMP=fs.mkdtempSync('/tmp/yasmim-v38-');
fs.copyFileSync(ROOT+'_worker.js',TMP+'/worker.mjs');const worker=(await import(TMP+'/worker.mjs')).default;
const db=makeD1(TMP+'/db.sqlite');
const ORIGIN='https://yasmim.test',SECRET='s'.repeat(40);
const env={DB:db,ADMIN_USER:'admin',ADMIN_KEY:'k'.repeat(20),SESSION_SECRET:SECRET,TURNSTILE_SECRET:'x',TURNSTILE_SITEKEY:'y',ASSETS:{fetch:async()=>new Response('x')}};
globalThis.fetch=async(u)=>{u=String(u);if(/push|fcm/.test(u))return new Response('',{status:201});return new Response(JSON.stringify({success:true,hostname:'yasmim.test'}),{status:200})};
const PEND=[];const CTX={waitUntil(p){PEND.push(p)}};const flush=async()=>{while(PEND.length)await PEND.shift()};
const enc=new TextEncoder();
async function hmac(key,msg){const k=await crypto.subtle.importKey('raw',enc.encode(key),{name:'HMAC',hash:'SHA-256'},false,['sign']);return [...new Uint8Array(await crypto.subtle.sign('HMAC',k,enc.encode(msg)))].map(x=>x.toString(16).padStart(2,'0')).join('')}
const sha=async t=>[...new Uint8Array(await crypto.subtle.digest('SHA-256',enc.encode(t)))].map(x=>x.toString(16).padStart(2,'0')).join('');
const i0=Date.now(),e0=i0+3600000,ADM='__Host-ya='+i0+'.'+e0+'.'+await hmac(SECRET,'adm|'+i0+'|'+e0);
let seq=0;
async function call(method,path,{body,admin=false,cookie=''}={}){const h={'cf-connecting-ip':'10.8.'+Math.floor(++seq/250)+'.'+(seq%250)};if(body!==undefined){h['content-type']='application/json';h.origin=ORIGIN;h['sec-fetch-site']='same-origin'}if(admin)h.cookie=ADM;if(cookie)h.cookie=cookie;const r=await worker.fetch(new Request(ORIGIN+path,{method,headers:h,body:body===undefined?undefined:JSON.stringify(body)}),env,CTX);let j={};try{j=await r.json()}catch{}await flush();return{status:r.status,json:j}}
let pass=0,fail=0;const ck=(n,v,x='')=>{console.log((v?'OK    ':'FALHA ')+n+(v?'':'  '+x));v?pass++:fail++};
async function sessao(pid){const t=[...crypto.getRandomValues(new Uint8Array(32))].map(x=>x.toString(16).padStart(2,'0')).join('');db.raw.prepare("INSERT INTO portal_sessoes(paciente_id,token_hash,expira,criado) VALUES(?,?,?,?)").run(pid,await sha(t),Date.now()+3600000,Date.now());return '__Host-yp='+t}
const addDias=(n)=>{const d=new Date(Date.now()+n*86400000-3*3600e3);return d.toISOString().slice(0,10)};
const D1=addDias(5),mes=D1.slice(0,7);
const lead=(o={})=>({nome:'Paciente Exemplo',whatsapp:'81999990000',endereco:'Rua A, 1',bairro:'Macaxeira',servico:'Liberação miofascial + Ventosaterapia',turno:'',obs:'',consent:true,cf:'t',...o});
await call('GET','/api/public');

console.log('— Sessão para 2 pessoas');
await call('POST','/api/admin/horarios',{admin:true,body:{acao:'abrir',itens:['09:00','10:30','12:00','13:30','15:00'].map(h=>({dia:D1,hora:h}))}});
let a=await call('GET','/api/agenda?mes='+mes+'&pessoas=2');ck('agenda para 2 pessoas mostra os horários livres',a.status===200&&(a.json.dias[D1]||[]).length===5,JSON.stringify(a.json));
let r=await call('POST','/api/lead',{body:lead({whatsapp:'81988880001',horario:D1+'T09:00',pessoas:2,pessoa2:''})});ck('2 pessoas sem o nome da segunda → 400',r.status===400&&r.json.erro==='pessoa2');
r=await call('POST','/api/lead',{body:lead({whatsapp:'81988880001',horario:D1+'T09:00',pessoas:2,pessoa2:'Maria',pacote:'alivio-4'})});ck('2 pessoas com pacote → 400 (pacote é individual)',r.status===400&&r.json.erro==='pacote_uma_pessoa');
r=await call('POST','/api/lead',{body:lead({whatsapp:'81988880001',horario:D1+'T09:00',pessoas:2,pessoa2:'Maria <b>'})});ck('pedido para 2 pessoas às 09:00 → 200',r.status===200,JSON.stringify(r.json));
const L2=db.raw.prepare("SELECT * FROM leads WHERE whatsapp='81988880001'").get();
ck('pedido guarda 2 pessoas, nome limpo da 2ª e preço x2 (R$ 160)',L2.pessoas===2&&L2.pessoa2==='Maria b'&&L2.valor===160,JSON.stringify(L2));
a=await call('GET','/api/agenda?mes='+mes);ck('2 pessoas ocupa 2 horas: 09:00 e 10:30 somem, 12:00 continua (intervalo de 30 min)',!a.json.dias[D1].includes('09:00')&&!a.json.dias[D1].includes('10:30')&&a.json.dias[D1].includes('12:00'),JSON.stringify(a.json.dias[D1]));
r=await call('POST','/api/lead',{body:lead({whatsapp:'81988880002',horario:D1+'T10:30'})});ck('outra pessoa às 10:30 (dentro das 2 horas) → 409',r.status===409);
a=await call('GET','/api/agenda?mes='+mes+'&pessoas=2');ck('para 2 pessoas, 12:00 continua livre',a.json.dias[D1].includes('12:00'),JSON.stringify(a.json.dias[D1]));
r=await call('POST','/api/lead',{body:lead({whatsapp:'81988880003',horario:D1+'T13:30'})});ck('1 pessoa às 13:30 → 200',r.status===200);
a=await call('GET','/api/agenda?mes='+mes+'&pessoas=2');ck('agora 12:00 não serve para 2 pessoas (precisaria até 14:30)',!(a.json.dias[D1]||[]).includes('12:00'),JSON.stringify(a.json.dias[D1]));
a=await call('GET','/api/agenda?mes='+mes);ck('mas 12:00 ainda serve para 1 pessoa',(a.json.dias[D1]||[]).includes('12:00'),JSON.stringify(a.json.dias[D1]));
r=await call('POST','/api/lead',{body:lead({whatsapp:'81988880004',horario:D1+'T12:00',pessoas:2,pessoa2:'João'})});ck('2 pessoas às 12:00 é recusado pelo servidor → 409',r.status===409);
// confirmar: cobrança única R$ 160 + 1 deslocamento
let pac=await call('POST','/api/admin/paciente',{admin:true,body:{nome:'Paciente Exemplo',whatsapp:'81988880001',endereco:'Rua A, 1',bairro:'Macaxeira'}});
const pid=pac.json.id;
r=await call('POST','/api/admin/lead',{admin:true,body:{id:L2.id,status:'Agendado',agendado:'',notas:'',deslocamento:'15'}});
const ls=db.raw.prepare("SELECT descricao,valor,referencia FROM lancamentos WHERE referencia IN (?,?) ORDER BY id").all('lead:'+L2.id,'desl:'+L2.id);
ck('confirmar gera 1 cobrança de R$ 160 (2 pessoas) e 1 deslocamento só',r.status===200&&ls.length===2&&ls[0].valor===160&&/2 pessoas/.test(ls[0].descricao)&&ls[1].valor===15,JSON.stringify(ls));
r=await call('POST','/api/admin/lead',{admin:true,body:{id:L2.id,status:'Agendado',horario:D1+'T12:00'}});ck('remarcar 2 pessoas para 12:00 (colide com 13:30) → 409',r.status===409);

console.log('\n— Ficha de saúde');
const cP=await sessao(pid);
let d=await call('GET','/api/paciente/dados',{cookie:cP});ck('paciente sem ficha recebe ficha:null',d.status===200&&d.json.ficha===null);
const avs=db.raw.prepare("SELECT texto FROM portal_avisos WHERE paciente_id=? ORDER BY id").all(pid).map(x=>x.texto);
ck('ao confirmar sem ficha, o paciente recebe o lembrete da ficha (antes do aviso de confirmação)',avs.some(t=>/ficha de saúde/.test(t))&&/Agendamento confirmado/.test(avs[avs.length-1]),JSON.stringify(avs));
r=await call('POST','/api/paciente/ficha',{cookie:cP,body:{queixa:'Dor lombar'}});ck('ficha sem consentimento → 400',r.status===400&&r.json.erro==='consentimento');
r=await call('POST','/api/paciente/ficha',{body:{aceite:true,queixa:'x'}});ck('ficha sem login → 401',r.status===401);
r=await call('POST','/api/paciente/ficha',{cookie:cP,body:{aceite:true,queixa:'Dor lombar <script>',condicoes:['pressao','medicamento','hack','pressao'],medicamentos:'Losartana',dor:7,alergias:'',regioes:'Lombar'}});
ck('ficha com consentimento → 200',r.status===200);
const fr=db.raw.prepare("SELECT * FROM fichas_saude WHERE paciente_id=?").get(pid),fd=JSON.parse(fr.dados);
ck('ficha guarda só condições conhecidas, sem repetir, e limpa o texto',JSON.stringify(fd.condicoes)==='["pressao","medicamento"]'&&fd.queixa==='Dor lombar script'&&fd.dor===7&&fr.aceite===1,fr.dados);
d=await call('GET','/api/paciente/dados',{cookie:cP});ck('o paciente vê a própria ficha',d.json.ficha&&d.json.ficha.dados.medicamentos==='Losartana');
// outro paciente não vê
let pac2=await call('POST','/api/admin/paciente',{admin:true,body:{nome:'Outra Pessoa',whatsapp:'81977770000',endereco:'Rua B',bairro:'Casa Forte'}});const c2=await sessao(pac2.json.id);
d=await call('GET','/api/paciente/dados',{cookie:c2});ck('outro paciente não vê a ficha de ninguém',d.json.ficha===null);
let ad=await call('GET','/api/admin/dados',{admin:true});ck('painel recebe só quem tem ficha e a data, sem o conteúdo',ad.json.fichas.length===1&&ad.json.fichas[0].paciente_id===pid&&!('dados' in ad.json.fichas[0])&&!JSON.stringify(ad.json).includes('Losartana'));
r=await call('POST','/api/admin/ficha',{body:{paciente_id:pid}});ck('ficha pelo painel sem login → 401',r.status===401);
r=await call('POST','/api/admin/ficha',{admin:true,body:{paciente_id:pid}});ck('a Yasmim abre a ficha no painel',r.status===200&&r.json.ficha.dados.medicamentos==='Losartana');
r=await call('POST','/api/paciente/ficha',{cookie:cP,body:{aceite:true,queixa:'Melhorou',condicoes:[]}});ck('paciente atualiza a ficha',r.status===200&&JSON.parse(db.raw.prepare("SELECT dados FROM fichas_saude WHERE paciente_id=?").get(pid).dados).queixa==='Melhorou');
const cp=await call('POST','/api/admin/copia',{admin:true,body:{parte:'dados'}});ck('a cópia de segurança inclui as fichas',cp.status===200&&cp.json.contagem.fichas_saude===1);
r=await call('POST','/api/paciente/ficha',{cookie:cP,body:{acao:'apagar'}});ck('paciente apaga a própria ficha',r.status===200&&!db.raw.prepare("SELECT 1 FROM fichas_saude WHERE paciente_id=?").get(pid));

console.log('\n— Avaliação depois do atendimento');
r=await call('POST','/api/paciente/avaliacao',{cookie:cP,body:{lead_id:L2.id,nota:5,consent:true}});ck('avaliar atendimento ainda não concluído → 404',r.status===404);
r=await call('POST','/api/admin/lead',{admin:true,body:{id:L2.id,status:'Concluído',agendado:D1+'T09:00'}});ck('concluir atendimento',r.status===200);
const ult=db.raw.prepare("SELECT texto FROM portal_avisos WHERE paciente_id=? ORDER BY id DESC LIMIT 1").get(pid).texto;ck('ao concluir, o aviso pede a avaliação',/Avaliar/.test(ult),ult);
d=await call('GET','/api/paciente/dados',{cookie:cP});ck('Área do Paciente lista o atendimento para avaliar',d.json.avaliar.length===1&&d.json.avaliar[0].id===L2.id);
r=await call('POST','/api/paciente/avaliacao',{cookie:c2,body:{lead_id:L2.id,nota:5,consent:true}});ck('outro paciente não avalia atendimento alheio → 404',r.status===404);
r=await call('POST','/api/paciente/avaliacao',{cookie:cP,body:{lead_id:L2.id,nota:5}});ck('sem autorização de publicação → 400',r.status===400);
r=await call('POST','/api/paciente/avaliacao',{cookie:cP,body:{lead_id:L2.id,nota:9,consent:true}});ck('nota fora de 1 a 5 → 400',r.status===400);
r=await call('POST','/api/paciente/avaliacao',{cookie:cP,body:{lead_id:L2.id,nota:5,comentario:'Ótimo!',consent:true}});ck('avaliação enviada; sem link do Google, não oferece o Google',r.status===200&&r.json.google==='');
const rv=db.raw.prepare("SELECT * FROM reviews WHERE lead_id=?").get(L2.id);ck('avaliação entra para aprovação, com primeiro nome e nome comercial',rv&&rv.aprovada===0&&rv.nome==='Paciente'&&rv.atendimento==='Alívio e Recuperação');
r=await call('POST','/api/paciente/avaliacao',{cookie:cP,body:{lead_id:L2.id,nota:4,consent:true}});ck('avaliar o mesmo atendimento de novo → 409',r.status===409);
d=await call('GET','/api/paciente/dados',{cookie:cP});ck('depois de avaliar, o pedido some da Área do Paciente',d.json.avaliar.length===0);
r=await call('POST','/api/admin/google',{admin:true,body:{url:'https://exemplo.com/avaliar'}});ck('link que não é do Google → 400',r.status===400);
r=await call('POST','/api/admin/google',{admin:true,body:{url:'javascript:alert(1)'}});ck('link javascript: → 400',r.status===400);
r=await call('POST','/api/admin/google',{admin:true,body:{url:'https://g.page/r/ABC123/review'}});ck('salvar link do Google',r.status===200);
ad=await call('GET','/api/admin/dados',{admin:true});ck('painel e site recebem o link',ad.json.google_avaliar==='https://g.page/r/ABC123/review'&&(await call('GET','/api/public')).json.google==='https://g.page/r/ABC123/review');
db.raw.prepare("DELETE FROM reviews").run();
r=await call('POST','/api/paciente/avaliacao',{cookie:cP,body:{lead_id:L2.id,nota:5,consent:true}});ck('nota 5 com link salvo: oferece avaliar no Google',r.status===200&&r.json.google==='https://g.page/r/ABC123/review');
db.raw.prepare("DELETE FROM reviews").run();
r=await call('POST','/api/paciente/avaliacao',{cookie:cP,body:{lead_id:L2.id,nota:3,consent:true}});ck('nota 3: não manda para o Google',r.status===200&&r.json.google==='');

console.log('\n— Lista de espera');
r=await call('POST','/api/espera',{body:{nome:'Ana',whatsapp:'81966660000',servico:'Relaxamento',turno:'Noite',bairro:'Boa Viagem',consent:false,cf:'t'}});ck('sem consentimento → 400',r.status===400);
r=await call('POST','/api/espera',{body:{nome:'Ana',whatsapp:'123',consent:true,cf:'t'}});ck('WhatsApp inválido → 400',r.status===400);
r=await call('POST','/api/espera',{body:{nome:'Ana',whatsapp:'(81) 96666-0000',servico:'Relaxamento',turno:'Noite',bairro:'Boa Viagem',consent:true,cf:'t'}});ck('entrar na lista pelo site → 200',r.status===200);
r=await call('POST','/api/espera',{body:{nome:'Ana Souza',whatsapp:'5581966660000',turno:'Tarde',consent:true,cf:'t'}});ck('mesmo WhatsApp de novo atualiza (não duplica)',r.status===200&&db.raw.prepare("SELECT COUNT(*) n FROM lista_espera").get().n===1&&db.raw.prepare("SELECT turno FROM lista_espera").get().turno==='Tarde');
r=await call('POST','/api/paciente/espera',{cookie:c2,body:{servico:'Recuperação Integrada',turno:'Manhã'}});ck('entrar na lista pela Área do Paciente',r.status===200);
d=await call('GET','/api/paciente/dados',{cookie:c2});ck('a Área do Paciente mostra que está na lista',d.json.espera&&d.json.espera.turno==='Manhã');
ad=await call('GET','/api/admin/dados',{admin:true});ck('painel vê as 2 pessoas na lista',ad.json.espera.length===2);
const D2=addDias(8);
r=await call('POST','/api/admin/horarios',{admin:true,body:{acao:'abrir',itens:[{dia:D2,hora:'09:00'}]}});
ck('abrir horários avisa quem tem Área do Paciente e conta a lista',r.status===200&&r.json.espera===2&&r.json.espera_avisados===1&&/novos horários/i.test(db.raw.prepare("SELECT texto FROM portal_avisos WHERE paciente_id=? ORDER BY id DESC LIMIT 1").get(pac2.json.id).texto),JSON.stringify(r.json));
r=await call('POST','/api/admin/horarios',{admin:true,body:{acao:'abrir',itens:[{dia:D2,hora:'10:30'}]}});ck('não repete o aviso em menos de 12 horas',r.json.espera_avisados===0);
r=await call('POST','/api/lead',{body:lead({whatsapp:'81966660000',nome:'Ana',turno:'Noite'})});ck('quem pede atendimento sai da lista sozinho',r.status===200&&db.raw.prepare("SELECT status FROM lista_espera WHERE whatsapp='81966660000'").get().status==='agendou');
r=await call('POST','/api/paciente/espera',{cookie:c2,body:{acao:'sair'}});ck('paciente sai da lista',r.status===200&&(await call('GET','/api/paciente/dados',{cookie:c2})).json.espera===null);
const eid=db.raw.prepare("SELECT id FROM lista_espera ORDER BY id LIMIT 1").get().id;
r=await call('POST','/api/admin/espera',{admin:true,body:{id:eid,acao:'apagar_tudo'}});ck('ação inválida no painel → 400',r.status===400);
r=await call('POST','/api/admin/espera',{admin:true,body:{id:eid,acao:'remover'}});ck('Yasmim remove da lista',r.status===200);
r=await call('POST','/api/admin/espera',{body:{id:eid,acao:'remover'}});ck('sem login → 401',r.status===401);
console.log('\n'+pass+' passaram; '+fail+' falharam.');process.exit(fail?1:0);
