# Site Yasmim Araújo – Práticas Integrativas — notas para continuar o trabalho

Arquivo privado (o Worker bloqueia `.md`). Leia inteiro antes de mexer em qualquer coisa.
Última atualização: 22/12/2026, V49 (Etapa 1, parte 4, última) na branch `v49-front` (aguardando aprovação).

## Quem é quem
- O usuário (dono do repositório) escreve em português do Brasil e **não é programador**: respostas curtas, passo a passo, sem jargão.
- A Yasmim é a dona do negócio e quem usa o painel. Atende **em domicílio no Recife**: massagem relaxante, ventosaterapia, liberação miofascial, dry needling e TENS ("choquinho", na sessão de R$ 120).
- Nunca repetir CPF, endereço ou data de nascimento da Yasmim.

## Regras que continuam valendo (pedidas pelo usuário)
- **Não publicar** (não mexer na `main`) sem aprovação explícita do usuário. Cada versão: branch nova → testes → push só da branch → pedir aprovação → fast-forward da `main`.
- **Não usar o D1 de produção em testes ou prévias.** No banco real: só contagens/estrutura, nunca criar dados falsos. Apagar algo no banco real só com confirmação do usuário e cópia de segurança antes.
- Manter toda a segurança: CSRF, limites de requisição, IDOR, CSP, bloqueio de `docs/` e `testes/` e de arquivos internos.
- Não alterar variáveis/segredos do Cloudflare. Nenhuma mudança de configuração do Cloudflare sem aprovação. Nunca pedir que colem token/chave na conversa.
- Migrações de banco só aditivas.
- Nunca escrever "fisioterapia", "fisioterapeuta" ou "clínica" no site (ela ainda não tem CREFITO).
- Manter a meta tag do Google Search Console.
- Documentação sempre em MD + PDF + DOCX, versão atualizada a cada entrega.
- Sem identificador de modelo em commits.

## Infraestrutura
- Repositório privado `douglasscavalcanti-design/site-yasmim`. Cloudflare Pages, projeto `yasmim-araujo`, com `_worker.js` + D1 (binding `DB`, banco `yasmim-db`).
- Push na `main` publica sozinho pelo GitHub Actions "Publicar no Cloudflare" (roda `testes/*.mjs` antes).
- Domínio: **yasmimaraujointegrativa.com.br** (e www), ativo desde 19/12/2026. `yasmim-araujo.pages.dev` redireciona (301) para o domínio novo; as APIs continuam respondendo no pages.dev.
- Configurações da zona (com aprovação, 20/12/2026): Always Use HTTPS ligado, TLS mínimo 1.2, SSL "full".
- Turnstile "Site Yasmim" com os 3 hosts. DNS no Cloudflare: CNAME `@` e `www` → pages.dev; MX ".", SPF -all, DMARC reject e o TXT de verificação do Google (não apagar).

## Como trabalhar
- Commits: `git -c user.name=douglasscavalcanti-design -c user.email=douglasscavalcanti-design@users.noreply.github.com commit`, com as linhas de coautoria pedidas pelo sistema.
- Push: `git -c push.negotiate=true push -u origin <branch>`. Publicar (só com aprovação): `git push origin <branch>:main` e acompanhar com `gh run watch`.
- Antes de comparar com a main: `git fetch origin "+refs/heads/*:refs/remotes/origin/*"` (a referência local já ficou desatualizada antes).
- Testes: `node testes/rodar.mjs` (todos; `--sem-navegador` para os rápidos) ou `node testes/<arquivo>.mjs`. Os e2e usam Playwright + `testes/d1shim.mjs` (banco simulado). Desde a V46 o GitHub roda TODOS (inclusive e2e) a cada push de branch (robô "Testes") e antes de publicar. Testes que leem o código-fonte devem usar `\s*` (o código é formatado).
- **Servidor: NÃO editar `_worker.js`** (é gerado). Editar `src/` e rodar `node ferramentas/montar-worker.mjs`; antes de commitar, `npm run conferir` (ESLint sem nomes indefinidos + _worker.js em dia + Prettier). `testes/contrato.mjs` compara 103 respostas e o banco com `testes/contrato.json`; se a mudança de comportamento for de propósito, conferir que só as respostas esperadas mudaram e regravar com `--gravar`. O esbuild escreve números curtos (100000 → 1e5): testes que leem o _worker.js devem aceitar isso.
- **Telas: NÃO editar `admin.js`, `admin-ui.js`, `paciente-inline.js`** (são gerados). Editar as partes em `src/telas/` (ordem em `src/telas/montagem.json`; as partes de um bloco `iife` ficam dentro da mesma função e enxergam as variáveis umas das outras) e rodar `node ferramentas/montar-telas.mjs`. ESLint confere os arquivos montados (painel: nomes do topo de admin.js e `window.X` valem nos 4 arquivos). Teste `testes/telas.mjs`. `admin-horarios.js`, `admin-pacotes.js` e `js/*.js` continuam editados direto.
- **Banco:** mudança de estrutura = nova entrada no FIM de `MIGRACOES` em `src/banco.js` (id seguinte), só acrescentando e podendo rodar de novo sem estragar; nunca editar uma migração publicada. Tabela `migracoes` registra o que já rodou. Teste `testes/banco-migracoes.mjs`.
- Formato: `npm ci` uma vez; antes de commitar código `npx prettier --write .` (o CI confere com `--check`). Reformatar não pode mudar o programa: conferir com `node ferramentas/mesmo-codigo.mjs antigo.js novo.js [module|script]`.
- Documentação: editar `docs/01-manual-operacional.md`, `02-catalogo-de-funcionalidades.md`, `03-historico-de-versoes.md` (frontmatter `versao`), depois `node docs/_gerar/gerar_docs.js` (precisa dos pacotes de geração de PDF/DOCX instalados) e `node testes/docs.mjs`.
- Mostrar telas ao usuário com prints (dados fictícios).

