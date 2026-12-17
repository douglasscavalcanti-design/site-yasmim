# Refaz as capturas de tela de docs/img com dados de exemplo (pessoas fictícias).
# Uso (na raiz do projeto):  python3 docs/_gerar/capturas.py   — requer Python + Playwright (Chromium).
# As legendas numeradas ficam nos arquivos .md; ajuste-as junto se mudar as marcações (campo marks).
import json,time,os,mimetypes,datetime
from playwright.sync_api import sync_playwright
ROOT=os.path.abspath(os.path.join(os.path.dirname(__file__),'..','..'))+'/'   # raiz do projeto
OUT=ROOT+'docs/img/'
now=int(time.time()*1000);day=86400000
iso=lambda d:(datetime.date.today()-datetime.timedelta(days=d)).isoformat()
amanha=(datetime.date.today()+datetime.timedelta(days=1)).isoformat()+'T09:30'
L=[
 {"id":1,"nome":"Paciente Exemplo Novo","whatsapp":"5581999990010","endereco":"Rua Exemplo, 100","bairro":"Boa Viagem","servico":"Massagem relaxante + Ventosaterapia","turno":"Manhã","obs":"Dor nos ombros.","status":"Novo","criado":now-3600000,"origem":"Instagram","aceite":now-3600000,"paciente_id":None},
 {"id":2,"nome":"Paciente Exemplo Dois","whatsapp":"5581999990002","endereco":"Av. Exemplo, 20","bairro":"Casa Forte","servico":"Liberação miofascial + Ventosaterapia","turno":"Tarde","status":"Agendado","agendado":amanha,"notas":"Confirmar por WhatsApp","criado":now-2*day,"origem":"Google","aceite":now-2*day,"paciente_id":2},
 {"id":3,"nome":"Paciente Exemplo Três","whatsapp":"5581999990003","endereco":"Rua Modelo, 5","bairro":"Graças","servico":"Ventosa + Liberação + Dry needling","turno":"Noite","status":"Concluído","criado":now-9*day,"origem":"Indicação","ref":"AB12C","aceite":now-9*day,"paciente_id":3}]
PACI=[{"id":1,"nome":"Paciente Exemplo Um","whatsapp":"5581999990001","bairro":"Boa Viagem","endereco":"Rua Exemplo, 100","obs":""},{"id":2,"nome":"Paciente Exemplo Dois","whatsapp":"5581999990002","bairro":"Casa Forte","endereco":"Av. Exemplo, 20"},{"id":3,"nome":"Paciente Exemplo Três","whatsapp":"5581999990003","bairro":"Graças","endereco":"Rua Modelo, 5"}]
PK=[{"id":10,"paciente_id":1,"nome":"Pacote 5 sessões","total":5,"valor":300,"ativo":1,"servico":""}]
SES=[{"id":100,"paciente_id":1,"pacote_id":10,"data":iso(5),"servico":"Massagem relaxante + Ventosaterapia","valor":0,"pago":0},{"id":101,"paciente_id":1,"pacote_id":None,"data":iso(12),"servico":"Liberação miofascial + Ventosaterapia","valor":80,"pago":1}]
LAN=[{"id":1,"paciente_id":1,"criado":now-3*day,"descricao":"Pacote: Pacote 5 sessões — 5 sessões","tipo":"pacote","valor":300,"status":"comprovante_enviado","pacote_id":10,"sessoes":5,"atualizado":now},
{"id":2,"paciente_id":1,"criado":now-2*day,"descricao":"Sessão avulsa — Liberação miofascial","tipo":"avulso","valor":80,"status":"pendente"},
{"id":3,"paciente_id":2,"criado":now-40*day,"descricao":"Sessão avulsa — Massagem","tipo":"avulso","valor":50,"status":"pago","atualizado":now-35*day,"forma_pagamento":"Pix"},
{"id":4,"paciente_id":2,"criado":now-day,"descricao":"Sessão avulsa — Ventosa","tipo":"avulso","valor":100,"status":"pago","atualizado":now-day,"forma_pagamento":"Dinheiro"}]
COMP=[{"id":7,"lancamento_id":1,"paciente_id":1,"nome":"comprovante-pix.pdf","mime":"application/pdf","tamanho":20480,"enviado_por":"paciente","criado":now}]
D={"hoje":iso(0),"tot":{},"contas":[1],"origens":[{"dia":iso(2),"origem":"instagram","v":9},{"dia":iso(4),"origem":"google","v":4}],
"reviews":[{"id":1,"nota":5,"nome":"Paciente Exemplo","atendimento":"Relaxamento Terapêutico","comentario":"Atendimento muito cuidadoso.","aprovada":0,"criado":now-day},{"id":2,"nota":5,"nome":"Outro Exemplo","atendimento":"Alívio e Recuperação","comentario":"Voltei a dormir melhor.","aprovada":1,"criado":now-5*day}],
"mensagens":[{"id":1,"nome":"Contato Exemplo","contato":"81999990009","mensagem":"Vocês atendem em Olinda?","lida":0,"criado":now-3600000}],
"indicacoes":[{"codigo":"AB12C","nome":"Paciente Exemplo Dois","whatsapp":"5581999990002","n":2,"c":1}],"beneficio":{"ativo":0,"texto":""},
"pix":{"chave":"exemplo@exemplo.com","nome":"Yasmim Araujo"},
"vis":[{"dia":iso(i),"unicos":8+(i*7)%13,"wa":(i*3)%5,"views":20} for i in range(30)],
"leads":L,"pacientes":PACI,"pacotes":PK,"sessoes":SES,"lancamentos":LAN,"comprovantes":COMP}
PAC={"paciente":{"id":1,"nome":"Paciente Exemplo Um","bairro":"Boa Viagem","endereco":"Rua Exemplo, 100"},"pacotes":PK,"sessoes":SES,
 "solicitacoes":[{"id":1,"servico":"Massagem relaxante + Ventosaterapia","turno":iso(-3)+" · Manhã","status":"Agendado","valor":50,"criado":now-day}],
 "pix":D["pix"],"lancamentos":[l for l in LAN if l["paciente_id"]==1],"comprovantes":COMP}
