# V34: gera as páginas de técnicas (SEO). Rodar: python3 ferramentas/gerar-paginas-tecnicas.py
# Não usar as palavras "fisioterapia", "fisioterapeuta" ou "clínica" (regra do site).
import json, html, os, urllib.parse
DOM = "https://yasmimaraujointegrativa.com.br"
WA = "https://wa.me/5581985498280"
ATD = {
 "s1": ("Relaxamento Terapêutico", 60, "Massagem relaxante e ventosaterapia. Para relaxar e aliviar as tensões do dia a dia."),
 "s2": ("Alívio e Recuperação", 80, "Liberação miofascial e ventosaterapia. Para tensão muscular e mais mobilidade."),
 "s3": ("Recuperação Integrada", 120, "Ventosaterapia, liberação miofascial e dry needling, com avaliação individual inclusa."),
}
PAGS = [
 dict(slug="ventosaterapia-recife", nome="Ventosaterapia",
  titulo="Ventosaterapia em domicílio no Recife | Yasmim Araújo",
  desc="Ventosaterapia em domicílio no Recife, com hora marcada e sessões de 60 minutos. Veja como funciona, os cuidados e os valores a partir de R$ 60.",
  h1="Ventosaterapia em domicílio no Recife",
  sub="Sessões de 60 minutos na sua casa, com hora marcada e materiais descartáveis.",
  oque=["A ventosaterapia usa ventosas que criam uma sucção controlada sobre a pele. Essa sucção puxa levemente os tecidos e é usada para ajudar no relaxamento muscular, na circulação sanguínea local e no alívio das tensões.",
        "As ventosas podem ficar paradas em uma região ou deslizar sobre a pele com óleo, de acordo com o objetivo da sessão. A intensidade é ajustada ao seu conforto."],
  sessao=["Antes de começar, a Yasmim conversa com você sobre o que sente e sobre o seu histórico de saúde.",
          "A sessão acontece na sua casa e dura 60 minutos. Você usa roupas leves e deixa livre a região trabalhada.",
          "Durante a sessão você pode pedir para diminuir a intensidade ou parar a qualquer momento.",
          "Depois, é normal ficar com marcas arroxeadas na pele. Elas são temporárias e costumam sumir em alguns dias."],
  atends=["s1","s2","s3"],
  faq=[("A ventosaterapia dói?","Em geral, não. A sensação é de pele sendo puxada. Pode haver um desconforto leve, e a intensidade é ajustada ao seu conforto."),
       ("As marcas saem?","Sim. As marcas arroxeadas são esperadas e temporárias, e costumam sumir em alguns dias. Se tiver um evento importante, avise para combinar a região."),
       ("Quem não deve fazer?","Gestantes, pessoas que usam anticoagulantes ou têm tendência a hematomas, e quem está com febre, infecção ou feridas na pele precisam avisar antes. Em alguns casos a sessão não é indicada."),
       ("Quanto custa?","A ventosaterapia faz parte dos três atendimentos: Relaxamento Terapêutico (R$ 60), Alívio e Recuperação (R$ 80) e Recuperação Integrada (R$ 120). O deslocamento é combinado à parte.")]),
 dict(slug="liberacao-miofascial-recife", nome="Liberação miofascial",
  titulo="Liberação miofascial em domicílio no Recife | Yasmim Araújo",
  desc="Liberação miofascial em domicílio no Recife, com hora marcada e sessões de 60 minutos. Veja como funciona, os cuidados e os valores a partir de R$ 80.",
  h1="Liberação miofascial em domicílio no Recife",
  sub="Técnica manual para tensão e rigidez muscular, na sua casa e com hora marcada.",
  oque=["A liberação miofascial é uma técnica manual que aplica pressão sustentada e movimentos lentos sobre os músculos e a fáscia, o tecido que envolve a musculatura.",
        "É usada para ajudar no alívio de tensões musculares, na sensação de corpo travado e na melhora da mobilidade. A pressão é ajustada ao seu conforto durante toda a sessão."],
  sessao=["Antes de começar, a Yasmim conversa com você sobre o que sente, onde incomoda e sobre o seu histórico de saúde.",
          "A sessão acontece na sua casa e dura 60 minutos, combinando a liberação miofascial com a ventosaterapia.",
          "Pode haver um desconforto leve nos pontos mais tensos. Você pode pedir para diminuir a pressão a qualquer momento.",
          "Depois da sessão, beba água e evite esforço intenso no mesmo dia, se possível."],
  atends=["s2","s3"],
  faq=[("A liberação miofascial dói?","Pode haver desconforto leve nos pontos de maior tensão, mas a pressão é sempre ajustada ao que você tolera."),
       ("Para quem é indicada?","Para quem sente tensão ou rigidez muscular, por exemplo no pescoço, nos ombros ou nas costas, ou quer mais mobilidade. Não substitui a avaliação médica."),
       ("Quantas sessões são necessárias?","Depende do que você sente. Na primeira sessão a Yasmim sugere uma frequência. Para acompanhamento, o mais comum é uma sessão por semana."),
       ("Quanto custa?","A liberação miofascial está no Alívio e Recuperação (R$ 80) e na Recuperação Integrada (R$ 120). O deslocamento é combinado à parte.")]),
 dict(slug="dry-needling-recife", nome="Dry needling",
  titulo="Dry needling em domicílio no Recife | Yasmim Araújo",
  desc="Dry needling (agulhamento a seco) em domicílio no Recife, com avaliação individual e agulhas descartáveis. Sessões de 60 minutos por R$ 120.",
  h1="Dry needling em domicílio no Recife",
  sub="Agulhamento a seco com avaliação individual e agulhas descartáveis, na sua casa.",
  oque=["O dry needling, ou agulhamento a seco, usa agulhas finas, sem nenhum medicamento, aplicadas em pontos de tensão da musculatura.",
        "É usado para ajudar no alívio de pontos de tensão persistentes, aqueles que voltam ou não passam. Na Recuperação Integrada, ele é combinado com a ventosaterapia e a liberação miofascial."],
  sessao=["A sessão começa com uma avaliação individual: a Yasmim conversa sobre o que você sente, seu histórico de saúde e identifica os pontos de tensão.",
          "As agulhas são descartáveis, de uso único, e abertas na sua frente.",
          "Pode haver uma sensação rápida de pontada ou de contração do músculo. Você pode pedir para parar a qualquer momento.",
          "É comum sentir a região dolorida por um ou dois dias, como depois de um exercício."],
  atends=["s3"],
  faq=[("O dry needling dói?","A agulha é muito fina. Pode haver uma pontada rápida ou uma contração do músculo, que passa em seguida. A sensação varia de pessoa para pessoa."),
       ("É a mesma coisa que acupuntura?","Não. As duas usam agulhas finas, mas o dry needling é aplicado em pontos de tensão da musculatura, a partir da avaliação de onde você sente o incômodo."),
       ("Quem não deve fazer?","Gestantes, pessoas que usam anticoagulantes, têm medo intenso de agulhas, estão com febre, infecção ou feridas na pele precisam avisar antes. Em alguns casos a técnica não é indicada."),
       ("Quanto custa?","O dry needling faz parte da Recuperação Integrada: R$ 120 por sessão de 60 minutos, com avaliação individual inclusa. O deslocamento é combinado à parte.")]),
]
E = html.escape
def pagina(p):
    url = f"{DOM}/{p['slug']}"
    ld = [{"@context":"https://schema.org","@type":"Service","name":p["h1"],"serviceType":p["nome"],"url":url,
           "areaServed":{"@type":"City","name":"Recife"},"provider":{"@id":f"{DOM}/#negocio"},
           "offers":[{"@type":"Offer","price":str(ATD[a][1]),"priceCurrency":"BRL","name":ATD[a][0]} for a in p["atends"]]},
          {"@context":"https://schema.org","@type":"BreadcrumbList","itemListElement":[
           {"@type":"ListItem","position":1,"name":"Início","item":f"{DOM}/"},
           {"@type":"ListItem","position":2,"name":p["nome"],"item":url}]},
          {"@context":"https://schema.org","@type":"FAQPage","mainEntity":[{"@type":"Question","name":q,"acceptedAnswer":{"@type":"Answer","text":a}} for q,a in p["faq"]]}]
    atends = "\n".join(f'''        <div class="atend"><h3>{E(ATD[a][0])}</h3><p class="preco">R$ {ATD[a][1]}</p><p>{E(ATD[a][2])} 60 minutos.</p><a class="lnk" href="/?servico={a}#solicitar">Agendar este atendimento</a></div>''' for a in p["atends"])
    faq = "\n".join(f'        <details><summary>{E(q)}</summary><p>{E(a)}</p></details>' for q,a in p["faq"])
    outras = "".join(f'<a class="lnk" href="/{o["slug"]}">{E(o["nome"])}</a>' for o in PAGS if o is not p)
    um = p["atends"][0] if len(p["atends"])==1 else ""
    ag = f"/?servico={um}#solicitar" if um else "/#solicitar"
    return f'''<!DOCTYPE html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>{E(p["titulo"])}</title>
<meta name="description" content="{E(p["desc"])}">
<link rel="canonical" href="{url}">
<meta name="robots" content="index,follow,max-image-preview:large">
<meta name="theme-color" content="#1F2A17">
<link rel="icon" href="/favicon.svg" type="image/svg+xml"><link rel="icon" href="/favicon.ico" sizes="48x48"><link rel="apple-touch-icon" href="/apple-touch-icon.png">
<meta property="og:type" content="website"><meta property="og:locale" content="pt_BR"><meta property="og:site_name" content="Yasmim Araújo">
<meta property="og:title" content="{E(p["titulo"])}"><meta property="og:description" content="{E(p["desc"])}">
<meta property="og:url" content="{url}"><meta property="og:image" content="{DOM}/og.png"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<link rel="preload" href="/fonts/newsreader-latin.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/css/paginas.css?v=34">
{"".join('<script type="application/ld+json">'+json.dumps(x,ensure_ascii=False)+'</script>' for x in ld)}
</head>
<body>
<header class="topo">
  <div class="wrap">
    <nav class="nav" aria-label="Principal"><a class="marca" href="/"><i>YA</i><span><b>Yasmim Araújo</b><small>Práticas integrativas</small></span></a><a class="vt" href="/">Voltar ao site</a></nav>
    <div class="hero">
      <p class="migalha"><a href="/">Início</a> / {E(p["nome"])}</p>
      <h1>{E(p["h1"])}</h1>
      <p class="sub">{E(p["sub"])}</p>
      <div class="acoes"><a class="btn" href="{ag}">Agendar horário</a><a class="btn line" href="{WA}?text={urllib.parse.quote("Olá, Yasmim! Tenho interesse em "+p["nome"].lower()+".")}" target="_blank" rel="noopener">Conversar pelo WhatsApp</a></div>
    </div>
  </div>
</header>
<main class="wrap">
  <section>
    <h2>O que é</h2>
    <div class="texto">{"".join(f"<p>{E(x)}</p>" for x in p["oque"])}</div>
  </section>
  <section>
    <h2>Como é a sessão na sua casa</h2>
    <ul class="lista">{"".join(f"<li>{E(x)}</li>" for x in p["sessao"])}</ul>
    <p class="aviso">Informe no agendamento se está grávida, usa medicamentos ou anticoagulantes, tem pressão alta ou baixa, diabetes, alergias, feridas na pele ou fez cirurgia recente. Este atendimento não substitui a avaliação médica.</p>
  </section>
  <section>
    <h2>Em quais atendimentos está</h2>
    <div class="atends">
{atends}
    </div>
  </section>
  <section>
    <h2>Perguntas frequentes</h2>
    <div class="faq-l">
{faq}
    </div>
  </section>
</main>
<footer class="cta">
  <div class="wrap">
    <h2>Agende na sua casa</h2>
    <p>Escolha o atendimento e um horário livre no site. A Yasmim confirma e combina o deslocamento pelo WhatsApp.</p>
    <div class="acoes"><a class="btn" href="{ag}">Agendar horário</a><a class="btn line" href="/#pacotes">Ver pacotes de sessões</a></div>
    <nav class="outras" aria-label="Outras técnicas"><span>Outras técnicas:</span>{outras}<a class="lnk" href="/#duvidas">Perguntas frequentes</a></nav>
    <p class="copy">© 2026 Yasmim Araújo – Práticas Integrativas. Atendimento em domicílio no Recife.</p>
  </div>
</footer>
</body>
</html>
'''
raiz = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
for p in PAGS:
    open(os.path.join(raiz, p["slug"]+".html"), "w", encoding="utf-8").write(pagina(p))
    print("gerada", p["slug"])
