
var D=null,ST=["Novo","Em contato","Agendado","Concluído","Cancelado","Não compareceu"],LB={"Novo":"Aguardando confirmação","Agendado":"Confirmado"},lb=function(x){return LB[x]||x},F={q:"",sv:"",bi:"",st:""};
var $=function(i){return document.getElementById(i)};
var ATS={key:"",widget:null,ready:false,loading:false};
function initAdminTurnstile(){if(ATS.started)return;ATS.started=true;
 fetch("/api/public",{cache:"no-store"}).then(function(r){if(!r.ok)throw 0;return r.json()}).then(function(d){
  if(d&&d.t2){$("l2").hidden=false;$("l2c").required=true}if(!d||!d.ts)throw 0;ATS.key=d.ts;
  function render(){if(!window.turnstile||ATS.widget!==null)return;try{ATS.widget=window.turnstile.render("#login-ts",{sitekey:ATS.key,theme:"auto",callback:function(){}, "expired-callback":function(){}, "error-callback":function(){}});ATS.ready=true}catch(e){ATS.ready=false}}
  if(window.turnstile){render();return}
  if(ATS.loading)return;ATS.loading=true;
  var s=document.createElement("script");s.src="https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";s.async=true;s.defer=true;s.onload=render;s.onerror=function(){ATS.ready=false};document.head.appendChild(s);
 }).catch(function(){ATS.ready=false;ATS.started=false});
}
function adminToken(){try{return ATS.ready&&window.turnstile?window.turnstile.getResponse(ATS.widget):""}catch(e){return""}}
function resetAdminToken(){try{if(ATS.ready&&window.turnstile)window.turnstile.reset(ATS.widget)}catch(e){}}
function h(t,a,c){var e=document.createElement(t);for(var k in a||{}){if(k==="class")e.className=a[k];else if(k.slice(0,2)==="on")e[k]=a[k];else if(k==="value")e.value=a[k];else e.setAttribute(k,a[k])}[].concat(c==null?[]:c).forEach(function(x){e.appendChild(typeof x==="object"?x:document.createTextNode(String(x)))});return e}
var LOGGED=false;
function api(u,b){return fetch(u,{method:b?"POST":"GET",credentials:"same-origin",headers:{"content-type":"application/json"},body:b?JSON.stringify(b):undefined}).then(function(r){return r.json().catch(function(){return {erro:"resposta_invalida"}}).then(function(d){if(r.status===401){sair(false);var e4=new Error("Sessão administrativa expirada. Entre novamente.");e4.status=401;throw e4}if(!r.ok){var er=new Error(d.erro||("Falha HTTP "+r.status));er.status=r.status;throw er}return d})})}
function uploadApi(u,form){return fetch(u,{method:"POST",credentials:"same-origin",body:form}).then(function(r){return r.json().catch(function(){return{erro:"resposta_invalida"}}).then(function(d){if(r.status===401){sair(false);var e4=new Error("Sessão administrativa expirada. Entre novamente.");e4.status=401;throw e4}if(!r.ok)throw new Error(d.erro||"Falha no envio do comprovante.");return d})})}
function showLogin(){$("boot").hidden=true;$("app").hidden=true;$("login").hidden=false;initAdminTurnstile()}
function load(){return api("/api/admin/dados").then(function(d){D=d;LOGGED=true;$("boot").hidden=true;$("login").hidden=true;$("app").hidden=false;render()}).catch(function(e){if(e&&(e===401||e.status===401))return;if(LOGGED){alert("Não foi possível atualizar os dados. Verifique a conexão e tente de novo.");return}$("login").hidden=true;$("boot").hidden=false;$("bootmsg").textContent="Não foi possível carregar o painel"+(e&&e.status?" (erro "+e.status+(e.message?": "+e.message:"")+")":"")+". Verifique a conexão e tente de novo.";$("bootretry").hidden=false})}
function sair(revogar){if(revogar&&LOGGED){fetch("/api/admin/logout",{method:"POST",credentials:"same-origin",headers:{"content-type":"application/json"},body:"{}",keepalive:true}).catch(function(){})}LOGGED=false;D=null;try{localStorage.removeItem("ya_tk");sessionStorage.removeItem("ya_tk")}catch(e){}$("lk").value="";$("l2c").value="";showLogin()}
$("lgf").onsubmit=function(e){e.preventDefault();var er=$("err"),bt=e.target.querySelector(".lg-go"),mt=$("lm").checked,cf=adminToken();er.className="";er.textContent="";
 if(!ATS.key||!ATS.ready||!cf){er.textContent="Conclua a verificação de segurança antes de entrar. Se ela não aparecer, atualize a página.";return}
 bt.disabled=true;
 fetch("/api/admin/login",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({usuario:$("lu").value,senha:$("lk").value,totp:$("l2c").value,manter:mt,cf:cf})}).then(function(r){if(r.status===429)throw"Muitas tentativas. Aguarde alguns minutos e tente de novo.";if(r.status===403)throw"Falha na verificação de segurança. Faça a verificação novamente.";if(!r.ok)throw"Usuário ou senha incorretos.";return r.json()}).then(function(){return load()}).catch(function(m){er.textContent=typeof m==="string"?m:"Não foi possível entrar. Tente novamente."}).then(function(){resetAdminToken();bt.disabled=false})};