## Estado atual (21/12/2026)
- **No ar: V48** (publicada em 21/12/2026 com aprovação do usuário). Ponto de restauração do D1 anotado antes: bookmark `00000148-00000004-00005148-bc94c3f7ea4b2c1eb16ae1ed0807b725` (21/12/2026 23:03 UTC). Depois: tabela migracoes com a migração 1, 0 lançamentos.
  - **V49 (branch `v49-front`, não publicada) — Etapa 1, parte 4 (última):** admin.js (7 partes a01–a07), admin-ui.js (b01–b06, c01–c06, d01–d02) e paciente-inline.js (01–09) divididos em `src/telas/`, montados por `ferramentas/montar-telas.mjs`; AST idêntica à V48; contrato com 2 endereços novos (/src/telas → 404). Ficou para depois: ~135 esperas fixas (`waitForTimeout`/`pausa`) em testes e2e.
  - **V48 (publicada em 21/12/2026) — Etapa 1, parte 3:** registro numerado de migrações (`migracoes`; migração 1 = tudo até a V47, idêntico, rodando 1 vez; reinício faz só CREATE IF NOT EXISTS + SELECT). **Erro antigo corrigido:** a cópia de sessões antigas para o financeiro (INSERT OR IGNORE ... FROM sessoes WHERE pacote_id IS NULL) criava, a cada início, cobrança "Sessão avulsa" duplicada para sessões de pedido avulso concluído; agora `AND lead_id IS NULL`. Banco real conferido por contagem em 21/12: 0 casos (0 pedidos/sessões/lançamentos).
  - **V47 (publicada em 21/12/2026) — Etapa 1, parte 2:** `_worker.js` (4.590 linhas) dividido em `src/` (base/resposta, cripto, sessao, rede, arquivos, regras; banco.js com `preparar(db)`; contexto.js com `criarContexto` = as funções que antes ficavam dentro do fetch; rotas/publicas, paciente, admin, chamadas em ordem; `cleanupTick` mora em contexto.js). esbuild 0.28.2, ESLint 10, `eslint.config.mjs`. Contrato idêntico antes/depois; `src` e `ferramentas` bloqueados no Worker. Próximo: registro numerado de migrações (os 39 ALTERs estão em `preparar` em src/banco.js), dividir admin-ui.js/paciente-inline.js. Na publicação, `e2e-acesso` passou só na 2ª tentativa: esperas fixas trocadas por esperas de condição na branch `v48-banco` (ainda não publicada; só teste).
  - **V46 (publicada em 21/12/2026) — Etapa 1 da revisão de engenharia, parte 1:** package.json (só ferramentas, fora do site), Prettier (printWidth 120, quoteProps preserve), 18 arquivos reformatados com AST idêntica, `testes/rodar.mjs`, robô `testes.yml`, `publicar.yml` roda e2e + formato e não envia testes/docs/ferramentas/node_modules ao Cloudflare, LEIA-ME antigos em `docs/historico`. A 1ª publicação foi barrada por um teste com espera fixa (`pausa`) que falhou no GitHub: corrigido e `rodar.mjs` dá 1 nova tentativa a e2e, avisando no resumo; trocar esperas fixas por esperas de condição. Próximo (Etapa 1): teste de "contrato" (respostas da API iguais antes/depois), dividir `_worker.js` em módulos (Pages aceita pasta `_worker.js/`), registro numerado de migrações do banco (hoje 39 ALTERs rodam a cada início), dividir admin-ui.js/paciente-inline.js. Etapa 2: TypeScript/checkJs, migrar Pages→Workers, alerta de erros, cópia automática (estas pedem aprovação de config). Etapa 3: passkeys, speculation rules/view transitions, Pix automático.
  - **V45 (publicada em 21/12/2026):** pacote mostra "Faltam X sessões" (total − consumidas, com as já agendadas) e "Vence em X dias" (data do Recife; amarelo ≤7 dias, vermelho vencido). Helpers `pkFaltam/pkPrazo/pkResumo` em `paciente-inline.js` (quadro "Meu pacote" na Visão geral e em Meus pacotes) e `__ui.faltamPk/prazoPk` em `admin-ui.js` (ficha, aba Pacotes, aviso do Início). "Sessões disponíveis" virou "Sessões para agendar". Teste `testes/e2e-v45.mjs` (16).
  - **V44 (publicada em 21/12/2026):** `js/ui-kit.js` + `css/ui-kit.css` (`window.YAUI`: `toast`, `confirmar` → Promise, `mostrarTexto`, `esqueleto`). No painel, `__ui.confirma(o)` e `ask(...)` usam essa janela; confirmação em pagamento (Pix e "Confirmar pagamento", foco em Voltar), voltar para pendente, sessão paga, avaliação publicar/ocultar, lista de espera, fechar horário/semana, planilhas; na Área do Paciente, cancelar atendimento/pacote. Sem `alert/confirm/prompt` nativos (só como reserva). Esqueletos: `#boot` do painel (`.bk`), da Área do Paciente (`.pk-esq`) e calendário do site ao trocar de mês (`.ag-sk`; na 1ª carga o quadro fica escondido de propósito). Teste `testes/e2e-v44.mjs` (30). Testes que clicam em ações delicadas precisam clicar em `.yc .yc-sim`.
  - **V43 (publicada junto com a V44):** `_routes.json` tira img/fonts/js/css/ícones do Worker (cota grátis de 100 mil/dia: visita passa de 24–27 para 7 acessos), cache no `_headers`, `docs/CREDITOS-FOTOS.txt` (saiu de img), teste `testes/rotas.mjs` (só arquivo público nessas pastas). Teste de carga k6 numa cópia local: 1000 pessoas sem erro; 300 agendamentos simultâneos sem horário duplo. Nunca fazer teste de carga no site real (cota grátis).
  - **V42:** revisão de UX/UI — saiu o quadro "Como você conheceu" que cobria o topo (pergunta só no formulário), botões com os mesmos nomes ("Agendar horário", "Agendar este atendimento/pacote", "Conversar no WhatsApp"), avaliações do fim não repetem o resumo, celular sem `.fatos` e sem "YA" no Sobre, Área do Paciente com as letras do site, "Sair" pequeno, abas em 2 linhas, sem quadrinhos com zero e sem linhas "Situação:". Teste `testes/e2e-v42.mjs`. Depende do usuário: foto real da Yasmim e imagem do topo maior.
  - **V41:** topo com a foto das ventosas em profundidade (mouse no computador, rolagem no celular, respeita "reduzir movimento"); avaliações aparecem a partir de 1 aprovada, com resumo abaixo do topo. Teste `testes/e2e-v41.mjs`.
  - **V40:** revisão geral — cobranças acompanham remarcação, "pago" na ficha quita a cobrança do pedido, pacote concluído reabre ao excluir atendimento, contagens iguais em menu/Início/Solicitações/Área do Paciente, "Pacientes sumidos" pela data do Recife. Teste novo `testes/v40.mjs`.
  - V36 domínio próprio · V37 página mais curta e conferir comprovante · V38 cliente fiel (ficha de saúde só no painel, lista de espera, 2 pessoas, agendar de novo, pacientes sumidos, avaliação automática + link do Google) · V38.1 painel reconhece quem já tem acesso e tudo é feito dentro da ficha do paciente · V39 página `/massagem-relaxante-recife` e "Massagem" no título do site.