MODE={'admin401':False,'pac401':False}
def handler(route,req):
    u=req.url.split('site.test',1)[-1].split('?')[0]
    if 'site.test' not in req.url:return route.abort()
    if u=='/api/admin/dados':return route.fulfill(status=401,json={"erro":"nao_autorizado"}) if MODE['admin401'] else route.fulfill(json=D)
    if u=='/api/paciente/dados':return route.fulfill(status=401,json={"erro":"x"}) if MODE['pac401'] else route.fulfill(json=PAC)
    if u=='/api/public':return route.fulfill(json={"ts":"","t2":0,"beneficio":{"ativo":0}})
    if u=='/api/reviews':return route.fulfill(json=[{"nota":5,"nome":"Outro Exemplo","atendimento":"Alívio e Recuperação","comentario":"Voltei a dormir melhor."}])
    if u.startswith('/api/'):return route.fulfill(json={})
    f=ROOT+(u.lstrip('/') or 'index.html')
    if u in('/admin','/admin.html'):f=ROOT+'admin.html'
    if u=='/paciente':f=ROOT+'paciente.html'
    if u=='/privacidade':f=ROOT+'privacidade.html'
    if os.path.isfile(f):return route.fulfill(body=open(f,'rb').read(),content_type=mimetypes.guess_type(f)[0] or 'text/plain')
    route.fulfill(status=404,body='nf')
MARK="""(items)=>{document.querySelectorAll('.__m').forEach(e=>e.remove());const out=[];
for(const it of items){let els=[...document.querySelectorAll(it.sel)].filter(e=>e.offsetParent!==null||e.getClientRects().length);
 if(it.text)els=els.filter(e=>(e.textContent||'').replace(/\\s+/g,' ').includes(it.text)||(e.value||'').includes(it.text)||(e.placeholder||'').includes(it.text));
 const el=els[it.i||0];if(!el){out.push('FALTOU '+it.n+' '+it.sel+' '+(it.text||''));continue}
 const r=el.getBoundingClientRect(),sx=scrollX,sy=scrollY;
 const b=document.createElement('div');b.className='__m';b.style.cssText=`position:absolute;left:${r.left+sx-3}px;top:${r.top+sy-3}px;width:${r.width+6}px;height:${r.height+6}px;border:2px solid #D62828;border-radius:8px;pointer-events:none;z-index:99998`;
 const c=document.createElement('div');c.className='__m';c.textContent=it.n;c.style.cssText=`position:absolute;left:${r.left+sx-14}px;top:${r.top+sy-14}px;width:24px;height:24px;border-radius:50%;background:#D62828;color:#fff;font:700 14px/24px Arial;text-align:center;pointer-events:none;z-index:99999;box-shadow:0 1px 4px rgba(0,0,0,.4)`;
 document.body.append(b,c)}return out}"""
