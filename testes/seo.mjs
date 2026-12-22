import fs from 'node:fs';
// Teste de SEO e rastreamento: confere metadados, dados estruturados (JSON-LD), robots, sitemap, ícones
// e se o Worker entrega esses arquivos sem atrapalhar (sem noindex, sem redirecionamento em loop).
const ROOT=new URL('../',import.meta.url).pathname,TMP=fs.mkdtempSync('/tmp/yasmim-seo-');fs.copyFileSync(ROOT+'_worker.js',TMP+'/worker.mjs');const worker=(await import(TMP+'/worker.mjs')).default;
let fails=0;const ck=(n,c,x='')=>{console.log((c?'OK   ':'FALHA')+' '+n+(c?'':'  '+x));if(!c)fails++};
const rd=f=>fs.readFileSync(ROOT+f,'utf8');
const idx=rd('index.html'),priv=rd('privacidade.html'),pac=rd('paciente.html'),adm=rd('admin.html');
const meta=(h,re)=>(h.match(re)||[])[1]||'';
const title=meta(idx,/<title>([^<]*)<\/title>/),desc=meta(idx,/<meta name="description" content="([^"]*)"/);
const DOM='https://yasmimaraujointegrativa.com.br';
console.log('— Página inicial');
ck('título entre 20 e 65 caracteres ('+title.length+')',title.length>=20&&title.length<=65);
ck('meta description entre 70 e 170 caracteres ('+desc.length+')',desc.length>=70&&desc.length<=170);
ck('descrição cita Recife e atendimento em domicílio',/Recife/.test(desc)&&/domic[ií]lio/i.test(desc));
ck('canonical absoluto apontando para a raiz',meta(idx,/<link rel="canonical" href="([^"]*)"/)===DOM+'/');
ck('robots: index,follow',/<meta name="robots" content="index,follow/.test(idx));
ck('lang pt-BR',/<html lang="pt-BR"/.test(idx));
ck('viewport presente',/name="viewport"/.test(idx));
ck('um único h1',(idx.match(/<h1[ >]/g)||[]).length===1);
ck('tag de verificação do Google Search Console presente',/<meta name="google-site-verification" content="[A-Za-z0-9_-]{20,}"/.test(idx));
ck('theme-color definido',/name="theme-color"/.test(idx));
ck('Open Graph completo (title, description, url, image)',['og:title','og:description','og:url','og:image'].every(k=>idx.includes('property="'+k+'"')));
ck('og:url igual ao canonical',meta(idx,/property="og:url" content="([^"]*)"/)===DOM+'/');
ck('imagens (se houver) têm alt',!/<img(?![^>]*\balt=)/.test(idx));
ck('ícones declarados (svg, ico, apple-touch)',['/favicon.svg','/favicon.ico','/apple-touch-icon.png'].every(i=>idx.includes('href="'+i+'"')));
ck('link da política sem ".html" (evita redirecionamento)',!/href="\/privacidade\.html"/.test(idx)&&idx.includes('href="/privacidade"'));
console.log('— Dados estruturados (JSON-LD)');
const raw=meta(idx,/<script type="application\/ld\+json">([\s\S]*?)<\/script>/);let ld=null;try{ld=JSON.parse(raw)}catch(e){}
ck('JSON-LD é JSON válido',!!ld);
if(ld){
 ck('tipo de negócio local e nome',/Business/.test(ld['@type'])&&/Yasmim Araújo/.test(ld.name));
 ck('url e imagem absolutos',ld.url===DOM+'/'&&ld.image.startsWith('https://'));
 const tel=String(ld.telephone).replace(/\D/g,'');ck('telefone coincide com o WhatsApp do site (5581985498280)',tel==='5581985498280'&&idx.includes('wa.me/5581985498280'));
 ck('e-mail coincide com o do site',idx.includes(ld.email));
 ck('área atendida é Recife; sem endereço de rua exposto',ld.areaServed&&ld.areaServed.name==='Recife'&&!ld.address.streetAddress);
 const ofertas=(ld.hasOfferCatalog.itemListElement||[]);
 ck('3 serviços com preços iguais aos do site',ofertas.length>=3&&ofertas.slice(0,3).every(o=>idx.includes('R$ '+o.price))&&ofertas.slice(0,3).map(o=>o.price).join()==='50,75,100');
ck('V30: 9 pacotes no JSON-LD com os valores do catálogo padrão',ofertas.slice(3).map(o=>o.price).join()==='160,320,480,260,520,780,320,640,960');
 ck('nomes dos serviços existem no texto do site',ofertas.every(o=>idx.includes(o.itemOffered.name.split(' (')[0])));
 ck('sem avaliação inventada (aggregateRating ausente)',!('aggregateRating' in ld)&&!('review' in ld));
 ck('sem alegação profissional indevida (fisioterap/CREFITO)',!/fisioterap|crefito/i.test(raw));
}
ck('JSON-LD não é bloqueado pela CSP (bloco de dados, não script executável)',/script-src 'self'/.test(rd('_headers'))&&/type="application\/ld\+json"/.test(idx));
console.log('— Outras páginas');
ck('V58 privacidade: uma única description e prévia de compartilhamento (og:image)',(priv.match(/name="description"/g)||[]).length===1&&priv.includes('property="og:image" content="'+DOM+'/og.png"')&&priv.includes('property="og:url" content="'+DOM+'/privacidade"'));
ck('privacidade: description e canonical',meta(priv,/name="description" content="([^"]{60,})"/)!==''&&meta(priv,/<link rel="canonical" href="([^"]*)"/)===DOM+'/privacidade');
ck('Área do Paciente e painel continuam noindex',/name="robots" content="noindex,nofollow"/.test(pac)&&/name="robots" content="noindex,nofollow"/.test(adm));
ck('painel tem X-Robots-Tag noindex no _headers',/\/admin\.html\s+Cache-Control: no-store\s+X-Robots-Tag: noindex/.test(rd('_headers')));
console.log('— robots.txt e sitemap.xml');
const rb=rd('robots.txt');
ck('robots libera o site e bloqueia admin, paciente e api',/Allow: \//.test(rb)&&['/admin','/paciente','/api/'].every(p=>rb.includes('Disallow: '+p)));
ck('robots aponta para o sitemap',rb.includes('Sitemap: '+DOM+'/sitemap.xml'));
const sm=rd('sitemap.xml'),locs=[...sm.matchAll(/<loc>([^<]+)<\/loc>/g)].map(m=>m[1]);
ck('sitemap é XML bem formado com urlset',/^<\?xml/.test(sm)&&sm.includes('<urlset')&&sm.trim().endsWith('</urlset>')&&(sm.match(/<url>/g)||[]).length===(sm.match(/<\/url>/g)||[]).length);
const TEC=['massagem-relaxante-recife','ventosaterapia-recife','liberacao-miofascial-recife','dry-needling-recife'];
ck('sitemap lista só páginas públicas existentes (V34: + 3 páginas de técnicas)',locs.join()===[DOM+'/',...TEC.map(t=>DOM+'/'+t),DOM+'/privacidade'].join()&&['privacidade',...TEC].every(f=>fs.existsSync(ROOT+f+'.html')));
ck('sitemap não contém admin/paciente/api',!/admin|paciente|\/api/.test(sm));
console.log('— V34: páginas de técnicas, Sobre e Perguntas frequentes');
for(const t of TEC){const h=rd(t+'.html');
 const tt=meta(h,/<title>([^<]*)<\/title>/),dd=meta(h,/<meta name="description" content="([^"]*)"/);
 ck(t+': título 20–65 e description 70–170 citando Recife',tt.length>=20&&tt.length<=65&&dd.length>=70&&dd.length<=170&&/Recife/.test(tt+dd),tt.length+'/'+dd.length);
 ck(t+': canonical e og:url próprios, sem .html',meta(h,/<link rel="canonical" href="([^"]*)"/)===DOM+'/'+t&&meta(h,/property="og:url" content="([^"]*)"/)===DOM+'/'+t);
 ck(t+': um único h1 e lang pt-BR',(h.match(/<h1[ >]/g)||[]).length===1&&/<html lang="pt-BR"/.test(h));
 const lds=[...h.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map(m=>{try{return JSON.parse(m[1])}catch(e){return null}});
 ck(t+': JSON-LD válido (Service, BreadcrumbList, FAQPage)',lds.length===3&&lds.every(Boolean)&&lds.map(x=>x['@type']).join()==='Service,BreadcrumbList,FAQPage');
 const pr=(lds[0]&&lds[0].offers||[]).map(o=>+o.price);ck(t+': preços do JSON-LD iguais aos da página inicial',pr.length&&pr.every(v=>[50,75,100].includes(v)&&idx.includes('R$ '+v)));
 ck(t+': sem termos proibidos nem script executável',!/fisioterap|crefito|cl[ií]nica/i.test(h)&&!/<script(?![^>]*application\/ld\+json)/.test(h));
 ck(t+': links para agendar levam ao formulário da home',/href="\/(\?servico=s[123])?#solicitar"/.test(h));
 ck('home tem link interno para /'+t,idx.includes('href="/'+t+'"'));}
ck('home: seção Sobre e Perguntas frequentes visíveis (sem hidden)',/<section id="sobre" class="sec sobre">/.test(idx)&&/<section id="duvidas" class="sec faq">/.test(idx));
const faqs=[...idx.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map(m=>{try{return JSON.parse(m[1])}catch(e){return null}}).find(x=>x&&x['@type']==='FAQPage');
const visQ=[...(idx.split('id="duvidas"')[1]||'').split('</section>')[0].matchAll(/<summary>([^<]+)<\/summary>/g)].map(m=>m[1]);
ck('home: FAQPage do JSON-LD tem exatamente as perguntas visíveis',faqs&&faqs.mainEntity.map(q=>q.name).join('|')===visQ.join('|')&&visQ.length>=8,visQ.length);
const ws=[...idx.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map(m=>{try{return JSON.parse(m[1])}catch(e){return null}}).find(x=>x&&x['@type']==='WebSite');
ck('V34.1: dados de WebSite com o nome do site (para o Google não mostrar "Cloudflare")',ws&&ws.name==='Yasmim Araújo'&&ws.url===DOM+'/'&&/content="Yasmim Araújo"/.test(meta(idx,/(<meta property="og:site_name"[^>]*>)/)));
ck('home e páginas novas sem "fisioterap"/"clínica"',!/fisioterap|cl[ií]nica/i.test(idx));
console.log('— Ícones');
ck('favicon.ico é ICO válido (cabeçalho 00 00 01 00)',fs.readFileSync(ROOT+'favicon.ico').subarray(0,4).equals(Buffer.from([0,0,1,0])));
const png=fs.readFileSync(ROOT+'apple-touch-icon.png');ck('apple-touch-icon é PNG 180x180',png.subarray(1,4).toString()==='PNG'&&png.readUInt32BE(16)===180&&png.readUInt32BE(20)===180);
ck('favicon.svg é SVG',/^<svg/.test(rd('favicon.svg')));
const hd=rd('_headers');
ck('_headers fixa o tipo do favicon.ico, sitemap.xml e robots.txt',/\/favicon\.ico\s+Content-Type: image\/x-icon/.test(hd)&&/\/sitemap\.xml\s+Content-Type: application\/xml/.test(hd)&&/\/robots\.txt\s+Content-Type: text\/plain/.test(hd));
console.log('— Entrega pelo Worker (emulando Cloudflare Pages)');
const files=new Set(['index.html','admin.html','paciente.html','privacidade.html',...TEC.map(t=>t+'.html')]);
const types={txt:'text/plain',xml:'application/xml',svg:'image/svg+xml',ico:'image/x-icon',png:'image/png'};
const ASSETS={fetch:async req=>{const p=new URL(req.url).pathname;
 if(p.endsWith('.html')&&files.has(p.slice(1)))return new Response(null,{status:308,headers:{location:p.slice(0,-5)}});
 if(p==='/')return new Response(idx,{headers:{'content-type':'text/html'}});
 if(files.has(p.slice(1)+'.html'))return new Response(rd(p.slice(1)+'.html'),{headers:{'content-type':'text/html'}});
 const f=p.slice(1);if(f&&fs.existsSync(ROOT+f)&&fs.statSync(ROOT+f).isFile()){const e=f.split('.').pop();return new Response(fs.readFileSync(ROOT+f),{headers:{'content-type':'text/plain'}})}
 return new Response('nf',{status:404})}};
const get=async p=>worker.fetch(new Request(DOM+p),{ASSETS},{waitUntil(){}});
for(const [p,tp] of [['/robots.txt','text/plain'],['/sitemap.xml','xml'],['/favicon.svg','svg'],['/favicon.ico','icon'],['/apple-touch-icon.png','png'],['/og.png','png']]){
 const r=await get(p);ck(p+' → 200 '+tp,r.status===200&&(r.headers.get('content-type')||'').includes(tp),r.status+' '+r.headers.get('content-type'));
 ck(p+' sem noindex e sem no-store',!/noindex/.test(r.headers.get('x-robots-tag')||'')&&!/no-store/.test(r.headers.get('cache-control')||''),r.headers.get('x-robots-tag')+' | '+r.headers.get('cache-control'))}
const r1=await get('/'),r2=await get('/privacidade');
ck('home e /privacidade respondem 200 sem redirecionamento',r1.status===200&&r2.status===200);
const r3=await get('/privacidade.html');ck('/privacidade.html redireciona uma única vez para /privacidade',r3.status===308&&r3.headers.get('location')==='/privacidade');
for(const t of TEC){const r=await get('/'+t);ck('/'+t+' responde 200 sem noindex',r.status===200&&!/noindex/.test(r.headers.get('x-robots-tag')||''),r.status)}
const rc=await get('/css/paginas.css');ck('/css/paginas.css é entregue (não bloqueado)',rc.status===200,rc.status);
const rf=await get('/ferramentas/gerar-paginas-tecnicas.py');ck('gerador das páginas (.py) não é público',rf.status===404,rf.status);
const ra=await get('/admin');ck('/admin segue com noindex',/noindex/.test(ra.headers.get('x-robots-tag')||''),ra.headers.get('x-robots-tag'));
const rp=await get('/paciente');ck('/paciente segue protegido (sem cache público)',!/public/.test(rp.headers.get('cache-control')||''),rp.headers.get('cache-control'));
// V59: preços novos (Relaxamento 50, Alívio 75, Integrada 100) em todo o site público e no servidor
{const fs=await import('node:fs');const pub=['index.html','massagem-relaxante-recife.html','ventosaterapia-recife.html','liberacao-miofascial-recife.html','dry-needling-recife.html','js/servicos.js','js/pacotes.js'].map(f=>fs.readFileSync(new URL('../'+f,import.meta.url),'utf8')).join('\n');
ck('V59: nenhum preço avulso antigo (R$ 60, 80 ou 120) sobrou nas páginas públicas',!/R\$( |&nbsp;)?(60|80|120)(,00)?\b/.test(pub));
ck('V59: Recuperação Integrada a R$ 100 na página inicial, no formulário (preço aparece na escolha Avulsa) e no resumo',/<p class="preco">R\$ 100<small>/.test(idx)&&/>Recuperação Integrada<\/option>/.test(idx)&&/"Recuperação Integrada",\s*"Integrada",\s*100[,\]]/.test(fs.readFileSync(new URL('../js/pacotes.js',import.meta.url),'utf8'))&&/<b>R\$ 100,00<\/b>/.test(idx));
const W=fs.readFileSync(new URL('../_worker.js',import.meta.url),'utf8');ck('V59: preço do servidor da Recuperação Integrada é 100',/"Ventosa \+ Liberação \+ Dry needling":\s*100\s*\}/.test(W));}
// V36: domínio próprio
{const go=async(u,o={})=>worker.fetch(new Request(u,o),{ASSETS},{waitUntil(){}});
let r=await go('https://yasmim-araujo.pages.dev/ventosaterapia-recife?x=1');ck('V36: endereço antigo leva ao domínio novo (301, mesmo caminho)',r.status===301&&r.headers.get('location')==='https://yasmimaraujointegrativa.com.br/ventosaterapia-recife?x=1',r.status+' '+r.headers.get('location'));
r=await go('https://www.yasmimaraujointegrativa.com.br/');ck('V36: www leva ao domínio sem www',r.status===301&&r.headers.get('location')==='https://yasmimaraujointegrativa.com.br/');
r=await go('https://yasmimaraujointegrativa.com.br/');ck('V36: domínio novo abre o site (200)',r.status===200,r.status);
r=await go('https://yasmim-araujo.pages.dev/api/public');ck('V36: APIs continuam respondendo no endereço antigo (sem redirecionar)',r.status!==301,r.status);
r=await go('https://preview.yasmim-araujo.pages.dev/');ck('V36: versões de teste (prévias) não são redirecionadas',r.status!==301,r.status);
ck('V36: nenhuma página pública aponta mais para pages.dev',!/yasmim-araujo\.pages\.dev/.test(idx)&&!/pages\.dev/.test(fs.readFileSync(new URL('../sitemap.xml',import.meta.url),'utf8')+fs.readFileSync(new URL('../robots.txt',import.meta.url),'utf8')));}
console.log(fails?`\n${fails} falhas`:'\nSEO: todas as verificações passaram');process.exit(fails?1:0);