$("olho").onclick=function(){var k=$("lk"),v=k.type==="password";k.type=v?"text":"password";this.setAttribute("aria-label",v?"Ocultar senha":"Mostrar senha")};
$("esq").onclick=function(e){e.preventDefault();$("err").className="ok";$("err").textContent="A senha é definida no Cloudflare. Peça a quem cuida do site para criar uma nova."};
$("sair").onclick=function(){sair(true)};
function tema(t){if(t)localStorage.setItem("ya_tema",t);var e=localStorage.getItem("ya_tema")==="escuro";document.documentElement.dataset.tema=e?"escuro":"";$("tema2").textContent=e?"Tema claro":"Tema escuro"}
$("tema1").onclick=$("tema2").onclick=function(){tema(localStorage.getItem("ya_tema")==="escuro"?"claro":"escuro")};tema();
document.querySelectorAll(".tabs button").forEach(function(b){b.onclick=function(){document.querySelectorAll(".tabs button").forEach(function(x){x.classList.toggle("on",x===b)});["p","s","h","a","m","c","f","i"].forEach(function(i){$(i).hidden=i!==b.dataset.t})}});
function wl(l,t){var d=l.whatsapp;if(d.indexOf("55")!==0||d.length<12)d="55"+d;return "https://wa.me/"+d+"?text="+encodeURIComponent(t)}
function fa(l){var p=l.servico&&!/informa/i.test(l.servico)?" o atendimento de "+l.servico:" o seu atendimento";return wl(l,"Olá, "+l.nome.split(" ")[0]+"! Tudo bem? Aqui é a Yasmim. Foi um prazer realizar"+p+". Sua opinião é muito importante para mim: se puder, deixe sua avaliação neste link: "+location.origin+"/#avaliacoes . Agradeço desde já!")}
function msi(o){var d=Math.floor((Date.now()-o.u)/864e5),p=o.s&&!/informa/i.test(o.s)?" o atendimento de "+o.s:" um atendimento";return "Olá, "+o.n.split(" ")[0]+"! Tudo bem? Aqui é a Yasmim. Há "+d+" dias você realizou"+p+" comigo. Gostaria de saber como você tem se sentido e se tem interesse em agendar uma nova sessão. Fico à disposição!"}
var PS=0,SVC=[["Massagem relaxante + Ventosaterapia",50],["Liberação miofascial + Ventosaterapia",80],["Ventosa + Liberação + Dry needling",100]];
function brl(v){return "R$ "+(+v||0).toLocaleString("pt-BR",{minimumFractionDigits:2,maximumFractionDigits:2})}
function crc(s){var c=65535;for(var i=0;i<s.length;i++){c^=s.charCodeAt(i)<<8;for(var j=0;j<8;j++)c=c&32768?((c<<1)^4129)&65535:(c<<1)&65535}return("000"+c.toString(16).toUpperCase()).slice(-4)}
function tl(id,v){v=String(v);return id+("0"+v.length).slice(-2)+v}
function normalizarChavePix(ch,tipo){var x=String(ch||"").trim();if(!x)return"";if(tipo==="celular"){var d=x.replace(/\D/g,"");if(d.indexOf("55")===0&&d.length>=12)return"+"+d;return d.length===10||d.length===11?"+55"+d:x.replace(/[\s().-]/g,"")}if(tipo==="cpf"||tipo==="cnpj")return x.replace(/\D/g,"");if(tipo==="email")return x.toLowerCase();if(tipo==="aleatoria")return x.toLowerCase();return x}
function validarChavePix(ch,tipo){var x=normalizarChavePix(ch,tipo);if(tipo==="celular")return /^\+55\d{10,11}$/.test(x);if(tipo==="cpf")return /^\d{11}$/.test(x);if(tipo==="cnpj")return /^\d{14}$/.test(x);if(tipo==="email")return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(x);if(tipo==="aleatoria")return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(x);return false}
function pix(ch,nome,v){var chave=normalizarChavePix(ch),nm=String(nome||"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/[^A-Za-z0-9 ]/g,"").replace(/\s+/g," ").trim().toUpperCase().slice(0,25)||"YASMIM",valor=(+v).toFixed(2),p=tl("00","01")+tl("01","11")+tl("26",tl("00","br.gov.bcb.pix")+tl("01",chave))+tl("52","0000")+tl("53","986")+tl("54",valor)+tl("58","BR")+tl("59",nm)+tl("60","RECIFE")+tl("62",tl("05","***"))+"6304";return p+crc(p)}
/* pac() e finAll() agora ficam em admin-ui.js (interface reformulada). */
function refn(c){var x=((D&&D.indicacoes)||[]).filter(function(i){return i.codigo===c})[0];return x?x.nome+" ("+c+")":c}
var QT=[["instagram","Instagram (bio)"],["panfleto","Panfleto"],["cartao","Cartão de visita"],["adesivo","Adesivo"],["whatsapp","WhatsApp"],["google","Google"],["outro","Outro"]];
function qrd(tag){var q=qrcode(0,"M");q.addData(location.origin+"/?o="+tag);q.make();var n=q.getModuleCount(),s=10,m=4,c=document.createElement("canvas");c.width=c.height=(n+2*m)*s;var x=c.getContext("2d");x.fillStyle="#fff";x.fillRect(0,0,c.width,c.height);x.fillStyle="#1F2A17";for(var r=0;r<n;r++)for(var k=0;k<n;k++)if(q.isDark(r,k))x.fillRect((k+m)*s,(r+m)*s,s,s);return c}
function ind(){var e=$("i");e.textContent="";
 var B=D.beneficio||{ativo:0,texto:""},bt=h("textarea",{rows:"3",style:"width:100%",maxlength:"300",placeholder:"Descreva o benefício que vou oferecer aos pacientes."}),ba=h("input",{type:"checkbox"});bt.value=B.texto||"";ba.checked=!!B.ativo;
 var sv=function(u,b){api(u,b).then(function(){load()}).catch(function(){alert("Não foi possível salvar.")})};
 var cf=h("div",{class:"k"},[h("h3",0,"Indique e ganhe (site)"),h("p",0,"Defina o benefício que aparece no site. Enquanto estiver desligado, a seção não aparece."),bt,h("label",0,[ba," Mostrar no site"]),h("button",{class:"s",onclick:function(){sv("/api/admin/beneficio",{ativo:ba.checked,texto:bt.value})}},"Salvar")]);
 var nm=h("input",{placeholder:"Nome do paciente"}),wp=h("input",{placeholder:"WhatsApp (DDD + número)",inputmode:"tel"});
 var gc=h("div",{class:"k"},[h("h3",0,"Gerar código de indicação"),nm,wp,h("button",{class:"s",onclick:function(){if(!nm.value.trim())return alert("Informe o nome.");sv("/api/admin/indicacao",{nome:nm.value,whatsapp:wp.value})}},"Gerar código"),h("small",0,"O código novo aparece na lista abaixo, com o botão de enviar pelo WhatsApp.")]);
 var sel=h("select",0,QT.map(function(x){return h("option",{value:x[0]},x[1])})),pv=h("div",{style:"margin:10px 0"}),dl=h("a",{class:"b",style:"display:inline-block"},"Baixar PNG"),lk=h("small",0,"");
 var up=function(){var c=qrd(sel.value);c.style.width="180px";c.style.height="180px";pv.textContent="";pv.appendChild(c);dl.href=c.toDataURL("image/png");dl.download="qr-yasmim-"+sel.value+".png";lk.textContent=location.origin+"/?o="+sel.value};sel.onchange=up;
 var qc=h("div",{class:"k"},[h("h3",0,"QR code do site"),h("p",0,"Escolha onde o QR será usado. Quem entrar por ele já aparece com essa origem no formulário."),sel,pv,lk,h("br"),dl]);up();
 var mi=function(i){return "Olá, "+i.nome.split(" ")[0]+"! Tudo bem? Aqui é a Yasmim. Criei seu código de indicação: "+i.codigo+". Quem usar esse código ao solicitar um atendimento no meu site conta como indicação sua."+(B.ativo&&B.texto?" "+B.texto.replace(/[.!?\s]*$/,"."):"")+" Obrigada por confiar no meu trabalho!"};
 var lt=h("table",0,[h("tr",0,["Paciente","Código","Indicados","Concluídos",""].map(function(x){return h("th",0,x)}))]);
 (D.indicacoes||[]).forEach(function(i){lt.appendChild(h("tr",0,[h("td",0,i.nome),h("td",0,i.codigo),h("td",0,i.n),h("td",0,i.c),h("td",0,[i.whatsapp?h("a",{class:"b",href:wl(i,mi(i)),target:"_blank",rel:"noopener"},"WhatsApp"):"",h("button",{class:"r",style:"margin-left:6px",onclick:function(){if(confirm("Excluir o código "+i.codigo+" ("+i.nome+")? Ele deixa de valer para novas solicitações. As solicitações já recebidas com esse código continuam no histórico. Esta ação não pode ser desfeita.")){api("/api/admin/indicacao",{codigo:i.codigo,apagar:1}).then(function(){load()}).catch(function(){alert("Não foi possível excluir o código.")})}}},"Excluir")])]))});
 e.appendChild(h("div",{class:"hd"},[h("div",0,[h("h1",0,"Indicações e QR"),h("span",0,"Códigos de indicação, benefício e QR codes do site.")])]));
 e.appendChild(h("div",{class:"g2"},[cf,gc,qc]));
 e.appendChild(h("div",{class:"k"},[h("h3",0,"Códigos criados"),(D.indicacoes||[]).length?lt:h("span",0,"Nenhum código criado ainda.")]))}
/* Solicitação → paciente com acesso, num clique: cria a ficha (se faltar), confirma o pedido, gera o convite da Área do Paciente (se ainda não tem senha) e abre o WhatsApp com tudo pronto. */
function waNum(w){var d=String(w||"").replace(/\D/g,"");return d.indexOf("55")===0&&d.length>=12?d:"55"+d}
function pacDoLead(l){if(l.paciente_id)return Number(l.paciente_id);var w=String(l.whatsapp||"").replace(/\D/g,""),p=(D.pacientes||[]).filter(function(x){var a=String(x.whatsapp||"").replace(/\D/g,"");return a===w||a==="55"+w||"55"+a===w})[0];return p?Number(p.id):0}
function temAcesso(pid){return pid>0&&(D.contas||[]).map(Number).indexOf(pid)>=0}
function quandoL(l,agv){if(l.hdia)return l.hdia.split("-").reverse().join("/")+" às "+l.hhora;var a=String(agv||l.agendado||"");if(!a)return "";return a.slice(8,10)+"/"+a.slice(5,7)+"/"+a.slice(0,4)+(a.length>10?" às "+a.slice(11,16):"")}
function acessoLead(l,c,bt){
 var jaConf=l.status==="Agendado",quando=quandoL(l,c.ag.value);
 if(!jaConf&&!quando){alert("Escolha a data e a hora do atendimento antes de confirmar.");return}
 var pid0=pacDoLead(l),acesso0=temAcesso(pid0);
 if(!confirm((jaConf?"":"Confirmar o pedido de "+l.nome+" para "+quando+".\n")+(pid0?"":"Criar a ficha do paciente.\n")+(acesso0?"":"Gerar o convite da Área do Paciente (vale 48 horas, uso único).\n")+"Abrir o WhatsApp com a mensagem pronta.\n\nContinuar?"))return;
 var win=window.open("about:blank","_blank");try{if(win)win.opener=null}catch(e){}
 bt.disabled=true;var pid=pid0,url="";
 (pid?Promise.resolve({id:pid}):api("/api/admin/paciente",{nome:l.nome,whatsapp:l.whatsapp,endereco:l.endereco,bairro:l.bairro}))
 .then(function(r){pid=Number(r.id);if(jaConf)return;return api("/api/admin/lead",{id:l.id,status:"Agendado",agendado:c.ag.value,notas:c.nt.value,deslocamento:c.dl.value})})
 .then(function(){if(acesso0)return;return api("/api/admin/convite",{paciente_id:pid}).then(function(r){url=r.url}).catch(function(er){if(!er||er.status!==409)throw er})})
 .then(function(){return load()})
 .then(function(){
  var L=(D.leads||[]).filter(function(x){return x.id===l.id})[0]||l,q=quandoL(L,L.agendado),
   cs=(D.lancamentos||[]).filter(function(x){return(x.referencia==="lead:"+l.id||x.referencia==="desl:"+l.id)&&x.status==="pendente"}),
   v=cs.reduce(function(n,x){return n+(Number(x.valor)||0)},0),
   txt="Olá, "+String(l.nome).split(" ")[0]+"! Aqui é a Yasmim. Seu atendimento de "+L.servico+" está confirmado"+(q?" para "+q:"")+"."+
   (Number(L.deslocamento)>0?" O deslocamento ficou em R$ "+Number(L.deslocamento).toFixed(2).replace(".",",")+".":"")+
   (v>0?" O valor total é R$ "+v.toFixed(2).replace(".",",")+", por Pix: o código e o envio do comprovante ficam na sua Área do Paciente.":"")+
   (url?"\n\nCrie sua senha da Área do Paciente por este link (individual, vale 48 horas e só pode ser usado uma vez):\n"+url+"\n\nDepois, é só entrar com seu WhatsApp e a senha para acompanhar seus atendimentos, pagamentos e avisos.":"\n\nVocê acompanha tudo na sua Área do Paciente: "+location.origin+"/paciente");
  var wa="https://wa.me/"+waNum(l.whatsapp)+"?text="+encodeURIComponent(txt);
  if(win)win.location.href=wa;else prompt("Copie a mensagem e envie pelo WhatsApp:",txt);
 })
 .catch(function(er){if(win)win.close();alert(er&&er.message==="horario_indisponivel"?"Esse horário já está ocupado por outro pedido.":er&&er.message==="whatsapp_em_uso"?"Esse WhatsApp já pertence a outro paciente.":"Não foi possível concluir. Nada foi enviado; confira o pedido e tente de novo.");load()})
 .then(function(){bt.disabled=false});
}
function fz(l){var d=l.whatsapp;if(d.indexOf("55")!==0||d.length<12)d="55"+d;return "https://wa.me/"+d+"?text="+encodeURIComponent("Olá, "+l.nome.split(" ")[0]+"! Aqui é a Yasmim. "+fzh(l))}
function faseA(l){var cs=(D.lancamentos||[]).filter(function(x){return (x.referencia==="lead:"+l.id||x.referencia==="desl:"+l.id)&&x.status!=="cancelado"}),pend=cs.some(function(x){return x.status==="pendente"&&Number(x.valor)>0}),conf=cs.some(function(x){return x.status==="comprovante_enviado"}),pago=cs.length&&cs.every(function(x){return x.status==="pago"||x.status==="incluido_no_pacote"||Number(x.valor)===0});
 if(l.status==="Novo"||l.status==="Em contato")return "solicitado · aguardando sua confirmação";if(l.status==="Agendado")return pend?"confirmado · aguardando pagamento":conf?"pagamento enviado · conferir":pago?"pago · aguardando o atendimento":"confirmado";if(l.status==="Concluído")return "concluído";return lb(l.status).toLowerCase()}
function pgL(l){var FS={pendente:"a receber",comprovante_enviado:"comprovante enviado, conferir",pago:"pago",incluido_no_pacote:"no pacote",cancelado:"cancelado"};var cs=(D.lancamentos||[]).filter(function(x){return x.referencia==="lead:"+l.id||x.referencia==="desl:"+l.id});
 if(!cs.length){if(l.status==="Agendado"&&!l.paciente_id)return h("div",{class:"hzl"},"Pagamento: este pedido não está ligado a um paciente cadastrado. Clique em Cadastrar paciente: a cobrança (Pix) é gerada na hora, na área dele.");return ""}
 var box=h("div",{class:"hzl"},"Pagamento: "+cs.map(function(x){return x.descricao.split(" – ")[0]+" R$ "+Number(x.valor).toFixed(2).replace(".",",")+" ("+(FS[x.status]||x.status)+")"}).join(" · "));
 cs.filter(function(x){return x.status==="comprovante_enviado"}).forEach(function(x){if(window.__ui&&__ui.lancModal)box.appendChild(h("button",{class:"b",type:"button",style:"margin-left:8px",onclick:function(){__ui.lancModal(x.id)}},"Conferir comprovante"))});return box}
function fzh(l){var hr=l.hdia?l.hdia.split("-").reverse().join("/")+" às "+l.hhora:"",dl=Number(l.deslocamento)>0?" O deslocamento ficou em R$ "+Number(l.deslocamento).toFixed(2).replace(".",",")+".":"";if(l.status==="Agendado"&&hr)return "Seu atendimento de "+l.servico+" está confirmado para "+hr+"."+dl+" O pagamento por Pix é feito depois da confirmação; eu aviso por aqui. Combinado?";if(hr)return "Recebi seu pedido de "+l.servico+" para "+hr+". Deixei esse horário reservado para você. Posso confirmar?";return "Recebi sua solicitação de "+l.servico+". Vamos combinar o atendimento?"}
function dt(x){return new Date(x).toLocaleString("pt-BR",{dateStyle:"short",timeStyle:"short"})}
function fm(w){return w.length>=11?"("+w.slice(-11,-9)+") "+w.slice(-9,-4)+"-"+w.slice(-4):w}
function render(){painel();sol();aval();msgs();pac();finAll();ind();if(window.horarios)horarios();if(window.badges)badges()}
var PD=30;
function painel(){var p=$("p");p.textContent="";
 var now=Date.now(),DAY=864e5,base=new Date((D.hoje||new Date().toISOString().slice(0,10))+"T00:00:00Z").getTime(),M={};D.vis.forEach(function(x){M[x.dia]=x});
 var ser=function(k,o,n){var a=[];for(var i=o+n-1;i>=o;i--){var x=M[new Date(base-i*DAY).toISOString().slice(0,10)];a.push(x?+x[k]||0:0)}return a},sum=function(a){return a.reduce(function(s,x){return s+x},0)};
 var inL=function(o,n){return D.leads.filter(function(l){return l.criado>=now-(o+n)*DAY&&l.criado<now-o*DAY})},L=inL(0,PD),Lp=inL(PD,PD);
 var vu=ser("unicos",0,PD),vp=ser("unicos",PD,PD),wc=ser("wa",0,PD),wp=ser("wa",PD,PD),sl=[];for(var i=PD-1;i>=0;i--)sl.push(inL(i,1).length);
 var vis=sum(vu),wa=sum(wc),sol=L.length,pc=function(a,b){return b?Math.round(a/b*100)+"%":"–"};
 var dl=function(c,q){if(!q)return"";var d=Math.round((c-q)/q*100);return h("em",{class:d>=0?"up":"dn"},(d>=0?"↑ ":"↓ ")+Math.abs(d)+"%")};
 var sv=function(a){var m=Math.max.apply(null,a.concat([1])),n=Math.max(a.length-1,1),d=document.createElement("div");d.className="sp";d.innerHTML='<svg viewBox="0 0 120 34" preserveAspectRatio="none"><polyline fill="none" stroke="#B8A06A" stroke-width="2" points="'+a.map(function(v,i){return(i/n*120).toFixed(1)+","+(32-v/m*28).toFixed(1)}).join(" ")+'"/></svg>';return d};
 var kp=function(t,v,d,a){return h("div",{class:"k"},[h("span",0,t),h("b",0,v),d||"",a?sv(a):""])};
 var S=function(s){return L.filter(function(l){return s.indexOf(l.status)>-1})},cn=S(["Concluído"]),ct=S(["Em contato","Agendado","Concluído"]).length,ag=S(["Agendado","Concluído"]).length,ca=S(["Cancelado"]).length;
 var pr=function(l){var t=l.servico||"";return /dry/i.test(t)?100:/miofascial/i.test(t)?80:/ventosa/i.test(t)?50:80},tot=function(a){return a.reduce(function(s,l){return s+pr(l)},0)},R$=function(v){return "R$ "+v.toLocaleString("pt-BR")};
 var av=D.reviews.filter(function(r){return r.aprovada}),nota=av.length?(av.reduce(function(a,r){return a+r.nota},0)/av.length).toFixed(1).replace(".",","):"–";
 var novos=D.leads.filter(function(l){return l.status==="Novo"}).length;document.querySelector("[data-t=s]").textContent="Solicitações"+(novos?" ("+novos+")":"");
 p.appendChild(h("div",{class:"hd"},[h("div",0,[h("h1",0,"Olá, Yasmim!"),h("span",0,"Resumo do desempenho do seu site.")]),h("div",{class:"pd"},[7,30,90].map(function(x){return h("button",{class:PD==x?"on":"",onclick:function(){PD=x;painel()}},x+" dias")}))]));
 p.appendChild(h("div",{class:"k4"},[kp("Visitantes",vis,dl(vis,sum(vp)),vu),kp("Solicitações",sol,dl(sol,Lp.length),sl),kp("Cliques no WhatsApp",wa,dl(wa,sum(wp)),wc),kp("Conversão visita → solicitação",pc(sol,vis)),kp("Avaliação média ("+av.length+")",nota)]));
 // Indicadores operacionais e financeiros calculados exclusivamente a partir dos registros reais.
 var allSessions=D.sessoes||[],periodSessions=allSessions.filter(function(x){var d=new Date(String(x.data||"")+"T00:00:00Z").getTime();return Number.isFinite(d)&&d>=base-(PD-1)*DAY&&d<base+DAY});
 var periodLedger=(D.lancamentos||[]).filter(function(x){var t=Number(x.criado)||0;return t>=base-(PD-1)*DAY&&t<base+DAY});
 var received=periodLedger.filter(function(x){return x.status==="pago"}).reduce(function(a,x){return a+(Number(x.valor)||0)},0);
 var outstanding=periodLedger.filter(function(x){return ["pendente","comprovante_enviado"].includes(x.status)}).reduce(function(a,x){return a+(Number(x.valor)||0)},0);
 var activePackages=(D.pacotes||[]).filter(function(x){return Number(x.ativo)!==0}).length;
 var moneyFmt=function(v){return "R$ "+Number(v||0).toLocaleString("pt-BR",{minimumFractionDigits:2,maximumFractionDigits:2})};
 p.appendChild(h("div",{class:"k4"},[
  kp("Pacientes cadastrados",String((D.pacientes||[]).length)),
  kp("Pacotes ativos",String(activePackages)),
  kp("Atendimentos no período",String(periodSessions.length)),
  kp("Recebido no período",moneyFmt(received)),
  kp("Pendente no período",moneyFmt(outstanding))
 ]));
 var fd=function(i){return new Date(base-i*DAY).toLocaleDateString("pt-BR",{day:"2-digit",month:"2-digit",timeZone:"UTC"})};
 var W=640,H2=210,n=Math.max(vu.length-1,1),mx=Math.max.apply(null,vu.concat(wc).concat([1])),y=function(v){return H2-24-(v/mx)*(H2-48)},pts=function(a){return a.map(function(v,i){return(i/n*W).toFixed(1)+","+y(v).toFixed(1)}).join(" ")},pvis=pts(vu),pwa=pts(wc),cd=document.createElement("div");cd.className="dashboard-chart";
 var grid=[0,1,2,3].map(function(i){var yy=H2-24-i*(H2-48)/3,val=Math.round(mx*i/3);return'<line x1="0" y1="'+yy+'" x2="'+W+'" y2="'+yy+'" stroke="#D6C9AE" stroke-dasharray="3 5"/><text x="-8" y="'+(yy+4)+'" text-anchor="end" fill="#5E6650" font-size="11">'+val+'</text>'}).join("");
 var labs=[0,Math.round(n/3),Math.round(2*n/3),n].filter(function(v,i,a){return a.indexOf(v)===i}).map(function(i){return'<text x="'+(i/n*W)+'" y="'+(H2+15)+'" text-anchor="'+(i===0?"start":i===n?"end":"middle")+'" fill="#5E6650" font-size="11">'+fd(PD-1-i)+'</text>'}).join("");
 cd.innerHTML='<svg viewBox="-24 0 '+(W+24)+' '+(H2+24)+'" role="img" aria-label="Gráfico de visitantes e cliques no WhatsApp por dia"><defs><linearGradient id="visArea" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#526B45" stop-opacity=".22"/><stop offset="1" stop-color="#526B45" stop-opacity="0"/></linearGradient></defs>'+grid+'<polygon fill="url(#visArea)" points="0,'+H2+' '+pvis+' '+W+','+H2+'"/><polyline fill="none" stroke="#526B45" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" points="'+pvis+'"/><polyline fill="none" stroke="#B8A06A" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" points="'+pwa+'"/>'+labs+'</svg>';
 var leg=h("div",{class:"chart-legend"},[h("span",0,[h("i",{style:"background:#526B45"}),"Visitantes: "+vis]),h("span",0,[h("i",{style:"background:#B8A06A"}),"Cliques no WhatsApp: "+wa])]);
 var sts=ST,tb=h("table",0,[h("tr",0,["Nome","Serviço","Status","Data"].map(function(x){return h("th",0,x)}))]);
 D.leads.slice(0,6).forEach(function(l){tb.appendChild(h("tr",0,[h("td",0,l.nome),h("td",0,(l.servico||"").split(" +")[0]),h("td",0,h("span",{class:"tag s"+sts.indexOf(l.status)},lb(l.status))),h("td",0,dt(l.criado).slice(0,5))]))});
 if(!D.leads.length)tb.appendChild(h("tr",0,h("td",{colspan:4},"Nenhuma solicitação ainda.")));
 p.appendChild(h("div",{class:"g2"},[h("div",{class:"k"},[h("h3",0,"Desempenho diário"),leg,cd]),h("div",{class:"k"},[h("h3",0,"Solicitações recentes"),tb])]));
 // Gráfico financeiro interativo: passe o cursor sobre os pontos para consultar cada dia.
 var revByDay={},pendByDay={},sessByDay={};
 periodLedger.forEach(function(x){var key=new Date(Number(x.criado)||0).toISOString().slice(0,10);if(x.status==="pago")revByDay[key]=(revByDay[key]||0)+(Number(x.valor)||0);else if(["pendente","comprovante_enviado"].includes(x.status))pendByDay[key]=(pendByDay[key]||0)+(Number(x.valor)||0)});
 periodSessions.forEach(function(x){var key=String(x.data||"");if(key)sessByDay[key]=(sessByDay[key]||0)+1});
 var revSeries=[],pendSeries=[],sessSeries=[];
 for(var ri=PD-1;ri>=0;ri--){var key=new Date(base-ri*DAY).toISOString().slice(0,10);revSeries.push(revByDay[key]||0);pendSeries.push(pendByDay[key]||0);sessSeries.push(sessByDay[key]||0)}
 var maxRev=Math.max.apply(null,revSeries.concat(pendSeries).concat([1])),rw=640,rh=190,rn=Math.max(PD-1,1),ry=function(v){return rh-24-(v/maxRev)*(rh-48)},rpts=function(a){return a.map(function(v,i){return(i/rn*rw).toFixed(1)+","+ry(v).toFixed(1)}).join(" ")};
 var rsvg='<svg viewBox="0 0 '+rw+' '+(rh+18)+'" role="img" aria-label="Receita recebida e valores pendentes por dia"><line x1="0" y1="'+(rh-24)+'" x2="'+rw+'" y2="'+(rh-24)+'" stroke="#D6C9AE"/>';
 [0,1,2,3].forEach(function(i){var yy=rh-24-i*(rh-48)/3;rsvg+='<line x1="0" y1="'+yy+'" x2="'+rw+'" y2="'+yy+'" stroke="#D6C9AE" stroke-dasharray="3 5"/>'});
 rsvg+='<polyline fill="none" stroke="#B8A06A" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" points="'+rpts(revSeries)+'"/><polyline fill="none" stroke="#526B45" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" points="'+rpts(pendSeries)+'"/>';
 revSeries.forEach(function(v,i){var x=i/rn*rw;rsvg+='<circle cx="'+x+'" cy="'+ry(v)+'" r="4" fill="#B8A06A"><title>'+new Date(base-(PD-1-i)*DAY).toLocaleDateString("pt-BR",{timeZone:"UTC"})+': recebido '+moneyFmt(v)+'</title></circle>';var q=pendSeries[i];rsvg+='<circle cx="'+x+'" cy="'+ry(q)+'" r="3.5" fill="#526B45"><title>'+new Date(base-(PD-1-i)*DAY).toLocaleDateString("pt-BR",{timeZone:"UTC"})+': pendente '+moneyFmt(q)+'</title></circle>'});
 rsvg+='</svg>';
 var rchart=h("div",{class:"dashboard-chart"});rchart.innerHTML=rsvg;
 var rlegend=h("div",{class:"chart-legend"},[h("span",0,[h("i",{style:"background:#B8A06A"}),"Recebido: "+moneyFmt(received)]),h("span",0,[h("i",{style:"background:#526B45"}),"Pendente: "+moneyFmt(outstanding)])]);
 var rsummary=h("div",{class:"revenue-summary"},[h("div",0,[h("small",0,"Atendimentos no período"),h("b",0,String(periodSessions.length))]),h("div",0,[h("small",0,"Valor médio por atendimento"),h("b",0,moneyFmt(periodSessions.length?(received+outstanding)/periodSessions.length:0))])]);
 p.appendChild(h("div",{class:"g2"},[h("div",{class:"k"},[h("div",{class:"section-head"},[h("div",0,[h("h3",0,"Receitas e pendências"),h("small",0,"Lançamentos financeiros registrados no período selecionado.")])]),rlegend,rchart,rsummary]),h("div",{class:"k"},[h("h3",0,"Resumo operacional"),h("div",{class:"rw"},[h("span",0,"Sessões registradas"),h("i",{style:"width:"+Math.min(100,periodSessions.length*5)+"%"}),h("span",{class:"n"},periodSessions.length)]),h("div",{class:"rw"},[h("span",0,"Pacotes ativos"),h("i",{style:"width:"+Math.min(100,activePackages*5)+"%"}),h("span",{class:"n"},activePackages)]),h("div",{class:"rw"},[h("span",0,"Pacientes cadastrados"),h("i",{style:"width:"+Math.min(100,(D.pacientes||[]).length*2)+"%"}),h("span",{class:"n"},(D.pacientes||[]).length)]),h("p",0,"Os indicadores financeiros consideram os lançamentos registrados, incluindo pacotes, sessões avulsas e comprovantes conferidos.")])]));
 var rv=h("div",{class:"k"},[h("h3",0,"Avaliações"),h("b",0,nota+" ★")].concat([5,4,3,2,1].map(function(e){var c=av.filter(function(r){return r.nota===e}).length;return h("div",{class:"rw"},[h("span",0,e+" estrelas"),h("i",{style:"width:"+(av.length?Math.round(c/av.length*100):0)+"%"}),h("span",{class:"n"},c)])})));
 var mg=h("div",{class:"k"},[h("h3",0,"Mensagens")].concat(D.mensagens.length?D.mensagens.slice(0,3).map(function(m){return h("p",0,[h("b",{style:"font:600 14px Jost,system-ui;display:inline"},(m.lida?"":"● ")+m.nome),h("br"),h("small",0,m.mensagem.slice(0,70))])}):[h("span",0,"Nenhuma mensagem.")]));
 var fi=h("div",{class:"k"},[h("h3",0,"Financeiro estimado"),h("p",0,"Receita (concluídos): "+R$(tot(cn))),h("p",0,"A receber (agendados): "+R$(tot(S(["Agendado"])))),h("small",0,"Usa os valores do site (R$ 50, 80 e 100). Não substitui a contabilidade.")]);
 p.appendChild(h("div",{class:"g2"},[rv,mg,fi]));
 var fn=[["Visitantes",vis],["Cliques no WhatsApp",wa],["Solicitações",sol],["Contato feito",ct],["Agendados",ag],["Concluídos",cn.length]],fm=Math.max(vis,1);
 var fc=h("div",{class:"k"},[h("h3",0,"Funil: do site ao atendimento")].concat(fn.map(function(x,i){return h("div",{class:"rw fn"},[h("span",0,x[0]),h("i",{style:"width:"+Math.max(2,Math.round(x[1]/fm*100))+"%"}),h("span",{class:"n"},x[1]+(i?" · "+pc(x[1],fn[i-1][1]):""))])})).concat([h("small",0,"Cancelamentos: "+ca+". % sobre a etapa anterior.")]));
 var pend=D.leads.filter(function(l){return l.status==="Novo"&&now-l.criado>DAY}),ac=h("div",{class:"k"},[h("h3",0,"Precisam de resposta (+24h)")].concat(pend.length?pend.slice(0,6).map(function(l){return h("div",{class:"rw al"},[h("span",0,l.nome),h("span",0,dt(l.criado)),h("a",{class:"b",href:fz(l),target:"_blank",rel:"noopener"},"WhatsApp")])}):[h("span",0,"Tudo respondido.")]));
 var pro=D.leads.filter(function(l){return l.status==="Agendado"&&l.agendado&&new Date(l.agendado)>=now}).sort(function(a,b){return a.agendado<b.agendado?-1:1}),ap=h("div",{class:"k"},[h("h3",0,"Próximos atendimentos")].concat(pro.length?pro.slice(0,6).map(function(l){return h("div",{class:"rw al"},[h("span",0,l.nome),h("span",0,dt(new Date(l.agendado).getTime())),h("span",0,l.bairro||"")])}):[h("span",0,"Nenhum agendamento com data.")]));
 p.appendChild(h("div",{class:"g2"},[fc,ac,ap]));
 var cnt=function(k,f){var o={};L.forEach(function(l){var x=f?f(l):l[k];if(x)o[x]=(o[x]||0)+1});return Object.keys(o).map(function(x){return[x,o[x]]}).sort(function(a,b){return b[1]-a[1]})},dias=["domingo","segunda","terça","quarta","quinta","sexta","sábado"];
 var sv2=cnt("servico"),tn=cnt("turno"),bi=cnt("bairro"),ds=cnt(0,function(l){return dias[new Date(l.criado).getDay()]});
 var bl=function(t,a){var m=a.length?a[0][1]:1;return h("div",{class:"k"},[h("h3",0,t)].concat(a.length?a.slice(0,6).map(function(x){return h("div",{class:"rw"},[h("span",0,x[0]),h("i",{style:"width:"+Math.round(x[1]/m*100)+"%"}),h("span",{class:"n"},x[1])])}):[h("span",0,"Sem dados no período.")]))};
 var lr=[];if(sv2.length)lr.push("Serviço mais procurado: "+sv2[0][0]+" ("+pc(sv2[0][1],sol)+").");if(tn.length)lr.push("Turno preferido: "+tn[0][0]+".");if(bi.length)lr.push("Bairro com mais pedidos: "+bi[0][0]+".");if(ds.length)lr.push("Dia mais forte: "+ds[0][0]+".");
 p.appendChild(h("div",{class:"g2"},[bl("Por serviço",sv2),bl("Por turno",tn),bl("Por bairro",bi),bl("Por origem",cnt("origem")),bl("Por dia da semana",ds),h("div",{class:"k"},[h("h3",0,"Leitura rápida")].concat(lr.length?lr.map(function(x){return h("p",0,x)}):[h("span",0,"Os insights aparecem com as primeiras solicitações.")]))]));
 var NOW=Date.now(),by={};D.leads.forEach(function(l){var o=by[l.whatsapp]||(by[l.whatsapp]={n:l.nome,w:l.whatsapp,c:0,u:0,ab:0,s:""});if(l.status==="Concluído"){o.c++;if(l.criado>=o.u)o.s=l.servico;o.u=Math.max(o.u,l.criado)}if(["Novo","Em contato","Agendado"].indexOf(l.status)>-1)o.ab++});
 var su=Object.keys(by).map(function(k){return by[k]}).filter(function(o){return o.c&&!o.ab&&NOW-o.u>30*DAY}).sort(function(a,b){return a.u-b.u});
 var scard=h("div",{class:"k"},[h("h3",0,"Pacientes para retomar contato (30+ dias)")].concat(su.length?su.slice(0,8).map(function(o){return h("div",{class:"rw al"},[h("span",0,o.n),h("span",0,Math.floor((NOW-o.u)/DAY)+" dias"),h("a",{class:"b",href:wl({whatsapp:o.w},msi(o)),target:"_blank",rel:"noopener"},"WhatsApp")])}):[h("span",0,"Nenhum paciente precisa de contato neste momento.")]).concat([h("small",0,"Lista pacientes com atendimento concluído e sem nova solicitação em aberto.")]));
 p.appendChild(h("div",{class:"g2"},[scard]));
 var oc={};(D.origens||[]).forEach(function(x){if(base-new Date(x.dia+"T00:00:00Z").getTime()<PD*DAY)oc[x.origem]=(oc[x.origem]||0)+x.v});var po={};L.forEach(function(l){if(l.origem){po[l.origem]=(po[l.origem]||0)+1;if(!(l.origem in oc))oc[l.origem]=0}});
 var ot=h("table",0,[h("tr",0,["Origem","Visitas","Pedidos","Conversão"].map(function(x){return h("th",0,x)}))]);Object.keys(oc).sort(function(x,y){return oc[y]-oc[x]||(po[y]||0)-(po[x]||0)}).forEach(function(k){ot.appendChild(h("tr",0,[h("td",0,k),h("td",0,oc[k]),h("td",0,po[k]||0),h("td",0,oc[k]?pc(po[k]||0,oc[k]):"–")]))});
 p.appendChild(h("div",{class:"k",style:"margin-bottom:18px"},[h("h3",0,"Origem das visitas e dos pedidos"),Object.keys(oc).length?ot:h("span",0,"Ainda sem dados de origem."),h("small",0,"Visitas com origem vêm do aviso do site ou do QR code. Quem não responde não entra aqui.")]));
}
function uniq(k){var o={};D.leads.forEach(function(l){if(l[k])o[l[k]]=1});return Object.keys(o).sort()}
function sel(id,arr,ph,key){var s=h("select",{onchange:function(){F[key]=s.value;lista()}},[h("option",{value:""},ph)].concat(arr.map(function(x){return h("option",{value:x},key==="st"?lb(x):x)})));s.value=F[key];return s}
function sol(){var s=$("s");s.textContent="";
 var q=h("input",{placeholder:"Buscar por nome ou WhatsApp",value:F.q,oninput:function(){F.q=q.value;lista()}});
 s.appendChild(h("div",{class:"f"},[q,sel("sv",uniq("servico"),"Todos os serviços","sv"),sel("bi",uniq("bairro"),"Todos os bairros","bi"),sel("st",ST,"Todos os estados","st"),h("button",{class:"s",onclick:csv},"Exportar CSV")]));
 s.appendChild(h("div",{id:"lst"}));lista()}
function lista(){var box=$("lst");if(!box)return;box.textContent="";var q=F.q.toLowerCase(),qd=q.replace(/\D/g,"");
 var R=D.leads.filter(function(l){return(!q||l.nome.toLowerCase().indexOf(q)>-1||(qd&&l.whatsapp.indexOf(qd)>-1))&&(!F.sv||l.servico===F.sv)&&(!F.bi||l.bairro===F.bi)&&(!F.st||l.status===F.st)});
 if(!R.length)box.appendChild(h("p",0,"Nada encontrado."));
 R.forEach(function(l){var st=h("select",0,ST.map(function(x){return h("option",{value:x},lb(x))}));st.value=l.status;var dl=h("input",{type:"number",min:"0",max:"500",step:"0.01",placeholder:"Deslocamento (R$)",value:Number(l.deslocamento)>0?l.deslocamento:"","aria-label":"Deslocamento em reais"});
  var ag=h("input",{type:"datetime-local",value:l.agendado||""}),nt=h("input",{placeholder:"Anotações",value:l.notas||""});
  var save=function(){api("/api/admin/lead",{id:l.id,status:st.value,agendado:ag.value,notas:nt.value,deslocamento:dl.value}).then(function(){return load()}).catch(function(e){alert(e&&e.message==="horario_indisponivel"?"Esse horário já está ocupado por outro pedido.":"Não foi possível salvar.")})};
  st.onchange=save;
  box.appendChild(h("div",{class:"l"},[
   h("div",{class:"h"},[h("b",0,l.nome),h("small",0,dt(l.criado))]),
   h("div",0,fm(l.whatsapp)+" · "+l.servico+" · "+(l.turno||"turno não informado")+" · Origem: "+(l.origem||"não informada")),
   h("small",0,l.endereco+(l.bairro?" · "+l.bairro:"")+(l.aceite?" · Aceitou a política em "+dt(l.aceite):"")+(l.ref?" · Indicação: "+refn(l.ref):"")),
   l.obs?h("div",0,"“"+l.obs+"”"):"",h("div",{class:"hzl"},[h("b",0,"Etapa: "),faseA(l)]),pgL(l),l.hdia?h("div",{class:"hzl"},"Horário escolhido: "+l.hdia.split("-").reverse().join("/")+" às "+l.hhora+(l.status==="Novo"||l.status==="Em contato"?(Number(l.reserva_expira)>0?" · reservado até "+dt(l.reserva_expira):""):"")):"",
   h("div",{class:"a"},[st,ag,dl,nt,h("button",{class:"s",onclick:save},"Salvar"),h("a",{class:"b",href:fz(l),target:"_blank",rel:"noopener"},"WhatsApp"),["Novo","Em contato","Agendado"].indexOf(l.status)>-1&&!(l.status==="Agendado"&&temAcesso(pacDoLead(l)))?h("button",{class:"s",title:"Cria a ficha se faltar, confirma o pedido, gera o acesso à Área do Paciente e abre o WhatsApp com a mensagem pronta.",onclick:function(){acessoLead(l,{ag:ag,nt:nt,dl:dl},this)}},l.status==="Agendado"?"Enviar acesso":"Confirmar e enviar acesso"):"",l.status==="Concluído"?h("a",{class:"b",href:fa(l),target:"_blank",rel:"noopener"},"Pedir avaliação"):"",(l.paciente_id||(D.pacientes||[]).some(function(x){var a=String(x.whatsapp||"").replace(/\D/g,""),w=String(l.whatsapp||"").replace(/\D/g,"");return a===w||a==="55"+w||"55"+a===w}))?"":h("button",{class:"b",onclick:function(){api("/api/admin/paciente",{nome:l.nome,whatsapp:l.whatsapp,endereco:l.endereco,bairro:l.bairro}).then(function(r){PS=r.id;load()}).catch(function(){alert("Não foi possível cadastrar.")})}},"Cadastrar paciente"),h("button",{class:"r",onclick:function(){if(confirm("Apagar esta solicitação?"))api("/api/admin/lead",{id:l.id,apagar:1}).then(load)}},"Apagar")])]))})}
function csv(){if(!confirm("O arquivo exportado contém dados pessoais dos clientes (nome, telefone e endereço). Guarde em local privado e apague quando não precisar mais. Continuar?"))return;var c=["Data","Nome","WhatsApp","Endereço","Bairro","Serviço","Turno","Observações","Status","Agendado","Anotações","Origem","Aceite da política","Código de indicação"],rows=[c].concat(D.leads.map(function(l){return[dt(l.criado),l.nome,l.whatsapp,l.endereco,l.bairro,l.servico,l.turno,l.obs,l.status,l.agendado,l.notas,l.origem,l.aceite?dt(l.aceite):"",l.ref||""]}));
 var safe=function(x){var v=String(x==null?"":x);return /^[\s\u0000-\u001f]*[=+\-@]/.test(v)?"'"+v:v};
 var t="\ufeff"+rows.map(function(r){return r.map(function(x){return '"'+safe(x).replace(/"/g,'""')+'"'}).join(";")}).join("\r\n");
 var a=document.createElement("a");a.href=URL.createObjectURL(new Blob([t],{type:"text/csv;charset=utf-8"}));a.download="solicitacoes.csv";a.click()}
function aval(){var a=$("a");a.textContent="";if(!D.reviews.length)a.appendChild(h("p",0,"Nenhuma avaliação ainda."));
 D.reviews.forEach(function(r){var s="";for(var i=0;i<r.nota;i++)s+="★";
  var act=function(x){return function(){api("/api/admin/review",{id:r.id,acao:x}).then(load)}};
  a.appendChild(h("div",{class:"l"},[h("div",{class:"h"},[h("b",0,s+" "+r.nome),h("span",{class:"tag"},r.aprovada?"Publicada":"Aguardando")]),h("small",0,(r.atendimento||"")+" · "+dt(r.criado)),h("p",0,r.comentario||"(sem comentário)"),
   h("div",{class:"a"},[r.aprovada?h("button",{class:"t",onclick:act("ocultar")},"Ocultar"):h("button",{class:"s",onclick:act("aprovar")},"Aprovar e publicar"),h("button",{class:"r",onclick:function(){if(confirm("Apagar avaliação?"))act("apagar")()}},"Apagar")])]))})}
function msgs(){var a=$("m");a.textContent="";if(!D.mensagens.length)a.appendChild(h("p",0,"Nenhuma mensagem ainda."));
 D.mensagens.forEach(function(r){var d=r.contato.replace(/\D/g,""),em=r.contato.indexOf("@")>0,link="";
  if(!em&&d.length>=10)link=h("a",{class:"b",href:"https://wa.me/"+(d.indexOf("55")===0&&d.length>=12?d:"55"+d)+"?text="+encodeURIComponent("Olá, "+r.nome.split(" ")[0]+"! Aqui é a Yasmim, recebi sua mensagem pelo site."),target:"_blank",rel:"noopener"},"WhatsApp");
  else if(em)link=h("a",{class:"b",style:"background:#1F2A17",href:"mailto:"+encodeURIComponent(r.contato.split("?")[0])},"Responder por e-mail");
  a.appendChild(h("div",{class:"l"},[h("div",{class:"h"},[h("b",0,r.nome),h("span",{class:"tag"},r.lida?"Lida":"Nova")]),h("small",0,r.contato+" · "+dt(r.criado)),h("p",0,r.mensagem),
   h("div",{class:"a"},[link,r.lida?"":h("button",{class:"s",onclick:function(){api("/api/admin/msg",{id:r.id,lida:1}).then(load)}},"Marcar como lida"),h("button",{class:"r",onclick:function(){if(confirm("Apagar mensagem?"))api("/api/admin/msg",{id:r.id,apagar:1}).then(load)}},"Apagar")])]))})}
$("bootretry").onclick=function(){$("bootretry").hidden=true;$("bootmsg").textContent="Verificando sua sessão…";load()};
load();
var IDLE=null;function idleReset(){clearTimeout(IDLE);IDLE=setTimeout(function(){if(LOGGED){sair(true);$("err").className="ok";$("err").textContent="Sessão encerrada por inatividade. Entre novamente."}},30*60*1000)}
["click","keydown","touchstart","mousemove","scroll"].forEach(function(ev){document.addEventListener(ev,idleReset,{passive:true})});idleReset();