FIG={}
def main():
  with sync_playwright() as p:
    br=p.chromium.launch()
    def shot(name,path,w,h,steps=None,marks=None,legend=None,full=False,clip=None,admin401=False,pac401=False,selector=None,title=''):
        MODE['admin401']=admin401;MODE['pac401']=pac401
        ctx=br.new_context(viewport={'width':w,'height':h},device_scale_factor=1.5);pg=ctx.new_page();errs=[]
        pg.on('pageerror',lambda e:errs.append(str(e)));pg.route('**/*',handler)
        pg.goto('https://site.test'+path);pg.wait_for_timeout(900)
        if steps:steps(pg);pg.wait_for_timeout(500)
        miss=pg.evaluate(MARK,marks) if marks else []
        if selector:pg.locator(selector).first.screenshot(path=OUT+name+'.png')
        else:pg.screenshot(path=OUT+name+'.png',full_page=full,clip=clip)
        FIG[name]={'title':title,'legend':legend or []}
        print(name,'| erros JS:',errs,'| marcas faltando:',miss);ctx.close()
    tab=lambda t:(lambda pg:pg.click(f'.tabs button[data-t="{t}"]'))
    A='/admin.html'
    shot('a01_login',A,1100,700,admin401=True,title='Tela de login do painel',
      marks=[{'sel':'#login input[type=text],#login input:not([type=password]):not([type=checkbox])','n':1},{'sel':'#lk','n':2},{'sel':'#login button','text':'Entrar','n':3}],
      legend=[(1,'Usuário (ou e-mail) do painel'),(2,'Senha do painel'),(3,'Botão Entrar')])
    shot('a02_dashboard',A,1280,1500,title='Dashboard',
      marks=[{'sel':'button','text':'7 dias','n':1},{'sel':'button','text':'30 dias','n':2}],
      legend=[(1,'Período de análise: 7, 30 ou 90 dias'),(2,'Período selecionado')],clip={'x':0,'y':0,'width':1280,'height':1500})
    shot('a03_solicitacoes',A,1200,900,tab('s'),title='Solicitações',
      marks=[{'sel':'#s input','text':'Buscar','n':1},{'sel':'#s select','i':2,'n':2},{'sel':'#s button','text':'Exportar CSV','n':3},{'sel':'#lst .l select','n':4},{'sel':'#lst .l input[type=datetime-local]','n':5},{'sel':'#lst .l input','text':'Anotações','n':6},{'sel':'#lst .l button','text':'Salvar','n':7},{'sel':'#lst .l a','text':'WhatsApp','n':8},{'sel':'#lst .l button','text':'Cadastrar paciente','n':9},{'sel':'#lst .l button','text':'Apagar','n':10}],
      legend=[(1,'Busca por nome ou WhatsApp'),(2,'Filtro por status'),(3,'Exportar CSV (arquivo com dados pessoais)'),(4,'Status da solicitação'),(5,'Data e horário do atendimento'),(6,'Anotações internas'),(7,'Salvar'),(8,'Abrir conversa no WhatsApp'),(9,'Cadastrar paciente'),(10,'Apagar solicitação')])
    shot('a04_pacientes',A,1280,900,lambda pg:(pg.click('.tabs button[data-t="c"]'),pg.click('.pt-item')),title='Pacientes: lista e ficha',
      marks=[{'sel':'input','text':'Buscar por nome','n':1},{'sel':'button','text':'+ Novo','n':2},{'sel':'.pt-item','n':3},{'sel':'.tabs2','n':4},{'sel':'.att','n':5},{'sel':'button','text':'Registrar atendimento','n':6}],
      legend=[(1,'Busca por nome ou WhatsApp'),(2,'Novo paciente'),(3,'Lista de pacientes'),(4,'Abas da ficha: Resumo, Pacotes, Financeiro, Histórico, Contato e acesso'),(5,'Pendências do paciente'),(6,'Registrar atendimento')])
    def abas(i):return lambda pg:(pg.click('.tabs button[data-t="c"]'),pg.click('.pt-item:has-text("Exemplo Um")'),pg.click(f'.tabs2 button:nth-child({i})'))
    shot('a05_pacotes',A,1280,900,abas(2),title='Ficha do paciente: Pacotes',marks=[{'sel':'.pk','n':1},{'sel':'.pk button','text':'Editar','n':2},{'sel':'.pk .more','n':3}],legend=[(1,'Cartão do pacote com progresso de sessões'),(2,'Editar pacote'),(3,'Menu ⋯: Desativar, Arquivar, Excluir')])
    shot('a06_hist',A,1280,900,abas(4),title='Ficha do paciente: Histórico')
    shot('a07_acesso',A,1280,900,abas(5),title='Ficha do paciente: Contato e acesso')
    shot('a08_financeiro',A,1280,820,tab('f'),title='Financeiro',
      marks=[{'sel':'#f button','text':'Chave Pix','n':1},{'sel':'#f button','text':'Novo lançamento','n':2},{'sel':'.kpi, #f .k','n':3},{'sel':'#f button','text':'Todos','n':4},{'sel':'#f input','text':'Buscar','n':5},{'sel':'.lrow button','text':'Conferir','n':6},{'sel':'.lrow .more','n':7}],
      legend=[(1,'Cadastrar/ver a chave Pix'),(2,'Novo lançamento manual'),(3,'Indicadores: A receber, Para conferir, Recebido no mês, Total recebido'),(4,'Filtros por situação'),(5,'Busca'),(6,'Ação principal da linha (Conferir / Receber / Detalhes)'),(7,'Menu ⋯: detalhes, anexar comprovante, cancelar, apagar')])
    shot('a09_conferir',A,1280,820,lambda pg:(pg.click('.tabs button[data-t="f"]'),pg.click('.lrow .lact button.s')),title='Conferir comprovante')
    shot('a10_avaliacoes',A,1100,700,tab('a'),title='Avaliações',marks=[{'sel':'#a button','text':'Aprovar','n':1},{'sel':'#a button','text':'Apagar','n':2}],legend=[(1,'Aprovar e publicar no site'),(2,'Apagar')])
    shot('a11_mensagens',A,1100,600,tab('m'),title='Mensagens',marks=[{'sel':'#m a','text':'WhatsApp','n':1},{'sel':'#m button','text':'Marcar como lida','n':2}],legend=[(1,'Responder pelo WhatsApp'),(2,'Marcar como lida')])
    shot('a12_indicacoes',A,1200,1100,tab('i'),title='Indicações e QR',full=True,marks=[{'sel':'#i h3','text':'Indique e ganhe','n':1},{'sel':'#i h3','text':'Gerar código','n':2},{'sel':'#i h3','text':'QR code','n':3}],legend=[(1,'Benefício "Indique e ganhe" (site)'),(2,'Gerar código de indicação'),(3,'QR code por origem')])
    P='/paciente'
    shot('p01_login',P,390,900,pac401=True,title='Área do Paciente: acesso')
    shot('p02_home',P,390,900,title='Área do Paciente: Visão geral',full=True)
    pg_=lambda n:(lambda pg:pg.click(f'[data-page="{n}"]'))
    shot('p03_agendar',P,390,900,pg_('booking'),title='Área do Paciente: Agendar',full=True)
    shot('p04_pacotes',P,390,800,pg_('packages'),title='Área do Paciente: Meus pacotes',full=True)
    shot('p05_atend',P,390,800,pg_('history'),title='Área do Paciente: Atendimentos',full=True)
    shot('p06_fin',P,390,900,pg_('finance'),title='Área do Paciente: Financeiro',full=True)
    shot('p07_perfil',P,390,900,pg_('profile'),title='Área do Paciente: Meu perfil',full=True)
    shot('s01_home','/',1280,820,title='Site público: início')
    shot('s02_form','/',1100,900,lambda pg:pg.locator('#solicitar').scroll_into_view_if_needed(),title='Site público: solicitar atendimento',selector='#solicitar')
    br.close()
main()