- **Banco de produção zerado em 19/12/2026** a pedido do usuário (pacientes, pedidos, financeiro, visitas etc.). Ficaram: config (Pix, agenda), 27 horários, login do painel.
- **Google Search Console (feito em 19–20/12):** propriedade Domínio verificada pelo Cloudflare; sitemap processado com 6 páginas; indexação solicitada (início, massagem, 3 técnicas); **mudança de endereço** pages.dev → domínio novo confirmada em 20/12/2026. O resultado antigo ("Cloudflare", "a partir de R$ 50") é cópia antiga do Google: esperar de dias a 2–3 semanas. **Não usar a ferramenta de Remoções.**

## Pendências
1. Yasmim fazer a verificação do Perfil da Empresa no Google (vídeo: rua, materiais, comprovante da empresa). As edições do perfil só aparecem depois disso.
2. No Perfil da Empresa: site com `https://yasmimaraujointegrativa.com.br`, link de serviços `…/#atendimentos`, link de agendamento `…/#solicitar`.
3. Instagram: link do site na bio.
4. Depois do perfil verificado: colar o link de avaliação do Google no painel (Avaliações → Colar link do Google).
5. Cadastrar as pacientes reais no painel e enviar convite (as contas antigas foram apagadas).
6. Por volta de 25/12/2026: conferir `site:yasmimaraujointegrativa.com.br` no Google; se após ~3 semanas ainda aparecer "Cloudflare", investigar.
7. Pedidos ao usuário (V42): foto real da Yasmim para "Quem vai até você" e a imagem das ventosas em tamanho maior para o topo.
8. Ideias para depois: pagamento PagBank/Pix automático, foto real na seção Sobre, vale-presente, conteúdo de fisioterapia só quando ela tiver CREFITO.
